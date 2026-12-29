/**
 * 드래그의 시작·이동·종료(API-02)와 결과 반영.
 * 솔버는 결과만 돌려주고, 장면은 여기서 고친다(ARC-03, ARC-04).
 */
import { nearestOnSegment } from './geometry.js';
import { itemNodes, whyNotDraggable } from './problem.js';
import { finalize, solve } from './solver.js';

const assignById = (list, patches) => {
  for (const patch of patches) Object.assign(list.find((e) => e.id === patch.id), patch);
};

/** 놓을 때의 길이, 원 크기, 규칙 값을 저장한다(SOL-35). */
function commit(scene, request) {
  const patch = finalize(scene, request);
  assignById(scene.links, patch.links);
  assignById(scene.circles, patch.circles);
  assignById(scene.rules, patch.rules);
}

const points = (scene, item) => itemNodes(scene, item).map((id) => scene.nodes.find((n) => n.id === id));

/** 가중 평균으로 나타낸 점의 좌표 */
function weighted(scene, item, weights) {
  const p = { x: 0, y: 0 };
  points(scene, item).forEach((n, i) => { p.x += weights[i] * n.x; p.y += weights[i] * n.y; });
  return p;
}

/** 잡은 점을 대상 노드들의 가중 평균으로 나타낸다. 링크는 선 위의 가장 가까운 점, 면과 원은 잡은 점 그대로다. */
function grabWeights(scene, item, point) {
  const nodes = points(scene, item);
  if (item.kind === 'link') {
    const t = nearestOnSegment(point, nodes[0], nodes[1]);
    return [1 - t, t];
  }
  const even = nodes.map(() => 1 / nodes.length);
  if (nodes.length < 3) return even;
  const c = weighted(scene, item, even);
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const n of nodes) {
    xx += (n.x - c.x) ** 2;
    xy += (n.x - c.x) * (n.y - c.y);
    yy += (n.y - c.y) ** 2;
  }
  const det = xx * yy - xy * xy;
  if (det < 1e-6 * (xx + yy) ** 2) return even;
  const gx = (yy * (point.x - c.x) - xy * (point.y - c.y)) / det;
  const gy = (xx * (point.y - c.y) - xy * (point.x - c.x)) / det;
  return nodes.map((n, i) => even[i] + gx * (n.x - c.x) + gy * (n.y - c.y));
}

export class DragSession {
  /**
   * @param {import('./model.js').Scene} scene
   * @param {import('./solver.js').DragItem} item
   * @param {{x:number,y:number}} point 처음 잡은 좌표
   * @param {{lengthChange?:boolean, editMode?:boolean, tempFixed?:number[]}} options
   */
  constructor(scene, item, point, options = {}) {
    this.scene = scene;
    this.blocked = whyNotDraggable(scene, item, options.tempFixed);
    this.item = this.blocked ? item : { ...item, weights: item.weights ?? grabWeights(scene, item, point) };
    this.options = { lengthChange: false, editMode: false, tempFixed: [], ...options };
    // 잡은 점이 손가락에서 조금 떨어져 있어도 튀지 않게 그 차이를 유지한다.
    const held = this.blocked ? point : weighted(scene, item, this.item.weights);
    this.offset = { x: held.x - point.x, y: held.y - point.y };
  }

  request(point) {
    return { item: this.item, target: { x: point.x + this.offset.x, y: point.y + this.offset.y }, ...this.options };
  }

  /** 드래그 중에 길이 변경이나 임시 고정을 바꾼다. 그때까지의 길이는 먼저 저장한다. */
  setOptions(options) {
    if (!this.blocked) commit(this.scene, this.request({ x: 0, y: 0 }));
    Object.assign(this.options, options);
    this.blocked = whyNotDraggable(this.scene, this.item, this.options.tempFixed);
  }

  /** @returns {import('./solver.js').Result} */
  move(point) {
    const result = solve(this.scene, this.request(point));
    if (result.ok) {
      for (const n of this.scene.nodes) {
        const p = result.positions.get(n.id);
        n.x = p.x;
        n.y = p.y;
      }
    }
    return result;
  }

  end() {
    if (!this.blocked) commit(this.scene, this.request({ x: 0, y: 0 }));
  }
}

/** 시작·이동·종료를 한 번에 한다. 테스트와 규칙 추가에 쓴다. */
export function dragTo(scene, item, target, options = {}) {
  const count = itemNodes(scene, item).length;
  const weights = item.weights ?? Array(count).fill(1 / count);
  const from = weighted(scene, item, weights);
  const session = new DragSession(scene, { ...item, weights }, from, options);
  const result = session.move(target);
  session.end();
  return result;
}
