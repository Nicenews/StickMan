/** 애니메이터 1단계의 자동 검사(명세서 11.2~11.3) */
import { Animator } from '../src/anim/animator.js';
import { allObjects, createProject, findObject, stageScene, toLocal, toStage } from '../src/anim/project.js';
import { parseProject } from '../src/anim/project-file.js';
import { History } from '../src/core/history.js';
import { getNode } from '../src/core/model.js';
import { stickman, truss } from '../src/models.js';
import { checkScene, close, ok, random } from './solver-cases.js';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const names = stickman().names;

function open() {
  const a = new Animator();
  const messages = [];
  a.on('message', (m) => messages.push(m));
  a.addSource(stickman().scene, '스틱맨');
  a.addSource(truss().scene, '트러스');
  const [man, frame] = a.project.library.map((s) => s.id);
  return { a, man, frame, messages };
}

const obj = (a, id) => findObject(a.project, id).object;
const shown = (a, id) => stageScene(a.scene(obj(a, id)), obj(a, id));
const put = (a, source, x = 400, y = 300) => a.place(source, { x, y }).item.id;

function drag(a, item, from, to) {
  if (!a.dragStart(item, from)) return false;
  for (let i = 1; i <= 10; i++) a.dragMove({ x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 });
  a.dragEnd();
  return true;
}

function pull(a, id, node, dx, dy) {
  const p = getNode(shown(a, id), node);
  return drag(a, { kind: 'node', id: node, object: id }, { x: p.x, y: p.y }, { x: p.x + dx, y: p.y + dy });
}

const CASE = (name, run) => ({ group: '애니메이터', name, run });

export const CASES = [
  CASE('오브젝트를 놓으면 한가운데가 그 자리에 온다', () => {
    const { a, man } = open();
    const id = put(a, man, 500, 200);
    const xs = shown(a, id).nodes.map((n) => n.x);
    close((Math.min(...xs) + Math.max(...xs)) / 2, 500, '가운데 X', 1e-6);
    ok(a.project.layers.length === 1 && a.selection.id === id, '레이어를 만들고 새 오브젝트를 골라야 함');
    ok(obj(a, put(a, man, 500, 200)).x > obj(a, id).x + 10, '같은 자리에 놓으면 옆으로 옮겨야 함');
  }),
  CASE('화면 좌표와 오브젝트 좌표가 서로 되돌아온다', () => {
    for (const flip of [false, true]) {
      const t = { x: 30, y: -20, rotation: 1.1, scale: 2.5, flip };
      const p = toLocal(t)(toStage(t)({ x: 7, y: 13 }));
      close(p.x, 7, 'X', 1e-9);
      close(p.y, 13, 'Y', 1e-9);
    }
  }),
  CASE('돌리고 뒤집고 키운 오브젝트도 끄는 쪽으로 관절이 온다', () => {
    const { a, man } = open();
    const id = put(a, man);
    a.setObject(id, { rotation: 0.8, scale: 1.7, flip: true });
    const before = getNode(shown(a, id), names.handR);
    const from = { x: before.x, y: before.y };
    pull(a, id, names.handR, 25, -18);
    const after = getNode(shown(a, id), names.handR);
    close(after.x, from.x + 25, 'X', 0.2);
    close(after.y, from.y - 18, 'Y', 0.2);
    checkScene(a.scene(obj(a, id)));
  }),
  CASE('기준점이 움직여도 놓을 때 화면의 모습이 튀지 않는다(ANI-04)', () => {
    const { a, man } = open();
    const id = put(a, man);
    a.setObject(id, { rotation: -0.5, scale: 0.6, flip: true });
    const p = getNode(shown(a, id), names.footL);
    const from = { x: p.x, y: p.y };
    a.dragStart({ kind: 'node', id: names.footL, object: id }, from);
    a.dragMove({ x: from.x - 30, y: from.y - 15 });
    const live = a.placed(obj(a, id));
    const seen = stageScene(a.scene(live), live).nodes.map((n) => [n.x, n.y]);
    a.dragEnd();
    shown(a, id).nodes.forEach((n, i) => {
      close(n.x, seen[i][0], 'X', 1e-6);
      close(n.y, seen[i][1], 'Y', 1e-6);
    });
    const base = getNode(a.scene(obj(a, id)), names.footL);
    ok(base.x === 0 && base.y === 0, '기준점은 (0, 0)에 저장해야 함');
  }),
  CASE('같은 원본을 여러 번 놓아도 포즈가 따로 바뀐다', () => {
    const { a, man } = open();
    const one = put(a, man);
    const two = put(a, man, 700);
    const keep = JSON.stringify(obj(a, one));
    const source = JSON.stringify(a.project.library[0]);
    pull(a, two, names.handL, -20, -40);
    ok(JSON.stringify(obj(a, one)) === keep, '다른 오브젝트가 바뀌면 안 됨');
    ok(JSON.stringify(a.project.library[0]) === source, '원본이 바뀌면 안 됨');
    a.resetPose(two);
    ok(JSON.stringify(obj(a, two).pose) === JSON.stringify(obj(a, one).pose), '원래 포즈로 돌아와야 함');
  }),
  CASE('배치: 옮기기, 돌리기, 크기는 기준점을 중심으로 한다', () => {
    const { a, man } = open();
    const id = put(a, man);
    const { x, y } = obj(a, id);
    drag(a, { kind: 'object', id, object: id }, { x: 0, y: 0 }, { x: 12, y: -7 });
    close(obj(a, id).x, x + 12, 'X', 1e-9);
    close(obj(a, id).y, y - 7, 'Y', 1e-9);
    const c = obj(a, id);
    drag(a, { kind: 'handle', id: 'rotate', object: id }, { x: c.x, y: c.y - 100 }, { x: c.x + 100, y: c.y });
    close(obj(a, id).rotation, Math.PI / 2, '회전', 1e-9);
    drag(a, { kind: 'handle', id: 'scale', object: id }, { x: c.x + 50, y: c.y }, { x: c.x + 100, y: c.y });
    close(obj(a, id).scale, 2, '크기', 1e-9);
    close(obj(a, id).x, c.x, '기준점 X', 1e-9);
  }),
  CASE('잠그면 바꿀 수 없고, 풀면 바꿀 수 있다', () => {
    const { a, man, messages } = open();
    const id = put(a, man);
    const layer = a.project.layers[0].id;
    for (const lock of [(v) => a.setObject(id, { locked: v }), (v) => a.setLayer(layer, { locked: v })]) {
      lock(true);
      const project = a.project;
      ok(!pull(a, id, names.handL, 10, 10), '끌 수 없어야 함');
      for (const r of [a.setObject(id, { x: 1 }), a.remove({ kind: 'object', id }), a.resetPose(id)]) ok(!r.ok, '거부해야 함');
      ok(a.project === project && !messages.at(-1).ok, '그대로 두고 알려야 함');
      lock(false);
      ok(pull(a, id, names.handL, 10, 10), '풀면 끌 수 있어야 함');
    }
  }),
  CASE('고정한 노드와 길이는 오브젝트마다 지킨다', () => {
    const { a, man } = open();
    const id = put(a, man);
    a.toggleFixed({ kind: 'node', id: names.footL, object: id });
    a.toggleFixed({ kind: 'node', id: names.shoulder, object: id });
    ok(obj(a, id).fixed.length === 1 && obj(a, id).lockedRules.length === 1, '고정과 슬라이더 잠금을 따로 저장해야 함');
    const foot = getNode(shown(a, id), names.footL);
    pull(a, id, names.neck, 60, 20);
    const now = getNode(shown(a, id), names.footL);
    close(Math.hypot(now.x - foot.x, now.y - foot.y), 0, '고정한 발', 1e-6);
    checkScene(a.scene(obj(a, id)));
  }),
  CASE('레이어 순서, 배경 위치, 다른 레이어로 옮기기', () => {
    const { a, man } = open();
    const id = put(a, man);
    const first = a.project.layers[0].id;
    const second = a.addLayer().item.id;
    const sky = a.addBackground().item.id;
    const hill = a.addBackground().item.id;
    const order = () => a.project.layers.map((l) => l.id).join();
    ok(order() === [sky, hill, first, second].join(), `뒤에서 앞 순서: ${order()}`);
    a.sendToLayer(id, second);
    ok(findObject(a.project, id).layer.id === second, '옮겨야 함');
    ok(!a.sendToLayer(id, sky).ok, '배경에는 놓을 수 없어야 함');
    ok(a.move({ kind: 'layer', id: first }, 1).ok && !a.move({ kind: 'layer', id: first }, 1).ok, '맨 앞에서는 거부해야 함');
  }),
  CASE('쓰고 있는 원본은 뺄 수 없고, 안 쓰는 이미지는 저절로 지운다', () => {
    const { a, man } = open();
    const id = put(a, man);
    ok(!a.removeSource(man).ok, '거부해야 함');
    a.remove({ kind: 'object', id });
    ok(a.removeSource(man).ok, '뺄 수 있어야 함');
    const sky = a.addBackground().item.id;
    a.setLayerImage(sky, PNG);
    a.setLayerImage(sky, PNG);
    ok(a.project.images.length === 1, '바꾼 이미지는 지워야 함');
    ok(!a.setLayerImage(sky, 'https://example.com/a.png').ok, '주소는 거부해야 함');
    a.remove({ kind: 'layer', id: sky });
    ok(a.project.images.length === 0, '레이어와 함께 지워야 함');
    a.undo();
    ok(a.project.images.length === 1, '되돌리면 돌아와야 함');
  }),
  CASE('저장하고 열면 같고, 저장 표시는 되돌리기를 따른다', () => {
    const { a, man, frame } = open();
    const id = put(a, man);
    a.setObject(id, { rotation: 2, scale: 0.4, flip: true });
    pull(a, id, names.elbowL, 15, -20);
    put(a, frame, 100, 100);
    a.setLayerImage(a.addBackground().item.id, PNG);
    a.markSaved();
    a.setProject({ width: 640 });
    ok(a.modified, '바뀐 것으로 보여야 함');
    a.undo();
    ok(!a.modified, '되돌리면 저장한 상태여야 함');
    const text = a.serialize();
    const b = new Animator();
    ok(b.open(text), '열려야 함');
    ok(b.serialize() === text, '저장과 열기를 거쳐도 같아야 함');
  }),
  CASE('잘못된 프로젝트 파일은 거부하고 지금 프로젝트를 지킨다', () => {
    const { a, man } = open();
    put(a, man);
    const good = a.serialize();
    const spoil = (change) => {
      const data = JSON.parse(good);
      change(data, data.layers[0].objects[0]);
      return JSON.stringify(data);
    };
    const bad = {
      '다른 형식': spoil((d) => { d.format = 'x'; }),
      '없는 원본': spoil((d, o) => { o.source = 999; }),
      '겹친 번호': spoil((d, o) => { o.id = d.layers[0].id; }),
      '길이가 안 맞는 포즈': spoil((d, o) => { o.pose.nodes[0][1] += 50; }),
      '빠진 포즈': spoil((d, o) => { delete o.pose; }),
      '없는 고정 노드': spoil((d, o) => { o.fixed = [12345]; }),
      '최대 길이보다 긴 링크': spoil((d, o) => {
        const [link] = d.library[0].object.links;
        link.maxLength = link.length;
        const at = (id) => o.pose.nodes.find((n) => n[0] === id);
        o.pose.links[0][1] += 9;
        at(link.b)[2] += 9;
      }),
      '0배 크기': spoil((d, o) => { o.scale = 0; }),
      '바깥 이미지': spoil((d) => { d.images.push({ id: 900, data: 'https://example.com/a.png' }); }),
      '목록 없음': spoil((d) => { delete d.layers; }),
      '빈 값': 'null',
      '깨진 JSON': good.slice(0, 50),
    };
    const { project } = a;
    for (const [name, text] of Object.entries(bad)) ok(!a.open(text) && a.project === project, `${name}: 거부해야 함`);
    ok(parseProject(good).ok, '고치지 않은 파일은 열려야 함');
  }),
  CASE('무작위 편집 뒤에도 되돌리기와 저장이 맞는다', () => {
    const rand = random(Number(globalThis.process?.env?.SEED ?? 31));
    const pick = (list) => list[Math.floor(rand() * list.length)];
    const { a, man, frame } = open();
    put(a, man);
    a.history = new History(1000);
    const start = a.serialize();
    let changes = 0;
    for (let i = 0; i < 400; i++) {
      const before = a.project;
      const o = pick(allObjects(a.project));
      const l = pick(a.project.layers);
      const item = o && rand() < 0.7 ? { kind: 'object', id: o.id } : { kind: 'layer', id: l?.id };
      const acts = [
        () => put(a, pick([man, frame]), rand() * 900, rand() * 600), () => a.addLayer(), () => a.addBackground(), () => a.undo(), () => a.redo(),
        ...(o ? [
          () => pull(a, o.id, pick(shown(a, o.id).nodes.filter((n) => !n.internal)).id, rand() * 160 - 80, rand() * 160 - 80),
          () => pull(a, o.id, pick(shown(a, o.id).nodes.filter((n) => !n.internal)).id, rand() * 160 - 80, rand() * 160 - 80),
          () => a.setObject(o.id, { rotation: rand() * 6 - 3, scale: rand() * 3 + 0.2, flip: rand() < 0.5 }),
          () => a.toggleFixed({ kind: 'node', id: pick(shown(a, o.id).nodes.filter((n) => !n.internal)).id, object: o.id }),
          () => a.sendToLayer(o.id, l.id), () => a.resetPose(o.id), () => a.setLengthChange(!a.lengthChange),
          () => a.setObject(o.id, { locked: rand() < 0.2 }),
        ] : []),
        ...(l && a.project.layers.length > 1 ? [() => a.move(item, pick([1, -1])), () => rand() < 0.3 && a.remove(item)] : []),
      ];
      pick(acts)();
      if (a.project !== before) changes++;
      if (i % 20 === 0) {
        const text = a.serialize();
        const result = parseProject(text);
        ok(result.ok, `${i}번째: ${result.ok ? '' : result.reason}`);
      }
    }
    while (a.redo());
    const end = a.serialize();
    while (a.undo());
    ok(a.serialize() === start, '모두 되돌리면 처음과 같아야 함');
    while (a.redo());
    ok(a.serialize() === end, '모두 다시 실행하면 끝과 같아야 함');
    return `바뀐 명령 ${changes}번`;
  }),
  CASE('빈 프로젝트도 저장하고 연다', () => {
    const a = new Animator(createProject('빈 것'));
    ok(a.open(a.serialize()) && a.project.name === '빈 것', '열려야 함');
  }),
];
