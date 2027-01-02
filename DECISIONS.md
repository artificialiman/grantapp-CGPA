# DECISIONS.md — GrantApp CGPA

Append-only log of founder decisions that resolved a genuine fork —
not a running commentary, just the decision, the date, and enough
context that INVARIANTS.md/DATA_DICTIONARY.md's cross-references back
to this file mean something. Never edit a past entry; if a decision
changes, add a new entry that supersedes it and say so explicitly.

---

## 2026-09-11 — Infrastructure ownership
**Decision:** Shared Supabase project with UTME, separated by Postgres
schema (`cgpa` vs UTME's `public`) — not a new project.
**Context:** The org is at its free-tier 2-project limit (confirmed by
an actual rejected project-creation attempt, not assumed) — the same
limit found earlier this session when checking grantapp-shell's org.
Schema-level separation keeps no table names colliding and no RLS
policy crossing schemas, matching the doctrine's "fully separate
suites" rule as closely as one Postgres instance allows. Both schemas
share `auth.users` (one login can hold both a UTME and a CGPA account)
— that's the only shared surface, same as ROLE_ADMIN being the one
deliberately shared tool across both products. See
`supabase/migrations/20260911070251_cgpa_0001_init.sql`.
**Vercel:** still unresolved as of this entry — check current project
list before assuming either way.

## 2026-09-11 — Taxonomy/mastery engine
**Decision:** Reuse GrantApp UTME's taxonomy engine as the starting
shape (multi-tag arrays across a cognitive-pattern axis and an
information-type axis), not a separate scheme built from scratch.
**Context:** PROJECT_BRIEF had flagged this explicitly as undecided.
Founder's stated condition: CGPA's real vocabulary will need to grow
well past UTME's fixed set, since a whole degree across 7 faculties has
far more curriculum breadth than UTME's national syllabus — "iterative."
**Resolved as:** INVARIANTS.md #17, and the new `taxonomy_tags` table in
DATA_DICTIONARY.md (a real, growable table seeded with UTME's exact
baseline as `scope: global`, extended per-faculty as real content
surfaces gaps) rather than a hardcoded value list.

## 2026-09-11 — Visual brand
**Decision:** Another agent is forking the grantapp-shell codebase as
CGPA's starting point (not a from-scratch build, not an extracted
shared-package approach).
**Context:** Asked whether CGPA gets a standalone brand/BRAND.md or
shares grantapp-shell's design tokens via a real package; founder's
answer describes a third option (repo fork) neither offered choice
anticipated. BRAND.md still needs writing once the fork lands and it's
clear what, if anything, gets reskinned versus kept as-is.

## 2026-09-11 — Visual brand SUPERSEDES the entry above
**Decision:** NOT a full grantapp-shell repo fork. Only the design
tokens/style guide (grantapp-shell's DESIGN_SYSTEM.md + the reusable
parts of app.css — surfaces, typography, buttons, forms, the grain
overlay) get reused. Everything else — routes, auth flow, schema,
onboarding, quiz-UI — is a custom SvelteKit app built directly to
cgpa-state-of-play.md, not derived from grantapp-shell's code.
**Context:** Two different builds were in flight simultaneously — one
agent had started a full-repo fork (the entry directly above this one),
another had already scaffolded a from-scratch app reusing only the
design tokens, on the understanding that "fork" meant style guide only.
Founder's explicit resolution: keep the custom app, stop the full-repo
fork.
**Status as of this entry:** the custom app (auth: signup/login, device
fingerprinting, 2-device self-serve limit; schema: cgpa.students/
faculties/departments/courses/devices) is built and pushed. If the
other agent's full-repo fork produced anything not yet superseded by
this entry, it should be discarded in favor of the custom build,
not merged alongside it.

## 2026-09-13 — Onboarding-flow merge EXECUTED
**Status update to the 2026-09-12 19:57 UTC entry above:** the merge
strategy recorded there has now been carried out (commit 280f747,
performed by Sloww standing in for Arty, who is currently paused).
`obase`'s `/faculties/*` route tree is live on `main` as the canonical
onboarding flow; `sloww`'s parallel `/onboarding/*` routes have been
deleted. All of `sloww`'s other screens (Tools nav, Transcript tracker,
Path-to-first-class, CGPA calculator/converter, Upload Course Material,
WhatsApp Groups) are merged in and rewired to point at `/faculties/*`.
Migration filename collision resolved (sloww's two migrations renamed
0003->0005, 0004->0006). EXPERIENCE_CONTEXT.md and glow-shimmer-
motion.css from the beforemerge_12-09/ upload are now live at their
real paths and wired into the app. Full build verified clean post-merge.

## 2026-10-30 — Final-lap answers (offline-first, ownership, money, compliance)
**Source:** the founder's answers to the intake doc ("GrantApp CGPA —
Context, Standards and Invariants") and his closing notes. Recorded as
stated. Items that conflict with an earlier invariant, with the law as
read, or with another answer are listed under **Unresolved** and are
NOT silently resolved.

**Decided**
- **Offline first.** The whole app installs on the phone with at least
  500 questions across all tracks. Online is for updates, feedback and
  progress only. A weekly update never exceeds 50 MB and the app always
  asks before downloading in the background.
- **Answers ship with the questions (fork F-1 = yes).** Correct answer and
  explanation live on the device so a test works end to end offline.
  This SUPERSEDES the CGPA default that answer keys stay on the server.
  Auth and device-binding files remain founder-only.
- **Ownership.** manchi (agent 001) vets questions, gates merges and
  applies migrations; obase writes content; sloww owns screens and
  navigation with full creative latitude; the iman agent owns audit
  files, export, permissions, API and "govtech". Student data requests
  reach the founder on WhatsApp, who routes them. Compliance decisions are
  never made by an agent alone.
- **Questions.** One bank serves every department that carries the same
  course (F-2 = yes). Build the entire platform whatever the December
  course list (F-3). Tag `Computation (skill)` is kept (F-4).
- **Onboarding and session.** Biodata, programme and target scores are
  taken at onboarding; a remember-me session is kept on the device.
- **Navigation.** Years are never blocked: a student states their year and
  may take any year's tests. After a skippable tour, a student does not see
  other faculties' pathways. Analytics gets shimmer animation. The navigation
  between pages, analytics and settings is to be redesigned.
- **Money.** Budget stays zero. Features unlock after payment via a
  WhatsApp link (profile to be supplied). Donations fund the other
  programmes. Traffic is to be spread over several Supabase accounts for
  the same project.
- **Working setup.** manchi runs in the desktop app and the VS Code
  extension; the other agents run on the web and commit on GitHub web.
  Market is scholars and researchers only; an API for outside developers
  comes later.
- **Deletion and age.** Deletion is initiated by the client. The founder
  states there is no age limit.

**Unresolved (named, not guessed)**
1. Feedback timing: after each question, or after the whole test.
2. Deletion on request versus INVARIANTS #4 (profile never deleted).
3. No age limit versus a customer of 16 and the Data Protection Act,
   section 31, which requires a guardian's consent for a child.
4. Paid unlock versus Vercel Hobby (non-commercial only).
5. Whether the unlock belongs to the account or the device, and which
   features it covers.
6. Several Supabase accounts versus the 2-device cap and cross-device sync.
7. Who files the regulator registration ("myself" in one answer, "team"
   in another).
8. "Sticky widget, keyboard or network pop-up" needs a native Android app;
   the app is a web app.
9. Who sets `approved` on a question: manchi, or "an agent".
10. Fork F-5 (export location) answered "keep"; D-7 left blank, so its
    default applies: a push runs check and build automatically.

## 2026-10-30 (later) — Founder's replies to the listed conflicts
Replies to the ten "Unresolved" items in the entry above. Where a reply
settles an item it SUPERSEDES that part of the entry above; nothing above
is edited.

**Decided**
- **Money.** All money is donation. A subscription donation unlocks a
  special tier. (Replaces "paid unlock".) Vercel's Hobby terms exempt
  "asking for donations" from commercial use; whether a donation that
  unlocks a tier stays inside that exemption is Vercel's reading to make.
- **Age.** All ages are welcome. The university admission age in Nigeria is
  16 and anyone may test. There is no age gate. The Data Protection Act
  s.31 requires a guardian's consent for a child, and the Act takes its
  definition of child from the Child's Rights Act; the founder's decision
  stands as recorded, with that reading noted here.
- **Registration.** "Myself" and "team" are the same: the founder files.
- **Deletion.** Data is deleted on the client's request. This supersedes
  INVARIANTS #4 ("not deleted when they stop using the app").
- **500 and 10,000.** 500 questions in the first install, with answers and
  feedback on the device, do not threaten the target of up to 10,000
  questions per course (INVARIANTS #11). 500 is the install, not a ceiling.
- **Review and sourcing.** manchi reviews and tags every question and sets
  `approved`. The founder generates or sources questions manually and
  hands them over.
- **Priority.** The app working end to end outranks question count.
  Questions are a continuum; 10,000 will not arrive at once. Content
  numbers in the plan are pace markers, not gates.
- **Routing.** A faculty-based rule will route users to a Supabase account.
  The rule is to be supplied.

## 2026-10-30 (latest) — Founder's replies to the four open items

- **Feedback timing.** Feedback comes after the whole test, not after each
  question. A test is as long as the quick test is split today (the current
  question count per test is kept; no new length is set).
- **Two sign-ups.** *Normal* gives access to the 500-question install.
  *Manual* means the founder adds the person by hand to a database that
  qualifies them for constant updates to the app's question bank. The special
  tier is therefore the update stream, and it belongs to the account (a row
  the founder adds), not to the device.
- **Faculty.** The faculty is chosen at the very first sign-up. It is the key
  the routing rule uses. The mapping of faculty to Supabase account is still
  to be supplied; until then every faculty maps to the one existing project.
- **Sticky widget.** Built with the native apps once the offline web app is
  finished. It is outside the December window.

**Still open**
1. The faculty-to-Supabase-account mapping (one project today, so nothing
   blocks the build).
2. What manual sign-up holders receive beyond updates, if anything.

## 2026-10-30: University of origin, and question kinds

- **University of origin is a tag on questions and feedback notes.** Sponsors collect each university's own material, so accuracy
  can be traced to a source. Field: `origin_universities` (list of slugs from `content/universities.json`). The founder owns the
  registry. Content written from general knowledge is never labelled with a university.
- **Question kinds beyond multiple choice** (`true_false`, `assertion_reason`, `cloze`) are added without breaking the existing
  screen: each still carries a multiple-choice form. Details and rules in `handoff/QUESTION_KINDS.md`.
- **Fill-in-the-blank (cloze) is the test type for definitions, quotations and professional registers.** Chosen for memorisation
  of exact wording. Needs its own screen; until then it shows as a multiple-choice question on blank 1.
- **Medical Physics added as a department under Science.** No verified undergraduate course table was found; its ten subject
  rows are derived from the UNN postgraduate list and are marked as such in `curriculum/medical-physics.txt`. Replace them when a
  sponsor supplies a university's own table.
- **Content limit raised for the focus group:** at least 30 questions per course, up to 100 for heavy courses (was 500 per install).
- **The 40-question cap per content commit and per batch is removed** (founder, 2026-10-30). `handoff/VETTING.md` and `handoff/LANES.md` updated. The 200-line figure in LANES.md is guidance that encourages incremental commits, not a limit (founder, 2026-10-30).
- **FLAG: the Medical Physics course list comes from postgraduate sources.** The only list found is the UNN Medical Physics list (PHY 620 to 629, 600-level). No undergraduate table has been found. The ten courses and 432 questions are postgraduate-level subject areas placed at year 4 of an undergraduate department. Treat them as provisional until a sponsor supplies an undergraduate table.

## 2026-10-30: General Studies for everybody, electives, semesters

- **General Studies (GST and ENT) courses appear in every department's course list**, by their year (year 1 for GST101 to GST106, GST111, GST112). They keep one page at `/faculties/general-studies/general-studies/<course>`, so there is one question bank and one set of results per course. Source: `listCourses()` in `src/lib/catalog.ts`; used by the department page and the dashboard programme list.
- **Both numbering schemes are listed.** The older GST101 to GST106 set and the CCMAS GST111/GST112/ENT/GST2xx-3xx set sit side by side because universities still use either. Nothing is hidden or merged by name.
- **Year 1 and 2 electives:** the twelve year-2 electives in the curriculum data (common law 4, economics 6, insurance 1, microbiology 1) are now in the catalog. No year-1 electives exist in the curriculum data and none were invented. No General Studies electives exist in the data either.
- **Each year is split into First and Second semester.** Rule: odd last digit of the course code = first semester, even = second (the usual Nigerian numbering). Courses with no code take the semester of the same-named course in `curriculum/build`. The rest show under "Semester not yet assigned". This is derived, not verified per university; a university's own table overrides it by setting `semester` on the catalog line.
- **Order inside a semester:** department core, department electives, then General Studies.

## 2026-10-30: Science subjects in the first three years

- **Every Science department takes the same year-1 chemistry, physics, mathematics and biology as compulsory courses** (founder rule): CHM101, 102, 107, 108; PHY101, 102, 107, 108; MTH101, 102; BIO101, 102, 107, 108. Source: `curriculum/shared/science-year1.txt` (NUC CCMAS 100-level science core). Applies to computer science and cybersecurity too, on the founder's instruction.
- **Years 2 and 3:** each department also lists the chemistry, physics, mathematics, biology, zoology and botany courses its own curriculum table names (for example BIO201, CHM210 to 212 and CHM303 in biochemistry; BIO201 to 207 and CHM202, 205, 207, 291, 292 in microbiology; MTH201, 202, 209 in computer science). Kinds are as the data gives them: compulsory except MTH209 (elective).
- **Gaps, not filled:** medical physics, environmental management and toxicology, and cybersecurity have no year 2 or 3 science rows in the curriculum data. Later-year science electives are not in the data either. Nothing was invented.
- **Credit units:** neither the curriculum data nor the database has a credit-unit column (the dashboard assumes 3 per course), so "high credit" cannot be shown yet.
- Biochemistry's existing database row BCH101 is now in the catalog. Migration `0028` adds the new course rows.

## 2026-10-30: Titles, not codes

- **Students see course titles; codes are not shown** (founder: codes vary between universities). Applies to department lists, the dashboard, course and mastery pages, transcript, my-submissions and the upload picker. The admin screen keeps codes, and code detection in uploaded material still uses them.
- **Same title in the same year = one course in lists.** `withoutRepeatedTitles()` in `src/lib/catalog.ts` keeps the later catalog entry (the newer national scheme). Left out of lists today: GST103 (GST112 kept), GST301 (GST312 kept), the codeless General Pathology (MAN326 kept). The left-out courses keep their pages.

## 2026-12-29: New interface, lessons drawn by code, UTME's upgrades carried over

- **Flow (founder):** sign-up, then the student's own department, which is also what the installed app opens on. The student's year is a card in front; the other years sit faint behind it, from the centre to the top, and clear on hover. On a phone a tap brings a year forward.
- **Course cards (founder):** everything in a course is a pill (its test, each lesson topic). A "Get 1-on-1 tutorial" button beside each course opens the WhatsApp group, for now.
- **Chat bar (founder):** at the bottom of every screen, with Dashboard and Settings beside the send button. It is the way around the whole app. It is not an AI: it searches what the app holds (`src/lib/home/navigator.ts`), so it works offline and costs nothing. The Tools menu is gone. The bar is hidden during a test.
- **University annotation (founder):** every material says which university it is from and which it is mostly for. A university is named as the source only when the file names it; otherwise "University not named in the source". Kept in `scripts/lessons/build.py`. The question banks are general NUC-level questions and say so.
- **Lessons are code, not video,** as in UTME. 33 lessons (BIO 102, PHY 102, CHM 102, GST 112, MCB 102), about 0.7 MB in all. Source `scripts/lessons/src`, built by `scripts/lessons/build.py`, drawn by `static/lesson-player/index.html`. A doubtful fact in a note is shown with an annotation, never changed in silence.
- **Same title, same year, one bank.** `packFor()` applies the "Titles, not codes" rule to tests, which opens 70 course tests in the six Science departments that showed almost none in year 1.
- **Order of questions,** as in UTME: nothing repeats until the bank has been met, then misses, then correct ones; weak areas open the test; options are dealt in a new order (`src/lib/offline/next.ts`).
- **Offline,** as in UTME: one bare page opens every student screen. The first visit to the dashboard saves the department's question banks and lessons; updates to a saved bank still ask first. My record, submissions and 100-day mastery reopen from the last copy seen.
- **The dashboard makes no database call.** The running CGPA moved to My record.
- **Department chosen once.** The "Change my programme" link is gone. While sign-in is frozen, signing out clears the choice so the flow can be shown again.
- **Open:** Adekunle Ajasin University and National Open University of Nigeria are not in `content/universities.json` (founder adds entries). The source university of the BIO 102 and CHM 102 notes, the PHY 102 lecture notes and three of the GST 112 files is not known.

## 2026-12-29: Focus on Medicine, Nursing and Engineering

- **Focus (founder):** content work goes first to Medicine, Nursing and Engineering.
- 301 questions added: the six courses every Engineering department shares (119), years 1 and 2 of Human Medicine (84) and five Nursing courses (98). Source in `scripts/banks`; build with `python3 scripts/banks/build.py`.
- `check-content.py` compares options with their symbols, so "−320 kJ" and "+320 kJ" are different answers. Before, signs and powers were ignored and valid maths options were refused.
- Migration `0029` puts them in the online bank. Tests run from the packs and do not wait for it.

## 2026-12-29: Universities added, older branches merged

- Adekunle Ajasin University (`aaua`) and National Open University of Nigeria (`noun`) added to `content/universities.json`, on the founder's yes.
- **Merging (founder):** manchi does all merging.
- The six-option, fill-in and essay screens (PR #4) are merged. They are still not in student tests: they show only at `/dev/formats` in development, no question uses them yet, and written answers are not scored.
- **Deadlines (PR #14) merged** onto the new interface: `/deadlines`, a pill and a chat answer lead to it. Reminders are off until a student turns them on and stay on the phone. A reminder for a date worked out from last year's cycle now says that it is expected and not announced. Rest: `handoff/NOTIFICATIONS.md`.

## 2026-12-29: Lessons and essay questions for the courses

- **Founder:** lessons for every course, written to outlines published online; and exams are more than objective questions, so essays matter, above all for departmental courses.
- **All 254 different courses in the catalog have a lesson and at least one essay question.** Medicine (30 courses), Nursing (15) and Engineering (62) came first and have two essays each. Each course has one short lesson (about 1.5 to 2 minutes) and two essay questions with a marking guide. Source `scripts/lessons/courses/*.txt`, one block per course; format in the README there.
- **Source label.** The outline a lesson follows is named (Sokoto for Nursing, Umudike, Igbinedion, ABU and Nnamdi Azikiwe for Engineering, the national core curriculum for part of Medicine). Where no outline was read for that course the label says "general NUC-level course content, not one university". The words are Grant App's own.
- **Essay page** `/essays/<course>`: write against the clock, then tick the points of the marking guide. The student gives the mark; no machine does. Draft and marks stay on the phone. "Send to a tutor" shares the answer to the WhatsApp group. It works offline once saved, and is saved with the department's lessons.
- Essay marks are not in Results, and are never sent to the server.
- **Not checked by a lecturer or clinician.** Medical and nursing lessons need a second reader; list in `handoff/vetting-log.md`.
- **Lesson player:** the square root sign was not drawn (a rule for diagrams moved it), in the first 33 lessons too. Fixed. Formulas now take one line each. All 283 lessons were measured in Chrome at phone width: nothing runs off the page.

## 2026-12-29: Grant App Explore, a separate app of 3D models

- **Founder:** students of the body, engines, materials and landforms should be able to move through a whole system by hand, as learn-arduino-red.vercel.app does for a board. This one may use any library; the rest of the app stays light. A small CAD section. A separate app.
- **Where (founder):** one folder, `explore/`, served twice. CGPA has its own copy at `/explore` (`scripts/build-explore.mjs` runs before every build); https://grantapp-explore.vercel.app stays up as a site of its own. Nothing of it is downloaded until a student opens it. Ways in: a card on the dashboard for the departments it suits, and the chat bar.
- **13 models and a CAD bench.** Human body (13 systems), heart, brain, female pelvis, kidney, knee; petrol engine, jet, induction motor, distillation column, concrete frame, crystals, landforms. Each part has what it is, facts and use, and is mastered by finding or naming it in a test.
- **Anatomy is real scan data** under CC BY 4.0 (BodyParts3D; Human Reference Atlas female set). The credit must stay on the home screen and in `ATTRIBUTION.txt`.
- **Must not fail:** without WebGL the same parts are drawn by plain arithmetic; a model opens with no network once it has been opened before; a failed download says so and offers another try.
- **Not in the scans:** limb nerves, lymph nodes and vessels, thyroid, lung tissue, liver tissue. The screens say so.
- **Not checked** by a clinician, engineer or geologist. Not tried on a real phone.
- Progress is on the phone only and is not in Results. The two addresses keep separate progress.
- **Data:** each tile shows its size before it is opened. Directions of surfaces are worked out on the phone, not sent.

## 2026-12-30: Explore grows to 54 models, sorted by faculty

- **Founder:** as many systems as possible, with processes and principles as well as machines, sorted by faculty.
- **41 added,** all built from code, so each costs about 10 KB to open. Machines (turboprop, radial engine, air conditioner, computer, hard drive, transformer, pump, gearbox, drilling rig, wind turbine, robot arm, electric car, satellite, landing gear), safety (knots, harness), ideas (inside an AI model, systems engineering, networks, fluids, aerodynamics, stress and failure, bridges, orbitals), processes (reactions, energy pathways, DNA to protein, drug action, digestion, homeostasis, synapse, nephron, cell, bacteria and viruses), site systems (water treatment, solar home, soil), and Law, Economics and Insurance.
- **Faculties:** the home screen is sorted Medicine, Nursing, Pharmacy, Engineering, Science, Law, Economics, Insurance, then by department. A model may stand under several. The dashboard card shows five for the student's department and opens the rest at the student's faculty.
- **No gun or artillery.** A working weapon that comes apart, in an app that saves parts for printing, is too close to a design. Recoil damping is taught on the landing gear strut.
- **Not checked** by a clinician, engineer, lawyer or economist. Court structure and insurance rules are Nigerian and need a second reader.

## 2026-12-30: Money systems, with charts

- **Founder:** brokerage, tax, fiscal and monetary systems, insurance, bitcoin, SWIFT, Interswitch, NIBSS and other financial systems, with their own charts.
- **13 added** (67 in all): buying shares, tax, government budget, central bank, payments, bitcoin, bonds, options and forwards, company accounts, exchange rates, pension, trade finance, inside a bank. Economy gains cost curves, the production frontier, the business cycle and the Lorenz curve; Insurance gains the law of large numbers and the combined ratio.
- **Charts have axis values, and 15 have a slider** that works out the answer (salary to tax, yield to price, inflation to what ₦1,000 buys). The sums are tested against published figures.
- **Rates used, read on 30 December 2026:** income tax bands, VAT 7.5% and its 10/55/35 split, small company limits (Nigeria Tax Act 2025); share settlement T+1 since 1 June 2026 (SEC); policy rate 23%, corridor +0.5/-3, cash reserve 45% (CBN, 24 November 2026); Federation Account 52.68/26.72/20.60 with 13% derivation; pension 8% + 10%; insurer capital ₦15bn, ₦10bn, ₦35bn (2025 Act). Two of these have a replacement in draft: the revenue formula and the pension rate.
- **Made-up numbers say so** on the picture.
- Not advice, and not checked by an economist or accountant.
- **Engineer Path** gets the same models from `explore/tools/path-app.mjs`.

- **Engineer Path look (founder):** the models there match that app's theme, light and dark, not CGPA's navy.

## 2026-12-29: Explore is called grantedsystems, and can be installed from its own screen

- **Founder:** "grantapp explore... which should be called grantedsystems isnt allowing installs".
- **Cause:** Chrome's own check found no fault in the manifest, icons or service worker. Nothing in the app offered the install, and the copy at getfirstclass.vercel.app/explore sits inside Grant App CGPA's scope, which phones treat as already installed.
- **Now:** an "Install this app" button on the home screen. It opens the browser's install box where there is one, and gives the steps where there is not (iPhone, or a page opened inside WhatsApp). In the copy inside CGPA it opens the app's own address. It is hidden once installed.
- **Address:** https://grantedsystems.vercel.app. https://grantapp-explore.vercel.app stays up on the same release, because progress is kept per address.
- The folder is still `explore/`, and CGPA still serves its copy at `/explore`. Engineer Path is unchanged.
- **Everything is saved on the first visit (founder):** "I NEED EVERYTHING LOADABLE AND OFFLINE ACCESSIBLE, I DONT CARE THE SIZE". Built models failed on a page left open across a release: their code was in files whose names change with each release. It is now one file. The worker installs whole or not at all, then saves every scan, and the home screen says how far it is. First Class saves the models too, after the lessons, on the first dashboard visit; this replaces "nothing is downloaded until a student opens it". A phone set to save data waits until one is opened.
- **First Class** at https://getfirstclass.vercel.app is the official CGPA app and address (founder).
- **"systems is still not loading" (founder):** a phone holding an older release's page asked for code files the server no longer had, and stopped there. Now such a request gets `explore/public/rescue.js`, which clears the old page and opens the new release; the release before the current one also stays on the phone. The code is in two files, so the first screen needs about 85 KB in place of 450 KB, and the models file is saved with the app.
- **Logo (founder):** grantedsystems has its own mark, no longer First Class's cap: a G in the family's cream and navy that holds a graduation cap in exploded view, its gold plate forming the crossbar. Drawn by `explore/tools/brand/mark.py`.

## 2026-12-30: Medical Physics follows the national table

- **Founder:** "add the course medical physics to cgpa, populate it with the appropriate content while you source for actual materials".
- **Source found:** NUC CCMAS, Sciences (2023), B.Sc. Medical Physics, pages 446 to 481. It is a five-year degree. This replaces the provisional list and settles the two flags above (postgraduate source, no year 2 or 3).
- **Added:** 30 courses (migration 0030), 433 questions in 36 banks (0031; eight of the banks are year-1 ones shared by every Science department), 28 lessons with a marked essay each. Both migrations are applied to the live database.
- **Moved, not removed:** the ten earlier courses. Fundamentals of Nuclear Physics stands for PHY 510 and Radiobiology for MPH 529 (year 5). The other eight are electives, because the national table does not list them and leaves 30% of the programme to each university.
- **Kept:** year-1 chemistry, which the national table does not have, under the founder's rule for all Science departments.
- **Fault in the source:** PHY 510 is titled Nuclear and Particle Physics I, but the contents printed under it are modern optics. The title is followed.
- **Not read in the source:** the topic lists of MTH 202, PHY 301 and PHY 305; those three were written from the usual content of such courses.
- **Free books and slides:** `src/lib/content/materials.ts` puts links on the course page (IAEA, OpenStax, MIT OpenCourseWare, National Open University). Links only, with publisher and terms; nothing is copied into the app.

- **Control centre (founder):** a message sent from https://grantappai.online/admin shows at the top of First Class and grantedsystems. Its server is the `hub` function in the shared Supabase project (source in grantapp-shell).

## 2026-12-30: Pharmacology, under a new faculty of Basic Medical Sciences

- **Founder:** "also add pharmacology department/program. Federal university of health science".
- **Source:** the course table published by the Federal University of Health Sciences, Ila-Orangun (B.Sc. Pharmacology, Faculty of Basic Medical Sciences, CCMAS, Senate-approved), read 30 December 2026. Four years; 131 credit units by UTME, 102 by direct entry. The page prints years 1, 2 and 3 only.
- **Year 4:** the national list in the NUC Benchmark Minimum Academic Standards for Basic Medical and Health Sciences, section 3.8 Pharmacology. The NUC CCMAS volume for Basic Medical Sciences published in 2026 covers only Human Anatomy and Physiology, so it holds no Pharmacology table.
- **New faculty:** Basic Medical Sciences. The NUC publishes it as its own discipline and the university runs it as a faculty, so it becomes a faculty under the founder's rule of 2026-10-30.
- **Added:** 61 courses (migration 0032), 480 questions in 40 banks (0033), 41 lessons each with a marked essay. 21 of the 61 courses already had a lesson, an essay and a bank under the same title, and those are reused as they stand.
- **Status letters:** the university's page marks courses C or R without defining either, so every course is recorded as core.
- **Difference between the sources:** the BMAS table gives 3 units for PHA 409 and PHA 412 while their synopses say 2, and it codes the first 300-level autonomic course PCH 303 while the synopsis says PHA 303. The university's own 300-level list is followed where the two differ.
- **3D models:** Pharmacology is added to `explore/src/content/models.js` and shows 13 models.

## 2027-01-02: Android app

- **Founder:** "make an android app". Source in `android/`, package `online.grantappai.cgpa`, version 1.0.0, about 8 MB, Android 7 and later.
- **Everything is inside it:** all question banks, lessons, essays and 3D models. A first start with no network goes from sign-up to a marked test. The same screens as the website, from the same code.
- **The phone does what the web view cannot:** share sheet for the result file, WhatsApp links, saving files, the calendar file, and reminders with the app closed.
- **Nothing fails in silence:** if the first screen does not come in 25 seconds the app says so and offers a retry, the web view update and the WhatsApp group.
- **New content comes as a new version,** which the app offers and never downloads by itself (`static/android/latest.json`). Installing it is the yes to the newer banks in it.
- **Sign-in is frozen in the app as on the website.** Unfreezing needs a new version of the app: `android/README.md`.
- **Open:** not yet run on a real phone. Google Play needs a different package and a developer account. The sticky widget (INVARIANTS #38) is not in this version.
