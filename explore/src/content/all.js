import body from './body.txt?raw'; import organs from './organs.txt?raw'; import things from './things.txt?raw';
import { parse } from './parse.js';
export const CONTENT = { ...parse(body), ...parse(organs), ...parse(things) };
