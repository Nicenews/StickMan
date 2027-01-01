/** 여러 오브젝트와 레이어를 그리고 집는다(명세서 11.3). 오브젝트 하나는 View의 방법을 그대로 쓴다. */
import { ANIM } from '../config.js';
import { boxOf, findObject, stageScene } from '../anim/project.js';
import { gap } from '../core/geometry.js';
import { View } from './view.js';

/** @typedef {import('../anim/animator.js').Animator} Animator */

const insideBox = (p, box) => box.every((a, i) => {
  const b = box[(i + 1) % 4];
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= 0;
});

export class StageView extends View {
  /** @param {HTMLCanvasElement} canvas @param {() => void} onImage 이미지를 다 읽었을 때 부른다 */
  constructor(canvas, onImage) {
    super(canvas);
    this.onImage = onImage;
    /** @type {Map<string, HTMLImageElement>} */
    this.pictures = new Map();
    this.buffer = document.createElement('canvas');
    this.outside = 'rgb(20 26 34 / .72)';
  }

  /** 프로젝트 화면 전체가 보이게 맞춘다. */
  fitStage({ width, height }) {
    this.fit({ nodes: [{ x: 0, y: 0 }, { x: width, y: height }] }, 0.94);
  }

  // ── 집기 ──

  /** 앞에서 뒤 순서로, 보이고 잠기지 않은 오브젝트. 고른 오브젝트는 맨 먼저 본다. */
  reachable(animator) {
    const { layers } = animator.project;
    const list = layers.flatMap((l) => (l.kind === 'object' && l.visible && !l.locked ? l.objects : []))
      .filter((o) => o.visible && !o.locked).reverse();
    const chosen = list.find((o) => animator.selection?.kind === 'object' && o.id === animator.selection.id);
    return chosen ? [chosen, ...list.filter((o) => o !== chosen)] : list;
  }

  /** @param {Animator} animator @param {{x:number,y:number}} p 캔버스 좌표 */
  pickPart(animator, p, touch) {
    const objects = this.reachable(animator);
    const place = animator.mode === 'place';
    const chosen = animator.selection?.kind === 'object' ? objects.find((o) => o.id === animator.selection.id) : null;
    if (place && chosen) {
      const reach = touch ? ANIM.handleTouch : ANIM.handleMouse;
      const handles = this.handles(animator, chosen);
      const near = ['rotate', 'scale'].map((id) => ({ id, d: gap(handles[id], p) })).sort((a, b) => a.d - b.d)[0];
      if (near.d <= reach) return { kind: 'handle', id: near.id, object: chosen.id };
    }
    for (const object of objects) {
      const part = this.pick(stageScene(animator.scene(object), object), p, touch);
      if (part) return place ? { kind: 'object', id: object.id, object: object.id } : { ...part, object: object.id };
    }
    if (place && chosen && insideBox(p, this.turned(this.handles(animator, chosen).box, chosen))) {
      return { kind: 'object', id: chosen.id, object: chosen.id };
    }
    return null;
  }

  /** 좌우 반전하면 꼭짓점의 도는 방향이 바뀌므로 시계 방향으로 맞춘다. */
  turned(box, object) { return object.flip ? [...box].reverse() : box; }

  /** 배치 손잡이의 캔버스 좌표. 크기 손잡이는 기준점에서 가장 먼 꼭짓점에 둔다. */
  handles(animator, object) {
    const corners = boxOf(animator.scene(object), object).map((p) => this.toScreen(p));
    const middle = { x: (corners[0].x + corners[2].x) / 2, y: (corners[0].y + corners[2].y) / 2 };
    const across = [Math.cos(object.rotation), Math.sin(object.rotation)];
    const down = [-across[1], across[0]];
    const half = (v) => Math.max(...corners.map((c) => Math.abs((c.x - middle.x) * v[0] + (c.y - middle.y) * v[1]))) + ANIM.boxMargin;
    const [w, t] = [half(across), half(down)];
    const at = (a, b) => ({ x: middle.x + across[0] * a + down[0] * b, y: middle.y + across[1] * a + down[1] * b });
    const sides = object.flip ? [1, -1] : [-1, 1];
    const box = [at(sides[0] * w, -t), at(sides[1] * w, -t), at(sides[1] * w, t), at(sides[0] * w, t)];
    const base = this.toScreen(object);
    const scale = [...box].sort((a, b) => gap(b, base) - gap(a, base))[0];
    return { box, top: at(0, -t), rotate: at(0, -t - ANIM.rotateArm), scale };
  }

  // ── 그리기 ──

  /** @param {Animator} animator @param {{pull?:{x:number,y:number}|null, overlay?:boolean}} [options] overlay는 편집용 표시 */
  drawStage(animator, { pull = null, overlay = true } = {}) {
    const { ctx } = this;
    const { project, selection, session, mode } = animator;
    const a = this.toScreen({ x: 0, y: 0 });
    const [w, h] = [project.width * this.scale, project.height * this.scale];
    ctx.fillStyle = project.color;
    ctx.fillRect(0, 0, this.width, this.height);
    for (const layer of project.layers) {
      if (!layer.visible || layer.opacity === 0) continue;
      if (layer.kind === 'background') this.drawBackground(project, layer, a, w, h);
      else if (layer.objects.some((o) => o.visible)) this.faded(layer.opacity, () => this.drawObjects(animator, layer.objects));
    }
    // 화면 밖은 어둡게 덮는다. 걸쳐 있는 오브젝트는 비쳐 보인다.
    ctx.beginPath();
    ctx.rect(0, 0, this.width, this.height);
    ctx.rect(a.x, a.y, w, h);
    ctx.fillStyle = this.outside;
    ctx.fill('evenodd');
    if (!overlay || selection?.kind !== 'object') return;

    const { object: saved, layer } = findObject(project, selection.id);
    const object = animator.placed(saved);
    if (!object.visible || !layer.visible) return;
    if (mode === 'place') {
      this.drawHandles(animator, object);
      return;
    }
    const scene = stageScene(animator.scene(object), object);
    const at = new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)]));
    const active = session?.drag ? session.item : null;
    for (const r of scene.rules) this.drawRule(r, at, false);
    if (active?.kind === 'node' && pull) this.drawPull(at.get(active.id), pull);
    if (scene.baseNode !== null) this.drawBase(at.get(scene.baseNode));
    this.drawNodes(scene, at, (kind, id) => active?.kind === kind && active.id === id);
  }

  drawObjects(animator, objects) {
    for (const saved of objects) {
      if (!saved.visible) continue;
      const object = animator.placed(saved);
      const scene = stageScene(animator.scene(object), object);
      this.drawShapes(scene, new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)])));
    }
  }

  /** 겹친 부분이 진해지지 않게, 레이어를 따로 그린 뒤 한꺼번에 비치게 한다. */
  faded(opacity, draw) {
    if (opacity === 1) { draw(); return; }
    const { ctx, buffer, canvas } = this;
    if (buffer.width !== canvas.width || buffer.height !== canvas.height) Object.assign(buffer, { width: canvas.width, height: canvas.height });
    const layer = buffer.getContext('2d');
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.clearRect(0, 0, buffer.width, buffer.height);
    layer.setTransform(ctx.getTransform());
    this.ctx = layer;
    draw();
    this.ctx = ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = opacity;
    ctx.drawImage(buffer, 0, 0);
    ctx.restore();
  }

  drawBackground(project, layer, a, w, h) {
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(a.x, a.y, w, h);
    ctx.clip();
    ctx.globalAlpha = layer.opacity;
    if (layer.color) {
      ctx.fillStyle = layer.color;
      ctx.fillRect(a.x, a.y, w, h);
    }
    const picture = layer.image === null ? null : this.picture(project.images.find((i) => i.id === layer.image).data);
    if (picture) {
      const [iw, ih] = [picture.naturalWidth, picture.naturalHeight];
      const ratio = layer.fit === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
      const [pw, ph] = layer.fit === 'stretch' ? [w, h] : [iw * ratio, ih * ratio];
      ctx.drawImage(picture, a.x + (w - pw) / 2, a.y + (h - ph) / 2, pw, ph);
    }
    ctx.restore();
  }

  /** 다 읽은 이미지. 아직이면 null이고, 읽은 뒤에 다시 그리게 한다. */
  picture(data) {
    let image = this.pictures.get(data);
    if (!image) {
      image = new Image();
      image.onload = this.onImage;
      image.src = data;
      this.pictures.set(data, image);
    }
    return image.complete && image.naturalWidth ? image : null;
  }

  drawHandles(animator, object) {
    const { ctx, colors } = this;
    const { box, top, rotate, scale } = this.handles(animator, object);
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    box.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(rotate.x, rotate.y);
    ctx.stroke();
    this.drawBase(this.toScreen(object));
    this.drawNode(rotate, colors.accent, 9, colors.ground);
    ctx.fillStyle = colors.accent;
    ctx.fillRect(scale.x - 9, scale.y - 9, 18, 18);
    ctx.fillStyle = colors.ground;
    ctx.fillRect(scale.x - 5, scale.y - 5, 10, 10);
  }
}
