/** 캔버스 그리기, 좌표 변환, 확대·이동, 집기 판정. UI에 의존하지 않는다(ARC-05). */

import { PICK, ZOOM } from '../config.js';
import { stackOf } from '../core/elements.js';
import { gap, nearestOnSegment, pointAt } from '../core/geometry.js';

const clampZoom = (scale) => Math.min(ZOOM.max, Math.max(ZOOM.min, scale));

/** 원(기울어진 타원 포함)의 안쪽인지 확인한다. */
function insideCircle(p, circle, at) {
  const [c, r, t] = [circle.center, circle.right, circle.top].map((id) => at.get(id));
  const [ax, ay, bx, by] = [r.x - c.x, r.y - c.y, t.x - c.x, t.y - c.y];
  const det = ax * by - ay * bx;
  if (Math.abs(det) < 1e-9) return false;
  const [x, y] = [p.x - c.x, p.y - c.y];
  return ((x * by - y * bx) / det) ** 2 + ((ax * y - ay * x) / det) ** 2 <= 1;
}

function inside(p, polygon) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) result = !result;
  }
  return result;
}

export class View {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.x = 0;
    this.y = 0;
    this.width = 0;
    this.height = 0;
    /** halo는 어두운 배경에서 어두운 요소가 묻히지 않게 두르는 빛이다. 필요 없으면 빈 문자열 */
    this.colors = { ground: '#fff', grid: '#ccc', accent: '#00f', fixed: '#f00', rule: '#888', label: '#000', halo: '' };
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const dx = (box.width - this.width) / 2;
    const dy = (box.height - this.height) / 2;
    if (this.width) { this.x += dx; this.y += dy; }
    this.width = box.width;
    this.height = box.height;
    this.canvas.width = Math.round(box.width * ratio);
    this.canvas.height = Math.round(box.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  toScene(p) { return { x: (p.x - this.x) / this.scale, y: (p.y - this.y) / this.scale }; }
  toScreen(p) { return { x: p.x * this.scale + this.x, y: p.y * this.scale + this.y }; }

  zoomAt(p, factor) {
    const next = clampZoom(this.scale * factor);
    const s = this.toScene(p);
    this.scale = next;
    this.x = p.x - s.x * next;
    this.y = p.y - s.y * next;
  }

  /** 배율을 정한다. 화면 한가운데는 그대로 둔다. */
  zoomTo(scale) { this.zoomAt(this.middle, scale / this.scale); }

  get middle() { return { x: this.width / 2, y: this.height / 2 }; }

  /** 모든 노드가 보이게 맞춘다. 빈 객체는 100%로 한가운데를 본다. */
  fit(scene, margin = 0.7) {
    if (!scene.nodes.length) {
      this.scale = 1;
      this.x = this.width / 2;
      this.y = this.height / 2;
      return;
    }
    const xs = scene.nodes.map((n) => n.x);
    const ys = scene.nodes.map((n) => n.y);
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const scale = Math.min((this.width * margin) / Math.max(r - l, 40), (this.height * margin) / Math.max(b - t, 40));
    this.scale = clampZoom(scale);
    this.x = this.width / 2 - ((l + r) / 2) * this.scale;
    this.y = this.height / 2 - ((t + b) / 2) * this.scale;
  }

  /** 가장 가까운 노드. 노드를 차례로 고르는 도구에서 쓴다. */
  pickNode(scene, p, touch) {
    let best = null;
    let near = (touch ? PICK.touch : PICK.mouse).node;
    for (const n of scene.nodes) {
      if (n.internal) continue;
      const d = gap(this.toScreen(n), p);
      if (d <= near) { near = d; best = { kind: 'node', id: n.id }; }
    }
    return best;
  }

  /** 화면 좌표에서 잡히는 노드, 링크, 원, 면(INP-01). 노드가 먼저고, 링크와 원은 위에 그려진 쪽이 먼저다. */
  pick(scene, p, touch) {
    const reach = touch ? PICK.touch : PICK.mouse;
    const at = new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)]));
    let node = null;
    let near = reach.node;
    for (const n of scene.nodes) {
      if (n.internal) continue;
      const q = at.get(n.id);
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= near) { near = d; node = { kind: 'node', id: n.id }; }
    }
    if (node && near <= reach.nodeCore) return node;
    const nodeGap = near;

    const circle = scene.circles.filter((c) => insideCircle(p, c, at)).sort((a, b) => b.z - a.z)[0] ?? null;
    let best = null;
    let length = Infinity;
    near = reach.link;
    for (const l of scene.links) {
      if (circle && circle.z > l.z) continue;
      const a = at.get(l.a);
      const b = at.get(l.b);
      const d = gap(pointAt(a, b, nearestOnSegment(p, a, b)), p);
      if (d <= near) { near = d; best = { kind: 'link', id: l.id }; length = gap(a, b); }
    }
    // 넓힌 노드 범위가 짧은 링크를 다 덮지 않게, 링크 위에서는 양 끝의 일부만 노드로 본다.
    // 원 안에서는 가운데를 잡을 수 있게 노드를 원래 범위로만 본다.
    if (node && !circle && (!best || nodeGap <= length * PICK.linkEnd)) return node;
    if (best) return best;
    if (circle) return { kind: 'circle', id: circle.id };

    for (const f of [...scene.faces].sort((a, b) => b.z - a.z || b.id - a.id)) {
      if (inside(p, f.nodes.map((id) => at.get(id)))) return { kind: 'face', id: f.id };
    }
    return null;
  }

  /**
   * @param {import('../core/model.js').Scene} scene
   * @param {{selection?:import('../core/model.js').Item|null, active?:import('../core/model.js').Item|null,
   *   pull?:{x:number,y:number}|null, picks?:number[], marked?:number[], candidate?:number|null, base?:boolean}} state
   *   active는 끄는 요소, pull은 손가락 위치, picks는 도구로 고른 노드, marked는 번호를 보일 노드,
   *   candidate는 연결할 수 있는 노드다.
   */
  draw(scene, { selection = null, active = null, pull = null, picks = [], marked = [], candidate = null, base = true } = {}) {
    const { ctx, colors } = this;
    const at = new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)]));
    const chosen = active ?? selection;
    const isChosen = (kind, id) => chosen?.kind === kind && chosen.id === id;
    ctx.fillStyle = colors.ground;
    ctx.fillRect(0, 0, this.width, this.height);
    this.drawGrid();
    if (colors.halo) this.drawHalo(scene, at);
    this.drawShapes(scene, at, isChosen);
    for (const r of scene.rules) this.drawRule(r, at, isChosen('rule', r.id));
    if (active?.kind === 'node' && pull) this.drawPull(at.get(active.id), pull);
    if (base && scene.baseNode !== null) this.drawBase(at.get(scene.baseNode));
    this.drawNodes(scene, at, isChosen, picks, candidate);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    picks.forEach((id, i) => this.drawLabel(at.get(id), `${i + 1}`));
    for (const id of marked) if (!picks.includes(id)) this.drawLabel(at.get(id), `${id}`);
  }

  /** 링크, 원, 면을 겹침 순서대로 그린다. */
  drawShapes(scene, at, isChosen = () => false) {
    const draw = { face: this.drawFace, link: this.drawLink, circle: this.drawCircle };
    for (const { kind, element } of stackOf(scene)) draw[kind].call(this, element, at, isChosen(kind, element.id));
  }

  /** 잡을 수 있는 노드. 고정은 빨간색, 슬라이더는 고리로 보인다(UI-03). */
  drawNodes(scene, at, isChosen, picks = [], candidate = null) {
    const { colors } = this;
    const sliders = new Map(scene.rules.filter((r) => r.type === 'slider').map((r) => [r.nodes[0], r]));
    for (const n of scene.nodes) {
      if (n.internal) continue;
      const slider = sliders.get(n.id);
      const color = n.fixed || slider?.locked ? colors.fixed : colors.accent;
      const strong = isChosen('node', n.id) || picks.includes(n.id);
      this.drawNode(at.get(n.id), color, strong ? 8 : 6, color === colors.fixed || strong ? color : colors.ground);
      if (slider) this.ring(at.get(n.id), 12, color);
      if (n.id === candidate) this.ring(at.get(n.id), 17, colors.accent, 3);
    }
  }

  drawNode(p, color, radius, fill) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  ring(p, radius, color, width = 2) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  drawLabel(p, text) {
    const { ctx, colors } = this;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colors.ground;
    ctx.strokeText(text, p.x + 13, p.y - 13);
    ctx.fillStyle = colors.label;
    ctx.fillText(text, p.x + 13, p.y - 13);
  }

  /** 기준점: 노드 아래의 받침 삼각형 */
  drawBase(p) {
    const { ctx, colors } = this;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 11);
    ctx.lineTo(p.x + 9, p.y + 26);
    ctx.lineTo(p.x - 9, p.y + 26);
    ctx.closePath();
    ctx.fillStyle = colors.rule;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colors.ground;
    ctx.stroke();
  }

  /** 끄는 노드가 손가락을 다 따라가지 못할 때 잇는 선 */
  drawPull(a, pull) {
    if (gap(a, pull) <= 6) return;
    const { ctx } = this;
    ctx.setLineDash([2, 5]);
    ctx.strokeStyle = this.colors.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(pull.x, pull.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawGrid() {
    const { ctx } = this;
    let step = 25 * this.scale;
    while (step < 18) step *= 2;
    while (step > 48) step /= 2;
    ctx.fillStyle = this.colors.grid;
    for (let x = ((this.x % step) + step) % step; x < this.width; x += step) {
      for (let y = ((this.y % step) + step) % step; y < this.height; y += step) ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
    }
  }

  drawFace(face, at, chosen) {
    const { ctx } = this;
    ctx.beginPath();
    face.nodes.forEach((id, i) => { const p = at.get(id); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.closePath();
    ctx.globalAlpha = face.opacity;
    ctx.fillStyle = face.color;
    ctx.fill();
    ctx.globalAlpha = 1;
    if (!chosen) return;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = this.colors.accent;
    ctx.stroke();
  }

  /** 고른 요소의 바깥에 두르는 선. 지금의 경로를 쓴다. */
  outline(width) {
    const { ctx } = this;
    ctx.lineWidth = width + 8;
    ctx.strokeStyle = this.colors.accent;
    ctx.stroke();
  }

  /**
   * 어두운 배경에서 링크와 원의 바깥 윤곽만 밝게 두른다.
   * 모든 도형보다 먼저 그려, 이어지거나 겹친 안쪽의 선은 도형에 덮인다.
   */
  drawHalo(scene, at) {
    const { ctx } = this;
    ctx.strokeStyle = this.colors.halo;
    for (const l of scene.links) {
      this.traceLink(l, at);
      ctx.lineWidth = this.linkWidth(l) + 2;
      ctx.stroke();
    }
    for (const c of scene.circles) {
      if (!c.filled && c.strokeWidth === 0) continue;
      this.traceCircle(c, at);
      ctx.lineWidth = c.strokeWidth * this.scale + 2;
      ctx.stroke();
    }
  }

  linkWidth(link) { return Math.max(1, link.width * this.scale); }

  traceLink(link, at) {
    const { ctx } = this;
    const a = at.get(link.a);
    const b = at.get(link.b);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }

  traceCircle(circle, at) {
    const { ctx } = this;
    const c = at.get(circle.center);
    const r = at.get(circle.right);
    const t = at.get(circle.top);
    ctx.save();
    ctx.transform(r.x - c.x, r.y - c.y, t.x - c.x, t.y - c.y, c.x, c.y);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.restore();
  }

  drawLink(link, at, chosen) {
    const { ctx } = this;
    const width = this.linkWidth(link);
    this.traceLink(link, at);
    if (chosen) this.outline(width);
    ctx.lineWidth = width;
    ctx.strokeStyle = link.color;
    ctx.stroke();
  }

  drawCircle(circle, at, chosen) {
    const { ctx } = this;
    const width = circle.strokeWidth * this.scale;
    this.traceCircle(circle, at);
    if (chosen) this.outline(width);
    if (circle.filled) {
      ctx.fillStyle = circle.fill;
      ctx.fill();
    }
    if (circle.strokeWidth > 0) {
      ctx.lineWidth = width;
      ctx.strokeStyle = circle.stroke;
      ctx.stroke();
    } else if (!circle.filled) {
      // 채움도 테두리도 없으면 자리만 점선으로 보인다.
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = this.colors.rule;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  /** 비율과 각도는 점선, 슬라이더는 노드의 고리로 보인다(UI-03). 고른 슬라이더는 선분도 점선으로 보인다. */
  drawRule(rule, at, chosen) {
    if (rule.type === 'slider' && !chosen) return;
    const { ctx } = this;
    const [a, b, c] = rule.nodes.map((id) => at.get(id));
    ctx.strokeStyle = chosen ? this.colors.accent : this.colors.rule;
    ctx.lineWidth = chosen ? 4 : 2.5;
    ctx.lineCap = 'butt';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    if (rule.type === 'slider') {
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
    } else if (rule.type === 'ratio') {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
    } else {
      const from = Math.atan2(a.y - b.y, a.x - b.x);
      const to = Math.atan2(c.y - b.y, c.x - b.x);
      const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));
      ctx.arc(b.x, b.y, 24, from, from + turn, turn < 0);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
