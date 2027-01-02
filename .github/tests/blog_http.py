"""Exercise the blog through its HTTP API with a temporary data directory."""

import base64
import datetime
import http.cookiejar
import json
import os
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from io import BytesIO

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
PASSWORD = "github-actions-isolated-preview"
PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j2nUAAAAASUVORK5CYII="
)


def verify(base, server):
    reader = urllib.request.build_opener()
    jar = http.cookiejar.CookieJar()
    admin = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

    def request(path, data=None, *, client=reader, content_type="application/json", expected=200):
        if isinstance(data, dict):
            data = (json.dumps(data) if content_type == "application/json" else urllib.parse.urlencode(data)).encode()
        req = urllib.request.Request(base + path, data, {"Content-Type": content_type})
        try:
            response = client.open(req, timeout=3)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            payload = response.read()
            assert response.code == expected, (path, expected, response.code, payload[:300])
            return payload


    for _ in range(50):
        try:
            request("/")
            break
        except urllib.error.URLError:
            assert server.poll() is None, "Preview exited before startup"
            time.sleep(0.1)
    else:
        raise AssertionError("Preview did not start")

    for path in ("/styles.css", "/markdown.js", "/search.js", "/content.js", "/admin"):
        request(path)
    request("/admin/content", expected=401)
    request("/admin/content", {"collection":"settings","item":{"season":"spring"}}, expected=401)
    request("/admin/cover", {"action": "status"}, expected=401)
    request("/admin/cover", {"action": "save", "key": "isolated-cover-test-key"}, expected=401)
    form = "application/x-www-form-urlencoded"
    request("/admin/login", {"username": "admin", "password": "wrong"}, client=admin, content_type=form, expected=401)
    request("/admin/login", {"username": "admin", "password": PASSWORD}, client=admin, content_type=form)
    request("/admin/logs", expected=401)
    request("/api/client-error", {"kind":"TypeError","action":"button","message":"private-test","clickId":"1234567890abcdef"}, expected=204)
    request("/admin/logs?format=json", expected=401)
    request("/api/client-error", {"kind":"ReferenceError", "message":"bannerText is not defined",
            "file":"index.html","line":317,"column":23,"frames":["index.html:317:23","private-test:1:1"]}, expected=204)
    probe = urllib.request.Request(base + "/admin/content", headers={
        "User-Agent": "test-agent token=secret-marker", "X-Blog-Source": "verification",
        "X-Real-IP":"192.0.2.10", "X-Forwarded-For":"192.0.2.11", "Cookie":"itfetter_session=invalid-test"})
    try:
        reader.open(probe, timeout=3)
    except urllib.error.HTTPError as error:
        assert error.code == 401
    logs = request("/admin/logs?format=json", client=admin).decode()
    records = json.loads(logs)
    assert any(r.get("message") == "bannerText is not defined" and r.get("column") == 23
               and r.get("frames") == ["index.html:317:23"] for r in records)
    assert any(r.get("authReason") == "密码错误" for r in records)
    assert any(r.get("authReason") == "未携带会话凭据" for r in records)
    assert any(r.get("authReason") == "会话不存在或已撤销" and r["ip"] == "127.0.0.1"
               and r["source"] == "自动验收（自报）" and r["version"] for r in records)
    assert "secret-marker" not in logs and "invalid-test" not in logs
    assert "1234567890abcdef" in logs and "TypeError" in logs and "button" in logs and "401" in logs
    assert not any(secret in logs for secret in (PASSWORD, next(iter(jar)).value, "isolated-cover-test-key", "private-test"))
    assert abs(next(iter(jar)).expires - time.time() - 7 * 86400) < 5
    contents = json.loads(request("/admin/content", client=admin))
    for group, field in (("posts", "topic"), ("notes", "kind")):
        category = {"collection": "categories", "group": group}
        original = contents[group][0][field]
        request("/admin/content", {**category, "action": "delete", "key": original}, client=admin, expected=400)
        add = {**category, "action": "add", "name": "CI 类别"}
        added = json.loads(request("/admin/content", add, client=admin))
        request("/admin/content", add, client=admin, expected=400)
        new_key = list(added["topics"])[-1] if group == "posts" else added["noteKinds"][-1]
        move = {**category, "action": "move", "key": original, "target": new_key,
                "ids": [item["id"] for item in contents[group] if item[field] == original]}
        for invalid in ({"ids": move["ids"] + ["missing"]}, {"ids": []}, {"target": original}):
            request("/admin/content", {**move, **invalid}, client=admin, expected=400)
        assert json.loads(request("/admin/content", client=admin))[group] == contents[group]
        moved = json.loads(request("/admin/content", move, client=admin))
        assert all(item[field] == new_key for item in moved[group] if item["id"] in move["ids"])
        request("/admin/content", {**move, "key": new_key, "target": original}, client=admin)
        other = next(item for item in contents[group] if item[field] != original)
        sources = [{"key": original, "ids": move["ids"]}, {"key": other[field], "ids": [other["id"]]}]
        request("/admin/content", {**move, "sources": sources + [{"key": original, "ids": ["missing"]}]},
                client=admin, expected=400)
        assert json.loads(request("/admin/content", client=admin))[group] == contents[group]
        moved = json.loads(request("/admin/content", {**category, "action": "move", "sources": sources,
                                                     "target": new_key}, client=admin))
        changed = {item["id"] for item in moved[group] if item[field] == new_key}
        assert changed == set(move["ids"] + [other["id"]])
        for source in sources:
            request("/admin/content", {**category, "action": "move", "key": new_key, "target": source["key"],
                                       "ids": source["ids"]}, client=admin)
        request("/admin/content", {**category, "action": "delete", "key": new_key}, client=admin)
        assert json.loads(request("/admin/content", client=admin))[group] == contents[group]
    profile = {"about": contents["settings"]["about"], "github": contents["settings"].get("github", ""),
               "email": "editor@example.org", "tools": [{"label": "Python", "bg": "#123456"}],
               "hidden": [], "commands": [], "links": [], "startup": "stack contact"}
    change = {"collection": "about", "item": profile}
    request("/admin/content", change, expected=401)
    request("/admin/content", {**change, "item": {**profile, "commands": [{"name":"stack","reply":"duplicate"}]}}, client=admin, expected=400)
    request("/admin/content", change, client=admin)
    request("/admin/content", {"collection":"settings","item":contents["settings"]}, client=admin)
    saved_profile = json.loads(request("/admin/content", client=admin))["settings"]["profile"]
    assert saved_profile["tools"] == profile["tools"] and saved_profile["email"] == profile["email"]
    before = json.loads(request("/admin/content", client=admin))["settings"]
    batch = {"collection": "settings", "item": {**before, "title": "Batch"}, "aboutPage": {**profile, "email": "invalid"}}
    request("/admin/content", batch, client=admin, expected=400)
    assert json.loads(request("/admin/content", client=admin))["settings"] == before
    request("/admin/content", {**batch, "aboutPage": {**profile, "status": "ready"}}, client=admin)
    both = json.loads(request("/admin/content", client=admin))["settings"]
    assert both["title"] == "Batch" and both["profile"]["status"] == "ready"
    request("/admin/content", {"collection":"settings","item":contents["settings"],"aboutPage":profile}, client=admin)
    for key in ("season", "period"):
        bad = {**contents["settings"], "banners": {"archive": {key: "unknown"}}}
        request("/admin/content", {"collection":"settings", "item":bad}, client=admin, expected=400)
    inherited = {**contents["settings"], "banners": {"notes": {"motion": "inherit"}}}
    saved = json.loads(request("/admin/content", {"collection":"settings","item":inherited}, client=admin))["settings"]
    assert saved["banners"]["notes"]["motion"] == "inherit"
    request("/admin/content", {"collection":"settings","item":{**inherited,"motion":"inherit"}}, client=admin, expected=400)
    for mode in ("on", "auto", "always", "off"):
        item = {**contents["settings"], "motion": mode, "banners": {"archive": {"motion": mode}}}
        saved = json.loads(request("/admin/content", {"collection":"settings","item":item}, client=admin))["settings"]
        assert saved["motion"] == saved["banners"]["archive"]["motion"] == ("auto" if mode == "on" else mode)
    request("/admin/content", {**change, "item": {**profile, "banner": {"motion":"invalid"}}}, client=admin, expected=400)
    for field in ("period", "season", "motion"):
        request("/admin/content", {"collection":"settings","item":{**contents["settings"],field:"invalid"}}, client=admin, expected=400)
    request("/admin/media", b"ordinary text", client=admin, expected=415)
    upload = json.loads(request("/admin/media", PNG, client=admin, content_type="image/png", expected=201))
    image = upload["url"]
    assert request("/admin" + image, client=admin) == PNG
    request(image, expected=404)
    request(image + "?size=thumbnail", expected=404)
    def save_banner(url, expected=200):
        item = {**contents["settings"], "banners": {"notes": {"image": url, "title": "笔记", "motion": "on"}}}
        request("/admin/content", {"collection": "settings", "item": item}, client=admin, expected=expected)

    save_banner("https://example.org/image.png", 400)
    save_banner(image)
    assert request(image) == PNG
    save_banner("")
    request(image, expected=404)
    with Image.open(BytesIO(request("/assets/thumbs/release-checklist.jpg"))) as bundled:
        assert bundled.width == 320

    photo = BytesIO()
    Image.new("RGB", (1800, 1200), "steelblue").save(photo, "PNG")
    cover_upload = json.loads(request("/admin/media", photo.getvalue(), client=admin, content_type="image/png", expected=201))
    cover_path = cover_upload["url"]
    thumbnail_path = cover_path + "?size=thumbnail"
    preview_path = cover_path + "?size=preview"
    request(thumbnail_path, expected=404)
    request(preview_path, expected=404)

    item = {"title": "CI example post", "topic": next(iter(contents["topics"])), "status": "draft", "summary": "", "cover": cover_path}
    change = {"collection": "posts", "id": "", "item": item}
    request("/admin/content", {**change, "item": {**item, "status": "published", "body": ""}}, client=admin, expected=400)
    item["body"] = f"![Sample]({image})\n\n![Large sample]({cover_path})"
    beijing = datetime.timezone(datetime.timedelta(hours=8))

    def schedule(minutes):
        at = datetime.datetime.now(beijing) + datetime.timedelta(minutes=minutes)
        return {**change, "action": "schedule", "scheduledAt": at.strftime("%Y-%m-%dT%H:%M")}

    request("/admin/content", schedule(59), client=admin, expected=400)
    plan = schedule(65)
    saved = json.loads(request("/admin/content", plan, client=admin))
    entry = saved["posts"][-1]
    assert entry["scheduledAt"] == plan["scheduledAt"]
    assert item["title"].encode() not in request("/content.js")
    request(image, expected=404)
    change["id"] = entry["id"]
    request("/admin/content", {"collection": "posts", "id": entry["id"], "action": "cancel_schedule", "expectedSchedule": plan["scheduledAt"]}, client=admin)
    item["status"] = "published"
    request("/admin/content", change, client=admin)
    assert item["title"].encode() in request("/content.js")
    draft = {**item, "status": "draft", "title": "Unpublished revision", "topic": list(contents["topics"])[1]}
    prior = json.loads(request("/admin/content", {**change, "item": draft}, client=admin))["posts"][-1]
    move = {"collection": "categories", "action": "move", "group": "posts", "ids": [entry["id"]],
            "key": item["topic"], "target": list(contents["topics"])[2]}
    updated = json.loads(request("/admin/content", move, client=admin))["posts"][-1]
    assert updated == {**prior, "topic": move["target"]} and updated["draft"]["topic"] == draft["topic"]
    assert draft["title"].encode() not in request("/content.js")
    assert request(image) == PNG
    assert request(cover_path) == photo.getvalue()
    with Image.open(BytesIO(request(thumbnail_path))) as thumbnail:
        assert thumbnail.format == "WEBP" and thumbnail.size == (320, 213)
    preview = request(preview_path)
    assert len(preview) < len(photo.getvalue())
    with Image.open(BytesIO(preview)) as decoded:
        assert decoded.format == "WEBP" and decoded.size == (1200, 800)
    request("/admin/content", {"collection": "posts", "id": entry["id"], "action": "withdraw"}, client=admin)
    assert item["title"].encode() not in request("/content.js")
    request(image, expected=404)
    request(thumbnail_path, expected=404)
    request(preview_path, expected=404)
    def cover(action, **fields):
        return json.loads(request("/admin/cover", {"action": action, **fields}, client=admin))

    token = "isolated-persistence-test-key"
    generation = {"action":"generate", "provider":"template", "title":"开发记录", "summary":"", "hint":""}
    request("/admin/cover", {**generation, "provider":"svg"}, client=admin, expected=409)
    for body in (None, "文" * 2401):
        request("/admin/cover", {**generation, "body":body}, client=admin, expected=400)
    request("/admin/cover", {"action":"save", "provider":"creative", "key":token}, client=admin, expected=400)
    assert not cover("status")["configured"]
    state = cover("save", key=token)
    assert state["source"] == "encrypted" and token not in json.dumps(state)
    request("/admin/logout", {}, client=admin, content_type=form)
    request("/admin/cover", {"action": "status"}, client=admin, expected=401)
    request("/admin/login", {"username": "admin", "password": PASSWORD}, client=admin, content_type=form)
    assert cover("status") == state
    assert token.encode() not in request("/admin/content", client=admin)
    assert token.encode() not in request("/content.js")
    cover("save", key="replacement-test-key")
    assert not cover("remove")["configured"]
    assert not cover("status")["configured"]
    cover("save", key=token)
    request("/admin/logout", {}, client=admin, content_type=form)
    request("/admin/content", client=admin, expected=401)
    request("/admin/login", {"username": "admin", "password": PASSWORD, "remember": "on"}, client=admin, content_type=form)
    assert abs(next(iter(jar)).expires - time.time() - 30 * 86400) < 5
    other = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    request("/admin/login", {"username": "admin", "password": PASSWORD}, client=other, content_type=form)
    changed = PASSWORD + "-changed"
    request("/admin/password", {"current": PASSWORD, "new": changed, "confirm": changed}, client=other)
    request("/admin/content", client=admin, expected=401)
    request("/admin/content", client=other, expected=401)
    request("/admin/login", {"username": "admin", "password": changed, "remember": "on"}, client=admin, content_type=form)
    return admin


def verify_cover_provider():
    from io import BytesIO
    from unittest.mock import patch
    sys.path.insert(0, str(ROOT))
    import server
    article = {"title": "版本检查", "summary": "准备上线", "hint": "清单", "body": "## 部署\n检查服务健康状态。"}
    design = {"theme": "server", "palette": "slate", "layout": "night", "label": "发布"}
    def response(value):
        return BytesIO(json.dumps({"choices": [{"message": {"content": json.dumps(value)}}]}).encode())
    svg = '<svg viewBox="0 0 1320 800"><text x="80" y="120">版本检查</text></svg>'
    raw = json.dumps({"choices": [{"message": {"content": svg}}]}).encode()
    with patch.object(server, "urlopen", return_value=BytesIO(raw)) as api:
        result = server.svg_cover("test", article)
        assert result["kind"] == "svg" and 'width="1320"' in result["svg"]
        assert api.call_args.args[0].get_header("Authorization") == "Bearer test"
    for invalid in ('<script/>', '<g onclick="x"/>', '<image href="file"/>', '<rect fill="url(https://example.org)"/>'):
        try:
            server.static_svg(svg.replace("</svg>", invalid + "</svg>"))
        except ValueError:
            continue
        raise AssertionError("unsafe SVG accepted")
    for layout in ("folio", "signal", "plan", "vista", "record", "ticket", "gazette"):
        with patch.object(server, "urlopen", return_value=response({**design, "layout":layout})) as provider:
            assert server.deepseek_design("test", article)["layout"] == layout
            assert layout in json.loads(provider.call_args.args[0].data)["messages"][0]["content"]
    with patch.object(server, "urlopen", side_effect=[response(design), response({**design, "palette": "unknown"})]) as send:
        render = server.COVER_PROVIDERS["template"]
        assert render("test", article) == {"kind": "template", "design": design}
        request = send.call_args.args[0]
        assert json.loads(json.loads(request.data)["messages"][1]["content"]) == article
        try:
            render("test", article)
        except ValueError:
            pass
        else:
            raise AssertionError("unexpected palette accepted")


if __name__ == "__main__":
    verify_cover_provider()
    with tempfile.TemporaryDirectory(prefix="blog-ci-") as data:
        master = Path(data) / "test-master"
        master.write_bytes(os.urandom(32))
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]
        env = {**os.environ, "BLOG_DATA_DIR": data, "BLOG_COVER_MASTER_FILE": str(master), "BLOG_PREVIEW_PASSWORD": PASSWORD}
        with subprocess.Popen([sys.executable, "-B", "server.py", "--port", str(port)], cwd=ROOT, env=env) as server:
            try:
                admin = verify(f"http://127.0.0.1:{port}", server)
            finally:
                server.terminate()
        with subprocess.Popen([sys.executable, "-B", "server.py", "--port", str(port)], cwd=ROOT, env=env) as server:
            try:
                url = f"http://127.0.0.1:{port}/admin/content"
                for _ in range(50):
                    try:
                        with admin.open(url, timeout=3) as response:
                            assert response.status == 200
                        break
                    except urllib.error.HTTPError:
                        raise
                    except urllib.error.URLError:
                        time.sleep(0.1)
                else:
                    raise AssertionError("Restart failed")
                with sqlite3.connect(Path(data) / "blog.sqlite3") as db:
                    assert db.execute("SELECT count(*) FROM admin_sessions").fetchone() == (1,)
                    db.execute("UPDATE admin_sessions SET expires_at=0")
                db.close()
                try:
                    admin.open(url, timeout=3)
                except urllib.error.HTTPError as error:
                    assert error.code == 401
                else:
                    raise AssertionError("Expired session accepted")
            finally:
                server.terminate()
        check = """
import server
assert server.cover_key("new-login") == ("isolated-persistence-test-key", "encrypted")
value = server.MASTER_FILE.read_bytes()
server.MASTER_FILE.write_bytes(bytes(32))
try:
    server.cover_key("new-login")
except OSError:
    pass
else:
    raise AssertionError("wrong master accepted")
server.MASTER_FILE.write_bytes(value)
assert server.cover_key("new-login")[0] == "isolated-persistence-test-key"
assert server.cover_key("new-login", "remove")[0] == ""
"""
        assert b"isolated-persistence-test-key" not in (Path(data) / "blog.sqlite3").read_bytes()
        subprocess.run([sys.executable, "-B", "-c", check], cwd=ROOT, env=env, check=True)
        print("Public routes, session, image rejection and retry, draft isolation, and publication passed.")
