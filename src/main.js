/** 편집 화면. 에디터, 뷰, 입력을 이어 붙인다. */
import { EDIT, FRAME, ZOOM } from './config.js';
import { Editor } from './core/editor.js';
import { createScene } from './core/model.js';
import { listen } from './input/pointer.js';
import { stickman } from './models.js';
import { icon } from './ui/dom.js';
import { fileName, keepAcrossReload, saveFile } from './ui/host.js';
import { elementList, markedNodes, propertyPanel, ruleList } from './ui/panels.js';
import { View } from './view/view.js';

export const VERSION = '1.2';

const $ = (id) => document.getElementById(id);
const HINT = '노드, 링크, 원, 면을 끌어 움직이세요. 노드를 두 번 누르면 고정됩니다';

const editor = new Editor(stickman().scene);
const view = new View($('stage'));
const lists = [elementList($('elements'), editor), ruleList($('rules'), editor)];
const updateProperties = propertyPanel($('properties'), editor);

let pull = null; // 끄는 손가락의 화면 위치
let working = false; // 솔버가 아직 목표까지 다 가지 못함
let dirty = true;
let dragging = false; // 목록과 버튼은 끌기 시작할 때와 끝난 뒤에만 고친다
let lengthButton = false;
let altKey = false;

const wide = matchMedia('(min-width: 900px)');
/** 넓은 화면에서는 두 패널을 따로 켜고 끄고, 좁은 화면에서는 하나만 캔버스 위에 띄운다. */
const open = { left: wide.matches, right: wide.matches };

// ── 화면 갱신 ──

function refresh() {
  dirty = true;
  if (open.right) updateProperties();
  if (dragging && editor.session) return;
  dragging = editor.session !== null;
  const { scene, selection, tool, session } = editor;
  const press = (id, on) => $(id).setAttribute('aria-pressed', String(on));
  press('edit', editor.editMode);
  press('length', editor.lengthChange);
  for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(tool?.type === b.dataset.tool));
  $('undo').disabled = Boolean(session) || !editor.history.canUndo;
  $('redo').disabled = Boolean(session) || !editor.history.canRedo;
  $('connect').dataset.ready = String(candidate() !== null);
  $('delete').disabled = !selection || selection.kind === 'node';
  for (const b of document.querySelectorAll('[data-place]')) b.disabled = !['link', 'circle', 'face'].includes(selection?.kind);
  $('base').textContent = scene.baseNode === null ? '없음' : `노드 ${scene.baseNode}`;
  $('setbase').disabled = selection?.kind !== 'node' || selection.id === scene.baseNode;
  $('counts').textContent = `노드 ${scene.nodes.filter((n) => !n.internal).length}, 링크 ${scene.links.length}, 규칙 ${scene.rules.length}`;
  $('element-count').textContent = `${lists[0]()}개`;
  $('rule-count').textContent = `${lists[1]()}개`;
  if (!session) $('save').dataset.ready = String(editor.modified);
}

/** 고른 노드에 겹쳐 있어 연결할 수 있는 노드 */
function candidate() {
  const { selection } = editor;
  return selection?.kind === 'node' ? editor.overlapping(selection.id, EDIT.connectReach / view.scale) : null;
}

function say(text, ok = true) {
  $('message').textContent = text;
  $('message').dataset.ok = String(ok);
}

function frame() {
  if (working) step();
  if (dirty) {
    dirty = false;
    $('zoom').textContent = `${Math.round(view.scale * 100)}%`;
    view.draw(editor.scene, {
      selection: editor.selection,
      active: editor.session?.item ?? null,
      pull: editor.session ? pull : null,
      picks: editor.tool?.nodes ?? [],
      marked: markedNodes(editor),
      candidate: candidate(),
    });
  }
  requestAnimationFrame(frame);
}

/** 솔버를 한 번 부른다. 먼 목표는 여러 프레임에 나누어 간다. */
function step() {
  working = false;
  if (!pull) return;
  const result = editor.dragMove(view.toScene(pull));
  if (!result) return;
  working = result.pending;
  if (result.severe) say(`${result.reason}.`, false);
}

function fit() {
  view.fit(editor.scene);
  dirty = true;
}

// ── 캔버스 입력 ──

listen($('stage'), {
  pick: (p, touch) => (editor.tool ? view.pickNode(editor.scene, p, touch) : view.pick(editor.scene, p, touch)),
  picking: () => editor.tool !== null,
  tap(item) {
    if (!editor.tool) editor.select(item);
    else if (item) editor.pickForTool(item.id);
  },
  doubleTap: (item) => editor.toggleFixed(item.id),
  dragStart: (item, p, held) => editor.dragStart(item, view.toScene(p), { tempFixed: editor.nodesOf(held), ...FRAME }),
  dragMove(p) {
    pull = p;
    working = true;
  },
  dragEnd() {
    while (working) step();
    editor.dragEnd();
    pull = null;
    const other = candidate();
    if (other !== null) say(`노드 ${other}에 겹쳤습니다. [연결]을 누르면 하나로 합칩니다.`);
  },
  heldChange(held) {
    editor.holdItems(held);
    working = true;
  },
  pan(dx, dy) {
    view.x += dx;
    view.y += dy;
    dirty = true;
  },
  zoom(p, factor) {
    view.zoomAt(p, factor);
    refresh();
  },
});

// ── 파일 ──

/** 저장하지 않은 변경이 있으면 묻는다(UI-08). @returns {Promise<boolean>} 계속해도 되면 true */
function mayDiscard(action) {
  if (!editor.modified) return Promise.resolve(true);
  const dialog = $('confirm');
  $('confirm-text').textContent = `저장하지 않은 변경이 있습니다. ${action} 지금 객체는 사라집니다.`;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', async () => {
      if (dialog.returnValue === 'save') resolve(await save());
      else resolve(dialog.returnValue === 'discard');
    }, { once: true });
  });
}

async function save() {
  const good = await saveFile(fileName(editor.scene.name), editor.serialize());
  if (good) editor.markSaved();
  say(good ? '파일로 저장했습니다.' : '저장하지 못했습니다. 다시 시도하세요.', good);
  return good;
}

async function create() {
  if (!await mayDiscard('새로 만들면')) return;
  editor.load(createScene());
  fit();
  say('새 객체입니다. 도구로 요소를 추가하세요.');
}

async function demo() {
  if (!await mayDiscard('데모를 불러오면')) return;
  editor.load(stickman().scene);
  fit();
  say(`데모를 불러왔습니다. ${HINT}.`);
}

$('file').addEventListener('change', async () => {
  const [file] = $('file').files;
  $('file').value = '';
  if (file && editor.open(await file.text())) fit();
});

addEventListener('beforeunload', (e) => { if (editor.modified) e.preventDefault(); });

// ── 버튼 ──

const click = (id, act) => $(id).addEventListener('click', act);

function setLength() {
  editor.setLengthChange(lengthButton || altKey);
  $('length').setAttribute('aria-pressed', String(editor.lengthChange));
  working = Boolean(editor.session && pull);
}

function zoomBy(factor) {
  view.zoomAt(view.middle, factor);
  refresh();
}

click('new', create);
click('open', async () => { if (await mayDiscard('다른 파일을 열면')) $('file').click(); });
click('save', save);
click('undo', () => editor.undo());
click('redo', () => editor.redo());
click('zoomout', () => zoomBy(1 / ZOOM.button));
click('zoomin', () => zoomBy(ZOOM.button));
click('zoom', () => { view.zoomTo(1); refresh(); });
click('fit', fit);
click('demo', demo);
click('ground', () => setGround(document.body.dataset.ground === 'dark' ? 'light' : 'dark'));
click('edit', () => editor.setEditMode(!editor.editMode));
click('length', () => { lengthButton = !lengthButton; setLength(); });
click('connect', () => {
  const other = candidate();
  if (other === null) say('노드를 끌어 다른 노드에 겹친 뒤 [연결]을 누르세요.', false);
  else editor.connect(editor.selection.id, other);
});
click('delete', () => editor.remove());
click('setbase', () => editor.setBase(editor.selection.id));
for (const b of document.querySelectorAll('[data-shape]')) {
  b.addEventListener('click', () => {
    editor.cancelTool();
    editor.add(b.dataset.shape, view.toScene(view.middle));
    if (!wide.matches) showPanel(null);
  });
}
for (const b of document.querySelectorAll('[data-tool]')) {
  b.addEventListener('click', () => {
    editor.startTool(b.dataset.tool);
    if (!wide.matches && editor.tool) showPanel(null);
  });
}
for (const b of document.querySelectorAll('[data-place]')) b.addEventListener('click', () => editor.reorder(b.dataset.place));
for (const b of document.querySelectorAll('[data-icon]')) b.prepend(icon(b.dataset.icon));

// ── 패널 ──

function drawPanels() {
  for (const side of ['left', 'right']) {
    $(side).hidden = !open[side];
    $(`toggle-${side}`).setAttribute('aria-pressed', String(open[side]));
  }
}

/** @param {'left'|'right'|null} side */
function showPanel(side) {
  if (wide.matches) open[side] = !open[side];
  else {
    const next = side && !open[side];
    open.left = side === 'left' && next;
    open.right = side === 'right' && next;
  }
  drawPanels();
  refresh();
}

click('toggle-left', () => showPanel('left'));
click('toggle-right', () => showPanel('right'));
wide.addEventListener('change', () => {
  open.left = wide.matches;
  open.right = wide.matches;
  drawPanels();
  refresh();
});

// ── 키보드(INP-07) ──

const typing = (e) => e.target.closest?.('input, textarea, select, dialog') !== null;

addEventListener('keydown', (e) => {
  if (e.key === 'Alt') {
    e.preventDefault();
    if (!altKey) { altKey = true; setLength(); }
    return;
  }
  if (typing(e)) return;
  const key = e.key.toLowerCase();
  const command = e.ctrlKey || e.metaKey;
  if (command && key === 'z') {
    e.preventDefault();
    if (e.shiftKey) editor.redo(); else editor.undo();
  } else if (command && key === 'y') {
    e.preventDefault();
    editor.redo();
  } else if (!command && (e.key === 'Delete' || e.key === 'Backspace')) {
    e.preventDefault();
    editor.remove();
  } else if (e.key === 'Escape') {
    editor.cancelTool();
  }
});
const releaseAlt = () => { if (altKey) { altKey = false; setLength(); } };
addEventListener('keyup', (e) => { if (e.key === 'Alt') releaseAlt(); });
addEventListener('blur', releaseAlt);

// ── 배경(UI-02) ──

function setGround(ground) {
  document.body.dataset.ground = ground;
  const next = ground === 'dark' ? '흰 배경으로 바꾸기' : '어두운 배경으로 바꾸기';
  $('ground').setAttribute('aria-label', next);
  $('ground').title = next;
  const css = getComputedStyle($('stage'));
  for (const key of Object.keys(view.colors)) view.colors[key] = css.getPropertyValue(`--${ground}-${key}`).trim();
  dirty = true;
}

// ── 시작 ──

editor.on('change', refresh);
editor.on('message', ({ text, ok }) => say(text, ok));
new ResizeObserver(() => { view.resize(); dirty = true; }).observe($('stage'));
$('version').textContent = `버전 ${VERSION}`;
drawPanels();
setGround('dark');
view.resize();
fit();
refresh();
say(`${HINT}.`);
keepAcrossReload(() => editor.serialize(), (text) => { if (editor.open(text)) fit(); });
requestAnimationFrame(frame);
