"""Bounded, administrator-only request diagnostics. Never store raw URLs or payloads."""
import json
import logging
import re
import secrets
import sys
import traceback
from collections import deque
from datetime import datetime, timezone
from html import escape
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


def recent():
    rows = deque(maxlen=200)
    try:
        with PATH.open(encoding="utf8", errors="replace") as stream:
            rows.extend(stream)
    except FileNotFoundError:
        pass
    records = []
    for line in reversed(rows):
        try:
            records.append(json.loads(line))
        except json.JSONDecodeError:
            continue
    return records


def log_page():
    cards = []
    for row in recent():
        failed = row["status"] >= 400 or "clientError" in row or "exception" in row
        summary = " · ".join(str(row[k]) for k in ("status","method","path","action","clientError") if k in row)
        when = row["time"][:19].replace("T"," ")
        details = json.dumps(row, ensure_ascii=False, indent=2)
        style = "failed" if failed else "normal"
        cards.append(f'<details class="{style}"><summary><b>{escape(summary)}</b><br>'
                     f'<small>{when} UTC · {row["ms"]} ms · {row["id"]}</small></summary>'
                     f'<pre>{escape(details)}</pre></details>')
    return ("""<!doctype html><html lang="zh"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>请求日志</title>
<style>html{color-scheme:light dark}.failed b{color:light-dark(#b32420,#ff998f)}#errors:checked~.normal{display:none}label{cursor:pointer}body{max-width:960px;margin:auto;padding:16px;font:15px/1.7 system-ui;color-scheme:light dark;color:CanvasText;background:Canvas;overflow-wrap:anywhere}
summary{padding:14px 4px;cursor:pointer}details{border-bottom:1px solid #8885}pre{white-space:pre-wrap;background:#8881;padding:12px}a{color:LinkText}</style>
<a href="/admin#settings">返回设置</a><h1>请求日志</h1><p>当前文件最近 200 条 · 点击查看详情</p><input id="errors" type="checkbox"><label for="errors">只看异常</label>"""
            + ("".join(cards) or "暂无日志") + "</html>").encode()


class Diagnostics:
    def client_error(self):
        size = self.headers.get("Content-Length","")
        if self.headers.get_content_type() != "application/json" or not re.fullmatch("[0-9]{1,3}",size):
            return self.send_error(400)
        try:
            data = json.loads(self.rfile.read(int(size)))
        except (ValueError, UnicodeError):
            return self.send_error(400)
        if not isinstance(data,dict) or data.get("kind") not in ("TypeError","ReferenceError","SyntaxError","Error","rejection","network"):
            return self.send_error(400)
        self.link_click(data.get("clickId"))
        self.trace["clientError"] = data["kind"]
        if data.get("action") in ("like","submit","search","button","link","input","load"):
            self.trace["action"] = data["action"]
        if data.get("page") in ("home","archive","post","notes","projects","about","admin"):
            self.trace["page"] = data["page"]
        if data.get("file") in ("index.html","editor.js","markdown.js","search.js","cover.js","lighthouse.js"):
            self.trace["script"] = data["file"]
        if type(data.get("line")) is int and 0 < data["line"] < 100000:
            self.trace["line"] = data["line"]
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
        frame = traceback.extract_tb(exc.__traceback__)[-1]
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
