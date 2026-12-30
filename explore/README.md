# Grant App Explore

A separate app: 3D models that a student turns, cuts, takes apart and is tested on. It has its own `package.json` and its
own Vercel project (root directory `explore`). The CGPA app also serves a copy at `/explore`, made by
`scripts/build-explore.mjs`. It is downloaded only when a student opens it.

    npm install && npm run dev        npm test        npm run build

| Where | What |
|---|---|
| `src/content/*.txt` | The teaching text. `# id \| name \| colour \| about` starts a system. `Name = parts \| what \| facts; \| in practice` is one item to master. |
| `src/content/models.js` | The list of models, how each one opens, and `FACULTIES`: which faculty and department each belongs to. The CGPA dashboard reads the same list. |
| `src/content/tasks.js` | The CAD exercises. |
| `src/models/*.js` | Models built from code: `things`, `machines`, `systems`, `processes`, `concepts`. `index.js` loads a file only when one of its models is opened. `knots.js` holds the rope paths, `flow.js` the moving dots and arrows. |
| `public/m/*.bin` | Anatomy, one file per system. Made by `tools/anatomy.mjs`; sources and licences in `public/ATTRIBUTION.txt`. |
| `src/viewer.js` | The 3D view (three.js). `src/soft.js` draws the same parts when a phone has no WebGL: add `?soft` to see it. |
| `src/cad.js`, `src/drawing.js` | Solids by adding and cutting; three-view drawing with hidden lines. |

To add a model: give it a line in `models.js`, text in a content file, parts in a file of `src/models` with the same keys, and a place in `FACULTIES`. The
tests fail if an item has no part, a part is not taught, or a shape is broken. Then run `tools/thumbs.py`.

`#engineering`-style links are `#faculty/<id>`; `#<model>` and `#<model>/<system>` open a model.

Rules
- No weapons: parts can be saved for printing.
- `test/knots.test.mjs` proves each knot is the knot it is named after. Keep it when a rope path changes.
- Every scan needs a licence that allows this use, and a credit in `ATTRIBUTION.txt`.
- Say what a scan lacks (limb nerves, lymph nodes, thyroid, lung and liver tissue) on the screen where it would be looked for.
- Clinical and engineering text needs a second reader. It is written from general knowledge, not checked by a clinician or engineer.
