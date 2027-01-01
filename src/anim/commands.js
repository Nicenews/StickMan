/**
 * 프로젝트 편집 명령(명세서 11.2~11.3). draftOf로 만든 사본을 고치고 결과를 돌려준다.
 *
 * @typedef {import('./project.js').Project} Project
 * @typedef {{kind:'layer'|'object', id:number}} Pick
 * @typedef {{ok:boolean, message:string, item:Pick|null}} Outcome item은 명령 뒤에 고를 대상이다
 */
import { ANIM } from '../config.js';
import { done, refuse } from '../core/elements.js';
import {
  allObjects, clampScale, findLayer, findObject, findSource, readState, wrapAngle,
} from './project.js';

const ofLayer = (id) => ({ kind: /** @type {const} */ ('layer'), id });
const ofObject = (id) => ({ kind: /** @type {const} */ ('object'), id });
const cleanName = (v) => String(v).trim().slice(0, 100);
const isColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/** 이름이 겹치지 않게 번호를 붙인다. */
function freshName(base, used) {
  const names = new Set(used);
  for (let i = 1; ; i++) if (!names.has(`${base} ${i}`)) return `${base} ${i}`;
}

// ── 프로젝트와 원본 ──

const PROJECT = {
  name: cleanName,
  width: (v) => (Number.isFinite(v) ? Math.round(Math.min(ANIM.maxSize, Math.max(ANIM.minSize, v))) : null),
  height: (v) => (Number.isFinite(v) ? Math.round(Math.min(ANIM.maxSize, Math.max(ANIM.minSize, v))) : null),
  fps: (v) => (Number.isFinite(v) ? Math.round(Math.min(ANIM.maxFps, Math.max(1, v))) : null),
  color: (v) => (isColor(v) ? v : null),
};

const LAYER = {
  name: cleanName,
  visible: Boolean,
  locked: Boolean,
  opacity: (v) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null),
  color: (v) => (v === '' || isColor(v) ? v : null),
  fit: (v) => (['cover', 'contain', 'stretch'].includes(v) ? v : null),
};

const OBJECT = {
  name: cleanName,
  visible: Boolean,
  locked: Boolean,
  x: (v) => (Number.isFinite(v) && Math.abs(v) < 1e6 ? v : null),
  y: (v) => (Number.isFinite(v) && Math.abs(v) < 1e6 ? v : null),
  rotation: (v) => (Number.isFinite(v) ? wrapAngle(v) : null),
  scale: (v) => (Number.isFinite(v) ? clampScale(v) : null),
  flip: Boolean,
};
/** 잠근 오브젝트에서도 바꿀 수 있는 것 */
const ALWAYS = ['name', 'visible', 'locked'];

function assign(target, patch, rules) {
  for (const [key, value] of Object.entries(patch)) {
    const next = Object.hasOwn(rules, key) && Object.hasOwn(target, key) ? rules[key](value) : null;
    if (next === null) return false;
    target[key] = next;
  }
  return true;
}

export function setProject(p, patch) {
  return assign(p, patch, PROJECT) ? done('') : refuse('값이 올바르지 않습니다');
}

/** 원본을 라이브러리에 넣는다. @param {import('../core/model.js').Scene} scene */
export function addSource(p, scene, name) {
  if (!scene.nodes.length) return { ...refuse('빈 오브젝트는 넣을 수 없습니다'), id: null };
  const base = cleanName(name || scene.name) || '오브젝트';
  const id = p.nextId++;
  const taken = p.library.map((s) => s.name);
  p.library.push({ id, name: taken.includes(base) ? freshName(base, taken) : base, scene });
  return { ...done('오브젝트를 라이브러리에 넣었습니다'), id };
}

export function removeSource(p, id) {
  const count = allObjects(p).filter((o) => o.source === id).length;
  if (count) return refuse(`화면에서 ${count}개를 쓰고 있어 라이브러리에서 뺄 수 없습니다`);
  p.library = p.library.filter((s) => s.id !== id);
  return done('라이브러리에서 뺐습니다');
}

// ── 레이어 ──

export function addObjectLayer(p, above = null) {
  const id = p.nextId++;
  const at = p.layers.findIndex((l) => l.id === above);
  const layer = { id, kind: 'object', name: freshName('레이어', p.layers.map((l) => l.name)), visible: true, locked: false, opacity: 1, objects: [] };
  p.layers.splice(at < 0 ? p.layers.length : at + 1, 0, layer);
  return done('오브젝트 레이어를 추가했습니다', ofLayer(id));
}

/** 배경 레이어는 이미 있는 배경의 바로 앞, 없으면 맨 뒤에 놓는다. 첫 배경에만 색을 채운다. */
export function addBackgroundLayer(p) {
  const id = p.nextId++;
  const last = p.layers.findLastIndex((l) => l.kind === 'background');
  p.layers.splice(last + 1, 0, {
    id, kind: 'background', name: freshName('배경', p.layers.map((l) => l.name)), visible: true, locked: false, opacity: 1,
    color: last < 0 ? '#cfe3f5' : '', image: null, fit: 'cover',
  });
  return done(last < 0 ? '배경 레이어를 추가했습니다' : '투명한 배경 레이어를 추가했습니다. 오른쪽에서 이미지나 색을 고르세요', ofLayer(id));
}

export function setLayer(p, id, patch) {
  return assign(findLayer(p, id), patch, LAYER) ? done('', ofLayer(id)) : refuse('값이 올바르지 않습니다');
}

/** 배경 이미지를 바꾼다. data가 null이면 뺀다. */
export function setLayerImage(p, id, data) {
  const layer = findLayer(p, id);
  if (layer?.kind !== 'background') return refuse('배경 레이어를 고르세요');
  if (data !== null && !isPicture(data)) return refuse('이미지가 올바르지 않거나 너무 큽니다');
  layer.image = data === null ? null : p.nextId++;
  if (data !== null) p.images.push({ id: layer.image, data });
  dropImages(p);
  return done(data === null ? '이미지를 뺐습니다' : '배경 이미지를 넣었습니다', ofLayer(id));
}

export const isPicture = (data) => typeof data === 'string' && data.length <= ANIM.imageChars
  && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(data);

function dropImages(p) {
  const used = new Set(p.layers.map((l) => (l.kind === 'background' ? l.image : null)));
  p.images = p.images.filter((i) => used.has(i.id));
}

/** 앞(+1)이나 뒤(-1)로 한 칸 옮긴다. */
function shift(list, index, step) {
  const to = index + step;
  if (to < 0 || to >= list.length) return false;
  [list[index], list[to]] = [list[to], list[index]];
  return true;
}

const edge = (step) => refuse(step > 0 ? '이미 맨 앞에 있습니다' : '이미 맨 뒤에 있습니다');

export function moveLayer(p, id, step) {
  return shift(p.layers, p.layers.findIndex((l) => l.id === id), step) ? done('레이어 순서를 바꿨습니다', ofLayer(id)) : edge(step);
}

export function removeLayer(p, id) {
  const layer = findLayer(p, id);
  if (layer.locked) return refuse('잠긴 레이어입니다. 잠금을 먼저 푸세요');
  p.layers = p.layers.filter((l) => l !== layer);
  dropImages(p);
  const count = layer.kind === 'object' ? layer.objects.length : 0;
  return done(count ? `레이어와 오브젝트 ${count}개를 지웠습니다` : '레이어를 지웠습니다');
}

// ── 오브젝트 ──

/** 오브젝트를 놓을 레이어: 고른 레이어, 아니면 가장 앞의 오브젝트 레이어. 없으면 만든다. */
function layerFor(p, selection) {
  const chosen = selection?.kind === 'object' ? findObject(p, selection.id)?.layer : findLayer(p, selection?.id);
  if (chosen?.kind === 'object') return chosen;
  const top = p.layers.findLast((l) => l.kind === 'object' && !l.locked);
  return top ?? findLayer(p, addObjectLayer(p).item.id);
}

/** 원본을 화면에 놓는다. 오브젝트의 한가운데가 center에 온다. */
export function placeObject(p, sourceId, center, selection = null) {
  const source = findSource(p, sourceId);
  if (!source) return refuse('라이브러리에 없는 오브젝트입니다');
  const layer = layerFor(p, selection);
  if (layer.locked) return refuse('잠긴 레이어입니다. 잠금을 풀거나 다른 레이어를 고르세요');
  const state = readState(source.scene);
  const middle = (axis) => {
    const values = state.pose.nodes.map((n) => n[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  // 이미 같은 자리에 있으면 겹쳐 안 보이지 않게 옆으로 옮겨 놓는다.
  const y = center.y - middle(2);
  let x = center.x - middle(1);
  while (allObjects(p).some((o) => Math.hypot(o.x - x, o.y - y) < 1)) x += ANIM.copyShift;
  const id = p.nextId++;
  layer.objects.push({
    id, source: sourceId, name: freshName(source.name, allObjects(p).map((o) => o.name)),
    x, y, rotation: 0, scale: 1, flip: false, visible: true, locked: false, ...state,
  });
  return done(`${layer.name}에 놓았습니다`, ofObject(id));
}

const closed = ({ object, layer }) => (object.locked || layer.locked ? refuse('잠긴 오브젝트입니다. 잠금을 먼저 푸세요') : null);

export function setObject(p, id, patch) {
  const found = findObject(p, id);
  if (!Object.keys(patch).every((k) => ALWAYS.includes(k)) && closed(found)) return closed(found);
  return assign(found.object, patch, OBJECT) ? done('', ofObject(id)) : refuse('값이 올바르지 않습니다');
}

/** 포즈와 배치를 함께 바꾼다. @param {ReturnType<typeof readState>} state */
export function setState(p, id, state, at, message = '') {
  const found = findObject(p, id);
  if (closed(found)) return closed(found);
  Object.assign(found.object, state, at);
  return done(message, ofObject(id));
}

export function resetPose(p, id) {
  const { object } = findObject(p, id);
  return setState(p, id, readState(findSource(p, object.source).scene), {}, '원래 포즈로 되돌렸습니다');
}

export function duplicateObject(p, id) {
  const { object, layer } = findObject(p, id);
  if (layer.locked) return refuse('잠긴 레이어입니다. 잠금을 먼저 푸세요');
  const copy = {
    ...object, id: p.nextId++, locked: false, x: object.x + ANIM.copyShift, y: object.y,
    name: freshName(findSource(p, object.source).name, allObjects(p).map((o) => o.name)),
  };
  layer.objects.splice(layer.objects.indexOf(object) + 1, 0, copy);
  return done('복제했습니다', ofObject(copy.id));
}

export function removeObject(p, id) {
  const found = findObject(p, id);
  if (closed(found)) return closed(found);
  found.layer.objects = found.layer.objects.filter((o) => o !== found.object);
  return done('오브젝트를 지웠습니다', ofLayer(found.layer.id));
}

/** 레이어 안에서 앞뒤 순서를 바꾼다. */
export function moveObject(p, id, step) {
  const { object, layer } = findObject(p, id);
  return shift(layer.objects, layer.objects.indexOf(object), step) ? done('앞뒤 순서를 바꿨습니다', ofObject(id)) : edge(step);
}

/** 다른 레이어의 맨 앞으로 옮긴다. */
export function sendToLayer(p, id, layerId) {
  const found = findObject(p, id);
  const to = findLayer(p, layerId);
  if (to?.kind !== 'object') return refuse('오브젝트 레이어로만 옮길 수 있습니다');
  if (closed(found) || to.locked) return refuse('잠긴 레이어나 오브젝트는 옮길 수 없습니다');
  if (to === found.layer) return done('', ofObject(id));
  found.layer.objects = found.layer.objects.filter((o) => o !== found.object);
  to.objects.push(found.object);
  return done(`${to.name}(으)로 옮겼습니다`, ofObject(id));
}
