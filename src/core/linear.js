/**
 * 제약식 묶음의 연립방정식 (J W Jᵀ + α) λ = -C 를 푼다.
 * 이웃한 제약끼리만 값이 있으므로 0이 아닌 첫 열부터만 계산한다(포락선 LDLᵀ 분해).
 *
 * 한 번 끄는 동안 수백 번 불리므로 식과 작업 공간은 미리 잡아 둔 배열을 다시 쓴다.
 */

const grow = (array, size) => {
  if (array.length >= size) return array;
  const next = new array.constructor(Math.max(size, array.length * 2));
  next.set(array);
  return next;
};

/** 제약식을 모으는 버퍼. 식마다 오차 c, 완화값, 그리고 (노드, 기울기) 항들을 가진다. */
export class RowBuffer {
  constructor() {
    this.count = 0;
    this.terms = 0;
    this.c = new Float64Array(64);
    this.compliance = new Float64Array(64);
    /** 식 i의 항은 start[i]부터 start[i + 1] 앞까지다 */
    this.start = new Int32Array(65);
    this.node = new Int32Array(192);
    this.gx = new Float64Array(192);
    this.gy = new Float64Array(192);
  }

  clear() {
    this.count = 0;
    this.terms = 0;
  }

  /** 새 식을 시작한다. 항은 이어서 term()으로 넣는다. */
  row(c, compliance) {
    const i = this.count++;
    if (i >= this.c.length) {
      this.c = grow(this.c, i + 1);
      this.compliance = grow(this.compliance, i + 1);
      this.start = grow(this.start, this.c.length + 1);
    }
    this.c[i] = c;
    this.compliance[i] = compliance;
    this.start[i] = this.terms;
    this.start[i + 1] = this.terms;
  }

  term(node, gx, gy) {
    if (gx === 0 && gy === 0) return;
    const e = this.terms++;
    if (e >= this.node.length) {
      this.node = grow(this.node, e + 1);
      this.gx = grow(this.gx, e + 1);
      this.gy = grow(this.gy, e + 1);
    }
    this.node[e] = node;
    this.gx[e] = gx;
    this.gy[e] = gy;
    this.start[this.count] = this.terms;
  }
}

let matrix = new Float64Array(1024);
let head = new Int32Array(64);
let next = new Int32Array(192);
let owner = new Int32Array(192);
let first = new Int32Array(64);
let solution = new Float64Array(64);
let pivots = new Float64Array(64);

/**
 * 오차를 없애는 이동량을 dx에 쓴다.
 * @param {RowBuffer} rows
 * @param {Float64Array} invMass 노드별 역질량. 0이면 움직이지 않는다
 * @param {Float64Array} dx 길이 2n. 결과로 덮어쓴다
 */
export function solveRows(rows, invMass, dx) {
  dx.fill(0);
  const m = rows.count;
  if (m === 0) return;
  const n = invMass.length;
  matrix = grow(matrix, m * m);
  head = grow(head, n);
  next = grow(next, rows.terms);
  owner = grow(owner, rows.terms);
  first = grow(first, m);
  solution = grow(solution, m);
  pivots = grow(pivots, m);
  const A = matrix;
  const x = solution;
  const d = pivots;
  const { start, node, gx, gy, c, compliance } = rows;

  // 노드마다 그 노드를 쓰는 항을 이어 붙인다. 목록은 식 번호가 큰 것부터다.
  head.fill(-1, 0, n);
  for (let i = 0; i < m; i++) {
    let low = i;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const k = node[e];
      next[e] = -1;
      if (invMass[k] === 0) continue;
      owner[e] = i;
      next[e] = head[k];
      head[k] = e;
      for (let p = next[e]; p >= 0; p = next[p]) if (owner[p] < low) low = owner[p];
    }
    first[i] = low;
    A.fill(0, i * m + low, i * m + i + 1);
  }
  for (let k = 0; k < n; k++) {
    const w = invMass[k];
    for (let p = head[k]; p >= 0; p = next[p]) {
      const ri = owner[p] * m;
      const wx = w * gx[p];
      const wy = w * gy[p];
      for (let q = p; q >= 0; q = next[q]) A[ri + owner[q]] += wx * gx[q] + wy * gy[q];
    }
  }

  for (let i = 0; i < m; i++) {
    const ri = i * m;
    const fi = first[i];
    const original = A[ri + i];
    let diag = original * (1 + compliance[i]);
    let rhs = -c[i];
    for (let j = fi; j < i; j++) {
      const rj = j * m;
      let sum = A[ri + j];
      for (let k = fi > first[j] ? fi : first[j]; k < j; k++) sum -= A[ri + k] * A[rj + k];
      A[ri + j] = sum;
    }
    for (let j = fi; j < i; j++) {
      const u = A[ri + j];
      const l = u * d[j];
      diag -= u * l;
      A[ri + j] = l;
      rhs -= l * x[j];
    }
    // 다른 제약과 겹쳐 새 정보를 주지 않는 식은 건너뛴다. d에는 역수를 둔다.
    const keep = original > 1e-14 && diag > original * 1e-11;
    d[i] = keep ? 1 / diag : 0;
    x[i] = keep ? rhs : 0;
  }
  for (let i = 0; i < m; i++) x[i] *= d[i];
  for (let i = m - 1; i >= 0; i--) {
    const xi = x[i];
    if (xi === 0) continue;
    for (let j = first[i]; j < i; j++) x[j] -= A[i * m + j] * xi;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const k = node[e];
      const w = invMass[k] * xi;
      dx[2 * k] += w * gx[e];
      dx[2 * k + 1] += w * gy[e];
    }
  }
}
