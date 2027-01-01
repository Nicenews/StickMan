/** 속성 패널의 입력칸. 값을 고치는 중에는 덮어쓰지 않는다. */
import { h } from './dom.js';

export const show = (n) => String(Math.round(n * 100) / 100);

/** @param {(sync:() => void) => void} add 값을 다시 읽어 보이는 함수를 받는다 */
export function fields(add) {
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
    add(sync);
    return field(label, h('span', { class: 'number' }, input, h('i', {}, unit)));
  };

  const color = (label, get, set) => {
    const input = h('input', { type: 'color', id: `p-${label.replace(/\s/g, '')}`, onchange: () => set(input.value) });
    add(() => { if (document.activeElement !== input) input.value = get(); });
    return field(label, input);
  };

  const toggle = (label, get, act) => {
    const button = h('button', { type: 'button', onclick: act }, label);
    add(() => button.setAttribute('aria-pressed', String(get())));
    return button;
  };

  const text = (get) => {
    const p = h('p', { class: 'note' });
    add(() => { p.textContent = get(); });
    return p;
  };

  return { field, number, color, toggle, text };
}
