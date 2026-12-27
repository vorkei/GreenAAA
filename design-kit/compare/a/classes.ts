import { names, type Classes } from '../names';

export const c = Object.fromEntries(names.map(name => [name, name])) as Classes;
