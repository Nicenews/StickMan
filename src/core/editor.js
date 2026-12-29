/**
 * 에디터: 편집 명령, 선택, 모드, 도구, 되돌리기(ARC-01). 화면을 모르고, 알릴 것은 이벤트로 보낸다(API-04).
 *
 * 이벤트
 *  - 'change'  장면, 선택, 모드, 도구 가운데 무엇이든 바뀜
 *  - 'message' 안내나 거부 이유. {text, ok}
 *
 * @typedef {import('./model.js').Scene} Scene
 * @typedef {import('./model.js').Item} Item
 * @typedef {import('./elements.js').Outcome} Outcome
 * @typedef {'face'|'angle'|'ratio'|'slider'} ToolType
 * @typedef {{type:ToolType, nodes:number[]}} Tool
 */
import { EDIT } from '../config.js';
import { DragSession } from './drag.js';
import * as elements from './elements.js';
import { parse, serialize } from './file.js';
import { gap } from './geometry.js';
import { History } from './history.js';
import { cloneScene, createScene, findItem, getNode } from './model.js';
import { applyPose, readPose } from './pose.js';
import { itemNodes } from './problem.js';
import * as properties from './properties.js';
import { addRule } from './rules.js';

const RULE_NAMES = { angle: '각도', ratio: '비율', slider: '슬라이더' };

/** 도구마다 고를 노드의 이름 */
const STEPS = {
  angle: ['첫 노드를', '꼭짓점을', '셋째 노드를'],
  ratio: ['첫 노드를', '중심을', '셋째 노드를'],
  slider: ['슬라이더 노드를', '선분의 시작을', '선분의 끝을'],
};

export class Editor {
  /**
   * @param {Scene} [scene]
   * @param {{history?:History<any>, capture?:(editor:Editor)=>any, restore?:(editor:Editor, state:any)=>void}} [options]
   *   capture와 restore로 되돌리기에 앱의 상태를 함께 담을 수 있다(API-06).
   */
  constructor(scene = createScene(), { history = new History(EDIT.historyLimit), capture, restore } = {}) {
    this.scene = scene;
    this.history = history;
    this.captureExtra = capture ?? (() => null);
    this.restoreExtra = restore ?? (() => {});
    /** @type {Item|null} */
    this.selection = null;
    /** @type {Tool|null} */
    this.tool = null;
    this.editMode = true;
    this.lengthChange = false;
    /** @type {DragSession|null} */
    this.session = null;
    this.beforeDrag = null;
    this.saved = serialize(scene);
    this.added = 0;
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
  }

  // ── 이벤트 ──

  /** @returns {() => void} 그만 듣는 함수 */
  on(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(listener);
    return () => this.listeners.get(event).delete(listener);
  }

  emit(event, detail) { for (const f of this.listeners.get(event) ?? []) f(detail); }

  say(text, ok = true) { if (text) this.emit('message', { text: `${text}.`, ok }); }

  // ── 명령 실행과 되돌리기 ──

  capture() { return { scene: cloneScene(this.scene), selection: this.selection, extra: this.captureExtra(this) }; }

  /**
   * 사본에서 명령을 실행하고, 성공했을 때만 반영하고 기록한다.
   * @param {(draft:Scene)=>Outcome} command
   * @returns {Outcome}
   */
  run(command) {
    if (this.session) return elements.refuse('끄는 동안에는 쓸 수 없습니다');
    const draft = cloneScene(this.scene);
    const outcome = command(draft);
    if (outcome.ok) {
      if (JSON.stringify(draft) !== JSON.stringify(this.scene)) {
        this.history.push(this.capture());
        this.scene = draft;
      }
      this.selection = findItem(this.scene, outcome.item) ? outcome.item : null;
      this.emit('change');
    }
    this.say(outcome.message, outcome.ok);
    return outcome;
  }

  travel(step, name) {
    if (this.session) return false;
    const state = this.history[step](this.capture());
    if (!state) return false;
    this.scene = state.scene;
    this.selection = findItem(this.scene, state.selection) ? state.selection : null;
    this.tool = null;
    this.restoreExtra(this, state.extra);
    this.emit('change');
    this.say(name);
    return true;
  }

  undo() { return this.travel('undo', '되돌렸습니다'); }
  redo() { return this.travel('redo', '다시 실행했습니다'); }

  // ── 선택과 모드 ──

  /** @param {Item|null} item */
  select(item) {
    this.selection = findItem(this.scene, item) ? item : null;
    this.emit('change');
  }

  setEditMode(on) {
    this.editMode = on;
    this.session?.setOptions({ editMode: on });
    this.emit('change');
    this.say(on ? '편집 모드: 길이를 바꿀 때 최대 길이 제한이 없습니다' : '일반 모드: 길이는 최대 길이 안에서만 바뀝니다');
  }

  setLengthChange(on) {
    if (this.lengthChange === on) return;
    this.lengthChange = on;
    this.session?.setOptions({ lengthChange: on });
    this.emit('change');
    this.say(on ? '길이 변경을 켰습니다. 끄는 노드의 링크나 원이 늘고 줍니다' : '길이 변경을 껐습니다');
  }

  get mode() { return { editMode: this.editMode, lengthChange: this.lengthChange }; }

  // ── 편집 명령 ──

  /** @param {keyof typeof elements.SHAPES} shape @param {{x:number,y:number}} center */
  add(shape, center) {
    const shift = ((this.added % EDIT.placeCount) - (EDIT.placeCount - 1) / 2) * EDIT.placeStep;
    const outcome = this.run((s) => elements.SHAPES[shape](s, center.x + shift, center.y + shift));
    if (outcome.ok) this.added++;
    return outcome;
  }

  remove(item = this.selection) { return this.run((s) => elements.removeItem(s, item)); }

  /** 노드에 겹친 다른 노드. @param {number} reach 객체 좌표의 거리 */
  overlapping(id, reach) {
    const node = getNode(this.scene, id);
    let best = null;
    let near = reach;
    for (const n of this.scene.nodes) {
      if (n.internal || n.id === id) continue;
      const d = gap(n, node);
      if (d <= near) {
        near = d;
        best = n.id;
      }
    }
    return best;
  }

  connect(first, second) { return this.run((s) => elements.connect(s, first, second)); }
  reorder(place, item = this.selection) { return this.run((s) => elements.reorder(s, item, place)); }
  toggleFixed(id) { return this.run((s) => elements.toggleFixed(s, id)); }
  setBase(id) { return this.run((s) => elements.setBase(s, id)); }
  setNodePosition(id, x, y) { return this.run((s) => properties.setNodePosition(s, id, x, y, this.mode)); }
  setLinkLength(id, value) { return this.run((s) => properties.setLinkLength(s, id, value, this.mode)); }
  setCircleSize(id, size) { return this.run((s) => properties.setCircleSize(s, id, size, this.mode)); }
  setStyle(item, style) { return this.run((s) => properties.setStyle(s, item, style)); }
  makeFace(nodes) { return this.run((s) => elements.makeFace(s, nodes)); }

  setName(name) {
    return this.run((s) => {
      s.name = name.trim().slice(0, 100);
      return elements.done('', this.selection);
    });
  }

  /** @param {'angle'|'ratio'|'slider'} type @param {[number,number,number]} nodes */
  addRule(type, nodes) {
    return this.run((s) => {
      const result = addRule(s, type, nodes);
      return result.ok
        ? elements.done(`${RULE_NAMES[type]} 규칙을 추가했습니다`, { kind: 'rule', id: result.id })
        : elements.refuse(result.reason);
    });
  }

  readPose() { return readPose(this.scene); }
  applyPose(pose) { return this.run((s) => ({ ...applyPose(s, pose), item: this.selection })); }

  // ── 노드를 차례로 고르는 도구 ──

  /** 도구를 켠다. 같은 도구를 다시 누르면 면은 완성하고 나머지는 끈다. @param {ToolType} type */
  startTool(type) {
    if (this.tool?.type === type) return type === 'face' && this.tool.nodes.length ? this.finishFace() : this.cancelTool();
    this.tool = { type, nodes: [] };
    this.selection = null;
    this.emit('change');
    this.say(this.toolPrompt());
    return null;
  }

  toolPrompt() {
    if (!this.tool) return '';
    const { type, nodes } = this.tool;
    if (type !== 'face') return `${RULE_NAMES[type]} 규칙: ${STEPS[type][nodes.length]} 누르세요`;
    return nodes.length < 3
      ? `면 만들기: 노드를 차례로 누르세요(${nodes.length}개 고름)`
      : `면 만들기: 첫 노드나 [면 만들기]를 다시 누르면 완성합니다(${nodes.length}개 고름)`;
  }

  /** @param {number} id 고른 노드 */
  pickForTool(id) {
    const { tool } = this;
    if (!tool) return;
    if (tool.type === 'face' && tool.nodes.length >= 3 && id === tool.nodes[0]) {
      this.finishFace();
      return;
    }
    if (tool.nodes.includes(id)) {
      this.say('이미 고른 노드입니다. 다른 노드를 누르세요', false);
      return;
    }
    this.tool = { ...tool, nodes: [...tool.nodes, id] };
    if (tool.type !== 'face' && this.tool.nodes.length === 3) {
      const { type, nodes } = this.tool;
      this.tool = null;
      if (!this.addRule(type, /** @type {[number,number,number]} */ (nodes)).ok) this.emit('change');
      return;
    }
    this.emit('change');
    this.say(this.toolPrompt());
  }

  finishFace() {
    const { nodes } = this.tool;
    if (nodes.length < 3) {
      this.say('면을 만들려면 노드를 3개 이상 고르세요', false);
      return null;
    }
    this.tool = null;
    return this.makeFace(nodes);
  }

  cancelTool() {
    if (!this.tool) return null;
    this.tool = null;
    this.emit('change');
    this.say('도구를 껐습니다');
    return null;
  }

  // ── 끌기(API-02) ──

  /**
   * @param {Item} item @param {{x:number,y:number}} point 객체 좌표
   * @param {{tempFixed?:number[], maxSteps?:number, maxMs?:number}} [options]
   * @returns {boolean} 끌 수 있으면 true
   */
  dragStart(item, point, options = {}) {
    if (this.session) this.dragEnd();
    const before = this.capture();
    const session = new DragSession(this.scene, item, point, { ...this.mode, ...options });
    this.selection = item;
    this.emit('change');
    if (session.blocked) {
      this.say(session.blocked, false);
      return false;
    }
    this.session = session;
    this.beforeDrag = before;
    return true;
  }

  /** @returns {import('./solver.js').Result|null} */
  dragMove(point) {
    if (!this.session || this.session.blocked) return null;
    const result = this.session.move(point);
    this.emit('change');
    return result;
  }

  /** 끄는 동안 다른 손가락이 누르고 있는 요소를 임시로 고정한다(INP-09). @param {Item[]} items */
  holdItems(items) { this.session?.setOptions({ tempFixed: this.nodesOf(items) }); }

  /** 요소에 속한 노드 @param {Item[]} items */
  nodesOf(items) { return items.flatMap((i) => itemNodes(this.scene, i)); }

  dragEnd() {
    if (!this.session) return;
    this.session.end();
    this.session = null;
    if (JSON.stringify(this.beforeDrag.scene) !== JSON.stringify(this.scene)) this.history.push(this.beforeDrag);
    this.beforeDrag = null;
    this.emit('change');
  }

  // ── 파일 ──

  /** 다른 객체로 바꾼다. 기록과 선택은 비운다. @param {Scene} scene */
  load(scene) {
    this.scene = scene;
    this.session = null;
    this.beforeDrag = null;
    this.selection = null;
    this.tool = null;
    this.added = 0;
    this.history.clear();
    this.saved = serialize(scene);
    this.emit('change');
  }

  /** 파일을 연다. 잘못된 파일이면 현재 객체를 그대로 둔다(UI-07). @returns {boolean} */
  open(text) {
    const result = parse(text);
    if (!result.ok) {
      this.say(`파일을 열 수 없습니다. ${result.reason}`, false);
      return false;
    }
    this.load(result.scene);
    this.say('파일을 열었습니다');
    return true;
  }

  serialize() { return serialize(this.scene); }

  /** 지금 내용을 저장한 것으로 본다. */
  markSaved() {
    this.saved = this.serialize();
    this.emit('change');
  }

  get modified() { return this.serialize() !== this.saved; }
}
