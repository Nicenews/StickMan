/**
 * 포즈 읽기와 적용(API-03). 좌표, 기준 길이, 원의 크기, 규칙 값을 다룬다.
 * 색이나 연결은 포함하지 않으므로, 같은 구조의 객체에만 적용할 수 있다.
 *
 * @typedef {{nodes:[number,number,number][], links:[number,number][],
 *   circles:[number,number,number][], rules:[number,number][]}} Pose
 *   노드는 [ID, x, y], 링크는 [ID, 길이], 원은 [ID, 가로, 세로], 규칙은 [ID, 값]이다.
 */

/** @param {import('./model.js').Scene} scene @returns {Pose} */
export function readPose(scene) {
  return {
    nodes: scene.nodes.map((n) => [n.id, n.x, n.y]),
    links: scene.links.map((l) => [l.id, l.length]),
    circles: scene.circles.map((c) => [c.id, c.width, c.height]),
    rules: scene.rules.map((r) => [r.id, r.value]),
  };
}

const KEYS = { nodes: ['x', 'y'], links: ['length'], circles: ['width', 'height'], rules: ['value'] };

/**
 * 포즈를 적용한다. 요소가 맞지 않거나 숫자가 아니면 장면을 그대로 둔다.
 * @param {import('./model.js').Scene} scene @param {Pose} pose
 * @returns {{ok:boolean, message:string, item:null}}
 */
export function applyPose(scene, pose) {
  const bad = (message) => ({ ok: false, message, item: null });
  for (const [list, keys] of Object.entries(KEYS)) {
    const rows = pose?.[list];
    if (!Array.isArray(rows) || rows.length !== scene[list].length) return bad('이 객체의 포즈가 아닙니다');
    const ids = new Set(scene[list].map((e) => e.id));
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== keys.length + 1 || !ids.delete(row[0])) return bad('이 객체의 포즈가 아닙니다');
      if (!row.every(Number.isFinite)) return bad('포즈에 숫자가 아닌 값이 있습니다');
    }
  }
  for (const [list, keys] of Object.entries(KEYS)) {
    const rows = new Map(pose[list].map(([id, ...values]) => [id, values]));
    for (const element of scene[list]) keys.forEach((key, i) => { element[key] = rows.get(element.id)[i]; });
  }
  for (const l of scene.links) l.maxLength = Math.max(l.maxLength, l.length);
  for (const c of scene.circles) {
    c.maxWidth = Math.max(c.maxWidth, c.width);
    c.maxHeight = Math.max(c.maxHeight, c.height);
  }
  return { ok: true, message: '포즈를 적용했습니다', item: null };
}
