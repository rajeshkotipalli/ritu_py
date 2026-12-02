"""RITU: Flask server for the storefront in ./static.

Serves the site and three JSON endpoints (orders, contact, newsletter),
stored in SQLite. Prices are read from static/js/data.js and
static/js/config.js, so there is one source of truth. The server
recalculates every total itself and ignores any price sent by a browser.

Run:  python app.py        (development)
      gunicorn app:app     (production, Linux/Mac)   or   waitress-serve app:app (Windows)
"""
import json
import os
import re
import secrets
import sqlite3
import time
from pathlib import Path

from flask import Flask, g, jsonify, request, send_from_directory

ROOT = Path(__file__).parent
STATIC = ROOT / "static"
DB_PATH = Path(os.environ.get("RITU_DB", ROOT / "ritu.db"))

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024  # no request needs more than this


# ---------- Catalogue, read from the same files the browser uses ----------
def load_catalogue():
    data = (STATIC / "js" / "data.js").read_text(encoding="utf-8")
    cfg = (STATIC / "js" / "config.js").read_text(encoding="utf-8")
    prices = {}
    for m in re.finditer(
        r"id:\s*'(\w+)'.*?price:\s*\{\s*50:\s*(\d+),\s*100:\s*(\d+),\s*250:\s*(\d+)\s*\}", data, re.S
    ):
        prices[m.group(1)] = {50: int(m.group(2)), 100: int(m.group(3)), 250: int(m.group(4))}
    if len(prices) != 6:
        raise RuntimeError(f"Expected 6 blends in data.js, found {len(prices)}")

    def num(key):
        m = re.search(rf"{key}:\s*(\d+)", cfg)
        if not m:
            raise RuntimeError(f"{key} missing from config.js")
        return int(m.group(1))

    return prices, {
        "free_from": num("freeShippingFrom"),
        "standard": num("standardShipping"),
        "express": num("expressShipping"),
        "box_fee": num("giftBoxFee"),
    }


PRICES, FEES = load_catalogue()


# ---------- Database ----------
SCHEMA = """
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, created REAL NOT NULL, name TEXT, email TEXT, phone TEXT,
  address TEXT, city TEXT, state TEXT, pin TEXT, method TEXT, pay TEXT,
  lines TEXT NOT NULL, subtotal INTEGER, shipping INTEGER, total INTEGER, status TEXT DEFAULT 'new');
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, created REAL, name TEXT, email TEXT, topic TEXT, message TEXT);
CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, created REAL);
"""


def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(_):
    conn = g.pop("db", None)
    if conn:
        conn.close()


with sqlite3.connect(DB_PATH) as _c:
    _c.executescript(SCHEMA)


# ---------- Validation ----------
STATES = {
    "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
    "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
    "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
    "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
    "West Bengal",
}
EMAIL = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


class Invalid(Exception):
    def __init__(self, field, message):
        self.field, self.message = field, message


def text(d, key, lo, hi, label):
    v = d.get(key)
    v = v.strip() if isinstance(v, str) else ""
    if not lo <= len(v) <= hi:
        raise Invalid(key, label)
    return v


def customer(d):
    if not isinstance(d, dict):
        raise Invalid("customer", "Missing customer details.")
    out = {
        "name": text(d, "name", 2, 80, "Enter your full name."),
        "email": text(d, "email", 5, 120, "Enter a valid email address."),
        "address": text(d, "address", 6, 160, "Enter your house number and street."),
        "city": text(d, "city", 2, 60, "Enter your town or city."),
    }
    if not EMAIL.match(out["email"]):
        raise Invalid("email", "Enter a valid email address.")
    phone = re.sub(r"[\s-]", "", str(d.get("phone", "")))
    phone = re.sub(r"^(\+91|0)", "", phone)
    if not re.fullmatch(r"[6-9]\d{9}", phone):
        raise Invalid("phone", "Enter a 10-digit Indian mobile number.")
    out["phone"] = phone
    if d.get("state") not in STATES:
        raise Invalid("state", "Choose your state.")
    out["state"] = d["state"]
    pin = str(d.get("pin", "")).strip()
    if not re.fullmatch(r"[1-9]\d{5}", pin):
        raise Invalid("pin", "Enter a 6-digit PIN code.")
    out["pin"] = pin
    return out


def price_lines(raw):
    """Return (clean_lines, subtotal) with prices taken from the catalogue only."""
    if not isinstance(raw, list) or not 1 <= len(raw) <= 30:
        raise Invalid("lines", "Your bag is empty.")
    clean, subtotal = [], 0
    for l in raw:
        if not isinstance(l, dict):
            raise Invalid("lines", "Invalid item in bag.")
        qty = l.get("qty")
        if not isinstance(qty, int) or isinstance(qty, bool) or not 1 <= qty <= 20:
            raise Invalid("lines", "Invalid quantity.")
        if l.get("type") == "tin":
            size, bid = l.get("size"), l.get("id")
            if bid not in PRICES or size not in PRICES[bid]:
                raise Invalid("lines", "An item in your bag is no longer available.")
            unit = PRICES[bid][size]
            clean.append({"type": "tin", "id": bid, "size": size, "qty": qty, "unit": unit})
        elif l.get("type") == "box":
            tins, note = l.get("tins"), l.get("note", "")
            if not (isinstance(tins, list) and len(tins) in (3, 6) and all(t in PRICES for t in tins)):
                raise Invalid("lines", "Invalid gift box.")
            if not isinstance(note, str) or len(note) > 140:
                raise Invalid("lines", "Gift note is too long.")
            unit = sum(PRICES[t][100] for t in tins) + FEES["box_fee"]
            clean.append({"type": "box", "tins": tins, "note": note.strip(), "qty": qty, "unit": unit})
        else:
            raise Invalid("lines", "Invalid item in bag.")
        subtotal += unit * qty
    return clean, subtotal


def shipping(subtotal, method):
    if method == "express":
        return FEES["express"]
    return 0 if subtotal >= FEES["free_from"] else FEES["standard"]


@app.errorhandler(Invalid)
def bad(e):
    return jsonify(error=e.message, field=e.field), 400


@app.errorhandler(413)
def too_big(_):
    return jsonify(error="Request too large."), 413


def body():
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        raise Invalid("body", "Send a JSON object.")
    return d


# Very small per-IP limiter so a script cannot flood the database.
_hits = {}


def limited(limit=20, window=60):
    ip, now = request.remote_addr or "?", time.time()
    recent = [t for t in _hits.get(ip, []) if now - t < window]
    recent.append(now)
    _hits[ip] = recent
    return len(recent) > limit


@app.before_request
def throttle():
    if request.method == "POST" and limited():
        return jsonify(error="Too many requests. Wait a minute and try again."), 429


# ---------- API ----------
@app.post("/api/orders")
def create_order():
    d = body()
    cust = customer(d.get("customer"))
    method = d.get("method")
    if method not in ("standard", "express"):
        raise Invalid("method", "Choose a delivery speed.")
    pay = d.get("pay")
    if pay not in ("Cash on delivery", "UPI on delivery"):
        raise Invalid("pay", "Choose a payment method.")
    lines, subtotal = price_lines(d.get("lines"))
    ship = shipping(subtotal, method)
    total = subtotal + ship
    order_id = "RT-" + secrets.token_hex(4).upper()
    db().execute(
        "INSERT INTO orders (id, created, name, email, phone, address, city, state, pin, method, pay, lines, subtotal, shipping, total)"
        " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (order_id, time.time(), cust["name"], cust["email"], cust["phone"], cust["address"], cust["city"],
         cust["state"], cust["pin"], method, pay, json.dumps(lines), subtotal, ship, total),
    )
    db().commit()
    return jsonify(id=order_id, subtotal=subtotal, shipping=ship, total=total), 201


@app.post("/api/contact")
def contact():
    d = body()
    name = text(d, "name", 2, 80, "Enter your name.")
    email = text(d, "email", 5, 120, "Enter a valid email address.")
    if not EMAIL.match(email):
        raise Invalid("email", "Enter a valid email address.")
    topic = d.get("topic") if d.get("topic") in ("An order", "A blend", "Bulk or corporate gifts", "Something else") else "Something else"
    message = text(d, "message", 10, 1500, "Write at least 10 characters so we can help.")
    db().execute("INSERT INTO messages (created, name, email, topic, message) VALUES (?,?,?,?,?)",
                 (time.time(), name, email, topic, message))
    db().commit()
    return jsonify(ok=True), 201


@app.post("/api/newsletter")
def newsletter():
    email = text(body(), "email", 5, 120, "Enter a valid email address.").lower()
    if not EMAIL.match(email):
        raise Invalid("email", "Enter a valid email address.")
    db().execute("INSERT OR IGNORE INTO subscribers (email, created) VALUES (?,?)", (email, time.time()))
    db().commit()
    return jsonify(ok=True), 201


# ---------- Site ----------
@app.get("/")
def index():
    return send_from_directory(STATIC, "index.html")


@app.get("/<path:path>")
def files(path):
    if path.startswith("api/"):
        return jsonify(error="Not found."), 404
    resp = send_from_directory(STATIC, path)
    resp.headers["Cache-Control"] = "public, max-age=3600" if path.startswith("assets/") else "no-cache"
    return resp


@app.after_request
def headers(resp):
    resp.headers.setdefault("X-Content-Type-Options", "nosniff")
    resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return resp


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 8000)), debug=bool(os.environ.get("DEBUG")))
