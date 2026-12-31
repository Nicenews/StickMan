/** 에디터 명령의 자동 검사. 명세서 5·6장과 화면 없이 확인할 수 있는 인수 기준을 다룬다. */
import { EDIT, SOLVER } from '../src/config.js';
import { Editor } from '../src/core/editor.js';
import { FORMAT, parse, serialize } from '../src/core/file.js';
import { History } from '../src/core/history.js';
import { addCircle, addLink, addNode, cloneScene, createScene, findLink, getNode } from '../src/core/model.js';
import { stickman, truss } from '../src/models.js';
import { checkScene, close, ok, random } from './solver-cases.js';

/** 무작위 편집의 씨앗. 환경 변수로 바꿔 더 많은 경우를 볼 수 있다. */
const SEED = Number(globalThis.process?.env?.SEED ?? 77);
const HERE = { x: 0, y: 0 };
const at = (e, id) => getNode(e.scene, id);
const gap = (e, a, b) => Math.hypot(at(e, a).x - at(e, b).x, at(e, a).y - at(e, b).y);
const visible = (e) => e.scene.nodes.filter((n) => !n.internal).map((n) => n.id);
const last = (list) => list[list.length - 1];

/** 메시지를 모으는 에디터 */
function open(scene) {
  const editor = new Editor(scene);
  const messages = [];
  editor.on('message', (m) => messages.push(m));
  return { e: editor, messages };
}

function drag(e, item, dx, dy, options) {
  const p = item.kind === 'node' ? at(e, item.id) : at(e, e.nodesOf([item])[0]);
  const from = { x: p.x, y: p.y };
  if (!e.dragStart(item, from, options)) return false;
  for (let i = 1; i <= 10; i++) e.dragMove({ x: from.x + (dx * i) / 10, y: from.y + (dy * i) / 10 });
  e.dragEnd();
  return true;
}

/** 요소끼리의 참조가 맞는지 확인한다. */
function checkLinks(scene) {
  const ids = [scene.nodes, scene.links, scene.circles, scene.faces, scene.rules].flat().map((x) => x.id);
  ok(new Set(ids).size === ids.length, '번호가 겹치지 않아야 함');
  ok(ids.every((id) => id < scene.nextId), '다음 번호가 가장 커야 함');
  const nodes = new Set(scene.nodes.map((n) => n.id));
  const used = new Set();
  const use = (id) => { ok(nodes.has(id), `없는 노드 ${id}을(를) 가리킴`); used.add(id); };
  scene.links.forEach((l) => { use(l.a); use(l.b); });
  scene.circles.forEach((c) => [c.top, c.bottom, c.left, c.right, c.center].forEach(use));
  scene.faces.forEach((f) => { ok(new Set(f.nodes).size >= 3, '면의 노드가 3개 이상이어야 함'); f.nodes.forEach(use); });
  ok(used.size === nodes.size, '쓰이지 않는 노드가 없어야 함');
  scene.rules.forEach((r) => {
    ok(r.nodes.every((id) => nodes.has(id)), '규칙이 없는 노드를 가리킴');
    const [a, b, c] = r.nodes;
    if (r.type === 'ratio') ok(findLink(scene, a, b) && findLink(scene, b, c), '비율 규칙의 링크가 있어야 함');
    if (r.type === 'slider') ok(findLink(scene, b, c), '슬라이더의 선분이 있어야 함');
  });
  ok(scene.baseNode === null ? nodes.size === 0 : nodes.has(scene.baseNode), '기준점이 있어야 함');
}

/** 링크 a-b-c. 노드 번호는 1, 2, 3 */
function chain(a = 50, b = 50) {
  const s = createScene();
  const [p, q, r] = [addNode(s, 0, 0), addNode(s, a, 0), addNode(s, a + b, 0)];
  addLink(s, p, q);
  addLink(s, q, r);
  return { ...open(s), p, q, r };
}

export const CASES = [
  // ── 추가 ───────────────────────────────────────────────
  { group: '추가', name: '링크 길이 50, 사각형 80×60, 원 지름 50으로 만든다', run() {
    const { e } = open();
    e.add('link', HERE);
    close(e.scene.links[0].length, 50, '링크 길이');
    e.add('rectangle', HERE);
    close(e.scene.links[1].length, 80, '사각형 가로');
    close(e.scene.links[2].length, 60, '사각형 세로');
    ok(e.scene.faces.length === 1 && e.scene.links.length === 5, '면과 링크를 함께 만들어야 함');
    e.add('triangle', HERE);
    ok(e.scene.faces.length === 2 && e.scene.links.length === 8, '삼각형도 면과 링크를 함께 만들어야 함');
    e.add('circle4', HERE);
    e.add('circle2', HERE);
    for (const c of e.scene.circles) { close(c.width, 50, '원 가로'); close(c.height, 50, '원 세로'); }
    const [four, two] = e.scene.circles;
    ok(!at(e, four.left).internal && at(e, two.left).internal, '원2의 좌우 노드는 내부 노드여야 함');
    ok(e.selection.kind === 'circle' && e.selection.id === two.id, '새 요소가 선택되어야 함');
    checkScene(e.scene);
    checkLinks(e.scene);
  } },
  { group: '추가', name: '노드 3개 이상을 골라 면을 만들고, 첫 노드나 [면 만들기]로 완성한다', run() {
    for (const finish of ['first', 'button']) {
      const { e, messages } = open(truss().scene);
      const [a, b, c] = visible(e);
      e.startTool('face');
      e.pickForTool(a);
      e.pickForTool(b);
      e.pickForTool(b);
      ok(!last(messages).ok, '같은 노드를 두 번 고르면 알려야 함');
      e.startTool('face');
      ok(e.tool && !last(messages).ok, '3개보다 적으면 완성되지 않아야 함');
      e.pickForTool(c);
      if (finish === 'first') e.pickForTool(a); else e.startTool('face');
      ok(!e.tool && e.scene.faces.length === 4, '면이 만들어져야 함');
      ok(e.scene.faces[3].nodes.join() === [a, b, c].join(), '고른 순서를 지켜야 함');
    }
  } },

  // ── 연결 ───────────────────────────────────────────────
  { group: '연결', name: '겹친 노드를 작은 번호로 합치고, 되돌리면 연결 전과 같다', run() {
    const { e } = open();
    e.add('link', HERE);
    e.add('link', { x: 60, y: 40 });
    const [a, b, c, d] = visible(e);
    drag(e, { kind: 'node', id: c }, at(e, b).x - at(e, c).x + 3, at(e, b).y - at(e, c).y - 2);
    const before = JSON.stringify(e.scene);
    ok(e.overlapping(c, 16) === b, '겹친 노드를 찾아야 함');
    ok(e.connect(c, b).ok, '연결되어야 함');
    ok(visible(e).join() === [a, b, d].join(), '작은 번호가 남아야 함');
    for (const l of e.scene.links) close(l.length, 50, '링크 길이');
    checkScene(e.scene);
    checkLinks(e.scene);
    e.undo();
    ok(JSON.stringify(e.scene) === before, '연결 전과 같아야 함');
  } },
  { group: '연결', name: '고정과 기준점을 이어받는다', run() {
    const { e } = open();
    e.add('link', HERE);
    e.add('link', { x: 60, y: 40 });
    const [, b, c] = visible(e);
    e.toggleFixed(c);
    e.setBase(c);
    const spot = { ...at(e, c) };
    drag(e, { kind: 'node', id: b }, spot.x - at(e, b).x, spot.y - at(e, b).y);
    ok(e.connect(b, c).ok, '연결되어야 함');
    ok(at(e, b).fixed && e.scene.baseNode === b, '고정과 기준점을 이어받아야 함');
    ok(at(e, b).x === spot.x && at(e, b).y === spot.y, '고정된 자리에 있어야 함');
    checkScene(e.scene);
  } },
  { group: '연결', name: '같은 링크, 같은 원, 같은 규칙의 노드끼리는 거부한다', run() {
    const { scene, names } = stickman();
    const { e } = open(scene);
    e.add('circle4', { x: 200, y: 0 });
    const c = last(e.scene.circles);
    const before = JSON.stringify(e.scene);
    ok(!e.connect(names.neck, names.hip).ok, '같은 링크 거부');
    ok(!e.connect(c.top, c.left).ok, '같은 원 거부');
    ok(!e.connect(names.elbowL, names.elbowR).ok, '같은 규칙 거부');
    ok(JSON.stringify(e.scene) === before && !e.history.canUndo === false, '장면이 그대로여야 함');
  } },
  { group: '연결', name: '합친 뒤 겹치는 링크는 하나만 남긴다', run() {
    const { e, p, r } = chain();
    e.add('link', { x: 50, y: 60 });
    const [, , , s, t] = visible(e);
    const go = (id, to) => drag(e, { kind: 'node', id }, at(e, to).x - at(e, id).x, at(e, to).y - at(e, id).y, {});
    go(s, p);
    ok(e.connect(s, p).ok, '첫 연결');
    go(t, visible(e)[1]);
    ok(e.connect(t, visible(e)[1]).ok, '둘째 연결');
    ok(e.scene.links.length === 2, `링크가 2개여야 함(${e.scene.links.length})`);
    ok(e.scene.nodes.some((n) => n.id === r), '다른 노드는 남아야 함');
    checkScene(e.scene);
    checkLinks(e.scene);
  } },
  { group: '연결', name: '면의 노드가 3개보다 적어지면 면을 지우고, 한 번에 되돌린다', run() {
    const s = createScene();
    const [a, b, c, d] = [addNode(s, 0, 0), addNode(s, 50, 0), addNode(s, 2, 3), addNode(s, 40, 60)];
    addLink(s, a, b);
    addLink(s, c, d);
    const { e } = open(s);
    ok(e.makeFace([a, b, c]).ok, '면 만들기');
    const before = JSON.stringify(e.scene);
    ok(e.connect(a, c).ok, '연결');
    ok(e.scene.faces.length === 0, '면이 지워져야 함');
    checkLinks(e.scene);
    e.undo();
    ok(JSON.stringify(e.scene) === before, '면과 노드가 복구되어야 함');
  } },
  { group: '연결', name: '단단한 구조끼리도 겹친 자리에 맞춰 연결한다', run() {
    const { e } = open(truss().scene);
    e.add('triangle', { x: 200, y: 0 });
    const ids = visible(e);
    const [corner, tip] = [ids[2], ids[7]];
    drag(e, { kind: 'node', id: tip }, at(e, corner).x - at(e, tip).x + 4, at(e, corner).y - at(e, tip).y);
    ok(e.connect(corner, tip).ok, '연결되어야 함');
    checkScene(e.scene);
    checkLinks(e.scene);
  } },

  { group: '연결', name: '길이를 지키며 맞출 수 없으면 그 노드에 달린 링크의 길이를 바꾼다', run() {
    const s = createScene();
    const [a, p, b, q] = [addNode(s, 0, 0, { fixed: true }), addNode(s, 50, 0), addNode(s, 104, 0, { fixed: true }), addNode(s, 54, 0)];
    addLink(s, a, p);
    addLink(s, b, q);
    const { e } = open(s);
    ok(e.connect(p, q).ok, '연결되어야 함');
    close(gap(e, a, p) + gap(e, p, b), 104, '두 링크 길이의 합');
    checkScene(e.scene);
    checkLinks(e.scene);
    const far = createScene();
    const [f, g, i, j] = [addNode(far, 0, 0, { fixed: true }), addNode(far, 50, 0), addNode(far, 90, 0, { fixed: true }), addNode(far, 140, 0)];
    addLink(far, f, g);
    addLink(far, i, j);
    const other = open(far).e;
    ok(!other.connect(f, i).ok, '떨어진 고정 노드끼리는 거부해야 함');
  } },
  { group: '연결', name: '비율 규칙이 걸린 노드도 겹친 자리에 맞춰 연결한다', run() {
    const s = createScene();
    const [p, m, q] = [addNode(s, 0, 0, { fixed: true }), addNode(s, 50, 0, { fixed: true }), addNode(s, 100, 0)];
    addLink(s, p, m);
    addLink(s, m, q);
    const [t, u] = [addNode(s, 104, 0, { fixed: true }), addNode(s, 104, 60)];
    addLink(s, t, u);
    const { e } = open(s);
    ok(e.addRule('ratio', [p, m, q]).ok, '비율 규칙');
    ok(e.connect(q, t).ok, '연결되어야 함');
    close(gap(e, m, q), 54, '바뀐 길이');
    checkScene(e.scene);
    ok(parse(e.serialize()).ok, '저장한 파일을 열 수 있어야 함');
  } },
  { group: '연결', name: '겹친 링크를 하나로 합치면 비율 규칙도 남은 링크의 길이를 따른다', run() {
    const s = createScene();
    const [p, m, q, t] = [addNode(s, 0, 0), addNode(s, 50, 0), addNode(s, 100, 0), addNode(s, 110, 0)];
    addLink(s, m, t);
    addLink(s, p, m);
    addLink(s, m, q);
    const { e } = open(s);
    ok(e.addRule('ratio', [p, m, q]).ok, '비율 규칙');
    ok(e.connect(q, t).ok, '연결되어야 함');
    close(e.scene.rules[0].value, 60 / 50, '새 비율');
    checkScene(e.scene);
    ok(parse(e.serialize()).ok, '저장한 파일을 열 수 있어야 함');
  } },
  { group: '연결', name: '링크가 1px보다 짧아지는 연결은 거부한다', run() {
    const s = createScene();
    const [a, b] = [addNode(s, 0, 0, { fixed: true }), addNode(s, 50, 0)];
    addLink(s, a, b);
    const [c, d] = [addNode(s, 0.2, 0, { fixed: true }), addNode(s, 0.2, 50)];
    addLink(s, c, d);
    const { e } = open(s);
    const before = e.serialize();
    ok(!e.connect(b, c).ok, '거부해야 함');
    ok(e.serialize() === before, '장면을 그대로 두어야 함');
  } },

  // ── 삭제 ───────────────────────────────────────────────
  { group: '삭제', name: '링크를 지우면 안 쓰이는 노드와 걸린 규칙만 함께 지운다', run() {
    const { scene, names } = stickman();
    const { e } = open(scene);
    const count = e.scene.nodes.length;
    e.remove({ kind: 'link', id: findLink(e.scene, names.kneeR, names.footR).id });
    ok(e.scene.nodes.length === count - 1 && !visible(e).includes(names.footR), '발만 사라져야 함');
    ok(!e.scene.rules.some((r) => r.type === 'angle'), '발을 쓰던 각도 규칙이 사라져야 함');
    e.remove({ kind: 'link', id: findLink(e.scene, names.shoulder, names.elbowL).id });
    ok(visible(e).includes(names.elbowL), '아래팔이 쓰는 팔꿈치는 남아야 함');
    ok(!e.scene.rules.some((r) => r.type === 'ratio') && e.scene.rules.some((r) => r.type === 'slider'), '비율 규칙만 사라져야 함');
    e.remove({ kind: 'link', id: findLink(e.scene, names.neck, names.hip).id });
    ok(e.scene.rules.length === 0, '몸통이 선분인 슬라이더 규칙이 사라져야 함');
    ok(visible(e).includes(names.neck), '머리가 쓰는 목은 남아야 함');
    checkLinks(e.scene);
  } },
  { group: '삭제', name: '원을 지우면 그 원만 쓰는 노드도 지운다', run() {
    const { scene, names } = stickman();
    const { e } = open(scene);
    e.remove({ kind: 'circle', id: e.scene.circles[0].id });
    ok(!visible(e).includes(names.headTop) && visible(e).includes(names.neck), '머리 위만 사라져야 함');
    ok(e.scene.nodes.every((n) => !n.internal), '내부 노드가 없어야 함');
    checkLinks(e.scene);
  } },
  { group: '삭제', name: '면은 따로 지울 수 있고, 노드만 지우는 것은 거부한다', run() {
    const { e } = open();
    e.add('triangle', HERE);
    ok(!e.remove({ kind: 'node', id: visible(e)[0] }).ok, '노드 삭제 거부');
    ok(!e.remove(null).ok, '선택 없는 삭제 거부');
    for (const l of [...e.scene.links]) e.remove({ kind: 'link', id: l.id });
    ok(e.scene.nodes.length === 3 && e.scene.faces.length === 1, '링크를 다 지워도 면과 노드는 남아야 함');
    e.remove({ kind: 'face', id: e.scene.faces[0].id });
    ok(e.scene.nodes.length === 0 && e.scene.baseNode === null, '모두 사라져야 함');
  } },
  { group: '삭제', name: '기준점 노드가 사라지면 가장 작은 번호로 옮기고 알린다', run() {
    const { e, messages, p, q, r } = chain();
    e.setBase(r);
    e.remove({ kind: 'link', id: findLink(e.scene, q, r).id });
    ok(e.scene.baseNode === p, '가장 작은 번호여야 함');
    ok(last(messages).text.includes('기준점'), '옮긴 것을 알려야 함');
  } },

  // ── 속성 ───────────────────────────────────────────────
  { group: '속성', name: '링크 길이를 넣으면 번호가 큰 노드가 움직이고 나머지는 길이를 지킨다', run() {
    const { e, p, q, r } = chain();
    const link = findLink(e.scene, p, q);
    const fixedSide = { ...at(e, p) };
    ok(e.setLinkLength(link.id, 80).ok, '길이 바꾸기');
    ok(at(e, p).x === fixedSide.x && at(e, p).y === fixedSide.y, '작은 번호는 제자리여야 함');
    close(gap(e, p, q), 80, '새 길이');
    close(gap(e, q, r), 50, '다른 링크 길이');
    close(findLink(e.scene, p, q).maxLength, 80, '편집 모드의 새 최대 길이');
    checkScene(e.scene);
  } },
  { group: '속성', name: '큰 번호가 고정이면 작은 쪽이 움직이고, 둘 다 고정이면 거부한다', run() {
    const { e, p, q } = chain();
    const link = findLink(e.scene, p, q);
    e.toggleFixed(q);
    ok(e.setLinkLength(link.id, 30).ok, '길이 바꾸기');
    close(at(e, q).x, 50, '큰 번호 x');
    close(at(e, p).x, 20, '작은 번호 x');
    e.toggleFixed(p);
    const before = JSON.stringify(e.scene);
    ok(!e.setLinkLength(link.id, 40).ok, '거부해야 함');
    ok(JSON.stringify(e.scene) === before, '그대로여야 함');
  } },
  { group: '속성', name: '일반 모드에서는 최대 길이, 언제나 1px 아래로는 넣을 수 없다', run() {
    const { e, messages, p, q } = chain();
    const link = findLink(e.scene, p, q).id;
    e.setEditMode(false);
    e.setLinkLength(link, 200);
    close(gap(e, p, q), 50, '최대 길이');
    ok(last(messages).text.includes('최대 길이'), '맞춘 것을 알려야 함');
    e.setLinkLength(link, 0);
    close(gap(e, p, q), SOLVER.minLength, '하한');
    close(findLink(e.scene, p, q).maxLength, 50, '최대 길이는 그대로');
    e.setLinkLength(link, 50);
    close(gap(e, p, q), 50, '다시 늘린 길이');
    ok(!e.setLinkLength(link, NaN).ok, '숫자가 아닌 값 거부');
  } },
  { group: '속성', name: '비율 규칙의 링크 길이를 넣으면 중심은 그대로, 반대쪽도 같은 비율로 바뀐다', run() {
    const { scene, names: n } = stickman();
    const { e } = open(scene);
    const center = { ...at(e, n.shoulder) };
    ok(e.setLinkLength(findLink(e.scene, n.shoulder, n.elbowL).id, 51).ok, '길이 바꾸기');
    close(gap(e, n.shoulder, n.elbowL), 51, '넣은 길이');
    close(gap(e, n.shoulder, n.elbowR), 51, '반대쪽 길이');
    close(Math.hypot(at(e, n.shoulder).x - center.x, at(e, n.shoulder).y - center.y), 0, '중심 이동');
    checkScene(e.scene);
  } },
  { group: '속성', name: '같은 중심의 비율 규칙이 링크를 함께 쓰면 길이를 넣을 때 모두 같은 비율로 바뀐다', run() {
    const s = createScene();
    const [p, m, q, u] = [addNode(s, -50, 0), addNode(s, 0, 0), addNode(s, 50, 0), addNode(s, -80, 0)];
    for (const n of [p, q, u]) addLink(s, m, n);
    const { e } = open(s);
    ok(e.addRule('ratio', [p, m, q]).ok && e.addRule('ratio', [q, m, u]).ok, '비율 규칙 2개');
    ok(e.setLinkLength(findLink(e.scene, m, p).id, 40).ok, '길이 바꾸기');
    close(findLink(e.scene, m, q).length, 40, '첫 규칙의 반대쪽');
    close(findLink(e.scene, m, u).length, 64, '둘째 규칙의 반대쪽');
    checkScene(e.scene);
  } },
  { group: '속성', name: '트러스처럼 단단한 구조에서도 넣은 링크만 길이가 바뀐다', run() {
    const { scene, names: n } = truss();
    const { e } = open(scene);
    const before = cloneScene(e.scene);
    const link = findLink(e.scene, n.a, n.b).id;
    ok(e.setLinkLength(link, 70).ok, '길이 바꾸기');
    for (const l of e.scene.links) close(l.length, l.id === link ? 70 : before.links.find((k) => k.id === l.id).length, `링크 ${l.id} 길이`);
    checkScene(e.scene);
    ok(!e.setLinkLength(link, 400).ok, '이을 수 없는 길이 거부');
    checkScene(e.scene);
  } },
  { group: '속성', name: '노드 좌표를 넣으면 끌 때와 같은 규칙으로 옮긴다', run() {
    const { e, messages, p, r } = chain();
    e.setNodePosition(r, 60, 40);
    close(at(e, r).x, 60, 'x');
    checkScene(e.scene);
    e.toggleFixed(p);
    e.setNodePosition(r, 900, 0);
    close(gap(e, p, r), 100, '펴진 길이', 0.5);
    ok(last(messages).text.includes('까지만'), '다 못 간 것을 알려야 함');
    ok(!e.setNodePosition(p, 5, 5).ok, '고정 노드 거부');
  } },
  { group: '속성', name: '원의 가로와 세로를 따로 바꾸고, 원2는 바뀐 비율을 지킨다', run() {
    const { e } = open();
    e.add('circle2', HERE);
    const id = e.scene.circles[0].id;
    ok(e.setCircleSize(id, { width: 80 }).ok, '가로 바꾸기');
    close(e.scene.circles[0].width, 80, '가로');
    close(e.scene.circles[0].height, 50, '세로');
    checkScene(e.scene);
    e.setLengthChange(true);
    drag(e, { kind: 'node', id: e.scene.circles[0].top }, 0, -20);
    close(e.scene.circles[0].width / e.scene.circles[0].height, 1.6, '비율', 0.01);
    checkScene(e.scene);
    e.setEditMode(false);
    e.setCircleSize(id, { height: 900 });
    ok(e.scene.circles[0].height <= e.scene.circles[0].maxHeight + 0.01, '일반 모드의 최대 지름');
  } },
  { group: '속성', name: '색, 굵기, 채움, 불투명도를 바꾸고 잘못된 값은 거부한다', run() {
    const { e } = open();
    e.add('triangle', HERE);
    e.add('circle4', HERE);
    const link = { kind: 'link', id: e.scene.links[0].id };
    const circle = { kind: 'circle', id: e.scene.circles[0].id };
    const face = { kind: 'face', id: e.scene.faces[0].id };
    ok(e.setStyle(link, { color: '#ff0000', width: 12 }).ok, '링크');
    ok(e.setStyle(circle, { filled: false, stroke: '#00ff00', strokeWidth: 3, fill: '#0000ff' }).ok, '원');
    ok(e.setStyle(face, { opacity: 0.8, color: '#123456' }).ok, '면');
    ok(e.scene.links[0].width === 12 && !e.scene.circles[0].filled && e.scene.faces[0].opacity === 0.8, '반영되어야 함');
    ok(!e.setStyle(link, { color: 'red' }).ok && !e.setStyle(link, { width: -1 }).ok && !e.setStyle(face, { opacity: 2 }).ok, '잘못된 값 거부');
    ok(!e.setStyle(link, { length: 5 }).ok, '모양이 아닌 속성 거부');
  } },
  { group: '속성', name: '겹침 순서를 맨 앞, 앞으로, 뒤로, 맨 뒤로 바꾼다', run() {
    const { e } = open();
    for (const kind of ['link', 'circle4', 'link']) e.add(kind, HERE);
    const [a, b] = e.scene.links;
    const c = e.scene.circles[0];
    const order = () => [a.id, b.id, c.id].map((id) => [...e.scene.links, ...e.scene.circles].find((x) => x.id === id).z);
    e.reorder('front', { kind: 'link', id: a.id });
    ok(order()[0] > order()[1] && order()[0] > order()[2], '맨 앞');
    e.reorder('backward', { kind: 'link', id: a.id });
    ok(order()[0] < order()[1] && order()[0] > order()[2], '뒤로 한 칸');
    e.reorder('back', { kind: 'link', id: b.id });
    ok(order()[1] < order()[0] && order()[1] < order()[2], '맨 뒤');
    e.reorder('forward', { kind: 'link', id: b.id });
    ok(order()[1] > order()[2] && order()[1] < order()[0], '앞으로 한 칸');
    ok(!e.reorder('front', { kind: 'link', id: a.id }).ok, '이미 맨 앞이면 알려야 함');
  } },
  { group: '속성', name: '고정을 켜고 끄며, 슬라이더 노드는 위치를 잠근다', run() {
    const { scene, names: n } = stickman();
    const { e } = open(scene);
    e.toggleFixed(n.footL);
    ok(at(e, n.footL).fixed, '고정');
    e.toggleFixed(n.footL);
    ok(!at(e, n.footL).fixed, '고정 풀기');
    e.toggleFixed(n.shoulder);
    ok(!at(e, n.shoulder).fixed && e.scene.rules.find((r) => r.type === 'slider').locked, '슬라이더는 잠금');
    ok(!drag(e, { kind: 'node', id: n.shoulder }, 0, 20), '잠근 슬라이더는 끌 수 없어야 함');
  } },
  { group: '속성', name: '고정된 노드를 슬라이더로 만들면 그 자리에 잠긴다', run() {
    const s = createScene();
    const [a, b, n, m] = [addNode(s, 0, 0), addNode(s, 100, 0), addNode(s, 40, 0, { fixed: true }), addNode(s, 40, 50)];
    addLink(s, a, b);
    addLink(s, n, m);
    const { e } = open(s);
    ok(e.addRule('slider', [n, a, b]).ok, '슬라이더 추가');
    ok(!at(e, n).fixed && e.scene.rules[0].locked, '고정이 잠금으로 바뀌어야 함');
  } },

  // ── 규칙 도구 ──────────────────────────────────────────
  { group: '규칙 도구', name: '노드 3개를 차례로 골라 규칙을 추가하고 지운다', run() {
    const { e, messages, p, q, r } = chain();
    e.startTool('ratio');
    ok(last(messages).text.includes('첫 노드'), '첫 안내');
    e.pickForTool(p);
    ok(last(messages).text.includes('중심'), '둘째 안내');
    e.pickForTool(q);
    e.pickForTool(r);
    ok(!e.tool && e.scene.rules.length === 1 && e.selection.kind === 'rule', '규칙이 추가되고 선택되어야 함');
    e.remove();
    ok(e.scene.rules.length === 0, '규칙 삭제');
    e.startTool('slider');
    e.startTool('slider');
    ok(!e.tool, '같은 도구를 다시 누르면 꺼져야 함');
    e.startTool('angle');
    e.cancelTool();
    ok(!e.tool, '취소하면 꺼져야 함');
  } },
  { group: '규칙 도구', name: '추가할 수 없는 규칙은 이유를 알리고 도구를 끈다', run() {
    const { e, messages, p, q, r } = chain();
    e.startTool('ratio');
    [p, r, q].forEach((id) => e.pickForTool(id));
    ok(!e.tool && e.scene.rules.length === 0 && !last(messages).ok, '거부하고 알려야 함');
  } },

  // ── 되돌리기 ───────────────────────────────────────────
  { group: '되돌리기', name: '드래그 한 번은 한 단계이고, 움직이지 않으면 기록하지 않는다', run() {
    const { e, r } = chain();
    const before = JSON.stringify(e.scene);
    drag(e, { kind: 'node', id: r }, -30, 40);
    ok(e.history.past.length === 1, '한 단계여야 함');
    e.dragStart({ kind: 'node', id: r }, at(e, r));
    e.dragEnd();
    ok(e.history.past.length === 1, '움직이지 않은 드래그는 기록하지 않아야 함');
    e.undo();
    ok(JSON.stringify(e.scene) === before, '처음과 같아야 함');
  } },
  { group: '되돌리기', name: '50단계 이상 되돌리고 다시 실행한다', run() {
    const { e, p, q } = chain();
    const link = findLink(e.scene, p, q).id;
    const states = [JSON.stringify(e.scene)];
    for (let i = 1; i <= 60; i++) {
      e.setLinkLength(link, 50 + i);
      states.push(JSON.stringify(e.scene));
    }
    for (let i = 59; i >= 0; i--) { ok(e.undo(), `${i}단계 되돌리기`); ok(JSON.stringify(e.scene) === states[i], `${i}단계 상태`); }
    ok(!e.undo(), '더는 되돌릴 것이 없어야 함');
    for (let i = 1; i <= 60; i++) { ok(e.redo(), `${i}단계 다시`); ok(JSON.stringify(e.scene) === states[i], `${i}단계 상태`); }
    ok(EDIT.historyLimit >= 50, '기록 한도');
  } },
  { group: '되돌리기', name: '앱이 자기 상태를 함께 기록할 수 있다', run() {
    let frame = 1;
    const e = new Editor(createScene(), {
      history: new History(10), capture: () => frame, restore: (_, saved) => { frame = saved; },
    });
    e.add('link', HERE);
    frame = 7;
    e.add('link', HERE);
    frame = 9;
    e.undo();
    ok(frame === 7, '앱의 상태가 돌아와야 함');
    e.redo();
    ok(frame === 9, '다시 실행해도 돌아와야 함');
  } },
  { group: '되돌리기', name: '모드를 바꿔도 자세가 그대로다', run() {
    const { scene, names: n } = stickman();
    const { e } = open(scene);
    e.setEditMode(false);
    e.setLengthChange(true);
    drag(e, { kind: 'node', id: n.kneeL }, 8, -20);
    const pose = JSON.stringify(e.scene);
    e.setEditMode(true);
    e.setLengthChange(false);
    ok(JSON.stringify(e.scene) === pose, '자세가 그대로여야 함');
  } },
  { group: '되돌리기', name: '무작위 편집 400회 뒤 모두 되돌리고 다시 실행하면 똑같다', run() {
    const rand = random(SEED);
    const pick = (list) => list[Math.floor(rand() * list.length)];
    const e = new Editor(stickman().scene, { history: new History(1000) });
    const start = JSON.stringify(e.scene);
    let done = 0;
    for (let i = 0; i < 400; i++) {
      const nodes = visible(e);
      const spot = { x: (rand() - 0.5) * 200, y: (rand() - 0.5) * 200 };
      const items = [...e.scene.links.map((l) => ({ kind: 'link', id: l.id })), ...e.scene.circles.map((c) => ({ kind: 'circle', id: c.id })), ...e.scene.faces.map((f) => ({ kind: 'face', id: f.id }))];
      const choice = rand();
      const before = JSON.stringify(e.scene);
      let outcome = { ok: true };
      if (choice < 0.14 && nodes.length < 45) outcome = e.add(pick(['link', 'triangle', 'rectangle', 'circle4', 'circle2']), spot);
      else if (choice < 0.2 && items.length) outcome = e.remove(pick(items));
      else if (choice < 0.24 && e.scene.rules.length) outcome = e.remove({ kind: 'rule', id: pick(e.scene.rules).id });
      else if (choice < 0.36 && nodes.length > 2) {
        const a = pick(nodes);
        const b = pick(nodes);
        if (a !== b) {
          drag(e, { kind: 'node', id: a }, at(e, b).x - at(e, a).x, at(e, b).y - at(e, a).y);
          const over = e.overlapping(a, 16);
          if (over !== null) outcome = e.connect(a, over);
        }
      } else if (choice < 0.46 && e.scene.links.length) outcome = e.setLinkLength(pick(e.scene.links).id, 5 + rand() * 90);
      else if (choice < 0.52 && e.scene.circles.length) outcome = e.setCircleSize(pick(e.scene.circles).id, { width: 10 + rand() * 60, height: 10 + rand() * 60 });
      else if (choice < 0.6 && nodes.length > 2) outcome = e.addRule(pick(['angle', 'ratio', 'slider']), [pick(nodes), pick(nodes), pick(nodes)]);
      else if (choice < 0.65 && nodes.length) outcome = e.toggleFixed(pick(nodes));
      else if (choice < 0.7 && items.length) outcome = e.reorder(pick(['front', 'forward', 'backward', 'back']), pick(items));
      else if (choice < 0.73) e.setEditMode(!e.editMode);
      else if (choice < 0.77) e.setLengthChange(!e.lengthChange);
      else if (nodes.length) drag(e, rand() < 0.6 || !items.length ? { kind: 'node', id: pick(nodes) } : pick(items), spot.x, spot.y);
      if (!outcome.ok) ok(JSON.stringify(e.scene) === before || choice < 0.36, '거부한 명령은 장면을 바꾸지 않아야 함');
      else done++;
      try {
        checkLinks(e.scene);
        checkScene(e.scene);
        const file = parse(e.serialize());
        ok(file.ok, `저장한 파일을 열 수 없음: ${file.reason}`);
        ok(serialize(file.scene) === e.serialize(), '저장하고 열면 같아야 함');
      } catch (error) {
        throw new Error(`${i + 1}번째 편집(${choice.toFixed(3)}) 뒤 ${error.message}`);
      }
    }
    const end = JSON.stringify(e.scene);
    const steps = e.history.past.length;
    while (e.undo());
    ok(JSON.stringify(e.scene) === start, '처음과 같아야 함');
    while (e.redo());
    ok(JSON.stringify(e.scene) === end, '마지막과 같아야 함');
    return `성공 ${done}회, 기록 ${steps}단계`;
  } },

  // ── 파일 ───────────────────────────────────────────────
  { group: '파일', name: '저장했다 열면 순서, 좌표, 규칙, 모양, 기준점이 그대로다', run() {
    const { scene, names: n } = stickman();
    const { e } = open(scene);
    e.reorder('back', { kind: 'circle', id: e.scene.circles[0].id });
    e.setStyle({ kind: 'link', id: e.scene.links[0].id }, { color: '#aa3300', width: 14 });
    e.setBase(n.handL);
    e.toggleFixed(n.shoulder);
    drag(e, { kind: 'node', id: n.handR }, 20, -60);
    const text = e.serialize();
    const other = new Editor();
    ok(other.open(text), '열려야 함');
    ok(other.serialize() === text, '모두 같아야 함');
    ok(!other.modified && !other.history.canUndo, '연 직후에는 바뀐 것이 없어야 함');
    checkScene(other.scene);
  } },
  { group: '파일', name: '링크를 함께 쓰는 비율 규칙이 있어도 끈 뒤 저장한 파일이 열린다', run() {
    const { scene, names: n } = stickman();
    const { e } = open(scene);
    ok(e.addRule('ratio', [n.shoulder, n.elbowL, n.handL]).ok, '비율 규칙 추가');
    const rand = random(SEED);
    const nodes = visible(e);
    drag(e, { kind: 'node', id: n.elbowR }, -2, 0);
    for (let i = 0; i < 60; i++) {
      const result = parse(e.serialize());
      ok(result.ok, `${i}번째 끌기 뒤 열리지 않음: ${result.reason}`);
      checkScene(e.scene);
      e.setLengthChange(rand() < 0.3);
      drag(e, { kind: 'node', id: nodes[Math.floor(rand() * nodes.length)] }, (rand() - 0.5) * 80, (rand() - 0.5) * 80);
    }
  } },
  { group: '파일', name: '잘못된 파일은 이유를 알리고 현재 객체를 지킨다', run() {
    const { e, messages } = open(stickman().scene);
    const good = JSON.parse(e.serialize());
    const before = JSON.stringify(e.scene);
    const broken = {
      'JSON이 아님': '{',
      '빈 값': 'null',
      '다른 형식': JSON.stringify({ hello: 1 }),
      '다음 버전': (d) => { d.version = 2; },
      '노드 목록 없음': (d) => { delete d.nodes; },
      '숫자가 아닌 좌표': (d) => { d.nodes[0].x = '12'; },
      '빈 좌표': (d) => { d.nodes[0].x = null; },
      '너무 큰 좌표': (d) => { d.nodes[0].x = 1e300; },
      '겹치는 번호': (d) => { d.nodes[1].id = d.nodes[0].id; },
      '없는 노드': (d) => { d.links[0].b = 9999; },
      '맞지 않는 길이': (d) => { d.links[0].length = 5; },
      '잘못된 색': (d) => { d.links[0].color = 'url(x)'; },
      '없는 규칙': (d) => { d.rules[0].type = 'magic'; },
      '맞지 않는 규칙 값': (d) => { d.rules[2].value = 0.1; },
      '없는 기준점': (d) => { d.baseNode = 9999; },
      '노드 2개인 면': (d) => { d.faces.push({ id: 900, nodes: [d.nodes[0].id, d.nodes[1].id], color: '#000000', opacity: 1, z: 0 }); },
      '내부 노드를 드러냄': (d) => { d.nodes.forEach((n) => { n.internal = false; }); },
    };
    for (const [name, change] of Object.entries(broken)) {
      let text = change;
      if (typeof change === 'function') {
        const data = structuredClone(good);
        change(data);
        text = JSON.stringify(data);
      }
      ok(!e.open(text), `${name}: 거부해야 함`);
      ok(!last(messages).ok && last(messages).text.length > 10, `${name}: 이유를 알려야 함`);
      ok(JSON.stringify(e.scene) === before, `${name}: 현재 객체를 지켜야 함`);
    }
    ok(e.open(JSON.stringify({ ...good, extra: { __proto__: 1 } })), '모르는 속성은 무시해야 함');
    ok(!('extra' in e.scene), '모르는 속성을 담지 않아야 함');
    ok(good.format === FORMAT, '형식 이름');
  } },
  { group: '파일', name: '저장하지 않은 변경을 알아낸다', run() {
    const { e } = open();
    ok(!e.modified, '처음에는 바뀐 것이 없음');
    e.add('link', HERE);
    ok(e.modified, '추가하면 바뀜');
    e.markSaved();
    ok(!e.modified, '저장하면 바뀐 것이 없음');
    e.add('link', HERE);
    e.undo();
    ok(!e.modified, '저장한 상태로 되돌리면 바뀐 것이 없음');
  } },

  // ── 코어 API ───────────────────────────────────────────
  { group: '코어 API', name: '포즈를 읽고 다시 적용한다', run() {
    const { scene, names: n } = stickman();
    const { e } = open(scene);
    const pose = e.readPose();
    e.setLengthChange(true);
    drag(e, { kind: 'node', id: n.footR }, 30, -40);
    e.setLengthChange(false);
    drag(e, { kind: 'node', id: n.handL }, 60, -80);
    ok(e.applyPose(pose).ok, '적용되어야 함');
    ok(JSON.stringify(e.readPose()) === JSON.stringify(pose), '읽은 포즈와 같아야 함');
    checkScene(e.scene);
    e.undo();
    ok(JSON.stringify(e.readPose()) !== JSON.stringify(pose), '포즈 적용도 되돌릴 수 있어야 함');
    const before = JSON.stringify(e.scene);
    ok(!e.applyPose({ nodes: [] }).ok, '다른 객체의 포즈 거부');
    ok(!e.applyPose({ ...pose, nodes: pose.nodes.map(([id]) => [id, NaN, 0]) }).ok, '숫자가 아닌 포즈 거부');
    ok(JSON.stringify(e.scene) === before, '그대로여야 함');
  } },
  { group: '코어 API', name: '여러 에디터가 서로 영향을 주지 않는다', run() {
    const a = open(stickman().scene).e;
    const b = open(truss().scene).e;
    const before = JSON.stringify(b.scene);
    drag(a, { kind: 'node', id: visible(a)[5] }, 40, -40);
    a.add('circle4', HERE);
    ok(JSON.stringify(b.scene) === before && !b.history.canUndo, '다른 에디터는 그대로여야 함');
    checkScene(a.scene);
  } },
  { group: '코어 API', name: '끄는 동안에는 다른 명령을 거부하고, 임시 고정할 노드를 바꿀 수 있다', run() {
    const { scene, names: n } = stickman();
    const { e } = open(scene);
    ok(e.dragStart({ kind: 'node', id: n.handR }, at(e, n.handR)), '끌기 시작');
    ok(!e.add('link', HERE).ok && !e.undo(), '끄는 동안 거부');
    e.holdItems([{ kind: 'node', id: n.hip }]);
    const hip = { ...at(e, n.hip) };
    for (let i = 1; i <= 20; i++) e.dragMove({ x: 48 + i * 12, y: 48 });
    ok(at(e, n.hip).x === hip.x && at(e, n.hip).y === hip.y, '누른 노드는 움직이지 않아야 함');
    e.dragEnd();
    checkScene(e.scene);
    ok(e.undo(), '끝나면 되돌릴 수 있어야 함');
  } },
  { group: '코어 API', name: '고정된 원과 이어진 구조에서도 원 크기를 바꾼다', run() {
    const s = createScene();
    const n = addNode(s, 0, 0, { fixed: true });
    addCircle(s, 'circle2', 0, -25, { bottomNode: n });
    const { e } = open(s);
    ok(e.setCircleSize(e.scene.circles[0].id, { width: 70, height: 70 }).ok, '크기 바꾸기');
    ok(at(e, n).x === 0 && at(e, n).y === 0, '고정점은 그대로여야 함');
    close(at(e, e.scene.circles[0].top).y, -70, '위 노드 y');
    checkScene(e.scene);
  } },
];
