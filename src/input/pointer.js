/**
 * 마우스·터치·펜 입력을 끌기, 임시 고정, 화면 이동, 확대로 바꾼다.
 * 화면 요소나 장면을 직접 고치지 않고 handlers만 부른다(ARC-05).
 *
 * @typedef {{kind:'node'|'link'|'face'|'circle'|'object'|'handle', id:number|string, object?:number}} Item
 *   object는 애니메이터에서 요소가 속한 오브젝트다
 * @typedef {{
 *   pick:(p:{x:number,y:number}, touch:boolean)=>Item|null,
 *   dragStart:(item:Item, p:{x:number,y:number}, held:Item[])=>boolean,
 *   dragMove:(p:{x:number,y:number})=>void,
 *   dragEnd:()=>void,
 *   heldChange:(held:Item[])=>void,
 *   tap?:(item:Item|null, p:{x:number,y:number})=>void,
 *   doubleTap:(item:Item)=>void,
 *   picking?:()=>boolean,
 *   pan:(dx:number, dy:number)=>void,
 *   zoom:(p:{x:number,y:number}, factor:number)=>void,
 * }} Handlers
 *   picking이 true면 끌지 않고, 조금 밀려도 누른 것으로 본다(노드를 차례로 고르는 도구).
 */

import { POINTER, ZOOM } from '../config.js';

const isArea = (item) => item.kind === 'face' || item.kind === 'circle' || item.kind === 'object';

/** @param {HTMLCanvasElement} canvas @param {Handlers} on */
export function listen(canvas, on) {
  /** @type {Map<number, any>} */
  const pointers = new Map();
  let driver = null;
  let lastTap = null;

  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  // 면은 넓어 손이 얹히기 쉬우므로 임시 고정에 쓰지 않는다. 나머지만 고정한다(INP-09).
  const held = () => [...pointers.values()]
    .filter((p) => p.item && p.item.kind !== 'face' && p !== driver).map((p) => p.item);
  const empties = () => [...pointers.values()].filter((p) => !p.item && !p.idle);

  canvas.addEventListener('pointerdown', (e) => {
    const touch = e.pointerType !== 'mouse';
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType === 'touch' && (e.width >= POINTER.palm || e.height >= POINTER.palm)) return;
    e.preventDefault();
    // 첫 손가락이면 끝난 신호를 놓친 이전 터치를 모두 지운다.
    if (e.isPrimary && !driver) pointers.clear();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 터치 */ }
    const at = point(e);
    const p = { at, start: at, item: on.pick(at, touch), touch, moved: false, far: false, pinched: false, movedAt: e.timeStamp, time: e.timeStamp, anchor: { at, time: e.timeStamp } };
    // 두 손가락이 면이나 빈 곳에 거의 동시에 닿으면 확대·축소로 본다(INP-13).
    // 먼저 얹혀 있던 손가락은 무시하고 면을 끈다.
    if (!driver && (!p.item || isArea(p.item))) {
      const other = [...pointers.values()].find((q) => ((!q.item && !q.idle) || (q.item && isArea(q.item)))
        && (!p.item || e.timeStamp - q.time <= POINTER.pinchStartMs));
      if (other) { other.item = null; p.item = null; }
    }
    // 무언가를 잡으면, 먼저 빈 곳에 얹혀 있던 손가락은 뗄 때까지 쓰지 않는다.
    if (p.item) for (const q of pointers.values()) if (!q.item) q.idle = true;
    pointers.set(e.pointerId, p);
    if (driver && p.item) on.heldChange(held());
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const at = point(e);
    const before = p.at;
    p.at = at;
    if (Math.hypot(at.x - p.start.x, at.y - p.start.y) > POINTER.tapSlack) p.far = true;
    if (p.item && on.picking?.()) return;
    if (!p.item) {
      if (driver || p.idle) return; // 끄는 동안에는 얹힌 손가락이 화면을 움직이지 않는다
      if (!p.far && p.touch && empties().length === 1) return; // 누르다 조금 밀린 것은 화면 이동으로 보지 않는다
      const pair = empties();
      if (pair.length === 2) {
        pair.forEach((q) => { q.pinched = true; });
        const other = pair[0] === p ? pair[1] : pair[0];
        const d0 = Math.hypot(before.x - other.at.x, before.y - other.at.y);
        const d1 = Math.hypot(at.x - other.at.x, at.y - other.at.y);
        on.pan((at.x - before.x) / 2, (at.y - before.y) / 2);
        if (d0 > 10) on.zoom({ x: (at.x + other.at.x) / 2, y: (at.y + other.at.y) / 2 }, d1 / d0);
      } else if (pair.length === 1) {
        on.pan(at.x - before.x, at.y - before.y);
      }
      return;
    }
    if (p === driver) {
      if (Math.hypot(at.x - before.x, at.y - before.y) > 0.5) p.movedAt = e.timeStamp;
      on.dragMove(at);
      return;
    }
    if (!driver) {
      if (Math.hypot(at.x - p.start.x, at.y - p.start.y) <= (p.touch ? POINTER.dragStartTouch : POINTER.dragStartMouse)) return;
      p.moved = true;
      driver = p;
      p.movedAt = e.timeStamp;
      if (!on.dragStart(p.item, p.start, held())) driver = null;
      else on.dragMove(at);
      return;
    }
    // INP-11: 끌던 손가락이 쉬는 동안 누르고 있던 손가락이 움직이면 이동 대상을 넘긴다.
    if (e.timeStamp - p.anchor.time > POINTER.takeoverMs) p.anchor = { at, time: e.timeStamp };
    const far = Math.hypot(at.x - p.anchor.at.x, at.y - p.anchor.at.y) >= POINTER.takeoverPx;
    if (far && e.timeStamp - driver.movedAt >= POINTER.restMs) {
      on.dragEnd();
      driver = p;
      p.moved = true;
      p.movedAt = e.timeStamp;
      if (!on.dragStart(p.item, at, held())) driver = null;
    }
  });

  const finish = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    if (p === driver) {
      driver = null;
      on.dragEnd();
    } else if (driver) {
      if (p.item) on.heldChange(held());
    } else if (e.type === 'pointerup' && !p.moved && !p.far && !p.pinched && !p.idle) {
      const id = p.item?.kind === 'node' && !on.picking?.() ? `${p.item.object ?? ''}:${p.item.id}` : null;
      const again = id !== null && lastTap?.id === id && e.timeStamp - lastTap.time <= POINTER.doubleTapMs;
      lastTap = id === null || again ? null : { id, time: e.timeStamp };
      if (again) on.doubleTap(p.item);
      else on.tap?.(p.item, p.start);
    }
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    on.zoom(point(e), Math.exp(-e.deltaY * (e.deltaMode === 1 ? 20 : 1) * ZOOM.wheel));
  }, { passive: false });
}
