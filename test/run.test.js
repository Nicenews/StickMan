import { test } from 'node:test';
import { CASES as SOLVER } from './solver-cases.js';
import { CASES as EDITOR } from './editor-cases.js';
import { CASES as ANIMATOR } from './animator-cases.js';

for (const c of [...SOLVER, ...EDITOR, ...ANIMATOR]) {
  test(`${c.group} · ${c.name}`, (t) => {
    const note = c.run();
    if (note) t.diagnostic(note);
  });
}
