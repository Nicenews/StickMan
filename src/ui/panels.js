/** 왼쪽의 요소 목록과 오른쪽의 속성·기준점·순서·규칙 목록 */
import { findItem, getNode } from '../core/model.js';
import { stackOf } from '../core/elements.js';
import { h, icon } from './dom.js';

const RULES = { angle: '각도', ratio: '비율', slider: '슬라이더' };
const show = (n) => String(Math.round(n * 100) / 100);
const same = (a, b) => a?.kind === b?.kind && a?.id === b?.id;

const nameOf = (kind, e) => ({
  node: () => `노드 ${e.id}`,
  link: () => `링크 ${e.id}`,
  circle: () => `${e.kind === 'circle4' ? '원4' : '원2'} ${e.id}`,
  face: () => `면 ${e.id}`,
  rule: () => `${RULES[e.type]} ${e.id}`,
}[kind]());

/** 노드 상태를 짧게 */
function nodeNote(scene, n) {
  const slider = scene.rules.find((r) => r.type === 'slider' && r.nodes[0] === n.id);
  return [n.id === scene.baseNode && '기준점', n.fixed && '고정', slider && (slider.locked ? '잠금' : '슬라이더')].filter(Boolean).join(', ');
}

/**
 * 내용이 달라졌을 때만 다시 그리는 목록. 갱신 함수는 항목 수를 돌려준다.
 * @param {HTMLElement} box @param {(scene:any)=>{kind:string, id:number, name:string, note:string, icon?:string}[]} rowsOf
 */
function list(box, editor, rowsOf, empty) {
  let drawn = '';
  return () => {
    const rows = rowsOf(editor.scene);
    const key = JSON.stringify([rows, editor.selection]);
    if (key === drawn) return rows.length;
    drawn = key;
    box.replaceChildren(...(rows.length ? rows.map((r) => h('li', {}, h('button', {
      type: 'button', class: 'row', 'aria-pressed': String(same(r, editor.selection)), onclick: () => editor.select({ kind: r.kind, id: r.id }),
    }, r.icon ? icon(r.icon) : null, h('span', {}, r.name), h('small', {}, r.note)))) : [h('li', { class: 'empty' }, empty)]));
    box.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
    return rows.length;
  };
}

/** 요소 목록: 링크·원·면은 앞에 있는 것부터, 그다음 노드 */
export function elementList(box, editor) {
  return list(box, editor, (scene) => [
    ...stackOf(scene).reverse().map(({ kind, element: e }) => ({
      kind, id: e.id, name: nameOf(kind, e), icon: kind === 'circle' ? e.kind : kind,
      note: kind === 'link' ? `노드 ${e.a}, ${e.b}` : kind === 'face' ? `노드 ${e.nodes.length}개` : '',
    })),
    ...scene.nodes.filter((n) => !n.internal).map((n) => ({ kind: 'node', id: n.id, name: nameOf('node', n), icon: 'node', note: nodeNote(scene, n) })),
  ], '왼쪽 위의 도구로 요소를 추가하세요');
}

export function ruleList(box, editor) {
  return list(box, editor, (scene) => scene.rules.map((r) => ({
    kind: 'rule', id: r.id, name: nameOf('rule', r), note: `노드 ${r.nodes.join(', ')}`,
  })), '규칙이 없습니다');
}

/** 속성 입력칸. 고른 요소가 그대로면 값만 바꿔 끼워 입력을 방해하지 않는다. */
export function propertyPanel(box, editor) {
  let drawn = '';
  let syncs = [];

  const field = (label, input) => h('label', { class: 'field' }, h('span', {}, label), input);

  const number = (label, get, set, { min, max, step = 1, unit = 'px' } = {}) => {
    const input = h('input', { type: 'number', step: 'any', min, max, id: `p-${label.replace(/\s/g, '')}`, autocomplete: 'off' });
    const sync = (force = false) => { if (force || document.activeElement !== input) input.value = show(get()); };
    input.addEventListener('change', () => {
      if (input.value.trim() !== '') set(input.valueAsNumber);
      sync(true);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
      if (e.key === 'Escape') { sync(true); input.blur(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        set(get() + (e.key === 'ArrowUp' ? step : -step));
        sync(true);
      }
    });
    syncs.push(sync);
    return field(label, h('span', { class: 'number' }, input, h('i', {}, unit)));
  };

  const color = (label, get, set) => {
    const input = h('input', { type: 'color', id: `p-${label.replace(/\s/g, '')}`, onchange: () => set(input.value) });
    syncs.push(() => { if (document.activeElement !== input) input.value = get(); });
    return field(label, input);
  };

  const toggle = (label, get, act) => {
    const button = h('button', { type: 'button', onclick: act }, label);
    syncs.push(() => button.setAttribute('aria-pressed', String(get())));
    return button;
  };

  const text = (get) => {
    const p = h('p', { class: 'note' });
    syncs.push(() => { p.textContent = get(); });
    return p;
  };

  /** 종류마다 보일 입력칸. find는 되돌리기 뒤에도 지금의 요소를 찾는다. */
  const builders = {
    node: (item, find) => [
      number('X', () => find().x, (v) => editor.setNodePosition(item.id, v, find().y)),
      number('Y', () => find().y, (v) => editor.setNodePosition(item.id, find().x, v)),
      toggle('고정', () => find().fixed || editor.scene.rules.some((r) => r.type === 'slider' && r.nodes[0] === item.id && r.locked), () => editor.toggleFixed(item.id)),
    ],
    link: (item, find) => [
      number('길이', () => find().length, (v) => editor.setLinkLength(item.id, v), { min: 1 }),
      number('굵기', () => find().width, (v) => editor.setStyle(item, { width: v }), { min: 0.5 }),
      color('색', () => find().color, (v) => editor.setStyle(item, { color: v })),
      text(() => `최대 길이 ${show(find().maxLength)}px, 노드 ${find().a}와 ${find().b}`),
    ],
    circle: (item, find) => [
      number('가로', () => find().width, (v) => editor.setCircleSize(item.id, { width: v }), { min: 1 }),
      number('세로', () => find().height, (v) => editor.setCircleSize(item.id, { height: v }), { min: 1 }),
      toggle('채움', () => find().filled, () => editor.setStyle(item, { filled: !find().filled })),
      color('채움 색', () => find().fill, (v) => editor.setStyle(item, { fill: v })),
      number('테두리 굵기', () => find().strokeWidth, (v) => editor.setStyle(item, { strokeWidth: v }), { min: 0 }),
      color('테두리 색', () => find().stroke, (v) => editor.setStyle(item, { stroke: v })),
    ],
    face: (item, find) => [
      color('색', () => find().color, (v) => editor.setStyle(item, { color: v })),
      number('불투명도', () => find().opacity * 100, (v) => editor.setStyle(item, { opacity: v / 100 }), { min: 0, max: 100, step: 5, unit: '%' }),
    ],
    rule: (item, find) => [
      text(() => {
        const { type, nodes: [a, b, c], value } = find();
        if (type === 'angle') return `노드 ${b}에서 ${a}와 ${c}의 사이각 ${show((value * 180) / Math.PI)}°`;
        if (type === 'ratio') return `노드 ${a}, ${b}, ${c}가 일직선. 양쪽 길이 1 : ${show(value)}`;
        return `노드 ${a}가 노드 ${b}와 ${c} 사이의 ${show(value * 100)}% 위치`;
      }),
      ...(find().type === 'slider' ? [toggle('잠금', () => find().locked, () => editor.toggleFixed(find().nodes[0]))] : []),
    ],
  };

  return () => {
    const item = editor.selection;
    const key = JSON.stringify(item);
    if (key !== drawn) {
      drawn = key;
      syncs = [];
      if (item) {
        const find = () => findItem(editor.scene, item);
        box.replaceChildren(h('h3', {}, nameOf(item.kind, find())), ...builders[item.kind](item, find));
      } else {
        const input = h('input', { type: 'text', id: 'p-name', maxlength: 100, autocomplete: 'off', placeholder: '객체', onchange: () => editor.setName(input.value) });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
        syncs.push(() => { if (document.activeElement !== input) input.value = editor.scene.name; });
        box.replaceChildren(h('h3', {}, '객체'), field('이름', input), h('p', { class: 'note' }, '요소를 누르면 속성이 보입니다.'));
      }
    }
    for (const sync of syncs) sync();
  };
}

/** 번호를 보일 노드: 고른 요소에 속한 노드 */
export function markedNodes(editor) {
  const { scene, selection } = editor;
  const element = findItem(scene, selection);
  if (!element) return [];
  const nodes = {
    node: () => [element.id],
    link: () => [element.a, element.b],
    circle: () => [element.top, element.bottom, element.left, element.right],
    face: () => element.nodes,
    rule: () => element.nodes,
  }[selection.kind]();
  return nodes.filter((id) => !getNode(scene, id).internal);
}
