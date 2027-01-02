import json
import os
import re
import secrets
import sqlite3
from contextlib import contextmanager
from copy import deepcopy
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
SEED = ROOT / "content.js"
DATA = Path(os.environ.get("BLOG_DATA_DIR", ROOT)) / "blog-data.json"
COLLECTIONS = ("posts", "notes", "projects")
BLOG_TIMEZONE = timezone(timedelta(hours=8))


def legacy_content():
    if not DATA.exists():
        return json.loads(SEED.read_text(encoding="utf-8").removeprefix("window.blogContent = ").strip().removesuffix(";"))
    data = json.loads(DATA.read_text(encoding="utf-8"))
    samples = [post for post in data["posts"] if post.get("sample")]
    if not samples:
        return data
    seed = json.loads(SEED.read_text(encoding="utf-8").removeprefix("window.blogContent = ").strip().removesuffix(";"))
    originals = {post["id"]: post for post in seed["posts"]}
    for post in samples:
        original = originals.get(post["id"], {})
        for version in (post, post.get("draft")):
            if version is None:
                continue
            if "cover" in original:
                version.setdefault("cover", original["cover"])
                version.setdefault("coverAlt", original["coverAlt"])
            if post["id"] == "working-with-coding-agents" and version.get("sample", True):
                caption = "\n\n文章列表验收示例\n\n"
                old_body, _, table = original["body"].partition(caption)
                last_paragraph = old_body.rsplit("\n\n", 1)[-1]
                if last_paragraph in version["body"] and caption not in version["body"]:
                    version["body"] = version["body"].replace(last_paragraph, last_paragraph + caption + table, 1)
    return data


def public_script(data):
    return "window.blogContent = " + json.dumps(data, ensure_ascii=False) + ";\n"


def text_fields(values, limits, optional=()):
    fields = {}
    for field, limit in limits.items():
        value = values.get(field, "")
        if not isinstance(value, str) or len(value) > limit or (field not in optional and not value.strip()):
            raise ValueError("请填写必填项，并检查内容长度。")
        fields[field] = value.strip()
    return fields


def validate_url(value):
    if value:
        url = urlsplit(value)
        if url.scheme not in ("http", "https") or not url.hostname:
            raise ValueError("链接必须是有效的 HTTP 或 HTTPS 地址。")


def validate_motion(value):
    if value == "on":
        return "auto"
    if value not in ("auto", "always", "off"):
        raise ValueError("横幅动效模式无效。")
    return value


def validate_banners(banners):
    if not isinstance(banners, dict):
        raise ValueError("横幅设置格式有误。")
    result = {}
    for page, item in banners.items():
        if page not in ("home", "archive", "notes", "projects", "about") or not isinstance(item, dict):
            raise ValueError("横幅页面有误。")
        limits = {"title": 70, "description": 350, "image": 500}
        banner = text_fields(item, limits, limits)
        if banner["image"] and not MEDIA_URL.fullmatch(banner["image"]):
            raise ValueError("请上传有效的横幅图片。")
        if page != "home":
            for field, allowed in (("season", ("spring", "summer", "autumn", "winter")),
                                   ("period", ("day", "night"))):
                choice = item.get(field, "inherit")
                if choice not in ("inherit", "auto", *allowed):
                    raise ValueError("请选择有效的横幅季节和昼夜。")
                banner[field] = choice
            banner["motion"] = "inherit" if item.get("motion") == "inherit" else validate_motion(item.get("motion", "off"))
        result[page] = banner
    return result


def change_category(data, change):
    group = change.get("group")
    if group not in ("posts", "notes"):
        raise ValueError("请选择文章或笔记。")
    posts = group == "posts"
    field = "topic" if posts else "kind"
    categories = data["topics"] if posts else {name: name for name in data["noteKinds"]}
    key, action = change.get("key"), change.get("action")
    if action in ("add", "rename"):
        name = text_fields(change, {"name": 40})["name"]
        if any(label.casefold() == name.casefold() and (action == "add" or k != key)
               for k, label in categories.items()):
            raise ValueError("分类名称已存在。")
    if action == "add":
        categories["c" + secrets.token_hex(6) if posts else name] = name
    elif action == "move":
        target = change.get("target")
        if not isinstance(target, str) or target not in categories:
            raise ValueError("请选择有效的目标分类。")
        sources = change.get("sources", [{"key": key, "ids": change.get("ids")}])
        if not isinstance(sources, list) or not sources:
            raise ValueError("请选择要移动的内容。")
        lookup = {item["id"]: item for item in data[group]}
        versions = []
        seen = set()
        for source in sources:
            if not isinstance(source, dict):
                raise ValueError("请选择要移动的内容。")
            key, ids = source.get("key"), source.get("ids")
            if not isinstance(key, str) or key not in categories or key == target:
                raise ValueError("请选择其他有效分类。")
            if not isinstance(ids, list) or not ids:
                raise ValueError("请选择要移动的内容。")
            for entry in ids:
                item = lookup.get(entry) if isinstance(entry, str) else None
                if not item or (key, entry) in seen:
                    raise ValueError("内容已变化或重复，请刷新后重新选择。")
                matching = [v for v in (item, item.get("draft", {})) if v.get(field) == key]
                if not matching:
                    raise ValueError("分类已变化，请刷新后重新选择。")
                seen.add((key, entry))
                versions.extend(matching)
        for version in versions:
            version[field] = target
        return
    elif action == "order":
        order = change.get("order")
        if not isinstance(order, list) or not all(isinstance(k, str) for k in order) or sorted(order) != sorted(categories):
            raise ValueError("分类已变化，请刷新后再排序。")
        categories = {k: categories[k] for k in order}
    elif action in ("rename", "delete") and isinstance(key, str) and key in categories:
        if action == "delete":
            if len(categories) == 1:
                raise ValueError("至少保留一个分类。")
            del categories[key]
            target = change.get("target")
        elif posts:
            categories[key] = name
            return
        else:
            target = name
            categories = {name if k == key else k: None for k in categories}
        for item in data[group]:
            for version in (item, item.get("draft", {})):
                if version.get(field) == key:
                    if not isinstance(target, str) or target not in categories:
                        raise ValueError("请选择内容迁入的分类。")
                    version[field] = target
    else:
        raise ValueError("分类操作无效，请刷新重试。")
    if posts:
        data["topics"] = categories
    else:
        data["noteKinds"] = list(categories)


def update_content(data, change):
    if not isinstance(change, dict):
        raise ValueError("提交内容格式有误。")
    collection = change.get("collection")
    item_id = change.get("id")
    values = change.get("item")
    if collection == "about":
        if not isinstance(values, dict):
            raise ValueError("关于页格式有误。")
        shared = text_fields(values, {"about": 8000, "github": 300}, ("github",))
        validate_url(shared["github"])
        limits = {"email": 150, "wechat": 80, "avatar": 150, "identity": 150,
                  "status": 30, "signature": 60, "now": 800, "startup": 200}
        profile = text_fields(values, limits, limits)
        if profile["email"] and not re.fullmatch(r"[^\s@?#&]+@[^\s@?#&]+", profile["email"]):
            raise ValueError("请检查邮箱。")
        if profile["avatar"] and not MEDIA_URL.fullmatch(profile["avatar"]):
            raise ValueError("请重新上传头像。")
        hidden = values.get("hidden")
        if not isinstance(hidden, list) or any(k not in ("clock","physics","term","heat","connect","share") for k in hidden):
            raise ValueError("模块设置有误。")
        profile["hidden"] = hidden
        names = {"whoami","now","stack","contact","help","site","clear"}
        for key, fields in (("tools", {"label": 20, "bg": 7}), ("commands", {"name": 20, "reply": 800}), ("links", {"label": 30, "url": 300})):
            rows = values.get(key)
            if not isinstance(rows, list) or len(rows) > 16 or not all(isinstance(row, dict) for row in rows):
                raise ValueError("每组最多 16 项。")
            profile[key] = [text_fields(row, fields) for row in rows]
            for row in profile[key]:
                if key == "tools" and not re.fullmatch(r"#[0-9a-fA-F]{6}", row["bg"]):
                    raise ValueError("工具颜色无效。")
                if key == "links":
                    validate_url(row["url"])
                if key == "commands":
                    name = row["name"]
                    if not re.fullmatch(r"[a-z][a-z0-9_-]*", name) or name in names:
                        raise ValueError("命令重复或格式错误，请用小写英文开头。")
                    names.add(name)
        if not set(profile["startup"].split()) <= names:
            raise ValueError("启动命令不存在，请检查名称。")
        if "banner" in values:
            banner = validate_banners({"about": values["banner"]})
            shared["banners"] = {**data["settings"].get("banners", {}), **banner}
        data["settings"].update(shared, profile=profile)
        return
    if collection == "categories":
        return change_category(data, change)
    if collection == "settings":
        if not isinstance(values, dict):
            raise ValueError("站点设置格式有误。")
        card_fields = {"cardTitle": 150, "cardSummary": 350, "cardImage": 500, "cardImageAlt": 150}
        current_card = {field: data["settings"].get(field, "") for field in card_fields}
        settings = text_fields({**current_card, **values}, {"title": 70, "author": 50, "description": 350, "about": 8000, "github": 300, **card_fields}, ("github", *card_fields))
        for field, options in (("season", ("auto", "spring", "summer", "autumn", "winter")),
                               ("period", ("auto", "day", "night"))):
            choice = values.get(field, data["settings"].get(field, "auto"))
            if choice not in options:
                raise ValueError("请选择有效的首页季节和昼夜。")
            settings[field] = choice
        settings["motion"] = validate_motion(values.get("motion", data["settings"].get("motion", "auto")))
        settings["banners"] = validate_banners(values.get("banners", data["settings"].get("banners", {})))
        validate_url(settings["github"])
        image = settings["cardImage"]
        if image and not MEDIA_URL.fullmatch(image) and not image.startswith("assets/"):
            validate_url(image)
        settings["featured"] = data["settings"].get("featured", "")
        if "profile" in data["settings"]:
            settings["profile"] = data["settings"]["profile"]
        if "aboutPage" in change:
            update_content({"settings": settings}, {"collection": "about", "item": change["aboutPage"]})
        data["settings"] = settings
        return

    if collection not in COLLECTIONS or not isinstance(item_id, str):
        raise ValueError("未找到要管理的内容类型。")
    items = data[collection]
    current = next((item for item in items if item["id"] == item_id), None)
    if item_id and current is None:
        raise ValueError("该内容不存在，请刷新后台后重试。")
    scheduled_at = current.get("scheduledAt") if current else None
    if "expectedSchedule" in change and change["expectedSchedule"] != scheduled_at:
        raise ValueError("定时发布状态已改变，请刷新后重试。")
    action = change.get("action")
    if action == "cancel_schedule":
        if not scheduled_at:
            raise ValueError("该内容没有待发布计划，请刷新后重试。")
        current.pop("scheduledAt")
        return
    scheduling = action == "schedule"
    if scheduling:
        if collection not in ("posts", "notes") or not isinstance(values, dict) or (current and current["status"] != "draft"):
            raise ValueError("只有草稿可以设置定时发布。")
        scheduled_at = change.get("scheduledAt")
        try:
            scheduled_time = datetime.strptime(scheduled_at, "%Y-%m-%dT%H:%M").replace(tzinfo=BLOG_TIMEZONE)
        except (TypeError, ValueError):
            raise ValueError("请选择有效的计划发布时间。") from None
        if scheduled_time.isoformat(timespec="minutes")[:16] != scheduled_at or scheduled_time < datetime.now(BLOG_TIMEZONE) + timedelta(hours=1):
            raise ValueError("计划发布时间至少要比当前北京时间晚一小时。")
    if change.get("action") == "withdraw":
        if collection not in ("posts", "notes") or not current or current["status"] != "published":
            raise ValueError("只能撤回已发布的文章或笔记。")
        first_date = current.get("firstPublishedDate") or current["date"]
        draft = current.get("draft", {**current, "status": "draft"})
        items[items.index(current)] = {**draft, "date": first_date, "firstPublishedDate": first_date}
        return
    if values is None and current is not None:
        items.remove(current)
        if collection == "posts":
            data.get("comments", {}).pop(item_id, None)
            data.get("engagement", {}).pop(item_id, None)
            for project in data["projects"]:
                if item_id in project.get("posts", []):
                    project["posts"].remove(item_id)
                if project.get("post") == item_id:
                    project["post"] = ""
    elif isinstance(values, dict):
        common = {"title": 150, "status": 12}
        if collection == "posts":
            fields = text_fields(values, {**common, "topic": 20, "summary": 350, "body": 180000, "cover": 500, "coverAlt": 150}, ("summary", "body", "cover", "coverAlt"))
            if current:
                previous = current["draft"] if fields["status"] == "draft" and "draft" in current else current
                for field in ("cover", "coverAlt"):
                    if field not in values:
                        fields[field] = previous.get(field, "")
            if MEDIA_URL.fullmatch(fields["cover"]):
                pass
            elif fields["cover"].startswith("assets/"):
                filename = fields["cover"].removeprefix("assets/")
                if not filename or any(char in filename for char in "/\\?#") or not (ROOT / "assets" / filename).is_file():
                    raise ValueError("请选择已有的本地封面，或填写 HTTP / HTTPS 图片地址。")
            else:
                validate_url(fields["cover"])
            if fields["topic"] not in data["topics"]:
                raise ValueError("请选择文章分类。")
            if (fields["status"] == "published" or scheduled_at) and not fields["body"]:
                raise ValueError("发布文章前请填写正文。")
            fields["sample"] = False
        elif collection == "notes":
            fields = text_fields(values, {**common, "kind": 40, "text": 350, "detail": 8000}, ("detail",))
            if fields["kind"] not in data["noteKinds"]:
                raise ValueError("请选择笔记分类。")
        else:
            fields = text_fields(values, {**common, "kind": 40, "text": 350, "detail": 8000, "post": 100, "url": 300}, ("detail", "post", "url"))
            validate_url(fields["url"])
            legacy_post = fields.pop("post")
            links = values.get("posts", [legacy_post] if legacy_post else [])
            post_ids = {post["id"] for post in data["posts"]}
            if not isinstance(links, list) or any(not isinstance(link, str) or link not in post_ids for link in links):
                raise ValueError("请选择现有文章作为项目关联。")
            fields["posts"] = list(dict.fromkeys(links))
        if fields["status"] not in ("published", "draft"):
            raise ValueError("请选择草稿或已发布状态。")
        if scheduling and fields["status"] != "draft":
            raise ValueError("定时发布只能保存为待发草稿。")
        if scheduled_at and fields["status"] == "draft":
            fields["scheduledAt"] = scheduled_at
        if collection in ("posts", "notes"):
            first_date = current.get("firstPublishedDate") if current else None
            if current and current["status"] == "published":
                first_date = first_date or current["date"]
            today = datetime.now(BLOG_TIMEZONE).date().isoformat()
            if not first_date and fields["status"] == "published":
                first_date = today
            fields["date"] = first_date or (current or {}).get("date") or today
            if first_date:
                fields["firstPublishedDate"] = first_date
        fields["id"] = item_id or secrets.token_hex(6)
        if collection != "posts" and current and current.get("sample"):
            fields["sample"] = True
        if current is None:
            items.append(fields)
        elif collection in ("posts", "notes") and current["status"] == "published" and fields["status"] == "draft":
            current["draft"] = fields
            return
        else:
            items[items.index(current)] = fields
    else:
        raise ValueError("提交内容格式有误。")

def validate_comment(comments, payload):
    if not isinstance(payload, dict):
        raise ValueError("评论格式有误。")
    comment = text_fields(payload, {"author": 40, "body": 2000, "parent": 100}, ("parent",))
    if comment["parent"] and not any(item["id"] == comment["parent"] and not item["parent"] for item in comments):
        raise ValueError("回复的评论已不存在。")
    comment.update(id=secrets.token_hex(8), created=datetime.now(timezone.utc).isoformat())
    return comment


MEDIA_URL = re.compile(r"/media/([a-f0-9]{32}\.(?:png|jpe?g|webp|gif))(?![\w.])")

SCHEMA = (
    "CREATE TABLE metadata (key TEXT PRIMARY KEY, payload TEXT NOT NULL)",
    "CREATE TABLE entries (collection TEXT, id TEXT, status TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(collection,id))",
    "CREATE INDEX entry_status ON entries(collection,status)",
    "CREATE TABLE comments (post_id TEXT, id TEXT, payload TEXT NOT NULL, PRIMARY KEY(post_id,id))",
    "CREATE TABLE stats (post_id TEXT PRIMARY KEY, views INTEGER NOT NULL, day TEXT NOT NULL)",
    "CREATE TABLE reactions (post_id TEXT, kind TEXT, visitor TEXT, PRIMARY KEY(post_id,kind,visitor))",
    "CREATE TABLE public_media (collection TEXT, entry_id TEXT, name TEXT, PRIMARY KEY(collection,entry_id,name))",
    "CREATE INDEX media_name ON public_media(name)",
)


@contextmanager
def database(write=False):
    connection = sqlite3.connect(DATA.with_name("blog.sqlite3"), timeout=10)
    try:
        with connection:
            connection.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            yield connection
    finally:
        connection.close()


def put_entry(db, collection, item):
    db.execute(
        "INSERT INTO entries VALUES (?,?,?,?) ON CONFLICT(collection,id) DO UPDATE SET status=excluded.status,payload=excluded.payload",
        (collection, item["id"], item["status"], json.dumps(item, ensure_ascii=False)),
    )
    db.execute("DELETE FROM public_media WHERE collection=? AND entry_id=?", (collection, item["id"]))
    if item["status"] == "published":
        names = {name for key in ("body", "cover", "detail") for name in MEDIA_URL.findall(item.get(key, ""))}
        db.executemany("INSERT INTO public_media VALUES (?,?,?)", ((collection, item["id"], name) for name in names))


def put_metadata(db, key, value):
    db.execute("INSERT OR REPLACE INTO metadata VALUES (?,?)", (key, json.dumps(value, ensure_ascii=False)))
    if key == "settings":
        db.execute("DELETE FROM public_media WHERE collection='settings' AND entry_id='home-card'")
        db.execute("DELETE FROM public_media WHERE collection='settings' AND entry_id LIKE 'banner-%'")
        for page, banner in value.get("banners", {}).items():
            match = MEDIA_URL.fullmatch(banner.get("image", ""))
            if match:
                db.execute("INSERT INTO public_media VALUES ('settings',?,?)", ("banner-" + page, match[1]))
        db.execute("DELETE FROM public_media WHERE collection='settings' AND entry_id='avatar'")
        avatar = MEDIA_URL.fullmatch(value.get("profile", {}).get("avatar", ""))
        if avatar:
            db.execute("INSERT INTO public_media VALUES ('settings','avatar',?)", (avatar[1],))
        image = MEDIA_URL.fullmatch(value.get("cardImage", ""))
        if image and value.get("cardTitle"):
            db.execute("INSERT INTO public_media VALUES ('settings','home-card',?)", (image.group(1),))


def migrate_home_card(db):
    settings = json.loads(db.execute("SELECT payload FROM metadata WHERE key='settings'").fetchone()[0])
    featured_id = settings.get("featured", "")
    row = db.execute("SELECT payload FROM entries WHERE collection='posts' AND id=? AND status='published'", (featured_id,)).fetchone()
    post = json.loads(row[0]) if row else {}
    for field, old_field in (("cardTitle", "title"), ("cardSummary", "summary"), ("cardImage", "cover"), ("cardImageAlt", "coverAlt")):
        settings.setdefault(field, post.get(old_field, ""))
    put_metadata(db, "settings", settings)
    db.execute("PRAGMA user_version=2")


def initialize_store():
    with database(write=True) as db:
        db.execute("CREATE TABLE IF NOT EXISTS admin_sessions (digest BLOB PRIMARY KEY, expires_at INTEGER NOT NULL)")
        version = db.execute("PRAGMA user_version").fetchone()[0]
        if version == 1:
            migrate_home_card(db)
        if version:
            return
        for statement in SCHEMA:
            db.execute(statement)
        data = legacy_content()
        for key in ("topics", "settings"):
            put_metadata(db, key, data[key])
        for collection in COLLECTIONS:
            for item in data[collection]:
                put_entry(db, collection, item)
        for post_id, comments in data.get("comments", {}).items():
            db.executemany("INSERT INTO comments VALUES (?,?,?)", ((post_id, item["id"], json.dumps(item, ensure_ascii=False)) for item in comments))
        for post_id, stats in data.get("engagement", {}).items():
            db.execute("INSERT INTO stats VALUES (?,?,?)", (post_id, stats["views"], stats["day"]))
            for kind, key in (("like", "likes"), ("view", "visitors")):
                db.executemany("INSERT OR IGNORE INTO reactions VALUES (?,?,?)", ((post_id, kind, visitor) for visitor in stats[key]))
        migrate_home_card(db)


def read_content(db, public=False):
    data = {key: json.loads(value) for key, value in db.execute("SELECT key,payload FROM metadata")}
    for collection in COLLECTIONS:
        data[collection] = []
    query = "SELECT collection,payload FROM entries"
    if public:
        query += " WHERE status='published'"
    for collection, payload in db.execute(query + " ORDER BY rowid"):
        item = json.loads(payload)
        if public:
            item.pop("draft", None)
            item.pop("firstPublishedDate", None)
        data[collection].append(item)
    kinds = list(dict.fromkeys(note["kind"] for note in data["notes"]))
    if public:
        data["noteKinds"] = [k for k in data.get("noteKinds", kinds) if k in kinds]
    else:
        data.setdefault("noteKinds", kinds or ["默认分类"])
    if public:
        published_ids = {item["id"] for item in data["posts"]}
        for project in data["projects"]:
            if "posts" in project:
                project["posts"] = [link for link in project["posts"] if link in published_ids]
            elif project.get("post") not in published_ids:
                project.pop("post", None)
        for item in data["posts"]:
            args = (item["id"],)
            counts = db.execute("""SELECT
                (SELECT count(*) FROM comments WHERE post_id=?1),
                COALESCE((SELECT views FROM stats WHERE post_id=?1),0),
                (SELECT count(*) FROM reactions WHERE post_id=?1 AND kind='like')
            """, args).fetchone()
            item.update(zip(("commentCount","viewCount","likeCount"), counts))
        return data
    data["comments"] = {}
    for post_id, payload in db.execute("SELECT post_id,payload FROM comments ORDER BY rowid"):
        data["comments"].setdefault(post_id, []).append(json.loads(payload))
    data["engagement"] = {post_id: {"views": views, "day": day, "likes": [], "visitors": []}
                          for post_id, views, day in db.execute("SELECT * FROM stats")}
    for post_id, kind, visitor in db.execute("SELECT * FROM reactions ORDER BY rowid"):
        data["engagement"][post_id]["likes" if kind == "like" else "visitors"].append(visitor)
    return data


def save_change(db, change):
    data = read_content(db)
    prior = {key: {item["id"]: deepcopy(item) for item in data[key]} for key in COLLECTIONS}
    prior_settings = data["settings"].copy()
    update_content(data, change)
    for collection in COLLECTIONS:
        for item in data[collection]:
            if item != prior[collection].pop(item["id"], None):
                put_entry(db, collection, item)
        for entry_id in prior[collection]:
            db.execute("DELETE FROM entries WHERE collection=? AND id=?", (collection, entry_id))
            db.execute("DELETE FROM public_media WHERE collection=? AND entry_id=?", (collection, entry_id))
            if collection == "posts":
                for table in ("comments", "stats", "reactions"):
                    db.execute(f"DELETE FROM {table} WHERE post_id=?", (entry_id,))
    if change.get("collection") == "categories":
        for key in ("topics", "noteKinds"):
            put_metadata(db, key, data[key])
    if data["settings"] != prior_settings:
        put_metadata(db, "settings", data["settings"])
    return data


def published_post(db, post_id):
    return db.execute("SELECT 1 FROM entries WHERE collection='posts' AND id=? AND status='published'", (post_id,)).fetchone()


def publish_due_content():
    now = datetime.now(BLOG_TIMEZONE)
    due = """SELECT collection,payload FROM entries
             WHERE collection IN ('posts','notes') AND status='draft'
             AND json_extract(payload,'$.scheduledAt') <= ?"""
    params = (now.isoformat(timespec="minutes")[:16],)
    with database() as db:
        if not db.execute(due + " LIMIT 1", params).fetchone():
            return
    with database(write=True) as db:
        for collection, payload in db.execute(due, params).fetchall():
            item = json.loads(payload)
            item.pop("scheduledAt")
            first_date = item.get("firstPublishedDate") or now.date().isoformat()
            item.update(status="published", date=first_date, firstPublishedDate=first_date)
            put_entry(db, collection, item)


def store_engagement(db, post_id, visitor, action):
    if not published_post(db, post_id):
        raise LookupError("文章不存在或尚未发布。")
    today = date.today().isoformat()
    db.execute("INSERT OR IGNORE INTO stats VALUES (?,0,?)", (post_id, today))
    if action == "view":
        changed = db.execute("UPDATE stats SET day=? WHERE post_id=? AND day<>?", (today, post_id, today))
        if changed.rowcount:
            db.execute("DELETE FROM reactions WHERE post_id=? AND kind='view'", (post_id,))
        added = db.execute("INSERT OR IGNORE INTO reactions VALUES (?,'view',?)", (post_id, visitor))
        if added.rowcount:
            db.execute("UPDATE stats SET views=views+1 WHERE post_id=?", (post_id,))
    elif action == "like":
        db.execute("INSERT OR IGNORE INTO reactions VALUES (?,'like',?)", (post_id, visitor))
    else:
        db.execute("DELETE FROM reactions WHERE post_id=? AND kind='like' AND visitor=?", (post_id, visitor))
    views = db.execute("SELECT views FROM stats WHERE post_id=?", (post_id,)).fetchone()[0]
    count, liked = db.execute("SELECT count(*),max(visitor=?) FROM reactions WHERE post_id=? AND kind='like'", (visitor, post_id)).fetchone()
    return {"viewCount": views, "likeCount": count, "liked": bool(liked)}


def store_comments(db, post_id, payload=None, submit=False):
    if not published_post(db, post_id):
        raise LookupError("这篇文章暂无开放的评论区。")
    comments = [json.loads(value) for (value,) in db.execute("SELECT payload FROM comments WHERE post_id=? ORDER BY rowid", (post_id,))]
    if submit:
        comment = validate_comment(comments, payload)
        db.execute("INSERT INTO comments VALUES (?,?,?)", (post_id, comment["id"], json.dumps(comment, ensure_ascii=False)))
        comments.append(comment)
    return comments
