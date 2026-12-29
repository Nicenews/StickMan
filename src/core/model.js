/**
 * 객체 모델. 다른 모듈에 의존하지 않는다(ARC-02).
 *
 * @typedef {{id:number, x:number, y:number, fixed:boolean, internal:boolean}} Node
 * @typedef {{id:number, a:number, b:number, length:number, maxLength:number,
 *   color:string, width:number, z:number}} Link
 *   length는 기준 길이이며 항상 현재 길이와 같다(MOD-07).
 * @typedef {'node'|'link'|'circle'|'face'|'rule'} Kind
 * @typedef {{kind:Kind, id:number}} Item
 * @typedef {{id:number, kind:'circle4'|'circle2', top:number, bottom:number, left:number,
 *   right:number, center:number, side:1|-1, width:number, height:number, maxWidth:number,
 *   maxHeight:number, fill:string, filled:boolean, stroke:string, strokeWidth:number, z:number}} Circle
 *   원2의 가로세로 비율은 width / height다. filled가 false면 안을 비운다.
 * @typedef {{id:number, nodes:number[], color:string, opacity:number, z:number}} Face
 * @typedef {{id:number, type:'angle'|'ratio'|'slider', nodes:[number,number,number],
 *   value:number, locked:boolean}} Rule
 *   value: 각도는 사이각의 크기(rad), 비율은 셋째 쪽 길이 / 첫 쪽 길이, 슬라이더는 0~1.
 * @typedef {{version:1, name:string, nextId:number, baseNode:number|null, nodes:Node[],
 *   links:Link[], circles:Circle[], faces:Face[], rules:Rule[]}} Scene
 */

/** @returns {Scene} */
export function createScene(name = '') {
  return {
    version: 1, name, nextId: 1, baseNode: null,
    nodes: [], links: [], circles: [], faces: [], rules: [],
  };
}

/** @param {Scene} scene @returns {Scene} */
export function cloneScene(scene) {
  return JSON.parse(JSON.stringify(scene));
}

/** @param {Scene} scene @param {number} id */
export function getNode(scene, id) {
  const node = scene.nodes.find((n) => n.id === id);
  if (!node) throw new Error(`노드 ${id}이(가) 없습니다`);
  return node;
}

const LISTS = { node: 'nodes', link: 'links', circle: 'circles', face: 'faces', rule: 'rules' };

/** 종류에 맞는 목록 @param {Scene} scene @param {Kind} kind @returns {any[]} */
export const listOf = (scene, kind) => scene[LISTS[kind]];

/** @param {Scene} scene @param {Item|null} item */
export const findItem = (scene, item) => (item ? listOf(scene, item.kind).find((e) => e.id === item.id) ?? null : null);

/** @param {Scene} scene @param {number} a @param {number} b */
export function findLink(scene, a, b) {
  return scene.links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)) ?? null;
}

/** 맨 앞에 놓을 겹침 순서 */
export const topZ = (scene) =>
  Math.max(0, ...scene.links.map((l) => l.z), ...scene.circles.map((c) => c.z), ...scene.faces.map((f) => f.z)) + 1;

/** @returns {number} 새 노드의 ID */
export function addNode(scene, x, y, { fixed = false, internal = false } = {}) {
  const id = scene.nextId++;
  scene.nodes.push({ id, x, y, fixed, internal });
  if (scene.baseNode === null && !internal) scene.baseNode = id;
  return id;
}

/** 기준 길이와 최대 길이는 현재 거리로 정한다. @returns {number} 새 링크의 ID */
export function addLink(scene, a, b, { color = '#1d2733', width = 6, maxLength = 0 } = {}) {
  const p = getNode(scene, a);
  const q = getNode(scene, b);
  const length = Math.hypot(q.x - p.x, q.y - p.y);
  const id = scene.nextId++;
  scene.links.push({ id, a, b, length, maxLength: Math.max(length, maxLength), color, width, z: topZ(scene) });
  return id;
}

/**
 * 원4 또는 원2를 만든다. bottomNode를 주면 그 노드를 원의 아래 노드로 쓴다.
 * @returns {number} 새 원의 ID
 */
export function addCircle(scene, kind, cx, cy, {
  width = 50, height = 50, bottomNode = null, fill = '#1d2733', filled = true, stroke = '#1d2733', strokeWidth = 0,
} = {}) {
  const sideInternal = kind === 'circle2';
  const top = addNode(scene, cx, cy - height / 2);
  const bottom = bottomNode ?? addNode(scene, cx, cy + height / 2);
  const left = addNode(scene, cx - width / 2, cy, { internal: sideInternal });
  const right = addNode(scene, cx + width / 2, cy, { internal: sideInternal });
  const center = addNode(scene, cx, cy, { internal: true });
  const id = scene.nextId++;
  scene.circles.push({
    id, kind, top, bottom, left, right, center, side: 1, width, height,
    maxWidth: width, maxHeight: height, fill, filled, stroke, strokeWidth, z: topZ(scene),
  });
  return id;
}

/** @returns {number} 새 면의 ID */
export function addFace(scene, nodes, { color = '#7fb2e5', opacity = 0.35, z = 0 } = {}) {
  if (new Set(nodes).size < 3) throw new Error('면에는 서로 다른 노드가 3개 이상 필요합니다');
  const id = scene.nextId++;
  scene.faces.push({ id, nodes: [...nodes], color, opacity, z });
  return id;
}
