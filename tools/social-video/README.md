# Social video

Short, upright videos for social media, built from content the app already holds.
No voice on the files: a quiet original music bed only, so a presenter can speak over them.
Every frame carries the cap mark, `getfirstclass.vercel.app`, and the source of the material.

## Two formats

| Script | One clip is | Length |
|---|---|---|
| `batch.py` | a run of lesson pages, played at 0.78x so there is room to talk | 22 to 46 s |
| `qbatch.py` | one question: read, think, reveal, why | about 50 s |

Lesson clips are the real lesson player, rendered frame by frame. Question clips are
`q/q.html`, which follows the same palette and type. Cards carry a faint subject symbol,
and the logo drifts behind as bubbles; no accent bars.

## Running

    python3 -m pip install playwright && python3 -m playwright install chromium
    ./run.sh python3 qbatch.py plan          # what would be made
    W=4 ./run.sh python3 qbatch.py make 40   # make 40, four at a time
    W=4 ./run.sh python3 batch.py make 40

`run.sh` starts the two static servers the renderers read from, then runs the command.
`W` is the number of parallel workers: set it to the number of CPU cores.
`FPS` defaults to 24. `PACE` (lesson clips) defaults to 0.78.

Output lands in `social/` and `social-q/`, one folder per course, each clip with a
`.txt` beside it holding the script and the attribution.

## Speed

About 33 ms per rendered frame per core. A 50 s question clip is roughly 50 s of work
on one core. Year one is 422 question clips and 311 lesson clips, so budget about
8 core-hours for the set, and divide by the number of cores.

## Attribution

The line above the logo is the source of the material, taken from the lesson's own
`from` field. Where the source names no university the line is left off rather than
filled with a guess. Question banks carry no school at all, so question clips read
"NUC-level questions, not one university", which is what the app itself says.
