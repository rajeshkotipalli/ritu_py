"""Read what customers have sent.   python manage.py orders|messages|subscribers"""
import json
import sqlite3
import sys
import time
from app import DB_PATH

what = sys.argv[1] if len(sys.argv) > 1 else ""
con = sqlite3.connect(DB_PATH)
con.row_factory = sqlite3.Row
when = lambda t: time.strftime("%d %b %Y %H:%M", time.localtime(t))
if what == "orders":
    for o in con.execute("SELECT * FROM orders ORDER BY created DESC"):
        print(f"\n{o['id']}  {when(o['created'])}  Rs {o['total']}  ({o['method']}, {o['pay']})")
        print(f"  {o['name']}, {o['phone']}, {o['email']}")
        print(f"  {o['address']}, {o['city']}, {o['state']} {o['pin']}")
        for l in json.loads(o["lines"]):
            what_ = f"{l['id']} {l['size']} g" if l["type"] == "tin" else "gift box: " + ", ".join(l["tins"]) + (f" | note: {l['note']}" if l["note"] else "")
            print(f"  - {l['qty']} x {what_}  @ Rs {l['unit']}")
elif what == "messages":
    for m in con.execute("SELECT * FROM messages ORDER BY created DESC"):
        print(f"\n{when(m['created'])}  {m['name']} <{m['email']}>  [{m['topic']}]\n  {m['message']}")
elif what == "subscribers":
    for s in con.execute("SELECT * FROM subscribers ORDER BY created"):
        print(s["email"], when(s["created"]))
else:
    print(__doc__)
