/** 여러 모듈이 함께 쓰는 계산. 다른 모듈에 의존하지 않는다. */

/** 0으로 나누지 않게 하는 길이 제곱의 하한 */
const TINY = 1e-12;

export const clamp01 = (t) => Math.min(1, Math.max(0, t));

/** 점 p를 직선 a-b에 내린 위치. a가 0, b가 1이며 선분 밖이면 그 범위를 벗어난다. */
export function alongLine(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return ((px - ax) * dx + (py - ay) * dy) / Math.max(dx * dx + dy * dy, TINY);
}

/** 선분 a-b에서 점 p에 가장 가까운 위치(0~1) */
export const nearestOnSegment = (p, a, b) => clamp01(alongLine(p.x, p.y, a.x, a.y, b.x, b.y));

/** 선분 a-b의 t 위치에 있는 점 */
export const pointAt = (a, b, t) => ({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });

export const gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

/** 꼭짓점 v에서 a→c로 잰 부호 있는 각도(rad) */
export const turnAt = (a, v, c) => {
  const ax = a.x - v.x;
  const ay = a.y - v.y;
  const cx = c.x - v.x;
  const cy = c.y - v.y;
  return Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy);
};
