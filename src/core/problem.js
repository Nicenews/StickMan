/**
 * 장면과 이동 요청을 솔버가 풀 문제로 바꾼다. 장면은 고치지 않는다.
 *
 * @typedef {import('./model.js').Scene} Scene
 * @typedef {import('./model.js').Rule} Rule
 * @typedef {import('./model.js').Link} Link
 * @typedef {import('./solver.js').DragItem} DragItem
 * @typedef {import('./solver.js').Request} Request
 * @typedef {import('./constraints.js').Constraint} Constraint
 *
 * @typedef {{rule:Rule, first:number, center:number, third:number, linkA:Link|null, linkB:Link|null}} Ratio
 *
 * Plan: 이번 드래그에서 무엇이 변하는지. 노드·링크·원·규칙은 ID로 나타낸다.
 * @typedef {object} Plan
 * @property {Set<number>} fixed 움직이지 않는 노드
 * @property {Ratio[]} ratios 모든 비율 규칙
 * @property {Set<Ratio>} variableRatios 길이가 변하는 비율 규칙(SOL-19)
 * @property {Set<number>} variableLinks 그 규칙의 링크
 * @property {Set<number>} driven 끄는 노드와, 비율 규칙을 타고 따라오는 끝 노드
 * @property {Set<number>} freeLinks 길이 변경으로 늘고 주는 링크(SOL-20)
 * @property {Map<number,'vertical'|'horizontal'>} varyingCircles 길이 변경으로 지름이 변하는 원과 그 축
 * @property {number|null} axisOnly 현재 축으로만 늘고 주는 원에서 끄는 노드의 반대편 노드(SOL-28)
 * @property {Set<number>} heldCenters 제자리에 두려는 원의 중심(SOL-07)
 * @property {Set<number>} restingAngles 놓을 때까지 쉬는 각도 규칙(SOL-21, SOL-24)
 * @property {boolean} noUpper 최대 길이 제한이 없는지
 *
 * Variant: 한 가지 푸는 방법. 앞에 있는 것부터 시도한다.
 * @typedef {{constraints:Constraint[], pins:Set<number>}} Variant  pins는 제자리에 묶어 둘 노드 번호
 *
 * Problem: 여기부터 노드는 ID가 아니라 장면 배열의 순서 번호로 나타낸다.
 * @typedef {object} Problem
 * @property {Plan} plan
 * @property {Map<number,number>} index 노드 ID → 순서 번호
 * @property {Float64Array} start 시작 좌표 [x0, y0, x1, y1, …]
 * @property {number[]} dragged 끄는 노드
 * @property {{nodes:number[], weights:number[]}} grab 잡은 점
 * @property {[number,number]|null} segment 슬라이더 노드를 직접 끌 때의 선분
 * @property {number|null} pivot 회전축이 되는 고정 노드
 * @property {Variant[]} variants
 * @property {Constraint[]} every 끄는 곳과 이어지지 않은 것까지 모든 제약
 * @property {Float64Array} baseMass 노드별 역질량
 * @property {number[]} order 끄는 노드에서 가까운 순서의 노드
 * @property {[number,number,number,number][]} axes 원마다 위·아래·왼쪽·오른쪽 노드
 */
import { SOLVER } from '../config.js';
import {
  angle, atRatio, distance, distanceRange, linearPoint, onSegment, perpendicularFixed, perpendicularScaled, signedAngle,
} from './constraints.js';
import { findLink } from './model.js';

const { compliance: COMP, minLength: MIN } = SOLVER;

/** 끄는 대상에 속한 노드 ID. 대상이 없으면 빈 배열 */
export function itemNodes(scene, item) {
  if (item.kind === 'link') {
    const link = scene.links.find((l) => l.id === item.id);
    return link ? [link.a, link.b] : [];
  }
  if (item.kind === 'face') return scene.faces.find((f) => f.id === item.id)?.nodes ?? [];
  if (item.kind === 'circle') {
    const c = scene.circles.find((k) => k.id === item.id);
    return c ? [c.top, c.bottom, c.left, c.right, c.center] : [];
  }
  if (item.kind === 'nodes') return item.nodes;
  return scene.nodes.some((n) => n.id === item.id) ? [item.id] : [];
}

/** 이 노드들과, 같은 링크·원·규칙에 속한 노드 */
export function neighbors(scene, nodes) {
  const groups = [
    ...scene.links.map((l) => [l.a, l.b]),
    ...scene.circles.map((c) => [c.top, c.bottom, c.left, c.right, c.center]),
    ...scene.rules.map((r) => r.nodes),
  ];
  return [...new Set([...nodes, ...groups.filter((g) => g.some((id) => nodes.includes(id))).flat()])];
}

/** 끌 수 있는지 확인한다(SOL-13, SOL-15, SOL-38, SOL-39). @returns {string} 끌 수 없는 이유. 끌 수 있으면 빈 문자열 */
export function whyNotDraggable(scene, item, tempFixed = []) {
  const isFixed = (id) => tempFixed.includes(id) || scene.nodes.some((n) => n.id === id && n.fixed);
  if (item.kind === 'link') {
    const link = scene.links.find((l) => l.id === item.id);
    if (!link) return '링크가 없습니다';
    return isFixed(link.a) && isFixed(link.b) ? '양 끝이 고정된 링크는 끌 수 없습니다' : '';
  }
  if (item.kind === 'face' || item.kind === 'circle') {
    const nodes = itemNodes(scene, item);
    const name = item.kind === 'face' ? '면' : '원';
    if (!nodes.length) return `${name}이 없습니다`;
    return nodes.every(isFixed) ? `모든 노드가 고정된 ${name}은 끌 수 없습니다` : '';
  }
  const node = scene.nodes.find((n) => n.id === item.id);
  if (!node) return '노드가 없습니다';
  if (node.internal) return '내부 노드는 끌 수 없습니다';
  if (isFixed(item.id)) return '고정 노드는 끌 수 없습니다';
  if (scene.rules.some((r) => r.type === 'slider' && r.locked && r.nodes[0] === item.id)) {
    return '위치를 잠근 슬라이더는 끌 수 없습니다';
  }
  return '';
}

/**
 * 이번 드래그에서 길이가 변하는 것과 쉬는 규칙을 정한다.
 * @param {Scene} scene @param {Request} request
 * @returns {Plan}
 */
export function classify(scene, request) {
  const { item, lengthChange = false, editMode = false, tempFixed = [] } = request;
  const fixed = new Set(tempFixed);
  for (const n of scene.nodes) if (n.fixed) fixed.add(n.id);

  const ratios = scene.rules.filter((r) => r.type === 'ratio').map((rule) => {
    const [first, center, third] = rule.nodes;
    return { rule, first, center, third, linkA: findLink(scene, first, center), linkB: findLink(scene, center, third) };
  });

  // SOL-19, SOL-22: 비율 규칙의 끝을 직접 끌면 길이가 변하고, 따라오는 끝을 통해 다음 규칙으로 이어진다.
  const variableRatios = new Set();
  const driven = new Set();
  // 길이가 변하는 링크를 다른 비율 규칙이 함께 쓰면, 그 규칙도 비율을 지키도록 반대쪽 길이가 함께 변한다.
  const variableLinks = new Set();
  if (item.kind === 'node') {
    const queue = [item.id];
    const vary = (r, follower) => {
      variableRatios.add(r);
      for (const l of [r.linkA, r.linkB]) if (l) variableLinks.add(l.id);
      queue.push(follower);
    };
    while (queue.length) {
      const id = queue.pop();
      driven.add(id);
      for (const r of ratios) {
        if (!variableRatios.has(r) && (r.first === id || r.third === id)) vary(r, r.first === id ? r.third : r.first);
      }
      for (const r of ratios) {
        if (variableRatios.has(r)) continue;
        if (variableLinks.has(r.linkA?.id)) vary(r, r.third);
        else if (variableLinks.has(r.linkB?.id)) vary(r, r.first);
      }
    }
  }
  const ratioLinks = new Set(ratios.flatMap((r) => [r.linkA?.id, r.linkB?.id]));

  // SOL-20: 길이 변경 때는 끄는 노드의 링크만(원 노드는 그 원만) 변한다. 비율 중심의 두 링크는 유지한다(SOL-23).
  const freeLinks = new Set();
  /** @type {Map<number, 'vertical'|'horizontal'>} */
  const varyingCircles = new Map();
  if (lengthChange) {
    const ends = itemNodes(scene, item);
    if (item.kind === 'node') {
      for (const c of scene.circles) {
        if (c.top === item.id || c.bottom === item.id) varyingCircles.set(c.id, 'vertical');
        else if (c.left === item.id || c.right === item.id) varyingCircles.set(c.id, 'horizontal');
      }
    }
    if (varyingCircles.size === 0) {
      for (const l of scene.links) {
        // 링크, 면, 원을 끌 때 그 안의 링크는 함께 옮겨지므로 길이를 유지한다.
        if (!ratioLinks.has(l.id) && ends.includes(l.a) !== ends.includes(l.b)) freeLinks.add(l.id);
      }
    }
  }

  // SOL-28, SOL-29: 고정 노드가 있는 원의 길이 변경
  let axisOnly = null;
  const heldCenters = new Set();
  for (const [id, axis] of [...varyingCircles]) {
    const c = scene.circles.find((k) => k.id === id);
    const visible = c.kind === 'circle4' ? [c.top, c.bottom, c.left, c.right] : [c.top, c.bottom];
    for (const n of visible) {
      const hangs = scene.links.some((l) => (l.a === n && fixed.has(l.b)) || (l.b === n && fixed.has(l.a)));
      if (n !== item.id && hangs) fixed.add(n);
    }
    const pair = axis === 'vertical' ? [c.top, c.bottom] : [c.left, c.right];
    const opposite = pair[0] === item.id ? pair[1] : pair[0];
    const count = visible.filter((n) => n !== item.id && fixed.has(n)).length;
    if (count === 1 && !fixed.has(opposite)) varyingCircles.delete(id);
    else if (count >= 2) axisOnly = opposite;
    else if (count === 0) heldCenters.add(c.center);
  }

  // SOL-21: 첫 노드가 직접 또는 비율 규칙을 따라 움직이는 각도 규칙은 놓을 때까지 쉰다.
  // SOL-24: 첫 노드가 고정이면 비율 규칙이 정한 셋째 노드에 맞춰 돌 수 없다. 그대로 두면 중심이 밀리므로 함께 쉰다.
  const placed = ([first, vertex, third]) => fixed.has(first)
    && [...variableRatios].some((r) => r.center === vertex && (r.first === third || r.third === third));
  const restingAngles = new Set(scene.rules
    .filter((r) => r.type === 'angle' && (driven.has(r.nodes[0]) || placed(r.nodes))).map((r) => r.id));

  return {
    fixed, ratios, variableRatios, variableLinks, driven, freeLinks, varyingCircles, axisOnly, heldCenters, restingAngles,
    noUpper: editMode && lengthChange,
  };
}

/** 링크 길이(SOL-04, SOL-20) */
function linkConstraints(scene, plan, at, upper) {
  // 비율 규칙의 셋째 쪽 길이는 첫 쪽 길이와 비율로 정해지므로 따로 식을 두지 않는다(SOL-19).
  const implied = new Set();
  const kept = new Set();
  for (const r of plan.ratios) {
    if (!plan.variableRatios.has(r)) kept.add(r.linkA?.id);
    implied.add(r.linkB?.id);
  }
  const list = [];
  for (const l of scene.links) {
    if (plan.variableLinks.has(l.id)) continue;
    const [a, b] = [at(l.a), at(l.b)];
    if (plan.freeLinks.has(l.id)) list.push(distanceRange(a, b, MIN, upper(l.maxLength), COMP.length));
    else if (!implied.has(l.id) || kept.has(l.id)) list.push(distance(a, b, l.length, COMP.length));
  }
  return list;
}

/** 원의 모양: 중심 대칭, 두 축의 직각, 지름(SOL-07, SOL-27) */
function circleConstraints(scene, plan, at, upper) {
  const list = [];
  for (const c of scene.circles) {
    const [t, b, l, r, o] = [c.top, c.bottom, c.left, c.right, c.center].map(at);
    list.push(linearPoint([t, b, o], [0.5, 0.5, -1], COMP.length), linearPoint([l, r, o], [0.5, 0.5, -1], COMP.length));
    const axis = plan.varyingCircles.get(c.id);
    const k = c.width / c.height;
    if (c.kind === 'circle2') {
      list.push(perpendicularScaled(o, t, r, c.side * k, COMP.length));
      list.push(axis
        ? distanceRange(t, b, Math.max(MIN, MIN / k), upper(Math.min(c.maxHeight, c.maxWidth / k)), COMP.length)
        : distance(t, b, c.height, COMP.length));
    } else if (axis === 'horizontal') {
      list.push(perpendicularFixed(o, r, t, c.height / 2, -c.side, COMP.length));
      list.push(distanceRange(l, r, MIN, upper(c.maxWidth), COMP.length));
    } else {
      list.push(perpendicularFixed(o, t, r, c.width / 2, c.side, COMP.length));
      list.push(axis ? distanceRange(t, b, MIN, upper(c.maxHeight), COMP.length) : distance(t, b, c.height, COMP.length));
    }
  }
  return list;
}

/** 비율 규칙: 일직선과 길이 비율(SOL-22) */
function ratioConstraints(plan, at, upper) {
  const list = [];
  for (const r of plan.ratios) {
    const k = r.rule.value;
    const [p, m, q] = [r.first, r.center, r.third].map(at);
    list.push(linearPoint([p, m, q], [k, -1 - k, 1], COMP.ratio));
    if (plan.variableRatios.has(r)) {
      const longest = Math.min(r.linkA?.maxLength ?? Infinity, (r.linkB?.maxLength ?? Infinity) / k);
      list.push(distanceRange(p, m, Math.max(MIN, MIN / k), upper(longest), COMP.length));
    }
  }
  return list;
}

/** 각도 규칙: 지금 놓인 쪽을 유지한다(SOL-21) */
function angleConstraints(scene, plan, at, start) {
  const list = [];
  for (const rule of scene.rules) {
    if (rule.type !== 'angle' || plan.restingAngles.has(rule.id)) continue;
    const [a, v, c] = rule.nodes.map(at);
    const sign = signedAngle(start, a, v, c) < 0 ? -1 : 1;
    const arm = (e) => Math.hypot(start[2 * e] - start[2 * v], start[2 * e + 1] - start[2 * v + 1]);
    list.push(angle(a, v, c, sign * rule.value, Math.max(1, Math.min(arm(a), arm(c))), COMP.angle));
  }
  return list;
}

/**
 * 슬라이더 규칙(SOL-25): 잠그면 선분 안의 위치(0~1)를 지키고, 풀려 있으면 선분 위에서 미끄러진다.
 * 선분 쪽을 끌 때는 선분이 슬라이더를 받침점 삼아 돌지 않게, 슬라이더 쪽만 따라오는 식(follow)을 함께 만든다.
 * 그래서 선분의 옆 방향으로는 따라가고, 선분을 따라가는 방향으로는 제자리에 남는다.
 */
function sliderConstraints(scene, at, near) {
  return scene.rules.filter((rule) => rule.type === 'slider').map((rule) => {
    const [s, a, b] = rule.nodes.map(at);
    const make = (oneWay) => (rule.locked
      ? atRatio(s, a, b, rule.value, COMP.slider, oneWay)
      : onSegment(s, a, b, COMP.slider, oneWay));
    const led = !near.has(s);
    return { both: make(false), follow: led ? make(true) : null, resting: led && !rule.locked ? s : null };
  });
}

/**
 * 장면을 제약 목록과 푸는 방법으로 바꾼다.
 * @param {Scene} scene @param {Request} request
 * @returns {Problem}
 */
export function compile(scene, request) {
  const { item } = request;
  const plan = classify(scene, request);
  const index = new Map(scene.nodes.map((n, i) => [n.id, i]));
  const at = (id) => index.get(id);
  const isFixed = (i) => plan.fixed.has(scene.nodes[i].id);
  const upper = (value) => (plan.noUpper ? Infinity : value);
  const start = new Float64Array(2 * scene.nodes.length);
  scene.nodes.forEach((n, i) => { start[2 * i] = n.x; start[2 * i + 1] = n.y; });

  const ends = itemNodes(scene, item);
  const dragged = ends.filter((id) => !plan.fixed.has(id)).map(at);
  const grab = { nodes: ends.map(at), weights: item.weights ?? ends.map(() => 1 / ends.length) };

  const shape = [
    ...linkConstraints(scene, plan, at, upper),
    ...circleConstraints(scene, plan, at, upper),
    ...ratioConstraints(plan, at, upper),
    ...angleConstraints(scene, plan, at, start),
  ];
  const sliders = sliderConstraints(scene, at, reach(scene.nodes.length, shape, dragged, isFixed));
  const all = [...shape, ...sliders.map((s) => s.both)];

  // 연결된 부분만 풀고, 가까운 노드 순서로 정렬해 계산량을 줄인다.
  const order = [...reach(scene.nodes.length, all, dragged, isFixed)];
  const rank = new Map(order.map((i, r) => [i, r]));
  const arrange = (list) => list
    .map((c) => ({ c, first: Math.min(...c.nodes.map((i) => rank.get(i) ?? Infinity)) }))
    .filter((e) => e.first < Infinity)
    .sort((p, q) => p.first - q.first)
    .map((e) => e.c);

  // 비율 규칙의 중심과 크기가 변하는 원의 중심은 먼저 제자리에 묶고 푼다(SOL-07, SOL-22).
  // 다른 비율 규칙의 끝으로서 끌려가는 중심은 묶지 않는다.
  const pins = new Set([...plan.heldCenters].map(at));
  for (const r of plan.variableRatios) if (!plan.driven.has(r.center)) pins.add(at(r.center));

  /** @type {Variant[]} */
  const variants = [];
  const addVariants = (constraints) => {
    if (pins.size) variants.push({ constraints, pins });
    variants.push({ constraints, pins: new Set() });
  };
  if (sliders.some((s) => s.follow)) addVariants(arrange([...shape, ...sliders.map((s) => s.follow ?? s.both)]));
  addVariants(arrange(all));

  // 슬라이더 노드를 직접 끌면 선분은 움직이지 않는다.
  const own = item.kind === 'node' && scene.rules.find((r) => r.type === 'slider' && r.nodes[0] === item.id);
  const segment = own ? [at(own.nodes[1]), at(own.nodes[2])] : null;
  const resting = new Set(sliders.map((s) => s.resting));
  const baseMass = new Float64Array(scene.nodes.length);
  for (const i of order) {
    if (isFixed(i) || segment?.includes(i)) baseMass[i] = 0;
    else baseMass[i] = resting.has(i) ? SOLVER.restingSliderInverseMass : 1;
  }

  return {
    plan, index, start, dragged, grab, segment, variants, every: all, baseMass, order,
    pivot: findPivot(scene, plan, item, ends, at),
    axes: scene.circles.map((c) => [c.top, c.bottom, c.left, c.right].map(at)),
  };
}

/** 끄는 노드에서 제약을 타고 닿는 노드. 고정 노드는 넘어가지 않는다. */
function reach(n, constraints, seeds, isFixed) {
  const touching = Array.from({ length: n }, () => []);
  for (const c of constraints) for (const i of c.nodes) touching[i].push(c);
  const seen = new Set(seeds);
  for (const i of seen) {
    if (isFixed(i)) continue;
    for (const c of touching[i]) for (const j of c.nodes) seen.add(j);
  }
  return seen;
}

/** SOL-05, SOL-14, SOL-38, SOL-39: 고정점 하나에 직접 매달려 있으면 그 점을 축으로 돈다. */
function findPivot(scene, plan, item, ends, at) {
  if (item.kind !== 'node') {
    const fixedEnds = ends.filter((id) => plan.fixed.has(id));
    return fixedEnds.length === 1 ? at(fixedEnds[0]) : null;
  }
  const centers = new Set();
  for (const l of scene.links) {
    if (l.a !== item.id && l.b !== item.id) continue;
    if (plan.freeLinks.has(l.id) || plan.variableLinks.has(l.id)) continue;
    const other = l.a === item.id ? l.b : l.a;
    if (plan.fixed.has(other)) centers.add(other);
  }
  for (const c of scene.circles) {
    const nodes = [c.top, c.bottom, c.left, c.right];
    if (!nodes.includes(item.id) || plan.varyingCircles.has(c.id)) continue;
    for (const id of nodes) if (id !== item.id && plan.fixed.has(id)) centers.add(id);
  }
  return centers.size === 1 ? at([...centers][0]) : null;
}
