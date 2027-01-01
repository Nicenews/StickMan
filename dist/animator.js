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
  function addLink(scene, a, b, { color: color2 = "#1d2733", width = 6, maxLength = 0 } = {}) {
    const p = getNode(scene, a);
    const q = getNode(scene, b);
    const length2 = Math.hypot(q.x - p.x, q.y - p.y);
    const id = scene.nextId++;
    scene.links.push({ id, a, b, length: length2, maxLength: Math.max(length2, maxLength), color: color2, width, z: topZ(scene) });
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
  function addFace(scene, nodes, { color: color2 = "#7fb2e5", opacity = 0.35, z = 0 } = {}) {
    if (new Set(nodes).size < 3) throw new Error("\uBA74\uC5D0\uB294 \uC11C\uB85C \uB2E4\uB978 \uB178\uB4DC\uAC00 3\uAC1C \uC774\uC0C1 \uD544\uC694\uD569\uB2C8\uB2E4");
    const id = scene.nextId++;
    scene.faces.push({ id, nodes: [...nodes], color: color2, opacity, z });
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
      const [first3, center, third] = rule.nodes;
      return { rule, first: first3, center, third, linkA: findLink(scene, first3, center), linkB: findLink(scene, center, third) };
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
    const placed = ([first3, vertex, third]) => fixed.has(first3) && [...variableRatios].some((r) => r.center === vertex && (r.first === third || r.third === third));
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
    const list2 = [];
    for (const l of scene.links) {
      if (plan.variableLinks.has(l.id)) continue;
      const [a, b] = [at(l.a), at(l.b)];
      if (plan.freeLinks.has(l.id)) list2.push(distanceRange(a, b, MIN, upper(l.maxLength), COMP.length));
      else if (!implied.has(l.id) || kept.has(l.id)) list2.push(distance(a, b, l.length, COMP.length));
    }
    return list2;
  }
  function circleConstraints(scene, plan, at, upper) {
    const list2 = [];
    for (const c of scene.circles) {
      const [t, b, l, r, o] = [c.top, c.bottom, c.left, c.right, c.center].map(at);
      list2.push(linearPoint([t, b, o], [0.5, 0.5, -1], COMP.length), linearPoint([l, r, o], [0.5, 0.5, -1], COMP.length));
      const axis = plan.varyingCircles.get(c.id);
      const k = c.width / c.height;
      if (c.kind === "circle2") {
        list2.push(perpendicularScaled(o, t, r, c.side * k, COMP.length));
        list2.push(axis ? distanceRange(t, b, Math.max(MIN, MIN / k), upper(Math.min(c.maxHeight, c.maxWidth / k)), COMP.length) : distance(t, b, c.height, COMP.length));
      } else if (axis === "horizontal") {
        list2.push(perpendicularFixed(o, r, t, c.height / 2, -c.side, COMP.length));
        list2.push(distanceRange(l, r, MIN, upper(c.maxWidth), COMP.length));
      } else {
        list2.push(perpendicularFixed(o, t, r, c.width / 2, c.side, COMP.length));
        list2.push(axis ? distanceRange(t, b, MIN, upper(c.maxHeight), COMP.length) : distance(t, b, c.height, COMP.length));
      }
    }
    return list2;
  }
  function ratioConstraints(plan, at, upper) {
    const list2 = [];
    for (const r of plan.ratios) {
      const k = r.rule.value;
      const [p, m, q] = [r.first, r.center, r.third].map(at);
      list2.push(linearPoint([p, m, q], [k, -1 - k, 1], COMP.ratio));
      if (plan.variableRatios.has(r)) {
        const longest = Math.min(r.linkA?.maxLength ?? Infinity, (r.linkB?.maxLength ?? Infinity) / k);
        list2.push(distanceRange(p, m, Math.max(MIN, MIN / k), upper(longest), COMP.length));
      }
    }
    return list2;
  }
  function angleConstraints(scene, plan, at, start) {
    const list2 = [];
    for (const rule of scene.rules) {
      if (rule.type !== "angle" || plan.restingAngles.has(rule.id)) continue;
      const [a, v, c] = rule.nodes.map(at);
      const sign = signedAngle(start, a, v, c) < 0 ? -1 : 1;
      const arm = (e) => Math.hypot(start[2 * e] - start[2 * v], start[2 * e + 1] - start[2 * v + 1]);
      list2.push(angle(a, v, c, sign * rule.value, Math.max(1, Math.min(arm(a), arm(c))), COMP.angle));
    }
    return list2;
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
    const arrange = (list2) => list2.map((c) => ({ c, first: Math.min(...c.nodes.map((i) => rank.get(i) ?? Infinity)) })).filter((e) => e.first < Infinity).sort((p, q) => p.first - q.first).map((e) => e.c);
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
  var assignById = (list2, patches) => {
    for (const patch of patches) Object.assign(list2.find((e) => e.id === patch.id), patch);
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

  // src/core/elements.js
  var done = (message, item = null) => ({ ok: true, message, item });
  var refuse = (message) => ({ ok: false, message, item: null });
  function stackOf(scene) {
    return ["face", "link", "circle"].flatMap((kind) => listOf(scene, kind).map((element) => ({ kind, element }))).sort((p, q) => p.element.z - q.element.z);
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
    for (const [list2, keys] of Object.entries(KEYS)) {
      const rows2 = pose?.[list2];
      if (!Array.isArray(rows2) || rows2.length !== scene[list2].length) return bad("\uC774 \uAC1D\uCCB4\uC758 \uD3EC\uC988\uAC00 \uC544\uB2D9\uB2C8\uB2E4");
      const ids = new Set(scene[list2].map((e) => e.id));
      for (const row of rows2) {
        if (!Array.isArray(row) || row.length !== keys.length + 1 || !ids.delete(row[0])) return bad("\uC774 \uAC1D\uCCB4\uC758 \uD3EC\uC988\uAC00 \uC544\uB2D9\uB2C8\uB2E4");
        if (!row.every(Number.isFinite)) return bad("\uD3EC\uC988\uC5D0 \uC22B\uC790\uAC00 \uC544\uB2CC \uAC12\uC774 \uC788\uC2B5\uB2C8\uB2E4");
      }
    }
    for (const [list2, keys] of Object.entries(KEYS)) {
      const rows2 = new Map(pose[list2].map(([id, ...values]) => [id, values]));
      for (const element of scene[list2]) keys.forEach((key, i) => {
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

  // src/anim/project.js
  function createProject(name = "") {
    return {
      version: 1,
      name,
      nextId: 1,
      width: ANIM.width,
      height: ANIM.height,
      fps: ANIM.fps,
      color: "#ffffff",
      library: [],
      images: [],
      layers: []
    };
  }
  function draftOf(p) {
    return {
      ...p,
      library: p.library.map((s) => ({ ...s })),
      images: [...p.images],
      layers: p.layers.map((l) => l.kind === "object" ? { ...l, objects: l.objects.map((o) => ({ ...o })) } : { ...l })
    };
  }
  var findLayer = (p, id) => p.layers.find((l) => l.id === id) ?? null;
  var findSource = (p, id) => p.library.find((s) => s.id === id) ?? null;
  function findObject(p, id) {
    for (const layer of p.layers) {
      const object2 = layer.kind === "object" && layer.objects.find((o) => o.id === id);
      if (object2) return { object: object2, layer };
    }
    return null;
  }
  var allObjects = (p) => p.layers.flatMap((l) => l.kind === "object" ? l.objects : []);
  function readState(scene) {
    const base = scene.baseNode === null ? { x: 0, y: 0 } : getNode(scene, scene.baseNode);
    const pose = readPose(scene);
    pose.nodes = pose.nodes.map(([id, x, y]) => [id, x - base.x, y - base.y]);
    return {
      pose,
      fixed: scene.nodes.filter((n) => n.fixed).map((n) => n.id),
      lockedRules: scene.rules.filter((r) => r.locked).map((r) => r.id)
    };
  }
  function sceneOf(p, object2) {
    const scene = cloneScene(findSource(p, object2.source).scene);
    const result = applyPose(scene, object2.pose);
    if (!result.ok) throw new Error(result.message);
    for (const n of scene.nodes) n.fixed = object2.fixed.includes(n.id);
    for (const r of scene.rules) r.locked = object2.lockedRules.includes(r.id);
    return scene;
  }
  function toStage({ x, y, rotation, scale, flip }) {
    const c = Math.cos(rotation) * scale;
    const s = Math.sin(rotation) * scale;
    const f = flip ? -1 : 1;
    return (p) => ({ x: x + c * f * p.x - s * p.y, y: y + s * f * p.x + c * p.y });
  }
  function toLocal({ x, y, rotation, scale, flip }) {
    const c = Math.cos(rotation) / scale;
    const s = Math.sin(rotation) / scale;
    const f = flip ? -1 : 1;
    return (p) => ({ x: f * (c * (p.x - x) + s * (p.y - y)), y: c * (p.y - y) - s * (p.x - x) });
  }
  function stageScene(scene, object2) {
    const move = toStage(object2);
    const { scale } = object2;
    return {
      ...scene,
      nodes: scene.nodes.map((n) => ({ ...n, ...move(n) })),
      links: scene.links.map((l) => ({ ...l, width: l.width * scale })),
      circles: scene.circles.map((c) => ({ ...c, strokeWidth: c.strokeWidth * scale }))
    };
  }
  function boxOf(scene, object2) {
    const xs = scene.nodes.map((n) => n.x);
    const ys = scene.nodes.map((n) => n.y);
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }].map(toStage(object2));
  }
  var wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  var clampScale = (s) => Math.min(ANIM.maxScale, Math.max(ANIM.minScale, s));

  // src/anim/commands.js
  var ofLayer = (id) => ({ kind: (
    /** @type {const} */
    "layer"
  ), id });
  var ofObject = (id) => ({ kind: (
    /** @type {const} */
    "object"
  ), id });
  var cleanName = (v) => String(v).trim().slice(0, 100);
  var isColor = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  function freshName(base, used) {
    const names = new Set(used);
    for (let i = 1; ; i++) if (!names.has(`${base} ${i}`)) return `${base} ${i}`;
  }
  var PROJECT = {
    name: cleanName,
    width: (v) => Number.isFinite(v) ? Math.round(Math.min(ANIM.maxSize, Math.max(ANIM.minSize, v))) : null,
    height: (v) => Number.isFinite(v) ? Math.round(Math.min(ANIM.maxSize, Math.max(ANIM.minSize, v))) : null,
    fps: (v) => Number.isFinite(v) ? Math.round(Math.min(ANIM.maxFps, Math.max(1, v))) : null,
    color: (v) => isColor(v) ? v : null
  };
  var LAYER = {
    name: cleanName,
    visible: Boolean,
    locked: Boolean,
    opacity: (v) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null,
    color: (v) => v === "" || isColor(v) ? v : null,
    fit: (v) => ["cover", "contain", "stretch"].includes(v) ? v : null
  };
  var OBJECT = {
    name: cleanName,
    visible: Boolean,
    locked: Boolean,
    x: (v) => Number.isFinite(v) && Math.abs(v) < 1e6 ? v : null,
    y: (v) => Number.isFinite(v) && Math.abs(v) < 1e6 ? v : null,
    rotation: (v) => Number.isFinite(v) ? wrapAngle(v) : null,
    scale: (v) => Number.isFinite(v) ? clampScale(v) : null,
    flip: Boolean
  };
  var ALWAYS = ["name", "visible", "locked"];
  function assign(target, patch, rules) {
    for (const [key, value] of Object.entries(patch)) {
      const next2 = Object.hasOwn(rules, key) && Object.hasOwn(target, key) ? rules[key](value) : null;
      if (next2 === null) return false;
      target[key] = next2;
    }
    return true;
  }
  function setProject(p, patch) {
    return assign(p, patch, PROJECT) ? done("") : refuse("\uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  }
  function addSource(p, scene, name) {
    if (!scene.nodes.length) return { ...refuse("\uBE48 \uC624\uBE0C\uC81D\uD2B8\uB294 \uB123\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4"), id: null };
    const base = cleanName(name || scene.name) || "\uC624\uBE0C\uC81D\uD2B8";
    const id = p.nextId++;
    const taken = p.library.map((s) => s.name);
    p.library.push({ id, name: taken.includes(base) ? freshName(base, taken) : base, scene });
    return { ...done("\uC624\uBE0C\uC81D\uD2B8\uB97C \uB77C\uC774\uBE0C\uB7EC\uB9AC\uC5D0 \uB123\uC5C8\uC2B5\uB2C8\uB2E4"), id };
  }
  function removeSource(p, id) {
    const count = allObjects(p).filter((o) => o.source === id).length;
    if (count) return refuse(`\uD654\uBA74\uC5D0\uC11C ${count}\uAC1C\uB97C \uC4F0\uACE0 \uC788\uC5B4 \uB77C\uC774\uBE0C\uB7EC\uB9AC\uC5D0\uC11C \uBE84 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4`);
    p.library = p.library.filter((s) => s.id !== id);
    return done("\uB77C\uC774\uBE0C\uB7EC\uB9AC\uC5D0\uC11C \uBE90\uC2B5\uB2C8\uB2E4");
  }
  function addObjectLayer(p, above = null) {
    const id = p.nextId++;
    const at = p.layers.findIndex((l) => l.id === above);
    const layer = { id, kind: "object", name: freshName("\uB808\uC774\uC5B4", p.layers.map((l) => l.name)), visible: true, locked: false, opacity: 1, objects: [] };
    p.layers.splice(at < 0 ? p.layers.length : at + 1, 0, layer);
    return done("\uC624\uBE0C\uC81D\uD2B8 \uB808\uC774\uC5B4\uB97C \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4", ofLayer(id));
  }
  function addBackgroundLayer(p) {
    const id = p.nextId++;
    const last = p.layers.findLastIndex((l) => l.kind === "background");
    p.layers.splice(last + 1, 0, {
      id,
      kind: "background",
      name: freshName("\uBC30\uACBD", p.layers.map((l) => l.name)),
      visible: true,
      locked: false,
      opacity: 1,
      color: last < 0 ? "#cfe3f5" : "",
      image: null,
      fit: "cover"
    });
    return done(last < 0 ? "\uBC30\uACBD \uB808\uC774\uC5B4\uB97C \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4" : "\uD22C\uBA85\uD55C \uBC30\uACBD \uB808\uC774\uC5B4\uB97C \uCD94\uAC00\uD588\uC2B5\uB2C8\uB2E4. \uC624\uB978\uCABD\uC5D0\uC11C \uC774\uBBF8\uC9C0\uB098 \uC0C9\uC744 \uACE0\uB974\uC138\uC694", ofLayer(id));
  }
  function setLayer(p, id, patch) {
    return assign(findLayer(p, id), patch, LAYER) ? done("", ofLayer(id)) : refuse("\uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  }
  function setLayerImage(p, id, data) {
    const layer = findLayer(p, id);
    if (layer?.kind !== "background") return refuse("\uBC30\uACBD \uB808\uC774\uC5B4\uB97C \uACE0\uB974\uC138\uC694");
    if (data !== null && !isPicture(data)) return refuse("\uC774\uBBF8\uC9C0\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uAC70\uB098 \uB108\uBB34 \uD07D\uB2C8\uB2E4");
    layer.image = data === null ? null : p.nextId++;
    if (data !== null) p.images.push({ id: layer.image, data });
    dropImages(p);
    return done(data === null ? "\uC774\uBBF8\uC9C0\uB97C \uBE90\uC2B5\uB2C8\uB2E4" : "\uBC30\uACBD \uC774\uBBF8\uC9C0\uB97C \uB123\uC5C8\uC2B5\uB2C8\uB2E4", ofLayer(id));
  }
  var isPicture = (data) => typeof data === "string" && data.length <= ANIM.imageChars && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(data);
  function dropImages(p) {
    const used = new Set(p.layers.map((l) => l.kind === "background" ? l.image : null));
    p.images = p.images.filter((i) => used.has(i.id));
  }
  function shift(list2, index, step2) {
    const to = index + step2;
    if (to < 0 || to >= list2.length) return false;
    [list2[index], list2[to]] = [list2[to], list2[index]];
    return true;
  }
  var edge = (step2) => refuse(step2 > 0 ? "\uC774\uBBF8 \uB9E8 \uC55E\uC5D0 \uC788\uC2B5\uB2C8\uB2E4" : "\uC774\uBBF8 \uB9E8 \uB4A4\uC5D0 \uC788\uC2B5\uB2C8\uB2E4");
  function moveLayer(p, id, step2) {
    return shift(p.layers, p.layers.findIndex((l) => l.id === id), step2) ? done("\uB808\uC774\uC5B4 \uC21C\uC11C\uB97C \uBC14\uAFE8\uC2B5\uB2C8\uB2E4", ofLayer(id)) : edge(step2);
  }
  function removeLayer(p, id) {
    const layer = findLayer(p, id);
    if (layer.locked) return refuse("\uC7A0\uAE34 \uB808\uC774\uC5B4\uC785\uB2C8\uB2E4. \uC7A0\uAE08\uC744 \uBA3C\uC800 \uD478\uC138\uC694");
    p.layers = p.layers.filter((l) => l !== layer);
    dropImages(p);
    const count = layer.kind === "object" ? layer.objects.length : 0;
    return done(count ? `\uB808\uC774\uC5B4\uC640 \uC624\uBE0C\uC81D\uD2B8 ${count}\uAC1C\uB97C \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4` : "\uB808\uC774\uC5B4\uB97C \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4");
  }
  function layerFor(p, selection) {
    const chosen = selection?.kind === "object" ? findObject(p, selection.id)?.layer : findLayer(p, selection?.id);
    if (chosen?.kind === "object") return chosen;
    const top = p.layers.findLast((l) => l.kind === "object" && !l.locked);
    return top ?? findLayer(p, addObjectLayer(p).item.id);
  }
  function placeObject(p, sourceId, center, selection = null) {
    const source = findSource(p, sourceId);
    if (!source) return refuse("\uB77C\uC774\uBE0C\uB7EC\uB9AC\uC5D0 \uC5C6\uB294 \uC624\uBE0C\uC81D\uD2B8\uC785\uB2C8\uB2E4");
    const layer = layerFor(p, selection);
    if (layer.locked) return refuse("\uC7A0\uAE34 \uB808\uC774\uC5B4\uC785\uB2C8\uB2E4. \uC7A0\uAE08\uC744 \uD480\uAC70\uB098 \uB2E4\uB978 \uB808\uC774\uC5B4\uB97C \uACE0\uB974\uC138\uC694");
    const state = readState(source.scene);
    const middle = (axis) => {
      const values = state.pose.nodes.map((n) => n[axis]);
      return (Math.min(...values) + Math.max(...values)) / 2;
    };
    const y = center.y - middle(2);
    let x = center.x - middle(1);
    while (allObjects(p).some((o) => Math.hypot(o.x - x, o.y - y) < 1)) x += ANIM.copyShift;
    const id = p.nextId++;
    layer.objects.push({
      id,
      source: sourceId,
      name: freshName(source.name, allObjects(p).map((o) => o.name)),
      x,
      y,
      rotation: 0,
      scale: 1,
      flip: false,
      visible: true,
      locked: false,
      ...state
    });
    return done(`${layer.name}\uC5D0 \uB193\uC558\uC2B5\uB2C8\uB2E4`, ofObject(id));
  }
  var closed = ({ object: object2, layer }) => object2.locked || layer.locked ? refuse("\uC7A0\uAE34 \uC624\uBE0C\uC81D\uD2B8\uC785\uB2C8\uB2E4. \uC7A0\uAE08\uC744 \uBA3C\uC800 \uD478\uC138\uC694") : null;
  function setObject(p, id, patch) {
    const found = findObject(p, id);
    if (!Object.keys(patch).every((k) => ALWAYS.includes(k)) && closed(found)) return closed(found);
    return assign(found.object, patch, OBJECT) ? done("", ofObject(id)) : refuse("\uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4");
  }
  function setState(p, id, state, at, message = "") {
    const found = findObject(p, id);
    if (closed(found)) return closed(found);
    Object.assign(found.object, state, at);
    return done(message, ofObject(id));
  }
  function resetPose(p, id) {
    const { object: object2 } = findObject(p, id);
    return setState(p, id, readState(findSource(p, object2.source).scene), {}, "\uC6D0\uB798 \uD3EC\uC988\uB85C \uB418\uB3CC\uB838\uC2B5\uB2C8\uB2E4");
  }
  function duplicateObject(p, id) {
    const { object: object2, layer } = findObject(p, id);
    if (layer.locked) return refuse("\uC7A0\uAE34 \uB808\uC774\uC5B4\uC785\uB2C8\uB2E4. \uC7A0\uAE08\uC744 \uBA3C\uC800 \uD478\uC138\uC694");
    const copy = {
      ...object2,
      id: p.nextId++,
      locked: false,
      x: object2.x + ANIM.copyShift,
      y: object2.y,
      name: freshName(findSource(p, object2.source).name, allObjects(p).map((o) => o.name))
    };
    layer.objects.splice(layer.objects.indexOf(object2) + 1, 0, copy);
    return done("\uBCF5\uC81C\uD588\uC2B5\uB2C8\uB2E4", ofObject(copy.id));
  }
  function removeObject(p, id) {
    const found = findObject(p, id);
    if (closed(found)) return closed(found);
    found.layer.objects = found.layer.objects.filter((o) => o !== found.object);
    return done("\uC624\uBE0C\uC81D\uD2B8\uB97C \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4", ofLayer(found.layer.id));
  }
  function moveObject(p, id, step2) {
    const { object: object2, layer } = findObject(p, id);
    return shift(layer.objects, layer.objects.indexOf(object2), step2) ? done("\uC55E\uB4A4 \uC21C\uC11C\uB97C \uBC14\uAFE8\uC2B5\uB2C8\uB2E4", ofObject(id)) : edge(step2);
  }
  function sendToLayer(p, id, layerId) {
    const found = findObject(p, id);
    const to = findLayer(p, layerId);
    if (to?.kind !== "object") return refuse("\uC624\uBE0C\uC81D\uD2B8 \uB808\uC774\uC5B4\uB85C\uB9CC \uC62E\uAE38 \uC218 \uC788\uC2B5\uB2C8\uB2E4");
    if (closed(found) || to.locked) return refuse("\uC7A0\uAE34 \uB808\uC774\uC5B4\uB098 \uC624\uBE0C\uC81D\uD2B8\uB294 \uC62E\uAE38 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    if (to === found.layer) return done("", ofObject(id));
    found.layer.objects = found.layer.objects.filter((o) => o !== found.object);
    to.objects.push(found.object);
    return done(`${to.name}(\uC73C)\uB85C \uC62E\uACBC\uC2B5\uB2C8\uB2E4`, ofObject(id));
  }

  // src/core/properties.js
  var isColor2 = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  var inRange = (min, max) => (v) => Number.isFinite(v) && v >= min && v <= max;
  var isFlag = (v) => typeof v === "boolean";
  var STYLES = {
    link: { color: isColor2, width: inRange(0.5, 200) },
    circle: { fill: isColor2, filled: isFlag, stroke: isColor2, strokeWidth: inRange(0, 200) },
    face: { color: isColor2, opacity: inRange(0, 1) }
  };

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

  // src/anim/project-file.js
  var PROJECT_FORMAT = "stman3-animation";
  var PROJECT_VERSION = 1;
  function serializeProject(p) {
    const { name, nextId, width, height, fps, color: color2, library, images, layers } = p;
    return JSON.stringify({
      format: PROJECT_FORMAT,
      version: PROJECT_VERSION,
      name,
      nextId,
      width,
      height,
      fps,
      color: color2,
      library: library.map((s) => ({ id: s.id, name: s.name, object: JSON.parse(serialize(s.scene)) })),
      images,
      layers
    });
  }
  function parseProject(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { ok: false, reason: "JSON \uD30C\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4" };
    }
    try {
      return { ok: true, project: read2(data) };
    } catch (e) {
      if (e instanceof Invalid) return { ok: false, reason: e.message };
      throw e;
    }
  }
  var word = (v, what) => typeof v === "string" ? v.slice(0, 100) : fail(`${what} \uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  var color = (v, what) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : fail(`${what} \uAC12\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
  function read2(data) {
    if (data === null || typeof data !== "object" || data.format !== PROJECT_FORMAT) fail("Stman3 \uC560\uB2C8\uBA54\uC774\uC158 \uD30C\uC77C\uC774 \uC544\uB2D9\uB2C8\uB2E4");
    if (data.version !== PROJECT_VERSION) fail(`\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uD615\uC2DD \uBC84\uC804\uC785\uB2C8\uB2E4(${String(data.version).slice(0, 20)})`);
    const used = /* @__PURE__ */ new Set();
    const id = (v, what) => {
      if (!Number.isInteger(v) || v < 1 || v > LIMIT * 1e3 || used.has(v)) fail(`${what}\uC758 \uBC88\uD638\uAC00 \uC5C6\uAC70\uB098 \uACB9\uCE69\uB2C8\uB2E4`);
      used.add(v);
      return v;
    };
    const p = createProject(word(data.name, "\uC774\uB984"));
    p.width = Math.round(number(data.width, "\uD654\uBA74 \uAC00\uB85C", ANIM.minSize, ANIM.maxSize));
    p.height = Math.round(number(data.height, "\uD654\uBA74 \uC138\uB85C", ANIM.minSize, ANIM.maxSize));
    p.fps = Math.round(number(data.fps, "\uCD08\uB2F9 \uD504\uB808\uC784", 1, ANIM.maxFps));
    p.color = color(data.color, "\uBC14\uD0D5\uC0C9");
    for (const s of list(data.library, "\uB77C\uC774\uBE0C\uB7EC\uB9AC")) {
      const what = `\uC6D0\uBCF8 ${id(s?.id, "\uC6D0\uBCF8")}`;
      const result = parse(JSON.stringify(s.object ?? null));
      if (!result.ok) fail(`${what}: ${result.reason}`);
      if (!result.scene.nodes.length) fail(`${what}\uC774(\uAC00) \uBE44\uC5B4 \uC788\uC2B5\uB2C8\uB2E4`);
      p.library.push({ id: s.id, name: word(s.name, `${what} \uC774\uB984`), scene: result.scene });
    }
    for (const i of list(data.images, "\uC774\uBBF8\uC9C0")) {
      const what = `\uC774\uBBF8\uC9C0 ${id(i?.id, "\uC774\uBBF8\uC9C0")}`;
      if (!isPicture(i.data)) fail(`${what}\uC774(\uAC00) \uC62C\uBC14\uB974\uC9C0 \uC54A\uAC70\uB098 \uB108\uBB34 \uD07D\uB2C8\uB2E4`);
      p.images.push({ id: i.id, data: i.data });
    }
    for (const l of list(data.layers, "\uB808\uC774\uC5B4")) {
      const what = `\uB808\uC774\uC5B4 ${id(l?.id, "\uB808\uC774\uC5B4")}`;
      const common = {
        id: l.id,
        kind: choice(l.kind, ["background", "object"], `${what} \uC885\uB958`),
        name: word(l.name, `${what} \uC774\uB984`),
        visible: flag(l.visible, `${what} \uBCF4\uC774\uAE30`),
        locked: flag(l.locked, `${what} \uC7A0\uAE08`),
        opacity: number(l.opacity, `${what} \uBD88\uD22C\uBA85\uB3C4`, 0, 1)
      };
      if (common.kind === "background") {
        if (l.image !== null && !p.images.some((i) => i.id === l.image)) fail(`${what}\uC758 \uC774\uBBF8\uC9C0\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4`);
        p.layers.push({
          ...common,
          color: l.color === "" ? "" : color(l.color, `${what} \uC0C9`),
          image: l.image,
          fit: choice(l.fit, ["cover", "contain", "stretch"], `${what} \uB9DE\uCDA4`)
        });
      } else {
        p.layers.push({ ...common, objects: list(l.objects, `${what} \uC624\uBE0C\uC81D\uD2B8`).map((o) => readObject(p, o, id)) });
      }
    }
    p.nextId = Math.max(number(data.nextId, "\uB2E4\uC74C \uBC88\uD638", 1, LIMIT * 1001), ...[...used].map((v) => v + 1));
    return p;
  }
  function readObject(p, o, id) {
    const what = `\uC624\uBE0C\uC81D\uD2B8 ${id(o?.id, "\uC624\uBE0C\uC81D\uD2B8")}`;
    const source = p.library.find((s) => s.id === o.source)?.scene ?? fail(`${what}\uC758 \uC6D0\uBCF8\uC774 \uC5C6\uC2B5\uB2C8\uB2E4`);
    const ids = (v, all) => list(v, `${what} \uACE0\uC815`).map((n) => all.some((e) => e.id === n) ? n : fail(`${what}\uC758 \uACE0\uC815\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`));
    const object2 = {
      id: o.id,
      source: o.source,
      name: word(o.name, `${what} \uC774\uB984`),
      x: number(o.x, `${what} \uC704\uCE58`),
      y: number(o.y, `${what} \uC704\uCE58`),
      rotation: number(o.rotation, `${what} \uD68C\uC804`, -Math.PI - 1e-9, Math.PI + 1e-9),
      scale: number(o.scale, `${what} \uD06C\uAE30`, ANIM.minScale, ANIM.maxScale),
      flip: flag(o.flip, `${what} \uBC18\uC804`),
      visible: flag(o.visible, `${what} \uBCF4\uC774\uAE30`),
      locked: flag(o.locked, `${what} \uC7A0\uAE08`),
      pose: o.pose,
      fixed: ids(o.fixed, source.nodes.filter((n) => !n.internal)),
      lockedRules: ids(o.lockedRules, source.rules.filter((r) => r.type === "slider"))
    };
    return { ...object2, ...checkedState(p, object2, source, what) };
  }
  function checkedState(p, object2, source, what) {
    let scene;
    try {
      scene = sceneOf(p, object2);
    } catch {
      return fail(`${what}\uC758 \uD3EC\uC988\uAC00 \uC6D0\uBCF8\uACFC \uB9DE\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4`);
    }
    const result = parse(serialize(scene));
    if (!result.ok) return fail(`${what}: ${result.reason}`);
    const over = scene.links.some((l, i) => l.maxLength > source.links[i].maxLength + 0.01) || scene.circles.some((c, i) => c.maxWidth > source.circles[i].maxWidth + 0.01 || c.maxHeight > source.circles[i].maxHeight + 0.01);
    return over ? fail(`${what}\uC758 \uAE38\uC774\uAC00 \uCD5C\uB300 \uAE38\uC774\uB97C \uB118\uC2B5\uB2C8\uB2E4`) : readState(scene);
  }

  // src/anim/animator.js
  var Animator = class {
    /** @param {Project} [project] */
    constructor(project2 = createProject()) {
      this.project = project2;
      this.saved = project2;
      this.history = new History(ANIM.historyLimit);
      this.selection = null;
      this.mode = "pose";
      this.lengthChange = false;
      this.session = null;
      this.listeners = /* @__PURE__ */ new Map();
      this.scenes = /* @__PURE__ */ new WeakMap();
    }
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
    // ── 명령과 되돌리기 ──
    /** @param {(draft:Project)=>commands.Outcome} command */
    run(command) {
      if (this.session) return refuse("\uB044\uB294 \uB3D9\uC548\uC5D0\uB294 \uC4F8 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
      const draft = draftOf(this.project);
      const outcome = command(draft);
      if (outcome.ok) {
        this.history.push({ project: this.project, selection: this.selection });
        this.project = draft;
        this.selection = this.exists(outcome.item) ? outcome.item : null;
        this.emit("change");
      }
      this.say(outcome.message, outcome.ok);
      return outcome;
    }
    travel(step2, name) {
      if (this.session) return false;
      const state = this.history[step2]({ project: this.project, selection: this.selection });
      if (!state) return false;
      this.project = state.project;
      this.selection = this.exists(state.selection) ? state.selection : null;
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
    // ── 선택과 도구 ──
    exists(item) {
      if (!item) return false;
      return Boolean(item.kind === "layer" ? findLayer(this.project, item.id) : findObject(this.project, item.id));
    }
    select(item) {
      this.selection = this.exists(item) ? item : null;
      this.emit("change");
    }
    /** @param {'pose'|'place'} mode */
    setMode(mode) {
      if (this.session) this.dragEnd();
      this.mode = mode;
      this.emit("change");
      this.say(mode === "pose" ? "\uD3EC\uC988: \uAD00\uC808\uC744 \uB04C\uC5B4 \uC790\uC138\uB97C \uBC14\uAFC9\uB2C8\uB2E4" : "\uBC30\uCE58: \uC624\uBE0C\uC81D\uD2B8\uB97C \uD1B5\uC9F8\uB85C \uC62E\uAE30\uACE0, \uC190\uC7A1\uC774\uB85C \uB3CC\uB9AC\uAC70\uB098 \uD06C\uAE30\uB97C \uBC14\uAFC9\uB2C8\uB2E4");
    }
    setLengthChange(on) {
      if (this.lengthChange === on) return;
      this.lengthChange = on;
      if (this.session?.drag) this.session.drag.setOptions({ lengthChange: on });
      this.emit("change");
      this.say(on ? "\uAE38\uC774 \uBCC0\uACBD\uC744 \uCF30\uC2B5\uB2C8\uB2E4. \uCD5C\uB300 \uAE38\uC774 \uC548\uC5D0\uC11C \uB298\uACE0 \uC90D\uB2C8\uB2E4" : "\uAE38\uC774 \uBCC0\uACBD\uC744 \uAED0\uC2B5\uB2C8\uB2E4");
    }
    // ── 지금 보이는 모습 ──
    /** 끄는 동안에는 끄는 모습을 돌려준다. */
    placed(object2) {
      return this.session?.object.id === object2.id ? this.session.object : object2;
    }
    /** 오브젝트 좌표의 장면. 고치면 안 된다. */
    scene(object2) {
      if (this.session?.scene && this.session.object.id === object2.id) return this.session.scene;
      const key = this.session?.object.id === object2.id ? this.session.before : object2;
      if (!this.scenes.has(key)) this.scenes.set(key, sceneOf(this.project, key));
      return this.scenes.get(key);
    }
    // ── 끌기 ──
    /** 잠기지 않은 오브젝트면 돌려주고, 아니면 이유를 알린다. */
    grab(id) {
      const found = findObject(this.project, id);
      if (!found) return null;
      this.selection = { kind: "object", id };
      if (!found.object.locked && !found.layer.locked) return found.object;
      this.emit("change");
      this.say("\uC7A0\uAE34 \uC624\uBE0C\uC81D\uD2B8\uC785\uB2C8\uB2E4. \uC7A0\uAE08\uC744 \uBA3C\uC800 \uD478\uC138\uC694", false);
      return null;
    }
    /** @param {Part|Grip} item @param {Point} point 화면 좌표 @param {{tempFixed?:number[], maxSteps?:number, maxMs?:number}} [options] */
    dragStart(item, point, options = {}) {
      if (this.session) this.dragEnd();
      const before = this.grab(item.object);
      if (!before) return false;
      const object2 = { ...before };
      if (item.kind === "object" || item.kind === "handle") {
        this.session = { item, before, object: object2, from: point, scene: null, drag: null };
        this.emit("change");
        return true;
      }
      const scene = sceneOf(this.project, before);
      const drag = new DragSession(scene, { kind: item.kind, id: item.id }, toLocal(before)(point), { editMode: false, lengthChange: this.lengthChange, ...options });
      if (!drag.blocked) this.session = { item, before, object: object2, from: point, scene, drag };
      this.emit("change");
      if (drag.blocked) this.say(drag.blocked, false);
      return !drag.blocked;
    }
    /** @returns {import('../core/solver.js').Result|null} 포즈를 끌 때만 솔버의 결과를 돌려준다 */
    dragMove(point) {
      const { session } = this;
      if (!session) return null;
      const { item, before, object: object2, from } = session;
      let result = null;
      if (session.drag) {
        if (!session.drag.blocked) result = session.drag.move(toLocal(before)(point));
      } else if (item.kind === "object") {
        object2.x = before.x + point.x - from.x;
        object2.y = before.y + point.y - from.y;
      } else {
        const reach2 = (p) => Math.hypot(p.x - before.x, p.y - before.y);
        const angle2 = (p) => Math.atan2(p.y - before.y, p.x - before.x);
        if (item.id === "rotate") object2.rotation = wrapAngle(before.rotation + angle2(point) - angle2(from));
        else object2.scale = clampScale(before.scale * reach2(point) / Math.max(reach2(from), 1));
      }
      this.emit("change");
      return result;
    }
    /** 다른 손가락이 누르는 요소를 임시로 고정한다(INP-09). 같은 오브젝트의 요소만 본다. */
    heldNodes(items, id = this.session?.object.id) {
      const found = findObject(this.project, id);
      if (!found) return [];
      return items.filter((i) => i.object === id && i.kind !== "object" && i.kind !== "handle").flatMap((i) => itemNodes(this.scene(found.object), i));
    }
    holdItems(items) {
      this.session?.drag?.setOptions({ tempFixed: this.heldNodes(items) });
    }
    dragEnd() {
      const { session } = this;
      if (!session) return;
      session.drag?.end();
      this.session = null;
      const { object: object2, before, scene } = session;
      if (scene) {
        if (!this.sameState(scene, before)) this.run((p) => this.store(p, object2, scene));
      } else if (["x", "y", "rotation", "scale"].some((k) => object2[k] !== before[k])) {
        const { x, y, rotation, scale } = object2;
        this.run((p) => setObject(p, object2.id, { x, y, rotation, scale }));
      }
      this.emit("change");
    }
    sameState(scene, before) {
      return JSON.stringify(readState(scene)) === JSON.stringify(readState(sceneOf(this.project, before)));
    }
    /** 기준점이 움직였으면 그만큼 배치를 옮겨, 화면의 모습은 그대로 두고 저장한다(ANI-04). */
    store(p, object2, scene, message = "") {
      const base = scene.baseNode === null ? { x: 0, y: 0 } : getNode(scene, scene.baseNode);
      return setState(p, object2.id, readState(scene), toStage(object2)(base), message);
    }
    /** 노드의 고정이나 슬라이더의 잠금을 바꾼다. @param {Part} item */
    toggleFixed(item) {
      return this.run((p) => {
        const { object: object2 } = findObject(p, item.object);
        const scene = sceneOf(p, object2);
        const outcome = toggleFixed(scene, item.id);
        return outcome.ok ? this.store(p, object2, scene, outcome.message) : refuse(outcome.message);
      });
    }
    // ── 편집 명령 ──
    setProject(patch) {
      return this.run((p) => ({ ...setProject(p, patch), item: this.selection }));
    }
    addLayer() {
      const { selection, project: project2 } = this;
      const above = selection?.kind === "object" ? findObject(project2, selection.id)?.layer.id : selection?.id;
      return this.run((p) => addObjectLayer(p, above));
    }
    addBackground() {
      return this.run(addBackgroundLayer);
    }
    setLayer(id, patch) {
      return this.run((p) => setLayer(p, id, patch));
    }
    setLayerImage(id, data) {
      return this.run((p) => setLayerImage(p, id, data));
    }
    setObject(id, patch) {
      return this.run((p) => setObject(p, id, patch));
    }
    resetPose(id) {
      return this.run((p) => resetPose(p, id));
    }
    duplicate(id) {
      return this.run((p) => duplicateObject(p, id));
    }
    sendToLayer(id, layer) {
      return this.run((p) => sendToLayer(p, id, layer));
    }
    place(source, center) {
      return this.run((p) => placeObject(p, source, center, this.selection));
    }
    removeSource(id) {
      return this.run((p) => ({ ...removeSource(p, id), item: this.selection }));
    }
    addSource(scene, name) {
      return this.run((p) => ({ ...addSource(p, scene, name), item: this.selection }));
    }
    /** 고른 레이어나 오브젝트를 앞(+1)이나 뒤(-1)로 옮긴다. */
    move(item, step2) {
      return this.run((p) => (item.kind === "layer" ? moveLayer : moveObject)(p, item.id, step2));
    }
    remove(item = this.selection) {
      if (!item) return refuse("\uC9C0\uC6B8 \uAC83\uC744 \uACE0\uB974\uC138\uC694");
      return this.run((p) => (item.kind === "layer" ? removeLayer : removeObject)(p, item.id));
    }
    // ── 파일 ──
    /** 다른 프로젝트로 바꾼다. 기록과 선택은 비운다. */
    load(project2) {
      this.session = null;
      this.project = project2;
      this.saved = project2;
      this.selection = null;
      this.history.clear();
      this.emit("change");
    }
    open(text) {
      const result = parseProject(text);
      if (!result.ok) {
        this.say(`\uD30C\uC77C\uC744 \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. ${result.reason}`, false);
        return false;
      }
      this.load(result.project);
      this.say("\uD504\uB85C\uC81D\uD2B8\uB97C \uC5F4\uC5C8\uC2B5\uB2C8\uB2E4");
      return true;
    }
    serialize() {
      return serializeProject(this.project);
    }
    /** 저장한 내용을 지금 프로젝트로 본다. @param {Project} [project] 저장을 시작할 때의 프로젝트 */
    markSaved(project2 = this.project) {
      this.saved = project2;
      this.emit("change");
    }
    get modified() {
      return this.project !== this.saved;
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
    const [first3, second, third] = nodes;
    if (new Set(nodes).size !== 3) return refuse2("\uC11C\uB85C \uB2E4\uB978 \uB178\uB4DC 3\uAC1C\uB97C \uACE8\uB77C\uC57C \uD569\uB2C8\uB2E4");
    const points2 = nodes.map((id2) => getNode(scene, id2));
    if (points2.some((n) => n.internal)) return refuse2("\uB0B4\uBD80 \uB178\uB4DC\uC5D0\uB294 \uADDC\uCE59\uC744 \uAC78 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    const same2 = scene.rules.some((r) => {
      if (r.type !== type) return false;
      const [a, b, c] = r.nodes;
      if (type === "slider") return false;
      return b === second && (a === first3 && c === third || a === third && c === first3);
    });
    if (same2) return refuse2("\uAC19\uC740 \uADDC\uCE59\uC774 \uC774\uBBF8 \uC788\uC2B5\uB2C8\uB2E4");
    if (type === "slider" && scene.rules.some((r) => r.type === "slider" && r.nodes[0] === first3)) {
      return refuse2("\uC774\uBBF8 \uC2AC\uB77C\uC774\uB354\uC778 \uB178\uB4DC\uC785\uB2C8\uB2E4");
    }
    if (type === "slider" ? gap(points2[1], points2[2]) < 1e-6 : gap(points2[0], points2[1]) < 1e-6 || gap(points2[1], points2[2]) < 1e-6) {
      return refuse2("\uACB9\uCE5C \uB178\uB4DC\uC5D0\uB294 \uADDC\uCE59\uC744 \uAC78 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    }
    if (type === "ratio" && !(findLink(scene, first3, second) && findLink(scene, second, third))) {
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
    const rule = { id, type, nodes: [first3, second, third], value: 0, locked: false };
    scene.rules.push(rule);
    rule.value = ruleValues(scene, new Map(scene.nodes.map((n) => [n.id, n]))).get(id);
    rule.locked = locked;
    return { ok: true, reason: "", id };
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
  function truss() {
    const s = createScene("\uC0BC\uAC01\uD615 3\uAC1C \uD2B8\uB7EC\uC2A4");
    const a = addNode(s, -90, 40);
    const b = addNode(s, 0, 40);
    const c = addNode(s, 90, 40);
    const d = addNode(s, -45, -38);
    const e = addNode(s, 45, -38);
    for (const [p, q] of [[a, b], [b, c], [d, e], [a, d], [d, b], [b, e], [e, c]]) addLink(s, p, q, { width: 7 });
    for (const f of [[a, b, d], [d, b, e], [b, c, e]]) addFace(s, f);
    return { scene: s, names: { a, b, c, d, e }, ids: {} };
  }
  function polygon(count = 6) {
    const s = createScene("\uB2E4\uAC01\uD615 \uD3D0\uACE1\uC120");
    const nodes = [];
    for (let i = 0; i < count; i++) {
      const t = Math.PI * 2 * i / count - Math.PI / 2;
      nodes.push(addNode(s, 75 * Math.cos(t), 75 * Math.sin(t)));
    }
    nodes.forEach((n, i) => addLink(s, n, nodes[(i + 1) % count], { width: 7 }));
    addFace(s, nodes, { opacity: 0.25 });
    return { scene: s, names: Object.fromEntries(nodes.map((n, i) => [`p${i + 1}`, n])), ids: {} };
  }
  var MODELS = [
    { key: "stickman", label: "\uC2A4\uD2F1\uB9E8", make: stickman },
    { key: "truss", label: "\uD2B8\uB7EC\uC2A4", make: truss },
    { key: "polygon", label: "\uD3D0\uACE1\uC120", make: () => polygon(6) }
  ];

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

  // src/ui/fields.js
  var show = (n) => String(Math.round(n * 100) / 100);
  function fields(add) {
    const field = (label, input) => h("label", { class: "field" }, h("span", {}, label), input);
    const number2 = (label, get, set, { min, max, step: step2 = 1, unit = "px" } = {}) => {
      const input = h("input", { type: "number", step: "any", min, max, id: `p-${label.replace(/\s/g, "")}`, autocomplete: "off" });
      const sync = (force = false) => {
        if (force || document.activeElement !== input) input.value = show(get());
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
    const color2 = (label, get, set) => {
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
    return { field, number: number2, color: color2, toggle, text };
  }

  // src/ui/anim-panels.js
  var DEG = 180 / Math.PI;
  var same = (a, b) => a?.kind === b?.kind && a?.id === b?.id;
  var whenChanged = (draw) => {
    let drawn = "";
    return (data) => {
      const key = JSON.stringify(data);
      if (key === drawn) return;
      drawn = key;
      draw(data);
    };
  };
  function libraryList(box, animator2, place) {
    const draw = whenChanged((rows2) => box.replaceChildren(...rows2.map(({ id, name }) => h(
      "li",
      {},
      h("button", { type: "button", class: "row", onclick: () => place(id) }, icon("object"), h("span", {}, name)),
      h("button", { type: "button", class: "drop", "aria-label": `${name} \uB77C\uC774\uBE0C\uB7EC\uB9AC\uC5D0\uC11C \uBE7C\uAE30`, title: "\uB77C\uC774\uBE0C\uB7EC\uB9AC\uC5D0\uC11C \uBE7C\uAE30", onclick: () => animator2.removeSource(id) }, "\xD7")
    ))));
    return () => draw(animator2.project.library.map(({ id, name }) => ({ id, name })));
  }
  function layerList(box, animator2) {
    const mini = (label, name, act, pressed = null) => h("button", {
      type: "button",
      class: "mini",
      "aria-label": label,
      title: label,
      onclick: act,
      "aria-pressed": pressed === null ? null : String(pressed)
    }, icon(name));
    const draw = whenChanged(({ rows: rows2, selection }) => {
      const top = box.scrollTop;
      box.replaceChildren(...rows2.map((r) => {
        const item = { kind: r.kind, id: r.id };
        const set = (patch) => r.kind === "layer" ? animator2.setLayer(r.id, patch) : animator2.setObject(r.id, patch);
        return h(
          "li",
          { class: r.kind, "data-off": String(!r.visible) },
          h(
            "button",
            { type: "button", class: "row", "aria-pressed": String(same(item, selection)), onclick: () => animator2.select(item) },
            icon(r.icon),
            h("span", {}, r.name),
            h("small", {}, r.note)
          ),
          mini(`${r.name} ${r.visible ? "\uC228\uAE30\uAE30" : "\uBCF4\uC774\uAE30"}`, r.visible ? "eye" : "hidden", () => set({ visible: !r.visible }), !r.visible),
          mini(`${r.name} ${r.locked ? "\uC7A0\uAE08 \uD480\uAE30" : "\uC7A0\uADF8\uAE30"}`, r.locked ? "lock" : "unlock", () => set({ locked: !r.locked }), r.locked),
          mini(`${r.name} \uC55E\uC73C\uB85C`, "up", () => animator2.move(item, 1)),
          mini(`${r.name} \uB4A4\uB85C`, "down", () => animator2.move(item, -1))
        );
      }));
      if (!rows2.length) box.replaceChildren(h("li", { class: "empty" }, "\uB77C\uC774\uBE0C\uB7EC\uB9AC\uC758 \uC624\uBE0C\uC81D\uD2B8\uB97C \uB204\uB974\uBA74 \uB808\uC774\uC5B4\uAC00 \uC0DD\uAE41\uB2C8\uB2E4"));
      box.scrollTop = top;
      box.querySelector("[class=row][aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
    });
    return () => {
      const { project: project2, selection } = animator2;
      const pick = ({ id, name, visible, locked }) => ({ id, name, visible, locked });
      draw({
        selection,
        rows: [...project2.layers].reverse().flatMap((l) => [
          {
            kind: "layer",
            ...pick(l),
            icon: l.kind === "background" ? "image" : "layer",
            note: [l.kind === "object" && `\uC624\uBE0C\uC81D\uD2B8 ${l.objects.length}\uAC1C`, l.opacity < 1 && `\uBD88\uD22C\uBA85\uB3C4 ${Math.round(l.opacity * 100)}%`].filter(Boolean).join(", ")
          },
          ...l.kind === "object" ? [...l.objects].reverse().map((o) => ({ kind: "object", ...pick(o), icon: "object", note: "" })) : []
        ])
      });
    };
  }
  function animatorProperties(box, animator2, chooseImage) {
    let drawn = "";
    let syncs = [];
    const add = (sync) => syncs.push(sync);
    const { field, number: number2, color: color2, toggle, text } = fields(add);
    const name = (get, set) => {
      const input = h("input", { type: "text", id: "p-name", maxlength: 100, autocomplete: "off", onchange: () => set(input.value) });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") input.blur();
      });
      add(() => {
        if (document.activeElement !== input) input.value = get();
      });
      return field("\uC774\uB984", input);
    };
    const choice2 = (label, options, get, set) => {
      const select = h(
        "select",
        { id: `p-${label}`, onchange: () => {
          set(select.value);
          select.value = String(get());
        } },
        ...options.map(([value, title]) => h("option", { value }, title))
      );
      add(() => {
        select.value = String(get());
      });
      return field(label, select);
    };
    const button = (label, act, danger = false) => h("button", { type: "button", class: danger ? "danger" : null, onclick: act }, label);
    const project2 = () => [
      h("h3", {}, "\uD504\uB85C\uC81D\uD2B8"),
      name(() => animator2.project.name, (v) => animator2.setProject({ name: v })),
      number2("\uAC00\uB85C", () => animator2.project.width, (v) => animator2.setProject({ width: v })),
      number2("\uC138\uB85C", () => animator2.project.height, (v) => animator2.setProject({ height: v })),
      color2("\uBC14\uD0D5\uC0C9", () => animator2.project.color, (v) => animator2.setProject({ color: v })),
      h("p", { class: "note" }, "\uC624\uBE0C\uC81D\uD2B8\uB098 \uB808\uC774\uC5B4\uB97C \uB204\uB974\uBA74 \uADF8 \uC18D\uC131\uC774 \uBCF4\uC785\uB2C8\uB2E4.")
    ];
    const layer = (id) => {
      const find = () => findLayer(animator2.project, id);
      const set = (patch) => animator2.setLayer(id, patch);
      const background = find().kind === "background";
      return [
        h("h3", {}, background ? "\uBC30\uACBD \uB808\uC774\uC5B4" : "\uC624\uBE0C\uC81D\uD2B8 \uB808\uC774\uC5B4"),
        name(() => find().name, (v) => set({ name: v })),
        number2("\uBD88\uD22C\uBA85\uB3C4", () => find().opacity * 100, (v) => set({ opacity: v / 100 }), { min: 0, max: 100, step: 5, unit: "%" }),
        ...background ? [
          toggle("\uC0C9 \uCC44\uC6B0\uAE30", () => find().color !== "", () => set({ color: find().color ? "" : "#cfe3f5" })),
          ...find().color ? [color2("\uC0C9", () => find().color || "#cfe3f5", (v) => set({ color: v }))] : [],
          button(find().image === null ? "\uC774\uBBF8\uC9C0 \uB123\uAE30" : "\uC774\uBBF8\uC9C0 \uBC14\uAFB8\uAE30", () => chooseImage(id)),
          ...find().image === null ? [] : [
            choice2("\uB9DE\uCDA4", [["cover", "\uAF49 \uCC44\uC6B0\uAE30"], ["contain", "\uC804\uBD80 \uBCF4\uC774\uAE30"], ["stretch", "\uB298\uC774\uAE30"]], () => find().fit, (v) => set({ fit: v })),
            button("\uC774\uBBF8\uC9C0 \uBE7C\uAE30", () => animator2.setLayerImage(id, null))
          ]
        ] : [],
        button("\uB808\uC774\uC5B4 \uC9C0\uC6B0\uAE30", () => animator2.remove({ kind: "layer", id }), true)
      ];
    };
    const object2 = (id) => {
      const find = () => animator2.placed(findObject(animator2.project, id).object);
      const set = (patch) => animator2.setObject(id, patch);
      const layers = animator2.project.layers.filter((l) => l.kind === "object");
      return [
        h("h3", {}, "\uC624\uBE0C\uC81D\uD2B8"),
        name(() => find().name, (v) => set({ name: v })),
        number2("X", () => find().x, (v) => set({ x: v })),
        number2("Y", () => find().y, (v) => set({ y: v })),
        number2("\uD68C\uC804", () => find().rotation * DEG, (v) => set({ rotation: v / DEG }), { unit: "\xB0" }),
        number2("\uD06C\uAE30", () => find().scale * 100, (v) => set({ scale: v / 100 }), { min: 10, max: 1e3, step: 5, unit: "%" }),
        toggle("\uC88C\uC6B0 \uBC18\uC804", () => find().flip, () => set({ flip: !find().flip })),
        choice2("\uB808\uC774\uC5B4", layers.map((l) => [l.id, l.name]), () => findObject(animator2.project, id).layer.id, (v) => animator2.sendToLayer(id, Number(v))),
        button("\uBCF5\uC81C", () => animator2.duplicate(id)),
        button("\uC6D0\uB798 \uD3EC\uC988\uB85C", () => animator2.resetPose(id)),
        button("\uC624\uBE0C\uC81D\uD2B8 \uC9C0\uC6B0\uAE30", () => animator2.remove({ kind: "object", id }), true),
        text(() => `\uC6D0\uBCF8: ${findSource(animator2.project, find().source).name}. X\uC640 Y\uB294 \uAE30\uC900\uC810\uC758 \uC704\uCE58\uC785\uB2C8\uB2E4.`)
      ];
    };
    return () => {
      const { selection, project: p } = animator2;
      const chosen = selection?.kind === "layer" ? findLayer(p, selection.id) : null;
      const key = JSON.stringify([
        selection,
        chosen?.kind === "background" && [chosen.image !== null, chosen.color !== ""],
        selection?.kind === "object" && p.layers.filter((l) => l.kind === "object").map((l) => [l.id, l.name])
      ]);
      if (key !== drawn) {
        drawn = key;
        syncs = [];
        box.replaceChildren(...selection === null ? project2() : selection.kind === "layer" ? layer(selection.id) : object2(selection.id));
      }
      for (const sync of syncs) sync();
    };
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
  function keepAcrossReload(read3, restore) {
    const hot = window.claude?.hot;
    hot?.snapshot?.(() => ({ object: read3() }));
    if (hot?.ready) hot.ready((data) => {
      if (typeof data?.object === "string") restore(data.object);
    });
    else if (typeof hot?.data?.object === "string") restore(hot.data.object);
  }
  async function readPicture(file, side) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const ratio = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      return file.type === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.88) : canvas.toDataURL("image/webp", 0.92);
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function autosaver(name) {
    const store = (mode, act) => new Promise((resolve) => {
      try {
        const request = indexedDB.open(name, 1);
        request.onupgradeneeded = () => request.result.createObjectStore("drafts");
        request.onerror = () => resolve(null);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction("drafts", mode);
          const job = act(tx.objectStore("drafts"));
          tx.oncomplete = () => {
            db.close();
            resolve(job.result ?? true);
          };
          tx.onerror = tx.onabort = () => {
            db.close();
            resolve(null);
          };
        };
      } catch {
        resolve(null);
      }
    });
    return {
      /** @returns {Promise<boolean>} */
      save: async (draft) => await store("readwrite", (s) => s.put(draft, "last")) !== null,
      load: async () => {
        const draft = await store("readonly", (s) => s.get("last"));
        return typeof draft?.text === "string" ? draft : null;
      }
    };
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
    draw(scene, { selection = null, active = null, pull: pull2 = null, picks = [], marked = [], candidate = null, base = true } = {}) {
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
      this.drawNodes(scene, at, isChosen, picks, candidate);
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
    drawNodes(scene, at, isChosen, picks = [], candidate = null) {
      const { colors } = this;
      const sliders = new Map(scene.rules.filter((r) => r.type === "slider").map((r) => [r.nodes[0], r]));
      for (const n of scene.nodes) {
        if (n.internal) continue;
        const slider = sliders.get(n.id);
        const color2 = n.fixed || slider?.locked ? colors.fixed : colors.accent;
        const strong = isChosen("node", n.id) || picks.includes(n.id);
        this.drawNode(at.get(n.id), color2, strong ? 8 : 6, color2 === colors.fixed || strong ? color2 : colors.ground);
        if (slider) this.ring(at.get(n.id), 12, color2);
        if (n.id === candidate) this.ring(at.get(n.id), 17, colors.accent, 3);
      }
    }
    drawNode(p, color2, radius, fill) {
      const { ctx } = this;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color2;
      ctx.stroke();
    }
    ring(p, radius, color2, width = 2) {
      const { ctx } = this;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.lineWidth = width;
      ctx.strokeStyle = color2;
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

  // src/view/stage-view.js
  var insideBox = (p, box) => box.every((a, i) => {
    const b = box[(i + 1) % 4];
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= 0;
  });
  var StageView = class extends View {
    /** @param {HTMLCanvasElement} canvas @param {() => void} onImage 이미지를 다 읽었을 때 부른다 */
    constructor(canvas, onImage) {
      super(canvas);
      this.onImage = onImage;
      this.pictures = /* @__PURE__ */ new Map();
      this.buffer = document.createElement("canvas");
      this.outside = "rgb(20 26 34 / .72)";
    }
    /** 프로젝트 화면 전체가 보이게 맞춘다. */
    fitStage({ width, height }) {
      this.fit({ nodes: [{ x: 0, y: 0 }, { x: width, y: height }] }, 0.94);
    }
    // ── 집기 ──
    /** 앞에서 뒤 순서로, 보이고 잠기지 않은 오브젝트. 고른 오브젝트는 맨 먼저 본다. */
    reachable(animator2) {
      const { layers } = animator2.project;
      const list2 = layers.flatMap((l) => l.kind === "object" && l.visible && !l.locked ? l.objects : []).filter((o) => o.visible && !o.locked).reverse();
      const chosen = list2.find((o) => animator2.selection?.kind === "object" && o.id === animator2.selection.id);
      return chosen ? [chosen, ...list2.filter((o) => o !== chosen)] : list2;
    }
    /** @param {Animator} animator @param {{x:number,y:number}} p 캔버스 좌표 */
    pickPart(animator2, p, touch) {
      const objects = this.reachable(animator2);
      const place = animator2.mode === "place";
      const chosen = animator2.selection?.kind === "object" ? objects.find((o) => o.id === animator2.selection.id) : null;
      if (place && chosen) {
        const reach2 = touch ? ANIM.handleTouch : ANIM.handleMouse;
        const handles = this.handles(animator2, chosen);
        const near = ["rotate", "scale"].map((id) => ({ id, d: gap(handles[id], p) })).sort((a, b) => a.d - b.d)[0];
        if (near.d <= reach2) return { kind: "handle", id: near.id, object: chosen.id };
      }
      for (const object2 of objects) {
        const part = this.pick(stageScene(animator2.scene(object2), object2), p, touch);
        if (part) return place ? { kind: "object", id: object2.id, object: object2.id } : { ...part, object: object2.id };
      }
      if (place && chosen && insideBox(p, this.turned(this.handles(animator2, chosen).box, chosen))) {
        return { kind: "object", id: chosen.id, object: chosen.id };
      }
      return null;
    }
    /** 좌우 반전하면 꼭짓점의 도는 방향이 바뀌므로 시계 방향으로 맞춘다. */
    turned(box, object2) {
      return object2.flip ? [...box].reverse() : box;
    }
    /** 배치 손잡이의 캔버스 좌표. 크기 손잡이는 기준점에서 가장 먼 꼭짓점에 둔다. */
    handles(animator2, object2) {
      const corners = boxOf(animator2.scene(object2), object2).map((p) => this.toScreen(p));
      const middle = { x: (corners[0].x + corners[2].x) / 2, y: (corners[0].y + corners[2].y) / 2 };
      const across = [Math.cos(object2.rotation), Math.sin(object2.rotation)];
      const down = [-across[1], across[0]];
      const half = (v) => Math.max(...corners.map((c) => Math.abs((c.x - middle.x) * v[0] + (c.y - middle.y) * v[1]))) + ANIM.boxMargin;
      const [w, t] = [half(across), half(down)];
      const at = (a, b) => ({ x: middle.x + across[0] * a + down[0] * b, y: middle.y + across[1] * a + down[1] * b });
      const sides = object2.flip ? [1, -1] : [-1, 1];
      const box = [at(sides[0] * w, -t), at(sides[1] * w, -t), at(sides[1] * w, t), at(sides[0] * w, t)];
      const base = this.toScreen(object2);
      const scale = [...box].sort((a, b) => gap(b, base) - gap(a, base))[0];
      return { box, top: at(0, -t), rotate: at(0, -t - ANIM.rotateArm), scale };
    }
    // ── 그리기 ──
    /** @param {Animator} animator @param {{pull?:{x:number,y:number}|null, overlay?:boolean}} [options] overlay는 편집용 표시 */
    drawStage(animator2, { pull: pull2 = null, overlay = true } = {}) {
      const { ctx } = this;
      const { project: project2, selection, session, mode } = animator2;
      const a = this.toScreen({ x: 0, y: 0 });
      const [w, h2] = [project2.width * this.scale, project2.height * this.scale];
      ctx.fillStyle = project2.color;
      ctx.fillRect(0, 0, this.width, this.height);
      for (const layer2 of project2.layers) {
        if (!layer2.visible || layer2.opacity === 0) continue;
        if (layer2.kind === "background") this.drawBackground(project2, layer2, a, w, h2);
        else if (layer2.objects.some((o) => o.visible)) this.faded(layer2.opacity, () => this.drawObjects(animator2, layer2.objects));
      }
      ctx.beginPath();
      ctx.rect(0, 0, this.width, this.height);
      ctx.rect(a.x, a.y, w, h2);
      ctx.fillStyle = this.outside;
      ctx.fill("evenodd");
      if (!overlay || selection?.kind !== "object") return;
      const { object: saved, layer } = findObject(project2, selection.id);
      const object2 = animator2.placed(saved);
      if (!object2.visible || !layer.visible) return;
      if (mode === "place") {
        this.drawHandles(animator2, object2);
        return;
      }
      const scene = stageScene(animator2.scene(object2), object2);
      const at = new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)]));
      const active = session?.drag ? session.item : null;
      for (const r of scene.rules) this.drawRule(r, at, false);
      if (active?.kind === "node" && pull2) this.drawPull(at.get(active.id), pull2);
      if (scene.baseNode !== null) this.drawBase(at.get(scene.baseNode));
      this.drawNodes(scene, at, (kind, id) => active?.kind === kind && active.id === id);
    }
    drawObjects(animator2, objects) {
      for (const saved of objects) {
        if (!saved.visible) continue;
        const object2 = animator2.placed(saved);
        const scene = stageScene(animator2.scene(object2), object2);
        this.drawShapes(scene, new Map(scene.nodes.map((n) => [n.id, this.toScreen(n)])));
      }
    }
    /** 겹친 부분이 진해지지 않게, 레이어를 따로 그린 뒤 한꺼번에 비치게 한다. */
    faded(opacity, draw) {
      if (opacity === 1) {
        draw();
        return;
      }
      const { ctx, buffer, canvas } = this;
      if (buffer.width !== canvas.width || buffer.height !== canvas.height) Object.assign(buffer, { width: canvas.width, height: canvas.height });
      const layer = buffer.getContext("2d");
      layer.setTransform(1, 0, 0, 1, 0, 0);
      layer.clearRect(0, 0, buffer.width, buffer.height);
      layer.setTransform(ctx.getTransform());
      this.ctx = layer;
      draw();
      this.ctx = ctx;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = opacity;
      ctx.drawImage(buffer, 0, 0);
      ctx.restore();
    }
    drawBackground(project2, layer, a, w, h2) {
      const { ctx } = this;
      ctx.save();
      ctx.beginPath();
      ctx.rect(a.x, a.y, w, h2);
      ctx.clip();
      ctx.globalAlpha = layer.opacity;
      if (layer.color) {
        ctx.fillStyle = layer.color;
        ctx.fillRect(a.x, a.y, w, h2);
      }
      const picture = layer.image === null ? null : this.picture(project2.images.find((i) => i.id === layer.image).data);
      if (picture) {
        const [iw, ih] = [picture.naturalWidth, picture.naturalHeight];
        const ratio = layer.fit === "cover" ? Math.max(w / iw, h2 / ih) : Math.min(w / iw, h2 / ih);
        const [pw, ph] = layer.fit === "stretch" ? [w, h2] : [iw * ratio, ih * ratio];
        ctx.drawImage(picture, a.x + (w - pw) / 2, a.y + (h2 - ph) / 2, pw, ph);
      }
      ctx.restore();
    }
    /** 다 읽은 이미지. 아직이면 null이고, 읽은 뒤에 다시 그리게 한다. */
    picture(data) {
      let image = this.pictures.get(data);
      if (!image) {
        image = new Image();
        image.onload = this.onImage;
        image.src = data;
        this.pictures.set(data, image);
      }
      return image.complete && image.naturalWidth ? image : null;
    }
    drawHandles(animator2, object2) {
      const { ctx, colors } = this;
      const { box, top, rotate, scale } = this.handles(animator2, object2);
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      box.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.closePath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(rotate.x, rotate.y);
      ctx.stroke();
      this.drawBase(this.toScreen(object2));
      this.drawNode(rotate, colors.accent, 9, colors.ground);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(scale.x - 9, scale.y - 9, 18, 18);
      ctx.fillStyle = colors.ground;
      ctx.fillRect(scale.x - 5, scale.y - 5, 10, 10);
    }
  };

  // src/animator-main.js
  var VERSION2 = "0.1";
  var $ = (id) => document.getElementById(id);
  var HINT = "\uAD00\uC808\uC744 \uB04C\uC5B4 \uD3EC\uC988\uB97C \uBC14\uAFB8\uC138\uC694. [\uBC30\uCE58]\uB97C \uCF1C\uBA74 \uD1B5\uC9F8\uB85C \uC62E\uAE30\uACE0 \uB3CC\uB9B4 \uC218 \uC788\uC2B5\uB2C8\uB2E4";
  function starter() {
    const project2 = createProject();
    const ids = MODELS.map((m) => addSource(project2, m.make().scene, m.label).id);
    placeObject(project2, ids[0], { x: project2.width / 2, y: project2.height / 2 });
    return project2;
  }
  var animator = new Animator(starter());
  var view = new StageView($("stage"), () => {
    dirty = true;
  });
  var drafts = autosaver("stman3-animator");
  var pull = null;
  var working = false;
  var dirty = true;
  var lengthButton = false;
  var altKey = false;
  var imageLayer = null;
  var timer = 0;
  var drafted = animator.project;
  var wide = matchMedia("(min-width: 900px)");
  var open = { left: wide.matches, right: wide.matches, bottom: true };
  var updateLibrary = libraryList($("library"), animator, (id) => {
    animator.place(id, view.toScene(view.middle));
    if (!wide.matches) closeSides();
  });
  var updateLayers = layerList($("layers"), animator);
  var updateProperties = animatorProperties($("properties"), animator, (id) => {
    imageLayer = id;
    $("image-file").click();
  });
  function refresh() {
    dirty = true;
    if (open.right) updateProperties();
    if (animator.session) return;
    const { project: project2, history, mode } = animator;
    const press = (id, on) => $(id).setAttribute("aria-pressed", String(on));
    press("pose", mode === "pose");
    press("place", mode === "place");
    press("length", animator.lengthChange);
    $("length").disabled = mode !== "pose";
    $("undo").disabled = !history.canUndo;
    $("redo").disabled = !history.canRedo;
    $("save").dataset.ready = String(animator.modified);
    $("library-count").textContent = `${project2.library.length}\uAC1C`;
    $("counts").textContent = `\uB808\uC774\uC5B4 ${project2.layers.length}, \uC624\uBE0C\uC81D\uD2B8 ${allObjects(project2).length}`;
    updateLibrary();
    updateLayers();
    if (project2 !== drafted) {
      clearTimeout(timer);
      timer = setTimeout(keepDraft, ANIM.autosaveMs);
    }
  }
  function keepDraft() {
    clearTimeout(timer);
    const { project: project2 } = animator;
    if (project2 === drafted) return;
    drafted = project2;
    drafts.save({ text: animator.serialize(), modified: animator.modified });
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
      view.drawStage(animator, { pull: animator.session ? pull : null });
    }
    requestAnimationFrame(frame);
  }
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
  listen($("stage"), {
    pick: (p, touch) => view.pickPart(animator, p, touch),
    tap(item) {
      if (item?.kind !== "handle") animator.select(item ? { kind: "object", id: item.object } : null);
    },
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
    }
  });
  function mayDiscard(action) {
    if (!animator.modified) return Promise.resolve(true);
    const dialog = $("confirm");
    $("confirm-text").textContent = `\uC800\uC7A5\uD558\uC9C0 \uC54A\uC740 \uBCC0\uACBD\uC774 \uC788\uC2B5\uB2C8\uB2E4. ${action} \uC9C0\uAE08 \uD504\uB85C\uC81D\uD2B8\uB294 \uC0AC\uB77C\uC9D1\uB2C8\uB2E4.`;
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
    const { project: project2 } = animator;
    const good = await saveFile(fileName(project2.name, "\uC560\uB2C8\uBA54\uC774\uC158"), animator.serialize());
    if (good) {
      animator.markSaved(project2);
      drafts.save({ text: animator.serialize(), modified: animator.modified });
    }
    say(good ? "\uD30C\uC77C\uB85C \uC800\uC7A5\uD588\uC2B5\uB2C8\uB2E4." : "\uC800\uC7A5\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.", good);
    return good;
  }
  function onFile(id, act) {
    $(id).addEventListener("change", async () => {
      const [file] = $(id).files;
      $(id).value = "";
      if (file) await act(file);
    });
  }
  onFile("file", async (file) => {
    if (animator.open(await file.text())) fit();
  });
  onFile("object-file", async (file) => {
    const result = parse(await file.text());
    if (result.ok) animator.addSource(result.scene, result.scene.name || file.name.replace(/\.json$/i, ""));
    else say(`\uD30C\uC77C\uC744 \uC5F4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. ${result.reason}.`, false);
  });
  onFile("image-file", async (file) => {
    const data = await readPicture(file, ANIM.imageSide);
    if (data === null) say("\uC774\uBBF8\uC9C0\uB97C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.", false);
    else animator.setLayerImage(imageLayer, data);
  });
  addEventListener("beforeunload", (e) => {
    if (animator.modified) e.preventDefault();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !animator.session) keepDraft();
  });
  var click = (id, act) => $(id).addEventListener("click", act);
  function setLength() {
    animator.setLengthChange(lengthButton || altKey);
    working = Boolean(animator.session && pull);
  }
  click("new", async () => {
    if (!await mayDiscard("\uC0C8\uB85C \uB9CC\uB4E4\uBA74")) return;
    animator.load(starter());
    fit();
    say(`\uC0C8 \uD504\uB85C\uC81D\uD2B8\uC785\uB2C8\uB2E4. ${HINT}.`);
  });
  click("open", async () => {
    if (await mayDiscard("\uB2E4\uB978 \uD30C\uC77C\uC744 \uC5F4\uBA74")) $("file").click();
  });
  click("save", save);
  click("import", () => $("object-file").click());
  click("undo", () => animator.undo());
  click("redo", () => animator.redo());
  click("zoomout", () => {
    view.zoomAt(view.middle, 1 / ZOOM.button);
    dirty = true;
  });
  click("zoomin", () => {
    view.zoomAt(view.middle, ZOOM.button);
    dirty = true;
  });
  click("zoom", () => {
    view.zoomTo(1);
    dirty = true;
  });
  click("fit", fit);
  click("pose", () => animator.setMode("pose"));
  click("place", () => animator.setMode("place"));
  click("length", () => {
    lengthButton = !lengthButton;
    setLength();
  });
  click("add-layer", () => animator.addLayer());
  click("add-background", () => animator.addBackground());
  for (const b of document.querySelectorAll("[data-icon]")) b.prepend(icon(b.dataset.icon));
  function drawPanels() {
    for (const side of Object.keys(open)) {
      $(side).hidden = !open[side];
      $(`toggle-${side}`).setAttribute("aria-pressed", String(open[side]));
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
      const next2 = !open[side];
      if (!wide.matches && side !== "bottom") {
        open.left = false;
        open.right = false;
      }
      open[side] = next2;
      drawPanels();
    });
  }
  wide.addEventListener("change", () => {
    open.left = wide.matches;
    open.right = wide.matches;
    drawPanels();
  });
  var typing = (e) => e.target.closest?.("input, textarea, select, dialog");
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
    const { selection } = animator;
    if (command && key === "z") {
      e.preventDefault();
      if (e.shiftKey) animator.redo();
      else animator.undo();
    } else if (command && key === "y") {
      e.preventDefault();
      animator.redo();
    } else if (command && key === "d") {
      e.preventDefault();
      if (selection?.kind === "object") animator.duplicate(selection.id);
    } else if (!command && (e.key === "Delete" || e.key === "Backspace")) {
      e.preventDefault();
      if (selection) animator.remove();
    } else if (e.key === "Escape") {
      animator.select(null);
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
  var css = getComputedStyle($("stage"));
  for (const key of ["ground", "accent", "fixed", "rule"]) view.colors[key] = css.getPropertyValue(`--stage-${key}`).trim();
  animator.on("change", refresh);
  animator.on("message", ({ text, ok }) => say(text, ok));
  var fitted = false;
  new ResizeObserver(() => {
    view.resize();
    if (!fitted && view.width) {
      fitted = true;
      fit();
    }
    dirty = true;
  }).observe($("stage"));
  $("version").textContent = `\uBC84\uC804 ${VERSION2}`;
  drawPanels();
  say(`${HINT}.`);
  function resume({ text, modified }, message) {
    if (!animator.open(text)) return;
    drafted = animator.project;
    if (modified) animator.markSaved(null);
    fit();
    say(message);
  }
  var resumed = false;
  keepAcrossReload(() => JSON.stringify({ text: animator.serialize(), modified: animator.modified }), (data) => {
    resumed = true;
    resume(JSON.parse(data), "\uC0C8 \uD310\uC5D0\uC11C \uC774\uC5B4 \uAC11\uB2C8\uB2E4.");
  });
  var first2 = animator.project;
  drafts.load().then((draft) => {
    if (draft && !resumed && animator.project === first2 && !animator.session) resume(draft, "\uC790\uB3D9 \uC800\uC7A5\uD55C \uD504\uB85C\uC81D\uD2B8\uB97C \uC774\uC5B4 \uC5FD\uB2C8\uB2E4.");
  });
  requestAnimationFrame(frame);
})();
