/** 애니메이터 화면(명세서 11.3). 애니메이터, 뷰, 입력을 이어 붙인다. */
import { Animator } from './anim/animator.js';
import { addSource, placeObject } from './anim/commands.js';
import { allObjects, createProject } from './anim/project.js';
import { ANIM, FRAME, ZOOM } from './config.js';
import { parse } from './core/file.js';
import { listen } from './input/pointer.js';
import { MODELS } from './models.js';
import { animatorProperties, layerList, libraryList } from './ui/anim-panels.js';
import { icon } from './ui/dom.js';
import { autosaver, fileName, keepAcrossReload, readPicture, saveFile } from './ui/host.js';
import { StageView } from './view/stage-view.js';

export const VERSION = '0.1';

const $ = (id) => document.getElementById(id);
const HINT = '관절을 끌어 포즈를 바꾸세요. [배치]를 켜면 통째로 옮기고 돌릴 수 있습니다';

/** 기본 오브젝트가 든 새 프로젝트. 스틱맨 하나를 놓고 시작한다. */
function starter() {
  const project = createProject();
  const ids = MODELS.map((m) => addSource(project, m.make().scene, m.label).id);
  placeObject(project, ids[0], { x: project.width / 2, y: project.height / 2 });
  return project;
}

const animator = new Animator(starter());
const view = new StageView($('stage'), () => { dirty = true; });
const drafts = autosaver('stman3-animator');

let pull = null; // 끄는 손가락의 캔버스 위치
let working = false; // 솔버가 아직 목표까지 다 가지 못함
let dirty = true;
let lengthButton = false;
let altKey = false;
let imageLayer = null; // 이미지를 넣을 배경 레이어
let timer = 0;
let drafted = animator.project;

const wide = matchMedia('(min-width: 900px)');
const open = { left: wide.matches, right: wide.matches, bottom: true };

const updateLibrary = libraryList($('library'), animator, (id) => {
  animator.place(id, view.toScene(view.middle));
  if (!wide.matches) closeSides();
});
const updateLayers = layerList($('layers'), animator);
const updateProperties = animatorProperties($('properties'), animator, (id) => {
  imageLayer = id;
  $('image-file').click();
});

// ── 화면 갱신 ──

function refresh() {
  dirty = true;
  if (open.right) updateProperties();
  if (animator.session) return;
  const { project, history, mode } = animator;
  const press = (id, on) => $(id).setAttribute('aria-pressed', String(on));
  press('pose', mode === 'pose');
  press('place', mode === 'place');
  press('length', animator.lengthChange);
  $('length').disabled = mode !== 'pose';
  $('undo').disabled = !history.canUndo;
  $('redo').disabled = !history.canRedo;
  $('save').dataset.ready = String(animator.modified);
  $('library-count').textContent = `${project.library.length}개`;
  $('counts').textContent = `레이어 ${project.layers.length}, 오브젝트 ${allObjects(project).length}`;
  updateLibrary();
  updateLayers();
  if (project !== drafted) {
    clearTimeout(timer);
    timer = setTimeout(keepDraft, ANIM.autosaveMs);
  }
}

function keepDraft() {
  clearTimeout(timer);
  const { project } = animator;
  if (project === drafted) return;
  drafted = project;
  drafts.save({ text: animator.serialize(), modified: animator.modified });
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
    view.drawStage(animator, { pull: animator.session ? pull : null });
  }
  requestAnimationFrame(frame);
}

/** 솔버를 한 번 부른다. 먼 목표는 여러 프레임에 나누어 간다. */
function step() {
  working = false;
  if (!pull) return;
  const result = animator.dragMove(view.toScene(pull));
  if (!result) return;
  working = result.pending;
  if (result.severe) say(`${result.reason}.`, false);
}

function fit() {
  view.fitStage(animator.project);
  dirty = true;
}

// ── 캔버스 입력 ──

listen($('stage'), {
  pick: (p, touch) => view.pickPart(animator, p, touch),
  tap(item) { if (item?.kind !== 'handle') animator.select(item ? { kind: 'object', id: item.object } : null); },
  doubleTap: (item) => animator.toggleFixed(item),
  dragStart: (item, p, held) => animator.dragStart(item, view.toScene(p), { tempFixed: animator.heldNodes(held, item.object), ...FRAME }),
  dragMove(p) {
    pull = p;
    working = true;
  },
  dragEnd() {
    while (working) step();
    animator.dragEnd();
    pull = null;
  },
  heldChange(held) {
    animator.holdItems(held);
    working = true;
  },
  pan(dx, dy) {
    view.x += dx;
    view.y += dy;
    dirty = true;
  },
  zoom(p, factor) {
    view.zoomAt(p, factor);
    dirty = true;
  },
});

// ── 파일 ──

/** 저장하지 않은 변경이 있으면 묻는다(UI-08). @returns {Promise<boolean>} 계속해도 되면 true */
function mayDiscard(action) {
  if (!animator.modified) return Promise.resolve(true);
  const dialog = $('confirm');
  $('confirm-text').textContent = `저장하지 않은 변경이 있습니다. ${action} 지금 프로젝트는 사라집니다.`;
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
  const { project } = animator;
  const good = await saveFile(fileName(project.name, '애니메이션'), animator.serialize());
  if (good) {
    animator.markSaved(project);
    drafts.save({ text: animator.serialize(), modified: animator.modified });
  }
  say(good ? '파일로 저장했습니다.' : '저장하지 못했습니다. 다시 시도하세요.', good);
  return good;
}

/** 고른 파일을 읽는다. 같은 파일을 다시 고를 수 있게 비워 둔다. */
function onFile(id, act) {
  $(id).addEventListener('change', async () => {
    const [file] = $(id).files;
    $(id).value = '';
    if (file) await act(file);
  });
}

onFile('file', async (file) => { if (animator.open(await file.text())) fit(); });
onFile('object-file', async (file) => {
  const result = parse(await file.text());
  if (result.ok) animator.addSource(result.scene, result.scene.name || file.name.replace(/\.json$/i, ''));
  else say(`파일을 열 수 없습니다. ${result.reason}.`, false);
});
onFile('image-file', async (file) => {
  const data = await readPicture(file, ANIM.imageSide);
  if (data === null) say('이미지를 읽을 수 없습니다.', false);
  else animator.setLayerImage(imageLayer, data);
});

addEventListener('beforeunload', (e) => { if (animator.modified) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !animator.session) keepDraft(); });

// ── 버튼 ──

const click = (id, act) => $(id).addEventListener('click', act);

function setLength() {
  animator.setLengthChange(lengthButton || altKey);
  working = Boolean(animator.session && pull);
}

click('new', async () => {
  if (!await mayDiscard('새로 만들면')) return;
  animator.load(starter());
  fit();
  say(`새 프로젝트입니다. ${HINT}.`);
});
click('open', async () => { if (await mayDiscard('다른 파일을 열면')) $('file').click(); });
click('save', save);
click('import', () => $('object-file').click());
click('undo', () => animator.undo());
click('redo', () => animator.redo());
click('zoomout', () => { view.zoomAt(view.middle, 1 / ZOOM.button); dirty = true; });
click('zoomin', () => { view.zoomAt(view.middle, ZOOM.button); dirty = true; });
click('zoom', () => { view.zoomTo(1); dirty = true; });
click('fit', fit);
click('pose', () => animator.setMode('pose'));
click('place', () => animator.setMode('place'));
click('length', () => { lengthButton = !lengthButton; setLength(); });
click('add-layer', () => animator.addLayer());
click('add-background', () => animator.addBackground());
for (const b of document.querySelectorAll('[data-icon]')) b.prepend(icon(b.dataset.icon));

// ── 패널 ── 좁은 화면에서는 좌우 패널을 하나만 캔버스 위에 띄운다.

function drawPanels() {
  for (const side of Object.keys(open)) {
    $(side).hidden = !open[side];
    $(`toggle-${side}`).setAttribute('aria-pressed', String(open[side]));
  }
  refresh();
}

function closeSides() {
  open.left = false;
  open.right = false;
  drawPanels();
}

for (const side of Object.keys(open)) {
  click(`toggle-${side}`, () => {
    const next = !open[side];
    if (!wide.matches && side !== 'bottom') {
      open.left = false;
      open.right = false;
    }
    open[side] = next;
    drawPanels();
  });
}
wide.addEventListener('change', () => {
  open.left = wide.matches;
  open.right = wide.matches;
  drawPanels();
});

// ── 키보드(INP-07) ──

const typing = (e) => e.target.closest?.('input, textarea, select, dialog');

addEventListener('keydown', (e) => {
  if (e.key === 'Alt') {
    e.preventDefault();
    if (!altKey) { altKey = true; setLength(); }
    return;
  }
  if (typing(e)) return;
  const key = e.key.toLowerCase();
  const command = e.ctrlKey || e.metaKey;
  const { selection } = animator;
  if (command && key === 'z') {
    e.preventDefault();
    if (e.shiftKey) animator.redo(); else animator.undo();
  } else if (command && key === 'y') {
    e.preventDefault();
    animator.redo();
  } else if (command && key === 'd') {
    e.preventDefault();
    if (selection?.kind === 'object') animator.duplicate(selection.id);
  } else if (!command && (e.key === 'Delete' || e.key === 'Backspace')) {
    e.preventDefault();
    if (selection) animator.remove();
  } else if (e.key === 'Escape') {
    animator.select(null);
  }
});
const releaseAlt = () => { if (altKey) { altKey = false; setLength(); } };
addEventListener('keyup', (e) => { if (e.key === 'Alt') releaseAlt(); });
addEventListener('blur', releaseAlt);

// ── 시작 ──

const css = getComputedStyle($('stage'));
for (const key of ['ground', 'accent', 'fixed', 'rule']) view.colors[key] = css.getPropertyValue(`--stage-${key}`).trim();
animator.on('change', refresh);
animator.on('message', ({ text, ok }) => say(text, ok));
let fitted = false; // 처음 크기가 정해지면 한 번 맞춘다
new ResizeObserver(() => {
  view.resize();
  if (!fitted && view.width) { fitted = true; fit(); }
  dirty = true;
}).observe($('stage'));
$('version').textContent = `버전 ${VERSION}`;
drawPanels();
say(`${HINT}.`);

/** 이어서 할 작업을 연다. 저장하지 않은 것이었으면 그 표시도 이어 간다. */
function resume({ text, modified }, message) {
  if (!animator.open(text)) return;
  drafted = animator.project;
  if (modified) animator.markSaved(null);
  fit();
  say(message);
}

let resumed = false;
keepAcrossReload(() => JSON.stringify({ text: animator.serialize(), modified: animator.modified }), (data) => {
  resumed = true;
  resume(JSON.parse(data), '새 판에서 이어 갑니다.');
});
const first = animator.project;
drafts.load().then((draft) => {
  // 읽는 사이에 작업을 시작했으면 덮어쓰지 않는다.
  if (draft && !resumed && animator.project === first && !animator.session) resume(draft, '자동 저장한 프로젝트를 이어 엽니다.');
});
requestAnimationFrame(frame);
