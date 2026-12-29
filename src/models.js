/** 솔버 테스트 모델 */
import { addCircle, addFace, addLink, addNode, createScene } from './core/model.js';
import { addRule } from './core/rules.js';

const must = (result) => {
  if (!result.ok) throw new Error(result.reason);
  return result.id;
};

/** 원2 머리, 어깨 슬라이더, 위팔 비율 규칙, 오른쪽 무릎 각도 규칙이 있는 스틱맨 */
export function stickman() {
  const s = createScene('스틱맨');
  const neck = addNode(s, 0, 0);
  const hip = addNode(s, 0, 92);
  const shoulder = addNode(s, 0, 16);
  const elbowL = addNode(s, -34, 16);
  const elbowR = addNode(s, 34, 16);
  const handL = addNode(s, -48, 48);
  const handR = addNode(s, 48, 48);
  const kneeL = addNode(s, -18, 134);
  const kneeR = addNode(s, 18, 134);
  const footL = addNode(s, -26, 180);
  const footR = addNode(s, 26, 180);
  const limb = { width: 9 };
  const torso = addLink(s, neck, hip, { width: 11 });
  addLink(s, shoulder, elbowL, limb);
  addLink(s, shoulder, elbowR, limb);
  addLink(s, elbowL, handL, limb);
  addLink(s, elbowR, handR, limb);
  addLink(s, hip, kneeL, limb);
  addLink(s, hip, kneeR, limb);
  addLink(s, kneeL, footL, limb);
  addLink(s, kneeR, footR, limb);
  const head = addCircle(s, 'circle2', 0, -25, { bottomNode: neck });
  must(addRule(s, 'slider', [shoulder, neck, hip]));
  must(addRule(s, 'ratio', [elbowL, shoulder, elbowR]));
  must(addRule(s, 'angle', [footR, kneeR, hip]));
  s.baseNode = footL;
  const names = { neck, hip, shoulder, elbowL, elbowR, handL, handR, kneeL, kneeR, footL, footR };
  return { scene: s, names: { ...names, headTop: s.circles[0].top }, ids: { head, torso } };
}

/** 삼각형 3개로 된 트러스: 아래 노드 3개, 위 노드 2개 */
export function truss() {
  const s = createScene('삼각형 3개 트러스');
  const a = addNode(s, -90, 40);
  const b = addNode(s, 0, 40);
  const c = addNode(s, 90, 40);
  const d = addNode(s, -45, -38);
  const e = addNode(s, 45, -38);
  for (const [p, q] of [[a, b], [b, c], [d, e], [a, d], [d, b], [b, e], [e, c]]) addLink(s, p, q, { width: 7 });
  for (const f of [[a, b, d], [d, b, e], [b, c, e]]) addFace(s, f);
  return { scene: s, names: { a, b, c, d, e }, ids: {} };
}

/** 링크 6개가 고리로 이어진 다각형 */
export function polygon(count = 6) {
  const s = createScene('다각형 폐곡선');
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const t = (Math.PI * 2 * i) / count - Math.PI / 2;
    nodes.push(addNode(s, 75 * Math.cos(t), 75 * Math.sin(t)));
  }
  nodes.forEach((n, i) => addLink(s, n, nodes[(i + 1) % count], { width: 7 }));
  addFace(s, nodes, { opacity: 0.25 });
  return { scene: s, names: Object.fromEntries(nodes.map((n, i) => [`p${i + 1}`, n])), ids: {} };
}

export const MODELS = [
  { key: 'stickman', label: '스틱맨', make: stickman },
  { key: 'truss', label: '트러스', make: truss },
  { key: 'polygon', label: '폐곡선', make: () => polygon(6) },
];
