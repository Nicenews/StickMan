/** 규칙의 추가와 삭제(SOL-10, SOL-26, SOL-36). */
import { cloneScene, findLink, getNode } from './model.js';
import { dragTo } from './drag.js';
import { gap, nearestOnSegment, pointAt } from './geometry.js';
import { ruleValues } from './solver.js';

const refuse = (reason) => ({ ok: false, reason, id: null });

/**
 * 규칙에 맞는 자리로 노드를 옮긴다(SOL-26). 비율은 셋째 노드를 맞은편으로, 슬라이더는 첫 노드를 선분 위로 옮긴다.
 * 사본에서 먼저 풀어 보고, 옮길 수 없으면 장면을 건드리지 않는다.
 * @returns {string} 옮길 수 없는 이유. 옮겼으면 빈 문자열
 */
function settle(scene, type, [a, b, c]) {
  if (type === 'angle') return '';
  const moving = type === 'ratio' ? c : a;
  const target = type === 'ratio' ? pointAt(b, a, -gap(b, c) / gap(a, b)) : pointAt(b, c, nearestOnSegment(a, b, c));
  if (gap(moving, target) <= 0.01) return '';

  const trial = cloneScene(scene);
  const held = [a.id, b.id, c.id].filter((id) => id !== moving.id);
  const result = dragTo(trial, { kind: 'node', id: moving.id }, target, { tempFixed: held });
  if (gap(getNode(trial, moving.id), target) > 0.1) {
    return result.ok ? '노드를 규칙에 맞는 위치로 옮길 수 없습니다' : result.reason;
  }
  for (const key of ['nodes', 'links', 'circles', 'rules']) {
    scene[key].forEach((element, i) => Object.assign(element, trial[key][i]));
  }
  return '';
}

/**
 * @param {import('./model.js').Scene} scene
 * @param {'angle'|'ratio'|'slider'} type
 * @param {[number, number, number]} nodes 선택 순서대로
 * @returns {{ok:boolean, reason:string, id:number|null}}
 */
export function addRule(scene, type, nodes) {
  const [first, second, third] = nodes;
  if (new Set(nodes).size !== 3) return refuse('서로 다른 노드 3개를 골라야 합니다');
  const points = nodes.map((id) => getNode(scene, id));
  if (points.some((n) => n.internal)) return refuse('내부 노드에는 규칙을 걸 수 없습니다');

  const same = scene.rules.some((r) => {
    if (r.type !== type) return false;
    const [a, b, c] = r.nodes;
    if (type === 'slider') return false;
    return b === second && ((a === first && c === third) || (a === third && c === first));
  });
  if (same) return refuse('같은 규칙이 이미 있습니다');
  if (type === 'slider' && scene.rules.some((r) => r.type === 'slider' && r.nodes[0] === first)) {
    return refuse('이미 슬라이더인 노드입니다');
  }

  if (type === 'slider' ? gap(points[1], points[2]) < 1e-6 : gap(points[0], points[1]) < 1e-6 || gap(points[1], points[2]) < 1e-6) {
    return refuse('겹친 노드에는 규칙을 걸 수 없습니다');
  }
  if (type === 'ratio' && !(findLink(scene, first, second) && findLink(scene, second, third))) {
    return refuse('비율 규칙은 링크로 이어진 노드에만 걸 수 있습니다');
  }
  if (type === 'slider' && !findLink(scene, second, third)) {
    return refuse('슬라이더의 선분은 링크여야 합니다');
  }

  const refused = settle(scene, type, points);
  if (refused) return refuse(refused);

  // 고정된 노드를 슬라이더로 만들면 선분 위의 그 자리에 잠근 것으로 바꾼다(EDT-09).
  const locked = type === 'slider' && points[0].fixed;
  if (locked) points[0].fixed = false;
  const id = scene.nextId++;
  const rule = { id, type, nodes: [first, second, third], value: 0, locked: false };
  scene.rules.push(rule);
  rule.value = ruleValues(scene, new Map(scene.nodes.map((n) => [n.id, n]))).get(id);
  rule.locked = locked;
  return { ok: true, reason: '', id };
}

export function removeRule(scene, id) {
  scene.rules = scene.rules.filter((r) => r.id !== id);
}
