/**
 * 제약의 종류와 오차·기울기 계산.
 * 제약은 emit(x, out)으로 현재 좌표에서의 식을 out에 추가한다.
 * reset()은 한 번의 풀이를 시작할 때 한계에 닿은 상태를 지운다.
 *
 * @typedef {import('./linear.js').RowBuffer} RowBuffer
 * @typedef {{nodes:number[], emit:(x:Float64Array, out:RowBuffer)=>void, reset?:()=>void}} Constraint
 */

const length = (x, y) => Math.sqrt(x * x + y * y);

function add3(out, c, compliance, nodes, ax, bx, cx, ay, by, cy) {
  out.row(c, compliance);
  out.term(nodes[0], ax, ay);
  out.term(nodes[1], bx, by);
  out.term(nodes[2], cx, cy);
}

function distanceRow(out, x, a, b, target, compliance) {
  const dx = x[2 * b] - x[2 * a];
  const dy = x[2 * b + 1] - x[2 * a + 1];
  const d = length(dx, dy);
  const ux = d > 1e-9 ? dx / d : 1;
  const uy = d > 1e-9 ? dy / d : 0;
  out.row(d - target, compliance);
  out.term(a, -ux, -uy);
  out.term(b, ux, uy);
}

/** 두 노드의 거리를 유지한다. */
export function distance(a, b, target, compliance) {
  return { nodes: [a, b], emit: (x, out) => distanceRow(out, x, a, b, target, compliance) };
}

/** 두 노드의 거리를 lo~hi 안에 둔다. 한계에 닿은 동안만 식이 생긴다. */
export function distanceRange(a, b, lo, hi, compliance) {
  let bound = 0;
  return {
    nodes: [a, b],
    reset() { bound = 0; },
    emit(x, out) {
      const d = length(x[2 * b] - x[2 * a], x[2 * b + 1] - x[2 * a + 1]);
      if (d < lo - 1e-6) bound = -1;
      else if (d > hi + 1e-6) bound = 1;
      if (bound) distanceRow(out, x, a, b, bound < 0 ? lo : hi, compliance);
    },
  };
}

/**
 * Σ coef·p = 0 (x, y 두 식).
 * @param {number[]} nodes @param {number[]} coefs
 * @param {number[]} [push] 식을 맞추려고 움직일 노드의 계수. 0인 노드는 이 식 때문에 밀리지 않는다
 */
export function linearPoint(nodes, coefs, compliance, push = coefs) {
  return {
    nodes,
    emit(x, out) {
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < nodes.length; i++) {
        cx += coefs[i] * x[2 * nodes[i]];
        cy += coefs[i] * x[2 * nodes[i] + 1];
      }
      out.row(cx, compliance);
      for (let i = 0; i < nodes.length; i++) out.term(nodes[i], push[i], 0);
      out.row(cy, compliance);
      for (let i = 0; i < nodes.length; i++) out.term(nodes[i], 0, push[i]);
    },
  };
}

/** 원2: 가로축 = 세로축을 직각으로 돌려 k배 한 것. */
export function perpendicularScaled(center, top, right, k, compliance) {
  const nodes = [center, top, right];
  return {
    nodes,
    emit(x, out) {
      const ux = x[2 * top] - x[2 * center];
      const uy = x[2 * top + 1] - x[2 * center + 1];
      const vx = x[2 * right] - x[2 * center];
      const vy = x[2 * right + 1] - x[2 * center + 1];
      add3(out, vx + k * uy, compliance, nodes, -1, 0, 1, -k, k, 0);
      add3(out, vy - k * ux, compliance, nodes, k, -k, 0, -1, 0, 1);
    },
  };
}

/** 원4: other는 axis 방향의 직각이며 중심에서 radius만큼 떨어진다. sign은 도는 방향이다. */
export function perpendicularFixed(center, axis, other, radius, sign, compliance) {
  const nodes = [center, axis, other];
  return {
    nodes,
    emit(x, out) {
      const ux = x[2 * axis] - x[2 * center];
      const uy = x[2 * axis + 1] - x[2 * center + 1];
      const l = Math.max(length(ux, uy), 1e-6);
      const ex = ux / l;
      const ey = uy / l;
      const s = sign * radius;
      const vx = x[2 * other] - x[2 * center];
      const vy = x[2 * other + 1] - x[2 * center + 1];
      const xa = (-s * ex * ey) / l;
      const xb = (s * (1 - ey * ey)) / l;
      const ya = (-s * (1 - ex * ex)) / l;
      const yb = (s * ex * ey) / l;
      add3(out, vx + s * ey, compliance, nodes, -1 - xa, xa, 1, -xb, xb, 0);
      add3(out, vy - s * ex, compliance, nodes, -ya, ya, 0, -1 - yb, yb, 1);
    },
  };
}

/** 슬라이더 쪽만 식을 맞추고 선분은 밀리지 않게 하는 계수 */
const FOLLOW = [1, 0, 0];

/** 잠근 슬라이더: s는 선분 a-b의 t 위치에 있다. oneWay면 선분은 s에 밀리지 않는다. */
export const atRatio = (s, a, b, t, compliance, oneWay = false) =>
  linearPoint([s, a, b], [1, t - 1, -t], compliance, oneWay ? FOLLOW : undefined);

/**
 * 슬라이더: s는 선분 a-b 위에 있다. 끝에 닿으면 그 끝에 붙는다.
 * oneWay면 s만 선분을 따라가고 선분은 s에 밀리지 않는다.
 */
export function onSegment(s, a, b, compliance, oneWay = false) {
  const nodes = [s, a, b];
  const push = oneWay ? FOLLOW : undefined;
  const atStart = linearPoint(nodes, [1, -1, 0], compliance, push);
  const atEnd = linearPoint(nodes, [1, 0, -1], compliance, push);
  let bound = -1;
  return {
    nodes,
    reset() { bound = -1; },
    emit(x, out) {
      const dx = x[2 * b] - x[2 * a];
      const dy = x[2 * b + 1] - x[2 * a + 1];
      const l2 = Math.max(dx * dx + dy * dy, 1e-12);
      const px = x[2 * s] - x[2 * a];
      const py = x[2 * s + 1] - x[2 * a + 1];
      const t = (px * dx + py * dy) / l2;
      if (t < -1e-9) bound = 0;
      else if (t > 1 + 1e-9) bound = 1;
      if (bound >= 0) {
        (bound === 0 ? atStart : atEnd).emit(x, out);
        return;
      }
      const l = Math.sqrt(l2);
      const nx = -dy / l;
      const ny = dx / l;
      if (oneWay) {
        add3(out, nx * px + ny * py, compliance, nodes, nx, 0, 0, ny, 0, 0);
        return;
      }
      add3(out, nx * px + ny * py, compliance, nodes, nx, -nx * (1 - t), -nx * t, ny, -ny * (1 - t), -ny * t);
    },
  };
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** 꼭짓점 v에서 a→c로 잰 부호 있는 각도. */
export function signedAngle(x, a, v, c) {
  const ax = x[2 * a] - x[2 * v];
  const ay = x[2 * a + 1] - x[2 * v + 1];
  const cx = x[2 * c] - x[2 * v];
  const cy = x[2 * c + 1] - x[2 * v + 1];
  return Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy);
}

/** 각도: 부호 있는 각도를 target으로 유지한다. scale은 rad를 px로 바꾸는 길이다. */
export function angle(a, v, c, target, scale, compliance) {
  const nodes = [a, v, c];
  return {
    nodes,
    emit(x, out) {
      const ax = x[2 * a] - x[2 * v];
      const ay = x[2 * a + 1] - x[2 * v + 1];
      const cx = x[2 * c] - x[2 * v];
      const cy = x[2 * c + 1] - x[2 * v + 1];
      const a2 = Math.max(ax * ax + ay * ay, 1e-6);
      const c2 = Math.max(cx * cx + cy * cy, 1e-6);
      const gax = (scale * ay) / a2;
      const gay = (-scale * ax) / a2;
      const gcx = (-scale * cy) / c2;
      const gcy = (scale * cx) / c2;
      add3(out, scale * wrap(signedAngle(x, a, v, c) - target), compliance, nodes,
        gax, -gax - gcx, gcx, gay, -gay - gcy, gcy);
    },
  };
}
