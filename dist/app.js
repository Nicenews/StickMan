(() => {
  // src/config.js
  var SOLVER = Object.freeze({
    // ── 정확도 ──
    /** 이 오차보다 작으면 제약을 만족한 것으로 본다 */
    tolerance: 5e-3,
    /** 길이 위반으로 보고하는 오차(SOL-12, 테스트용) */
    violation: 2,
    /** 결과를 버리는 심각 오차(SOL-08) */
    severe: 4,
    /** 각도 규칙의 허용 오차(rad, 테스트용) */
    angleTolerance: 0.02,
    /** 링크와 원 지름의 하한 */
    minLength: 1,
    // ── 전진 ──
    /** 한 번에 전진하는 거리. 먼 목표는 이 간격으로 나누어 간다 */
    stepSize: 6,
    /** stepSize로 못 가면 다시 시도하는 거리 */
    fineStepSize: 1.5,
    /** 한 번의 요청에서 나누는 최대 횟수 */
    maxSteps: 400,
    /** 목표에 이만큼 가까우면 도달한 것으로 본다 */
    reachTolerance: 0.05,
    /** 막힌 상태에서 다가간 것으로 인정하는 거리 */
    minProgress: 5e-4,
    /** 한 단계를 받아들이는 최소 거리. 이보다 적게 가까워지면 멈춘다 */
    minStepGain: 25e-5,
    /** 뒤 순서의 방법은 이만큼 더 가까워질 때만 고른다 */
    betterBy: 0.25,
    /** 한 단계에서 노드가 움직일 수 있는 거리: 전진 거리의 배수 */
    jumpRatio: 8,
    /** 축에 이보다 가까운 곳을 잡으면 끄는 노드를 기준으로 회전한다 */
    pivotDeadZone: 8,
    // ── 반복 ──
    /** 한 단계에서 제약을 푸는 최대 반복 횟수 */
    maxIterations: 60,
    /** 목표 위치에 노드를 못 박고 푸는 빠른 시도의 최대 반복 횟수 */
    maxPinnedIterations: 14,
    /** 오차가 이 횟수 동안 뚜렷이 줄지 않으면 그 시도를 그만둔다 */
    stallIterations: 5,
    /** 오차가 지금까지의 최솟값의 이 비율 아래로 내려가야 줄어든 것으로 본다 */
    stallRatio: 0.8,
    /** 반복 한 번에 노드가 움직일 수 있는 거리 */
    maxCorrection: 24,
    /** 오차가 이보다 커지면 발산한 것으로 본다 */
    diverged: 1e7,
    /** 못 박는 시도가 실패한 뒤 다시 시도하기까지 건너뛰는 단계 수 */
    pinnedRest: 4,
    // ── 움직이기 쉬운 정도 ──
    /** 끄는 노드의 역질량. 작을수록 목표를 더 고집한다 */
    dragInverseMass: 0.08,
    /** 선분 쪽이 움직일 때 풀린 슬라이더의 역질량. 작을수록 제자리에 남으려 한다 */
    restingSliderInverseMass: 0.05,
    /** 제약별 완화값. 계산을 안정시키는 값이며, 충돌할 때 약한 규칙이 양보하게 하지는 않는다(SOL-09) */
    compliance: Object.freeze({ length: 1e-10, slider: 1e-8, ratio: 1e-7, angle: 1e-6 })
  });
  var EDIT = Object.freeze({
    /** 되돌리기 기록 수(EDT-11) */
    historyLimit: 100,
    /** 새 도형의 크기(EDT-01, EDT-02) */
    linkLength: 50,
    triangleSide: 60,
    rectangleWidth: 80,
    rectangleHeight: 60,
    circleSize: 50,
    /** 새 도형을 겹치지 않게 조금씩 옮겨 놓는 간격과 되돌아오는 개수 */
    placeStep: 14,
    placeCount: 6,
    /** 겹친 것으로 보고 [연결]할 수 있는 거리(화면 px) */
    connectReach: 16
  });
  var ZOOM = Object.freeze({ min: 0.25, max: 4, button: 1.25, wheel: 15e-4 });
  var FRAME = Object.freeze({ maxSteps: 8, maxMs: 8 });
  var PICK = Object.freeze({
    mouse: Object.freeze({ node: 10, nodeCore: 10, link: 6 }),
    touch: Object.freeze({ node: 28, nodeCore: 18, link: 16 }),
    linkEnd: 0.35
  });
  var POINTER = Object.freeze({
    /** 드래그 인정 거리(INP-02) */
    dragStartMouse: 1,
    dragStartTouch: 2,
    /** 접촉 폭이나 높이가 이 이상이면 손바닥이다(INP-12) */
    palm: 48,
    /** 이만큼 움직일 때까지는 누른 것으로 본다. 끌기로 인정되면 해당하지 않는다 */
    tapSlack: 12,
    doubleTapMs: 350,
    /** 두 손가락이 이 안에 함께 닿으면 확대·축소다(INP-13) */
    pinchStartMs: 300,
    /** 이동 대상 넘기기(INP-11): 끌던 손가락의 멈춤, 넘겨받는 손가락의 시간과 거리 */
    restMs: 200,
    takeoverMs: 250,
    takeoverPx: 8
  });
  var ANIM = Object.freeze({
    /** 새 프로젝트의 화면 크기와 초당 프레임 수 */
    width: 1280,
    height: 720,
    fps: 24,
    minSize: 16,
    maxSize: 4096,
    maxFps: 60,
    historyLimit: 100,
    /** 오브젝트 크기 배율 */
    minScale: 0.1,
    maxScale: 10,
    /** 복제한 오브젝트를 옮겨 놓는 거리(화면 좌표) */
    copyShift: 30,
    /** 배경 이미지: 긴 변의 최대 길이(px)와 저장하는 글자 수의 한도 */
    imageSide: 1920,
    imageChars: 12e6,
    /** 회전·크기 손잡이: 상자에서 떨어진 거리와 잡는 반경(화면 px) */
    boxMargin: 10,
    rotateArm: 36,
    handleMouse: 12,
    handleTouch: 26,
    /** 마지막 변경 뒤 자동 저장까지의 시간(ms) */
    autosaveMs: 800
  });

  // src/core/geometry.js
  var TINY = 1e-12;
  var clamp01 = (t) => Math.min(1, Math.max(0, t));
  function alongLine(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    return ((px - ax) * dx + (py - ay) * dy) / Math.max(dx * dx + dy * dy, TINY);
  }
  var nearestOnSegment = (p, a, b) => clamp01(alongLine(p.x, p.y, a.x, a.y, b.x, b.y));
  var pointAt = (a, b, t) => ({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
  var gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  var turnAt = (a, v, c) => {
    const ax = a.x - v.x;
    const ay = a.y - v.y;
    const cx = c.x - v.x;
    const cy = c.y - v.y;
    return Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy);
  };

  // src/core/constraints.js
  var length = (x, y) => Math.sqrt(x * x + y * y);
  function add3(out, c, compliance, nodes, ax, bx, cx, ay, by, cy) {
    out.row(c, compliance);
    out.term(nodes[0], ax, ay);
    out.term(nodes[1], bx, by);
    out.term(nodes[2], cx, cy);
  }
  function distanceRow(out, x, a, b, target, compliance) {
    const dx = x[2 * b] - x[2 * a];
    const dy = x[2 * b + 1] - x[2 * a + 1];
    const d = length(dx, dy);
    const ux = d > 1e-9 ? dx / d : 1;
    const uy = d > 1e-9 ? dy / d : 0;
    out.row(d - target, compliance);
    out.term(a, -ux, -uy);
    out.term(b, ux, uy);
  }
  function distance(a, b, target, compliance) {
    return { nodes: [a, b], emit: (x, out) => distanceRow(out, x, a, b, target, compliance) };
  }
  function distanceRange(a, b, lo, hi, compliance) {
    let bound = 0;
    return {
      nodes: [a, b],
      reset() {
        bound = 0;
      },
      emit(x, out) {
        const d = length(x[2 * b] - x[2 * a], x[2 * b + 1] - x[2 * a + 1]);
        if (d < lo - 1e-6) bound = -1;
        else if (d > hi + 1e-6) bound = 1;
        if (bound) distanceRow(out, x, a, b, bound < 0 ? lo : hi, compliance);
      }
    };
  }
  function linearPoint(nodes, coefs, compliance, push = coefs) {
    return {
      nodes,
      emit(x, out) {
        let cx = 0;
        let cy = 0;
        for (let i = 0; i < nodes.length; i++) {
          cx += coefs[i] * x[2 * nodes[i]];
          cy += coefs[i] * x[2 * nodes[i] + 1];
        }
        out.row(cx, compliance);
        for (let i = 0; i < nodes.length; i++) out.term(nodes[i], push[i], 0);
        out.row(cy, compliance);
        for (let i = 0; i < nodes.length; i++) out.term(nodes[i], 0, push[i]);
      }
    };
  }
  function perpendicularScaled(center, top, right, k, compliance) {
    const nodes = [center, top, right];
    return {
      nodes,
      emit(x, out) {
        const ux = x[2 * top] - x[2 * center];
        const uy = x[2 * top + 1] - x[2 * center + 1];
        const vx = x[2 * right] - x[2 * center];
        const vy = x[2 * right + 1] - x[2 * center + 1];
        add3(out, vx + k * uy, compliance, nodes, -1, 0, 1, -k, k, 0);
        add3(out, vy - k * ux, compliance, nodes, k, -k, 0, -1, 0, 1);
      }
    };
  }
  function perpendicularFixed(center, axis, other, radius, sign, compliance) {
    const nodes = [center, axis, other];
    return {
      nodes,
      emit(x, out) {
        const ux = x[2 * axis] - x[2 * center];
        const uy = x[2 * axis + 1] - x[2 * center + 1];
        const l = Math.max(length(ux, uy), 1e-6);
        const ex = ux / l;
        const ey = uy / l;
        const s = sign * radius;
        const vx = x[2 * other] - x[2 * center];
        const vy = x[2 * other + 1] - x[2 * center + 1];
        const xa = -s * ex * ey / l;
        const xb = s * (1 - ey * ey) / l;
        const ya = -s * (1 - ex * ex) / l;
        const yb = s * ex * ey / l;
        add3(out, vx + s * ey, compliance, nodes, -1 - xa, xa, 1, -xb, xb, 0);
        add3(out, vy - s * ex, compliance, nodes, -ya, ya, 0, -1 - yb, yb, 1);
      }
    };
  }
  var FOLLOW = [1, 0, 0];
  var atRatio = (s, a, b, t, compliance, oneWay = false) => linearPoint([s, a, b], [1, t - 1, -t], compliance, oneWay ? FOLLOW : void 0);
  function onSegment(s, a, b, compliance, oneWay = false) {
    const nodes = [s, a, b];
    const push = oneWay ? FOLLOW : void 0;
    const atStart = linearPoint(nodes, [1, -1, 0], compliance, push);
    const atEnd = linearPoint(nodes, [1, 0, -1], compliance, push);
    let bound = -1;
    return {
      nodes,
      reset() {
        bound = -1;
      },
      emit(x, out) {
        const dx = x[2 * b] - x[2 * a];
        const dy = x[2 * b + 1] - x[2 * a + 1];
        const l2 = Math.max(dx * dx + dy * dy, 1e-12);
        const px = x[2 * s] - x[2 * a];
        const py = x[2 * s + 1] - x[2 * a + 1];
        const t = (px * dx + py * dy) / l2;
        if (t < -1e-9) bound = 0;
        else if (t > 1 + 1e-9) bound = 1;
        if (bound >= 0) {
          (bound === 0 ? atStart : atEnd).emit(x, out);
          return;
        }
        const l = Math.sqrt(l2);
        const nx = -dy / l;
        const ny = dx / l;
        if (oneWay) {
          add3(out, nx * px + ny * py, compliance, nodes, nx, 0, 0, ny, 0, 0);
          return;
        }
        add3(out, nx * px + ny * py, compliance, nodes, nx, -nx * (1 - t), -nx * t, ny, -ny * (1 - t), -ny * t);
      }
    };
  }
  var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function signedAngle(x, a, v, c) {
    const ax = x[2 * a] - x[2 * v];
    const ay = x[2 * a + 1] - x[2 * v + 1];
    const cx = x[2 * c] - x[2 * v];
    const cy = x[2 * c + 1] - x[2 * v + 1];
    return Math.atan2(ax * cy - ay * cx, ax * cx + ay * cy);
  }
  function angle(a, v, c, target, scale, compliance) {
    const nodes = [a, v, c];
    return {
      nodes,
      emit(x, out) {
        const ax = x[2 * a] - x[2 * v];
        const ay = x[2 * a + 1] - x[2 * v + 1];
        const cx = x[2 * c] - x[2 * v];
        const cy = x[2 * c + 1] - x[2 * v + 1];
        const a2 = Math.max(ax * ax + ay * ay, 1e-6);
        const c2 = Math.max(cx * cx + cy * cy, 1e-6);
        const gax = scale * ay / a2;
        const gay = -scale * ax / a2;
        const gcx = -scale * cy / c2;
        const gcy = scale * cx / c2;
        add3(
          out,
          scale * wrap(signedAngle(x, a, v, c) - target),
          compliance,
          nodes,
          gax,
          -gax - gcx,
          gcx,
          gay,
          -gay - gcy,
          gcy
        );
      }
    };
  }

  // src/core/model.js
  function createScene(name = "") {
    return {
      version: 1,
      name,
      nextId: 1,
      baseNode: null,
      nodes: [],
      links: [],
      circles: [],
      faces: [],
      rules: []
    };
  }
  function cloneScene(scene) {
    return JSON.parse(JSON.stringify(scene));
  }
  function getNode(scene, id) {
    const node = scene.nodes.find((n) => n.id === id);
    if (!node) throw new Error(`\uB178\uB4DC ${id}\uC774(\uAC00) \uC5C6\uC2B5\uB2C8\uB2E4`);
    return node;
  }
  var LISTS = { node: "nodes", link: "links", circle: "circles", face: "faces", rule: "rules" };
  var listOf = (scene, kind) => scene[LISTS[kind]];
  var findItem = (scene, item) => item ? listOf(scene, item.kind).find((e) => e.id === item.id) ?? null : null;
  function findLink(scene, a, b) {
    return scene.links.find((l) => l.a === a && l.b === b || l.a === b && l.b === a) ?? null;
  }
  var topZ = (scene) => Math.max(0, ...scene.links.map((l) => l.z), ...scene.circles.map((c) => c.z), ...scene.faces.map((f) => f.z)) + 1;
  function addNode(scene, x, y, { fixed = false, internal = false } = {}) {
    const id = scene.nextId++;
    scene.nodes.push({ id, x, y, fixed, internal });
    if (scene.baseNode === null && !internal) scene.baseNode = id;
    return id;
  }
  function addLink(scene, a, b, { color = "#1d2733", width = 6, maxLength = 0 } = {}) {
    const p = getNode(scene, a);
    const q = getNode(scene, b);
    const length2 = Math.hypot(q.x - p.x, q.y - p.y);
    const id = scene.nextId++;
    scene.links.push({ id, a, b, length: length2, maxLength: Math.max(length2, maxLength), color, width, z: topZ(scene) });
    return id;
  }
  function addCircle(scene, kind, cx, cy, {
    width = 50,
    height = 50,
    bottomNode = null,
    fill = "#1d2733",
    filled = true,
    stroke = "#1d2733",
    strokeWidth = 0
  } = {}) {
    const sideInternal = kind === "circle2";
    const top = addNode(scene, cx, cy - height / 2);
    const bottom = bottomNode ?? addNode(scene, cx, cy + height / 2);
    const left = addNode(scene, cx - width / 2, cy, { internal: sideInternal });
    const right = addNode(scene, cx + width / 2, cy, { internal: sideInternal });
    const center = addNode(scene, cx, cy, { internal: true });
    const id = scene.nextId++;
    scene.circles.push({
      id,
      kind,
      top,
      bottom,
      left,
      right,
      center,
      side: 1,
      width,
      height,
      maxWidth: width,
      maxHeight: height,
      fill,
      filled,
      stroke,
      strokeWidth,
      z: topZ(scene)
    });
    return id;
  }
  function addFace(scene, nodes, { color = "#7fb2e5", opacity = 0.35, z = 0 } = {}) {
    if (new Set(nodes).size < 3) throw new Error("\uBA74\uC5D0\uB294 \uC11C\uB85C \uB2E4\uB978 \uB178\uB4DC\uAC00 3\uAC1C \uC774\uC0C1 \uD544\uC694\uD569\uB2C8\uB2E4");
    const id = scene.nextId++;
    scene.faces.push({ id, nodes: [...nodes], color, opacity, z });
    return id;
  }

  // src/core/problem.js
  var { compliance: COMP, minLength: MIN } = SOLVER;
  function itemNodes(scene, item) {
    if (item.kind === "link") {
      const link = scene.links.find((l) => l.id === item.id);
      return link ? [link.a, link.b] : [];
    }
    if (item.kind === "face") return scene.faces.find((f) => f.id === item.id)?.nodes ?? [];
    if (item.kind === "circle") {
      const c = scene.circles.find((k) => k.id === item.id);
      return c ? [c.top, c.bottom, c.left, c.right, c.center] : [];
    }
    if (item.kind === "nodes") return item.nodes;
    return scene.nodes.some((n) => n.id === item.id) ? [item.id] : [];
  }
  function neighbors(scene, nodes) {
    const groups = [
      ...scene.links.map((l) => [l.a, l.b]),
      ...scene.circles.map((c) => [c.top, c.bottom, c.left, c.right, c.center]),
      ...scene.rules.map((r) => r.nodes)
    ];
    return [.../* @__PURE__ */ new Set([...nodes, ...groups.filter((g) => g.some((id) => nodes.includes(id))).flat()])];
  }
  function whyNotDraggable(scene, item, tempFixed = []) {
    const isFixed = (id) => tempFixed.includes(id) || scene.nodes.some((n) => n.id === id && n.fixed);
    if (item.kind === "link") {
      const link = scene.links.find((l) => l.id === item.id);
      if (!link) return "\uB9C1\uD06C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4";
      return isFixed(link.a) && isFixed(link.b) ? "\uC591 \uB05D\uC774 \uACE0\uC815\uB41C \uB9C1\uD06C\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" : "";
    }
    if (item.kind === "face" || item.kind === "circle") {
      const nodes = itemNodes(scene, item);
      const name = item.kind === "face" ? "\uBA74" : "\uC6D0";
      if (!nodes.length) return `${name}\uC774 \uC5C6\uC2B5\uB2C8\uB2E4`;
      return nodes.every(isFixed) ? `\uBAA8\uB4E0 \uB178\uB4DC\uAC00 \uACE0\uC815\uB41C ${name}\uC740 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4` : "";
    }
    const node = scene.nodes.find((n) => n.id === item.id);
    if (!node) return "\uB178\uB4DC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (node.internal) return "\uB0B4\uBD80 \uB178\uB4DC\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (isFixed(item.id)) return "\uACE0\uC815 \uB178\uB4DC\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (scene.rules.some((r) => r.type === "slider" && r.locked && r.nodes[0] === item.id)) {
      return "\uC704\uCE58\uB97C \uC7A0\uADFC \uC2AC\uB77C\uC774\uB354\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    }
    return "";
  }
  function classify(scene, request) {
    const { item, lengthChange = false, editMode = false, tempFixed = [] } = request;
    const fixed = new Set(tempFixed);
    for (const n of scene.nodes) if (n.fixed) fixed.add(n.id);
    const ratios = scene.rules.filter((r) => r.type === "ratio").map((rule) => {
      const [first2, center, third] = rule.nodes;
      return { rule, first: first2, center, third, linkA: findLink(scene, first2, center), linkB: findLink(scene, center, third) };
    });
    const variableRatios = /* @__PURE__ */ new Set();
    const driven = /* @__PURE__ */ new Set();
    const variableLinks = /* @__PURE__ */ new Set();
    if (item.kind === "node") {
      const queue = [item.id];
      const vary = (r, follower) => {
        variableRatios.add(r);
        for (const l of [r.linkA, r.linkB]) if (l) variableLinks.add(l.id);
        queue.push(follower);
      };
      while (queue.length) {
        const id = queue.pop();
        driven.add(id);
        for (const r of ratios) {
          if (!variableRatios.has(r) && (r.first === id || r.third === id)) vary(r, r.first === id ? r.third : r.first);
        }
        for (const r of ratios) {
          if (variableRatios.has(r)) continue;
          if (variableLinks.has(r.linkA?.id)) vary(r, r.third);
          else if (variableLinks.has(r.linkB?.id)) vary(r, r.first);
        }
      }
    }
    const ratioLinks = new Set(ratios.flatMap((r) => [r.linkA?.id, r.linkB?.id]));
    const freeLinks = /* @__PURE__ */ new Set();
    const varyingCircles = /* @__PURE__ */ new Map();
    if (lengthChange) {
      const ends = itemNodes(scene, item);
      if (item.kind === "node") {
        for (const c of scene.circles) {
          if (c.top === item.id || c.bottom === item.id) varyingCircles.set(c.id, "vertical");
          else if (c.left === item.id || c.right === item.id) varyingCircles.set(c.id, "horizontal");
        }
      }
      if (varyingCircles.size === 0) {
        for (const l of scene.links) {
          if (!ratioLinks.has(l.id) && ends.includes(l.a) !== ends.includes(l.b)) freeLinks.add(l.id);
        }
      }
    }
    let axisOnly = null;
    const heldCenters = /* @__PURE__ */ new Set();
    for (const [id, axis] of [...varyingCircles]) {
      const c = scene.circles.find((k) => k.id === id);
      const visible = c.kind === "circle4" ? [c.top, c.bottom, c.left, c.right] : [c.top, c.bottom];
      for (const n of visible) {
        const hangs = scene.links.some((l) => l.a === n && fixed.has(l.b) || l.b === n && fixed.has(l.a));
        if (n !== item.id && hangs) fixed.add(n);
      }
      const pair = axis === "vertical" ? [c.top, c.bottom] : [c.left, c.right];
      const opposite = pair[0] === item.id ? pair[1] : pair[0];
      const count = visible.filter((n) => n !== item.id && fixed.has(n)).length;
      if (count === 1 && !fixed.has(opposite)) varyingCircles.delete(id);
      else if (count >= 2) axisOnly = opposite;
      else if (count === 0) heldCenters.add(c.center);
    }
    const placed = ([first2, vertex, third]) => fixed.has(first2) && [...variableRatios].some((r) => r.center === vertex && (r.first === third || r.third === third));
    const restingAngles = new Set(scene.rules.filter((r) => r.type === "angle" && (driven.has(r.nodes[0]) || placed(r.nodes))).map((r) => r.id));
    return {
      fixed,
      ratios,
      variableRatios,
      variableLinks,
      driven,
      freeLinks,
      varyingCircles,
      axisOnly,
      heldCenters,
      restingAngles,
      noUpper: editMode && lengthChange
    };
  }
  function linkConstraints(scene, plan, at, upper) {
    const implied = /* @__PURE__ */ new Set();
    const kept = /* @__PURE__ */ new Set();
    for (const r of plan.ratios) {
      if (!plan.variableRatios.has(r)) kept.add(r.linkA?.id);
      implied.add(r.linkB?.id);
    }
    const list3 = [];
    for (const l of scene.links) {
      if (plan.variableLinks.has(l.id)) continue;
      const [a, b] = [at(l.a), at(l.b)];
      if (plan.freeLinks.has(l.id)) list3.push(distanceRange(a, b, MIN, upper(l.maxLength), COMP.length));
      else if (!implied.has(l.id) || kept.has(l.id)) list3.push(distance(a, b, l.length, COMP.length));
    }
    return list3;
  }
  function circleConstraints(scene, plan, at, upper) {
    const list3 = [];
    for (const c of scene.circles) {
      const [t, b, l, r, o] = [c.top, c.bottom, c.left, c.right, c.center].map(at);
      list3.push(linearPoint([t, b, o], [0.5, 0.5, -1], COMP.length), linearPoint([l, r, o], [0.5, 0.5, -1], COMP.length));
      const axis = plan.varyingCircles.get(c.id);
      const k = c.width / c.height;
      if (c.kind === "circle2") {
        list3.push(perpendicularScaled(o, t, r, c.side * k, COMP.length));
        list3.push(axis ? distanceRange(t, b, Math.max(MIN, MIN / k), upper(Math.min(c.maxHeight, c.maxWidth / k)), COMP.length) : distance(t, b, c.height, COMP.length));
      } else if (axis === "horizontal") {
        list3.push(perpendicularFixed(o, r, t, c.height / 2, -c.side, COMP.length));
        list3.push(distanceRange(l, r, MIN, upper(c.maxWidth), COMP.length));
      } else {
        list3.push(perpendicularFixed(o, t, r, c.width / 2, c.side, COMP.length));
        list3.push(axis ? distanceRange(t, b, MIN, upper(c.maxHeight), COMP.length) : distance(t, b, c.height, COMP.length));
      }
    }
    return list3;
  }
  function ratioConstraints(plan, at, upper) {
    const list3 = [];
    for (const r of plan.ratios) {
      const k = r.rule.value;
      const [p, m, q] = [r.first, r.center, r.third].map(at);
      list3.push(linearPoint([p, m, q], [k, -1 - k, 1], COMP.ratio));
      if (plan.variableRatios.has(r)) {
        const longest = Math.min(r.linkA?.maxLength ?? Infinity, (r.linkB?.maxLength ?? Infinity) / k);
        list3.push(distanceRange(p, m, Math.max(MIN, MIN / k), upper(longest), COMP.length));
      }
    }
    return list3;
  }
  function angleConstraints(scene, plan, at, start) {
    const list3 = [];
    for (const rule of scene.rules) {
      if (rule.type !== "angle" || plan.restingAngles.has(rule.id)) continue;
      const [a, v, c] = rule.nodes.map(at);
      const sign = signedAngle(start, a, v, c) < 0 ? -1 : 1;
      const arm = (e) => Math.hypot(start[2 * e] - start[2 * v], start[2 * e + 1] - start[2 * v + 1]);
      list3.push(angle(a, v, c, sign * rule.value, Math.max(1, Math.min(arm(a), arm(c))), COMP.angle));
    }
    return list3;
  }
  function sliderConstraints(scene, at, near) {
    return scene.rules.filter((rule) => rule.type === "slider").map((rule) => {
      const [s, a, b] = rule.nodes.map(at);
      const make = (oneWay) => rule.locked ? atRatio(s, a, b, rule.value, COMP.slider, oneWay) : onSegment(s, a, b, COMP.slider, oneWay);
      const led = !near.has(s);
      return { both: make(false), follow: led ? make(true) : null, resting: led && !rule.locked ? s : null };
    });
  }
  function compile(scene, request) {
    const { item } = request;
    const plan = classify(scene, request);
    const index = new Map(scene.nodes.map((n, i) => [n.id, i]));
    const at = (id) => index.get(id);
    const isFixed = (i) => plan.fixed.has(scene.nodes[i].id);
    const upper = (value) => plan.noUpper ? Infinity : value;
    const start = new Float64Array(2 * scene.nodes.length);
    scene.nodes.forEach((n, i) => {
      start[2 * i] = n.x;
      start[2 * i + 1] = n.y;
    });
    const ends = itemNodes(scene, item);
    const dragged = ends.filter((id) => !plan.fixed.has(id)).map(at);
    const grab = { nodes: ends.map(at), weights: item.weights ?? ends.map(() => 1 / ends.length) };
    const shape = [
      ...linkConstraints(scene, plan, at, upper),
      ...circleConstraints(scene, plan, at, upper),
      ...ratioConstraints(plan, at, upper),
      ...angleConstraints(scene, plan, at, start)
    ];
    const sliders = sliderConstraints(scene, at, reach(scene.nodes.length, shape, dragged, isFixed));
    const all = [...shape, ...sliders.map((s) => s.both)];
    const order = [...reach(scene.nodes.length, all, dragged, isFixed)];
    const rank = new Map(order.map((i, r) => [i, r]));
    const arrange = (list3) => list3.map((c) => ({ c, first: Math.min(...c.nodes.map((i) => rank.get(i) ?? Infinity)) })).filter((e) => e.first < Infinity).sort((p, q) => p.first - q.first).map((e) => e.c);
    const pins = new Set([...plan.heldCenters].map(at));
    for (const r of plan.variableRatios) if (!plan.driven.has(r.center)) pins.add(at(r.center));
    const variants = [];
    const addVariants = (constraints) => {
      if (pins.size) variants.push({ constraints, pins });
      variants.push({ constraints, pins: /* @__PURE__ */ new Set() });
    };
    if (sliders.some((s) => s.follow)) addVariants(arrange([...shape, ...sliders.map((s) => s.follow ?? s.both)]));
    addVariants(arrange(all));
    const own = item.kind === "node" && scene.rules.find((r) => r.type === "slider" && r.nodes[0] === item.id);
    const segment = own ? [at(own.nodes[1]), at(own.nodes[2])] : null;
    const resting = new Set(sliders.map((s) => s.resting));
    const baseMass = new Float64Array(scene.nodes.length);
    for (const i of order) {
      if (isFixed(i) || segment?.includes(i)) baseMass[i] = 0;
      else baseMass[i] = resting.has(i) ? SOLVER.restingSliderInverseMass : 1;
    }
    return {
      plan,
      index,
      start,
      dragged,
      grab,
      segment,
      variants,
      every: all,
      baseMass,
      order,
      pivot: findPivot(scene, plan, item, ends, at),
      axes: scene.circles.map((c) => [c.top, c.bottom, c.left, c.right].map(at))
    };
  }
  function reach(n, constraints, seeds, isFixed) {
    const touching = Array.from({ length: n }, () => []);
    for (const c of constraints) for (const i of c.nodes) touching[i].push(c);
    const seen = new Set(seeds);
    for (const i of seen) {
      if (isFixed(i)) continue;
      for (const c of touching[i]) for (const j of c.nodes) seen.add(j);
    }
    return seen;
  }
  function findPivot(scene, plan, item, ends, at) {
    if (item.kind !== "node") {
      const fixedEnds = ends.filter((id) => plan.fixed.has(id));
      return fixedEnds.length === 1 ? at(fixedEnds[0]) : null;
    }
    const centers = /* @__PURE__ */ new Set();
    for (const l of scene.links) {
      if (l.a !== item.id && l.b !== item.id) continue;
      if (plan.freeLinks.has(l.id) || plan.variableLinks.has(l.id)) continue;
      const other = l.a === item.id ? l.b : l.a;
      if (plan.fixed.has(other)) centers.add(other);
    }
    for (const c of scene.circles) {
      const nodes = [c.top, c.bottom, c.left, c.right];
      if (!nodes.includes(item.id) || plan.varyingCircles.has(c.id)) continue;
      for (const id of nodes) if (id !== item.id && plan.fixed.has(id)) centers.add(id);
    }
    return centers.size === 1 ? at([...centers][0]) : null;
  }

  // src/core/linear.js
  var grow = (array, size) => {
    if (array.length >= size) return array;
    const next2 = new array.constructor(Math.max(size, array.length * 2));
    next2.set(array);
    return next2;
  };
  var RowBuffer = class {
    constructor() {
      this.count = 0;
      this.terms = 0;
      this.c = new Float64Array(64);
      this.compliance = new Float64Array(64);
      this.start = new Int32Array(65);
      this.node = new Int32Array(192);
      this.gx = new Float64Array(192);
      this.gy = new Float64Array(192);
    }
    clear() {
      this.count = 0;
      this.terms = 0;
    }
    /** 새 식을 시작한다. 항은 이어서 term()으로 넣는다. */
    row(c, compliance) {
      const i = this.count++;
      if (i >= this.c.length) {
        this.c = grow(this.c, i + 1);
        this.compliance = grow(this.compliance, i + 1);
        this.start = grow(this.start, this.c.length + 1);
      }
      this.c[i] = c;
      this.compliance[i] = compliance;
      this.start[i] = this.terms;
      this.start[i + 1] = this.terms;
    }
    term(node, gx, gy) {
      if (gx === 0 && gy === 0) return;
      const e = this.terms++;
      if (e >= this.node.length) {
        this.node = grow(this.node, e + 1);
        this.gx = grow(this.gx, e + 1);
        this.gy = grow(this.gy, e + 1);
      }
      this.node[e] = node;
      this.gx[e] = gx;
      this.gy[e] = gy;
      this.start[this.count] = this.terms;
    }
  };
  var matrix = new Float64Array(1024);
  var head = new Int32Array(64);
  var next = new Int32Array(192);
  var owner = new Int32Array(192);
  var first = new Int32Array(64);
  var solution = new Float64Array(64);
  var pivots = new Float64Array(64);
  function solveRows(rows2, invMass, dx) {
    dx.fill(0);
    const m = rows2.count;
    if (m === 0) return;
    const n = invMass.length;
    matrix = grow(matrix, m * m);
    head = grow(head, n);
    next = grow(next, rows2.terms);
    owner = grow(owner, rows2.terms);
    first = grow(first, m);
    solution = grow(solution, m);
    pivots = grow(pivots, m);
    const A = matrix;
    const x = solution;
    const d = pivots;
    const { start, node, gx, gy, c, compliance } = rows2;
    head.fill(-1, 0, n);
    for (let i = 0; i < m; i++) {
      let low = i;
      for (let e = start[i]; e < start[i + 1]; e++) {
        const k = node[e];
        next[e] = -1;
        if (invMass[k] === 0) continue;
        owner[e] = i;
        next[e] = head[k];
        head[k] = e;
        for (let p = next[e]; p >= 0; p = next[p]) if (owner[p] < low) low = owner[p];
      }
      first[i] = low;
      A.fill(0, i * m + low, i * m + i + 1);
    }
    for (let k = 0; k < n; k++) {
      const w = invMass[k];
      for (let p = head[k]; p >= 0; p = next[p]) {
        const ri = owner[p] * m;
        const wx = w * gx[p];
        const wy = w * gy[p];
        for (let q = p; q >= 0; q = next[q]) A[ri + owner[q]] += wx * gx[q] + wy * gy[q];
      }
    }
    for (let i = 0; i < m; i++) {
      const ri = i * m;
      const fi = first[i];
      const original = A[ri + i];
      let diag = original * (1 + compliance[i]);
      let rhs = -c[i];
      for (let j = fi; j < i; j++) {
        const rj = j * m;
        let sum = A[ri + j];
        for (let k = fi > first[j] ? fi : first[j]; k < j; k++) sum -= A[ri + k] * A[rj + k];
        A[ri + j] = sum;
      }
      for (let j = fi; j < i; j++) {
        const u = A[ri + j];
        const l = u * d[j];
        diag -= u * l;
        A[ri + j] = l;
        rhs -= l * x[j];
      }
      const keep = original > 1e-14 && diag > original * 1e-11;
      d[i] = keep ? 1 / diag : 0;
      x[i] = keep ? rhs : 0;
    }
    for (let i = 0; i < m; i++) x[i] *= d[i];
    for (let i = m - 1; i >= 0; i--) {
      const xi = x[i];
      if (xi === 0) continue;
      for (let j = first[i]; j < i; j++) x[j] -= A[i * m + j] * xi;
      for (let e = start[i]; e < start[i + 1]; e++) {
        const k = node[e];
        const w = invMass[k] * xi;
        dx[2 * k] += w * gx[e];
        dx[2 * k + 1] += w * gy[e];
      }
    }
  }

  // src/core/motion.js
  var rows = new RowBuffer();
  var correction = new Float64Array(0);
  function measure(x, constraints) {
    rows.clear();
    for (let i = 0; i < constraints.length; i++) constraints[i].emit(x, rows);
    let error = 0;
    for (let i = 0; i < rows.count; i++) {
      const e = Math.abs(rows.c[i]);
      if (!(e < SOLVER.diverged)) return Infinity;
      if (e > error) error = e;
    }
    return error;
  }
  var reset = (constraints) => {
    for (const c of constraints) c.reset?.();
  };
  function largestError(x, constraints) {
    reset(constraints);
    return measure(x, constraints);
  }
  function project(x, constraints, invMass, iterations) {
    const size = x.length;
    if (correction.length !== size) correction = new Float64Array(size);
    reset(constraints);
    let best = Infinity;
    let stalled = 0;
    for (let it = 0; ; it++) {
      const error = measure(x, constraints);
      if (error < SOLVER.tolerance) return true;
      if (it >= iterations || error === Infinity) return false;
      if (error < best * SOLVER.stallRatio) {
        best = error;
        stalled = 0;
      } else if (++stalled > SOLVER.stallIterations) {
        return false;
      }
      solveRows(rows, invMass, correction);
      let move = 0;
      for (let i = 0; i < size; i += 2) {
        move = Math.max(move, correction[i] * correction[i] + correction[i + 1] * correction[i + 1]);
      }
      if (!Number.isFinite(move)) return false;
      const scale = Math.min(1, SOLVER.maxCorrection / Math.max(Math.sqrt(move), 1e-12));
      for (let i = 0; i < size; i++) x[i] += correction[i] * scale;
    }
  }
  function grabPoint({ grab }, x) {
    const p = { x: 0, y: 0 };
    grab.nodes.forEach((i, k) => {
      p.x += grab.weights[k] * x[2 * i];
      p.y += grab.weights[k] * x[2 * i + 1];
    });
    return p;
  }
  function aimAround(problem, target, x) {
    const { dragged, pivot } = problem;
    const cx = x[2 * pivot];
    const cy = x[2 * pivot + 1];
    const held = grabPoint(problem, x);
    const close = Math.hypot(held.x - cx, held.y - cy) < SOLVER.pivotDeadZone;
    const rx = (close ? x[2 * dragged[0]] : held.x) - cx;
    const ry = (close ? x[2 * dragged[0] + 1] : held.y) - cy;
    const radius = Math.max(...dragged.map((i) => Math.hypot(x[2 * i] - cx, x[2 * i + 1] - cy)));
    const turn = Math.atan2(rx * (target.y - cy) - ry * (target.x - cx), rx * (target.x - cx) + ry * (target.y - cy));
    return {
      left: Math.abs(turn) * radius,
      goals(size) {
        const a = Math.sign(turn) * Math.min(Math.abs(turn), size / Math.max(radius, 1));
        return dragged.map((node) => {
          const dx = x[2 * node] - cx;
          const dy = x[2 * node + 1] - cy;
          return { node, x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
        });
      }
    };
  }
  function limitTarget({ segment, plan, index }, target, from, x) {
    if (segment) {
      const [ax, ay, bx, by] = segment.flatMap((i) => [x[2 * i], x[2 * i + 1]]);
      const t = clamp01(alongLine(target.x, target.y, ax, ay, bx, by));
      return { x: ax + t * (bx - ax), y: ay + t * (by - ay) };
    }
    if (plan.axisOnly !== null) {
      const o = index.get(plan.axisOnly);
      const ox = x[2 * o];
      const oy = x[2 * o + 1];
      const t = alongLine(target.x, target.y, ox, oy, from.x, from.y);
      return { x: ox + t * (from.x - ox), y: oy + t * (from.y - oy) };
    }
    return target;
  }
  function aim(problem, target, x) {
    if (problem.pivot !== null) return aimAround(problem, target, x);
    const from = grabPoint(problem, x);
    const to = limitTarget(problem, target, from, x);
    const mx = to.x - from.x;
    const my = to.y - from.y;
    const left = Math.hypot(mx, my);
    return {
      left,
      goals(size) {
        const f = left > size ? size / left : 1;
        return problem.dragged.map((node) => ({ node, x: x[2 * node] + mx * f, y: x[2 * node + 1] + my * f }));
      }
    };
  }
  function circlesKeepSide(axes, before, after) {
    const same2 = (p, q) => (before[2 * p] - before[2 * q]) * (after[2 * p] - after[2 * q]) + (before[2 * p + 1] - before[2 * q + 1]) * (after[2 * p + 1] - after[2 * q + 1]) >= 0;
    return axes.every(([top, bottom, left, right]) => same2(top, bottom) && same2(left, right));
  }
  function staysNear(order, before, after, limit) {
    return order.every((i) => Math.hypot(after[2 * i] - before[2 * i], after[2 * i + 1] - before[2 * i + 1]) <= limit);
  }
  function buckle(y, x, goal, order, mass) {
    const mx = goal.x - x[2 * goal.node];
    const my = goal.y - x[2 * goal.node + 1];
    const l = Math.max(Math.hypot(mx, my), 1e-9);
    let side = 1;
    for (const i of order) {
      if (mass[i] === 0) continue;
      y[2 * i] += side * -my / l;
      y[2 * i + 1] += side * mx / l;
      side = -side;
    }
  }
  function relax({ start, variants, every, baseMass, order, axes }) {
    for (const v of variants) {
      const y = Float64Array.from(start);
      const near = SOLVER.stepSize * SOLVER.jumpRatio;
      if (project(y, v.constraints, baseMass, SOLVER.maxIterations) && staysNear(order, start, y, near) && circlesKeepSide(axes, start, y) && largestError(y, every) < SOLVER.tolerance * 4) return y;
    }
    return null;
  }
  var Walker = class {
    /** @param {Problem} problem @param {{x:number,y:number}} target */
    constructor(problem, target) {
      this.problem = problem;
      this.target = target;
      this.pinnedRest = 0;
      this.slide = null;
    }
    left(x) {
      return aim(this.problem, this.target, x).left;
    }
    /**
     * 한 가지 방법으로 풀어 본다.
     * @param {{mass:number, iterations:number, bend?:boolean}} how mass는 끄는 노드의 역질량. 0이면 못 박는다
     * @returns {Float64Array|null} 제약을 만족한 새 좌표
     */
    attempt(x, variant, goals, size, { mass: dragMass, iterations, bend = false }) {
      const { baseMass, order, axes } = this.problem;
      const y = Float64Array.from(x);
      const mass = Float64Array.from(baseMass);
      for (const i of variant.pins) mass[i] = 0;
      if (bend) buckle(y, x, goals[0], order, mass);
      for (const g of goals) {
        mass[g.node] = dragMass;
        y[2 * g.node] = g.x;
        y[2 * g.node + 1] = g.y;
      }
      const good = project(y, variant.constraints, mass, iterations) && staysNear(order, x, y, size * SOLVER.jumpRatio) && circlesKeepSide(axes, x, y);
      return good ? y : null;
    }
    /** 끄는 노드가 방금 움직인 방향을 기억한다. */
    rememberSlide(variant, x, y) {
      const p = grabPoint(this.problem, x);
      const q = grabPoint(this.problem, y);
      const mx = q.x - p.x;
      const my = q.y - p.y;
      const l = Math.hypot(mx, my);
      this.slide = l > 1e-6 ? { x: mx / l, y: my / l, variant } : null;
    }
    /** 방법 1: 한계에 막혀 옆으로만 움직이는 중이면, 남은 거리 중 그 방향의 몫만큼 바로 미끄러뜨린다. */
    trySlide(x, size, left) {
      if (!this.slide) return null;
      const { x: sx, y: sy, variant } = this.slide;
      this.slide = null;
      const p = grabPoint(this.problem, x);
      const amount = (this.target.x - p.x) * sx + (this.target.y - p.y) * sy;
      const f = Math.max(-size, Math.min(size, amount));
      const goals = this.problem.dragged.map((node) => ({ node, x: x[2 * node] + sx * f, y: x[2 * node + 1] + sy * f }));
      const y = this.attempt(x, variant, goals, size, { mass: SOLVER.dragInverseMass, iterations: SOLVER.maxPinnedIterations });
      if (!y || !(this.left(y) < left - SOLVER.minProgress)) return null;
      this.rememberSlide(variant, x, y);
      return y;
    }
    /** 방법 2, 4: 끄는 노드를 목표에 못 박고 나머지를 맞춘다. bend면 펴진 구조를 살짝 접고 시작한다. */
    tryPinned(x, goals, size, bend) {
      for (const v of this.problem.variants) {
        const y = this.attempt(x, v, goals, size, { mass: 0, iterations: SOLVER.maxPinnedIterations, bend });
        if (y) return y;
      }
      return null;
    }
    /** 방법 3: 끄는 노드도 밀릴 수 있게 풀어 목표에 가장 가까운 곳을 찾는다. */
    tryNearest(x, goals, size, left) {
      let best = null;
      let bestVariant = null;
      let bestLeft = left - SOLVER.minProgress;
      for (const v of this.problem.variants) {
        const y = this.attempt(x, v, goals, size, { mass: SOLVER.dragInverseMass, iterations: SOLVER.maxIterations });
        if (!y) continue;
        const now = this.left(y);
        if (now < bestLeft - (best ? SOLVER.betterBy : 0)) {
          best = y;
          bestVariant = v;
          bestLeft = now;
        }
      }
      const { pivot, segment, plan } = this.problem;
      if (best && pivot === null && !segment && plan.axisOnly === null) this.rememberSlide(bestVariant, x, best);
      return best;
    }
    /** size만큼 전진한 좌표를 찾는다. 못 찾으면 null */
    advance(x, size) {
      const now = aim(this.problem, this.target, x);
      const slid = this.trySlide(x, size, now.left);
      if (slid) return slid;
      const goals = now.goals(size);
      if (this.pinnedRest > 0) {
        this.pinnedRest--;
      } else {
        const y = this.tryPinned(x, goals, size, false);
        if (y) return y;
        this.pinnedRest = SOLVER.pinnedRest;
      }
      const near = this.tryNearest(x, goals, size, now.left);
      if (near) return near;
      this.pinnedRest = 0;
      return this.tryPinned(x, goals, size, true);
    }
    /** 다음 단계의 좌표. 더 가까워질 수 없으면 null */
    next(x) {
      const left = this.left(x);
      for (const size of [SOLVER.stepSize, SOLVER.fineStepSize]) {
        const y = this.advance(x, size);
        if (y && this.left(y) < left - SOLVER.minStepGain) return y;
      }
      return null;
    }
  };

  // src/core/solver.js
  function solve(scene, request) {
    const { target, maxMs } = request;
    const blocked = whyNotDraggable(scene, request.item, request.tempFixed);
    if (blocked) return stay(scene, blocked, false);
    if (!Number.isFinite(target.x) || !Number.isFinite(target.y)) return stay(scene, "\uBAA9\uD45C \uC88C\uD45C\uAC00 \uC22B\uC790\uAC00 \uC544\uB2D9\uB2C8\uB2E4", true);
    const problem = compile(scene, request);
    const walker = new Walker(problem, target);
    const began = maxMs === void 0 ? 0 : performance.now();
    let x = problem.start;
    let reached = false;
    let pending = true;
    for (let i = 0; i < (request.maxSteps ?? SOLVER.maxSteps); i++) {
      if (walker.left(x) < SOLVER.reachTolerance) {
        reached = true;
        pending = false;
        break;
      }
      if (i > 0 && maxMs !== void 0 && performance.now() - began >= maxMs) break;
      const next2 = walker.next(x);
      if (!next2) {
        pending = false;
        break;
      }
      x = next2;
    }
    const positions = new Map(scene.nodes.map((n, i) => [n.id, { x: x[2 * i], y: x[2 * i + 1] }]));
    const { violations, worst } = checkLengths(scene, problem.plan, positions);
    const broken = x !== problem.start && !(largestError(x, problem.variants.at(-1).constraints) <= SOLVER.severe);
    if (!(worst <= SOLVER.severe) || broken) return stay(scene, "\uACC4\uC0B0 \uC624\uCC28\uAC00 \uCEE4\uC11C \uACB0\uACFC\uB97C \uBC84\uB838\uC2B5\uB2C8\uB2E4", true);
    return {
      ok: true,
      reason: reached || pending ? "" : "\uB354 \uC6C0\uC9C1\uC77C \uC218 \uC5C6\uB294 \uC704\uCE58\uC785\uB2C8\uB2E4",
      positions,
      ruleValues: ruleValues(scene, positions),
      violations,
      severe: false,
      reached,
      pending,
      error: worst
    };
  }
  function settle(scene, nodes, hold = []) {
    const x = relax(compile(scene, { item: { kind: "nodes", nodes: neighbors(scene, nodes) }, tempFixed: hold }));
    return x && new Map(scene.nodes.map((n, i) => [n.id, { x: x[2 * i], y: x[2 * i + 1] }]));
  }
  function stay(scene, reason, severe) {
    const positions = new Map(scene.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    return {
      ok: false,
      reason,
      positions,
      ruleValues: ruleValues(scene, positions),
      violations: [],
      severe,
      reached: false,
      pending: false,
      error: 0
    };
  }
  function checkLengths(scene, plan, positions) {
    const violations = [];
    let worst = 0;
    for (const l of scene.links) {
      const d = gap(positions.get(l.a), positions.get(l.b));
      const changes = plan.variableLinks.has(l.id) || plan.freeLinks.has(l.id);
      const error = changes ? Math.max(0, SOLVER.minLength - d, plan.noUpper ? 0 : d - l.maxLength) : Math.abs(d - l.length);
      if (!(error <= worst)) worst = error;
      if (error > SOLVER.violation) violations.push(l.id);
    }
    return { violations, worst };
  }
  function ruleValues(scene, positions) {
    return new Map(scene.rules.map((rule) => {
      const [a, b, c] = rule.nodes.map((id) => positions.get(id));
      let value = rule.value;
      if (rule.type === "angle") value = Math.abs(turnAt(a, b, c));
      else if (rule.type === "ratio") value = gap(c, b) / Math.max(gap(a, b), 1e-9);
      else if (!rule.locked) value = nearestOnSegment(a, b, c);
      return [rule.id, value];
    }));
  }
  function finalize(scene, request) {
    const plan = classify(scene, request);
    const positions = new Map(scene.nodes.map((n) => [n.id, n]));
    const between = (a, b) => gap(positions.get(a), positions.get(b));
    const measured = ruleValues(scene, positions);
    const limit = (value, max) => Math.max(SOLVER.minLength, plan.noUpper ? value : Math.min(value, max));
    const links = [];
    for (const l of scene.links) {
      if (!plan.variableLinks.has(l.id) && !plan.freeLinks.has(l.id)) continue;
      const length2 = limit(between(l.a, l.b), l.maxLength);
      links.push({ id: l.id, length: length2, maxLength: plan.noUpper ? length2 : l.maxLength });
    }
    const circles = [];
    for (const [id, axis] of plan.varyingCircles) {
      const c = scene.circles.find((k) => k.id === id);
      let { width, height } = c;
      if (axis === "horizontal") width = limit(between(c.left, c.right), c.maxWidth);
      else height = limit(between(c.top, c.bottom), c.maxHeight);
      if (c.kind === "circle2") width = limit(height * c.width / c.height, c.maxWidth);
      circles.push({
        id,
        width,
        height,
        maxWidth: plan.noUpper ? width : c.maxWidth,
        maxHeight: plan.noUpper ? height : c.maxHeight
      });
    }
    const rules = [];
    for (const r of scene.rules) {
      if (r.type === "slider" || plan.restingAngles.has(r.id)) rules.push({ id: r.id, value: measured.get(r.id) });
    }
    return { links, circles, rules };
  }

  // src/core/drag.js
  var assignById = (list3, patches) => {
    for (const patch of patches) Object.assign(list3.find((e) => e.id === patch.id), patch);
  };
  function commit(scene, request) {
    const patch = finalize(scene, request);
    assignById(scene.links, patch.links);
    assignById(scene.circles, patch.circles);
    assignById(scene.rules, patch.rules);
  }
  var points = (scene, item) => itemNodes(scene, item).map((id) => scene.nodes.find((n) => n.id === id));
  function weighted(scene, item, weights) {
    const p = { x: 0, y: 0 };
    points(scene, item).forEach((n, i) => {
      p.x += weights[i] * n.x;
      p.y += weights[i] * n.y;
    });
    return p;
  }
  function grabWeights(scene, item, point) {
    const nodes = points(scene, item);
    if (item.kind === "link") {
      const t = nearestOnSegment(point, nodes[0], nodes[1]);
      return [1 - t, t];
    }
    const even = nodes.map(() => 1 / nodes.length);
    if (nodes.length < 3) return even;
    const c = weighted(scene, item, even);
    let xx = 0;
    let xy = 0;
    let yy = 0;
    for (const n of nodes) {
      xx += (n.x - c.x) ** 2;
      xy += (n.x - c.x) * (n.y - c.y);
      yy += (n.y - c.y) ** 2;
    }
    const det = xx * yy - xy * xy;
    if (det < 1e-6 * (xx + yy) ** 2) return even;
    const gx = (yy * (point.x - c.x) - xy * (point.y - c.y)) / det;
    const gy = (xx * (point.y - c.y) - xy * (point.x - c.x)) / det;
    return nodes.map((n, i) => even[i] + gx * (n.x - c.x) + gy * (n.y - c.y));
  }
  var DragSession = class {
    /**
     * @param {import('./model.js').Scene} scene
     * @param {import('./solver.js').DragItem} item
     * @param {{x:number,y:number}} point 처음 잡은 좌표
     * @param {{lengthChange?:boolean, editMode?:boolean, tempFixed?:number[]}} options
     */
    constructor(scene, item, point, options = {}) {
      this.scene = scene;
      this.blocked = whyNotDraggable(scene, item, options.tempFixed);
      this.item = this.blocked ? item : { ...item, weights: item.weights ?? grabWeights(scene, item, point) };
      this.options = { lengthChange: false, editMode: false, tempFixed: [], ...options };
      const held = this.blocked ? point : weighted(scene, item, this.item.weights);
      this.offset = { x: held.x - point.x, y: held.y - point.y };
    }
    request(point) {
      return { item: this.item, target: { x: point.x + this.offset.x, y: point.y + this.offset.y }, ...this.options };
    }
    /** 드래그 중에 길이 변경이나 임시 고정을 바꾼다. 그때까지의 길이는 먼저 저장한다. */
    setOptions(options) {
      if (!this.blocked) commit(this.scene, this.request({ x: 0, y: 0 }));
      Object.assign(this.options, options);
      this.blocked = whyNotDraggable(this.scene, this.item, this.options.tempFixed);
    }
    /** @returns {import('./solver.js').Result} */
    move(point) {
      const result = solve(this.scene, this.request(point));
      if (result.ok) {
        for (const n of this.scene.nodes) {
          const p = result.positions.get(n.id);
          n.x = p.x;
          n.y = p.y;
        }
      }
      return result;
    }
    end() {
      if (!this.blocked) commit(this.scene, this.request({ x: 0, y: 0 }));
    }
  };
  function dragTo(scene, item, target, options = {}) {
    const count = itemNodes(scene, item).length;
    const weights = item.weights ?? Array(count).fill(1 / count);
    const from = weighted(scene, item, weights);
    const session = new DragSession(scene, { ...item, weights }, from, options);
    const result = session.move(target);
    session.end();
    return result;
  }

  // src/core/words.js
  var FINAL = { 0: "\u3147", 1: "\u3139", 3: "\u3141", 6: "\u3131", 7: "\u3139", 8: "\u3139" };
  var object = (n) => `${n}${FINAL[n % 10] ? "\uC744" : "\uB97C"}`;
  var toward = (n) => `${n}${FINAL[n % 10] && FINAL[n % 10] !== "\u3139" ? "\uC73C\uB85C" : "\uB85C"}`;

  // src/core/elements.js
  var done = (message, item = null) => ({ ok: true, message, item });
  var refuse = (message) => ({ ok: false, message, item: null });
  var SHAPES = {
    link(scene, x, y) {
      const half = EDIT.linkLength / 2;
      const id = addLink(scene, addNode(scene, x - half, y), addNode(scene, x + half, y));
      return done("\uB9C1\uD06C\uB97C \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4", { kind: "link", id });
    },
    triangle(scene, x, y) {
      const half = EDIT.triangleSide / 2;
      const height = half * Math.sqrt(3);
      return polygon(scene, "\uC0BC\uAC01\uD615", [[x, y - height * 2 / 3], [x + half, y + height / 3], [x - half, y + height / 3]]);
    },
    rectangle(scene, x, y) {
      const [w, h2] = [EDIT.rectangleWidth / 2, EDIT.rectangleHeight / 2];
      return polygon(scene, "\uC0AC\uAC01\uD615", [[x - w, y - h2], [x + w, y - h2], [x + w, y + h2], [x - w, y + h2]]);
    },
    circle4(scene, x, y) {
      const id = addCircle(scene, "circle4", x, y, { width: EDIT.circleSize, height: EDIT.circleSize });
      return done("\uC6D04\uB97C \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4", { kind: "circle", id });
    },
    circle2(scene, x, y) {
      const id = addCircle(scene, "circle2", x, y, { width: EDIT.circleSize, height: EDIT.circleSize });
      return done("\uC6D02\uB97C \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4", { kind: "circle", id });
    }
  };
  function polygon(scene, name, points2) {
    const nodes = points2.map(([x, y]) => addNode(scene, x, y));
    const id = addFace(scene, nodes, { z: topZ(scene) });
    nodes.forEach((n, i) => addLink(scene, n, nodes[(i + 1) % nodes.length]));
    return done(`${name}\uC744 \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4`, { kind: "face", id });
  }
  function makeFace(scene, nodes) {
    if (new Set(nodes).size < 3) return refuse("\uBA74\uC744 \uB9CC\uB4E4\uB824\uBA74 \uB178\uB4DC\uB97C 3\uAC1C \uC774\uC0C1 \uACE0\uB974\uC138\uC694");
    if (nodes.some((id) => getNode(scene, id).internal)) return refuse("\uB0B4\uBD80 \uB178\uB4DC\uB85C\uB294 \uBA74\uC744 \uB9CC\uB4E4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    return done("\uBA74\uC744 \uB9CC\uB4E4\uC5C8\uC2B5\uB2C8\uB2E4", { kind: "face", id: addFace(scene, [...new Set(nodes)]) });
  }
  var circleNodes = (c) => [c.top, c.bottom, c.left, c.right, c.center];
  function isUsed(scene, id) {
    return scene.links.some((l) => l.a === id || l.b === id) || scene.circles.some((c) => circleNodes(c).includes(id)) || scene.faces.some((f) => f.nodes.includes(id));
  }
  function sweep(scene, candidates) {
    const gone = new Set(candidates.filter((id) => !isUsed(scene, id)));
    scene.nodes = scene.nodes.filter((n) => !gone.has(n.id));
    scene.rules = scene.rules.filter((r) => !r.nodes.some((id) => gone.has(id)));
    if (scene.baseNode === null || !gone.has(scene.baseNode)) return "";
    scene.baseNode = scene.nodes.filter((n) => !n.internal).reduce((min, n) => Math.min(min, n.id), Infinity);
    if (scene.baseNode === Infinity) {
      scene.baseNode = null;
      return "";
    }
    return `. \uAE30\uC900\uC810\uC744 \uB178\uB4DC ${toward(scene.baseNode)} \uC62E\uACBC\uC2B5\uB2C8\uB2E4`;
  }
  function dropThinFaces(scene) {
    const thin = scene.faces.filter((f) => new Set(f.nodes).size < 3);
    scene.faces = scene.faces.filter((f) => !thin.includes(f));
    return thin.flatMap((f) => f.nodes);
  }
  function removeItem(scene, item) {
    const target = findItem(scene, item);
    if (!target) return refuse("\uC9C0\uC6B8 \uC694\uC18C\uB97C \uBA3C\uC800 \uACE0\uB974\uC138\uC694");
    if (item.kind === "node") return refuse("\uB178\uB4DC\uB9CC \uB530\uB85C \uC9C0\uC6B8 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uB9C1\uD06C, \uC6D0, \uBA74\uC744 \uACE0\uB974\uC138\uC694");
    const list3 = listOf(scene, item.kind);
    list3.splice(list3.indexOf(target), 1);
    if (item.kind === "rule") return done("\uADDC\uCE59\uC744 \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4");
    if (item.kind === "link") {
      const pair = (p, q) => p === target.a && q === target.b || p === target.b && q === target.a;
      scene.rules = scene.rules.filter(({ type, nodes: [a, b, c] }) => !(type === "ratio" && (pair(a, b) || pair(b, c)) || type === "slider" && pair(b, c)));
      return done(`\uB9C1\uD06C\uB97C \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4${sweep(scene, [target.a, target.b])}`);
    }
    if (item.kind === "circle") return done(`\uC6D0\uC744 \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4${sweep(scene, circleNodes(target))}`);
    return done(`\uBA74\uC744 \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4${sweep(scene, target.nodes)}`);
  }
  function whyNotConnect(scene, a, b) {
    const both = (nodes) => nodes.includes(a) && nodes.includes(b);
    if (a === b) return "\uC11C\uB85C \uB2E4\uB978 \uB178\uB4DC\uB97C \uACB9\uCCD0 \uC8FC\uC138\uC694";
    if (scene.links.some((l) => both([l.a, l.b]))) return "\uAC19\uC740 \uB9C1\uD06C\uC758 \uC591 \uB05D\uC740 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (scene.circles.some((c) => both(circleNodes(c)))) return "\uAC19\uC740 \uC6D0\uC758 \uB178\uB4DC\uB07C\uB9AC\uB294 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (scene.rules.some((r) => both(r.nodes))) return "\uAC19\uC740 \uADDC\uCE59\uC5D0 \uC18D\uD55C \uB178\uB4DC\uB07C\uB9AC\uB294 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    const slides = (id) => scene.rules.some((r) => r.type === "slider" && r.nodes[0] === id);
    if (slides(a) && slides(b)) return "\uC2AC\uB77C\uC774\uB354 \uB178\uB4DC\uB07C\uB9AC\uB294 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    return "";
  }
  function connect(scene, first2, second) {
    const reason = whyNotConnect(scene, first2, second);
    if (reason) return refuse(reason);
    const keep = getNode(scene, Math.min(first2, second));
    const drop = getNode(scene, Math.max(first2, second));
    if (keep.internal || drop.internal) return refuse("\uB0B4\uBD80 \uB178\uB4DC\uB294 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    if (keep.fixed && drop.fixed && gap(keep, drop) > 0.01) return refuse("\uACE0\uC815\uB41C \uB450 \uB178\uB4DC\uAC00 \uB5A8\uC5B4\uC838 \uC788\uC5B4 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    if (drop.fixed && !keep.fixed) Object.assign(keep, { x: drop.x, y: drop.y, fixed: true });
    if (scene.baseNode === drop.id) scene.baseNode = keep.id;
    const swap = (id) => id === drop.id ? keep.id : id;
    for (const l of scene.links) Object.assign(l, { a: swap(l.a), b: swap(l.b) });
    for (const c of scene.circles) {
      Object.assign(c, { top: swap(c.top), bottom: swap(c.bottom), left: swap(c.left), right: swap(c.right) });
    }
    for (const f of scene.faces) f.nodes = [...new Set(f.nodes.map(swap))];
    for (const r of scene.rules) r.nodes = /** @type {[number,number,number]} */
    r.nodes.map(swap);
    scene.nodes = scene.nodes.filter((n) => n !== drop);
    dropRepeats(scene);
    matchRatios(scene);
    const loose = dropThinFaces(scene);
    const note = sweep(scene, loose);
    if (!scene.nodes.includes(keep)) return refuse("\uC5F0\uACB0\uD558\uBA74 \uB0A8\uB294 \uC694\uC18C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4");
    const trouble = fitTogether(scene, keep.id);
    return trouble ? refuse(trouble) : done(`\uB178\uB4DC ${object(drop.id)} \uB178\uB4DC ${keep.id}\uC5D0 \uC5F0\uACB0\uD588\uC2B5\uB2C8\uB2E4${note}`, { kind: "node", id: keep.id });
  }
  function dropRepeats(scene) {
    const first2 = (list3, key) => {
      const seen = /* @__PURE__ */ new Set();
      return [...list3].sort((p, q) => p.id - q.id).filter((e) => !seen.has(key(e)) && seen.add(key(e)));
    };
    const links = new Set(first2(scene.links, (l) => [l.a, l.b].sort((p, q) => p - q).join()));
    const rules = new Set(first2(scene.rules, (r) => [r.type, ...r.nodes].join()));
    scene.links = scene.links.filter((l) => links.has(l));
    scene.rules = scene.rules.filter((r) => rules.has(r));
  }
  function matchRatios(scene) {
    for (const r of scene.rules) {
      if (r.type !== "ratio") continue;
      const [a, b, c] = r.nodes;
      r.value = findLink(scene, b, c).length / findLink(scene, a, b).length;
    }
  }
  function fitTogether(scene, id) {
    for (const hold of [[id], []]) {
      const positions2 = settle(scene, [id], hold);
      if (positions2) {
        movePoints(scene, positions2);
        return "";
      }
    }
    const trial = cloneScene(scene);
    for (const l of trial.links) {
      if (l.a !== id && l.b !== id) continue;
      l.length = Math.max(SOLVER.minLength, gap(getNode(trial, l.a), getNode(trial, l.b)));
      l.maxLength = Math.max(l.maxLength, l.length);
    }
    matchRatios(trial);
    const positions = settle(trial, [id], [id]);
    if (!positions) return "\uC774 \uC790\uB9AC\uC5D0\uC11C\uB294 \uAE38\uC774\uC640 \uADDC\uCE59\uC744 \uB9DE\uCD9C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uB178\uB4DC\uB97C \uB354 \uAC00\uAE4C\uC774 \uACB9\uCCD0 \uC8FC\uC138\uC694";
    scene.links = trial.links;
    scene.rules = trial.rules;
    movePoints(scene, positions);
    return "";
  }
  function movePoints(scene, positions) {
    for (const n of scene.nodes) Object.assign(n, positions.get(n.id));
    const values = ruleValues(scene, positions);
    for (const r of scene.rules) if (r.type === "slider") r.value = values.get(r.id);
  }
  function stackOf(scene) {
    return ["face", "link", "circle"].flatMap((kind) => listOf(scene, kind).map((element) => ({ kind, element }))).sort((p, q) => p.element.z - q.element.z);
  }
  var PLACES = {
    front: { name: "\uB9E8 \uC55E\uC73C\uB85C", to: (_, last) => last },
    forward: { name: "\uC55E\uC73C\uB85C", to: (i, last) => Math.min(i + 1, last) },
    backward: { name: "\uB4A4\uB85C", to: (i) => Math.max(i - 1, 0) },
    back: { name: "\uB9E8 \uB4A4\uB85C", to: () => 0 }
  };
  function reorder(scene, item, place) {
    const stack = stackOf(scene);
    const from = stack.findIndex((e) => e.kind === item?.kind && e.element.id === item.id);
    if (from < 0) return refuse("\uC21C\uC11C\uB97C \uBC14\uAFC0 \uB9C1\uD06C, \uC6D0, \uBA74\uC744 \uACE0\uB974\uC138\uC694");
    const to = PLACES[place].to(from, stack.length - 1);
    if (to === from) return refuse(to === 0 ? "\uC774\uBBF8 \uB9E8 \uB4A4\uC5D0 \uC788\uC2B5\uB2C8\uB2E4" : "\uC774\uBBF8 \uB9E8 \uC55E\uC5D0 \uC788\uC2B5\uB2C8\uB2E4");
    stack.splice(to, 0, ...stack.splice(from, 1));
    stack.forEach((e, i) => {
      e.element.z = i + 1;
    });
    return done(`${PLACES[place].name} \uC62E\uACBC\uC2B5\uB2C8\uB2E4`, item);
  }
  function toggleFixed(scene, id) {
    const node = getNode(scene, id);
    if (node.internal) return refuse("\uB0B4\uBD80 \uB178\uB4DC\uB294 \uACE0\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    const slider = scene.rules.find((r) => r.type === "slider" && r.nodes[0] === id);
    const item = { kind: (
      /** @type {const} */
      "node"
    ), id };
    if (slider && !node.fixed) {
      slider.locked = !slider.locked;
      return done(slider.locked ? "\uC2AC\uB77C\uC774\uB354\uB97C \uC120\uBD84\uC758 \uD604\uC7AC \uC704\uCE58\uC5D0 \uC7A0\uAC14\uC2B5\uB2C8\uB2E4" : "\uC2AC\uB77C\uC774\uB354\uC758 \uC7A0\uAE08\uC744 \uD480\uC5C8\uC2B5\uB2C8\uB2E4", item);
    }
    node.fixed = !node.fixed;
    return done(node.fixed ? `\uB178\uB4DC ${object(id)} \uACE0\uC815\uD588\uC2B5\uB2C8\uB2E4` : `\uB178\uB4DC ${id}\uC758 \uACE0\uC815\uC744 \uD480\uC5C8\uC2B5\uB2C8\uB2E4`, item);
  }
  function setBase(scene, id) {
    if (getNode(scene, id).internal) return refuse("\uB0B4\uBD80 \uB178\uB4DC\uB294 \uAE30\uC900\uC810\uC774 \uB420 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    scene.baseNode = id;
    return done(`\uB178\uB4DC ${object(id)} \uAE30\uC900\uC810\uC73C\uB85C \uC815\uD588\uC2B5\uB2C8\uB2E4`, { kind: "node", id });
  }

  // src/core/properties.js
  var show = (n) => String(Math.round(n * 100) / 100);
  function setNodePosition(scene, id, x, y, mode) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return refuse("\uC88C\uD45C\uC5D0\uB294 \uC22B\uC790\uB97C \uB123\uC73C\uC138\uC694");
    const result = dragTo(scene, { kind: "node", id }, { x, y }, mode);
    if (!result.ok) return refuse(result.reason);
    return done(result.reached ? "\uB178\uB4DC\uB97C \uC62E\uACBC\uC2B5\uB2C8\uB2E4" : "\uAE38\uC774\uC640 \uADDC\uCE59\uC774 \uD5C8\uC6A9\uD558\uB294 \uACF3\uAE4C\uC9C0\uB9CC \uC62E\uACBC\uC2B5\uB2C8\uB2E4", { kind: "node", id });
  }
  function linkedByRatio(scene, link) {
    const links = /* @__PURE__ */ new Set([link]);
    const centers = /* @__PURE__ */ new Set();
    const seen = /* @__PURE__ */ new Set();
    const ratios = scene.rules.filter((r) => r.type === "ratio").map(({ nodes: [a, b, c] }) => ({ center: b, pair: [findLink(scene, a, b), findLink(scene, b, c)] }));
    for (let grew = true; grew; ) {
      grew = false;
      for (const ratio of ratios) {
        const { center, pair } = ratio;
        if (seen.has(ratio) || !pair.some((l) => links.has(l))) continue;
        pair.forEach((l) => l && links.add(l));
        seen.add(ratio);
        centers.add(center);
        grew = true;
      }
    }
    return { links: [...links], centers: [...centers] };
  }
  function growTo(scene, nodes, holds, distance2, resize) {
    const steps = Math.max(1, Math.ceil(distance2 / SOLVER.stepSize));
    for (const hold of holds) {
      const trial = cloneScene(scene);
      let good = true;
      for (let i = 1; i <= steps && good; i++) {
        resize(trial, i / steps);
        const positions = settle(trial, nodes, hold);
        good = positions !== null;
        if (good) movePoints(trial, positions);
      }
      if (good) {
        Object.assign(scene, trial);
        return true;
      }
    }
    return false;
  }
  function setLinkLength(scene, id, value, { editMode }) {
    const link = findItem(scene, { kind: "link", id });
    if (!link) return refuse("\uB9C1\uD06C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4");
    if (!Number.isFinite(value)) return refuse("\uAE38\uC774\uC5D0\uB294 \uC22B\uC790\uB97C \uB123\uC73C\uC138\uC694");
    const { links, centers } = linkedByRatio(scene, link);
    const fixed = (n) => getNode(scene, n).fixed;
    const ends = [...new Set(links.flatMap((l) => [l.a, l.b]))].filter((n) => !centers.includes(n));
    if (centers.length === 0 && ends.every(fixed)) {
      return refuse("\uC591 \uB05D\uC774 \uACE0\uC815\uB418\uC5B4 \uAE38\uC774\uB97C \uBC14\uAFC0 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    }
    const low = Math.max(...links.map((l) => SOLVER.minLength / l.length));
    const high = editMode ? Infinity : Math.min(...links.map((l) => l.maxLength / l.length));
    const wanted = value / link.length;
    const factor = Math.max(low, Math.min(high, wanted));
    const goals = new Map(links.map((l) => [l.id, { from: l.length, to: l.length * factor }]));
    const small = Math.min(link.a, link.b);
    const large = Math.max(link.a, link.b);
    const holds = centers.length ? [centers, []] : fixed(large) ? [[]] : [[small], [large], []];
    const distance2 = Math.max(...links.map((l) => Math.abs(l.length * (factor - 1))));
    const good = growTo(scene, [...ends, ...centers], holds, distance2, (trial, t) => {
      for (const l of trial.links) {
        const goal = goals.get(l.id);
        if (!goal) continue;
        l.length = goal.from + (goal.to - goal.from) * t;
        if (editMode) l.maxLength = l.length;
      }
    });
    if (!good) return refuse("\uACE0\uC815\uB41C \uB178\uB4DC\uB098 \uADDC\uCE59 \uB54C\uBB38\uC5D0 \uADF8 \uAE38\uC774\uB85C \uBC14\uAFC0 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    const now = show(link.length * factor);
    const item = { kind: (
      /** @type {const} */
      "link"
    ), id };
    if (wanted > high * (1 + 1e-9)) return done(`\uC77C\uBC18 \uBAA8\uB4DC\uC758 \uCD5C\uB300 \uAE38\uC774\uC778 ${now}px\uB85C \uB9DE\uCDC4\uC2B5\uB2C8\uB2E4`, item);
    if (wanted < low * (1 - 1e-9)) return done(`\uAC00\uC7A5 \uC9E7\uC740 \uAE38\uC774\uC778 ${now}px\uB85C \uB9DE\uCDC4\uC2B5\uB2C8\uB2E4`, item);
    return done(`\uAE38\uC774\uB97C ${now}px\uB85C \uBC14\uAFE8\uC2B5\uB2C8\uB2E4`, item);
  }
  function setCircleSize(scene, id, size, { editMode }) {
    const circle = findItem(scene, { kind: "circle", id });
    if (!circle) return refuse("\uC6D0\uC774 \uC5C6\uC2B5\uB2C8\uB2E4");
    const from = { width: circle.width, height: circle.height };
    const to = { ...from, ...size };
    if (!Number.isFinite(to.width) || !Number.isFinite(to.height)) return refuse("\uC9C0\uB984\uC5D0\uB294 \uC22B\uC790\uB97C \uB123\uC73C\uC138\uC694");
    const limit = (v, max) => Math.max(SOLVER.minLength, editMode ? v : Math.min(v, max));
    const goal = { width: limit(to.width, circle.maxWidth), height: limit(to.height, circle.maxHeight) };
    const { top, bottom, left, right, center } = circle;
    const distance2 = Math.max(Math.abs(goal.width - from.width), Math.abs(goal.height - from.height));
    const good = growTo(scene, [top, bottom, left, right, center], [[center], []], distance2, (trial, t) => {
      const c = findItem(trial, { kind: "circle", id });
      c.width = from.width + (goal.width - from.width) * t;
      c.height = from.height + (goal.height - from.height) * t;
      if (editMode) Object.assign(c, { maxWidth: c.width, maxHeight: c.height });
    });
    if (!good) return refuse("\uACE0\uC815\uB41C \uB178\uB4DC\uB098 \uADDC\uCE59 \uB54C\uBB38\uC5D0 \uADF8 \uD06C\uAE30\uB85C \uBC14\uAFC0 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    const cut = goal.width !== to.width || goal.height !== to.height;
    return done(cut ? `\uAC00\uB2A5\uD55C \uD06C\uAE30\uC778 ${show(goal.width)}\xD7${show(goal.height)}px\uB85C \uB9DE\uCDC4\uC2B5\uB2C8\uB2E4` : "\uC6D0\uC758 \uD06C\uAE30\uB97C \uBC14\uAFE8\uC2B5\uB2C8\uB2E4", { kind: "circle", id });
  }
  var isColor = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  var inRange = (min, max) => (v) => Number.isFinite(v) && v >= min && v <= max;
  var isFlag = (v) => typeof v === "boolean";
  var STYLES = {
    link: { color: isColor, width: inRange(0.5, 200) },
    circle: { fill: isColor, filled: isFlag, stroke: isColor, strokeWidth: inRange(0, 200) },
    face: { color: isColor, opacity: inRange(0, 1) }
  };
  function setStyle(scene, item, style2) {
    const element = findItem(scene, item);
    const allowed = STYLES[item?.kind];
    if (!element || !allowed) return refuse("\uBAA8\uC591\uC744 \uBC14\uAFC0 \uB9C1\uD06C, \uC6D0, \uBA74\uC744 \uACE0\uB974\uC138\uC694");
    for (const [key, value] of Object.entries(style2)) {
      if (!allowed[key]?.(value)) return refuse("\uC0AC\uC6A9\uD560 \uC218 \uC5C6\uB294 \uAC12\uC785\uB2C8\uB2E4");
    }
    Object.assign(element, style2);
    return done("", item);
  }

  // src/core/file.js
  var FORMAT = "stman3-object";
  var VERSION = 1;
  function serialize(scene) {
    const { name, nextId, baseNode, nodes, links, circles, faces, rules } = scene;
    return JSON.stringify({ format: FORMAT, version: VERSION, name, baseNode, nextId, nodes, links, circles, faces, rules }, null, 1);
  }
  var Invalid = class extends Error {
  };
  var fail = (message) => {
    throw new Invalid(message);
  };
  var LIMIT = 1e6;
  var number = (v, what, min = -LIMIT, max = LIMIT) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : fail(`${what} \uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  var flag = (v, what) => typeof v === "boolean" ? v : fail(`${what} \uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  var choice = (v, all, what) => all.includes(v) ? v : fail(`${what} \uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  var style = (kind, key, v, what) => STYLES[kind][key](v) ? v : fail(`${what} \uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  var list = (v, what) => Array.isArray(v) ? v : fail(`${what} \uBAA9\uB85D\uC774 \uC5C6\uC2B5\uB2C8\uB2E4`);
  function parse(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, reason: "JSON \uD30C\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4" };
    }
    try {
      return { ok: true, scene: read(data) };
    } catch (e) {
      if (e instanceof Invalid) return { ok: false, reason: e.message };
      throw e;
    }
  }
  function read(data) {
    if (data === null || typeof data !== "object" || data.format !== FORMAT) fail("Stman3 \uAC1D\uCCB4 \uD30C\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4");
    if (data.version !== VERSION) fail(`\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uD615\uC2DD \uBC84\uC804\uC785\uB2C8\uB2E4(${String(data.version).slice(0, 20)})`);
    const scene = createScene(typeof data.name === "string" ? data.name.slice(0, 100) : "");
    const used = /* @__PURE__ */ new Set();
    const id = (v, what) => {
      if (!Number.isInteger(v) || v < 1 || v > LIMIT * 1e3 || used.has(v)) fail(`${what}\uC758 \uBC88\uD638\uAC00 \uC5C6\uAC70\uB098 \uACB9\uCE69\uB2C8\uB2E4`);
      used.add(v);
      return v;
    };
    for (const n of list(data.nodes, "\uB178\uB4DC")) {
      scene.nodes.push({
        id: id(n?.id, "\uB178\uB4DC"),
        x: number(n.x, "\uB178\uB4DC \uC88C\uD45C"),
        y: number(n.y, "\uB178\uB4DC \uC88C\uD45C"),
        fixed: flag(n.fixed, "\uB178\uB4DC \uACE0\uC815"),
        internal: flag(n.internal, "\uB0B4\uBD80 \uB178\uB4DC")
      });
    }
    const nodes = new Map(scene.nodes.map((n) => [n.id, n]));
    const node = (v, what) => nodes.has(v) ? v : fail(`${what}\uC774(\uAC00) \uC5C6\uB294 \uB178\uB4DC\uB97C \uAC00\uB9AC\uD0B5\uB2C8\uB2E4`);
    for (const l of list(data.links, "\uB9C1\uD06C")) {
      const what = `\uB9C1\uD06C ${id(l?.id, "\uB9C1\uD06C")}`;
      const [a, b] = [node(l.a, what), node(l.b, what)];
      if (a === b || findLink(scene, a, b)) fail(`${what}\uC758 \uC591 \uB05D\uC774 \uAC19\uAC70\uB098 \uB2E4\uB978 \uB9C1\uD06C\uC640 \uACB9\uCE69\uB2C8\uB2E4`);
      const length2 = number(l.length, `${what} \uAE38\uC774`, SOLVER.minLength / 2);
      if (Math.abs(gap(nodes.get(a), nodes.get(b)) - length2) > 1) fail(`${what}\uC758 \uAE38\uC774\uAC00 \uC88C\uD45C\uC640 \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
      scene.links.push({
        id: l.id,
        a,
        b,
        length: length2,
        maxLength: number(l.maxLength, `${what} \uCD5C\uB300 \uAE38\uC774`, length2 - 0.01),
        color: style("link", "color", l.color, `${what} \uC0C9`),
        width: style("link", "width", l.width, `${what} \uAD75\uAE30`),
        z: number(l.z, `${what} \uC21C\uC11C`)
      });
    }
    const owner2 = /* @__PURE__ */ new Set();
    for (const c of list(data.circles, "\uC6D0")) {
      const what = `\uC6D0 ${id(c?.id, "\uC6D0")}`;
      const kind = choice(c.kind, ["circle4", "circle2"], `${what} \uC885\uB958`);
      const [top, bottom, left, right, center] = [c.top, c.bottom, c.left, c.right, c.center].map((n) => node(n, what));
      if ((/* @__PURE__ */ new Set([top, bottom, left, right, center])).size !== 5) fail(`${what}\uC758 \uB178\uB4DC\uAC00 \uACB9\uCE69\uB2C8\uB2E4`);
      const inner = kind === "circle2" ? [left, right, center] : [center];
      if (inner.some((n) => !nodes.get(n).internal || owner2.has(n))) fail(`${what}\uC758 \uB0B4\uBD80 \uB178\uB4DC\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
      inner.forEach((n) => owner2.add(n));
      const width = number(c.width, `${what} \uAC00\uB85C`, SOLVER.minLength / 2);
      const height = number(c.height, `${what} \uC138\uB85C`, SOLVER.minLength / 2);
      if (Math.abs(gap(nodes.get(top), nodes.get(bottom)) - height) > 1 || Math.abs(gap(nodes.get(left), nodes.get(right)) - width) > 1) fail(`${what}\uC758 \uD06C\uAE30\uAC00 \uC88C\uD45C\uC640 \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
      scene.circles.push({
        id: c.id,
        kind,
        top,
        bottom,
        left,
        right,
        center,
        side: choice(c.side, [1, -1], `${what} \uBC29\uD5A5`),
        width,
        height,
        maxWidth: number(c.maxWidth, `${what} \uCD5C\uB300 \uAC00\uB85C`, width - 0.01),
        maxHeight: number(c.maxHeight, `${what} \uCD5C\uB300 \uC138\uB85C`, height - 0.01),
        fill: style("circle", "fill", c.fill, `${what} \uCC44\uC6C0 \uC0C9`),
        filled: flag(c.filled, `${what} \uCC44\uC6C0`),
        stroke: style("circle", "stroke", c.stroke, `${what} \uD14C\uB450\uB9AC \uC0C9`),
        strokeWidth: style("circle", "strokeWidth", c.strokeWidth, `${what} \uD14C\uB450\uB9AC \uAD75\uAE30`),
        z: number(c.z, `${what} \uC21C\uC11C`)
      });
    }
    if (scene.nodes.some((n) => n.internal && !owner2.has(n.id))) fail("\uC6D0\uC5D0 \uC18D\uD558\uC9C0 \uC54A\uC740 \uB0B4\uBD80 \uB178\uB4DC\uAC00 \uC788\uC2B5\uB2C8\uB2E4");
    const visible = (v, what) => nodes.get(node(v, what)).internal ? fail(`${what}\uC774(\uAC00) \uB0B4\uBD80 \uB178\uB4DC\uB97C \uAC00\uB9AC\uD0B5\uB2C8\uB2E4`) : v;
    if (scene.links.some((l) => nodes.get(l.a).internal || nodes.get(l.b).internal)) fail("\uB0B4\uBD80 \uB178\uB4DC\uC5D0 \uB9C1\uD06C\uAC00 \uC774\uC5B4\uC838 \uC788\uC2B5\uB2C8\uB2E4");
    for (const f of list(data.faces, "\uBA74")) {
      const what = `\uBA74 ${id(f?.id, "\uBA74")}`;
      const corners = list(f.nodes, `${what} \uB178\uB4DC`).map((n) => visible(n, what));
      if (corners.length < 3 || new Set(corners).size !== corners.length) fail(`${what}\uC758 \uB178\uB4DC\uAC00 3\uAC1C\uBCF4\uB2E4 \uC801\uAC70\uB098 \uACB9\uCE69\uB2C8\uB2E4`);
      scene.faces.push({
        id: f.id,
        nodes: corners,
        color: style("face", "color", f.color, `${what} \uC0C9`),
        opacity: style("face", "opacity", f.opacity, `${what} \uBD88\uD22C\uBA85\uB3C4`),
        z: number(f.z, `${what} \uC21C\uC11C`)
      });
    }
    for (const r of list(data.rules, "\uADDC\uCE59")) {
      const what = `\uADDC\uCE59 ${id(r?.id, "\uADDC\uCE59")}`;
      const type = choice(r.type, ["angle", "ratio", "slider"], `${what} \uC885\uB958`);
      const three = list(r.nodes, `${what} \uB178\uB4DC`).map((n) => visible(n, what));
      if (three.length !== 3 || new Set(three).size !== 3) fail(`${what}\uC758 \uB178\uB4DC\uAC00 3\uAC1C\uAC00 \uC544\uB2D9\uB2C8\uB2E4`);
      const [a, b, c] = (
        /** @type {[number,number,number]} */
        three
      );
      if (type === "ratio" && !(findLink(scene, a, b) && findLink(scene, b, c))) fail(`${what}\uC5D0 \uD544\uC694\uD55C \uB9C1\uD06C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4`);
      if (type === "slider" && !findLink(scene, b, c)) fail(`${what}\uC5D0 \uD544\uC694\uD55C \uB9C1\uD06C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4`);
      if (type === "slider" && scene.rules.some((o) => o.type === "slider" && o.nodes[0] === a)) fail(`${what}\uC758 \uC2AC\uB77C\uC774\uB354\uAC00 \uACB9\uCE69\uB2C8\uB2E4`);
      const top = { angle: Math.PI + 1e-3, ratio: LIMIT, slider: 1 }[type];
      const value = number(r.value, `${what} \uAE30\uC900\uAC12`, type === "ratio" ? 1 / LIMIT : 0, top);
      scene.rules.push({ id: r.id, type, nodes: [a, b, c], value, locked: flag(r.locked, `${what} \uC7A0\uAE08`) });
    }
    checkRules(scene, nodes);
    scene.baseNode = data.baseNode === null ? null : visible(data.baseNode, "\uAE30\uC900\uC810");
    if (scene.baseNode === null && scene.nodes.length) fail("\uAE30\uC900\uC810\uC774 \uC5C6\uC2B5\uB2C8\uB2E4");
    scene.nextId = Math.max(number(data.nextId, "\uB2E4\uC74C \uBC88\uD638", 1, LIMIT * 1001), ...[...used].map((v) => v + 1));
    return scene;
  }
  function checkRules(scene, nodes) {
    const measured = ruleValues(scene, nodes);
    for (const r of scene.rules) {
      const [a, b, c] = r.nodes.map((n) => nodes.get(n));
      const now = measured.get(r.id);
      let off = false;
      if (r.type === "angle") off = Math.abs(now - r.value) > 0.05;
      else if (r.type === "ratio") off = Math.abs(gap(a, c) - gap(a, b) - gap(b, c)) > 1 || Math.abs(now / r.value - 1) > 0.05;
      else {
        const t = r.value;
        off = gap(a, { x: b.x + t * (c.x - b.x), y: b.y + t * (c.y - b.y) }) > 1;
      }
      if (off) fail(`\uADDC\uCE59 ${r.id}\uC758 \uAC12\uC774 \uC88C\uD45C\uC640 \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
    }
  }

  // src/core/history.js
  var History = class {
    /** @param {number} limit */
    constructor(limit) {
      this.limit = limit;
      this.past = [];
      this.future = [];
    }
    get canUndo() {
      return this.past.length > 0;
    }
    get canRedo() {
      return this.future.length > 0;
    }
    /** 바꾸기 전 상태를 기록한다. @param {T} state */
    push(state) {
      this.past.push(state);
      if (this.past.length > this.limit) this.past.shift();
      this.future = [];
    }
    /** @param {T} current @returns {T|null} */
    undo(current) {
      if (!this.canUndo) return null;
      this.future.push(current);
      return this.past.pop();
    }
    /** @param {T} current @returns {T|null} */
    redo(current) {
      if (!this.canRedo) return null;
      this.past.push(current);
      return this.future.pop();
    }
    clear() {
      this.past = [];
      this.future = [];
    }
  };

  // src/core/pose.js
  function readPose(scene) {
    return {
      nodes: scene.nodes.map((n) => [n.id, n.x, n.y]),
      links: scene.links.map((l) => [l.id, l.length]),
      circles: scene.circles.map((c) => [c.id, c.width, c.height]),
      rules: scene.rules.map((r) => [r.id, r.value])
    };
  }
  var KEYS = { nodes: ["x", "y"], links: ["length"], circles: ["width", "height"], rules: ["value"] };
  function applyPose(scene, pose) {
    const bad = (message) => ({ ok: false, message, item: null });
    for (const [list3, keys] of Object.entries(KEYS)) {
      const rows2 = pose?.[list3];
      if (!Array.isArray(rows2) || rows2.length !== scene[list3].length) return bad("\uC774 \uAC1D\uCCB4\uC758 \uD3EC\uC988\uAC00 \uC544\uB2D9\uB2C8\uB2E4");
      const ids = new Set(scene[list3].map((e) => e.id));
      for (const row of rows2) {
        if (!Array.isArray(row) || row.length !== keys.length + 1 || !ids.delete(row[0])) return bad("\uC774 \uAC1D\uCCB4\uC758 \uD3EC\uC988\uAC00 \uC544\uB2D9\uB2C8\uB2E4");
        if (!row.every(Number.isFinite)) return bad("\uD3EC\uC988\uC5D0 \uC22B\uC790\uAC00 \uC544\uB2CC \uAC12\uC774 \uC788\uC2B5\uB2C8\uB2E4");
      }
    }
    for (const [list3, keys] of Object.entries(KEYS)) {
      const rows2 = new Map(pose[list3].map(([id, ...values]) => [id, values]));
      for (const element of scene[list3]) keys.forEach((key, i) => {
        element[key] = rows2.get(element.id)[i];
      });
    }
    for (const l of scene.links) l.maxLength = Math.max(l.maxLength, l.length);
    for (const c of scene.circles) {
      c.maxWidth = Math.max(c.maxWidth, c.width);
      c.maxHeight = Math.max(c.maxHeight, c.height);
    }
    return { ok: true, message: "\uD3EC\uC988\uB97C \uC801\uC6A9\uD588\uC2B5\uB2C8\uB2E4", item: null };
  }

  // src/core/rules.js
  var refuse2 = (reason) => ({ ok: false, reason, id: null });
  function settle2(scene, type, [a, b, c]) {
    if (type === "angle") return "";
    const moving = type === "ratio" ? c : a;
    const target = type === "ratio" ? pointAt(b, a, -gap(b, c) / gap(a, b)) : pointAt(b, c, nearestOnSegment(a, b, c));
    if (gap(moving, target) <= 0.01) return "";
    const trial = cloneScene(scene);
    const held = [a.id, b.id, c.id].filter((id) => id !== moving.id);
    const result = dragTo(trial, { kind: "node", id: moving.id }, target, { tempFixed: held });
    if (gap(getNode(trial, moving.id), target) > 0.1) {
      return result.ok ? "\uB178\uB4DC\uB97C \uADDC\uCE59\uC5D0 \uB9DE\uB294 \uC704\uCE58\uB85C \uC62E\uAE38 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" : result.reason;
    }
    for (const key of ["nodes", "links", "circles", "rules"]) {
      scene[key].forEach((element, i) => Object.assign(element, trial[key][i]));
    }
    return "";
  }
  function addRule(scene, type, nodes) {
    const [first2, second, third] = nodes;
    if (new Set(nodes).size !== 3) return refuse2("\uC11C\uB85C \uB2E4\uB978 \uB178\uB4DC 3\uAC1C\uB97C \uACE8\uB77C\uC57C \uD569\uB2C8\uB2E4");
    const points2 = nodes.map((id2) => getNode(scene, id2));
    if (points2.some((n) => n.internal)) return refuse2("\uB0B4\uBD80 \uB178\uB4DC\uC5D0\uB294 \uADDC\uCE59\uC744 \uAC78 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    const same2 = scene.rules.some((r) => {
      if (r.type !== type) return false;
      const [a, b, c] = r.nodes;
      if (type === "slider") return false;
      return b === second && (a === first2 && c === third || a === third && c === first2);
    });
    if (same2) return refuse2("\uAC19\uC740 \uADDC\uCE59\uC774 \uC774\uBBF8 \uC788\uC2B5\uB2C8\uB2E4");
    if (type === "slider" && scene.rules.some((r) => r.type === "slider" && r.nodes[0] === first2)) {
      return refuse2("\uC774\uBBF8 \uC2AC\uB77C\uC774\uB354\uC778 \uB178\uB4DC\uC785\uB2C8\uB2E4");
    }
    if (type === "slider" ? gap(points2[1], points2[2]) < 1e-6 : gap(points2[0], points2[1]) < 1e-6 || gap(points2[1], points2[2]) < 1e-6) {
      return refuse2("\uACB9\uCE5C \uB178\uB4DC\uC5D0\uB294 \uADDC\uCE59\uC744 \uAC78 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    }
    if (type === "ratio" && !(findLink(scene, first2, second) && findLink(scene, second, third))) {
      return refuse2("\uBE44\uC728 \uADDC\uCE59\uC740 \uB9C1\uD06C\uB85C \uC774\uC5B4\uC9C4 \uB178\uB4DC\uC5D0\uB9CC \uAC78 \uC218 \uC788\uC2B5\uB2C8\uB2E4");
    }
    if (type === "slider" && !findLink(scene, second, third)) {
      return refuse2("\uC2AC\uB77C\uC774\uB354\uC758 \uC120\uBD84\uC740 \uB9C1\uD06C\uC5EC\uC57C \uD569\uB2C8\uB2E4");
    }
    const refused = settle2(scene, type, points2);
    if (refused) return refuse2(refused);
    const locked = type === "slider" && points2[0].fixed;
    if (locked) points2[0].fixed = false;
    const id = scene.nextId++;
    const rule = { id, type, nodes: [first2, second, third], value: 0, locked: false };
    scene.rules.push(rule);
    rule.value = ruleValues(scene, new Map(scene.nodes.map((n) => [n.id, n]))).get(id);
    rule.locked = locked;
    return { ok: true, reason: "", id };
  }

  // src/core/editor.js
  var RULE_NAMES = { angle: "\uAC01\uB3C4", ratio: "\uBE44\uC728", slider: "\uC2AC\uB77C\uC774\uB354" };
  var STEPS = {
    angle: ["\uCCAB \uB178\uB4DC\uB97C", "\uAF2D\uC9D3\uC810\uC744", "\uC14B\uC9F8 \uB178\uB4DC\uB97C"],
    ratio: ["\uCCAB \uB178\uB4DC\uB97C", "\uC911\uC2EC\uC744", "\uC14B\uC9F8 \uB178\uB4DC\uB97C"],
    slider: ["\uC2AC\uB77C\uC774\uB354 \uB178\uB4DC\uB97C", "\uC120\uBD84\uC758 \uC2DC\uC791\uC744", "\uC120\uBD84\uC758 \uB05D\uC744"]
  };
  var Editor = class {
    /**
     * @param {Scene} [scene]
     * @param {{history?:History<any>, capture?:(editor:Editor)=>any, restore?:(editor:Editor, state:any)=>void}} [options]
     *   capture와 restore로 되돌리기에 앱의 상태를 함께 담을 수 있다(API-06).
     */
    constructor(scene = createScene(), { history = new History(EDIT.historyLimit), capture, restore } = {}) {
      this.scene = scene;
      this.history = history;
      this.captureExtra = capture ?? (() => null);
      this.restoreExtra = restore ?? (() => {
      });
      this.selection = null;
      this.tool = null;
      this.editMode = true;
      this.lengthChange = false;
      this.session = null;
      this.beforeDrag = null;
      this.saved = serialize(scene);
      this.added = 0;
      this.listeners = /* @__PURE__ */ new Map();
    }
    // ── 이벤트 ──
    /** @returns {() => void} 그만 듣는 함수 */
    on(event, listener) {
      if (!this.listeners.has(event)) this.listeners.set(event, /* @__PURE__ */ new Set());
      this.listeners.get(event).add(listener);
      return () => this.listeners.get(event).delete(listener);
    }
    emit(event, detail) {
      for (const f of this.listeners.get(event) ?? []) f(detail);
    }
    say(text, ok = true) {
      if (text) this.emit("message", { text: `${text}.`, ok });
    }
    // ── 명령 실행과 되돌리기 ──
    capture() {
      return { scene: cloneScene(this.scene), selection: this.selection, extra: this.captureExtra(this) };
    }
    /**
     * 사본에서 명령을 실행하고, 성공했을 때만 반영하고 기록한다.
     * @param {(draft:Scene)=>Outcome} command
     * @returns {Outcome}
     */
    run(command) {
      if (this.session) return refuse("\uB044\uB294 \uB3D9\uC548\uC5D0\uB294 \uC4F8 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
      const draft = cloneScene(this.scene);
      const outcome = command(draft);
      if (outcome.ok) {
        if (JSON.stringify(draft) !== JSON.stringify(this.scene)) {
          this.history.push(this.capture());
          this.scene = draft;
        }
        this.selection = findItem(this.scene, outcome.item) ? outcome.item : null;
        this.emit("change");
      }
      this.say(outcome.message, outcome.ok);
      return outcome;
    }
    travel(step2, name) {
      if (this.session) return false;
      const state = this.history[step2](this.capture());
      if (!state) return false;
      this.scene = state.scene;
      this.selection = findItem(this.scene, state.selection) ? state.selection : null;
      this.tool = null;
      this.restoreExtra(this, state.extra);
      this.emit("change");
      this.say(name);
      return true;
    }
    undo() {
      return this.travel("undo", "\uB418\uB3CC\uB838\uC2B5\uB2C8\uB2E4");
    }
    redo() {
      return this.travel("redo", "\uB2E4\uC2DC \uC2E4\uD589\uD588\uC2B5\uB2C8\uB2E4");
    }
    // ── 선택과 모드 ──
    /** @param {Item|null} item */
    select(item) {
      this.selection = findItem(this.scene, item) ? item : null;
      this.emit("change");
    }
    setEditMode(on) {
      this.editMode = on;
      this.session?.setOptions({ editMode: on });
      this.emit("change");
      this.say(on ? "\uD3B8\uC9D1 \uBAA8\uB4DC: \uAE38\uC774\uB97C \uBC14\uAFC0 \uB54C \uCD5C\uB300 \uAE38\uC774 \uC81C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4" : "\uC77C\uBC18 \uBAA8\uB4DC: \uAE38\uC774\uB294 \uCD5C\uB300 \uAE38\uC774 \uC548\uC5D0\uC11C\uB9CC \uBC14\uB01D\uB2C8\uB2E4");
    }
    setLengthChange(on) {
      if (this.lengthChange === on) return;
      this.lengthChange = on;
      this.session?.setOptions({ lengthChange: on });
      this.emit("change");
      this.say(on ? "\uAE38\uC774 \uBCC0\uACBD\uC744 \uCF30\uC2B5\uB2C8\uB2E4. \uB044\uB294 \uB178\uB4DC\uC758 \uB9C1\uD06C\uB098 \uC6D0\uC774 \uB298\uACE0 \uC90D\uB2C8\uB2E4" : "\uAE38\uC774 \uBCC0\uACBD\uC744 \uAED0\uC2B5\uB2C8\uB2E4");
    }
    get mode() {
      return { editMode: this.editMode, lengthChange: this.lengthChange };
    }
    // ── 편집 명령 ──
    /** @param {keyof typeof elements.SHAPES} shape @param {{x:number,y:number}} center */
    add(shape, center) {
      const shift = (this.added % EDIT.placeCount - (EDIT.placeCount - 1) / 2) * EDIT.placeStep;
      const outcome = this.run((s) => SHAPES[shape](s, center.x + shift, center.y + shift));
      if (outcome.ok) this.added++;
      return outcome;
    }
    remove(item = this.selection) {
      return this.run((s) => removeItem(s, item));
    }
    /** 노드에 겹친 다른 노드. @param {number} reach 객체 좌표의 거리 */
    overlapping(id, reach2) {
      const node = getNode(this.scene, id);
      let best = null;
      let near = reach2;
      for (const n of this.scene.nodes) {
        if (n.internal || n.id === id) continue;
        const d = gap(n, node);
        if (d <= near) {
          near = d;
          best = n.id;
        }
      }
      return best;
    }
    connect(first2, second) {
      return this.run((s) => connect(s, first2, second));
    }
    reorder(place, item = this.selection) {
      return this.run((s) => reorder(s, item, place));
    }
    toggleFixed(id) {
      return this.run((s) => toggleFixed(s, id));
    }
    setBase(id) {
      return this.run((s) => setBase(s, id));
    }
    setNodePosition(id, x, y) {
      return this.run((s) => setNodePosition(s, id, x, y, this.mode));
    }
    setLinkLength(id, value) {
      return this.run((s) => setLinkLength(s, id, value, this.mode));
    }
    setCircleSize(id, size) {
      return this.run((s) => setCircleSize(s, id, size, this.mode));
    }
    setStyle(item, style2) {
      return this.run((s) => setStyle(s, item, style2));
    }
    makeFace(nodes) {
      return this.run((s) => makeFace(s, nodes));
    }
    setName(name) {
      return this.run((s) => {
        s.name = name.trim().slice(0, 100);
        return done("", this.selection);
      });
    }
    /** @param {'angle'|'ratio'|'slider'} type @param {[number,number,number]} nodes */
    addRule(type, nodes) {
      return this.run((s) => {
        const result = addRule(s, type, nodes);
        return result.ok ? done(`${RULE_NAMES[type]} \uADDC\uCE59\uC744 \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4`, { kind: "rule", id: result.id }) : refuse(result.reason);
      });
    }
    readPose() {
      return readPose(this.scene);
    }
    applyPose(pose) {
      return this.run((s) => ({ ...applyPose(s, pose), item: this.selection }));
    }
    // ── 노드를 차례로 고르는 도구 ──
    /** 도구를 켠다. 같은 도구를 다시 누르면 면은 완성하고 나머지는 끈다. @param {ToolType} type */
    startTool(type) {
      if (this.tool?.type === type) return type === "face" && this.tool.nodes.length ? this.finishFace() : this.cancelTool();
      this.tool = { type, nodes: [] };
      this.selection = null;
      this.emit("change");
      this.say(this.toolPrompt());
      return null;
    }
    toolPrompt() {
      if (!this.tool) return "";
      const { type, nodes } = this.tool;
      if (type !== "face") return `${RULE_NAMES[type]} \uADDC\uCE59: ${STEPS[type][nodes.length]} \uB204\uB974\uC138\uC694`;
      return nodes.length < 3 ? `\uBA74 \uB9CC\uB4E4\uAE30: \uB178\uB4DC\uB97C \uCC28\uB840\uB85C \uB204\uB974\uC138\uC694(${nodes.length}\uAC1C \uACE0\uB984)` : `\uBA74 \uB9CC\uB4E4\uAE30: \uCCAB \uB178\uB4DC\uB098 [\uBA74 \uB9CC\uB4E4\uAE30]\uB97C \uB2E4\uC2DC \uB204\uB974\uBA74 \uC644\uC131\uD569\uB2C8\uB2E4(${nodes.length}\uAC1C \uACE0\uB984)`;
    }
    /** @param {number} id 고른 노드 */
    pickForTool(id) {
      const { tool } = this;
      if (!tool) return;
      if (tool.type === "face" && tool.nodes.length >= 3 && id === tool.nodes[0]) {
        this.finishFace();
        return;
      }
      if (tool.nodes.includes(id)) {
        this.say("\uC774\uBBF8 \uACE0\uB978 \uB178\uB4DC\uC785\uB2C8\uB2E4. \uB2E4\uB978 \uB178\uB4DC\uB97C \uB204\uB974\uC138\uC694", false);
        return;
      }
      this.tool = { ...tool, nodes: [...tool.nodes, id] };
      if (tool.type !== "face" && this.tool.nodes.length === 3) {
        const { type, nodes } = this.tool;
        this.tool = null;
        if (!this.addRule(
          type,
          /** @type {[number,number,number]} */
          nodes
        ).ok) this.emit("change");
        return;
      }
      this.emit("change");
      this.say(this.toolPrompt());
    }
    finishFace() {
      const { nodes } = this.tool;
      if (nodes.length < 3) {
        this.say("\uBA74\uC744 \uB9CC\uB4E4\uB824\uBA74 \uB178\uB4DC\uB97C 3\uAC1C \uC774\uC0C1 \uACE0\uB974\uC138\uC694", false);
        return null;
      }
      this.tool = null;
      return this.makeFace(nodes);
    }
    cancelTool() {
      if (!this.tool) return null;
      this.tool = null;
      this.emit("change");
      this.say("\uB3C4\uAD6C\uB97C \uAED0\uC2B5\uB2C8\uB2E4");
      return null;
    }
    // ── 끌기(API-02) ──
    /**
     * @param {Item} item @param {{x:number,y:number}} point 객체 좌표
     * @param {{tempFixed?:number[], maxSteps?:number, maxMs?:number}} [options]
     * @returns {boolean} 끌 수 있으면 true
     */
    dragStart(item, point, options = {}) {
      if (this.session) this.dragEnd();
      const before = this.capture();
      const session = new DragSession(this.scene, item, point, { ...this.mode, ...options });
      this.selection = item;
      this.emit("change");
      if (session.blocked) {
        this.say(session.blocked, false);
        return false;
      }
      this.session = session;
      this.beforeDrag = before;
      return true;
    }
    /** @returns {import('./solver.js').Result|null} */
    dragMove(point) {
      if (!this.session || this.session.blocked) return null;
      const result = this.session.move(point);
      this.emit("change");
      return result;
    }
    /** 끄는 동안 다른 손가락이 누르고 있는 요소를 임시로 고정한다(INP-09). @param {Item[]} items */
    holdItems(items) {
      this.session?.setOptions({ tempFixed: this.nodesOf(items) });
    }
    /** 요소에 속한 노드 @param {Item[]} items */
    nodesOf(items) {
      return items.flatMap((i) => itemNodes(this.scene, i));
    }
    dragEnd() {
      if (!this.session) return;
      this.session.end();
      this.session = null;
      if (JSON.stringify(this.beforeDrag.scene) !== JSON.stringify(this.scene)) this.history.push(this.beforeDrag);
      this.beforeDrag = null;
      this.emit("change");
    }
    // ── 파일 ──
    /** 다른 객체로 바꾼다. 기록과 선택은 비운다. @param {Scene} scene */
    load(scene) {
      this.scene = scene;
      this.session = null;
      this.beforeDrag = null;
      this.selection = null;
      this.tool = null;
      this.added = 0;
      this.history.clear();
      this.saved = serialize(scene);
      this.emit("change");
    }
    /** 파일을 연다. 잘못된 파일이면 현재 객체를 그대로 둔다(UI-07). @returns {boolean} */
    open(text) {
      const result = parse(text);
      if (!result.ok) {
        this.say(`\uD30C\uC77C\uC744 \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. ${result.reason}`, false);
        return false;
      }
      this.load(result.scene);
      this.say("\uD30C\uC77C\uC744 \uC5F4\uC5C8\uC2B5\uB2C8\uB2E4");
      return true;
    }
    serialize() {
      return serialize(this.scene);
    }
    /** 지금 내용을 저장한 것으로 본다. */
    markSaved() {
      this.saved = this.serialize();
      this.emit("change");
    }
    get modified() {
      return this.serialize() !== this.saved;
    }
  };

  // src/input/pointer.js
  var isArea = (item) => item.kind === "face" || item.kind === "circle" || item.kind === "object";
  function listen(canvas, on) {
    const pointers = /* @__PURE__ */ new Map();
    let driver = null;
    let lastTap = null;
    const point = (e) => {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const held = () => [...pointers.values()].filter((p) => p.item && p.item.kind !== "face" && p !== driver).map((p) => p.item);
    const empties = () => [...pointers.values()].filter((p) => !p.item && !p.idle);
    canvas.addEventListener("pointerdown", (e) => {
      const touch = e.pointerType !== "mouse";
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.pointerType === "touch" && (e.width >= POINTER.palm || e.height >= POINTER.palm)) return;
      e.preventDefault();
      if (e.isPrimary && !driver) pointers.clear();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
      }
      const at = point(e);
      const p = { at, start: at, item: on.pick(at, touch), touch, moved: false, far: false, pinched: false, movedAt: e.timeStamp, time: e.timeStamp, anchor: { at, time: e.timeStamp } };
      if (!driver && (!p.item || isArea(p.item))) {
        const other = [...pointers.values()].find((q) => (!q.item && !q.idle || q.item && isArea(q.item)) && (!p.item || e.timeStamp - q.time <= POINTER.pinchStartMs));
        if (other) {
          other.item = null;
          p.item = null;
        }
      }
      if (p.item) {
        for (const q of pointers.values()) if (!q.item) q.idle = true;
      }
      pointers.set(e.pointerId, p);
      if (driver && p.item) on.heldChange(held());
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const at = point(e);
      const before = p.at;
      p.at = at;
      if (Math.hypot(at.x - p.start.x, at.y - p.start.y) > POINTER.tapSlack) p.far = true;
      if (p.item && on.picking?.()) return;
      if (!p.item) {
        if (driver || p.idle) return;
        if (!p.far && p.touch && empties().length === 1) return;
        const pair = empties();
        if (pair.length === 2) {
          pair.forEach((q) => {
            q.pinched = true;
          });
          const other = pair[0] === p ? pair[1] : pair[0];
          const d0 = Math.hypot(before.x - other.at.x, before.y - other.at.y);
          const d1 = Math.hypot(at.x - other.at.x, at.y - other.at.y);
          on.pan((at.x - before.x) / 2, (at.y - before.y) / 2);
          if (d0 > 10) on.zoom({ x: (at.x + other.at.x) / 2, y: (at.y + other.at.y) / 2 }, d1 / d0);
        } else if (pair.length === 1) {
          on.pan(at.x - before.x, at.y - before.y);
        }
        return;
      }
      if (p === driver) {
        if (Math.hypot(at.x - before.x, at.y - before.y) > 0.5) p.movedAt = e.timeStamp;
        on.dragMove(at);
        return;
      }
      if (!driver) {
        if (Math.hypot(at.x - p.start.x, at.y - p.start.y) <= (p.touch ? POINTER.dragStartTouch : POINTER.dragStartMouse)) return;
        p.moved = true;
        driver = p;
        p.movedAt = e.timeStamp;
        if (!on.dragStart(p.item, p.start, held())) driver = null;
        else on.dragMove(at);
        return;
      }
      if (e.timeStamp - p.anchor.time > POINTER.takeoverMs) p.anchor = { at, time: e.timeStamp };
      const far = Math.hypot(at.x - p.anchor.at.x, at.y - p.anchor.at.y) >= POINTER.takeoverPx;
      if (far && e.timeStamp - driver.movedAt >= POINTER.restMs) {
        on.dragEnd();
        driver = p;
        p.moved = true;
        p.movedAt = e.timeStamp;
        if (!on.dragStart(p.item, at, held())) driver = null;
      }
    });
    const finish = (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      pointers.delete(e.pointerId);
      if (p === driver) {
        driver = null;
        on.dragEnd();
      } else if (driver) {
        if (p.item) on.heldChange(held());
      } else if (e.type === "pointerup" && !p.moved && !p.far && !p.pinched && !p.idle) {
        const id = p.item?.kind === "node" && !on.picking?.() ? `${p.item.object ?? ""}:${p.item.id}` : null;
        const again = id !== null && lastTap?.id === id && e.timeStamp - lastTap.time <= POINTER.doubleTapMs;
        lastTap = id === null || again ? null : { id, time: e.timeStamp };
        if (again) on.doubleTap(p.item);
        else on.tap?.(p.item, p.start);
      }
    };
    canvas.addEventListener("pointerup", finish);
    canvas.addEventListener("pointercancel", finish);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      on.zoom(point(e), Math.exp(-e.deltaY * (e.deltaMode === 1 ? 20 : 1) * ZOOM.wheel));
    }, { passive: false });
  }

  // src/models.js
  var must = (result) => {
    if (!result.ok) throw new Error(result.reason);
    return result.id;
  };
  function stickman() {
    const s = createScene("\uC2A4\uD2F1\uB9E8");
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
    const head2 = addCircle(s, "circle2", 0, -25, { bottomNode: neck });
    must(addRule(s, "slider", [shoulder, neck, hip]));
    must(addRule(s, "ratio", [elbowL, shoulder, elbowR]));
    must(addRule(s, "angle", [footR, kneeR, hip]));
    s.baseNode = footL;
    const names = { neck, hip, shoulder, elbowL, elbowR, handL, handR, kneeL, kneeR, footL, footR };
    return { scene: s, names: { ...names, headTop: s.circles[0].top }, ids: { head: head2, torso } };
  }

  // src/ui/dom.js
  function h(tag, props = {}, ...children) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === false || value === null || value === void 0) continue;
      if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
      else element.setAttribute(key, value === true ? "" : String(value));
    }
    element.append(...children.filter((c) => c !== null));
    return element;
  }
  var SVG = "http://www.w3.org/2000/svg";
  var ICONS = {
    undo: ["M9 7H15a5 5 0 0 1 0 10H8", "M9 3 5 7l4 4"],
    redo: ["M15 7H9a5 5 0 0 0 0 10h7", "M15 3l4 4-4 4"],
    minus: ["M6 12h12"],
    plus: ["M6 12h12", "M12 6v12"],
    fit: ["M4 9V4h5", "M15 4h5v5", "M20 15v5h-5", "M9 20H4v-5"],
    ground: ["M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z", "f:M12 4a8 8 0 0 1 0 16Z"],
    new: ["M13 3H6v18h12V8Z", "M13 3v5h5"],
    open: ["M3 19V5h6l2 3h10v11Z"],
    save: ["M12 3v12", "M7 10l5 5 5-5", "M4 20h16"],
    demo: ["M7 4l12 8-12 8Z"],
    node: ["f:M12 7a5 5 0 1 0 .01 0Z"],
    link: ["M6.5 17.5l11-11", "f:M5 16.500a2.500 2.500 0 1 0 .01 0Z", "f:M19 2.500a2.500 2.500 0 1 0 .01 0Z"],
    triangle: ["M12 5 20 19H4Z"],
    rectangle: ["M4 6.500h16v11H4Z"],
    circle4: ["M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z", "f:M12 3a2 2 0 1 0 .01 0Z", "f:M12 17a2 2 0 1 0 .01 0Z", "f:M5 10a2 2 0 1 0 .01 0Z", "f:M19 10a2 2 0 1 0 .01 0Z"],
    circle2: ["M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z", "f:M12 3a2 2 0 1 0 .01 0Z", "f:M12 17a2 2 0 1 0 .01 0Z"],
    eye: ["M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z", "f:M12 9a3 3 0 1 0 .01 0Z"],
    hidden: ["M4 9c2 3 5 4.500 8 4.500S18 12 20 9", "M6 12.500 4.500 15", "M12 13.500V17", "M18 12.500 19.500 15"],
    lock: ["M6 11h12v9H6Z", "M8.500 11V8a3.500 3.500 0 0 1 7 0v3"],
    unlock: ["M6 11h12v9H6Z", "M8.500 11V7a3.500 3.500 0 0 1 6.800-1"],
    up: ["M12 19V5", "M6 11l6-6 6 6"],
    down: ["M12 5v14", "M6 13l6 6 6-6"],
    layer: ["M12 4 3 9l9 5 9-5Z", "M3 14l9 5 9-5"],
    image: ["M4 5h16v14H4Z", "M4 16l5-5 4 4 2-2 5 4", "f:M15.500 7.500a1.500 1.500 0 1 0 .01 0Z"],
    object: ["M12 3.500a2.500 2.500 0 1 0 .01 0Z", "M12 8.500V15", "M6 11h12", "M12 15l-4 6", "M12 15l4 6"],
    face: ["f:M5 17 8 6l11 3-3 10Z"]
  };
  function icon(name) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    for (const d of ICONS[name]) {
      const path = document.createElementNS(SVG, "path");
      const filled = d.startsWith("f:");
      path.setAttribute("d", filled ? d.slice(2) : d);
      if (filled) path.setAttribute("class", "filled");
      svg.append(path);
    }
    return svg;
  }

  // src/ui/host.js
  async function saveFile(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    if (window.claude?.use) {
      const downloads = await window.claude.use("downloads");
      if (!downloads) return false;
      try {
        await downloads.save({ filename, data: blob });
        return true;
      } catch {
        return false;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
    return true;
  }
  var fileName = (name, empty = "\uAC1D\uCCB4") => `${name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").trim() || empty}.json`;
  function keepAcrossReload(read2, restore) {
    const hot = window.claude?.hot;
    hot?.snapshot?.(() => ({ object: read2() }));
    if (hot?.ready) hot.ready((data) => {
      if (typeof data?.object === "string") restore(data.object);
    });
    else if (typeof hot?.data?.object === "string") restore(hot.data.object);
  }

  // src/ui/fields.js
  var show2 = (n) => String(Math.round(n * 100) / 100);
  function fields(add) {
    const field = (label, input) => h("label", { class: "field" }, h("span", {}, label), input);
    const number2 = (label, get, set, { min, max, step: step2 = 1, unit = "px" } = {}) => {
      const input = h("input", { type: "number", step: "any", min, max, id: `p-${label.replace(/\s/g, "")}`, autocomplete: "off" });
      const sync = (force = false) => {
        if (force || document.activeElement !== input) input.value = show2(get());
      };
      input.addEventListener("change", () => {
        if (input.value.trim() !== "") set(input.valueAsNumber);
        sync(true);
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") input.blur();
        if (e.key === "Escape") {
          sync(true);
          input.blur();
        }
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          set(get() + (e.key === "ArrowUp" ? step2 : -step2));
          sync(true);
        }
      });
      add(sync);
      return field(label, h("span", { class: "number" }, input, h("i", {}, unit)));
    };
    const color = (label, get, set) => {
      const input = h("input", { type: "color", id: `p-${label.replace(/\s/g, "")}`, onchange: () => set(input.value) });
      add(() => {
        if (document.activeElement !== input) input.value = get();
      });
      return field(label, input);
    };
    const toggle = (label, get, act) => {
      const button = h("button", { type: "button", onclick: act }, label);
      add(() => button.setAttribute("aria-pressed", String(get())));
      return button;
    };
    const text = (get) => {
      const p = h("p", { class: "note" });
      add(() => {
        p.textContent = get();
      });
      return p;
    };
    return { field, number: number2, color, toggle, text };
  }

  // src/ui/panels.js
  var RULES = { angle: "\uAC01\uB3C4", ratio: "\uBE44\uC728", slider: "\uC2AC\uB77C\uC774\uB354" };
  var same = (a, b) => a?.kind === b?.kind && a?.id === b?.id;
  var nameOf = (kind, e) => ({
    node: () => `\uB178\uB4DC ${e.id}`,
    link: () => `\uB9C1\uD06C ${e.id}`,
    circle: () => `${e.kind === "circle4" ? "\uC6D04" : "\uC6D02"} ${e.id}`,
    face: () => `\uBA74 ${e.id}`,
    rule: () => `${RULES[e.type]} ${e.id}`
  })[kind]();
  function nodeNote(scene, n) {
    const slider = scene.rules.find((r) => r.type === "slider" && r.nodes[0] === n.id);
    return [n.id === scene.baseNode && "\uAE30\uC900\uC810", n.fixed && "\uACE0\uC815", slider && (slider.locked ? "\uC7A0\uAE08" : "\uC2AC\uB77C\uC774\uB354")].filter(Boolean).join(", ");
  }
  function list2(box, editor2, rowsOf, empty) {
    let drawn = "";
    return () => {
      const rows2 = rowsOf(editor2.scene);
      const key = JSON.stringify([rows2, editor2.selection]);
      if (key === drawn) return rows2.length;
      drawn = key;
      box.replaceChildren(...rows2.length ? rows2.map((r) => h("li", {}, h("button", {
        type: "button",
        class: "row",
        "aria-pressed": String(same(r, editor2.selection)),
        onclick: () => editor2.select({ kind: r.kind, id: r.id })
      }, r.icon ? icon(r.icon) : null, h("span", {}, r.name), h("small", {}, r.note)))) : [h("li", { class: "empty" }, empty)]);
      box.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
      return rows2.length;
    };
  }
  function elementList(box, editor2) {
    return list2(box, editor2, (scene) => [
      ...stackOf(scene).reverse().map(({ kind, element: e }) => ({
        kind,
        id: e.id,
        name: nameOf(kind, e),
        icon: kind === "circle" ? e.kind : kind,
        note: kind === "link" ? `\uB178\uB4DC ${e.a}, ${e.b}` : kind === "face" ? `\uB178\uB4DC ${e.nodes.length}\uAC1C` : ""
      })),
      ...scene.nodes.filter((n) => !n.internal).map((n) => ({ kind: "node", id: n.id, name: nameOf("node", n), icon: "node", note: nodeNote(scene, n) }))
    ], "\uC67C\uCABD \uC704\uC758 \uB3C4\uAD6C\uB85C \uC694\uC18C\uB97C \uCD94\uAC00\uD558\uC138\uC694");
  }
  function ruleList(box, editor2) {
    return list2(box, editor2, (scene) => scene.rules.map((r) => ({
      kind: "rule",
      id: r.id,
      name: nameOf("rule", r),
      note: `\uB178\uB4DC ${r.nodes.join(", ")}`
    })), "\uADDC\uCE59\uC774 \uC5C6\uC2B5\uB2C8\uB2E4");
  }
  function propertyPanel(box, editor2) {
    let drawn = "";
    let syncs = [];
    const { field, number: number2, color, toggle, text } = fields((sync) => syncs.push(sync));
    const builders = {
      node: (item, find) => [
        number2("X", () => find().x, (v) => editor2.setNodePosition(item.id, v, find().y)),
        number2("Y", () => find().y, (v) => editor2.setNodePosition(item.id, find().x, v)),
        toggle("\uACE0\uC815", () => find().fixed || editor2.scene.rules.some((r) => r.type === "slider" && r.nodes[0] === item.id && r.locked), () => editor2.toggleFixed(item.id))
      ],
      link: (item, find) => [
        number2("\uAE38\uC774", () => find().length, (v) => editor2.setLinkLength(item.id, v), { min: 1 }),
        number2("\uAD75\uAE30", () => find().width, (v) => editor2.setStyle(item, { width: v }), { min: 0.5 }),
        color("\uC0C9", () => find().color, (v) => editor2.setStyle(item, { color: v })),
        text(() => `\uCD5C\uB300 \uAE38\uC774 ${show2(find().maxLength)}px, \uB178\uB4DC ${find().a}\uC640 ${find().b}`)
      ],
      circle: (item, find) => [
        number2("\uAC00\uB85C", () => find().width, (v) => editor2.setCircleSize(item.id, { width: v }), { min: 1 }),
        number2("\uC138\uB85C", () => find().height, (v) => editor2.setCircleSize(item.id, { height: v }), { min: 1 }),
        toggle("\uCC44\uC6C0", () => find().filled, () => editor2.setStyle(item, { filled: !find().filled })),
        color("\uCC44\uC6C0 \uC0C9", () => find().fill, (v) => editor2.setStyle(item, { fill: v })),
        number2("\uD14C\uB450\uB9AC \uAD75\uAE30", () => find().strokeWidth, (v) => editor2.setStyle(item, { strokeWidth: v }), { min: 0 }),
        color("\uD14C\uB450\uB9AC \uC0C9", () => find().stroke, (v) => editor2.setStyle(item, { stroke: v }))
      ],
      face: (item, find) => [
        color("\uC0C9", () => find().color, (v) => editor2.setStyle(item, { color: v })),
        number2("\uBD88\uD22C\uBA85\uB3C4", () => find().opacity * 100, (v) => editor2.setStyle(item, { opacity: v / 100 }), { min: 0, max: 100, step: 5, unit: "%" })
      ],
      rule: (item, find) => [
        text(() => {
          const { type, nodes: [a, b, c], value } = find();
          if (type === "angle") return `\uB178\uB4DC ${b}\uC5D0\uC11C ${a}\uC640 ${c}\uC758 \uC0AC\uC774\uAC01 ${show2(value * 180 / Math.PI)}\xB0`;
          if (type === "ratio") return `\uB178\uB4DC ${a}, ${b}, ${c}\uAC00 \uC77C\uC9C1\uC120. \uC591\uCABD \uAE38\uC774 1 : ${show2(value)}`;
          return `\uB178\uB4DC ${a}\uAC00 \uB178\uB4DC ${b}\uC640 ${c} \uC0AC\uC774\uC758 ${show2(value * 100)}% \uC704\uCE58`;
        }),
        ...find().type === "slider" ? [toggle("\uC7A0\uAE08", () => find().locked, () => editor2.toggleFixed(find().nodes[0]))] : []
      ]
    };
    return () => {
      const item = editor2.selection;
      const key = JSON.stringify(item);
      if (key !== drawn) {
        drawn = key;
        syncs = [];
        if (item) {
          const find = () => findItem(editor2.scene, item);
          box.replaceChildren(h("h3", {}, nameOf(item.kind, find())), ...builders[item.kind](item, find));
        } else {
          const input = h("input", { type: "text", id: "p-name", maxlength: 100, autocomplete: "off", placeholder: "\uAC1D\uCCB4", onchange: () => editor2.setName(input.value) });
          input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") input.blur();
          });
          syncs.push(() => {
            if (document.activeElement !== input) input.value = editor2.scene.name;
          });
          box.replaceChildren(h("h3", {}, "\uAC1D\uCCB4"), field("\uC774\uB984", input), h("p", { class: "note" }, "\uC694\uC18C\uB97C \uB204\uB974\uBA74 \uC18D\uC131\uC774 \uBCF4\uC785\uB2C8\uB2E4."));
        }
      }
      for (const sync of syncs) sync();
    };
  }
  function markedNodes(editor2) {
    const { scene, selection } = editor2;
    const element = findItem(scene, selection);
    if (!element) return [];
    const nodes = {
      node: () => [element.id],
      link: () => [element.a, element.b],
      circle: () => [element.top, element.bottom, element.left, element.right],
      face: () => element.nodes,
      rule: () => element.nodes
    }[selection.kind]();
    return nodes.filter((id) => !getNode(scene, id).internal);
  }

  // src/view/view.js
  var clampZoom = (scale) => Math.min(ZOOM.max, Math.max(ZOOM.min, scale));
  function insideCircle(p, circle, at) {
    const [c, r, t] = [circle.center, circle.right, circle.top].map((id) => at.get(id));
    const [ax, ay, bx, by] = [r.x - c.x, r.y - c.y, t.x - c.x, t.y - c.y];
    const det = ax * by - ay * bx;
    if (Math.abs(det) < 1e-9) return false;
    const [x, y] = [p.x - c.x, p.y - c.y];
    return ((x * by - y * bx) / det) ** 2 + ((ax * y - ay * x) / det) ** 2 <= 1;
  }
  function inside(p, polygon2) {
    let result = false;
    for (let i = 0, j = polygon2.length - 1; i < polygon2.length; j = i++) {
      const a = polygon2[i];
      const b = polygon2[j];
      if (a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) result = !result;
    }
    return result;
  }
  var View = class {
    /** @param {HTMLCanvasElement} canvas */
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.scale = 1;
      this.x = 0;
      this.y = 0;
      this.width = 0;
      this.height = 0;
      this.colors = { ground: "#fff", grid: "#ccc", accent: "#00f", fixed: "#f00", rule: "#888", label: "#000", halo: "" };
    }
    resize() {
      const box = this.canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      const dx = (box.width - this.width) / 2;
      const dy = (box.height - this.height) / 2;
      if (this.width) {
        this.x += dx;
        this.y += dy;
      }
      this.width = box.width;
      this.height = box.height;
      this.canvas.width = Math.round(box.width * ratio);
      this.canvas.height = Math.round(box.height * ratio);
      this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    toScene(p) {
      return { x: (p.x - this.x) / this.scale, y: (p.y - this.y) / this.scale };
    }
    toScreen(p) {
      return { x: p.x * this.scale + this.x, y: p.y * this.scale + this.y };
    }
    zoomAt(p, factor) {
      const next2 = clampZoom(this.scale * factor);
      const s = this.toScene(p);
      this.scale = next2;
      this.x = p.x - s.x * next2;
      this.y = p.y - s.y * next2;
    }
    /** 배율을 정한다. 화면 한가운데는 그대로 둔다. */
    zoomTo(scale) {
      this.zoomAt(this.middle, scale / this.scale);
    }
    get middle() {
      return { x: this.width / 2, y: this.height / 2 };
    }
    /** 모든 노드가 보이게 맞춘다. 빈 객체는 100%로 한가운데를 본다. */
    fit(scene, margin = 0.7) {
      if (!scene.nodes.length) {
        this.scale = 1;
        this.x = this.width / 2;
        this.y = this.height / 2;
        return;
      }
      const xs = scene.nodes.map((n) => n.x);
      const ys = scene.nodes.map((n) => n.y);
      const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const scale = Math.min(this.width * margin / Math.max(r - l, 40), this.height * margin / Math.max(b - t, 40));
      this.scale = clampZoom(scale);
      this.x = this.width / 2 - (l + r) / 2 * this.scale;
      this.y = this.height / 2 - (t + b) / 2 * this.scale;
    }
    /** 가장 가까운 노드. 노드를 차례로 고르는 도구에서 쓴다. */
    pickNode(scene, p, touch) {
      let best = null;
      let near = (touch ? PICK.touch : PICK.mouse).node;
      for (const n of scene.nodes) {
        if (n.internal) continue;
        const d = gap(this.toScreen(n), p);
        if (d <= near) {
          near = d;
          best = { kind: "node", id: n.id };
        }
      }
      return best;
    }
    /** 화면 좌표에서 잡히는 노드, 링크, 원, 면(INP-01). 노드가 먼저고, 링크와 원은 위에 그려진 쪽이 먼저다. */
    pick(scene, p, touch) {
      const reach2 = touch ? PICK.touch : PICK.mouse;
      const at = new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)]));
      let node = null;
      let near = reach2.node;
      for (const n of scene.nodes) {
        if (n.internal) continue;
        const q = at.get(n.id);
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d <= near) {
          near = d;
          node = { kind: "node", id: n.id };
        }
      }
      if (node && near <= reach2.nodeCore) return node;
      const nodeGap = near;
      const circle = scene.circles.filter((c) => insideCircle(p, c, at)).sort((a, b) => b.z - a.z)[0] ?? null;
      let best = null;
      let length2 = Infinity;
      near = reach2.link;
      for (const l of scene.links) {
        if (circle && circle.z > l.z) continue;
        const a = at.get(l.a);
        const b = at.get(l.b);
        const d = gap(pointAt(a, b, nearestOnSegment(p, a, b)), p);
        if (d <= near) {
          near = d;
          best = { kind: "link", id: l.id };
          length2 = gap(a, b);
        }
      }
      if (node && !circle && (!best || nodeGap <= length2 * PICK.linkEnd)) return node;
      if (best) return best;
      if (circle) return { kind: "circle", id: circle.id };
      for (const f of [...scene.faces].sort((a, b) => b.z - a.z || b.id - a.id)) {
        if (inside(p, f.nodes.map((id) => at.get(id)))) return { kind: "face", id: f.id };
      }
      return null;
    }
    /**
     * @param {import('../core/model.js').Scene} scene
     * @param {{selection?:import('../core/model.js').Item|null, active?:import('../core/model.js').Item|null,
     *   pull?:{x:number,y:number}|null, picks?:number[], marked?:number[], candidate?:number|null, base?:boolean}} state
     *   active는 끄는 요소, pull은 손가락 위치, picks는 도구로 고른 노드, marked는 번호를 보일 노드,
     *   candidate는 연결할 수 있는 노드다.
     */
    draw(scene, { selection = null, active = null, pull: pull2 = null, picks = [], marked = [], candidate: candidate2 = null, base = true } = {}) {
      const { ctx, colors } = this;
      const at = new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)]));
      const chosen = active ?? selection;
      const isChosen = (kind, id) => chosen?.kind === kind && chosen.id === id;
      ctx.fillStyle = colors.ground;
      ctx.fillRect(0, 0, this.width, this.height);
      this.drawGrid();
      if (colors.halo) this.drawHalo(scene, at);
      this.drawShapes(scene, at, isChosen);
      for (const r of scene.rules) this.drawRule(r, at, isChosen("rule", r.id));
      if (active?.kind === "node" && pull2) this.drawPull(at.get(active.id), pull2);
      if (base && scene.baseNode !== null) this.drawBase(at.get(scene.baseNode));
      this.drawNodes(scene, at, isChosen, picks, candidate2);
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      picks.forEach((id, i) => this.drawLabel(at.get(id), `${i + 1}`));
      for (const id of marked) if (!picks.includes(id)) this.drawLabel(at.get(id), `${id}`);
    }
    /** 링크, 원, 면을 겹침 순서대로 그린다. */
    drawShapes(scene, at, isChosen = () => false) {
      const draw = { face: this.drawFace, link: this.drawLink, circle: this.drawCircle };
      for (const { kind, element } of stackOf(scene)) draw[kind].call(this, element, at, isChosen(kind, element.id));
    }
    /** 잡을 수 있는 노드. 고정은 빨간색, 슬라이더는 고리로 보인다(UI-03). */
    drawNodes(scene, at, isChosen, picks = [], candidate2 = null) {
      const { colors } = this;
      const sliders = new Map(scene.rules.filter((r) => r.type === "slider").map((r) => [r.nodes[0], r]));
      for (const n of scene.nodes) {
        if (n.internal) continue;
        const slider = sliders.get(n.id);
        const color = n.fixed || slider?.locked ? colors.fixed : colors.accent;
        const strong = isChosen("node", n.id) || picks.includes(n.id);
        this.drawNode(at.get(n.id), color, strong ? 8 : 6, color === colors.fixed || strong ? color : colors.ground);
        if (slider) this.ring(at.get(n.id), 12, color);
        if (n.id === candidate2) this.ring(at.get(n.id), 17, colors.accent, 3);
      }
    }
    drawNode(p, color, radius, fill) {
      const { ctx } = this;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    ring(p, radius, color, width = 2) {
      const { ctx } = this;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    drawLabel(p, text) {
      const { ctx, colors } = this;
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = colors.ground;
      ctx.strokeText(text, p.x + 13, p.y - 13);
      ctx.fillStyle = colors.label;
      ctx.fillText(text, p.x + 13, p.y - 13);
    }
    /** 기준점: 노드 아래의 받침 삼각형 */
    drawBase(p) {
      const { ctx, colors } = this;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 11);
      ctx.lineTo(p.x + 9, p.y + 26);
      ctx.lineTo(p.x - 9, p.y + 26);
      ctx.closePath();
      ctx.fillStyle = colors.rule;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.strokeStyle = colors.ground;
      ctx.stroke();
    }
    /** 끄는 노드가 손가락을 다 따라가지 못할 때 잇는 선 */
    drawPull(a, pull2) {
      if (gap(a, pull2) <= 6) return;
      const { ctx } = this;
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = this.colors.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(pull2.x, pull2.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawGrid() {
      const { ctx } = this;
      let step2 = 25 * this.scale;
      while (step2 < 18) step2 *= 2;
      while (step2 > 48) step2 /= 2;
      ctx.fillStyle = this.colors.grid;
      for (let x = (this.x % step2 + step2) % step2; x < this.width; x += step2) {
        for (let y = (this.y % step2 + step2) % step2; y < this.height; y += step2) ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
      }
    }
    drawFace(face, at, chosen) {
      const { ctx } = this;
      ctx.beginPath();
      face.nodes.forEach((id, i) => {
        const p = at.get(id);
        if (i) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.globalAlpha = face.opacity;
      ctx.fillStyle = face.color;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (!chosen) return;
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = this.colors.accent;
      ctx.stroke();
    }
    /** 고른 요소의 바깥에 두르는 선. 지금의 경로를 쓴다. */
    outline(width) {
      const { ctx } = this;
      ctx.lineWidth = width + 8;
      ctx.strokeStyle = this.colors.accent;
      ctx.stroke();
    }
    /**
     * 어두운 배경에서 링크와 원의 바깥 윤곽만 밝게 두른다.
     * 모든 도형보다 먼저 그려, 이어지거나 겹친 안쪽의 선은 도형에 덮인다.
     */
    drawHalo(scene, at) {
      const { ctx } = this;
      ctx.strokeStyle = this.colors.halo;
      for (const l of scene.links) {
        this.traceLink(l, at);
        ctx.lineWidth = this.linkWidth(l) + 2;
        ctx.stroke();
      }
      for (const c of scene.circles) {
        if (!c.filled && c.strokeWidth === 0) continue;
        this.traceCircle(c, at);
        ctx.lineWidth = c.strokeWidth * this.scale + 2;
        ctx.stroke();
      }
    }
    linkWidth(link) {
      return Math.max(1, link.width * this.scale);
    }
    traceLink(link, at) {
      const { ctx } = this;
      const a = at.get(link.a);
      const b = at.get(link.b);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    traceCircle(circle, at) {
      const { ctx } = this;
      const c = at.get(circle.center);
      const r = at.get(circle.right);
      const t = at.get(circle.top);
      ctx.save();
      ctx.transform(r.x - c.x, r.y - c.y, t.x - c.x, t.y - c.y, c.x, c.y);
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.restore();
    }
    drawLink(link, at, chosen) {
      const { ctx } = this;
      const width = this.linkWidth(link);
      this.traceLink(link, at);
      if (chosen) this.outline(width);
      ctx.lineWidth = width;
      ctx.strokeStyle = link.color;
      ctx.stroke();
    }
    drawCircle(circle, at, chosen) {
      const { ctx } = this;
      const width = circle.strokeWidth * this.scale;
      this.traceCircle(circle, at);
      if (chosen) this.outline(width);
      if (circle.filled) {
        ctx.fillStyle = circle.fill;
        ctx.fill();
      }
      if (circle.strokeWidth > 0) {
        ctx.lineWidth = width;
        ctx.strokeStyle = circle.stroke;
        ctx.stroke();
      } else if (!circle.filled) {
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = this.colors.rule;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    /** 비율과 각도는 점선, 슬라이더는 노드의 고리로 보인다(UI-03). 고른 슬라이더는 선분도 점선으로 보인다. */
    drawRule(rule, at, chosen) {
      if (rule.type === "slider" && !chosen) return;
      const { ctx } = this;
      const [a, b, c] = rule.nodes.map((id) => at.get(id));
      ctx.strokeStyle = chosen ? this.colors.accent : this.colors.rule;
      ctx.lineWidth = chosen ? 4 : 2.5;
      ctx.lineCap = "butt";
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      if (rule.type === "slider") {
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
      } else if (rule.type === "ratio") {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
      } else {
        const from = Math.atan2(a.y - b.y, a.x - b.x);
        const to = Math.atan2(c.y - b.y, c.x - b.x);
        const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));
        ctx.arc(b.x, b.y, 24, from, from + turn, turn < 0);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  // src/main.js
  var VERSION2 = "1.4";
  var $ = (id) => document.getElementById(id);
  var HINT = "\uB178\uB4DC, \uB9C1\uD06C, \uC6D0, \uBA74\uC744 \uB04C\uC5B4 \uC6C0\uC9C1\uC774\uC138\uC694. \uB178\uB4DC\uB97C \uB450 \uBC88 \uB204\uB974\uBA74 \uACE0\uC815\uB429\uB2C8\uB2E4";
  var editor = new Editor(stickman().scene);
  var view = new View($("stage"));
  var lists = [elementList($("elements"), editor), ruleList($("rules"), editor)];
  var updateProperties = propertyPanel($("properties"), editor);
  var pull = null;
  var working = false;
  var dirty = true;
  var dragging = false;
  var lengthButton = false;
  var altKey = false;
  var wide = matchMedia("(min-width: 900px)");
  var open = { left: wide.matches, right: wide.matches };
  function refresh() {
    dirty = true;
    if (open.right) updateProperties();
    if (dragging && editor.session) return;
    dragging = editor.session !== null;
    const { scene, selection, tool, session } = editor;
    const press = (id, on) => $(id).setAttribute("aria-pressed", String(on));
    press("edit", editor.editMode);
    press("length", editor.lengthChange);
    for (const b of document.querySelectorAll("[data-tool]")) b.setAttribute("aria-pressed", String(tool?.type === b.dataset.tool));
    $("undo").disabled = Boolean(session) || !editor.history.canUndo;
    $("redo").disabled = Boolean(session) || !editor.history.canRedo;
    $("connect").dataset.ready = String(candidate() !== null);
    $("delete").disabled = !selection || selection.kind === "node";
    for (const b of document.querySelectorAll("[data-place]")) b.disabled = !["link", "circle", "face"].includes(selection?.kind);
    $("base").textContent = scene.baseNode === null ? "\uC5C6\uC74C" : `\uB178\uB4DC ${scene.baseNode}`;
    $("setbase").disabled = selection?.kind !== "node" || selection.id === scene.baseNode;
    $("counts").textContent = `\uB178\uB4DC ${scene.nodes.filter((n) => !n.internal).length}, \uB9C1\uD06C ${scene.links.length}, \uADDC\uCE59 ${scene.rules.length}`;
    $("element-count").textContent = `${lists[0]()}\uAC1C`;
    $("rule-count").textContent = `${lists[1]()}\uAC1C`;
    if (!session) $("save").dataset.ready = String(editor.modified);
  }
  function candidate() {
    const { selection } = editor;
    return selection?.kind === "node" ? editor.overlapping(selection.id, EDIT.connectReach / view.scale) : null;
  }
  function say(text, ok = true) {
    $("message").textContent = text;
    $("message").dataset.ok = String(ok);
  }
  function frame() {
    if (working) step();
    if (dirty) {
      dirty = false;
      $("zoom").textContent = `${Math.round(view.scale * 100)}%`;
      view.draw(editor.scene, {
        selection: editor.selection,
        active: editor.session?.item ?? null,
        pull: editor.session ? pull : null,
        picks: editor.tool?.nodes ?? [],
        marked: markedNodes(editor),
        candidate: candidate()
      });
    }
    requestAnimationFrame(frame);
  }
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
  listen($("stage"), {
    pick: (p, touch) => editor.tool ? view.pickNode(editor.scene, p, touch) : view.pick(editor.scene, p, touch),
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
      if (other !== null) say(`\uB178\uB4DC ${other}\uC5D0 \uACB9\uCCE4\uC2B5\uB2C8\uB2E4. [\uC5F0\uACB0]\uC744 \uB204\uB974\uBA74 \uD558\uB098\uB85C \uD569\uCE69\uB2C8\uB2E4.`);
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
    }
  });
  function mayDiscard(action) {
    if (!editor.modified) return Promise.resolve(true);
    const dialog = $("confirm");
    $("confirm-text").textContent = `\uC800\uC7A5\uD558\uC9C0 \uC54A\uC740 \uBCC0\uACBD\uC774 \uC788\uC2B5\uB2C8\uB2E4. ${action} \uC9C0\uAE08 \uAC1D\uCCB4\uB294 \uC0AC\uB77C\uC9D1\uB2C8\uB2E4.`;
    dialog.returnValue = "";
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener("close", async () => {
        if (dialog.returnValue === "save") resolve(await save());
        else resolve(dialog.returnValue === "discard");
      }, { once: true });
    });
  }
  async function save() {
    const good = await saveFile(fileName(editor.scene.name), editor.serialize());
    if (good) editor.markSaved();
    say(good ? "\uD30C\uC77C\uB85C \uC800\uC7A5\uD588\uC2B5\uB2C8\uB2E4." : "\uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.", good);
    return good;
  }
  async function create() {
    if (!await mayDiscard("\uC0C8\uB85C \uB9CC\uB4E4\uBA74")) return;
    editor.load(createScene());
    fit();
    say("\uC0C8 \uAC1D\uCCB4\uC785\uB2C8\uB2E4. \uB3C4\uAD6C\uB85C \uC694\uC18C\uB97C \uCD94\uAC00\uD558\uC138\uC694.");
  }
  async function demo() {
    if (!await mayDiscard("\uB370\uBAA8\uB97C \uBD88\uB7EC\uC624\uBA74")) return;
    editor.load(stickman().scene);
    fit();
    say(`\uB370\uBAA8\uB97C \uBD88\uB7EC\uC654\uC2B5\uB2C8\uB2E4. ${HINT}.`);
  }
  $("file").addEventListener("change", async () => {
    const [file] = $("file").files;
    $("file").value = "";
    if (file && editor.open(await file.text())) fit();
  });
  addEventListener("beforeunload", (e) => {
    if (editor.modified) e.preventDefault();
  });
  var click = (id, act) => $(id).addEventListener("click", act);
  function setLength() {
    editor.setLengthChange(lengthButton || altKey);
    $("length").setAttribute("aria-pressed", String(editor.lengthChange));
    working = Boolean(editor.session && pull);
  }
  function zoomBy(factor) {
    view.zoomAt(view.middle, factor);
    refresh();
  }
  click("new", create);
  click("open", async () => {
    if (await mayDiscard("\uB2E4\uB978 \uD30C\uC77C\uC744 \uC5F4\uBA74")) $("file").click();
  });
  click("save", save);
  click("undo", () => editor.undo());
  click("redo", () => editor.redo());
  click("zoomout", () => zoomBy(1 / ZOOM.button));
  click("zoomin", () => zoomBy(ZOOM.button));
  click("zoom", () => {
    view.zoomTo(1);
    refresh();
  });
  click("fit", fit);
  click("demo", demo);
  click("ground", () => setGround(document.body.dataset.ground === "dark" ? "light" : "dark"));
  click("edit", () => editor.setEditMode(!editor.editMode));
  click("length", () => {
    lengthButton = !lengthButton;
    setLength();
  });
  click("connect", () => {
    const other = candidate();
    if (other === null) say("\uB178\uB4DC\uB97C \uB04C\uC5B4 \uB2E4\uB978 \uB178\uB4DC\uC5D0 \uACB9\uCE5C \uB4A4 [\uC5F0\uACB0]\uC744 \uB204\uB974\uC138\uC694.", false);
    else editor.connect(editor.selection.id, other);
  });
  click("delete", () => editor.remove());
  click("setbase", () => editor.setBase(editor.selection.id));
  for (const b of document.querySelectorAll("[data-shape]")) {
    b.addEventListener("click", () => {
      editor.cancelTool();
      editor.add(b.dataset.shape, view.toScene(view.middle));
      if (!wide.matches) showPanel(null);
    });
  }
  for (const b of document.querySelectorAll("[data-tool]")) {
    b.addEventListener("click", () => {
      editor.startTool(b.dataset.tool);
      if (!wide.matches && editor.tool) showPanel(null);
    });
  }
  for (const b of document.querySelectorAll("[data-place]")) b.addEventListener("click", () => editor.reorder(b.dataset.place));
  for (const b of document.querySelectorAll("[data-icon]")) b.prepend(icon(b.dataset.icon));
  function drawPanels() {
    for (const side of ["left", "right"]) {
      $(side).hidden = !open[side];
      $(`toggle-${side}`).setAttribute("aria-pressed", String(open[side]));
    }
  }
  function showPanel(side) {
    if (wide.matches) open[side] = !open[side];
    else {
      const next2 = side && !open[side];
      open.left = side === "left" && next2;
      open.right = side === "right" && next2;
    }
    drawPanels();
    refresh();
  }
  click("toggle-left", () => showPanel("left"));
  click("toggle-right", () => showPanel("right"));
  wide.addEventListener("change", () => {
    open.left = wide.matches;
    open.right = wide.matches;
    drawPanels();
    refresh();
  });
  var typing = (e) => e.target.closest?.("input, textarea, select, dialog") !== null;
  addEventListener("keydown", (e) => {
    if (e.key === "Alt") {
      e.preventDefault();
      if (!altKey) {
        altKey = true;
        setLength();
      }
      return;
    }
    if (typing(e)) return;
    const key = e.key.toLowerCase();
    const command = e.ctrlKey || e.metaKey;
    if (command && key === "z") {
      e.preventDefault();
      if (e.shiftKey) editor.redo();
      else editor.undo();
    } else if (command && key === "y") {
      e.preventDefault();
      editor.redo();
    } else if (!command && (e.key === "Delete" || e.key === "Backspace")) {
      e.preventDefault();
      editor.remove();
    } else if (e.key === "Escape") {
      editor.cancelTool();
    }
  });
  var releaseAlt = () => {
    if (altKey) {
      altKey = false;
      setLength();
    }
  };
  addEventListener("keyup", (e) => {
    if (e.key === "Alt") releaseAlt();
  });
  addEventListener("blur", releaseAlt);
  function setGround(ground) {
    document.body.dataset.ground = ground;
    const next2 = ground === "dark" ? "\uD770 \uBC30\uACBD\uC73C\uB85C \uBC14\uAFB8\uAE30" : "\uC5B4\uB450\uC6B4 \uBC30\uACBD\uC73C\uB85C \uBC14\uAFB8\uAE30";
    $("ground").setAttribute("aria-label", next2);
    $("ground").title = next2;
    const css = getComputedStyle($("stage"));
    for (const key of Object.keys(view.colors)) view.colors[key] = css.getPropertyValue(`--${ground}-${key}`).trim();
    dirty = true;
  }
  editor.on("change", refresh);
  editor.on("message", ({ text, ok }) => say(text, ok));
  new ResizeObserver(() => {
    view.resize();
    dirty = true;
  }).observe($("stage"));
  $("version").textContent = `\uBC84\uC804 ${VERSION2}`;
  drawPanels();
  setGround("dark");
  view.resize();
  fit();
  refresh();
  say(`${HINT}.`);
  keepAcrossReload(() => editor.serialize(), (text) => {
    if (editor.open(text)) fit();
  });
  requestAnimationFrame(frame);
})();
