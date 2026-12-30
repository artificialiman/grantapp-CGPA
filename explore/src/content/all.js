import body from './body.txt?raw'; import organs from './organs.txt?raw'; import things from './things.txt?raw'; import machines from './machines.txt?raw'; import systems from './systems.txt?raw'; import processes from './processes.txt?raw'; import concepts from './concepts.txt?raw'; import money from './money.txt?raw';
import { parse } from './parse.js';
export const CONTENT = { ...parse(body), ...parse(organs), ...parse(things), ...parse(machines), ...parse(systems), ...parse(processes), ...parse(concepts), ...parse(money) };
