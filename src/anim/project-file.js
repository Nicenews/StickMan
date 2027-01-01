/** 프로젝트 파일의 저장과 열기 전 검사(ANI-07). 아는 속성만 읽어 새 프로젝트를 만든다. */
import { ANIM } from '../config.js';
import {
  choice, fail, flag, Invalid, LIMIT, list, number, parse, serialize,
} from '../core/file.js';
import { isPicture } from './commands.js';
import { createProject, readState, sceneOf } from './project.js';

export const PROJECT_FORMAT = 'stman3-animation';
export const PROJECT_VERSION = 1;

/** @param {import('./project.js').Project} p */
export function serializeProject(p) {
  const { name, nextId, width, height, fps, color, library, images, layers } = p;
  return JSON.stringify({
    format: PROJECT_FORMAT, version: PROJECT_VERSION, name, nextId, width, height, fps, color,
    library: library.map((s) => ({ id: s.id, name: s.name, object: JSON.parse(serialize(s.scene)) })), images, layers,
  });
}

/** @returns {{ok:true, project:import('./project.js').Project}|{ok:false, reason:string}} */
export function parseProject(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'JSON 파일이 아닙니다' };
  }
  try {
    return { ok: true, project: read(data) };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, reason: e.message };
    throw e;
  }
}

const word = (v, what) => (typeof v === 'string' ? v.slice(0, 100) : fail(`${what} 값이 올바르지 않습니다`));
const color = (v, what) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fail(`${what} 값이 올바르지 않습니다`));

function read(data) {
  if (data === null || typeof data !== 'object' || data.format !== PROJECT_FORMAT) fail('Stman3 애니메이션 파일이 아닙니다');
  if (data.version !== PROJECT_VERSION) fail(`지원하지 않는 형식 버전입니다(${String(data.version).slice(0, 20)})`);
  const used = new Set();
  const id = (v, what) => {
    if (!Number.isInteger(v) || v < 1 || v > LIMIT * 1000 || used.has(v)) fail(`${what}의 번호가 없거나 겹칩니다`);
    used.add(v);
    return v;
  };
  const p = createProject(word(data.name, '이름'));
  p.width = Math.round(number(data.width, '화면 가로', ANIM.minSize, ANIM.maxSize));
  p.height = Math.round(number(data.height, '화면 세로', ANIM.minSize, ANIM.maxSize));
  p.fps = Math.round(number(data.fps, '초당 프레임', 1, ANIM.maxFps));
  p.color = color(data.color, '바탕색');

  for (const s of list(data.library, '라이브러리')) {
    const what = `원본 ${id(s?.id, '원본')}`;
    const result = parse(JSON.stringify(s.object ?? null));
    if (!result.ok) fail(`${what}: ${result.reason}`);
    if (!result.scene.nodes.length) fail(`${what}이(가) 비어 있습니다`);
    p.library.push({ id: s.id, name: word(s.name, `${what} 이름`), scene: result.scene });
  }
  for (const i of list(data.images, '이미지')) {
    const what = `이미지 ${id(i?.id, '이미지')}`;
    if (!isPicture(i.data)) fail(`${what}이(가) 올바르지 않거나 너무 큽니다`);
    p.images.push({ id: i.id, data: i.data });
  }
  for (const l of list(data.layers, '레이어')) {
    const what = `레이어 ${id(l?.id, '레이어')}`;
    const common = {
      id: l.id, kind: choice(l.kind, ['background', 'object'], `${what} 종류`), name: word(l.name, `${what} 이름`), visible: flag(l.visible, `${what} 보이기`),
      locked: flag(l.locked, `${what} 잠금`), opacity: number(l.opacity, `${what} 불투명도`, 0, 1),
    };
    if (common.kind === 'background') {
      if (l.image !== null && !p.images.some((i) => i.id === l.image)) fail(`${what}의 이미지가 없습니다`);
      p.layers.push({
        ...common, color: l.color === '' ? '' : color(l.color, `${what} 색`), image: l.image,
        fit: choice(l.fit, ['cover', 'contain', 'stretch'], `${what} 맞춤`),
      });
    } else {
      p.layers.push({ ...common, objects: list(l.objects, `${what} 오브젝트`).map((o) => readObject(p, o, id)) });
    }
  }
  p.nextId = Math.max(number(data.nextId, '다음 번호', 1, LIMIT * 1001), ...[...used].map((v) => v + 1));
  return p;
}

function readObject(p, o, id) {
  const what = `오브젝트 ${id(o?.id, '오브젝트')}`;
  const source = p.library.find((s) => s.id === o.source)?.scene ?? fail(`${what}의 원본이 없습니다`);
  const ids = (v, all) => list(v, `${what} 고정`).map((n) => (all.some((e) => e.id === n) ? n : fail(`${what}의 고정이 올바르지 않습니다`)));
  const object = {
    id: o.id, source: o.source, name: word(o.name, `${what} 이름`),
    x: number(o.x, `${what} 위치`), y: number(o.y, `${what} 위치`),
    rotation: number(o.rotation, `${what} 회전`, -Math.PI - 1e-9, Math.PI + 1e-9),
    scale: number(o.scale, `${what} 크기`, ANIM.minScale, ANIM.maxScale),
    flip: flag(o.flip, `${what} 반전`), visible: flag(o.visible, `${what} 보이기`), locked: flag(o.locked, `${what} 잠금`),
    pose: o.pose, fixed: ids(o.fixed, source.nodes.filter((n) => !n.internal)),
    lockedRules: ids(o.lockedRules, source.rules.filter((r) => r.type === 'slider')),
  };
  return { ...object, ...checkedState(p, object, source, what) };
}

/** 포즈를 원본에 입혀 객체 파일과 같은 검사를 한다. 길이는 원본의 최대 길이를 넘을 수 없다. */
function checkedState(p, object, source, what) {
  let scene;
  try {
    scene = sceneOf(p, object);
  } catch {
    return fail(`${what}의 포즈가 원본과 맞지 않습니다`);
  }
  const result = parse(serialize(scene));
  if (!result.ok) return fail(`${what}: ${result.reason}`);
  const over = scene.links.some((l, i) => l.maxLength > source.links[i].maxLength + 0.01)
    || scene.circles.some((c, i) => c.maxWidth > source.circles[i].maxWidth + 0.01 || c.maxHeight > source.circles[i].maxHeight + 0.01);
  return over ? fail(`${what}의 길이가 최대 길이를 넘습니다`) : readState(scene);
}
