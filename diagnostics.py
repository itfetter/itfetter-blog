"""Bounded, administrator-only request diagnostics. Never store raw URLs or payloads."""
import os
import json
from ipaddress import ip_address
import logging
import re
import secrets
import sys
import traceback
from collections import deque
from datetime import datetime, timezone
from logging.handlers import RotatingFileHandler
from time import monotonic
from urllib.parse import parse_qs, urlsplit

from content_store import DATA

PATH = DATA.with_name("requests.log")
writer = logging.getLogger("blog.requests")
writer.propagate = False
writer.setLevel(logging.INFO)
writer.addHandler(RotatingFileHandler(PATH, maxBytes=2**20, backupCount=2, encoding="utf8", delay=True))
ROUTES = {"/api/post-stats", "/api/comments", "/admin", "/admin/login", "/admin/logout",
          "/admin/password", "/admin/content", "/admin/media", "/admin/cover", "/api/client-error"}
ACTIONS = ("view","like","unlike","comment","reply","save","withdraw","schedule","cancel_schedule",
           "delete","remove","generate","order","rename","add","status","publish","draft")
ERRORS = ("请重新登录后台。","文章不存在或尚未发布。","这篇文章暂无开放的评论区。","未知的统计操作。",
          "评论格式有误。","回复的评论已不存在。","文件未能保存，请检查项目目录是否可写。",
          "每张图片最大 8 MB。","图片保存失败，请重试。","提交内容格式有误或过长。")


CLIENT_FILES = ("index.html","admin","content.js","editor.js","markdown.js","search.js",
                "cover.js","lighthouse.js","diagnostics.js","styles.css")
CLIENT_MESSAGE = re.compile(
    r"[a-zA-Z_$][a-zA-Z0-9_$]{0,39}(?:\.[a-zA-Z0-9_$]{1,30})? is (?:not defined|not a function)"
    r"|Cannot read properties of (?:null|undefined)|Failed to fetch|Script error\."
)


def log_level(row):
    status = row.get("status")
    if row.get("clientError") or not status or status >= 500:
        return "错误"
    if status >= 400 or row.get("exception") or row.get("ms", 0) >= 1000:
        return "警告"
    return "信息"


def recent():
    rows = deque(maxlen=1000)
    for path in (PATH.with_suffix(".log.2"), PATH.with_suffix(".log.1"), PATH):
        try:
            with path.open(encoding="utf8", errors="replace") as stream:
                rows.extend(stream)
        except FileNotFoundError:
            continue
    records = []
    for line in reversed(rows):
        try:
            row = json.loads(line)
            records.append(dict(row, level=log_level(row)))
        except json.JSONDecodeError:
            continue
    return records


PAGES = ("home","archive","post","notes","projects","about","note","project","admin",
         "admin/overview","admin/posts","admin/notes","admin/projects","admin/settings","admin/categories","admin/logs")


def request_origin(ua, marker):
    if marker == "verification":
        return "自动验收（自报）"
    if re.search(r"bot|crawler|spider", ua, re.I):
        return "爬虫（推断）"
    if re.search(r"Headless|PowerShell|curl/|wget/|python-|Postman|Playwright", ua, re.I):
        return "自动化工具（推断）"
    return "浏览器（推断）" if "Mozilla/" in ua else "未知"


class Diagnostics:
    trust_local_proxy = False

    def record_client(self, ua):
        peer = ip_address(self.client_address[0])
        source = self.headers.get("X-Real-IP")
        address = peer
        if self.trust_local_proxy and peer.is_loopback and source:
            try:
                address = ip_address(source.strip())
            except ValueError:
                pass
        agent = re.sub(r"(?i)\b(?:bearer|token|password|cookie|authorization|api[_-]?key)[\s:=]+.*", "[已隐藏]", ua)
        self.trace.update(ip=str(address), ipSource="本机反向代理" if address != peer else "直连",
                          userAgent=" ".join(agent.split())[:512],
                          source=request_origin(ua, self.headers.get("X-Blog-Source")),
                          version=os.environ.get("BLOG_REVISION", "本地开发"))

    def client_error(self):
        size = self.headers.get("Content-Length","")
        if self.headers.get_content_type() != "application/json" or not re.fullmatch("[0-9]{1,3}",size):
            return self.send_error(400)
        try:
            data = json.loads(self.rfile.read(int(size)))
        except (ValueError, UnicodeError):
            return self.send_error(400)
        if not isinstance(data,dict) or data.get("kind") not in ("TypeError","ReferenceError","SyntaxError","Error","rejection","network","resource","RangeError"):
            return self.send_error(400)
        self.link_click(data.get("clickId"))
        self.trace["clientError"] = data["kind"]
        if data.get("action") in ("like","submit","search","button","link","input","load"):
            self.trace["action"] = data["action"]
        for key in ("page","previous"):
            if data.get(key) in PAGES:
                self.trace[key] = data[key]
        if data.get("file") in CLIENT_FILES:
            self.trace["script"] = data["file"]
        for key in ("line","column"):
            if type(data.get(key)) is int and 0 < data[key] < 100000:
                self.trace[key] = data[key]
        message = data.get("message")
        if isinstance(message,str) and CLIENT_MESSAGE.fullmatch(message):
            self.trace["message"] = message
        frames = data.get("frames")
        if isinstance(frames,list):
            safe = [frame for frame in frames[:5] if isinstance(frame,str)
                    and frame.split(":")[0] in CLIENT_FILES
                    and re.fullmatch(r"[a-z.]+:[0-9]{1,5}:[0-9]{1,5}",frame)]
            if safe:
                self.trace["frames"] = safe
        if isinstance(data.get("endpoint"),str) and data["endpoint"] in ROUTES:
            self.trace["endpoint"] = data["endpoint"]
        self.send_content(204,b"","text/plain")

    def log_message(self, format, *args):
        # The default access log includes the unfiltered query string.
        pass

    def send_response(self, code, message=None):
        self.status = int(code)
        super().send_response(code, message)
        if getattr(self, "trace", None):
            self.send_header("X-Request-ID", self.trace["id"])

    def dispatch(self, handler):
        self.status = 0
        self.trace = None
        started = monotonic()
        url = urlsplit(self.path)
        if url.path in ROUTES or url.path.startswith(("/media/", "/admin/media/")):
            kind = self.headers.get_content_type() if "Content-Type" in self.headers else None
            length = self.headers.get("Content-Length","0")
            self.trace = dict(time=datetime.now(timezone.utc).isoformat(timespec="seconds"),
                              id=secrets.token_hex(8), method=self.command,
                              path=url.path if url.path in ROUTES else "/media/*",
                              headers={"Content-Type":kind if kind in ("application/json","application/x-www-form-urlencoded","image/png","image/jpeg","image/webp","image/gif","text/plain") else ("other" if kind else None),
                                       "Content-Length":int(length) if re.fullmatch("[0-9]{1,10}",length) else None})
            ua = self.headers.get("User-Agent","")
            self.record_client(ua)
            self.trace["browser"] = next((name for name in ("Edg","Chrome","Firefox","Safari") if name+"/" in ua), "其他")
            self.trace["device"] = "移动端" if "Mobile" in ua else "桌面或其他"
            if url.path.startswith("/api/") and url.path != "/api/client-error":
                self.trace["actor"] = "访客"
            for key in ("page","previous"):
                value = self.headers.get("X-Blog-"+key)
                if value in PAGES:
                    self.trace[key] = value
            self.link_click(self.headers.get("X-Click-ID"))
            if url.path in ("/api/comments","/api/post-stats"):
                self.identify(parse_qs(url.query).get("post",[""])[0])
        try:
            handler()
        except (BrokenPipeError, ConnectionResetError):
            if self.trace:
                self.trace["exception"] = "disconnected"
        except Exception as exc:
            if not self.trace:
                raise
            self.failure(exc)
            if not self.status:
                self.send_json(500, {"error":"服务暂时不可用。"})
        finally:
            if self.trace and (self.trace["path"] != "/media/*" or self.status >= 400):
                self.trace.update(status=self.status, ms=round((monotonic()-started)*1000,1))
                writer.info(json.dumps(self.trace,ensure_ascii=False))

    def failure(self, exc):
        frames = traceback.extract_tb(exc.__traceback__)
        if not frames:
            return
        self.trace["frames"] = [f"{os.path.basename(f.filename)}:{f.lineno} {f.name}" for f in frames[-6:]]
        frame = frames[-1]
        self.trace.update(exception=type(exc).__name__, location=f"{frame.name}:{frame.lineno}")

    def link_click(self, value):
        if isinstance(value,str) and re.fullmatch("[a-f0-9]{16}",value):
            self.trace["clickId"] = value

    def identify(self, value):
        if isinstance(value,str) and re.fullmatch("[a-f0-9]{12}",value):
            self.trace["contentId"] = value

    def operation(self, payload):
        if not isinstance(payload,dict):
            return
        collection = payload.get("collection")
        if collection in ("posts","projects","notes","settings","categories"):
            self.trace["collection"] = collection
        self.identify(payload.get("id"))
        item = payload.get("item")
        if isinstance(item,dict) and item.get("status") in ("draft","published"):
            self.trace["targetStatus"] = item["status"]
        action = payload.get("action","save")
        if action in ACTIONS:
            self.trace["action"] = action

    def summarize(self, status, data):
        if not self.trace:
            return
        if status >= 400:
            exc = sys.exc_info()[1]
            if exc:
                self.failure(exc)
            if isinstance(data,dict) and data.get("error") in ERRORS:
                self.trace["error"] = data["error"]
        elif isinstance(data,list):
            self.trace["count"] = len(data)
        elif isinstance(data,dict):
            self.trace["result"] = {k:data[k] for k in ("viewCount","likeCount","liked","configured")
                                    if type(data.get(k)) in (bool,int)}
