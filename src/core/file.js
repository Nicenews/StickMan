/**
 * 저장 형식(MOD-06)과 열기 전 검사(UI-07).
 * 파일은 JSON이며 format과 version으로 구분한다. 아는 속성만 읽어 새 장면을 만든다.
 */
import { SOLVER } from '../config.js';
import { gap } from './geometry.js';
import { createScene, findLink } from './model.js';
import { STYLES } from './properties.js';
import { ruleValues } from './solver.js';

export const FORMAT = 'stman3-object';
export const VERSION = 1;

/** @param {import('./model.js').Scene} scene @returns {string} */
export function serialize(scene) {
  const { name, nextId, baseNode, nodes, links, circles, faces, rules } = scene;
  return JSON.stringify({ format: FORMAT, version: VERSION, name, baseNode, nextId, nodes, links, circles, faces, rules }, null, 1);
}

/** 파일이 잘못된 이유를 알리는 오류 */
export class Invalid extends Error {}
export const fail = (message) => { throw new Invalid(message); };
export const LIMIT = 1e6;

export const number = (v, what, min = -LIMIT, max = LIMIT) =>
  (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : fail(`${what} 값이 올바르지 않습니다`));
export const flag = (v, what) => (typeof v === 'boolean' ? v : fail(`${what} 값이 올바르지 않습니다`));
export const choice = (v, all, what) => (all.includes(v) ? v : fail(`${what} 값이 올바르지 않습니다`));
const style = (kind, key, v, what) => (STYLES[kind][key](v) ? v : fail(`${what} 값이 올바르지 않습니다`));
export const list = (v, what) => (Array.isArray(v) ? v : fail(`${what} 목록이 없습니다`));

/**
 * 파일 내용을 검사해 장면으로 바꾼다.
 * @param {string} text
 * @returns {{ok:true, scene:import('./model.js').Scene}|{ok:false, reason:string}}
 */
export function parse(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'JSON 파일이 아닙니다' };
  }
  try {
    return { ok: true, scene: read(data) };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, reason: e.message };
    throw e;
  }
}

function read(data) {
  if (data === null || typeof data !== 'object' || data.format !== FORMAT) fail('Stman3 객체 파일이 아닙니다');
  if (data.version !== VERSION) fail(`지원하지 않는 형식 버전입니다(${String(data.version).slice(0, 20)})`);
  const scene = createScene(typeof data.name === 'string' ? data.name.slice(0, 100) : '');
  const used = new Set();
  const id = (v, what) => {
    if (!Number.isInteger(v) || v < 1 || v > LIMIT * 1000 || used.has(v)) fail(`${what}의 번호가 없거나 겹칩니다`);
    used.add(v);
    return v;
  };

  for (const n of list(data.nodes, '노드')) {
    scene.nodes.push({
      id: id(n?.id, '노드'), x: number(n.x, '노드 좌표'), y: number(n.y, '노드 좌표'),
      fixed: flag(n.fixed, '노드 고정'), internal: flag(n.internal, '내부 노드'),
    });
  }
  const nodes = new Map(scene.nodes.map((n) => [n.id, n]));
  const node = (v, what) => (nodes.has(v) ? v : fail(`${what}이(가) 없는 노드를 가리킵니다`));

  for (const l of list(data.links, '링크')) {
    const what = `링크 ${id(l?.id, '링크')}`;
    const [a, b] = [node(l.a, what), node(l.b, what)];
    if (a === b || findLink(scene, a, b)) fail(`${what}의 양 끝이 같거나 다른 링크와 겹칩니다`);
    const length = number(l.length, `${what} 길이`, SOLVER.minLength / 2);
    if (Math.abs(gap(nodes.get(a), nodes.get(b)) - length) > 1) fail(`${what}의 길이가 좌표와 맞지 않습니다`);
    scene.links.push({
      id: l.id, a, b, length, maxLength: number(l.maxLength, `${what} 최대 길이`, length - 0.01),
      color: style('link', 'color', l.color, `${what} 색`), width: style('link', 'width', l.width, `${what} 굵기`),
      z: number(l.z, `${what} 순서`),
    });
  }

  const owner = new Set();
  for (const c of list(data.circles, '원')) {
    const what = `원 ${id(c?.id, '원')}`;
    const kind = choice(c.kind, ['circle4', 'circle2'], `${what} 종류`);
    const [top, bottom, left, right, center] = [c.top, c.bottom, c.left, c.right, c.center].map((n) => node(n, what));
    if (new Set([top, bottom, left, right, center]).size !== 5) fail(`${what}의 노드가 겹칩니다`);
    const inner = kind === 'circle2' ? [left, right, center] : [center];
    if (inner.some((n) => !nodes.get(n).internal || owner.has(n))) fail(`${what}의 내부 노드가 올바르지 않습니다`);
    inner.forEach((n) => owner.add(n));
    const width = number(c.width, `${what} 가로`, SOLVER.minLength / 2);
    const height = number(c.height, `${what} 세로`, SOLVER.minLength / 2);
    if (Math.abs(gap(nodes.get(top), nodes.get(bottom)) - height) > 1
      || Math.abs(gap(nodes.get(left), nodes.get(right)) - width) > 1) fail(`${what}의 크기가 좌표와 맞지 않습니다`);
    scene.circles.push({
      id: c.id, kind, top, bottom, left, right, center, side: choice(c.side, [1, -1], `${what} 방향`), width, height,
      maxWidth: number(c.maxWidth, `${what} 최대 가로`, width - 0.01),
      maxHeight: number(c.maxHeight, `${what} 최대 세로`, height - 0.01),
      fill: style('circle', 'fill', c.fill, `${what} 채움 색`), filled: flag(c.filled, `${what} 채움`),
      stroke: style('circle', 'stroke', c.stroke, `${what} 테두리 색`),
      strokeWidth: style('circle', 'strokeWidth', c.strokeWidth, `${what} 테두리 굵기`), z: number(c.z, `${what} 순서`),
    });
  }
  if (scene.nodes.some((n) => n.internal && !owner.has(n.id))) fail('원에 속하지 않은 내부 노드가 있습니다');
  const visible = (v, what) => (nodes.get(node(v, what)).internal ? fail(`${what}이(가) 내부 노드를 가리킵니다`) : v);
  if (scene.links.some((l) => nodes.get(l.a).internal || nodes.get(l.b).internal)) fail('내부 노드에 링크가 이어져 있습니다');

  for (const f of list(data.faces, '면')) {
    const what = `면 ${id(f?.id, '면')}`;
    const corners = list(f.nodes, `${what} 노드`).map((n) => visible(n, what));
    if (corners.length < 3 || new Set(corners).size !== corners.length) fail(`${what}의 노드가 3개보다 적거나 겹칩니다`);
    scene.faces.push({
      id: f.id, nodes: corners, color: style('face', 'color', f.color, `${what} 색`),
      opacity: style('face', 'opacity', f.opacity, `${what} 불투명도`), z: number(f.z, `${what} 순서`),
    });
  }

  for (const r of list(data.rules, '규칙')) {
    const what = `규칙 ${id(r?.id, '규칙')}`;
    const type = choice(r.type, ['angle', 'ratio', 'slider'], `${what} 종류`);
    const three = list(r.nodes, `${what} 노드`).map((n) => visible(n, what));
    if (three.length !== 3 || new Set(three).size !== 3) fail(`${what}의 노드가 3개가 아닙니다`);
    const [a, b, c] = /** @type {[number,number,number]} */ (three);
    if (type === 'ratio' && !(findLink(scene, a, b) && findLink(scene, b, c))) fail(`${what}에 필요한 링크가 없습니다`);
    if (type === 'slider' && !findLink(scene, b, c)) fail(`${what}에 필요한 링크가 없습니다`);
    if (type === 'slider' && scene.rules.some((o) => o.type === 'slider' && o.nodes[0] === a)) fail(`${what}의 슬라이더가 겹칩니다`);
    const top = { angle: Math.PI + 0.001, ratio: LIMIT, slider: 1 }[type];
    const value = number(r.value, `${what} 기준값`, type === 'ratio' ? 1 / LIMIT : 0, top);
    scene.rules.push({ id: r.id, type, nodes: [a, b, c], value, locked: flag(r.locked, `${what} 잠금`) });
  }
  checkRules(scene, nodes);

  scene.baseNode = data.baseNode === null ? null : visible(data.baseNode, '기준점');
  if (scene.baseNode === null && scene.nodes.length) fail('기준점이 없습니다');
  scene.nextId = Math.max(number(data.nextId, '다음 번호', 1, LIMIT * 1001), ...[...used].map((v) => v + 1));
  return scene;
}

/** 규칙의 기준값과 좌표가 어긋나 있으면 끌 때 튀므로 미리 거른다. */
function checkRules(scene, nodes) {
  const measured = ruleValues(scene, nodes);
  for (const r of scene.rules) {
    const [a, b, c] = r.nodes.map((n) => nodes.get(n));
    const now = measured.get(r.id);
    let off = false;
    if (r.type === 'angle') off = Math.abs(now - r.value) > 0.05;
    else if (r.type === 'ratio') off = Math.abs(gap(a, c) - gap(a, b) - gap(b, c)) > 1 || Math.abs(now / r.value - 1) > 0.05;
    else {
      const t = r.value;
      off = gap(a, { x: b.x + t * (c.x - b.x), y: b.y + t * (c.y - b.y) }) > 1;
    }
    if (off) fail(`규칙 ${r.id}의 값이 좌표와 맞지 않습니다`);
  }
}
