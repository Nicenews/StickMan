/** 속성 바꾸기(EDT-05, EDT-12). 장면을 직접 고치며, 에디터가 사본에 대고 부른다. */
import { SOLVER } from '../config.js';
import { dragTo } from './drag.js';
import { done, movePoints, refuse } from './elements.js';
import { cloneScene, findItem, findLink, getNode } from './model.js';
import { settle } from './solver.js';

/** @typedef {import('./model.js').Scene} Scene @typedef {import('./elements.js').Outcome} Outcome */
/** @typedef {{editMode:boolean, lengthChange?:boolean}} Mode */

const show = (n) => String(Math.round(n * 100) / 100);

/** 노드를 좌표로 옮긴다. 끌 때와 같은 규칙을 따른다. @param {Mode} mode @returns {Outcome} */
export function setNodePosition(scene, id, x, y, mode) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return refuse('좌표에는 숫자를 넣으세요');
  const result = dragTo(scene, { kind: 'node', id }, { x, y }, mode);
  if (!result.ok) return refuse(result.reason);
  return done(result.reached ? '노드를 옮겼습니다' : '길이와 규칙이 허용하는 곳까지만 옮겼습니다', { kind: 'node', id });
}

/** 한 비율로 함께 변하는 링크. 비율 규칙을 타고 이어진다. */
function linkedByRatio(scene, link) {
  const links = new Set([link]);
  const centers = new Set();
  const seen = new Set();
  const ratios = scene.rules.filter((r) => r.type === 'ratio')
    .map(({ nodes: [a, b, c] }) => ({ center: b, pair: [findLink(scene, a, b), findLink(scene, b, c)] }));
  for (let grew = true; grew;) {
    grew = false;
    for (const ratio of ratios) {
      const { center, pair } = ratio;
      if (seen.has(ratio) || !pair.some((l) => links.has(l))) continue;
      pair.forEach((l) => l && links.add(l));
      seen.add(ratio);
      centers.add(center);
      grew = true;
    }
  }
  return { links: [...links], centers: [...centers] };
}

/**
 * 크기를 조금씩 바꾸며 자리를 잡는다. hold를 차례로 시도하고, 모두 안 되면 장면을 그대로 둔다.
 * @param {Scene} scene
 * @param {number[]} nodes 바뀌는 곳의 노드
 * @param {number[][]} holds 제자리에 둘 노드의 후보
 * @param {number} distance 가장 많이 변하는 길이
 * @param {(trial:Scene, t:number)=>void} resize t(0~1)만큼 바꾼 크기를 사본에 넣는다
 */
function growTo(scene, nodes, holds, distance, resize) {
  const steps = Math.max(1, Math.ceil(distance / SOLVER.stepSize));
  for (const hold of holds) {
    const trial = cloneScene(scene);
    let good = true;
    for (let i = 1; i <= steps && good; i++) {
      resize(trial, i / steps);
      const positions = settle(trial, nodes, hold);
      good = positions !== null;
      if (good) movePoints(trial, positions);
    }
    if (good) {
      Object.assign(scene, trial);
      return true;
    }
  }
  return false;
}

/**
 * 링크 길이를 숫자로 바꾼다(EDT-12). 번호가 큰 노드가 움직이고 다른 링크의 길이는 그대로다.
 * @param {Mode} mode @returns {Outcome}
 */
export function setLinkLength(scene, id, value, { editMode }) {
  const link = findItem(scene, { kind: 'link', id });
  if (!link) return refuse('링크가 없습니다');
  if (!Number.isFinite(value)) return refuse('길이에는 숫자를 넣으세요');
  const { links, centers } = linkedByRatio(scene, link);
  const fixed = (n) => getNode(scene, n).fixed;
  const ends = [...new Set(links.flatMap((l) => [l.a, l.b]))].filter((n) => !centers.includes(n));
  if (centers.length === 0 && ends.every(fixed)) {
    return refuse('양 끝이 고정되어 길이를 바꿀 수 없습니다');
  }

  // 함께 변하는 링크가 모두 1px 이상, 일반 모드에서는 최대 길이 이하가 되게 맞춘다.
  const low = Math.max(...links.map((l) => SOLVER.minLength / l.length));
  const high = editMode ? Infinity : Math.min(...links.map((l) => l.maxLength / l.length));
  const wanted = value / link.length;
  const factor = Math.max(low, Math.min(high, wanted));
  const goals = new Map(links.map((l) => [l.id, { from: l.length, to: l.length * factor }]));

  const small = Math.min(link.a, link.b);
  const large = Math.max(link.a, link.b);
  const holds = centers.length ? [centers, []] : fixed(large) ? [[]] : [[small], [large], []];
  const distance = Math.max(...links.map((l) => Math.abs(l.length * (factor - 1))));
  const good = growTo(scene, [...ends, ...centers], holds, distance, (trial, t) => {
    for (const l of trial.links) {
      const goal = goals.get(l.id);
      if (!goal) continue;
      l.length = goal.from + (goal.to - goal.from) * t;
      if (editMode) l.maxLength = l.length;
    }
  });
  if (!good) return refuse('고정된 노드나 규칙 때문에 그 길이로 바꿀 수 없습니다');
  const now = show(link.length * factor);
  const item = { kind: /** @type {const} */ ('link'), id };
  if (wanted > high * (1 + 1e-9)) return done(`일반 모드의 최대 길이인 ${now}px로 맞췄습니다`, item);
  if (wanted < low * (1 - 1e-9)) return done(`가장 짧은 길이인 ${now}px로 맞췄습니다`, item);
  return done(`길이를 ${now}px로 바꿨습니다`, item);
}

/** 원의 가로·세로 지름을 바꾼다. 중심은 되도록 제자리에 둔다. @param {Mode} mode @returns {Outcome} */
export function setCircleSize(scene, id, size, { editMode }) {
  const circle = findItem(scene, { kind: 'circle', id });
  if (!circle) return refuse('원이 없습니다');
  const from = { width: circle.width, height: circle.height };
  const to = { ...from, ...size };
  if (!Number.isFinite(to.width) || !Number.isFinite(to.height)) return refuse('지름에는 숫자를 넣으세요');
  const limit = (v, max) => Math.max(SOLVER.minLength, editMode ? v : Math.min(v, max));
  const goal = { width: limit(to.width, circle.maxWidth), height: limit(to.height, circle.maxHeight) };

  const { top, bottom, left, right, center } = circle;
  const distance = Math.max(Math.abs(goal.width - from.width), Math.abs(goal.height - from.height));
  const good = growTo(scene, [top, bottom, left, right, center], [[center], []], distance, (trial, t) => {
    const c = findItem(trial, { kind: 'circle', id });
    c.width = from.width + (goal.width - from.width) * t;
    c.height = from.height + (goal.height - from.height) * t;
    if (editMode) Object.assign(c, { maxWidth: c.width, maxHeight: c.height });
  });
  if (!good) return refuse('고정된 노드나 규칙 때문에 그 크기로 바꿀 수 없습니다');
  const cut = goal.width !== to.width || goal.height !== to.height;
  return done(cut ? `가능한 크기인 ${show(goal.width)}×${show(goal.height)}px로 맞췄습니다` : '원의 크기를 바꿨습니다', { kind: 'circle', id });
}

const isColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const inRange = (min, max) => (v) => Number.isFinite(v) && v >= min && v <= max;
const isFlag = (v) => typeof v === 'boolean';

/** 종류마다 바꿀 수 있는 모양과 허용하는 값 */
export const STYLES = {
  link: { color: isColor, width: inRange(0.5, 200) },
  circle: { fill: isColor, filled: isFlag, stroke: isColor, strokeWidth: inRange(0, 200) },
  face: { color: isColor, opacity: inRange(0, 1) },
};

/** 색, 굵기, 불투명도를 바꾼다. @returns {Outcome} */
export function setStyle(scene, item, style) {
  const element = findItem(scene, item);
  const allowed = STYLES[item?.kind];
  if (!element || !allowed) return refuse('모양을 바꿀 링크, 원, 면을 고르세요');
  for (const [key, value] of Object.entries(style)) {
    if (!allowed[key]?.(value)) return refuse('사용할 수 없는 값입니다');
  }
  Object.assign(element, style);
  return done('', item);
}
