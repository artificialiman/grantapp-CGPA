"""The illustrated series. Each module draws one subject; order comes from the lesson numbers."""
import importlib, pathlib
from . import kit


def lessons(fx):
    kit.LESSONS.clear()
    for f in sorted(pathlib.Path(__file__).parent.glob('mb_*.py')):
        importlib.import_module(f'{__name__}.{f.stem}')
    order = {'mb-ana': 0, 'mb-phy': 1, 'mb-bch': 2}
    for l in sorted(kit.LESSONS, key=lambda l: (order[l.v['code']], l.v['n'])):
        ps = l.pages(fx)
        yield l.v, ps
