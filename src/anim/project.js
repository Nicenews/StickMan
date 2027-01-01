/**
 * 애니메이션 프로젝트의 모델과 계산(명세서 11.2). 화면을 모른다.
 *
 * 되돌리기가 가볍도록 프로젝트는 고치지 않고 바꾼다. 명령은 draftOf로 만든 얕은 사본을 고치고,
 * 원본 장면(library의 scene), 포즈, 이미지는 여러 사본이 함께 쓰므로 통째로만 바꾼다(ANI-08).
 *
 * @typedef {import('../core/model.js').Scene} Scene
 * @typedef {import('../core/pose.js').Pose} Pose
 * @typedef {{x:number, y:number}} Point
 * @typedef {{id:number, name:string, scene:Scene}} Source 오브젝트의 원본
 * @typedef {{id:number, source:number, name:string, x:number, y:number, rotation:number, scale:number,
 *   flip:boolean, visible:boolean, locked:boolean, pose:Pose, fixed:number[], lockedRules:number[]}} Placed
 *   배치한 오브젝트. x, y는 기준점 노드의 화면 좌표이고 포즈의 좌표는 기준점이 (0, 0)이다(ANI-04).
 *   fixed는 고정한 노드, lockedRules는 잠근 슬라이더 규칙이다.
 * @typedef {{id:number, kind:'background', name:string, visible:boolean, locked:boolean, opacity:number,
 *   color:string, image:number|null, fit:'cover'|'contain'|'stretch'}} BackgroundLayer color가 빈 문자열이면 투명하다
 * @typedef {{id:number, kind:'object', name:string, visible:boolean, locked:boolean, opacity:number,
 *   objects:Placed[]}} ObjectLayer
 * @typedef {BackgroundLayer|ObjectLayer} Layer
 * @typedef {{id:number, data:string}} Picture data는 data: 주소
 * @typedef {{version:1, name:string, nextId:number, width:number, height:number, fps:number, color:string,
 *   library:Source[], images:Picture[], layers:Layer[]}} Project
 *   layers와 objects는 뒤에서 앞 순서다.
 */
import { ANIM } from '../config.js';
import { cloneScene, getNode } from '../core/model.js';
import { applyPose, readPose } from '../core/pose.js';

/** @returns {Project} */
export function createProject(name = '') {
  return {
    version: 1, name, nextId: 1, width: ANIM.width, height: ANIM.height, fps: ANIM.fps, color: '#ffffff',
    library: [], images: [], layers: [],
  };
}

/** 명령이 마음대로 고칠 수 있는 사본 @param {Project} p @returns {Project} */
export function draftOf(p) {
  return {
    ...p, library: p.library.map((s) => ({ ...s })), images: [...p.images],
    layers: p.layers.map((l) => (l.kind === 'object' ? { ...l, objects: l.objects.map((o) => ({ ...o })) } : { ...l })),
  };
}

export const findLayer = (p, id) => p.layers.find((l) => l.id === id) ?? null;
export const findSource = (p, id) => p.library.find((s) => s.id === id) ?? null;

/** 오브젝트와 그것이 놓인 레이어 @returns {{object:Placed, layer:ObjectLayer}|null} */
export function findObject(p, id) {
  for (const layer of p.layers) {
    const object = layer.kind === 'object' && layer.objects.find((o) => o.id === id);
    if (object) return { object, layer };
  }
  return null;
}

export const allObjects = (p) => p.layers.flatMap((l) => (l.kind === 'object' ? l.objects : []));

// ── 포즈 ──

/** 장면의 상태를 기준점이 (0, 0)인 포즈로 읽는다. @param {Scene} scene */
export function readState(scene) {
  const base = scene.baseNode === null ? { x: 0, y: 0 } : getNode(scene, scene.baseNode);
  const pose = readPose(scene);
  pose.nodes = pose.nodes.map(([id, x, y]) => [id, x - base.x, y - base.y]);
  return {
    pose, fixed: scene.nodes.filter((n) => n.fixed).map((n) => n.id),
    lockedRules: scene.rules.filter((r) => r.locked).map((r) => r.id),
  };
}

/** 원본에 포즈, 고정, 잠금을 입힌 새 장면. 좌표는 오브젝트 좌표다. @returns {Scene} */
export function sceneOf(p, object) {
  const scene = cloneScene(findSource(p, object.source).scene);
  const result = applyPose(scene, object.pose);
  if (!result.ok) throw new Error(result.message);
  for (const n of scene.nodes) n.fixed = object.fixed.includes(n.id);
  for (const r of scene.rules) r.locked = object.lockedRules.includes(r.id);
  return scene;
}

// ── 좌표 변환 ── 좌우 반전, 크기, 회전, 이동 순서로 적용한다.

/** 오브젝트 좌표 → 화면 좌표 @returns {(p:Point)=>Point} */
export function toStage({ x, y, rotation, scale, flip }) {
  const c = Math.cos(rotation) * scale;
  const s = Math.sin(rotation) * scale;
  const f = flip ? -1 : 1;
  return (p) => ({ x: x + c * f * p.x - s * p.y, y: y + s * f * p.x + c * p.y });
}

/** 화면 좌표 → 오브젝트 좌표 @returns {(p:Point)=>Point} */
export function toLocal({ x, y, rotation, scale, flip }) {
  const c = Math.cos(rotation) / scale;
  const s = Math.sin(rotation) / scale;
  const f = flip ? -1 : 1;
  return (p) => ({ x: f * (c * (p.x - x) + s * (p.y - y)), y: c * (p.y - y) - s * (p.x - x) });
}

/** 그리기와 집기에 쓰는 화면 좌표의 장면. 굵기도 배율을 따른다. @param {Scene} scene @returns {Scene} */
export function stageScene(scene, object) {
  const move = toStage(object);
  const { scale } = object;
  return {
    ...scene,
    nodes: scene.nodes.map((n) => ({ ...n, ...move(n) })),
    links: scene.links.map((l) => ({ ...l, width: l.width * scale })),
    circles: scene.circles.map((c) => ({ ...c, strokeWidth: c.strokeWidth * scale })),
  };
}

/** 오브젝트를 감싸는 상자의 네 꼭짓점(화면 좌표). 왼쪽 위부터 시계 방향이며 오브젝트와 함께 돈다. @returns {Point[]} */
export function boxOf(scene, object) {
  const xs = scene.nodes.map((n) => n.x);
  const ys = scene.nodes.map((n) => n.y);
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }].map(toStage(object));
}

/** 각도를 -180°~180°로 맞춘다(rad). */
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const clampScale = (s) => Math.min(ANIM.maxScale, Math.max(ANIM.minScale, s));
