/**
 * 되돌리기 기록(EDT-11). 상태를 통째로 쌓는다.
 * 같은 메서드를 가진 다른 기록 방식으로 바꿔 에디터에 넘길 수 있다(API-06).
 *
 * @template T
 */
export class History {
  /** @param {number} limit */
  constructor(limit) {
    this.limit = limit;
    /** @type {T[]} */
    this.past = [];
    /** @type {T[]} */
    this.future = [];
  }

  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }

  /** 바꾸기 전 상태를 기록한다. @param {T} state */
  push(state) {
    this.past.push(state);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }

  /** @param {T} current @returns {T|null} */
  undo(current) {
    if (!this.canUndo) return null;
    this.future.push(current);
    return this.past.pop();
  }

  /** @param {T} current @returns {T|null} */
  redo(current) {
    if (!this.canRedo) return null;
    this.past.push(current);
    return this.future.pop();
  }

  clear() {
    this.past = [];
    this.future = [];
  }
}
