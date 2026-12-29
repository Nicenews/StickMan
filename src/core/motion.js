/**
 * 한 단계씩 목표로 나아간다. 단계마다 여러 방법을 차례로 시도하고, 제약을 모두 만족한 결과만 받아들인다.
 *
 * @typedef {import('./problem.js').Problem} Problem
 * @typedef {import('./problem.js').Variant} Variant
 * @typedef {{node:number, x:number, y:number}} Goal 끄는 노드를 옮길 위치
 * @typedef {{left:number, goals:(size:number)=>Goal[]}} Aim  left는 목표까지 남은 거리다
 */
import { SOLVER } from '../config.js';
import { alongLine, clamp01 } from './geometry.js';
import { RowBuffer, solveRows } from './linear.js';

// 계산할 때마다 새로 만들지 않고 다시 쓰는 작업 공간. 호출 사이에 값을 넘기지 않는다.
const rows = new RowBuffer();
let correction = new Float64Array(0);

/** 현재 좌표에서 가장 큰 오차. 식은 rows에 남는다. */
function measure(x, constraints) {
  rows.clear();
  for (let i = 0; i < constraints.length; i++) constraints[i].emit(x, rows);
  let error = 0;
  for (let i = 0; i < rows.count; i++) {
    const e = Math.abs(rows.c[i]);
    if (!(e < SOLVER.diverged)) return Infinity;
    if (e > error) error = e;
  }
  return error;
}

const reset = (constraints) => { for (const c of constraints) c.reset?.(); };

/** 링크, 원, 규칙을 모두 포함한 가장 큰 오차(px) */
export function largestError(x, constraints) {
  reset(constraints);
  return measure(x, constraints);
}

/**
 * 제약의 오차를 없앤다. x를 고친다.
 * @returns {boolean} 모든 제약을 만족했으면 true
 */
function project(x, constraints, invMass, iterations) {
  const size = x.length;
  if (correction.length !== size) correction = new Float64Array(size);
  reset(constraints);
  let best = Infinity;
  let stalled = 0;
  for (let it = 0; ; it++) {
    const error = measure(x, constraints);
    if (error < SOLVER.tolerance) return true;
    if (it >= iterations || error === Infinity) return false;
    if (error < best * SOLVER.stallRatio) {
      best = error;
      stalled = 0;
    } else if (++stalled > SOLVER.stallIterations) {
      return false;
    }
    solveRows(rows, invMass, correction);
    let move = 0;
    for (let i = 0; i < size; i += 2) {
      move = Math.max(move, correction[i] * correction[i] + correction[i + 1] * correction[i + 1]);
    }
    if (!Number.isFinite(move)) return false;
    // 거의 일직선인 구조에서 한 번에 너무 멀리 뛰지 않게 한다.
    const scale = Math.min(1, SOLVER.maxCorrection / Math.max(Math.sqrt(move), 1e-12));
    for (let i = 0; i < size; i++) x[i] += correction[i] * scale;
  }
}

/** 잡은 점의 현재 위치 */
function grabPoint({ grab }, x) {
  const p = { x: 0, y: 0 };
  grab.nodes.forEach((i, k) => { p.x += grab.weights[k] * x[2 * i]; p.y += grab.weights[k] * x[2 * i + 1]; });
  return p;
}

/** 고정점을 축으로 돈다(SOL-05, SOL-14). @returns {Aim} */
function aimAround(problem, target, x) {
  const { dragged, pivot } = problem;
  const cx = x[2 * pivot];
  const cy = x[2 * pivot + 1];
  // 축에 너무 가까운 곳을 잡으면 방향이 불안정하므로 끄는 노드를 기준으로 돈다.
  const held = grabPoint(problem, x);
  const close = Math.hypot(held.x - cx, held.y - cy) < SOLVER.pivotDeadZone;
  const rx = (close ? x[2 * dragged[0]] : held.x) - cx;
  const ry = (close ? x[2 * dragged[0] + 1] : held.y) - cy;
  const radius = Math.max(...dragged.map((i) => Math.hypot(x[2 * i] - cx, x[2 * i + 1] - cy)));
  const turn = Math.atan2(rx * (target.y - cy) - ry * (target.x - cx), rx * (target.x - cx) + ry * (target.y - cy));
  return {
    left: Math.abs(turn) * radius,
    goals(size) {
      const a = Math.sign(turn) * Math.min(Math.abs(turn), size / Math.max(radius, 1));
      return dragged.map((node) => {
        const dx = x[2 * node] - cx;
        const dy = x[2 * node + 1] - cy;
        return { node, x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
      });
    },
  };
}

/** 갈 수 있는 선이 정해져 있으면 목표를 그 선 위로 옮긴다. */
function limitTarget({ segment, plan, index }, target, from, x) {
  if (segment) {
    // 슬라이더 노드를 직접 끌면 선분 위에서만 움직인다.
    const [ax, ay, bx, by] = segment.flatMap((i) => [x[2 * i], x[2 * i + 1]]);
    const t = clamp01(alongLine(target.x, target.y, ax, ay, bx, by));
    return { x: ax + t * (bx - ax), y: ay + t * (by - ay) };
  }
  if (plan.axisOnly !== null) {
    // SOL-28: 고정점이 둘 이상인 원은 현재 축 방향으로만 늘고 준다.
    const o = index.get(plan.axisOnly);
    const ox = x[2 * o];
    const oy = x[2 * o + 1];
    const t = alongLine(target.x, target.y, ox, oy, from.x, from.y);
    return { x: ox + t * (from.x - ox), y: oy + t * (from.y - oy) };
  }
  return target;
}

/**
 * 현재 위치에서 남은 거리와 다음 단계의 목표
 * @param {Problem} problem @param {{x:number,y:number}} target @param {Float64Array} x
 * @returns {Aim}
 */
export function aim(problem, target, x) {
  if (problem.pivot !== null) return aimAround(problem, target, x);
  const from = grabPoint(problem, x);
  const to = limitTarget(problem, target, from, x);
  const mx = to.x - from.x;
  const my = to.y - from.y;
  const left = Math.hypot(mx, my);
  return {
    left,
    goals(size) {
      const f = left > size ? size / left : 1;
      return problem.dragged.map((node) => ({ node, x: x[2 * node] + mx * f, y: x[2 * node + 1] + my * f }));
    },
  };
}

/** 원이 한 단계에 반대로 뒤집히지 않았는지 확인한다(SOL-07). */
function circlesKeepSide(axes, before, after) {
  const same = (p, q) => (before[2 * p] - before[2 * q]) * (after[2 * p] - after[2 * q])
    + (before[2 * p + 1] - before[2 * q + 1]) * (after[2 * p + 1] - after[2 * q + 1]) >= 0;
  return axes.every(([top, bottom, left, right]) => same(top, bottom) && same(left, right));
}

/** 한 단계에 지나치게 멀리 뛴 노드가 없는지 확인한다(SOL-08). */
function staysNear(order, before, after, limit) {
  return order.every((i) => Math.hypot(after[2 * i] - before[2 * i], after[2 * i + 1] - before[2 * i + 1]) <= limit);
}

/** 일직선으로 펴진 구조는 접힐 방향이 없어 멈춘다. 옆으로 조금 밀어 접히게 한다. */
function buckle(y, x, goal, order, mass) {
  const mx = goal.x - x[2 * goal.node];
  const my = goal.y - x[2 * goal.node + 1];
  const l = Math.max(Math.hypot(mx, my), 1e-9);
  let side = 1;
  for (const i of order) {
    if (mass[i] === 0) continue;
    y[2 * i] += (side * -my) / l;
    y[2 * i + 1] += (side * mx) / l;
    side = -side;
  }
}

/**
 * 끌지 않고, 바뀐 길이나 이어진 노드에 맞게 자리를 잡는다.
 * @param {Problem} problem
 * @returns {Float64Array|null} 제약을 만족한 좌표
 */
export function relax({ start, variants, every, baseMass, order, axes }) {
  for (const v of variants) {
    const y = Float64Array.from(start);
    const near = SOLVER.stepSize * SOLVER.jumpRatio;
    if (project(y, v.constraints, baseMass, SOLVER.maxIterations)
      && staysNear(order, start, y, near) && circlesKeepSide(axes, start, y)
      // 양 끝이 모두 고정이라 풀지 않은 제약도 맞는지 확인한다.
      && largestError(y, every) < SOLVER.tolerance * 4) return y;
  }
  return null;
}

/** 목표를 향해 한 단계씩 나아간다. 막혔을 때 통한 방향을 다음 단계에 이어 쓴다. */
export class Walker {
  /** @param {Problem} problem @param {{x:number,y:number}} target */
  constructor(problem, target) {
    this.problem = problem;
    this.target = target;
    /** 못 박는 시도를 건너뛸 남은 단계 수 */
    this.pinnedRest = 0;
    /** @type {{x:number, y:number, variant:Variant}|null} 한계를 따라 미끄러지던 방향 */
    this.slide = null;
  }

  left(x) { return aim(this.problem, this.target, x).left; }

  /**
   * 한 가지 방법으로 풀어 본다.
   * @param {{mass:number, iterations:number, bend?:boolean}} how mass는 끄는 노드의 역질량. 0이면 못 박는다
   * @returns {Float64Array|null} 제약을 만족한 새 좌표
   */
  attempt(x, variant, goals, size, { mass: dragMass, iterations, bend = false }) {
    const { baseMass, order, axes } = this.problem;
    const y = Float64Array.from(x);
    const mass = Float64Array.from(baseMass);
    for (const i of variant.pins) mass[i] = 0;
    if (bend) buckle(y, x, goals[0], order, mass);
    for (const g of goals) {
      mass[g.node] = dragMass;
      y[2 * g.node] = g.x;
      y[2 * g.node + 1] = g.y;
    }
    const good = project(y, variant.constraints, mass, iterations)
      && staysNear(order, x, y, size * SOLVER.jumpRatio) && circlesKeepSide(axes, x, y);
    return good ? y : null;
  }

  /** 끄는 노드가 방금 움직인 방향을 기억한다. */
  rememberSlide(variant, x, y) {
    const p = grabPoint(this.problem, x);
    const q = grabPoint(this.problem, y);
    const mx = q.x - p.x;
    const my = q.y - p.y;
    const l = Math.hypot(mx, my);
    this.slide = l > 1e-6 ? { x: mx / l, y: my / l, variant } : null;
  }

  /** 방법 1: 한계에 막혀 옆으로만 움직이는 중이면, 남은 거리 중 그 방향의 몫만큼 바로 미끄러뜨린다. */
  trySlide(x, size, left) {
    if (!this.slide) return null;
    const { x: sx, y: sy, variant } = this.slide;
    this.slide = null;
    const p = grabPoint(this.problem, x);
    const amount = (this.target.x - p.x) * sx + (this.target.y - p.y) * sy;
    const f = Math.max(-size, Math.min(size, amount));
    const goals = this.problem.dragged.map((node) => ({ node, x: x[2 * node] + sx * f, y: x[2 * node + 1] + sy * f }));
    const y = this.attempt(x, variant, goals, size, { mass: SOLVER.dragInverseMass, iterations: SOLVER.maxPinnedIterations });
    if (!y || !(this.left(y) < left - SOLVER.minProgress)) return null;
    this.rememberSlide(variant, x, y);
    return y;
  }

  /** 방법 2, 4: 끄는 노드를 목표에 못 박고 나머지를 맞춘다. bend면 펴진 구조를 살짝 접고 시작한다. */
  tryPinned(x, goals, size, bend) {
    for (const v of this.problem.variants) {
      const y = this.attempt(x, v, goals, size, { mass: 0, iterations: SOLVER.maxPinnedIterations, bend });
      if (y) return y;
    }
    return null;
  }

  /** 방법 3: 끄는 노드도 밀릴 수 있게 풀어 목표에 가장 가까운 곳을 찾는다. */
  tryNearest(x, goals, size, left) {
    let best = null;
    let bestVariant = null;
    let bestLeft = left - SOLVER.minProgress;
    for (const v of this.problem.variants) {
      const y = this.attempt(x, v, goals, size, { mass: SOLVER.dragInverseMass, iterations: SOLVER.maxIterations });
      if (!y) continue;
      const now = this.left(y);
      if (now < bestLeft - (best ? SOLVER.betterBy : 0)) {
        best = y;
        bestVariant = v;
        bestLeft = now;
      }
    }
    const { pivot, segment, plan } = this.problem;
    if (best && pivot === null && !segment && plan.axisOnly === null) this.rememberSlide(bestVariant, x, best);
    return best;
  }

  /** size만큼 전진한 좌표를 찾는다. 못 찾으면 null */
  advance(x, size) {
    const now = aim(this.problem, this.target, x);
    const slid = this.trySlide(x, size, now.left);
    if (slid) return slid;
    const goals = now.goals(size);
    if (this.pinnedRest > 0) {
      this.pinnedRest--;
    } else {
      const y = this.tryPinned(x, goals, size, false);
      if (y) return y;
      this.pinnedRest = SOLVER.pinnedRest;
    }
    const near = this.tryNearest(x, goals, size, now.left);
    if (near) return near;
    this.pinnedRest = 0;
    return this.tryPinned(x, goals, size, true);
  }

  /** 다음 단계의 좌표. 더 가까워질 수 없으면 null */
  next(x) {
    const left = this.left(x);
    for (const size of [SOLVER.stepSize, SOLVER.fineStepSize]) {
      const y = this.advance(x, size);
      if (y && this.left(y) < left - SOLVER.minStepGain) return y;
    }
    return null;
  }
}
