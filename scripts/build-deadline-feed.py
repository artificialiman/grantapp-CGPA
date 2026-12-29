#!/usr/bin/env python3
"""Build the opportunity-deadline outputs from one cold source file.

Source (hand-edited, committed):
    opportunities/calendar-2026-27.json

Outputs (generated, committed, never hand-edited):
    static/feeds/deadlines.json   compact feed the app reads offline (precached by the service worker)
    static/feeds/deadlines.ics    phone-calendar file with alarms 7 days and 1 day before each deadline
    opportunities/calendar-2026-27.html   self-contained printable calendar and directory

Why this shape: one source, three readers. The app, the phone calendar and the printed sheet
cannot disagree, because none of them is edited by hand (doctrine 2.2: cold data lives in git).
CGPA only relays dates here; listing and matching stay with the sister app (INVARIANTS #10).

Usage:
    python3 scripts/build-deadline-feed.py          write all outputs
    python3 scripts/build-deadline-feed.py --check  exit 1 if any output is stale (CI)
Standard library only.
"""
from __future__ import annotations

import datetime as dt
import html
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "opportunities" / "calendar-2026-27.json"
OUT_JSON = ROOT / "static" / "feeds" / "deadlines.json"
OUT_ICS = ROOT / "static" / "feeds" / "deadlines.ics"
OUT_HTML = ROOT / "opportunities" / "calendar-2026-27.html"

FEED_ACCESS = {"open", "route", "check"}  # what a Nigerian student is shown
LEVELS = {"ug": "Undergraduate", "pg": "Master's", "phd": "PhD", "fel": "Fellowship",
          "int": "Internship", "ent": "Enterprise"}
FUNDING = {"gov": "Government / public", "uni": "University", "fdn": "Foundation / partner",
           "co": "Company / industry", "dev": "Development bank", "tbd": "To identify"}
ACCESS = {"open": "Open to Nigerians", "route": "Nigerian route differs", "check": "Confirm eligibility",
          "no": "Not open to Nigerians", "ended": "Scheme ended"}
MAX_FEED_BYTES = 30_000


def load() -> dict:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    for e in data["entries"]:
        for k in ("deadline", "opens"):
            if e.get(k):
                dt.date.fromisoformat(e[k])  # fail loudly on a bad date
        assert e["nigeria"] in ACCESS, e["id"]
        assert e["funding"] in FUNDING, e["id"]
        assert all(l in LEVELS for l in e["levels"]), e["id"]
    return data


def build_feed(data: dict) -> str:
    items = []
    for e in data["entries"]:
        if e["nigeria"] not in FEED_ACCESS or e.get("duplicate_of") or not (e.get("deadline") or e.get("opens")):
            continue
        item = {"id": e["id"], "n": e["name"], "r": e["route"], "f": e["funding"], "l": e["levels"],
                "a": e["nigeria"], "s": e["status"], "u": e["source"]}
        if e.get("deadline"):
            item["d"] = e["deadline"]
        if e.get("opens"):
            item["o"] = e["opens"]
        if e.get("deadline_note"):
            item["dn"] = e["deadline_note"]
        items.append(item)
    items.sort(key=lambda i: i.get("d") or i.get("o"))
    feed = {"v": 1, "checked": data["checked"], "items": items}
    text = json.dumps(feed, ensure_ascii=False, separators=(",", ":")) + "\n"
    if len(text.encode()) > MAX_FEED_BYTES:
        sys.exit(f"feed is {len(text.encode())} bytes; limit {MAX_FEED_BYTES}")
    return text


def ics_escape(s: str) -> str:
    return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def ics_fold(line: str) -> str:
    out, b = [], line.encode()
    while len(b) > 74:
        cut = 74
        while (b[cut] & 0xC0) == 0x80:  # do not split a UTF-8 character
            cut -= 1
        out.append(b[:cut].decode())
        b = b" " + b[cut:]
    out.append(b.decode())
    return "\r\n".join(out)


def build_ics(data: dict) -> str:
    stamp = data["checked"].replace("-", "") + "T000000Z"
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Grant CGPA//Opportunity deadlines//EN",
             "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Scholarship deadlines (Nigeria)"]
    for e in data["entries"]:
        if e["nigeria"] not in FEED_ACCESS or e.get("duplicate_of"):
            continue
        for kind in ("deadline", "opens"):
            day = e.get(kind)
            if not day:
                continue
            d0 = dt.date.fromisoformat(day)
            label = "Deadline" if kind == "deadline" else "Opens"
            desc = f"{e['route']}. {ACCESS[e['nigeria']]}: {e['nigeria_note']}"
            if kind == "deadline" and e.get("deadline_note"):
                desc += f" Date note: {e['deadline_note']}."
            if e.get("source"):
                desc += f" Official source: {e['source']}"
            lines += ["BEGIN:VEVENT", f"UID:{e['id']}-{kind}@grantcgpa", f"DTSTAMP:{stamp}",
                      f"DTSTART;VALUE=DATE:{d0:%Y%m%d}", f"DTEND;VALUE=DATE:{d0 + dt.timedelta(days=1):%Y%m%d}",
                      f"SUMMARY:{ics_escape(label + ': ' + e['name'])}", f"DESCRIPTION:{ics_escape(desc)}"]
            if e.get("source"):
                lines.append(f"URL:{e['source']}")
            if kind == "deadline":
                for trig, word in (("-P7D", "in 7 days"), ("-P1D", "tomorrow")):
                    lines += ["BEGIN:VALARM", "ACTION:DISPLAY", f"TRIGGER:{trig}",
                              f"DESCRIPTION:{ics_escape(e['name'] + ' closes ' + word)}", "END:VALARM"]
            lines.append("END:VEVENT")
    lines.append("END:VCALENDAR")
    return "\r\n".join(ics_fold(l) for l in lines) + "\r\n"


# ---------------------------------------------------------------- HTML
def fmt(day: str | None) -> str:
    if not day:
        return ""
    d = dt.date.fromisoformat(day)
    return f"{d.day} {d:%b %Y}"


def short(day: str) -> str:
    d = dt.date.fromisoformat(day)
    return f"{d.day} {d:%b}"


CSS = """
:root{--ink:#1d1611;--muted:#6b5d52;--line:#e4d9cf;--paper:#fffdfa;--wash:#f6efe7;--accent:#8a5a2b;
--gov:#dbe9f7;--uni:#dcefe1;--fdn:#ece3f5;--co:#f8e6cf;--dev:#d9efee;--tbd:#eeeeee;
--open:#1f7a45;--route:#8a5a2b;--check:#9a6b00;--no:#9b9b9b;--ended:#9b9b9b;
--font:system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 var(--font)}
main{max-width:1180px;margin:0 auto;padding:28px 20px 60px}
h1{font-size:clamp(24px,4vw,34px);line-height:1.15;margin:0 0 6px;letter-spacing:-.01em}
h2{font-size:19px;margin:34px 0 10px;padding-bottom:6px;border-bottom:2px solid var(--ink)}
p{margin:0 0 10px}.muted{color:var(--muted)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:18px 0}
.stat{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#fff}
.stat b{display:block;font-size:24px;line-height:1.1}.stat span{color:var(--muted);font-size:13px}
.legend{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:13px;margin:8px 0}
.sw{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-right:6px;border:1px solid rgba(0,0,0,.08)}
.tag{display:inline-block;font-size:11.5px;font-weight:600;padding:1px 7px;border-radius:99px;border:1px solid currentColor;white-space:nowrap}
.a-open{color:var(--open)}.a-route{color:var(--route)}.a-check{color:var(--check)}.a-no,.a-ended{color:var(--no)}
.soon{list-style:none;padding:0;margin:0;display:grid;gap:6px}
.soon li{display:grid;grid-template-columns:92px 1fr auto;gap:10px;align-items:baseline;padding:8px 10px;border-radius:8px;background:var(--wash)}
.soon .d{font-weight:700;font-variant-numeric:tabular-nums}.soon .r{color:var(--muted);font-size:13px}
.months{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.month{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff}
.month h3{margin:0;padding:6px 10px;font-size:13px;background:var(--ink);color:#fff;letter-spacing:.02em}
.month ul{list-style:none;margin:0;padding:6px;display:grid;gap:4px}
.month li{font-size:12.5px;line-height:1.3;padding:5px 7px;border-radius:5px}
.month li a{color:inherit;text-decoration:none}.month li.dim{opacity:.45;text-decoration:line-through}
.f-gov{background:var(--gov)}.f-uni{background:var(--uni)}.f-fdn{background:var(--fdn)}.f-co{background:var(--co)}.f-dev{background:var(--dev)}.f-tbd{background:var(--tbd)}
.month li.add{box-shadow:inset 3px 0 0 var(--accent)}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}
.filters select,.filters input{font:inherit;font-size:14px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:#fff;min-height:38px}
.tablewrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:#fff}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:left;vertical-align:top;padding:7px 9px;border-bottom:1px solid var(--line)}
th{position:sticky;top:0;background:var(--wash);font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
td.num{color:var(--muted);font-variant-numeric:tabular-nums}td.date{white-space:nowrap;font-variant-numeric:tabular-nums}
td a{color:var(--accent)}tr.add td:first-child{box-shadow:inset 3px 0 0 var(--accent)}
.note{font-size:12.5px;color:var(--muted);margin-top:2px}
ol.changes{padding-left:20px}ol.changes li{margin-bottom:6px}
footer{margin-top:40px;font-size:12px;color:var(--muted)}
@media (max-width:640px){main{padding:18px 12px 40px}.soon li{grid-template-columns:72px 1fr}.soon li .tag{grid-column:2;justify-self:start}
 th:nth-child(4),td:nth-child(4),th:nth-child(5),td:nth-child(5){display:none}}
@media print{@page{size:A4 landscape;margin:10mm}body{font-size:10.5px;background:#fff}main{max-width:none;padding:0}
 .filters{display:none}.tablewrap{overflow:visible;border:0}th{position:static}
 h2{break-after:avoid}.month,.soon li,tr{break-inside:avoid}a{text-decoration:none}
 *{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
"""

JS = """
(function(){var q=document.getElementById('q'),a=document.getElementById('fa'),l=document.getElementById('fl'),s=document.getElementById('fs');
var rows=[].slice.call(document.querySelectorAll('#dir tbody tr'));
function run(){var t=(q.value||'').toLowerCase();rows.forEach(function(r){var ok=(!t||r.textContent.toLowerCase().indexOf(t)>-1)
&&(!a.value||r.dataset.a===a.value||(a.value==='yes'&&(r.dataset.a==='open'||r.dataset.a==='route')))
&&(!l.value||(' '+r.dataset.l+' ').indexOf(' '+l.value+' ')>-1)&&(!s.value||r.dataset.s===s.value);r.hidden=!ok});}
[q,a,l,s].forEach(function(el){el.addEventListener('input',run)});})();
"""


def build_html(data: dict) -> str:
    E = data["entries"]
    today = dt.date.fromisoformat(data["checked"])
    esc = html.escape
    count = {k: sum(1 for e in E if e["nigeria"] == k) for k in ACCESS}
    added = sum(1 for e in E if e["origin"] == "added")

    def tag(e):
        return f'<span class="tag a-{e["nigeria"]}">{ACCESS[e["nigeria"]]}</span>'

    # next 90 days, Nigerian-accessible only
    horizon = today + dt.timedelta(days=90)
    soon = sorted((e for e in E if e.get("deadline") and e["nigeria"] in FEED_ACCESS and not e.get("duplicate_of")
                   and today <= dt.date.fromisoformat(e["deadline"]) <= horizon), key=lambda e: e["deadline"])
    soon_html = "".join(
        f'<li><span class="d">{short(e["deadline"])}</span><span><b>{esc(e["name"])}</b> '
        f'<span class="r">— {esc(e["route"])}{(" · " + esc(e["deadline_note"])) if e.get("deadline_note") else ""}</span></span>{tag(e)}</li>'
        for e in soon)

    # month grid Aug 2026 - Aug 2027
    months = []
    y, m = 2026, 8
    while (y, m) <= (2027, 8):
        months.append((y, m))
        m += 1
        if m == 13:
            y, m = y + 1, 1
    cells = []
    for (y, m) in months:
        items = sorted((e for e in E if e.get("deadline") and dt.date.fromisoformat(e["deadline"]).year == y
                        and dt.date.fromisoformat(e["deadline"]).month == m), key=lambda e: e["deadline"])
        lis = "".join(
            f'<li class="f-{e["funding"]}{" dim" if e["nigeria"] in ("no", "ended") else ""}{" add" if e["origin"] == "added" else ""}">'
            f'<a href="{esc(e["source"])}">{dt.date.fromisoformat(e["deadline"]).day} · {esc(e["name"])}</a></li>'
            for e in items) or '<li class="muted">—</li>'
        cells.append(f'<div class="month"><h3>{dt.date(y, m, 1):%B %Y}</h3><ul>{lis}</ul></div>')

    # directory
    rows = []
    for i, e in enumerate(E, 1):
        src = f'<a href="{esc(e["source"])}">official page</a>' if e["source"] else "—"
        dl = fmt(e.get("deadline"))
        if e.get("deadline_note"):
            dl += f'<div class="note">{esc(e["deadline_note"])}</div>'
        rows.append(
            f'<tr class="{"add" if e["origin"] == "added" else ""}" data-a="{e["nigeria"]}" data-l="{" ".join(e["levels"])}" data-s="{e["status"]}">'
            f'<td class="num">{i}</td><td><b>{esc(e["name"])}</b><div class="note">{esc(e["route"])}</div></td>'
            f'<td>{tag(e)}<div class="note">{esc(e["nigeria_note"])}</div></td>'
            f'<td>{FUNDING[e["funding"]]}</td><td>{", ".join(LEVELS[l] for l in e["levels"])}</td>'
            f'<td>{esc(e["status_label"])}</td><td class="date">{fmt(e.get("opens"))}</td><td class="date">{dl}</td><td>{src}</td></tr>')

    level_opts = "".join(f'<option value="{k}">{v}</option>' for k, v in LEVELS.items())
    status_opts = "".join(f'<option value="{k}">{v}</option>' for k, v in sorted(
        {e["status"]: e["status_label"] for e in E}.items()))
    legend_f = "".join(f'<span><i class="sw f-{k}"></i>{v}</span>' for k, v in FUNDING.items())
    legend_a = "".join(f'<span class="tag a-{k}">{v}</span>' for k, v in ACCESS.items())

    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Scholarship Calendar 2026–2027 · Nigeria edition</title><style>{CSS}</style></head>
<body><main>
<h1>Scholarship Calendar 2026–2027 · Nigeria edition</h1>
<p class="muted">Dates checked {fmt(data['checked'])}. Application dates run August 2026 to August 2027. Every row links to its official page; apply by the rules on that page.</p>
<p class="muted">Rows 1–91 come from the 2026–27 workbook curated by IG @natasyastrsyh / TikTok @tasyatravelogue. Each now carries a Nigerian-access tag. Rows 92–{len(E)} are Nigerian and African additions (marked with a brown edge).</p>
<div class="stats">
<div class="stat"><b>{len(E)}</b><span>entries ({added} added)</span></div>
<div class="stat"><b>{count['open']}</b><span>open to Nigerians</span></div>
<div class="stat"><b>{count['route']}</b><span>Nigerian route differs</span></div>
<div class="stat"><b>{count['check']}</b><span>confirm eligibility</span></div>
<div class="stat"><b>{count['no'] + count['ended']}</b><span>not open or ended</span></div>
</div>
<div class="legend"><b>Funding:</b> {legend_f}</div>
<div class="legend"><b>Access:</b> {legend_a}</div>

<h2>Closing in the next 90 days (from {fmt(data['checked'])})</h2>
<ul class="soon">{soon_html}</ul>

<h2>Deadlines by month</h2>
<p class="muted">Struck-through entries are not open to Nigerian applicants. Rows without a fixed date appear in the directory only.</p>
<div class="months">{''.join(cells)}</div>

<h2>Directory</h2>
<div class="filters">
<input id="q" type="search" placeholder="Search name, route, note" aria-label="Search">
<select id="fa" aria-label="Access"><option value="">All access</option><option value="yes">Open or Nigerian route</option>{''.join(f'<option value="{k}">{v}</option>' for k, v in ACCESS.items())}</select>
<select id="fl" aria-label="Level"><option value="">All levels</option>{level_opts}</select>
<select id="fs" aria-label="Status"><option value="">All statuses</option>{status_opts}</select>
</div>
<div class="tablewrap"><table id="dir"><thead><tr><th>#</th><th>Award and route</th><th>Nigerian access</th><th>Funding</th><th>Level</th><th>Date status</th><th>Opens</th><th>Deadline</th><th>Source</th></tr></thead>
<tbody>{''.join(rows)}</tbody></table></div>

<h2>Corrections to the original rows</h2>
<ol class="changes">
<li>Gates Cambridge: the original date (14 Oct) is the U.S.-resident round. Nigerians use the international round, 8 Dec 2026 or 6 Jan 2027 depending on the course.</li>
<li>Chinese Government, MEXT, Fulbright, DAAD, Taiwan and Stipendium Hungaricum were listed through Indonesian channels. Each has a Nigerian channel; the access note names it.</li>
<li>SI Global Professionals had no date. The 2027 scholarship window is 8–24 Feb 2027, after the master's admission round (about 15 Jan 2027).</li>
<li>Erasmus Mundus had no date. Programmes set their own; most 2027 scholarship deadlines fall between 3 and 31 Jan 2027.</li>
<li>Türkiye Scholarships: the standing window is 10 Jan–20 Feb.</li>
<li>MBZUAI and LPDP Batch 2 appear twice in the original; both copies are kept and labelled.</li>
</ol>
<footer>Generated from opportunities/calendar-2026-27.json by scripts/build-deadline-feed.py. Edit the JSON, never this page.</footer>
</main><script>{JS}</script></body></html>
"""


def main() -> int:
    data = load()
    outputs = {OUT_JSON: build_feed(data), OUT_ICS: build_ics(data), OUT_HTML: build_html(data)}
    if "--check" in sys.argv:
        stale = [p for p, t in outputs.items() if not p.exists() or p.read_bytes() != t.encode("utf-8")]
        for p in stale:
            print(f"stale: {p.relative_to(ROOT)} (run python3 scripts/build-deadline-feed.py)")
        return 1 if stale else 0
    for p, t in outputs.items():
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(t, encoding="utf-8", newline="")
        print(f"wrote {p.relative_to(ROOT)} ({len(t.encode())} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
