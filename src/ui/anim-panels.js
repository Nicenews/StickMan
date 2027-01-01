/** 애니메이터의 라이브러리, 레이어 목록, 속성 패널 */
import { findLayer, findObject, findSource } from '../anim/project.js';
import { h, icon } from './dom.js';
import { fields } from './fields.js';

const DEG = 180 / Math.PI;
const same = (a, b) => a?.kind === b?.kind && a?.id === b?.id;

/** 내용이 달라졌을 때만 다시 그린다. */
const whenChanged = (draw) => {
  let drawn = '';
  return (data) => {
    const key = JSON.stringify(data);
    if (key === drawn) return;
    drawn = key;
    draw(data);
  };
};

/** @param {(id:number) => void} place */
export function libraryList(box, animator, place) {
  const draw = whenChanged((rows) => box.replaceChildren(...rows.map(({ id, name }) => h('li', {},
    h('button', { type: 'button', class: 'row', onclick: () => place(id) }, icon('object'), h('span', {}, name)),
    h('button', { type: 'button', class: 'drop', 'aria-label': `${name} 라이브러리에서 빼기`, title: '라이브러리에서 빼기', onclick: () => animator.removeSource(id) }, '×')))));
  return () => draw(animator.project.library.map(({ id, name }) => ({ id, name })));
}

/** 앞에 있는 레이어와 오브젝트부터 위에서 아래로 보인다. 2단계의 타임라인은 이 줄에 이어 붙인다. */
export function layerList(box, animator) {
  const mini = (label, name, act, pressed = null) => h('button', {
    type: 'button', class: 'mini', 'aria-label': label, title: label, onclick: act, 'aria-pressed': pressed === null ? null : String(pressed),
  }, icon(name));
  const draw = whenChanged(({ rows, selection }) => {
    const top = box.scrollTop;
    box.replaceChildren(...rows.map((r) => {
      const item = { kind: r.kind, id: r.id };
      const set = (patch) => (r.kind === 'layer' ? animator.setLayer(r.id, patch) : animator.setObject(r.id, patch));
      return h('li', { class: r.kind, 'data-off': String(!r.visible) },
        h('button', { type: 'button', class: 'row', 'aria-pressed': String(same(item, selection)), onclick: () => animator.select(item) },
          icon(r.icon), h('span', {}, r.name), h('small', {}, r.note)),
        mini(`${r.name} ${r.visible ? '숨기기' : '보이기'}`, r.visible ? 'eye' : 'hidden', () => set({ visible: !r.visible }), !r.visible),
        mini(`${r.name} ${r.locked ? '잠금 풀기' : '잠그기'}`, r.locked ? 'lock' : 'unlock', () => set({ locked: !r.locked }), r.locked),
        mini(`${r.name} 앞으로`, 'up', () => animator.move(item, 1)),
        mini(`${r.name} 뒤로`, 'down', () => animator.move(item, -1)));
    }));
    if (!rows.length) box.replaceChildren(h('li', { class: 'empty' }, '라이브러리의 오브젝트를 누르면 레이어가 생깁니다'));
    box.scrollTop = top;
    box.querySelector('[class=row][aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  });
  return () => {
    const { project, selection } = animator;
    const pick = ({ id, name, visible, locked }) => ({ id, name, visible, locked });
    draw({
      selection,
      rows: [...project.layers].reverse().flatMap((l) => [
        {
          kind: 'layer', ...pick(l), icon: l.kind === 'background' ? 'image' : 'layer',
          note: [l.kind === 'object' && `오브젝트 ${l.objects.length}개`, l.opacity < 1 && `불투명도 ${Math.round(l.opacity * 100)}%`].filter(Boolean).join(', '),
        },
        ...(l.kind === 'object' ? [...l.objects].reverse().map((o) => ({ kind: 'object', ...pick(o), icon: 'object', note: '' })) : []),
      ]),
    });
  };
}

/** @param {(layerId:number) => void} chooseImage */
export function animatorProperties(box, animator, chooseImage) {
  let drawn = '';
  let syncs = [];
  const add = (sync) => syncs.push(sync);
  const { field, number, color, toggle, text } = fields(add);

  const name = (get, set) => {
    const input = h('input', { type: 'text', id: 'p-name', maxlength: 100, autocomplete: 'off', onchange: () => set(input.value) });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    add(() => { if (document.activeElement !== input) input.value = get(); });
    return field('이름', input);
  };
  const choice = (label, options, get, set) => {
    const select = h('select', { id: `p-${label}`, onchange: () => { set(select.value); select.value = String(get()); } },
      ...options.map(([value, title]) => h('option', { value }, title)));
    add(() => { select.value = String(get()); });
    return field(label, select);
  };
  const button = (label, act, danger = false) => h('button', { type: 'button', class: danger ? 'danger' : null, onclick: act }, label);

  const project = () => [
    h('h3', {}, '프로젝트'),
    name(() => animator.project.name, (v) => animator.setProject({ name: v })),
    number('가로', () => animator.project.width, (v) => animator.setProject({ width: v })),
    number('세로', () => animator.project.height, (v) => animator.setProject({ height: v })),
    color('바탕색', () => animator.project.color, (v) => animator.setProject({ color: v })),
    h('p', { class: 'note' }, '오브젝트나 레이어를 누르면 그 속성이 보입니다.'),
  ];

  const layer = (id) => {
    const find = () => findLayer(animator.project, id);
    const set = (patch) => animator.setLayer(id, patch);
    const background = find().kind === 'background';
    return [
      h('h3', {}, background ? '배경 레이어' : '오브젝트 레이어'),
      name(() => find().name, (v) => set({ name: v })),
      number('불투명도', () => find().opacity * 100, (v) => set({ opacity: v / 100 }), { min: 0, max: 100, step: 5, unit: '%' }),
      ...(background ? [
        toggle('색 채우기', () => find().color !== '', () => set({ color: find().color ? '' : '#cfe3f5' })),
        ...(find().color ? [color('색', () => find().color || '#cfe3f5', (v) => set({ color: v }))] : []),
        button(find().image === null ? '이미지 넣기' : '이미지 바꾸기', () => chooseImage(id)),
        ...(find().image === null ? [] : [
          choice('맞춤', [['cover', '꽉 채우기'], ['contain', '전부 보이기'], ['stretch', '늘이기']], () => find().fit, (v) => set({ fit: v })),
          button('이미지 빼기', () => animator.setLayerImage(id, null)),
        ]),
      ] : []),
      button('레이어 지우기', () => animator.remove({ kind: 'layer', id }), true),
    ];
  };

  const object = (id) => {
    const find = () => animator.placed(findObject(animator.project, id).object);
    const set = (patch) => animator.setObject(id, patch);
    const layers = animator.project.layers.filter((l) => l.kind === 'object');
    return [
      h('h3', {}, '오브젝트'),
      name(() => find().name, (v) => set({ name: v })),
      number('X', () => find().x, (v) => set({ x: v })),
      number('Y', () => find().y, (v) => set({ y: v })),
      number('회전', () => find().rotation * DEG, (v) => set({ rotation: v / DEG }), { unit: '°' }),
      number('크기', () => find().scale * 100, (v) => set({ scale: v / 100 }), { min: 10, max: 1000, step: 5, unit: '%' }),
      toggle('좌우 반전', () => find().flip, () => set({ flip: !find().flip })),
      choice('레이어', layers.map((l) => [l.id, l.name]), () => findObject(animator.project, id).layer.id, (v) => animator.sendToLayer(id, Number(v))),
      button('복제', () => animator.duplicate(id)),
      button('원래 포즈로', () => animator.resetPose(id)),
      button('오브젝트 지우기', () => animator.remove({ kind: 'object', id }), true),
      text(() => `원본: ${findSource(animator.project, find().source).name}. X와 Y는 기준점의 위치입니다.`),
    ];
  };

  return () => {
    const { selection, project: p } = animator;
    const chosen = selection?.kind === 'layer' ? findLayer(p, selection.id) : null;
    const key = JSON.stringify([selection, chosen?.kind === 'background' && [chosen.image !== null, chosen.color !== ''],
      selection?.kind === 'object' && p.layers.filter((l) => l.kind === 'object').map((l) => [l.id, l.name])]);
    if (key !== drawn) {
      drawn = key;
      syncs = [];
      box.replaceChildren(...(selection === null ? project() : selection.kind === 'layer' ? layer(selection.id) : object(selection.id)));
    }
    for (const sync of syncs) sync();
  };
}
