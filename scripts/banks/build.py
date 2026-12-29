#!/usr/bin/env python3
"""Adds the questions in scripts/banks/src/*.txt and scripts/banks/calcs.py to content/<faculty>/<course>.json.

One line a question: prompt | right | wrong | wrong | wrong | why | pattern type difficulty
Options are dealt by a fixed seed with the right letters spread evenly. A question already in the file (same prompt) is
kept as it is, with its id, so this can be run again safely. Then: build-packs.py, depot-to-sql.py.
"""
import json
import pathlib
import random
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
from calcs import OUT  # noqa: E402

PAT = {'P': 'Pragmatic', 'L': 'Logical', 'C': 'Canon / Administrative', 'S': 'Statistical / Predictive', 'M': 'Pure Mathematical'}
TYP = {'E': 'Essential / definitive', 'C': 'Contextual / rhetoric', 'A': 'Abstract / Visual', 'P': 'Procedural / supply chain', 'M': 'Mathematical Proofs'}


def read():
    banks, depts, key = {}, {}, None
    for path in sorted((HERE / 'src').glob('*.txt')):
        for line in path.read_text(encoding='utf-8').splitlines():
            if line.startswith('@'):
                key, *d = line[1:].split()
                depts[key] = d
                banks.setdefault(key, [])
            elif line.strip():
                p = [x.strip() for x in line.split(' | ')]
                assert len(p) == 7, line
                pat, typ, diff = p[6].split()
                banks[key].append((p[0], p[1:5], p[5], f'{pat} {typ}', int(diff)))
    for course, qs in OUT.items():
        banks.setdefault(f'engineering/{course}', []).extend(qs)
        depts.setdefault(f'engineering/{course}', ['*'])
    return banks, depts


def main():
    banks, depts = read()
    for key, qs in banks.items():
        faculty, course = key.split('/')
        path = ROOT / 'content' / faculty / f'{course}.json'
        doc = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {'faculty_slug': faculty, 'course_slug': course, 'department_slugs': depts[key], 'questions': []}
        have = {q['prompt'] for q in doc['questions']}
        new = [q for q in qs if q[0] not in have]
        rnd = random.Random(key)
        letters = [i % 4 for i in range(len(new))]
        rnd.shuffle(letters)
        for (prompt, opts, why, tags, diff), at in zip(new, letters):
            wrong = opts[1:]
            rnd.shuffle(wrong)
            wrong.insert(at, opts[0])
            pat, typ = tags.split()
            doc['questions'].append({
                'id': f"q{len(doc['questions']) + 1:03d}", 'prompt': prompt,
                'options': [{'id': 'abcd'[i], 'text': t} for i, t in enumerate(wrong)], 'correct_option_id': 'abcd'[at], 'explanation': why,
                'cognitive_patterns': [PAT[pat]], 'information_types': [TYP[typ]], 'difficulty': diff, 'status': 'approved'})
        path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'{key:44} +{len(new):3} = {len(doc["questions"])}')


if __name__ == '__main__':
    main()
