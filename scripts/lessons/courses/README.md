# Lessons and essay questions by course

One block per course. `python3 scripts/lessons/build.py` turns it into a lesson and its essay page.

    # Course title as in src/lib/catalog.ts|lesson title|connects to|outline key (OUTLINES in build.py)
    S the one idea of the lesson
    ## scene title
    l line    s stressed line    t|table|head    r|table|row    f KaTeX formula    q question    a answer    n note|annotation
    E marks|essay question
    + marks|point|the sentence or two that earns the marks

The points of a question must add up to its marks, or the build stops. Name an outline only if it was read for that course;
otherwise use `general`. The words are Grant App's own: the outline gives topics, not text.
