/**
 * 애니메이터의 상태: 프로젝트, 선택, 도구, 끌기, 되돌리기. 화면을 모르고 이벤트로 알린다.
 * 프로젝트는 run으로만 바꾼다. 끄는 동안의 모습은 session에만 있고, 놓을 때 명령 하나로 반영한다.
 *
 * 이벤트: 'change' 무엇이든 바뀜, 'message' {text, ok}
 *
 * @typedef {import('./project.js').Project} Project
 * @typedef {import('./project.js').Point} Point
 * @typedef {{kind:'node'|'link'|'face'|'circle', id:number, object:number}} Part 오브젝트에 속한 요소
 * @typedef {{kind:'object', id:number, object:number}|{kind:'handle', id:'rotate'|'scale', object:number}} Grip
 */
import { ANIM } from '../config.js';
import { DragSession } from '../core/drag.js';
import { refuse, toggleFixed } from '../core/elements.js';
import { History } from '../core/history.js';
import { getNode } from '../core/model.js';
import { itemNodes } from '../core/problem.js';
import * as commands from './commands.js';
import { parseProject, serializeProject } from './project-file.js';
import {
  clampScale, createProject, draftOf, findLayer, findObject, readState, sceneOf, toLocal, toStage, wrapAngle,
} from './project.js';

export class Animator {
  /** @param {Project} [project] */
  constructor(project = createProject()) {
    this.project = project;
    this.saved = project;
    this.history = new History(ANIM.historyLimit);
    /** @type {commands.Pick|null} */
    this.selection = null;
    /** @type {'pose'|'place'} */
    this.mode = 'pose';
    this.lengthChange = false;
    /** @type {any} */
    this.session = null;
    this.listeners = new Map();
    /** 명령으로 바뀐 오브젝트는 새 값이므로, 같은 값이면 장면을 다시 만들지 않는다. */
    this.scenes = new WeakMap();
  }

  on(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(listener);
    return () => this.listeners.get(event).delete(listener);
  }

  emit(event, detail) { for (const f of this.listeners.get(event) ?? []) f(detail); }

  say(text, ok = true) { if (text) this.emit('message', { text: `${text}.`, ok }); }

  // ── 명령과 되돌리기 ──

  /** @param {(draft:Project)=>commands.Outcome} command */
  run(command) {
    if (this.session) return refuse('끄는 동안에는 쓸 수 없습니다');
    const draft = draftOf(this.project);
    const outcome = command(draft);
    if (outcome.ok) {
      this.history.push({ project: this.project, selection: this.selection });
      this.project = draft;
      this.selection = this.exists(outcome.item) ? outcome.item : null;
      this.emit('change');
    }
    this.say(outcome.message, outcome.ok);
    return outcome;
  }

  travel(step, name) {
    if (this.session) return false;
    const state = this.history[step]({ project: this.project, selection: this.selection });
    if (!state) return false;
    this.project = state.project;
    this.selection = this.exists(state.selection) ? state.selection : null;
    this.emit('change');
    this.say(name);
    return true;
  }

  undo() { return this.travel('undo', '되돌렸습니다'); }
  redo() { return this.travel('redo', '다시 실행했습니다'); }

  // ── 선택과 도구 ──

  exists(item) {
    if (!item) return false;
    return Boolean(item.kind === 'layer' ? findLayer(this.project, item.id) : findObject(this.project, item.id));
  }

  select(item) {
    this.selection = this.exists(item) ? item : null;
    this.emit('change');
  }

  /** @param {'pose'|'place'} mode */
  setMode(mode) {
    if (this.session) this.dragEnd();
    this.mode = mode;
    this.emit('change');
    this.say(mode === 'pose' ? '포즈: 관절을 끌어 자세를 바꿉니다' : '배치: 오브젝트를 통째로 옮기고, 손잡이로 돌리거나 크기를 바꿉니다');
  }

  setLengthChange(on) {
    if (this.lengthChange === on) return;
    this.lengthChange = on;
    if (this.session?.drag) this.session.drag.setOptions({ lengthChange: on });
    this.emit('change');
    this.say(on ? '길이 변경을 켰습니다. 최대 길이 안에서 늘고 줍니다' : '길이 변경을 껐습니다');
  }

  // ── 지금 보이는 모습 ──

  /** 끄는 동안에는 끄는 모습을 돌려준다. */
  placed(object) { return this.session?.object.id === object.id ? this.session.object : object; }

  /** 오브젝트 좌표의 장면. 고치면 안 된다. */
  scene(object) {
    if (this.session?.scene && this.session.object.id === object.id) return this.session.scene;
    const key = this.session?.object.id === object.id ? this.session.before : object;
    if (!this.scenes.has(key)) this.scenes.set(key, sceneOf(this.project, key));
    return this.scenes.get(key);
  }

  // ── 끌기 ──

  /** 잠기지 않은 오브젝트면 돌려주고, 아니면 이유를 알린다. */
  grab(id) {
    const found = findObject(this.project, id);
    if (!found) return null;
    this.selection = { kind: 'object', id };
    if (!found.object.locked && !found.layer.locked) return found.object;
    this.emit('change');
    this.say('잠긴 오브젝트입니다. 잠금을 먼저 푸세요', false);
    return null;
  }

  /** @param {Part|Grip} item @param {Point} point 화면 좌표 @param {{tempFixed?:number[], maxSteps?:number, maxMs?:number}} [options] */
  dragStart(item, point, options = {}) {
    if (this.session) this.dragEnd();
    const before = this.grab(item.object);
    if (!before) return false;
    const object = { ...before };
    if (item.kind === 'object' || item.kind === 'handle') {
      this.session = { item, before, object, from: point, scene: null, drag: null };
      this.emit('change');
      return true;
    }
    const scene = sceneOf(this.project, before);
    const drag = new DragSession(scene, { kind: item.kind, id: item.id }, toLocal(before)(point), { editMode: false, lengthChange: this.lengthChange, ...options });
    if (!drag.blocked) this.session = { item, before, object, from: point, scene, drag };
    this.emit('change');
    if (drag.blocked) this.say(drag.blocked, false);
    return !drag.blocked;
  }

  /** @returns {import('../core/solver.js').Result|null} 포즈를 끌 때만 솔버의 결과를 돌려준다 */
  dragMove(point) {
    const { session } = this;
    if (!session) return null;
    const { item, before, object, from } = session;
    let result = null;
    if (session.drag) {
      if (!session.drag.blocked) result = session.drag.move(toLocal(before)(point));
    } else if (item.kind === 'object') {
      object.x = before.x + point.x - from.x;
      object.y = before.y + point.y - from.y;
    } else {
      const reach = (p) => Math.hypot(p.x - before.x, p.y - before.y);
      const angle = (p) => Math.atan2(p.y - before.y, p.x - before.x);
      if (item.id === 'rotate') object.rotation = wrapAngle(before.rotation + angle(point) - angle(from));
      else object.scale = clampScale((before.scale * reach(point)) / Math.max(reach(from), 1));
    }
    this.emit('change');
    return result;
  }

  /** 다른 손가락이 누르는 요소를 임시로 고정한다(INP-09). 같은 오브젝트의 요소만 본다. */
  heldNodes(items, id = this.session?.object.id) {
    const found = findObject(this.project, id);
    if (!found) return [];
    return items.filter((i) => i.object === id && i.kind !== 'object' && i.kind !== 'handle')
      .flatMap((i) => itemNodes(this.scene(found.object), i));
  }

  holdItems(items) { this.session?.drag?.setOptions({ tempFixed: this.heldNodes(items) }); }

  dragEnd() {
    const { session } = this;
    if (!session) return;
    session.drag?.end();
    this.session = null;
    const { object, before, scene } = session;
    if (scene) {
      if (!this.sameState(scene, before)) this.run((p) => this.store(p, object, scene));
    } else if (['x', 'y', 'rotation', 'scale'].some((k) => object[k] !== before[k])) {
      const { x, y, rotation, scale } = object;
      this.run((p) => commands.setObject(p, object.id, { x, y, rotation, scale }));
    }
    this.emit('change');
  }

  sameState(scene, before) { return JSON.stringify(readState(scene)) === JSON.stringify(readState(sceneOf(this.project, before))); }

  /** 기준점이 움직였으면 그만큼 배치를 옮겨, 화면의 모습은 그대로 두고 저장한다(ANI-04). */
  store(p, object, scene, message = '') {
    const base = scene.baseNode === null ? { x: 0, y: 0 } : getNode(scene, scene.baseNode);
    return commands.setState(p, object.id, readState(scene), toStage(object)(base), message);
  }

  /** 노드의 고정이나 슬라이더의 잠금을 바꾼다. @param {Part} item */
  toggleFixed(item) {
    return this.run((p) => {
      const { object } = findObject(p, item.object);
      const scene = sceneOf(p, object);
      const outcome = toggleFixed(scene, item.id);
      return outcome.ok ? this.store(p, object, scene, outcome.message) : refuse(outcome.message);
    });
  }

  // ── 편집 명령 ──

  setProject(patch) { return this.run((p) => ({ ...commands.setProject(p, patch), item: this.selection })); }

  addLayer() {
    const { selection, project } = this;
    const above = selection?.kind === 'object' ? findObject(project, selection.id)?.layer.id : selection?.id;
    return this.run((p) => commands.addObjectLayer(p, above));
  }

  addBackground() { return this.run(commands.addBackgroundLayer); }
  setLayer(id, patch) { return this.run((p) => commands.setLayer(p, id, patch)); }
  setLayerImage(id, data) { return this.run((p) => commands.setLayerImage(p, id, data)); }
  setObject(id, patch) { return this.run((p) => commands.setObject(p, id, patch)); }
  resetPose(id) { return this.run((p) => commands.resetPose(p, id)); }
  duplicate(id) { return this.run((p) => commands.duplicateObject(p, id)); }
  sendToLayer(id, layer) { return this.run((p) => commands.sendToLayer(p, id, layer)); }
  place(source, center) { return this.run((p) => commands.placeObject(p, source, center, this.selection)); }
  removeSource(id) { return this.run((p) => ({ ...commands.removeSource(p, id), item: this.selection })); }

  addSource(scene, name) { return this.run((p) => ({ ...commands.addSource(p, scene, name), item: this.selection })); }

  /** 고른 레이어나 오브젝트를 앞(+1)이나 뒤(-1)로 옮긴다. */
  move(item, step) { return this.run((p) => (item.kind === 'layer' ? commands.moveLayer : commands.moveObject)(p, item.id, step)); }

  remove(item = this.selection) {
    if (!item) return refuse('지울 것을 고르세요');
    return this.run((p) => (item.kind === 'layer' ? commands.removeLayer : commands.removeObject)(p, item.id));
  }

  // ── 파일 ──

  /** 다른 프로젝트로 바꾼다. 기록과 선택은 비운다. */
  load(project) {
    this.session = null;
    this.project = project;
    this.saved = project;
    this.selection = null;
    this.history.clear();
    this.emit('change');
  }

  open(text) {
    const result = parseProject(text);
    if (!result.ok) {
      this.say(`파일을 열 수 없습니다. ${result.reason}`, false);
      return false;
    }
    this.load(result.project);
    this.say('프로젝트를 열었습니다');
    return true;
  }

  serialize() { return serializeProject(this.project); }

  /** 저장한 내용을 지금 프로젝트로 본다. @param {Project} [project] 저장을 시작할 때의 프로젝트 */
  markSaved(project = this.project) {
    this.saved = project;
    this.emit('change');
  }

  get modified() { return this.project !== this.saved; }
}
