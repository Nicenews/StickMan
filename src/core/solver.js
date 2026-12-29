/**
 * 솔버. 장면을 고치지 않고 새 좌표와 규칙 값을 돌려준다(ARC-03).
 *
 * 푸는 방법
 *  1. 목표까지의 길을 짧은 단계로 나눈다.
 *  2. 단계마다 끄는 노드를 조금 옮기고, 길이·원·규칙의 오차를 뉴턴 방식으로 0에 맞춘다.
 *  3. 맞출 수 없으면 목표에 가장 가까운 곳까지만 간다. 그것도 안 되면 마지막 정상 위치에서 멈춘다.
 *
 * @typedef {import('./model.js').Scene} Scene
 * @typedef {{kind:'node'|'link'|'face'|'circle', id:number, weights?:number[]}} DragItem
 *   weights는 잡은 점을 끄는 노드들의 가중 평균으로 나타낸 값이다. 합은 1이고, 없으면 한가운데다
 * @typedef {{item:DragItem, target:{x:number,y:number}, lengthChange?:boolean, editMode?:boolean,
 *   tempFixed?:number[], maxSteps?:number, maxMs?:number}} Request
 *   maxSteps(단계 수)나 maxMs(시간)로 한 번의 계산을 제한하면 남은 거리는 다음 호출에서 간다
 * @typedef {{ok:boolean, reason:string, positions:Map<number,{x:number,y:number}>,
 *   ruleValues:Map<number,number>, violations:number[], severe:boolean, reached:boolean, pending:boolean, error:number}} Result
 *   pending은 단계 수 제한으로 아직 덜 간 상태, error는 가장 큰 링크 길이 오차(px)다
 */
import { SOLVER } from '../config.js';
import { gap, nearestOnSegment, turnAt } from './geometry.js';
import { largestError, relax, Walker } from './motion.js';
import { classify, compile, neighbors, whyNotDraggable } from './problem.js';

/**
 * 이동 요청을 푼다(SOL-11, SOL-12).
 * @param {Scene} scene 끌기 시작할 때의 길이와 규칙 값, 그리고 현재 좌표
 * @param {Request} request
 * @returns {Result}
 */
export function solve(scene, request) {
  const { target, maxMs } = request;
  const blocked = whyNotDraggable(scene, request.item, request.tempFixed);
  if (blocked) return stay(scene, blocked, false);
  if (!Number.isFinite(target.x) || !Number.isFinite(target.y)) return stay(scene, '목표 좌표가 숫자가 아닙니다', true);

  const problem = compile(scene, request);
  const walker = new Walker(problem, target);
  const began = maxMs === undefined ? 0 : performance.now();
  let x = problem.start;
  let reached = false;
  let pending = true;
  for (let i = 0; i < (request.maxSteps ?? SOLVER.maxSteps); i++) {
    if (walker.left(x) < SOLVER.reachTolerance) {
      reached = true;
      pending = false;
      break;
    }
    // 시간이 다 되면 지금까지의 정상 위치를 돌려준다. 한 단계는 항상 나아간다.
    if (i > 0 && maxMs !== undefined && performance.now() - began >= maxMs) break;
    const next = walker.next(x);
    if (!next) {
      pending = false;
      break;
    }
    x = next;
  }

  // 움직였다면 원과 규칙까지, 링크 길이는 언제나 마지막으로 한 번 더 확인한다(SOL-08).
  const positions = new Map(scene.nodes.map((n, i) => [n.id, { x: x[2 * i], y: x[2 * i + 1] }]));
  const { violations, worst } = checkLengths(scene, problem.plan, positions);
  const broken = x !== problem.start && !(largestError(x, problem.variants.at(-1).constraints) <= SOLVER.severe);
  if (!(worst <= SOLVER.severe) || broken) return stay(scene, '계산 오차가 커서 결과를 버렸습니다', true);
  return {
    ok: true, reason: reached || pending ? '' : '더 움직일 수 없는 위치입니다', positions,
    ruleValues: ruleValues(scene, positions), violations, severe: false, reached, pending, error: worst,
  };
}

/**
 * 끌지 않고 길이와 규칙에 맞게 자리를 잡는다. 길이를 숫자로 바꾸거나 노드를 연결한 뒤에 쓴다.
 * @param {Scene} scene 새 길이가 들어 있고 좌표는 아직 맞지 않은 장면
 * @param {number[]} nodes 바뀐 곳의 노드. 여기에 이어진 부분만 움직인다
 * @param {number[]} [hold] 이번에만 고정할 노드
 * @returns {Map<number,{x:number,y:number}>|null} 새 좌표. 맞출 수 없으면 null
 */
export function settle(scene, nodes, hold = []) {
  const x = relax(compile(scene, { item: { kind: 'nodes', nodes: neighbors(scene, nodes) }, tempFixed: hold }));
  return x && new Map(scene.nodes.map((n, i) => [n.id, { x: x[2 * i], y: x[2 * i + 1] }]));
}

/** 움직이지 않은 결과. @returns {Result} */
function stay(scene, reason, severe) {
  const positions = new Map(scene.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
  return {
    ok: false, reason, positions, ruleValues: ruleValues(scene, positions), violations: [], severe,
    reached: false, pending: false, error: 0,
  };
}

/** 길이를 유지해야 하는 링크의 오차를 잰다. */
function checkLengths(scene, plan, positions) {
  const violations = [];
  let worst = 0;
  for (const l of scene.links) {
    const d = gap(positions.get(l.a), positions.get(l.b));
    const changes = plan.variableLinks.has(l.id) || plan.freeLinks.has(l.id);
    const error = changes
      ? Math.max(0, SOLVER.minLength - d, plan.noUpper ? 0 : d - l.maxLength)
      : Math.abs(d - l.length);
    if (!(error <= worst)) worst = error;
    if (error > SOLVER.violation) violations.push(l.id);
  }
  return { violations, worst };
}

/** 현재 좌표에서 규칙 값을 잰다(MOD-08). @returns {Map<number, number>} */
export function ruleValues(scene, positions) {
  return new Map(scene.rules.map((rule) => {
    const [a, b, c] = rule.nodes.map((id) => positions.get(id));
    let value = rule.value;
    if (rule.type === 'angle') value = Math.abs(turnAt(a, b, c));
    else if (rule.type === 'ratio') value = gap(c, b) / Math.max(gap(a, b), 1e-9);
    else if (!rule.locked) value = nearestOnSegment(a, b, c);
    return [rule.id, value];
  }));
}

/**
 * 놓을 때 저장할 값을 계산한다(SOL-35). 장면은 고치지 않는다.
 * @param {Scene} scene 드래그가 끝난 좌표가 들어 있는 장면
 * @param {Request} request
 */
export function finalize(scene, request) {
  const plan = classify(scene, request);
  const positions = new Map(scene.nodes.map((n) => [n.id, n]));
  const between = (a, b) => gap(positions.get(a), positions.get(b));
  const measured = ruleValues(scene, positions);

  // 계산의 허용 오차만큼 한계를 넘은 값은 한계로 맞춘다.
  const limit = (value, max) => Math.max(SOLVER.minLength, plan.noUpper ? value : Math.min(value, max));
  const links = [];
  for (const l of scene.links) {
    if (!plan.variableLinks.has(l.id) && !plan.freeLinks.has(l.id)) continue;
    const length = limit(between(l.a, l.b), l.maxLength);
    links.push({ id: l.id, length, maxLength: plan.noUpper ? length : l.maxLength });
  }
  const circles = [];
  for (const [id, axis] of plan.varyingCircles) {
    // 끌어서 변한 축만 새로 재고, 원2의 다른 축은 비율로 정한다.
    const c = scene.circles.find((k) => k.id === id);
    let { width, height } = c;
    if (axis === 'horizontal') width = limit(between(c.left, c.right), c.maxWidth);
    else height = limit(between(c.top, c.bottom), c.maxHeight);
    if (c.kind === 'circle2') width = limit((height * c.width) / c.height, c.maxWidth);
    circles.push({
      id, width, height,
      maxWidth: plan.noUpper ? width : c.maxWidth, maxHeight: plan.noUpper ? height : c.maxHeight,
    });
  }
  const rules = [];
  for (const r of scene.rules) {
    if (r.type === 'slider' || plan.restingAngles.has(r.id)) rules.push({ id: r.id, value: measured.get(r.id) });
  }
  return { links, circles, rules };
}
