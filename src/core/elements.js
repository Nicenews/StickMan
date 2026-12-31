/**
 * 요소의 추가, 삭제, 연결, 순서, 고정, 기준점. 장면을 직접 고친다.
 * 화면이나 되돌리기를 모르며, 에디터가 사본에 대고 부른다(ARC-04).
 *
 * @typedef {import('./model.js').Scene} Scene
 * @typedef {import('./model.js').Item} Item
 * @typedef {{ok:boolean, message:string, item:Item|null}} Outcome
 *   ok가 false면 message는 거부한 이유다. item은 명령 뒤에 고를 요소다.
 */
import { EDIT, SOLVER } from '../config.js';
import {
  addCircle, addFace, addLink, addNode, cloneScene, findItem, findLink, getNode, listOf, topZ,
} from './model.js';
import { gap } from './geometry.js';
import { ruleValues, settle } from './solver.js';
import { object, toward } from './words.js';

/** @returns {Outcome} */
export const done = (message, item = null) => ({ ok: true, message, item });
/** @returns {Outcome} */
export const refuse = (message) => ({ ok: false, message, item: null });

/** 새 도형. 모두 (x, y)가 한가운데다. */
export const SHAPES = {
  link(scene, x, y) {
    const half = EDIT.linkLength / 2;
    const id = addLink(scene, addNode(scene, x - half, y), addNode(scene, x + half, y));
    return done('링크를 추가했습니다', { kind: 'link', id });
  },
  triangle(scene, x, y) {
    const half = EDIT.triangleSide / 2;
    const height = half * Math.sqrt(3);
    return polygon(scene, '삼각형', [[x, y - (height * 2) / 3], [x + half, y + height / 3], [x - half, y + height / 3]]);
  },
  rectangle(scene, x, y) {
    const [w, h] = [EDIT.rectangleWidth / 2, EDIT.rectangleHeight / 2];
    return polygon(scene, '사각형', [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]]);
  },
  circle4(scene, x, y) {
    const id = addCircle(scene, 'circle4', x, y, { width: EDIT.circleSize, height: EDIT.circleSize });
    return done('원4를 추가했습니다', { kind: 'circle', id });
  },
  circle2(scene, x, y) {
    const id = addCircle(scene, 'circle2', x, y, { width: EDIT.circleSize, height: EDIT.circleSize });
    return done('원2를 추가했습니다', { kind: 'circle', id });
  },
};

/** 노드, 링크, 면을 함께 만든다(EDT-01). */
function polygon(scene, name, points) {
  const nodes = points.map(([x, y]) => addNode(scene, x, y));
  // 면은 먼저 있던 요소의 앞, 자기 링크의 바로 뒤에 놓는다.
  const id = addFace(scene, nodes, { z: topZ(scene) });
  nodes.forEach((n, i) => addLink(scene, n, nodes[(i + 1) % nodes.length]));
  return done(`${name}을 추가했습니다`, { kind: 'face', id });
}

/** 고른 노드로 면을 만든다(EDT-03). @returns {Outcome} */
export function makeFace(scene, nodes) {
  if (new Set(nodes).size < 3) return refuse('면을 만들려면 노드를 3개 이상 고르세요');
  if (nodes.some((id) => getNode(scene, id).internal)) return refuse('내부 노드로는 면을 만들 수 없습니다');
  return done('면을 만들었습니다', { kind: 'face', id: addFace(scene, [...new Set(nodes)]) });
}

const circleNodes = (c) => [c.top, c.bottom, c.left, c.right, c.center];

/** 링크·원·면이 쓰는 노드인지 */
function isUsed(scene, id) {
  return scene.links.some((l) => l.a === id || l.b === id)
    || scene.circles.some((c) => circleNodes(c).includes(id))
    || scene.faces.some((f) => f.nodes.includes(id));
}

/** 아무도 쓰지 않는 노드와, 그 노드를 쓰는 규칙을 지운다. 기준점이 사라지면 옮긴다. @returns {string} 덧붙일 안내 */
function sweep(scene, candidates) {
  const gone = new Set(candidates.filter((id) => !isUsed(scene, id)));
  scene.nodes = scene.nodes.filter((n) => !gone.has(n.id));
  scene.rules = scene.rules.filter((r) => !r.nodes.some((id) => gone.has(id)));
  if (scene.baseNode === null || !gone.has(scene.baseNode)) return '';
  scene.baseNode = scene.nodes.filter((n) => !n.internal).reduce((min, n) => Math.min(min, n.id), Infinity);
  if (scene.baseNode === Infinity) {
    scene.baseNode = null;
    return '';
  }
  return `. 기준점을 노드 ${toward(scene.baseNode)} 옮겼습니다`;
}

/** 서로 다른 노드가 3개보다 적은 면을 지운다(EDT-14). @returns {number[]} 지운 면이 쓰던 노드 */
function dropThinFaces(scene) {
  const thin = scene.faces.filter((f) => new Set(f.nodes).size < 3);
  scene.faces = scene.faces.filter((f) => !thin.includes(f));
  return thin.flatMap((f) => f.nodes);
}

/** 링크, 원, 면, 규칙을 지운다(EDT-07, EDT-08). @returns {Outcome} */
export function removeItem(scene, item) {
  const target = findItem(scene, item);
  if (!target) return refuse('지울 요소를 먼저 고르세요');
  if (item.kind === 'node') return refuse('노드만 따로 지울 수 없습니다. 링크, 원, 면을 고르세요');
  const list = listOf(scene, item.kind);
  list.splice(list.indexOf(target), 1);
  if (item.kind === 'rule') return done('규칙을 지웠습니다');

  if (item.kind === 'link') {
    // 이 링크에 걸린 비율·슬라이더 규칙도 지운다.
    const pair = (p, q) => (p === target.a && q === target.b) || (p === target.b && q === target.a);
    scene.rules = scene.rules.filter(({ type, nodes: [a, b, c] }) => !(
      (type === 'ratio' && (pair(a, b) || pair(b, c))) || (type === 'slider' && pair(b, c))));
    return done(`링크를 지웠습니다${sweep(scene, [target.a, target.b])}`);
  }
  if (item.kind === 'circle') return done(`원을 지웠습니다${sweep(scene, circleNodes(target))}`);
  return done(`면을 지웠습니다${sweep(scene, target.nodes)}`);
}

/** 두 노드를 연결할 수 없는 이유 */
function whyNotConnect(scene, a, b) {
  const both = (nodes) => nodes.includes(a) && nodes.includes(b);
  if (a === b) return '서로 다른 노드를 겹쳐 주세요';
  if (scene.links.some((l) => both([l.a, l.b]))) return '같은 링크의 양 끝은 연결할 수 없습니다';
  if (scene.circles.some((c) => both(circleNodes(c)))) return '같은 원의 노드끼리는 연결할 수 없습니다';
  if (scene.rules.some((r) => both(r.nodes))) return '같은 규칙에 속한 노드끼리는 연결할 수 없습니다';
  const slides = (id) => scene.rules.some((r) => r.type === 'slider' && r.nodes[0] === id);
  if (slides(a) && slides(b)) return '슬라이더 노드끼리는 연결할 수 없습니다';
  return '';
}

/**
 * 겹친 두 노드를 하나로 합친다(EDT-04). 번호가 작은 노드가 남는다.
 * @param {Scene} scene @param {number} first @param {number} second
 * @returns {Outcome}
 */
export function connect(scene, first, second) {
  const reason = whyNotConnect(scene, first, second);
  if (reason) return refuse(reason);
  const keep = getNode(scene, Math.min(first, second));
  const drop = getNode(scene, Math.max(first, second));
  if (keep.internal || drop.internal) return refuse('내부 노드는 연결할 수 없습니다');
  if (keep.fixed && drop.fixed && gap(keep, drop) > 0.01) return refuse('고정된 두 노드가 떨어져 있어 연결할 수 없습니다');

  // 남는 노드가 자유롭고 사라지는 노드가 고정이면 고정된 자리로 간다.
  if (drop.fixed && !keep.fixed) Object.assign(keep, { x: drop.x, y: drop.y, fixed: true });
  if (scene.baseNode === drop.id) scene.baseNode = keep.id;
  const swap = (id) => (id === drop.id ? keep.id : id);
  for (const l of scene.links) Object.assign(l, { a: swap(l.a), b: swap(l.b) });
  for (const c of scene.circles) {
    Object.assign(c, { top: swap(c.top), bottom: swap(c.bottom), left: swap(c.left), right: swap(c.right) });
  }
  for (const f of scene.faces) f.nodes = [...new Set(f.nodes.map(swap))];
  for (const r of scene.rules) r.nodes = /** @type {[number,number,number]} */ (r.nodes.map(swap));
  scene.nodes = scene.nodes.filter((n) => n !== drop);
  dropRepeats(scene);
  matchRatios(scene);
  const loose = dropThinFaces(scene);
  const note = sweep(scene, loose);
  if (!scene.nodes.includes(keep)) return refuse('연결하면 남는 요소가 없습니다');

  const trouble = fitTogether(scene, keep.id);
  return trouble ? refuse(trouble) : done(`노드 ${object(drop.id)} 노드 ${keep.id}에 연결했습니다${note}`, { kind: 'node', id: keep.id });
}

/** 합친 뒤 똑같아진 링크와 규칙은 번호가 작은 것만 남긴다. */
function dropRepeats(scene) {
  const first = (list, key) => {
    const seen = new Set();
    return [...list].sort((p, q) => p.id - q.id).filter((e) => !seen.has(key(e)) && seen.add(key(e)));
  };
  const links = new Set(first(scene.links, (l) => [l.a, l.b].sort((p, q) => p - q).join()));
  const rules = new Set(first(scene.rules, (r) => [r.type, ...r.nodes].join()));
  scene.links = scene.links.filter((l) => links.has(l));
  scene.rules = scene.rules.filter((r) => rules.has(r));
}

/** 비율 규칙의 값을 링크 길이에 맞춘다. 링크가 합쳐지거나 길이가 바뀌면 비율도 달라진다. */
function matchRatios(scene) {
  for (const r of scene.rules) {
    if (r.type !== 'ratio') continue;
    const [a, b, c] = r.nodes;
    r.value = findLink(scene, b, c).length / findLink(scene, a, b).length;
  }
}

/** 조금 어긋나게 겹친 만큼 길이와 규칙에 맞춰 자리를 잡는다. @returns {string} 맞출 수 없는 이유 */
function fitTogether(scene, id) {
  for (const hold of [[id], []]) {
    const positions = settle(scene, [id], hold);
    if (positions) {
      movePoints(scene, positions);
      return '';
    }
  }
  // 단단한 구조라 맞출 수 없으면 이 노드에 달린 링크의 길이를 겹친 자리에 맞춘다.
  const trial = cloneScene(scene);
  for (const l of trial.links) {
    if (l.a !== id && l.b !== id) continue;
    l.length = Math.max(SOLVER.minLength, gap(getNode(trial, l.a), getNode(trial, l.b)));
    l.maxLength = Math.max(l.maxLength, l.length);
  }
  matchRatios(trial);
  const positions = settle(trial, [id], [id]);
  if (!positions) return '이 자리에서는 길이와 규칙을 맞출 수 없습니다. 노드를 더 가까이 겹쳐 주세요';
  scene.links = trial.links;
  scene.rules = trial.rules;
  movePoints(scene, positions);
  return '';
}

/** 솔버가 돌려준 좌표를 장면에 넣는다. 미끄러진 슬라이더의 위치도 저장한다. */
export function movePoints(scene, positions) {
  for (const n of scene.nodes) Object.assign(n, positions.get(n.id));
  const values = ruleValues(scene, positions);
  for (const r of scene.rules) if (r.type === 'slider') r.value = values.get(r.id);
}

/** 뒤에서 앞으로 정렬한 링크·원·면. 겹침 순서가 같으면 면, 링크, 원 순서다. */
export function stackOf(scene) {
  return ['face', 'link', 'circle']
    .flatMap((kind) => listOf(scene, kind).map((element) => ({ kind, element })))
    .sort((p, q) => p.element.z - q.element.z);
}

const PLACES = {
  front: { name: '맨 앞으로', to: (_, last) => last },
  forward: { name: '앞으로', to: (i, last) => Math.min(i + 1, last) },
  backward: { name: '뒤로', to: (i) => Math.max(i - 1, 0) },
  back: { name: '맨 뒤로', to: () => 0 },
};

/** 겹침 순서를 바꾼다(EDT-06). @param {keyof typeof PLACES} place @returns {Outcome} */
export function reorder(scene, item, place) {
  const stack = stackOf(scene);
  const from = stack.findIndex((e) => e.kind === item?.kind && e.element.id === item.id);
  if (from < 0) return refuse('순서를 바꿀 링크, 원, 면을 고르세요');
  const to = PLACES[place].to(from, stack.length - 1);
  if (to === from) return refuse(to === 0 ? '이미 맨 뒤에 있습니다' : '이미 맨 앞에 있습니다');
  stack.splice(to, 0, ...stack.splice(from, 1));
  stack.forEach((e, i) => { e.element.z = i + 1; });
  return done(`${PLACES[place].name} 옮겼습니다`, item);
}

/** 영구 고정을 켜고 끈다. 슬라이더 노드는 선분 위의 위치를 잠그거나 푼다(EDT-09). @returns {Outcome} */
export function toggleFixed(scene, id) {
  const node = getNode(scene, id);
  if (node.internal) return refuse('내부 노드는 고정할 수 없습니다');
  const slider = scene.rules.find((r) => r.type === 'slider' && r.nodes[0] === id);
  const item = { kind: /** @type {const} */ ('node'), id };
  if (slider && !node.fixed) {
    slider.locked = !slider.locked;
    return done(slider.locked ? '슬라이더를 선분의 현재 위치에 잠갔습니다' : '슬라이더의 잠금을 풀었습니다', item);
  }
  node.fixed = !node.fixed;
  return done(node.fixed ? `노드 ${object(id)} 고정했습니다` : `노드 ${id}의 고정을 풀었습니다`, item);
}

/** 기준점을 정한다(MOD-03). @returns {Outcome} */
export function setBase(scene, id) {
  if (getNode(scene, id).internal) return refuse('내부 노드는 기준점이 될 수 없습니다');
  scene.baseNode = id;
  return done(`노드 ${object(id)} 기준점으로 정했습니다`, { kind: 'node', id });
}
