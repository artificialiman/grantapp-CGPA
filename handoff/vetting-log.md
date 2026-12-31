# Vetting log

Batches recorded under `handoff/VETTING.md`. One section per batch.

## 2026-10-30: Microbiology (18 courses) and Medical Physics (10 courses)

Author: Manchi (Claude), session https://claude.ai/code/session_01KUTLjSiZ7CSVH7h6m4emtX.
Method: each key derived from the subject, distractors written to be plausible, every explanation teaches the answer, every calculation recomputed before it was kept.
Review: single reader (the author). No second reviewer has read these. All are marked `approved` so the packs ship to the focus group; a subject lecturer or sponsor should spot-check before wide release.
FLAG: the Medical Physics banks (10 files, 432 questions) follow a course list taken from postgraduate sources (UNN PHY 620 to 629). Their level is provisional.
Origin: general CCMAS-level material. No question carries an `origin_universities` tag because none was drawn from one university's own notes.
Held: none. Rejected: none.

| File | Questions | Ids approved | Spot-check ids |
|---|---|---|---|
| science/fundamentals-of-nuclear-physics.json | 47 | q001 to q047 | q015, q022, q027, q035, q036 |
| science/mcb101.json | 35 | q001 to q035 | q003, q008, q017, q018, q034 |
| science/mcb201.json | 33 | q001 to q033 | q010, q011, q019, q022, q027 |
| science/mcb202.json | 33 | q001 to q033 | q002, q006, q010, q019, q023 |
| science/mcb203.json | 32 | q001 to q032 | q004, q006, q021, q027, q029 |
| science/mcb301.json | 65 | q001 to q065 | q024, q044, q051, q062, q064 |
| science/mcb303.json | 32 | q001 to q032 | q010, q012, q016, q020, q025 |
| science/mcb305.json | 39 | q001 to q039 | q001, q005, q012, q017, q030 |
| science/mcb307.json | 30 | q001 to q030 | q007, q016, q019, q024, q027 |
| science/mcb309.json | 30 | q001 to q030 | q003, q004, q005, q019, q023 |
| science/mcb311.json | 30 | q001 to q030 | q003, q008, q016, q026, q027 |
| science/mcb401.json | 49 | q001 to q049 | q004, q010, q026, q032, q038 |
| science/mcb403.json | 34 | q001 to q034 | q005, q006, q016, q024, q027 |
| science/mcb404.json | 35 | q001 to q035 | q007, q014, q015, q018, q028 |
| science/mcb405.json | 33 | q001 to q033 | q007, q013, q017, q018, q021 |
| science/mcb407.json | 69 | q001 to q069 | q006, q034, q046, q067, q069 |
| science/mcb408.json | 43 | q001 to q043 | q006, q010, q041, q042, q043 |
| science/mcb409.json | 41 | q001 to q041 | q003, q024, q030, q031, q040 |
| science/medical-instrumentation.json | 43 | q001 to q043 | q001, q003, q010, q022, q025 |
| science/non-ionizing-radiation.json | 43 | q001 to q043 | q006, q019, q021, q024, q028 |
| science/nuclear-application-in-medicine-industry-and-research.json | 40 | q001 to q040 | q009, q012, q013, q025, q040 |
| science/physics-of-diagnostic-radiology.json | 48 | q001 to q048 | q005, q006, q013, q019, q042 |
| science/physics-of-therapeutic-radiology.json | 43 | q001 to q043 | q012, q019, q020, q027, q038 |
| science/physiology-and-anatomy-for-medical-physics.json | 42 | q001 to q042 | q016, q019, q024, q032, q042 |
| science/radiation-detection-and-dosimetry.json | 42 | q001 to q042 | q008, q012, q016, q017, q019 |
| science/radiation-protection.json | 43 | q001 to q043 | q003, q021, q022, q033, q043 |
| science/radiobiology.json | 41 | q001 to q041 | q009, q010, q019, q021, q029 |
| science/zoo301.json | 46 | q001 to q046 | q004, q006, q012, q017, q026 |

Total: 1141 questions in 28 files.

## 2026-12-29: Medicine, Nursing and Engineering foundations

Written and checked by manchi alone; no second reader yet. Engineering calculations are computed (`scripts/banks/calcs.py`), each wrong option from a named slip. General NUC-level questions, no university tag.

| File | Questions added | Ids | Five to spot-check |
|---|---|---|---|
| engineering/engineering-drawing.json | 21 | q001 to q021 | q003, q010, q012, q018, q020 |
| engineering/introduction-to-engineering.json | 19 | q001 to q019 | q001, q012, q013, q014, q017 |
| engineering/mechanics-of-solids.json | 21 | q001 to q021 | q002, q004, q008, q012, q015 |
| engineering/thermodynamics.json | 22 | q001 to q022 | q003, q011, q016, q018, q020 |
| engineering/engineering-mathematics-i.json | 15 | q009 to q023 | q012, q015, q016, q020, q022 |
| engineering/engineering-mathematics-ii.json | 21 | q001 to q021 | q006, q008, q014, q017, q019 |
| medicine/anatomy-i.json | 16 | q009 to q024 | q013, q015, q017, q019, q024 |
| medicine/physiology-i.json | 24 | q001 to q024 | q008, q009, q014, q016, q017 |
| medicine/physiology-ii.json | 20 | q001 to q020 | q005, q010, q016, q017, q018 |
| medicine/biochemistry-i.json | 24 | q001 to q024 | q004, q012, q013, q020, q024 |
| nursing/anatomy-for-nursing.json | 16 | q009 to q024 | q011, q013, q014, q020, q024 |
| nursing/physiology-for-nursing.json | 22 | q001 to q022 | q003, q006, q013, q014, q018 |
| nursing/nursing-foundations-i.json | 24 | q001 to q024 | q010, q014, q015, q020, q021 |
| nursing/pharmacology-for-nurses.json | 18 | q001 to q018 | q005, q007, q011, q017, q018 |
| nursing/medical-surgical-nursing-i.json | 18 | q001 to q018 | q001, q007, q013, q015, q018 |

Total: 301 questions in 15 files.

## 2026-12-29: lessons and essay guides without a second reader

Every course block in `scripts/lessons/courses`. Read these first, because students may act on them: Pharmacology for Nurses, Critical Care Nursing, Midwifery, Paediatric Nursing, Obstetrics and Gynaecology I and II, Paediatrics I and II, Internal Medicine III, Surgery III, Psychiatry, Chemotherapy, Drilling Engineering, Reinforced Concrete Design, all of Pharmacy, and Law (section numbers and case names were written from general knowledge and must be checked against the statutes and reports).

## 2026-12-30: Medical Physics without a second reader

433 questions in 36 banks (`scripts/banks/src/science-year1.txt`, `medical-physics-2.txt`, `medical-physics-3.txt`) and 28 lessons with essays (`scripts/lessons/courses/medical-physics1.txt`, `medical-physics2.txt`). Part of the arithmetic was run by program. No lecturer has read them. Read first, because staff or patients could be affected: Medical Physics Practical, Medical Nuclear Physics, Medical Imaging, Applications Software and Programming.

## 2026-12-30: Pharmacology without a second reader

480 questions in 40 banks (`scripts/banks/src/pharmacology-1.txt` to `-4.txt`) and 41 lessons with marked essays (`scripts/lessons/courses/pharmacology1.txt`, `pharmacology2.txt`). Written by manchi alone from the two published course lists. No pharmacologist, clinician or lecturer has read them.

Read these first, because a student or a patient could be affected by an error:
Life-Saving Techniques (CPR depths, rates and doses), Toxicology (antidotes and their indications), Immunopharmacology (the adrenaline dose and route in anaphylaxis), Cardiovascular and Respiratory Pharmacology, Endocrine and Reproductive Pharmacology (insulin and magnesium sulphate), Chemotherapy of Microbial Diseases (the tuberculosis regimen), Chemotherapy of Neoplastic Diseases, Renal and GIT Pharmacology, and Neuropharmacology (status epilepticus).
