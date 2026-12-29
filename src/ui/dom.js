/** 화면 요소를 만드는 도우미 */

/**
 * @param {string} tag
 * @param {Record<string, any>} [props] on으로 시작하면 이벤트, 나머지는 속성. false와 null은 넣지 않는다
 * @param {...(Node|string|null)} children
 */
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value === null || value === undefined) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else element.setAttribute(key, value === true ? '' : String(value));
  }
  element.append(...children.filter((c) => c !== null));
  return element;
}

const SVG = 'http://www.w3.org/2000/svg';

/** 그림의 path 목록. 채우는 것은 f:로 시작한다. */
const ICONS = {
  undo: ['M9 7H15a5 5 0 0 1 0 10H8', 'M9 3 5 7l4 4'],
  redo: ['M15 7H9a5 5 0 0 0 0 10h7', 'M15 3l4 4-4 4'],
  minus: ['M6 12h12'],
  plus: ['M6 12h12', 'M12 6v12'],
  fit: ['M4 9V4h5', 'M15 4h5v5', 'M20 15v5h-5', 'M9 20H4v-5'],
  ground: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z', 'f:M12 4a8 8 0 0 1 0 16Z'],
  new: ['M13 3H6v18h12V8Z', 'M13 3v5h5'],
  open: ['M3 19V5h6l2 3h10v11Z'],
  save: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 20h16'],
  demo: ['M7 4l12 8-12 8Z'],
  node: ['f:M12 7a5 5 0 1 0 .01 0Z'],
  link: ['M6.5 17.5l11-11', 'f:M5 16.500a2.500 2.500 0 1 0 .01 0Z', 'f:M19 2.500a2.500 2.500 0 1 0 .01 0Z'],
  triangle: ['M12 5 20 19H4Z'],
  rectangle: ['M4 6.500h16v11H4Z'],
  circle4: ['M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'f:M12 3a2 2 0 1 0 .01 0Z', 'f:M12 17a2 2 0 1 0 .01 0Z', 'f:M5 10a2 2 0 1 0 .01 0Z', 'f:M19 10a2 2 0 1 0 .01 0Z'],
  circle2: ['M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'f:M12 3a2 2 0 1 0 .01 0Z', 'f:M12 17a2 2 0 1 0 .01 0Z'],
  face: ['f:M5 17 8 6l11 3-3 10Z'],
};

export function icon(name) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of ICONS[name]) {
    const path = document.createElementNS(SVG, 'path');
    const filled = d.startsWith('f:');
    path.setAttribute('d', filled ? d.slice(2) : d);
    if (filled) path.setAttribute('class', 'filled');
    svg.append(path);
  }
  return svg;
}
