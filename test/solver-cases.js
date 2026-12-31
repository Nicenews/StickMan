/**
 * 솔버 자동 검사. Node(node --test)와 테스트 페이지가 같은 목록을 쓴다.
 * 각 run()은 실패하면 오류를 던진다.
 */
import { SOLVER } from '../src/config.js';
import { addCircle, addFace, addLink, addNode, cloneScene, createScene, findLink, getNode } from '../src/core/model.js';
import { DragSession, dragTo } from '../src/core/drag.js';
import { solve } from '../src/core/solver.js';
import { addRule, removeRule } from '../src/core/rules.js';
import { largestError } from '../src/core/motion.js';
import { compile } from '../src/core/problem.js';
import { polygon, stickman, truss } from '../src/models.js';

export const EPS = 0.05;

export function ok(value, message) {
  if (!value) throw new Error(message);
}
export function close(actual, expected, message, eps = EPS) {
  ok(Math.abs(actual - expected) <= eps, `${message}: 기대 ${expected.toFixed(3)}, 실제 ${actual.toFixed(3)}`);
}

const at = (s, id) => getNode(s, id);
const gap = (s, a, b) => Math.hypot(at(s, a).x - at(s, b).x, at(s, a).y - at(s, b).y);
const node = (id) => ({ kind: 'node', id });
const linkItem = (id, t = 0.5) => ({ kind: 'link', id, weights: [1 - t, t] });
const face = (id) => ({ kind: 'face', id });
const circle = (id) => ({ kind: 'circle', id });
const angleAt = (s, a, v, c) => {
  const [p, q, r] = [a, v, c].map((id) => at(s, id));
  const cross = (p.x - q.x) * (r.y - q.y) - (p.y - q.y) * (r.x - q.x);
  const dot = (p.x - q.x) * (r.x - q.x) + (p.y - q.y) * (r.y - q.y);
  return Math.abs(Math.atan2(cross, dot));
};
/** 선분 a-b에서 s가 벗어난 거리와 위치(0~1) */
const onSegment = (s, id, a, b) => {
  const [p, q, r] = [id, a, b].map((k) => at(s, k));
  const dx = r.x - q.x;
  const dy = r.y - q.y;
  const l = Math.hypot(dx, dy);
  return { off: Math.abs(dx * (p.y - q.y) - dy * (p.x - q.x)) / l, t: ((p.x - q.x) * dx + (p.y - q.y) * dy) / (l * l) };
};

/** 링크 길이, 원 모양, 규칙이 지켜지는지 확인한다. 저장된 값은 놓을 때 갱신되어 있어야 한다. */
export function checkScene(s, eps = EPS) {
  for (const n of s.nodes) ok(Number.isFinite(n.x) && Number.isFinite(n.y), `노드 ${n.id} 좌표가 깨짐`);
  for (const l of s.links) {
    close(gap(s, l.a, l.b), l.length, `링크 ${l.id} 길이`, eps);
    ok(l.length <= l.maxLength + eps, `링크 ${l.id}이(가) 최대 길이를 넘음`);
    ok(l.length >= SOLVER.minLength - eps, `링크 ${l.id}이(가) 1px보다 짧음`);
  }
  for (const c of s.circles) {
    const [t, b, le, r, o] = [c.top, c.bottom, c.left, c.right, c.center].map((id) => at(s, id));
    close(Math.hypot(t.x - b.x, t.y - b.y), c.height, '원의 세로 지름', eps);
    close(Math.hypot(le.x - r.x, le.y - r.y), c.width, '원의 가로 지름', eps);
    close(Math.hypot((t.x + b.x) / 2 - o.x, (t.y + b.y) / 2 - o.y), 0, '원의 세로 중심 대칭', eps);
    close(Math.hypot((le.x + r.x) / 2 - o.x, (le.y + r.y) / 2 - o.y), 0, '원의 가로 중심 대칭', eps);
    const cross = (t.x - o.x) * (r.y - o.y) - (t.y - o.y) * (r.x - o.x);
    close(cross, (c.side * c.width * c.height) / 4, '원의 직각과 좌우 방향', eps * 60);
  }
  for (const r of s.rules) {
    const [a, b, c] = r.nodes;
    if (r.type === 'ratio') {
      close(angleAt(s, a, b, c), Math.PI, '비율 규칙의 일직선', 0.02);
      close(gap(s, b, c), r.value * gap(s, a, b), '비율 규칙의 길이 비율', eps * 2);
    } else if (r.type === 'angle') {
      close(angleAt(s, a, b, c), r.value, '각도 규칙의 사이각', SOLVER.angleTolerance);
    } else {
      const p = onSegment(s, a, b, c);
      ok(p.off <= eps, `슬라이더가 선분에서 ${p.off.toFixed(3)}px 벗어남`);
      ok(p.t >= -0.002 && p.t <= 1.002, `슬라이더가 선분 끝을 넘음(${p.t.toFixed(3)})`);
    }
  }
}

/** 늘 같은 결과가 나오는 난수 */
export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 노드와 링크를 무작위로 끌며 매번 규칙을 확인한다. */
function shake(s, { seed, count, lengthChange = false, fix = [] }) {
  const rand = random(seed);
  for (const id of fix) at(s, id).fixed = true;
  let severe = 0;
  for (let i = 0; i < count; i++) {
    const nodes = s.nodes.filter((n) => !n.internal && !n.fixed);
    const useLink = rand() < 0.25;
    const useFace = !useLink && s.faces.length > 0 && rand() < 0.3;
    const item = useFace ? face(s.faces[Math.floor(rand() * s.faces.length)].id) : useLink ? linkItem(s.links[Math.floor(rand() * s.links.length)].id, rand()) : node(nodes[Math.floor(rand() * nodes.length)].id);
    if (!useLink && !useFace && s.circles.length && rand() < 0.2) Object.assign(item, circle(s.circles[0].id));
    const from = item.kind === 'circle' ? at(s, s.circles[0].center) : useFace ? at(s, s.faces.find((f) => f.id === item.id).nodes[0]) : useLink ? at(s, s.links.find((l) => l.id === item.id).a) : at(s, item.id);
    const before = new Map(s.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    const target = { x: from.x + (rand() - 0.5) * 160, y: from.y + (rand() - 0.5) * 160 };
    const result = dragTo(s, item, target, { lengthChange: lengthChange && rand() < 0.5 });
    if (result.severe) severe++;
    try {
      checkScene(s);
    } catch (e) {
      throw new Error(`${i + 1}번째 드래그(${item.kind} ${item.id}) 뒤 ${e.message}`);
    }
    for (const n of s.nodes) {
      if (n.fixed) ok(n.x === before.get(n.id).x && n.y === before.get(n.id).y, `고정 노드 ${n.id}이(가) 움직임`);
    }
  }
  ok(severe === 0, `심각 오차 ${severe}회`);
}

/** 원4 하나 */
function circle4() {
  const s = createScene();
  addCircle(s, 'circle4', 0, 0, { width: 60, height: 50 });
  return { s, c: s.circles[0] };
}

/** 양팔이 비율 규칙으로 이어진 막대. 최대 길이는 maxA, maxB */
function bar({ a = 40, b = 40, maxA = 40, maxB = 40 } = {}) {
  const s = createScene();
  const p = addNode(s, -a, 0);
  const m = addNode(s, 0, 0);
  const q = addNode(s, b, 0);
  const la = addLink(s, p, m, { maxLength: maxA });
  const lb = addLink(s, m, q, { maxLength: maxB });
  ok(addRule(s, 'ratio', [p, m, q]).ok, '비율 규칙을 추가할 수 있어야 함');
  return { s, p, m, q, la, lb };
}

export const CASES = [
  // ── 스틱맨 ─────────────────────────────────────────────
  { group: '스틱맨', name: '처음 모양이 모든 규칙을 만족한다', run() { checkScene(stickman().scene); } },
  { group: '스틱맨', name: '손을 끌면 길이와 규칙을 유지하며 따라온다', run() {
    const { scene: s, names } = stickman();
    const r = dragTo(s, node(names.handR), { x: 130, y: -40 });
    ok(r.reached, '손이 목표에 도달해야 함');
    checkScene(s);
  } },
  { group: '스틱맨', name: '팔꿈치를 끌면 어깨는 몸통 위, 위팔은 일직선이다', run() {
    const { scene: s, names } = stickman();
    const before = { ...at(s, names.shoulder) };
    dragTo(s, node(names.elbowR), { x: 20, y: 0 });
    checkScene(s);
    close(Math.hypot(at(s, names.shoulder).x - before.x, at(s, names.shoulder).y - before.y), 0, '어깨가 움직인 거리');
    ok(gap(s, names.shoulder, names.elbowR) < 30, '위팔이 줄어야 함');
    dragTo(s, node(names.elbowR), { x: 90, y: -60 });
    checkScene(s);
  } },
  { group: '스틱맨', name: '손을 끌 때는 위팔 길이가 변하지 않는다', run() {
    const { scene: s, names } = stickman();
    const link = findLink(s, names.shoulder, names.elbowR).length;
    dragTo(s, node(names.handR), { x: 4, y: 20 });
    close(gap(s, names.shoulder, names.elbowR), link, '위팔 길이');
    checkScene(s);
  } },
  { group: '스틱맨', name: '몸통이 움직여도 어깨는 제자리에 남으려 한다', run() {
    const { scene: s, names } = stickman();
    const before = { ...at(s, names.shoulder) };
    dragTo(s, node(names.hip), { x: 0, y: 122 });
    checkScene(s);
    ok(at(s, names.neck).y > 5, '목이 따라 내려와야 함');
    ok(at(s, names.shoulder).y <= Math.max(before.y, at(s, names.neck).y) + 0.1, '어깨는 목에 밀릴 때만 내려가야 함');
    const up = stickman();
    dragTo(up.scene, node(up.names.hip), { x: 0, y: 62 });
    checkScene(up.scene);
    close(at(up.scene, up.names.shoulder).y, 16, '몸통이 올라가는 동안 어깨 높이', 0.1);
    close(at(up.scene, up.names.handL).y, 48, '몸통이 올라가는 동안 손 높이', 0.1);
  } },
  { group: '스틱맨', name: '목이나 골반을 옆으로 끌면 몸통 반대쪽 끝이 거꾸로 밀리지 않는다', run() {
    for (const [pull, other] of [['neck', 'hip'], ['hip', 'neck']]) {
      for (const dx of [-30, 30]) {
        const { scene: s, names } = stickman();
        const p = { ...at(s, names[pull]) };
        const q = { ...at(s, names[other]) };
        const d = new DragSession(s, node(names[pull]), p);
        for (let i = 1; i <= 20; i++) d.move({ x: p.x + (dx * i) / 20, y: p.y });
        d.end();
        checkScene(s);
        const back = -(at(s, names[other]).x - q.x) * Math.sign(dx);
        ok(back < 6, `${pull}을(를) ${dx}px 끌 때 ${other}이(가) 반대로 ${back.toFixed(1)}px 밀림`);
      }
    }
  } },
  { group: '스틱맨', name: '몸통 링크를 옆으로 끌면 어깨는 몸통 위에 있는 범위에서만 따라온다', run() {
    const { scene: s, names, ids } = stickman();
    dragTo(s, linkItem(ids.torso), { x: 40, y: 46 + 12 });
    checkScene(s);
    close(at(s, names.shoulder).x, 40, '어깨 x', 0.1);
    close(at(s, names.shoulder).y, 16, '어깨 높이', 1.5);
  } },
  { group: '스틱맨', name: '잠근 어깨는 몸통이 움직이면 몸통 안의 위치를 따라간다', run() {
    const { scene: s, names, ids } = stickman();
    s.rules.find((r) => r.type === 'slider').locked = true;
    const t = onSegment(s, names.shoulder, names.neck, names.hip).t;
    dragTo(s, linkItem(ids.torso), { x: 40, y: 46 + 12 });
    checkScene(s);
    close(at(s, names.shoulder).y, 28, '어깨 높이', 0.1);
    dragTo(s, node(names.hip), { x: 60, y: 60 });
    checkScene(s);
    close(onSegment(s, names.shoulder, names.neck, names.hip).t, t, '어깨 위치(0~1)', 0.002);
  } },
  { group: '스틱맨', name: '잠근 어깨는 팔을 당겨도 미끄러지지 않는다', run() {
    const { scene: s, names } = stickman();
    const rule = s.rules.find((r) => r.type === 'slider');
    rule.locked = true;
    const t = rule.value;
    dragTo(s, node(names.handL), { x: -90, y: 150 });
    checkScene(s);
    close(onSegment(s, names.shoulder, names.neck, names.hip).t, t, '어깨 위치(0~1)', 0.002);
    ok(!dragTo(s, node(names.shoulder), { x: 0, y: 70 }).ok, '잠근 어깨는 끌 수 없어야 함');
  } },
  { group: '스틱맨', name: '어깨를 직접 끌면 몸통 위에서만 움직인다', run() {
    const { scene: s, names } = stickman();
    const neck = { ...at(s, names.neck) };
    dragTo(s, node(names.shoulder), { x: 50, y: 60 });
    checkScene(s);
    close(at(s, names.shoulder).y, 60, '어깨 높이');
    close(at(s, names.neck).x - neck.x, 0, '목이 움직인 거리');
    dragTo(s, node(names.shoulder), { x: 0, y: 400 });
    close(onSegment(s, names.shoulder, names.neck, names.hip).t, 1, '몸통 끝에서 멈춤', 0.002);
  } },
  { group: '스틱맨', name: '무릎 각도는 발을 직접 끌 때만 바뀐다', run() {
    const { scene: s, names } = stickman();
    const rule = s.rules.find((r) => r.type === 'angle');
    const value = rule.value;
    dragTo(s, node(names.kneeR), { x: 70, y: 110 });
    dragTo(s, node(names.hip), { x: -30, y: 80 });
    close(angleAt(s, names.footR, names.kneeR, names.hip), value, '무릎 각도', SOLVER.angleTolerance);
    dragTo(s, node(names.footR), { x: at(s, names.kneeR).x, y: at(s, names.kneeR).y + 60 });
    ok(Math.abs(rule.value - value) > 0.2, '새 각도가 저장되어야 함');
    checkScene(s);
  } },
  { group: '스틱맨', name: '머리(원2)를 끌어도 원 모양을 유지한다', run() {
    const { scene: s, names } = stickman();
    dragTo(s, node(names.headTop), { x: 80, y: -90 });
    checkScene(s);
  } },
  { group: '스틱맨', name: '머리 안쪽을 끌면 머리는 기울지 않고 평행이동하고, 몸은 목에 이어진 만큼만 따라온다', run() {
    const { scene: s, names, ids } = stickman();
    const before = cloneScene(s);
    ok(dragTo(s, circle(ids.head), { x: -30, y: -20 }).reached, '도달해야 함');
    checkScene(s);
    const c = s.circles[0];
    for (const id of [c.top, c.bottom, c.left, c.right, c.center]) {
      close(at(s, id).x - at(before, id).x, -30, `머리 노드 ${id} x 이동`, 0.1);
      close(at(s, id).y - at(before, id).y, 5, `머리 노드 ${id} y 이동`, 0.1);
    }
    const foot = Math.hypot(at(s, names.footL).x - at(before, names.footL).x, at(s, names.footL).y - at(before, names.footL).y);
    ok(foot < 10, `발은 거의 제자리여야 함(${foot.toFixed(1)}px)`);
  } },
  { group: '스틱맨', name: '목을 고정하고 머리 안쪽을 끌면 머리만 목을 축으로 돈다', run() {
    const { scene: s, names, ids } = stickman();
    at(s, names.neck).fixed = true;
    const before = cloneScene(s);
    dragTo(s, circle(ids.head), { x: 80, y: 0 });
    checkScene(s);
    close(at(s, s.circles[0].center).x, 25, '머리 중심 x', 0.2);
    for (const k of ['neck', 'hip', 'shoulder', 'handL', 'footR']) {
      close(Math.hypot(at(s, names[k]).x - at(before, names[k]).x, at(s, names[k]).y - at(before, names[k]).y), 0, `${k} 이동`, 0.01);
    }
  } },
  { group: '스틱맨', name: '길이 변경으로 머리 안쪽을 끌면 몸통 링크만 늘고 머리만 움직인다', run() {
    const { scene: s, names, ids } = stickman();
    const hip = { ...at(s, names.hip) };
    dragTo(s, circle(ids.head), { x: 20, y: -60 }, { lengthChange: true, editMode: true });
    checkScene(s);
    close(s.circles[0].height, 50, '머리 크기');
    close(at(s, names.hip).x - hip.x, 0, '골반 x 이동', 0.1);
    close(at(s, names.hip).y - hip.y, 0, '골반 y 이동', 0.1);
  } },
  { group: '스틱맨', name: '길이 변경으로 머리 크기를 바꿔도 가로세로 비율을 유지한다', run() {
    const { scene: s, names } = stickman();
    dragTo(s, node(names.headTop), { x: 0, y: -80 }, { lengthChange: true, editMode: true });
    const c = s.circles[0];
    ok(c.height > 60, '머리가 커져야 함');
    close(c.width / c.height, 1, '가로세로 비율', 0.005);
    checkScene(s);
  } },
  { group: '스틱맨', name: '목을 고정하면 머리가 목을 축으로 돈다', run() {
    const { scene: s, names } = stickman();
    at(s, names.neck).fixed = true;
    dragTo(s, node(names.headTop), { x: 200, y: 0 });
    checkScene(s);
    close(at(s, names.headTop).x, 50, '머리 꼭대기 x', 0.2);
    close(at(s, names.headTop).y, 0, '머리 꼭대기 y', 0.2);
  } },
  { group: '스틱맨', name: '두 발을 고정하고 손을 멀리 끌면 갈 수 있는 곳까지만 간다', run() {
    const { scene: s, names } = stickman();
    at(s, names.footL).fixed = true;
    at(s, names.footR).fixed = true;
    const r = dragTo(s, node(names.handR), { x: 900, y: -300 });
    ok(!r.reached && !r.severe, '도달하지 못하고 멈춰야 함');
    checkScene(s);
    ok(at(s, names.handR).x > 120, '손이 목표 쪽으로 최대한 뻗어야 함');
  } },
  { group: '스틱맨', name: '무작위 드래그 150회', run() { shake(stickman().scene, { seed: 11, count: 150 }); } },
  { group: '스틱맨', name: '발 고정 + 길이 변경을 섞은 무작위 드래그 150회', run() {
    const { scene, names } = stickman();
    shake(scene, { seed: 12, count: 150, lengthChange: true, fix: [names.footL] });
  } },

  // ── 트러스 ─────────────────────────────────────────────
  { group: '트러스', name: '노드 하나를 끌어도 삼각형 모양이 그대로다', run() {
    const { scene: s, names } = truss();
    const span = gap(s, names.a, names.e);
    const r = dragTo(s, node(names.d), { x: 60, y: -120 });
    ok(r.reached, '목표에 도달해야 함');
    checkScene(s);
    close(gap(s, names.a, names.e), span, '링크가 없는 두 노드 사이 거리', 0.1);
  } },
  { group: '트러스', name: '한 점을 고정하면 통째로 회전한다', run() {
    const { scene: s, names } = truss();
    at(s, names.a).fixed = true;
    dragTo(s, node(names.c), { x: -90, y: 300 });
    checkScene(s);
    close(at(s, names.c).x, -90, '회전한 끝 x', 0.3);
    close(at(s, names.c).y, 220, '회전한 끝 y', 0.3);
  } },
  { group: '트러스', name: '두 점을 고정하면 움직이지 않는다', run() {
    const { scene: s, names } = truss();
    at(s, names.a).fixed = true;
    at(s, names.c).fixed = true;
    const before = { ...at(s, names.d) };
    dragTo(s, node(names.d), { x: 0, y: -200 });
    checkScene(s);
    close(Math.hypot(at(s, names.d).x - before.x, at(s, names.d).y - before.y), 0, '움직인 거리', 0.1);
  } },
  { group: '트러스', name: '링크를 끌면 평행이동한다', run() {
    const { scene: s, names } = truss();
    const l = findLink(s, names.a, names.b);
    const before = cloneScene(s);
    dragTo(s, linkItem(l.id, 0.3), { x: 40, y: 140 });
    checkScene(s);
    for (const id of [names.a, names.b]) {
      close(at(s, id).x - at(before, id).x, 40 - (-90 + 0.3 * 90), `노드 ${id} x 이동`, 0.1);
      close(at(s, id).y - at(before, id).y, 100, `노드 ${id} y 이동`, 0.1);
    }
  } },
  { group: '트러스', name: '고정점이 없으면 면을 끌 때 통째로 평행이동한다', run() {
    const { scene: s, names } = truss();
    const before = cloneScene(s);
    ok(dragTo(s, face(s.faces[0].id), { x: 5, y: 120 }).reached, '도달해야 함');
    checkScene(s);
    const move = { x: at(s, names.a).x - at(before, names.a).x, y: at(s, names.a).y - at(before, names.a).y };
    for (const id of [names.b, names.d]) {
      close(at(s, id).x - at(before, id).x, move.x, `노드 ${id} x 이동`, 0.1);
      close(at(s, id).y - at(before, id).y, move.y, `노드 ${id} y 이동`, 0.1);
    }
  } },
  { group: '트러스', name: '꼭짓점 하나가 고정된 면은 그 점을 축으로 돈다', run() {
    const { scene: s, names } = truss();
    at(s, names.a).fixed = true;
    const start = { x: -30, y: 25 };
    const d = new DragSession(s, face(s.faces[0].id), start);
    const radius = Math.hypot(60, 15);
    ok(d.move({ x: -90, y: 40 - radius }).reached, '도달해야 함');
    d.end();
    checkScene(s);
    ok(at(s, names.a).x === -90 && at(s, names.a).y === 40, '고정점이 그대로여야 함');
    const turn = -Math.PI / 2 + Math.atan2(15, 60);
    close(at(s, names.b).x, -90 + 90 * Math.cos(turn), '돌아간 꼭짓점 x', 0.2);
    close(at(s, names.b).y, 40 + 90 * Math.sin(turn), '돌아간 꼭짓점 y', 0.2);
  } },
  { group: '트러스', name: '다른 삼각형의 노드가 고정이어도 면을 끌면 그 점을 축으로 돈다', run() {
    const { scene: s, names } = truss();
    at(s, names.c).fixed = true;
    const before = { ...at(s, names.a) };
    dragTo(s, face(s.faces[0].id), { x: 60, y: 200 });
    checkScene(s);
    ok(at(s, names.c).x === 90 && at(s, names.c).y === 40, '고정점이 그대로여야 함');
    ok(Math.hypot(at(s, names.a).x - before.x, at(s, names.a).y - before.y) > 60, '면이 돌아야 함');
  } },
  { group: '트러스', name: '꼭짓점 둘이 고정된 삼각형은 제자리에 있고, 셋 다 고정이면 거부한다', run() {
    const { scene: s, names } = truss();
    at(s, names.a).fixed = true;
    at(s, names.d).fixed = true;
    const before = cloneScene(s);
    dragTo(s, face(s.faces[0].id), { x: 0, y: 200 });
    checkScene(s);
    for (const n of s.nodes) close(Math.hypot(n.x - at(before, n.id).x, n.y - at(before, n.id).y), 0, `노드 ${n.id} 이동`, 0.1);
    at(s, names.b).fixed = true;
    ok(!dragTo(s, face(s.faces[0].id), { x: 0, y: 200 }).ok, '거부해야 함');
  } },
  { group: '트러스', name: '길이 변경은 끄는 노드의 링크만 바꾼다', run() {
    const { scene: s, names } = truss();
    const before = cloneScene(s);
    dragTo(s, node(names.d), { x: -60, y: -90 }, { lengthChange: true, editMode: true });
    checkScene(s);
    for (const l of s.links) {
      const old = before.links.find((k) => k.id === l.id).length;
      if (l.a !== names.d && l.b !== names.d) close(l.length, old, `링크 ${l.id} 길이`);
    }
    close(gap(s, names.a, names.d), Math.hypot(30, 130), '새 길이');
    close(findLink(s, names.a, names.d).maxLength, Math.hypot(30, 130), '새 최대 길이');
  } },
  { group: '트러스', name: '무작위 드래그 150회', run() { shake(truss().scene, { seed: 21, count: 150 }); } },
  { group: '트러스', name: '길이 변경을 섞은 무작위 드래그 150회', run() {
    shake(truss().scene, { seed: 22, count: 150, lengthChange: true });
  } },

  // ── 폐곡선 ─────────────────────────────────────────────
  { group: '폐곡선', name: '꼭짓점을 끌어도 고리가 끊어지지 않는다', run() {
    const { scene: s, names } = polygon();
    const r = dragTo(s, node(names.p1), { x: 90, y: -150 });
    ok(r.reached, '목표에 도달해야 함');
    checkScene(s);
  } },
  { group: '폐곡선', name: '반대편을 고정하고 끌면 일직선까지만 펴진다', run() {
    const { scene: s, names } = polygon();
    at(s, names.p4).fixed = true;
    dragTo(s, node(names.p1), { x: 0, y: -600 });
    checkScene(s);
    close(gap(s, names.p1, names.p4), 225, '세 링크가 펴진 거리', 1.5);
  } },
  { group: '폐곡선', name: '안쪽으로 눌러 접었다 펼 수 있다', run() {
    const { scene: s, names } = polygon();
    at(s, names.p3).fixed = true;
    at(s, names.p5).fixed = true;
    ok(dragTo(s, node(names.p1), { x: 6, y: 40 }).reached, '안쪽 위치에 도달해야 함');
    checkScene(s);
    ok(dragTo(s, node(names.p1), { x: 0, y: -70 }).reached, '바깥 위치에 도달해야 함');
    checkScene(s);
  } },
  { group: '폐곡선', name: '꼭짓점 하나를 고정하고 면을 끌면 모양을 유지한 채 그 점을 축으로 돈다', run() {
    const { scene: s, names } = polygon();
    at(s, names.p4).fixed = true;
    const pivot = { ...at(s, names.p4) };
    const across = gap(s, names.p1, names.p3);
    dragTo(s, face(s.faces[0].id), { x: 90, y: 75 });
    checkScene(s);
    ok(at(s, names.p4).x === pivot.x && at(s, names.p4).y === pivot.y, '고정점이 그대로여야 함');
    close(at(s, names.p1).x, 150, '맞은편 꼭짓점 x', 0.3);
    close(gap(s, names.p1, names.p3), across, '대각선 길이', 0.1);
  } },
  { group: '폐곡선', name: '꼭짓점 둘을 고정하고 면을 끌면 나머지만 길이를 지키며 움직인다', run() {
    const { scene: s, names } = polygon();
    at(s, names.p3).fixed = true;
    at(s, names.p4).fixed = true;
    const before = cloneScene(s);
    dragTo(s, face(s.faces[0].id), { x: 40, y: 10 });
    checkScene(s);
    for (const id of [names.p3, names.p4]) ok(at(s, id).x === at(before, id).x && at(s, id).y === at(before, id).y, '고정점이 그대로여야 함');
    ok(at(s, names.p6).x - at(before, names.p6).x > 20, '자유로운 꼭짓점이 따라와야 함');
  } },
  { group: '폐곡선', name: '변을 끌면 고리 전체가 따라온다', run() {
    const { scene: s, names } = polygon();
    dragTo(s, linkItem(findLink(s, names.p1, names.p2).id), { x: 160, y: -120 });
    checkScene(s);
  } },
  { group: '폐곡선', name: '무작위 드래그 150회', run() { shake(polygon().scene, { seed: 31, count: 150 }); } },
  { group: '폐곡선', name: '한 점 고정 + 길이 변경을 섞은 무작위 드래그 150회', run() {
    const { scene, names } = polygon();
    shake(scene, { seed: 32, count: 150, lengthChange: true, fix: [names.p4] });
  } },
  { group: '폐곡선', name: '12각형 무작위 드래그 100회', run() { shake(polygon(12).scene, { seed: 33, count: 100 }); } },

  // ── 원 ─────────────────────────────────────────────────
  { group: '원', name: '고정점 없는 원4는 중심을 두고 한 축만 늘어난다', run() {
    const { s, c } = circle4();
    dragTo(s, node(c.top), { x: 20, y: -60 }, { lengthChange: true, editMode: true });
    checkScene(s);
    close(at(s, c.center).x, 0, '중심 x');
    close(at(s, c.center).y, 0, '중심 y');
    close(c.width, 60, '가로 지름');
  } },
  { group: '원', name: '반대편이 고정이면 그 점을 축으로 회전하고 늘어난다', run() {
    const { s, c } = circle4();
    at(s, c.bottom).fixed = true;
    dragTo(s, node(c.top), { x: 50, y: -45 }, { lengthChange: true, editMode: true });
    checkScene(s);
    close(at(s, c.top).x, 50, '위 노드 x');
    close(c.height, Math.hypot(50, 70), '세로 지름');
  } },
  { group: '원', name: '직각 노드 하나가 고정이면 크기를 두고 회전한다', run() {
    const { s, c } = circle4();
    at(s, c.right).fixed = true;
    dragTo(s, node(c.top), { x: 60, y: -60 }, { lengthChange: true, editMode: true });
    checkScene(s);
    close(c.height, 50, '세로 지름');
    close(c.width, 60, '가로 지름');
  } },
  { group: '원', name: '둘 이상 고정이면 현재 축으로만 늘어난다', run() {
    const { s, c } = circle4();
    at(s, c.left).fixed = true;
    at(s, c.right).fixed = true;
    dragTo(s, node(c.top), { x: 80, y: -70 }, { lengthChange: true, editMode: true });
    checkScene(s);
    close(at(s, c.top).x, 0, '위 노드 x');
    close(at(s, c.top).y, -70, '위 노드 y');
  } },
  { group: '원', name: '중심을 지나쳐 끌어도 접히거나 뒤집히지 않는다', run() {
    const { s, c } = circle4();
    dragTo(s, node(c.top), { x: 3, y: 60 }, { lengthChange: true, editMode: true });
    checkScene(s);
    const two = stickman();
    dragTo(two.scene, node(two.names.headTop), { x: 0, y: 40 }, { lengthChange: true });
    checkScene(two.scene);
  } },
  { group: '원', name: '고정 노드에 링크로 매달린 원은 평소에는 돌고, 길이 변경 때는 고정이다', run() {
    const { s, c } = circle4();
    const anchor = addNode(s, 0, 65, { fixed: true });
    addLink(s, c.bottom, anchor);
    dragTo(s, node(c.top), { x: 90, y: 40 });
    checkScene(s);
    ok(Math.abs(at(s, c.bottom).x) > 5, '아래 노드가 돌아야 함');
    const bottom = { ...at(s, c.bottom) };
    const top = at(s, c.top);
    dragTo(s, node(c.top), { x: top.x + 20, y: top.y - 10 }, { lengthChange: true, editMode: true });
    checkScene(s);
    close(Math.hypot(at(s, c.bottom).x - bottom.x, at(s, c.bottom).y - bottom.y), 0, '아래 노드가 움직인 거리');
  } },
  { group: '원', name: '일반 모드에서는 최대 지름을 넘지 않는다', run() {
    const { s, c } = circle4();
    dragTo(s, node(c.top), { x: 0, y: -12 }, { lengthChange: true });
    close(c.height, 24, '줄인 세로 지름');
    at(s, c.bottom).fixed = true;
    dragTo(s, node(c.top), { x: 0, y: -300 }, { lengthChange: true });
    close(c.height, 50, '최대 세로 지름');
    checkScene(s);
  } },
  { group: '원', name: '무작위 드래그 120회(길이 변경 포함)', run() {
    const { s, c } = circle4();
    const n = addNode(s, 0, 80);
    addLink(s, c.bottom, n);
    addLink(s, n, addNode(s, 40, 110));
    const rand = random(41);
    for (let i = 0; i < 120; i++) {
      const pick = [c.top, c.bottom, c.left, c.right, n][Math.floor(rand() * 5)];
      const p = at(s, pick);
      dragTo(s, node(pick), { x: p.x + (rand() - 0.5) * 120, y: p.y + (rand() - 0.5) * 120 }, { lengthChange: rand() < 0.5, editMode: rand() < 0.5 });
      checkScene(s);
    }
  } },

  // ── 규칙 ───────────────────────────────────────────────
  { group: '규칙', name: '비율: 끝을 끌면 중심은 제자리, 양쪽이 같은 비율로 준다', run() {
    const { s, p, m, q } = bar({ a: 40, b: 20, maxA: 40, maxB: 20 });
    dragTo(s, node(p), { x: -10, y: -10 });
    checkScene(s);
    close(at(s, m).x, 0, '중심 x');
    close(gap(s, m, q), Math.hypot(10, 10) / 2, '셋째 쪽 길이');
  } },
  { group: '규칙', name: '비율: 줄인 팔을 다시 최대 길이까지 늘리고, 그다음에는 중심이 끌려온다', run() {
    const { s, p, m, la, lb } = bar();
    dragTo(s, node(p), { x: -12, y: 0 });
    dragTo(s, node(p), { x: -40, y: 0 });
    close(s.links.find((l) => l.id === la).length, 40, '다시 늘린 길이');
    close(at(s, m).x, 0, '중심 x');
    dragTo(s, node(p), { x: -100, y: 0 });
    checkScene(s);
    close(at(s, m).x, -60, '끌려온 중심 x', 0.2);
    close(s.links.find((l) => l.id === lb).length, 40, '셋째 쪽 길이');
  } },
  { group: '규칙', name: '비율: 최대 길이가 다르면 먼저 닿는 쪽에서 멈춘다', run() {
    const { s, p, m, la, lb } = bar({ a: 20, b: 20, maxA: 60, maxB: 30 });
    at(s, m).fixed = true;
    dragTo(s, node(p), { x: -200, y: 0 });
    checkScene(s);
    close(s.links.find((l) => l.id === la).length, 30, '첫 쪽 길이');
    close(s.links.find((l) => l.id === lb).length, 30, '셋째 쪽 길이');
  } },
  { group: '규칙', name: '비율: 반대쪽 끝이 고정이면 중심이 비율 위치로 간다', run() {
    const { s, p, m, q } = bar({ a: 40, b: 20, maxA: 60, maxB: 30 });
    at(s, q).fixed = true;
    dragTo(s, node(p), { x: -10, y: 24 });
    checkScene(s);
    close(at(s, m).x, 10, '중심 x');
    close(at(s, m).y, 8, '중심 y');
    dragTo(s, node(p), { x: -300, y: 0 });
    checkScene(s);
    close(gap(s, p, q), 90, '양쪽 최대 길이의 합', 0.2);
  } },
  { group: '규칙', name: '비율: 중심을 끌면 길이 변경 상태에서도 두 길이를 유지한다', run() {
    for (const lengthChange of [false, true]) {
      const { s, p, m, q } = bar({ a: 40, b: 20, maxA: 80, maxB: 80 });
      dragTo(s, node(m), { x: 30, y: 50 }, { lengthChange, editMode: true });
      checkScene(s);
      close(gap(s, p, m), 40, '첫 쪽 길이');
      close(gap(s, m, q), 20, '셋째 쪽 길이');
    }
  } },
  { group: '규칙', name: '비율: 중심을 끌면 양 끝은 길이 비율과 일직선을 지키며 각자 자연스럽게 따라온다', run() {
    const slide = (s, id, dx, dy) => {
      const p = { ...at(s, id) };
      const d = new DragSession(s, node(id), p);
      for (let i = 1; i <= 20; i++) {
        ok(d.move({ x: p.x + (dx * i) / 20, y: p.y + (dy * i) / 20 }).reached, '도달해야 함');
        checkScene(s);
      }
      d.end();
    };
    for (const forearm of [false, true]) {
      const { s, p, m, q } = bar({ a: 40, b: 20, maxA: 40, maxB: 20 });
      if (forearm) addLink(s, p, addNode(s, -40, 30));
      const before = cloneScene(s);
      slide(s, m, 0, 60);
      close(gap(s, p, m), 40, '첫 쪽 길이');
      close(gap(s, m, q), 20, '셋째 쪽 길이');
      const moved = (id) => Math.hypot(at(s, id).x - at(before, id).x, at(s, id).y - at(before, id).y);
      ok(Math.abs(moved(p) - moved(q)) > 1, '양 끝이 똑같이 움직일 필요는 없음');
    }
    const { scene: s, names } = stickman();
    slide(s, names.shoulder, 0, 50);
  } },
  { group: '규칙', name: '비율: 한쪽 끝이 고정이면 중심을 끌 때 고정점을 축으로 돈다', run() {
    const { s, p, m } = bar();
    at(s, p).fixed = true;
    ok(dragTo(s, node(m), { x: -40, y: 90 }).reached, '도달해야 함');
    checkScene(s);
    close(at(s, m).x, -40, '중심 x', 0.2);
    close(at(s, m).y, 40, '중심 y', 0.2);
  } },
  { group: '규칙', name: '비율: 다른 노드에 끌려갈 때는 길이를 유지한다', run() {
    const { s, p, m } = bar({ maxA: 80, maxB: 80 });
    const tip = addNode(s, -40, 30);
    addLink(s, p, tip);
    dragTo(s, node(tip), { x: -5, y: 10 });
    checkScene(s);
    close(gap(s, p, m), 40, '첫 쪽 길이');
  } },
  { group: '규칙', name: '비율과 각도가 같은 중심에 있어도 함께 지켜진다', run() {
    const { s, p, m, q } = bar();
    const leg = addNode(s, 10, 40);
    addLink(s, m, leg);
    ok(addRule(s, 'angle', [p, m, leg]).ok, '각도 규칙 추가');
    dragTo(s, node(leg), { x: -30, y: 30 });
    checkScene(s);
    const value = s.rules.find((r) => r.type === 'angle').value;
    dragTo(s, node(q), { x: 20, y: -30 });
    checkScene(s);
    ok(Math.abs(s.rules.find((r) => r.type === 'angle').value - value) > 0.1, '비율을 따라 움직인 첫 노드의 새 각도가 저장되어야 함');
  } },
  { group: '규칙', name: '각도의 첫 노드가 고정이어도 비율의 끝을 끌면 중심은 제자리다', run() {
    for (const held of ['없음', '영구', '임시']) {
      for (const pull of ['first', 'third']) {
        const { s, p, m, q } = bar();
        const leg = addNode(s, 0, 40);
        addLink(s, m, leg);
        ok(addRule(s, 'angle', [leg, m, q]).ok, '각도 규칙 추가');
        if (held === '영구') at(s, leg).fixed = true;
        const value = () => s.rules.find((r) => r.type === 'angle').value;
        const before = value();
        const id = pull === 'first' ? p : q;
        const x = Math.sign(at(s, id).x) * 15;
        const result = dragTo(s, node(id), { x, y: 15 }, { tempFixed: held === '임시' ? [leg] : [] });
        checkScene(s);
        ok(result.reached, `${held} 고정: 목표에 도달해야 함`);
        close(at(s, m).x, 0, `${held} 고정: 중심 x`);
        close(at(s, m).y, 0, `${held} 고정: 중심 y`);
        if (held === '없음') close(value(), before, '첫 노드가 돌아 사이각을 지켜야 함', 0.001);
        else ok(Math.abs(value() - before) > 0.1, `${held} 고정: 새 각도가 저장되어야 함`);
      }
    }
  } },
  { group: '규칙', name: '비율 규칙끼리 이어지면 연쇄해서 변한다', run() {
    const { s, p, q, m } = bar();
    const m2 = addNode(s, 40, 30);
    const r2 = addNode(s, 40, 60);
    addLink(s, q, m2);
    addLink(s, m2, r2);
    ok(addRule(s, 'ratio', [q, m2, r2]).ok, '둘째 비율 규칙 추가');
    dragTo(s, node(p), { x: -36, y: -6 });
    checkScene(s);
    close(at(s, m).x, 0, '첫 중심 x');
    close(at(s, m2).y, 30, '둘째 중심 y');
    close(at(s, q).y, 6, '따라온 끝 y');
  } },
  { group: '규칙', name: '비율 규칙끼리 링크를 함께 쓰면 이어진 링크도 같은 비율로 변한다', run() {
    for (const [pick, x] of [['elbowR', 20], ['elbowL', -20], ['handL', -50]]) {
      const { scene: s, names: n } = stickman();
      ok(addRule(s, 'ratio', [n.shoulder, n.elbowL, n.handL]).ok, '둘째 비율 규칙 추가');
      const center = { ...at(s, n.shoulder) };
      const value = s.rules.at(-1).value;
      const result = dragTo(s, node(at(s, n[pick]).id), { x, y: 16 });
      ok(result.ok && result.reached, `${pick}: 목표에 닿아야 함`);
      checkScene(s);
      close(findLink(s, n.elbowL, n.handL).length, value * findLink(s, n.shoulder, n.elbowL).length, `${pick}: 이어진 링크 길이`);
      if (pick !== 'handL') close(Math.hypot(at(s, n.shoulder).x - center.x, at(s, n.shoulder).y - center.y), 0, `${pick}: 중심 이동`);
    }
  } },
  { group: '규칙', name: '추가할 때 잘못된 선택을 거부한다', run() {
    const { s, p, m, q } = bar();
    const n = addNode(s, 0, 50);
    ok(!addRule(s, 'ratio', [p, m, q]).ok, '중복 비율 규칙 거부');
    ok(!addRule(s, 'ratio', [p, m, n]).ok, '링크가 없는 비율 규칙 거부');
    ok(!addRule(s, 'slider', [n, p, q]).ok, '링크가 아닌 선분 거부');
    ok(!addRule(s, 'angle', [p, m, p]).ok, '같은 노드 거부');
    ok(addRule(s, 'slider', [n, p, m]).ok, '슬라이더 추가');
    close(onSegment(s, n, p, m).off, 0, '슬라이더가 선분 위로 옮겨짐');
    ok(!addRule(s, 'slider', [n, m, q]).ok, '이미 슬라이더인 노드 거부');
  } },
  { group: '규칙', name: '비율 규칙을 추가하면 셋째 노드가 길이를 유지한 채 맞은편으로 간다', run() {
    const s = createScene();
    const p = addNode(s, -30, 0);
    const m = addNode(s, 0, 0);
    const q = addNode(s, 5, 20);
    addLink(s, p, m);
    addLink(s, m, q);
    const length = gap(s, m, q);
    ok(addRule(s, 'ratio', [p, m, q]).ok, '규칙 추가');
    close(at(s, q).x, length, '옮겨진 셋째 노드 x', 0.1);
    checkScene(s);
    at(s, q).fixed = true;
  } },

  { group: '규칙', name: '옮길 노드가 고정이면 규칙을 거부하고 장면을 그대로 둔다', run() {
    const s = createScene();
    const p = addNode(s, -30, 0);
    const m = addNode(s, 0, 0);
    const q = addNode(s, 5, 20, { fixed: true });
    addLink(s, p, m);
    addLink(s, m, q);
    const n = addNode(s, -10, 40, { fixed: true });
    const before = JSON.stringify(s);
    ok(!addRule(s, 'ratio', [p, m, q]).ok, '고정된 셋째 노드 거부');
    ok(!addRule(s, 'slider', [n, p, m]).ok, '고정된 슬라이더 노드 거부');
    ok(JSON.stringify(s) === before, '장면이 그대로여야 함');
    const c = addNode(s, 0, 0);
    ok(!addRule(s, 'angle', [p, m, c]).ok, '겹친 노드 거부');
    ok(!addRule(s, 'angle', [p, m, m]).ok, '같은 노드 거부');
  } },
  { group: '규칙', name: '길이 때문에 옮길 수 없으면 거부하고 장면을 그대로 둔다', run() {
    const s = createScene();
    const a = addNode(s, 0, 0);
    const b = addNode(s, 100, 0);
    const n = addNode(s, 50, 60);
    const anchor = addNode(s, 50, 90, { fixed: true });
    addLink(s, a, b);
    addLink(s, n, anchor);
    const before = JSON.stringify(s);
    ok(!addRule(s, 'slider', [n, a, b]).ok, '닿지 않는 슬라이더 거부');
    ok(JSON.stringify(s) === before, '장면이 그대로여야 함');
  } },
  { group: '규칙', name: '규칙을 지우면 더는 적용되지 않는다', run() {
    const { s, p, m, q } = bar();
    const rule = s.rules[0].id;
    removeRule(s, rule);
    ok(s.rules.length === 0, '규칙이 없어야 함');
    const before = { ...at(s, q) };
    dragTo(s, node(p), { x: -20, y: 34 });
    checkScene(s);
    close(Math.hypot(at(s, q).x - before.x, at(s, q).y - before.y), 0, '셋째 노드 이동', 8);
    ok(Math.abs(angleAt(s, p, m, q) - Math.PI) > 0.3, '일직선이 아니어도 됨');
  } },

  // ── 공통 ───────────────────────────────────────────────
  { group: '공통', name: '일반 모드 길이 변경은 1px부터 최대 길이까지다', run() {
    const s = createScene();
    const a = addNode(s, 0, 0, { fixed: true });
    const b = addNode(s, 50, 0);
    const id = addLink(s, a, b);
    const l = s.links.find((k) => k.id === id);
    dragTo(s, node(b), { x: 0.2, y: 0 }, { lengthChange: true });
    ok(l.length >= 0.95 && l.length < 2, `하한 근처까지 줄어야 함(${l.length.toFixed(2)})`);
    dragTo(s, node(b), { x: 300, y: 0 }, { lengthChange: true });
    close(l.length, 50, '최대 길이');
    dragTo(s, node(b), { x: 90, y: 0 }, { lengthChange: true, editMode: true });
    close(l.maxLength, 90, '편집 모드의 새 최대 길이');
  } },
  { group: '공통', name: '고정점에 매달린 노드는 반대편까지 원을 따라 돈다', run() {
    const s = createScene();
    const a = addNode(s, 0, 0, { fixed: true });
    const b = addNode(s, 50, 0);
    addLink(s, a, b);
    ok(dragTo(s, node(b), { x: -200, y: 0 }).reached, '도달해야 함');
    close(at(s, b).x, -50, 'x');
  } },
  { group: '공통', name: '곧게 펴진 팔도 다시 접힌다', run() {
    const s = createScene();
    const a = addNode(s, 0, 0, { fixed: true });
    const b = addNode(s, 50, 0);
    const c = addNode(s, 100, 0);
    addLink(s, a, b);
    addLink(s, b, c);
    ok(dragTo(s, node(c), { x: 40, y: 0 }).reached, '도달해야 함');
    checkScene(s);
  } },
  { group: '공통', name: '링크를 잡은 곳이 손가락을 그대로 따라간다', run() {
    const { scene: s, names } = truss();
    const l = findLink(s, names.a, names.b);
    // 링크에서 5px 떨어진 곳을 눌러도 그 간격을 유지한다.
    const d = new DragSession(s, { kind: 'link', id: l.id }, { x: -60, y: 45 });
    ok(d.move({ x: -20, y: 105 }).reached, '도달해야 함');
    d.end();
    checkScene(s);
    close(at(s, names.a).x, -50, '왼쪽 끝 x', 0.1);
    close(at(s, names.a).y, 100, '왼쪽 끝 y', 0.1);
  } },
  { group: '공통', name: '마지막 확인이 링크, 원, 규칙의 오차를 모두 잡아낸다', run() {
    const error = (break_) => {
      const { scene: s, names } = stickman();
      const { start, index, variants } = compile(s, { item: node(names.neck), target: { x: 0, y: 0 } });
      const move = (id) => { start[2 * index.get(id)] += 9; start[2 * index.get(id) + 1] += 9; };
      if (break_) move(break_(names, s));
      return largestError(start, variants.at(-1).constraints);
    };
    ok(error(null) < 0.01, '정상 자세는 오차가 없어야 함');
    ok(error((n) => n.footL) > SOLVER.severe, '링크 길이 오차');
    ok(error((n, s) => s.circles[0].right) > SOLVER.severe, '원 모양 오차');
    ok(error((n) => n.shoulder) > SOLVER.severe, '슬라이더와 비율 오차');
  } },
  { group: '공통', name: '임시 고정 노드는 움직이지 않는다', run() {
    const { scene: s, names } = stickman();
    const hip = { ...at(s, names.hip) };
    dragTo(s, node(names.handL), { x: -200, y: -200 }, { tempFixed: [names.hip] });
    checkScene(s);
    ok(at(s, names.hip).x === hip.x && at(s, names.hip).y === hip.y, '골반이 그대로여야 함');
  } },
  { group: '공통', name: '단계 수를 제한해도 이어서 부르면 같은 목표에 도달한다', run() {
    const { scene: s, names } = stickman();
    const p = at(s, names.handR);
    const d = new DragSession(s, node(names.handR), { x: p.x, y: p.y }, { maxSteps: 3 });
    let r = d.move({ x: 160, y: -60 });
    ok(r.pending, '한 번에 다 가지 않아야 함');
    for (let i = 0; i < 40 && r.pending; i++) r = d.move({ x: 160, y: -60 });
    d.end();
    ok(r.reached, '결국 도달해야 함');
    checkScene(s);
  } },
  { group: '공통', name: '계산 시간을 제한해도 정상 위치만 돌려주고 이어서 도달한다', run() {
    const { scene: s, names } = stickman();
    const p = at(s, names.handR);
    const d = new DragSession(s, node(names.handR), { x: p.x, y: p.y }, { maxMs: 0 });
    let r = d.move({ x: 160, y: -60 });
    ok(r.pending, '한 번에 다 가지 않아야 함');
    for (let i = 0; i < 200 && r.pending; i++) {
      ok(r.ok && r.error < EPS, '중간 위치도 길이를 지켜야 함');
      r = d.move({ x: 160, y: -60 });
    }
    d.end();
    ok(r.reached, '결국 도달해야 함');
    checkScene(s);
  } },
  { group: '공통', name: '솔버는 장면을 고치지 않는다', run() {
    const { scene: s, names } = stickman();
    const before = JSON.stringify(s);
    const r = solve(s, { item: node(names.handL), target: { x: -100, y: -100 } });
    ok(r.ok && JSON.stringify(s) === before, '장면이 그대로여야 함');
  } },
  { group: '공통', name: '숫자가 아닌 목표는 버리고 자세를 유지한다', run() {
    const { scene: s, names } = stickman();
    const r = solve(s, { item: node(names.handL), target: { x: NaN, y: 0 } });
    ok(r.severe && !r.ok, '심각 오차로 알려야 함');
    checkScene(s);
  } },
  { group: '공통', name: '드래그 중 길이 변경을 켰다 꺼도 자세가 튀지 않는다', run() {
    const { scene: s, names } = polygon();
    const p = at(s, names.p1);
    const d = new DragSession(s, node(names.p1), { x: p.x, y: p.y });
    d.move({ x: 20, y: -80 });
    d.setOptions({ lengthChange: true });
    d.move({ x: 20, y: -60 });
    const pose = cloneScene(s);
    d.setOptions({ lengthChange: false });
    d.move({ x: 20, y: -60 });
    d.end();
    checkScene(s);
    for (const n of s.nodes) close(Math.hypot(n.x - at(pose, n.id).x, n.y - at(pose, n.id).y), 0, `노드 ${n.id} 이동`, 0.1);
  } },
  { group: '공통', name: '노드 100개 트러스를 끄는 계산이 한 프레임(16.7ms) 안에 끝난다', run() {
    const s = createScene();
    const ids = [];
    for (let i = 0; i < 100; i++) ids.push(addNode(s, i * 15, i % 2 ? -26 : 0));
    for (let i = 0; i < 99; i++) addLink(s, ids[i], ids[i + 1]);
    for (let i = 0; i < 98; i++) addLink(s, ids[i], ids[i + 2]);
    addFace(s, ids.slice(0, 3));
    at(s, ids[0]).fixed = true;
    const session = new DragSession(s, node(ids[99]), { ...at(s, ids[99]) });
    const from = { ...at(s, ids[99]) };
    const times = [];
    for (let i = 1; i <= 40; i++) {
      const t = performance.now();
      session.move({ x: from.x - i * i * 0.1, y: from.y + i * 8 });
      times.push(performance.now() - t);
    }
    session.end();
    checkScene(s);
    times.sort((p, q) => p - q);
    ok(times[20] < 16.7, `중간값 ${times[20].toFixed(1)}ms`);
    return `중간값 ${times[20].toFixed(1)}ms`;
  } },
];
