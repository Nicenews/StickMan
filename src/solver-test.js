/** 솔버 테스트 페이지. 코어, 뷰, 입력을 연결한다. */
import { FRAME } from './config.js';
import { cloneScene, getNode } from './core/model.js';
import { DragSession } from './core/drag.js';
import { itemNodes } from './core/problem.js';
import { addRule, removeRule } from './core/rules.js';
import { View } from './view/view.js';
import { listen } from './input/pointer.js';
import { MODELS } from './models.js';
import { CASES } from '../test/solver-cases.js';

const $ = (id) => document.getElementById(id);
const HINT = '노드, 링크, 원, 면을 끌어 보세요. 노드를 두 번 누르면 고정됩니다.';
const RULE_LABELS = { slider: '슬라이더', ratio: '위팔 비율', angle: '무릎 각도' };

const view = new View($('stage'));
let model = MODELS[0];
let scene = model.make().scene;
let templates = [];
let undo = [];
let redo = [];
let session = null;
let snapshot = '';
let target = null;
let dirty = true;
let working = false;
let lengthButton = false;
let altKey = false;
let editMode = true;

const lengthChange = () => lengthButton || altKey;
const say = (text) => { $('message').textContent = text; };

function record(before) {
  const now = JSON.stringify(scene);
  if (now === before) return;
  undo.push(before);
  if (undo.length > 100) undo.shift();
  redo = [];
}

function load(next) {
  model = next;
  scene = model.make().scene;
  templates = scene.rules.map((r) => ({ type: r.type, nodes: r.nodes }));
  undo = [];
  redo = [];
  session = null;
  view.fit(scene);
  say(HINT);
  $('error').textContent = '0.000px';
  refresh();
}

function travel(from, to) {
  if (session || !from.length) return;
  to.push(JSON.stringify(scene));
  scene = JSON.parse(from.pop());
  refresh();
}

const findRule = (t) => scene.rules.find((r) => r.type === t.type && r.nodes.join() === t.nodes.join());

function refresh() {
  for (const b of $('models').children) b.setAttribute('aria-pressed', String(b.dataset.key === model.key));
  $('length').setAttribute('aria-pressed', String(lengthChange()));
  $('edit').setAttribute('aria-pressed', String(editMode));
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  const box = $('rules');
  box.replaceChildren();
  const add = (label, on, act) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', act);
    box.append(b);
  };
  for (const t of templates) {
    const rule = findRule(t);
    add(RULE_LABELS[t.type], Boolean(rule), () => toggleRule(t));
    if (t.type === 'slider' && rule) add('어깨 잠금', rule.locked, () => toggleLock(rule.id));
  }
  $('rulebox').hidden = templates.length === 0;
  dirty = true;
}

function toggleRule(t) {
  if (session) return;
  const before = JSON.stringify(scene);
  const rule = findRule(t);
  if (rule) {
    removeRule(scene, rule.id);
    say(`${RULE_LABELS[t.type]} 규칙을 껐습니다.`);
  } else {
    const result = addRule(scene, t.type, t.nodes);
    say(result.ok ? `${RULE_LABELS[t.type]} 규칙을 켰습니다.` : `${result.reason}.`);
  }
  record(before);
  refresh();
}

function toggleLock(id) {
  if (session) return;
  const before = JSON.stringify(scene);
  const rule = scene.rules.find((r) => r.id === id);
  rule.locked = !rule.locked;
  say(rule.locked ? '어깨를 몸통의 현재 위치에 잠갔습니다.' : '어깨 잠금을 풀었습니다.');
  record(before);
  refresh();
}

/** 임시 고정할 노드. 링크는 양 끝, 원은 원 전체를 고정한다(INP-09). */
function heldNodes(items) {
  return items.flatMap((i) => itemNodes(scene, i));
}

listen($('stage'), {
  pick: (p, touch) => view.pick(scene, p, touch),
  dragStart(item, p, held) {
    snapshot = JSON.stringify(scene);
    const next = new DragSession(scene, item, view.toScene(p), {
      lengthChange: lengthChange(), editMode, tempFixed: heldNodes(held), ...FRAME,
    });
    if (next.blocked) {
      say(`${next.blocked}.`);
      return false;
    }
    session = next;
    return true;
  },
  dragMove(p) {
    target = p;
    working = true;
    dirty = true;
  },
  dragEnd() {
    if (!session) return;
    while (working) step();
    session.end();
    session = null;
    target = null;
    record(snapshot);
    refresh();
  },
  heldChange(held) {
    if (!session) return;
    session.setOptions({ tempFixed: heldNodes(held) });
    working = true;
  },
  doubleTap(item) {
    const slider = scene.rules.find((r) => r.type === 'slider' && r.nodes[0] === item.id);
    if (slider) {
      toggleLock(slider.id);
      return;
    }
    const before = JSON.stringify(scene);
    const n = getNode(scene, item.id);
    n.fixed = !n.fixed;
    say(n.fixed ? '노드를 고정했습니다.' : '고정을 풀었습니다.');
    record(before);
    refresh();
  },
  pan(dx, dy) {
    view.x += dx;
    view.y += dy;
    dirty = true;
  },
  zoom(p, factor) {
    view.zoomAt(p, factor);
    dirty = true;
  },
});

/** 솔버를 한 번 부른다. 먼 목표는 여러 프레임에 나누어 간다. */
function step() {
  working = false;
  if (!session || !target || session.blocked) return;
  const began = performance.now();
  const result = session.move(view.toScene(target));
  $('time').textContent = `${(performance.now() - began).toFixed(1)}ms`;
  $('error').textContent = `${result.error.toFixed(3)}px`;
  working = result.pending;
  if (!result.pending) say(result.reached ? '목표 위치에 도달했습니다.' : `${result.reason}.`);
  dirty = true;
}

function frame() {
  if (working) step();
  if (dirty) {
    dirty = false;
    view.draw(scene, { active: session?.item ?? null, pull: session ? target : null, base: false });
  }
  requestAnimationFrame(frame);
}

function setLength() {
  if (session) {
    session.setOptions({ lengthChange: lengthChange() });
    working = Boolean(target);
  }
  refresh();
}

function readColors() {
  const css = getComputedStyle($('stage'));
  for (const key of Object.keys(view.colors)) {
    $('probe').style.color = css.getPropertyValue(`--c-${key}`);
    view.colors[key] = getComputedStyle($('probe')).color;
  }
  dirty = true;
}

for (const m of MODELS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.key = m.key;
  b.textContent = m.label;
  b.addEventListener('click', () => { if (!session) load(m); });
  $('models').append(b);
}
$('length').addEventListener('click', () => {
  lengthButton = !lengthButton;
  say(lengthButton ? '길이 변경을 켰습니다. 끄는 노드의 링크나 원의 길이가 바뀝니다.' : '길이 변경을 껐습니다.');
  setLength();
});
$('edit').addEventListener('click', () => {
  editMode = !editMode;
  if (session) session.setOptions({ editMode });
  say(editMode ? '편집 모드: 길이 변경에 최대 길이 제한이 없습니다.' : '일반 모드: 길이 변경은 최대 길이까지만 됩니다.');
  refresh();
});
$('undo').addEventListener('click', () => travel(undo, redo));
$('redo').addEventListener('click', () => travel(redo, undo));
$('fit').addEventListener('click', () => { view.fit(scene); dirty = true; });
$('reset').addEventListener('click', () => {
  if (session) return;
  const before = JSON.stringify(scene);
  scene = cloneScene(model.make().scene);
  record(before);
  view.fit(scene);
  say('처음 모양으로 되돌렸습니다.');
  refresh();
});

addEventListener('keydown', (e) => {
  if (e.key === 'Alt') {
    e.preventDefault();
    if (!altKey) { altKey = true; setLength(); }
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) travel(redo, undo); else travel(undo, redo);
  } else if (e.ctrlKey && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    travel(redo, undo);
  }
});
addEventListener('keyup', (e) => { if (e.key === 'Alt') { altKey = false; setLength(); } });
addEventListener('blur', () => { if (altKey) { altKey = false; setLength(); } });

/** 자동 검사: Node에서 돌리는 것과 같은 목록을 이 기기에서 실행한다. */
let running = false;
async function runCases() {
  if (running) return;
  running = true;
  const list = $('results');
  list.replaceChildren();
  $('report').hidden = false;
  let passed = 0;
  let failed = 0;
  let group = '';
  for (const c of CASES) {
    if (c.group !== group) {
      group = c.group;
      const h = document.createElement('li');
      h.className = 'group';
      h.textContent = group;
      list.append(h);
    }
    $('summary').textContent = `${passed + failed} / ${CASES.length} 검사 중`;
    await new Promise((r) => setTimeout(r));
    const li = document.createElement('li');
    try {
      const note = c.run();
      passed++;
      li.textContent = note ? `${c.name} (${note})` : c.name;
    } catch (e) {
      failed++;
      li.className = 'bad';
      li.textContent = `${c.name}: ${e.message}`;
    }
    list.append(li);
  }
  $('summary').textContent = failed ? `${CASES.length}개 중 ${failed}개 실패` : `${CASES.length}개 모두 통과`;
  running = false;
}
$('run').addEventListener('click', runCases);
$('close').addEventListener('click', () => { $('report').hidden = true; });

new ResizeObserver(() => { view.resize(); dirty = true; }).observe($('stage'));
new MutationObserver(readColors).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readColors);

view.resize();
readColors();
load(MODELS[0]);
requestAnimationFrame(frame);
