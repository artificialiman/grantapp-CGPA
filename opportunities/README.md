# opportunities/

`calendar-2026-27.json` is the only file here you edit. Everything else is generated from it:

```
python3 scripts/build-deadline-feed.py          # rewrite the feed, the .ics and the HTML
python3 scripts/build-deadline-feed.py --check  # what CI runs
```

## Entry fields

| Field | Meaning |
|---|---|
| `name`, `route` | award and the specific round or channel |
| `funding` | `gov` government, `uni` university, `fdn` foundation/partner, `co` company, `dev` development bank, `tbd` unknown |
| `levels` | any of `ug`, `pg` (master's), `phd`, `fel` (fellowship), `int` (internship), `ent` (enterprise) |
| `nigeria` | `open` (Nigerians apply on this route), `route` (a Nigerian channel exists; see note), `check` (eligibility unconfirmed), `no` (not open), `ended` (scheme closed) |
| `nigeria_note` | the fact behind the tag |
| `status` | `confirmed`, `typical` (expected from the last cycle), `closed`, `none`, `varies`, `unconfirmed`, `past`, `ended` |
| `opens`, `deadline` | `YYYY-MM-DD` or null |
| `deadline_note` | time zone, course-dependent dates, or why a date is expected |
| `source` | official page |
| `origin` | `original` (rows 1–91 of the 2026–27 workbook) or `added` |
| `duplicate_of` | set on repeat listings; kept in the printed calendar, left out of the app feed and the .ics |

Only `open`, `route` and `check` rows with a date reach the app and the calendar file.
