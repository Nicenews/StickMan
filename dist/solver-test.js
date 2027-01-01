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
  function cloneScene(scene2) {
    return JSON.parse(JSON.stringify(scene2));
  }
  function getNode(scene2, id) {
    const node2 = scene2.nodes.find((n) => n.id === id);
    if (!node2) throw new Error(`\uB178\uB4DC ${id}\uC774(\uAC00) \uC5C6\uC2B5\uB2C8\uB2E4`);
    return node2;
  }
  var LISTS = { node: "nodes", link: "links", circle: "circles", face: "faces", rule: "rules" };
  var listOf = (scene2, kind) => scene2[LISTS[kind]];
  function findLink(scene2, a, b) {
    return scene2.links.find((l) => l.a === a && l.b === b || l.a === b && l.b === a) ?? null;
  }
  var topZ = (scene2) => Math.max(0, ...scene2.links.map((l) => l.z), ...scene2.circles.map((c) => c.z), ...scene2.faces.map((f) => f.z)) + 1;
  function addNode(scene2, x, y, { fixed = false, internal = false } = {}) {
    const id = scene2.nextId++;
    scene2.nodes.push({ id, x, y, fixed, internal });
    if (scene2.baseNode === null && !internal) scene2.baseNode = id;
    return id;
  }
  function addLink(scene2, a, b, { color = "#1d2733", width = 6, maxLength = 0 } = {}) {
    const p = getNode(scene2, a);
    const q = getNode(scene2, b);
    const length2 = Math.hypot(q.x - p.x, q.y - p.y);
    const id = scene2.nextId++;
    scene2.links.push({ id, a, b, length: length2, maxLength: Math.max(length2, maxLength), color, width, z: topZ(scene2) });
    return id;
  }
  function addCircle(scene2, kind, cx, cy, {
    width = 50,
    height = 50,
    bottomNode = null,
    fill = "#1d2733",
    filled = true,
    stroke = "#1d2733",
    strokeWidth = 0
  } = {}) {
    const sideInternal = kind === "circle2";
    const top = addNode(scene2, cx, cy - height / 2);
    const bottom = bottomNode ?? addNode(scene2, cx, cy + height / 2);
    const left = addNode(scene2, cx - width / 2, cy, { internal: sideInternal });
    const right = addNode(scene2, cx + width / 2, cy, { internal: sideInternal });
    const center = addNode(scene2, cx, cy, { internal: true });
    const id = scene2.nextId++;
    scene2.circles.push({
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
      z: topZ(scene2)
    });
    return id;
  }
  function addFace(scene2, nodes, { color = "#7fb2e5", opacity = 0.35, z = 0 } = {}) {
    if (new Set(nodes).size < 3) throw new Error("\uBA74\uC5D0\uB294 \uC11C\uB85C \uB2E4\uB978 \uB178\uB4DC\uAC00 3\uAC1C \uC774\uC0C1 \uD544\uC694\uD569\uB2C8\uB2E4");
    const id = scene2.nextId++;
    scene2.faces.push({ id, nodes: [...nodes], color, opacity, z });
    return id;
  }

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
  function distanceRow(out, x, a, b, target2, compliance) {
    const dx = x[2 * b] - x[2 * a];
    const dy = x[2 * b + 1] - x[2 * a + 1];
    const d = length(dx, dy);
    const ux = d > 1e-9 ? dx / d : 1;
    const uy = d > 1e-9 ? dy / d : 0;
    out.row(d - target2, compliance);
    out.term(a, -ux, -uy);
    out.term(b, ux, uy);
  }
  function distance(a, b, target2, compliance) {
    return { nodes: [a, b], emit: (x, out) => distanceRow(out, x, a, b, target2, compliance) };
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
  function angle(a, v, c, target2, scale, compliance) {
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
          scale * wrap(signedAngle(x, a, v, c) - target2),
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

  // src/core/problem.js
  var { compliance: COMP, minLength: MIN } = SOLVER;
  function itemNodes(scene2, item) {
    if (item.kind === "link") {
      const link = scene2.links.find((l) => l.id === item.id);
      return link ? [link.a, link.b] : [];
    }
    if (item.kind === "face") return scene2.faces.find((f) => f.id === item.id)?.nodes ?? [];
    if (item.kind === "circle") {
      const c = scene2.circles.find((k) => k.id === item.id);
      return c ? [c.top, c.bottom, c.left, c.right, c.center] : [];
    }
    if (item.kind === "nodes") return item.nodes;
    return scene2.nodes.some((n) => n.id === item.id) ? [item.id] : [];
  }
  function whyNotDraggable(scene2, item, tempFixed = []) {
    const isFixed = (id) => tempFixed.includes(id) || scene2.nodes.some((n) => n.id === id && n.fixed);
    if (item.kind === "link") {
      const link = scene2.links.find((l) => l.id === item.id);
      if (!link) return "\uB9C1\uD06C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4";
      return isFixed(link.a) && isFixed(link.b) ? "\uC591 \uB05D\uC774 \uACE0\uC815\uB41C \uB9C1\uD06C\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" : "";
    }
    if (item.kind === "face" || item.kind === "circle") {
      const nodes = itemNodes(scene2, item);
      const name = item.kind === "face" ? "\uBA74" : "\uC6D0";
      if (!nodes.length) return `${name}\uC774 \uC5C6\uC2B5\uB2C8\uB2E4`;
      return nodes.every(isFixed) ? `\uBAA8\uB4E0 \uB178\uB4DC\uAC00 \uACE0\uC815\uB41C ${name}\uC740 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4` : "";
    }
    const node2 = scene2.nodes.find((n) => n.id === item.id);
    if (!node2) return "\uB178\uB4DC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (node2.internal) return "\uB0B4\uBD80 \uB178\uB4DC\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (isFixed(item.id)) return "\uACE0\uC815 \uB178\uB4DC\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    if (scene2.rules.some((r) => r.type === "slider" && r.locked && r.nodes[0] === item.id)) {
      return "\uC704\uCE58\uB97C \uC7A0\uADFC \uC2AC\uB77C\uC774\uB354\uB294 \uB04C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4";
    }
    return "";
  }
  function classify(scene2, request) {
    const { item, lengthChange: lengthChange2 = false, editMode: editMode2 = false, tempFixed = [] } = request;
    const fixed = new Set(tempFixed);
    for (const n of scene2.nodes) if (n.fixed) fixed.add(n.id);
    const ratios = scene2.rules.filter((r) => r.type === "ratio").map((rule) => {
      const [first2, center, third] = rule.nodes;
      return { rule, first: first2, center, third, linkA: findLink(scene2, first2, center), linkB: findLink(scene2, center, third) };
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
    if (lengthChange2) {
      const ends = itemNodes(scene2, item);
      if (item.kind === "node") {
        for (const c of scene2.circles) {
          if (c.top === item.id || c.bottom === item.id) varyingCircles.set(c.id, "vertical");
          else if (c.left === item.id || c.right === item.id) varyingCircles.set(c.id, "horizontal");
        }
      }
      if (varyingCircles.size === 0) {
        for (const l of scene2.links) {
          if (!ratioLinks.has(l.id) && ends.includes(l.a) !== ends.includes(l.b)) freeLinks.add(l.id);
        }
      }
    }
    let axisOnly = null;
    const heldCenters = /* @__PURE__ */ new Set();
    for (const [id, axis] of [...varyingCircles]) {
      const c = scene2.circles.find((k) => k.id === id);
      const visible = c.kind === "circle4" ? [c.top, c.bottom, c.left, c.right] : [c.top, c.bottom];
      for (const n of visible) {
        const hangs = scene2.links.some((l) => l.a === n && fixed.has(l.b) || l.b === n && fixed.has(l.a));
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
    const restingAngles = new Set(scene2.rules.filter((r) => r.type === "angle" && (driven.has(r.nodes[0]) || placed(r.nodes))).map((r) => r.id));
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
      noUpper: editMode2 && lengthChange2
    };
  }
  function linkConstraints(scene2, plan, at2, upper) {
    const implied = /* @__PURE__ */ new Set();
    const kept = /* @__PURE__ */ new Set();
    for (const r of plan.ratios) {
      if (!plan.variableRatios.has(r)) kept.add(r.linkA?.id);
      implied.add(r.linkB?.id);
    }
    const list = [];
    for (const l of scene2.links) {
      if (plan.variableLinks.has(l.id)) continue;
      const [a, b] = [at2(l.a), at2(l.b)];
      if (plan.freeLinks.has(l.id)) list.push(distanceRange(a, b, MIN, upper(l.maxLength), COMP.length));
      else if (!implied.has(l.id) || kept.has(l.id)) list.push(distance(a, b, l.length, COMP.length));
    }
    return list;
  }
  function circleConstraints(scene2, plan, at2, upper) {
    const list = [];
    for (const c of scene2.circles) {
      const [t, b, l, r, o] = [c.top, c.bottom, c.left, c.right, c.center].map(at2);
      list.push(linearPoint([t, b, o], [0.5, 0.5, -1], COMP.length), linearPoint([l, r, o], [0.5, 0.5, -1], COMP.length));
      const axis = plan.varyingCircles.get(c.id);
      const k = c.width / c.height;
      if (c.kind === "circle2") {
        list.push(perpendicularScaled(o, t, r, c.side * k, COMP.length));
        list.push(axis ? distanceRange(t, b, Math.max(MIN, MIN / k), upper(Math.min(c.maxHeight, c.maxWidth / k)), COMP.length) : distance(t, b, c.height, COMP.length));
      } else if (axis === "horizontal") {
        list.push(perpendicularFixed(o, r, t, c.height / 2, -c.side, COMP.length));
        list.push(distanceRange(l, r, MIN, upper(c.maxWidth), COMP.length));
      } else {
        list.push(perpendicularFixed(o, t, r, c.width / 2, c.side, COMP.length));
        list.push(axis ? distanceRange(t, b, MIN, upper(c.maxHeight), COMP.length) : distance(t, b, c.height, COMP.length));
      }
    }
    return list;
  }
  function ratioConstraints(plan, at2, upper) {
    const list = [];
    for (const r of plan.ratios) {
      const k = r.rule.value;
      const [p, m, q] = [r.first, r.center, r.third].map(at2);
      list.push(linearPoint([p, m, q], [k, -1 - k, 1], COMP.ratio));
      if (plan.variableRatios.has(r)) {
        const longest = Math.min(r.linkA?.maxLength ?? Infinity, (r.linkB?.maxLength ?? Infinity) / k);
        list.push(distanceRange(p, m, Math.max(MIN, MIN / k), upper(longest), COMP.length));
      }
    }
    return list;
  }
  function angleConstraints(scene2, plan, at2, start) {
    const list = [];
    for (const rule of scene2.rules) {
      if (rule.type !== "angle" || plan.restingAngles.has(rule.id)) continue;
      const [a, v, c] = rule.nodes.map(at2);
      const sign = signedAngle(start, a, v, c) < 0 ? -1 : 1;
      const arm = (e) => Math.hypot(start[2 * e] - start[2 * v], start[2 * e + 1] - start[2 * v + 1]);
      list.push(angle(a, v, c, sign * rule.value, Math.max(1, Math.min(arm(a), arm(c))), COMP.angle));
    }
    return list;
  }
  function sliderConstraints(scene2, at2, near) {
    return scene2.rules.filter((rule) => rule.type === "slider").map((rule) => {
      const [s, a, b] = rule.nodes.map(at2);
      const make = (oneWay) => rule.locked ? atRatio(s, a, b, rule.value, COMP.slider, oneWay) : onSegment(s, a, b, COMP.slider, oneWay);
      const led = !near.has(s);
      return { both: make(false), follow: led ? make(true) : null, resting: led && !rule.locked ? s : null };
    });
  }
  function compile(scene2, request) {
    const { item } = request;
    const plan = classify(scene2, request);
    const index = new Map(scene2.nodes.map((n, i) => [n.id, i]));
    const at2 = (id) => index.get(id);
    const isFixed = (i) => plan.fixed.has(scene2.nodes[i].id);
    const upper = (value) => plan.noUpper ? Infinity : value;
    const start = new Float64Array(2 * scene2.nodes.length);
    scene2.nodes.forEach((n, i) => {
      start[2 * i] = n.x;
      start[2 * i + 1] = n.y;
    });
    const ends = itemNodes(scene2, item);
    const dragged = ends.filter((id) => !plan.fixed.has(id)).map(at2);
    const grab = { nodes: ends.map(at2), weights: item.weights ?? ends.map(() => 1 / ends.length) };
    const shape = [
      ...linkConstraints(scene2, plan, at2, upper),
      ...circleConstraints(scene2, plan, at2, upper),
      ...ratioConstraints(plan, at2, upper),
      ...angleConstraints(scene2, plan, at2, start)
    ];
    const sliders = sliderConstraints(scene2, at2, reach(scene2.nodes.length, shape, dragged, isFixed));
    const all = [...shape, ...sliders.map((s) => s.both)];
    const order = [...reach(scene2.nodes.length, all, dragged, isFixed)];
    const rank = new Map(order.map((i, r) => [i, r]));
    const arrange = (list) => list.map((c) => ({ c, first: Math.min(...c.nodes.map((i) => rank.get(i) ?? Infinity)) })).filter((e) => e.first < Infinity).sort((p, q) => p.first - q.first).map((e) => e.c);
    const pins = new Set([...plan.heldCenters].map(at2));
    for (const r of plan.variableRatios) if (!plan.driven.has(r.center)) pins.add(at2(r.center));
    const variants = [];
    const addVariants = (constraints) => {
      if (pins.size) variants.push({ constraints, pins });
      variants.push({ constraints, pins: /* @__PURE__ */ new Set() });
    };
    if (sliders.some((s) => s.follow)) addVariants(arrange([...shape, ...sliders.map((s) => s.follow ?? s.both)]));
    addVariants(arrange(all));
    const own = item.kind === "node" && scene2.rules.find((r) => r.type === "slider" && r.nodes[0] === item.id);
    const segment = own ? [at2(own.nodes[1]), at2(own.nodes[2])] : null;
    const resting = new Set(sliders.map((s) => s.resting));
    const baseMass = new Float64Array(scene2.nodes.length);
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
      pivot: findPivot(scene2, plan, item, ends, at2),
      axes: scene2.circles.map((c) => [c.top, c.bottom, c.left, c.right].map(at2))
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
  function findPivot(scene2, plan, item, ends, at2) {
    if (item.kind !== "node") {
      const fixedEnds = ends.filter((id) => plan.fixed.has(id));
      return fixedEnds.length === 1 ? at2(fixedEnds[0]) : null;
    }
    const centers = /* @__PURE__ */ new Set();
    for (const l of scene2.links) {
      if (l.a !== item.id && l.b !== item.id) continue;
      if (plan.freeLinks.has(l.id) || plan.variableLinks.has(l.id)) continue;
      const other = l.a === item.id ? l.b : l.a;
      if (plan.fixed.has(other)) centers.add(other);
    }
    for (const c of scene2.circles) {
      const nodes = [c.top, c.bottom, c.left, c.right];
      if (!nodes.includes(item.id) || plan.varyingCircles.has(c.id)) continue;
      for (const id of nodes) if (id !== item.id && plan.fixed.has(id)) centers.add(id);
    }
    return centers.size === 1 ? at2([...centers][0]) : null;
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
    term(node2, gx, gy) {
      if (gx === 0 && gy === 0) return;
      const e = this.terms++;
      if (e >= this.node.length) {
        this.node = grow(this.node, e + 1);
        this.gx = grow(this.gx, e + 1);
        this.gy = grow(this.gy, e + 1);
      }
      this.node[e] = node2;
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
    const { start, node: node2, gx, gy, c, compliance } = rows2;
    head.fill(-1, 0, n);
    for (let i = 0; i < m; i++) {
      let low = i;
      for (let e = start[i]; e < start[i + 1]; e++) {
        const k = node2[e];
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
        const k = node2[e];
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
  function aimAround(problem, target2, x) {
    const { dragged, pivot } = problem;
    const cx = x[2 * pivot];
    const cy = x[2 * pivot + 1];
    const held = grabPoint(problem, x);
    const close2 = Math.hypot(held.x - cx, held.y - cy) < SOLVER.pivotDeadZone;
    const rx = (close2 ? x[2 * dragged[0]] : held.x) - cx;
    const ry = (close2 ? x[2 * dragged[0] + 1] : held.y) - cy;
    const radius = Math.max(...dragged.map((i) => Math.hypot(x[2 * i] - cx, x[2 * i + 1] - cy)));
    const turn = Math.atan2(rx * (target2.y - cy) - ry * (target2.x - cx), rx * (target2.x - cx) + ry * (target2.y - cy));
    return {
      left: Math.abs(turn) * radius,
      goals(size) {
        const a = Math.sign(turn) * Math.min(Math.abs(turn), size / Math.max(radius, 1));
        return dragged.map((node2) => {
          const dx = x[2 * node2] - cx;
          const dy = x[2 * node2 + 1] - cy;
          return { node: node2, x: cx + dx * Math.cos(a) - dy * Math.sin(a), y: cy + dx * Math.sin(a) + dy * Math.cos(a) };
        });
      }
    };
  }
  function limitTarget({ segment, plan, index }, target2, from, x) {
    if (segment) {
      const [ax, ay, bx, by] = segment.flatMap((i) => [x[2 * i], x[2 * i + 1]]);
      const t = clamp01(alongLine(target2.x, target2.y, ax, ay, bx, by));
      return { x: ax + t * (bx - ax), y: ay + t * (by - ay) };
    }
    if (plan.axisOnly !== null) {
      const o = index.get(plan.axisOnly);
      const ox = x[2 * o];
      const oy = x[2 * o + 1];
      const t = alongLine(target2.x, target2.y, ox, oy, from.x, from.y);
      return { x: ox + t * (from.x - ox), y: oy + t * (from.y - oy) };
    }
    return target2;
  }
  function aim(problem, target2, x) {
    if (problem.pivot !== null) return aimAround(problem, target2, x);
    const from = grabPoint(problem, x);
    const to = limitTarget(problem, target2, from, x);
    const mx = to.x - from.x;
    const my = to.y - from.y;
    const left = Math.hypot(mx, my);
    return {
      left,
      goals(size) {
        const f = left > size ? size / left : 1;
        return problem.dragged.map((node2) => ({ node: node2, x: x[2 * node2] + mx * f, y: x[2 * node2 + 1] + my * f }));
      }
    };
  }
  function circlesKeepSide(axes, before, after) {
    const same = (p, q) => (before[2 * p] - before[2 * q]) * (after[2 * p] - after[2 * q]) + (before[2 * p + 1] - before[2 * q + 1]) * (after[2 * p + 1] - after[2 * q + 1]) >= 0;
    return axes.every(([top, bottom, left, right]) => same(top, bottom) && same(left, right));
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
    constructor(problem, target2) {
      this.problem = problem;
      this.target = target2;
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
      const goals = this.problem.dragged.map((node2) => ({ node: node2, x: x[2 * node2] + sx * f, y: x[2 * node2 + 1] + sy * f }));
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
  function solve(scene2, request) {
    const { target: target2, maxMs } = request;
    const blocked = whyNotDraggable(scene2, request.item, request.tempFixed);
    if (blocked) return stay(scene2, blocked, false);
    if (!Number.isFinite(target2.x) || !Number.isFinite(target2.y)) return stay(scene2, "\uBAA9\uD45C \uC88C\uD45C\uAC00 \uC22B\uC790\uAC00 \uC544\uB2D9\uB2C8\uB2E4", true);
    const problem = compile(scene2, request);
    const walker = new Walker(problem, target2);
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
    const positions = new Map(scene2.nodes.map((n, i) => [n.id, { x: x[2 * i], y: x[2 * i + 1] }]));
    const { violations, worst } = checkLengths(scene2, problem.plan, positions);
    const broken = x !== problem.start && !(largestError(x, problem.variants.at(-1).constraints) <= SOLVER.severe);
    if (!(worst <= SOLVER.severe) || broken) return stay(scene2, "\uACC4\uC0B0 \uC624\uCC28\uAC00 \uCEE4\uC11C \uACB0\uACFC\uB97C \uBC84\uB838\uC2B5\uB2C8\uB2E4", true);
    return {
      ok: true,
      reason: reached || pending ? "" : "\uB354 \uC6C0\uC9C1\uC77C \uC218 \uC5C6\uB294 \uC704\uCE58\uC785\uB2C8\uB2E4",
      positions,
      ruleValues: ruleValues(scene2, positions),
      violations,
      severe: false,
      reached,
      pending,
      error: worst
    };
  }
  function stay(scene2, reason, severe) {
    const positions = new Map(scene2.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    return {
      ok: false,
      reason,
      positions,
      ruleValues: ruleValues(scene2, positions),
      violations: [],
      severe,
      reached: false,
      pending: false,
      error: 0
    };
  }
  function checkLengths(scene2, plan, positions) {
    const violations = [];
    let worst = 0;
    for (const l of scene2.links) {
      const d = gap(positions.get(l.a), positions.get(l.b));
      const changes = plan.variableLinks.has(l.id) || plan.freeLinks.has(l.id);
      const error = changes ? Math.max(0, SOLVER.minLength - d, plan.noUpper ? 0 : d - l.maxLength) : Math.abs(d - l.length);
      if (!(error <= worst)) worst = error;
      if (error > SOLVER.violation) violations.push(l.id);
    }
    return { violations, worst };
  }
  function ruleValues(scene2, positions) {
    return new Map(scene2.rules.map((rule) => {
      const [a, b, c] = rule.nodes.map((id) => positions.get(id));
      let value = rule.value;
      if (rule.type === "angle") value = Math.abs(turnAt(a, b, c));
      else if (rule.type === "ratio") value = gap(c, b) / Math.max(gap(a, b), 1e-9);
      else if (!rule.locked) value = nearestOnSegment(a, b, c);
      return [rule.id, value];
    }));
  }
  function finalize(scene2, request) {
    const plan = classify(scene2, request);
    const positions = new Map(scene2.nodes.map((n) => [n.id, n]));
    const between = (a, b) => gap(positions.get(a), positions.get(b));
    const measured = ruleValues(scene2, positions);
    const limit = (value, max) => Math.max(SOLVER.minLength, plan.noUpper ? value : Math.min(value, max));
    const links = [];
    for (const l of scene2.links) {
      if (!plan.variableLinks.has(l.id) && !plan.freeLinks.has(l.id)) continue;
      const length2 = limit(between(l.a, l.b), l.maxLength);
      links.push({ id: l.id, length: length2, maxLength: plan.noUpper ? length2 : l.maxLength });
    }
    const circles = [];
    for (const [id, axis] of plan.varyingCircles) {
      const c = scene2.circles.find((k) => k.id === id);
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
    for (const r of scene2.rules) {
      if (r.type === "slider" || plan.restingAngles.has(r.id)) rules.push({ id: r.id, value: measured.get(r.id) });
    }
    return { links, circles, rules };
  }

  // src/core/drag.js
  var assignById = (list, patches) => {
    for (const patch of patches) Object.assign(list.find((e) => e.id === patch.id), patch);
  };
  function commit(scene2, request) {
    const patch = finalize(scene2, request);
    assignById(scene2.links, patch.links);
    assignById(scene2.circles, patch.circles);
    assignById(scene2.rules, patch.rules);
  }
  var points = (scene2, item) => itemNodes(scene2, item).map((id) => scene2.nodes.find((n) => n.id === id));
  function weighted(scene2, item, weights) {
    const p = { x: 0, y: 0 };
    points(scene2, item).forEach((n, i) => {
      p.x += weights[i] * n.x;
      p.y += weights[i] * n.y;
    });
    return p;
  }
  function grabWeights(scene2, item, point) {
    const nodes = points(scene2, item);
    if (item.kind === "link") {
      const t = nearestOnSegment(point, nodes[0], nodes[1]);
      return [1 - t, t];
    }
    const even = nodes.map(() => 1 / nodes.length);
    if (nodes.length < 3) return even;
    const c = weighted(scene2, item, even);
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
    constructor(scene2, item, point, options = {}) {
      this.scene = scene2;
      this.blocked = whyNotDraggable(scene2, item, options.tempFixed);
      this.item = this.blocked ? item : { ...item, weights: item.weights ?? grabWeights(scene2, item, point) };
      this.options = { lengthChange: false, editMode: false, tempFixed: [], ...options };
      const held = this.blocked ? point : weighted(scene2, item, this.item.weights);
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
  function dragTo(scene2, item, target2, options = {}) {
    const count = itemNodes(scene2, item).length;
    const weights = item.weights ?? Array(count).fill(1 / count);
    const from = weighted(scene2, item, weights);
    const session2 = new DragSession(scene2, { ...item, weights }, from, options);
    const result = session2.move(target2);
    session2.end();
    return result;
  }

  // src/core/rules.js
  var refuse = (reason) => ({ ok: false, reason, id: null });
  function settle(scene2, type, [a, b, c]) {
    if (type === "angle") return "";
    const moving = type === "ratio" ? c : a;
    const target2 = type === "ratio" ? pointAt(b, a, -gap(b, c) / gap(a, b)) : pointAt(b, c, nearestOnSegment(a, b, c));
    if (gap(moving, target2) <= 0.01) return "";
    const trial = cloneScene(scene2);
    const held = [a.id, b.id, c.id].filter((id) => id !== moving.id);
    const result = dragTo(trial, { kind: "node", id: moving.id }, target2, { tempFixed: held });
    if (gap(getNode(trial, moving.id), target2) > 0.1) {
      return result.ok ? "\uB178\uB4DC\uB97C \uADDC\uCE59\uC5D0 \uB9DE\uB294 \uC704\uCE58\uB85C \uC62E\uAE38 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4" : result.reason;
    }
    for (const key of ["nodes", "links", "circles", "rules"]) {
      scene2[key].forEach((element, i) => Object.assign(element, trial[key][i]));
    }
    return "";
  }
  function addRule(scene2, type, nodes) {
    const [first2, second, third] = nodes;
    if (new Set(nodes).size !== 3) return refuse("\uC11C\uB85C \uB2E4\uB978 \uB178\uB4DC 3\uAC1C\uB97C \uACE8\uB77C\uC57C \uD569\uB2C8\uB2E4");
    const points2 = nodes.map((id2) => getNode(scene2, id2));
    if (points2.some((n) => n.internal)) return refuse("\uB0B4\uBD80 \uB178\uB4DC\uC5D0\uB294 \uADDC\uCE59\uC744 \uAC78 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    const same = scene2.rules.some((r) => {
      if (r.type !== type) return false;
      const [a, b, c] = r.nodes;
      if (type === "slider") return false;
      return b === second && (a === first2 && c === third || a === third && c === first2);
    });
    if (same) return refuse("\uAC19\uC740 \uADDC\uCE59\uC774 \uC774\uBBF8 \uC788\uC2B5\uB2C8\uB2E4");
    if (type === "slider" && scene2.rules.some((r) => r.type === "slider" && r.nodes[0] === first2)) {
      return refuse("\uC774\uBBF8 \uC2AC\uB77C\uC774\uB354\uC778 \uB178\uB4DC\uC785\uB2C8\uB2E4");
    }
    if (type === "slider" ? gap(points2[1], points2[2]) < 1e-6 : gap(points2[0], points2[1]) < 1e-6 || gap(points2[1], points2[2]) < 1e-6) {
      return refuse("\uACB9\uCE5C \uB178\uB4DC\uC5D0\uB294 \uADDC\uCE59\uC744 \uAC78 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
    }
    if (type === "ratio" && !(findLink(scene2, first2, second) && findLink(scene2, second, third))) {
      return refuse("\uBE44\uC728 \uADDC\uCE59\uC740 \uB9C1\uD06C\uB85C \uC774\uC5B4\uC9C4 \uB178\uB4DC\uC5D0\uB9CC \uAC78 \uC218 \uC788\uC2B5\uB2C8\uB2E4");
    }
    if (type === "slider" && !findLink(scene2, second, third)) {
      return refuse("\uC2AC\uB77C\uC774\uB354\uC758 \uC120\uBD84\uC740 \uB9C1\uD06C\uC5EC\uC57C \uD569\uB2C8\uB2E4");
    }
    const refused = settle(scene2, type, points2);
    if (refused) return refuse(refused);
    const locked = type === "slider" && points2[0].fixed;
    if (locked) points2[0].fixed = false;
    const id = scene2.nextId++;
    const rule = { id, type, nodes: [first2, second, third], value: 0, locked: false };
    scene2.rules.push(rule);
    rule.value = ruleValues(scene2, new Map(scene2.nodes.map((n) => [n.id, n]))).get(id);
    rule.locked = locked;
    return { ok: true, reason: "", id };
  }
  function removeRule(scene2, id) {
    scene2.rules = scene2.rules.filter((r) => r.id !== id);
  }

  // src/core/elements.js
  function stackOf(scene2) {
    return ["face", "link", "circle"].flatMap((kind) => listOf(scene2, kind).map((element) => ({ kind, element }))).sort((p, q) => p.element.z - q.element.z);
  }

  // src/view/view.js
  var clampZoom = (scale) => Math.min(ZOOM.max, Math.max(ZOOM.min, scale));
  function insideCircle(p, circle2, at2) {
    const [c, r, t] = [circle2.center, circle2.right, circle2.top].map((id) => at2.get(id));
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
    fit(scene2, margin = 0.7) {
      if (!scene2.nodes.length) {
        this.scale = 1;
        this.x = this.width / 2;
        this.y = this.height / 2;
        return;
      }
      const xs = scene2.nodes.map((n) => n.x);
      const ys = scene2.nodes.map((n) => n.y);
      const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const scale = Math.min(this.width * margin / Math.max(r - l, 40), this.height * margin / Math.max(b - t, 40));
      this.scale = clampZoom(scale);
      this.x = this.width / 2 - (l + r) / 2 * this.scale;
      this.y = this.height / 2 - (t + b) / 2 * this.scale;
    }
    /** 가장 가까운 노드. 노드를 차례로 고르는 도구에서 쓴다. */
    pickNode(scene2, p, touch) {
      let best = null;
      let near = (touch ? PICK.touch : PICK.mouse).node;
      for (const n of scene2.nodes) {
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
    pick(scene2, p, touch) {
      const reach2 = touch ? PICK.touch : PICK.mouse;
      const at2 = new Map(scene2.nodes.map((n) => [n.id, this.toScreen(n)]));
      let node2 = null;
      let near = reach2.node;
      for (const n of scene2.nodes) {
        if (n.internal) continue;
        const q = at2.get(n.id);
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d <= near) {
          near = d;
          node2 = { kind: "node", id: n.id };
        }
      }
      if (node2 && near <= reach2.nodeCore) return node2;
      const nodeGap = near;
      const circle2 = scene2.circles.filter((c) => insideCircle(p, c, at2)).sort((a, b) => b.z - a.z)[0] ?? null;
      let best = null;
      let length2 = Infinity;
      near = reach2.link;
      for (const l of scene2.links) {
        if (circle2 && circle2.z > l.z) continue;
        const a = at2.get(l.a);
        const b = at2.get(l.b);
        const d = gap(pointAt(a, b, nearestOnSegment(p, a, b)), p);
        if (d <= near) {
          near = d;
          best = { kind: "link", id: l.id };
          length2 = gap(a, b);
        }
      }
      if (node2 && !circle2 && (!best || nodeGap <= length2 * PICK.linkEnd)) return node2;
      if (best) return best;
      if (circle2) return { kind: "circle", id: circle2.id };
      for (const f of [...scene2.faces].sort((a, b) => b.z - a.z || b.id - a.id)) {
        if (inside(p, f.nodes.map((id) => at2.get(id)))) return { kind: "face", id: f.id };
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
    draw(scene2, { selection = null, active = null, pull = null, picks = [], marked = [], candidate = null, base = true } = {}) {
      const { ctx, colors } = this;
      const at2 = new Map(scene2.nodes.map((n) => [n.id, this.toScreen(n)]));
      const chosen = active ?? selection;
      const isChosen = (kind, id) => chosen?.kind === kind && chosen.id === id;
      ctx.fillStyle = colors.ground;
      ctx.fillRect(0, 0, this.width, this.height);
      this.drawGrid();
      if (colors.halo) this.drawHalo(scene2, at2);
      this.drawShapes(scene2, at2, isChosen);
      for (const r of scene2.rules) this.drawRule(r, at2, isChosen("rule", r.id));
      if (active?.kind === "node" && pull) this.drawPull(at2.get(active.id), pull);
      if (base && scene2.baseNode !== null) this.drawBase(at2.get(scene2.baseNode));
      this.drawNodes(scene2, at2, isChosen, picks, candidate);
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      picks.forEach((id, i) => this.drawLabel(at2.get(id), `${i + 1}`));
      for (const id of marked) if (!picks.includes(id)) this.drawLabel(at2.get(id), `${id}`);
    }
    /** 링크, 원, 면을 겹침 순서대로 그린다. */
    drawShapes(scene2, at2, isChosen = () => false) {
      const draw = { face: this.drawFace, link: this.drawLink, circle: this.drawCircle };
      for (const { kind, element } of stackOf(scene2)) draw[kind].call(this, element, at2, isChosen(kind, element.id));
    }
    /** 잡을 수 있는 노드. 고정은 빨간색, 슬라이더는 고리로 보인다(UI-03). */
    drawNodes(scene2, at2, isChosen, picks = [], candidate = null) {
      const { colors } = this;
      const sliders = new Map(scene2.rules.filter((r) => r.type === "slider").map((r) => [r.nodes[0], r]));
      for (const n of scene2.nodes) {
        if (n.internal) continue;
        const slider = sliders.get(n.id);
        const color = n.fixed || slider?.locked ? colors.fixed : colors.accent;
        const strong = isChosen("node", n.id) || picks.includes(n.id);
        this.drawNode(at2.get(n.id), color, strong ? 8 : 6, color === colors.fixed || strong ? color : colors.ground);
        if (slider) this.ring(at2.get(n.id), 12, color);
        if (n.id === candidate) this.ring(at2.get(n.id), 17, colors.accent, 3);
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
    drawPull(a, pull) {
      if (gap(a, pull) <= 6) return;
      const { ctx } = this;
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = this.colors.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(pull.x, pull.y);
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
    drawFace(face2, at2, chosen) {
      const { ctx } = this;
      ctx.beginPath();
      face2.nodes.forEach((id, i) => {
        const p = at2.get(id);
        if (i) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.globalAlpha = face2.opacity;
      ctx.fillStyle = face2.color;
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
    drawHalo(scene2, at2) {
      const { ctx } = this;
      ctx.strokeStyle = this.colors.halo;
      for (const l of scene2.links) {
        this.traceLink(l, at2);
        ctx.lineWidth = this.linkWidth(l) + 2;
        ctx.stroke();
      }
      for (const c of scene2.circles) {
        if (!c.filled && c.strokeWidth === 0) continue;
        this.traceCircle(c, at2);
        ctx.lineWidth = c.strokeWidth * this.scale + 2;
        ctx.stroke();
      }
    }
    linkWidth(link) {
      return Math.max(1, link.width * this.scale);
    }
    traceLink(link, at2) {
      const { ctx } = this;
      const a = at2.get(link.a);
      const b = at2.get(link.b);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    traceCircle(circle2, at2) {
      const { ctx } = this;
      const c = at2.get(circle2.center);
      const r = at2.get(circle2.right);
      const t = at2.get(circle2.top);
      ctx.save();
      ctx.transform(r.x - c.x, r.y - c.y, t.x - c.x, t.y - c.y, c.x, c.y);
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.restore();
    }
    drawLink(link, at2, chosen) {
      const { ctx } = this;
      const width = this.linkWidth(link);
      this.traceLink(link, at2);
      if (chosen) this.outline(width);
      ctx.lineWidth = width;
      ctx.strokeStyle = link.color;
      ctx.stroke();
    }
    drawCircle(circle2, at2, chosen) {
      const { ctx } = this;
      const width = circle2.strokeWidth * this.scale;
      this.traceCircle(circle2, at2);
      if (chosen) this.outline(width);
      if (circle2.filled) {
        ctx.fillStyle = circle2.fill;
        ctx.fill();
      }
      if (circle2.strokeWidth > 0) {
        ctx.lineWidth = width;
        ctx.strokeStyle = circle2.stroke;
        ctx.stroke();
      } else if (!circle2.filled) {
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = this.colors.rule;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    /** 비율과 각도는 점선, 슬라이더는 노드의 고리로 보인다(UI-03). 고른 슬라이더는 선분도 점선으로 보인다. */
    drawRule(rule, at2, chosen) {
      if (rule.type === "slider" && !chosen) return;
      const { ctx } = this;
      const [a, b, c] = rule.nodes.map((id) => at2.get(id));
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
      const at2 = point(e);
      const p = { at: at2, start: at2, item: on.pick(at2, touch), touch, moved: false, far: false, pinched: false, movedAt: e.timeStamp, time: e.timeStamp, anchor: { at: at2, time: e.timeStamp } };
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
      const at2 = point(e);
      const before = p.at;
      p.at = at2;
      if (Math.hypot(at2.x - p.start.x, at2.y - p.start.y) > POINTER.tapSlack) p.far = true;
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
          const d1 = Math.hypot(at2.x - other.at.x, at2.y - other.at.y);
          on.pan((at2.x - before.x) / 2, (at2.y - before.y) / 2);
          if (d0 > 10) on.zoom({ x: (at2.x + other.at.x) / 2, y: (at2.y + other.at.y) / 2 }, d1 / d0);
        } else if (pair.length === 1) {
          on.pan(at2.x - before.x, at2.y - before.y);
        }
        return;
      }
      if (p === driver) {
        if (Math.hypot(at2.x - before.x, at2.y - before.y) > 0.5) p.movedAt = e.timeStamp;
        on.dragMove(at2);
        return;
      }
      if (!driver) {
        if (Math.hypot(at2.x - p.start.x, at2.y - p.start.y) <= (p.touch ? POINTER.dragStartTouch : POINTER.dragStartMouse)) return;
        p.moved = true;
        driver = p;
        p.movedAt = e.timeStamp;
        if (!on.dragStart(p.item, p.start, held())) driver = null;
        else on.dragMove(at2);
        return;
      }
      if (e.timeStamp - p.anchor.time > POINTER.takeoverMs) p.anchor = { at: at2, time: e.timeStamp };
      const far = Math.hypot(at2.x - p.anchor.at.x, at2.y - p.anchor.at.y) >= POINTER.takeoverPx;
      if (far && e.timeStamp - driver.movedAt >= POINTER.restMs) {
        on.dragEnd();
        driver = p;
        p.moved = true;
        p.movedAt = e.timeStamp;
        if (!on.dragStart(p.item, at2, held())) driver = null;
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

  // test/solver-cases.js
  var EPS = 0.05;
  function ok(value, message) {
    if (!value) throw new Error(message);
  }
  function close(actual, expected, message, eps = EPS) {
    ok(Math.abs(actual - expected) <= eps, `${message}: \uAE30\uB300 ${expected.toFixed(3)}, \uC2E4\uC81C ${actual.toFixed(3)}`);
  }
  var at = (s, id) => getNode(s, id);
  var gap2 = (s, a, b) => Math.hypot(at(s, a).x - at(s, b).x, at(s, a).y - at(s, b).y);
  var node = (id) => ({ kind: "node", id });
  var linkItem = (id, t = 0.5) => ({ kind: "link", id, weights: [1 - t, t] });
  var face = (id) => ({ kind: "face", id });
  var circle = (id) => ({ kind: "circle", id });
  var angleAt = (s, a, v, c) => {
    const [p, q, r] = [a, v, c].map((id) => at(s, id));
    const cross = (p.x - q.x) * (r.y - q.y) - (p.y - q.y) * (r.x - q.x);
    const dot = (p.x - q.x) * (r.x - q.x) + (p.y - q.y) * (r.y - q.y);
    return Math.abs(Math.atan2(cross, dot));
  };
  var onSegment2 = (s, id, a, b) => {
    const [p, q, r] = [id, a, b].map((k) => at(s, k));
    const dx = r.x - q.x;
    const dy = r.y - q.y;
    const l = Math.hypot(dx, dy);
    return { off: Math.abs(dx * (p.y - q.y) - dy * (p.x - q.x)) / l, t: ((p.x - q.x) * dx + (p.y - q.y) * dy) / (l * l) };
  };
  function checkScene(s, eps = EPS) {
    for (const n of s.nodes) ok(Number.isFinite(n.x) && Number.isFinite(n.y), `\uB178\uB4DC ${n.id} \uC88C\uD45C\uAC00 \uAE68\uC9D0`);
    for (const l of s.links) {
      close(gap2(s, l.a, l.b), l.length, `\uB9C1\uD06C ${l.id} \uAE38\uC774`, eps);
      ok(l.length <= l.maxLength + eps, `\uB9C1\uD06C ${l.id}\uC774(\uAC00) \uCD5C\uB300 \uAE38\uC774\uB97C \uB118\uC74C`);
      ok(l.length >= SOLVER.minLength - eps, `\uB9C1\uD06C ${l.id}\uC774(\uAC00) 1px\uBCF4\uB2E4 \uC9E7\uC74C`);
    }
    for (const c of s.circles) {
      const [t, b, le, r, o] = [c.top, c.bottom, c.left, c.right, c.center].map((id) => at(s, id));
      close(Math.hypot(t.x - b.x, t.y - b.y), c.height, "\uC6D0\uC758 \uC138\uB85C \uC9C0\uB984", eps);
      close(Math.hypot(le.x - r.x, le.y - r.y), c.width, "\uC6D0\uC758 \uAC00\uB85C \uC9C0\uB984", eps);
      close(Math.hypot((t.x + b.x) / 2 - o.x, (t.y + b.y) / 2 - o.y), 0, "\uC6D0\uC758 \uC138\uB85C \uC911\uC2EC \uB300\uCE6D", eps);
      close(Math.hypot((le.x + r.x) / 2 - o.x, (le.y + r.y) / 2 - o.y), 0, "\uC6D0\uC758 \uAC00\uB85C \uC911\uC2EC \uB300\uCE6D", eps);
      const cross = (t.x - o.x) * (r.y - o.y) - (t.y - o.y) * (r.x - o.x);
      close(cross, c.side * c.width * c.height / 4, "\uC6D0\uC758 \uC9C1\uAC01\uACFC \uC88C\uC6B0 \uBC29\uD5A5", eps * 60);
    }
    for (const r of s.rules) {
      const [a, b, c] = r.nodes;
      if (r.type === "ratio") {
        close(angleAt(s, a, b, c), Math.PI, "\uBE44\uC728 \uADDC\uCE59\uC758 \uC77C\uC9C1\uC120", 0.02);
        close(gap2(s, b, c), r.value * gap2(s, a, b), "\uBE44\uC728 \uADDC\uCE59\uC758 \uAE38\uC774 \uBE44\uC728", eps * 2);
      } else if (r.type === "angle") {
        close(angleAt(s, a, b, c), r.value, "\uAC01\uB3C4 \uADDC\uCE59\uC758 \uC0AC\uC774\uAC01", SOLVER.angleTolerance);
      } else {
        const p = onSegment2(s, a, b, c);
        ok(p.off <= eps, `\uC2AC\uB77C\uC774\uB354\uAC00 \uC120\uBD84\uC5D0\uC11C ${p.off.toFixed(3)}px \uBC97\uC5B4\uB0A8`);
        ok(p.t >= -2e-3 && p.t <= 1.002, `\uC2AC\uB77C\uC774\uB354\uAC00 \uC120\uBD84 \uB05D\uC744 \uB118\uC74C(${p.t.toFixed(3)})`);
      }
    }
  }
  function random(seed) {
    let a = seed;
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shake(s, { seed, count, lengthChange: lengthChange2 = false, fix = [] }) {
    const rand = random(seed);
    for (const id of fix) at(s, id).fixed = true;
    let severe = 0;
    for (let i = 0; i < count; i++) {
      const nodes = s.nodes.filter((n) => !n.internal && !n.fixed);
      const useLink = rand() < 0.25;
      const useFace = !useLink && s.faces.length > 0 && rand() < 0.3;
      const item = useFace ? face(s.faces[Math.floor(rand() * s.faces.length)].id) : useLink ? linkItem(s.links[Math.floor(rand() * s.links.length)].id, rand()) : node(nodes[Math.floor(rand() * nodes.length)].id);
      if (!useLink && !useFace && s.circles.length && rand() < 0.2) Object.assign(item, circle(s.circles[0].id));
      const from = item.kind === "circle" ? at(s, s.circles[0].center) : useFace ? at(s, s.faces.find((f) => f.id === item.id).nodes[0]) : useLink ? at(s, s.links.find((l) => l.id === item.id).a) : at(s, item.id);
      const before = new Map(s.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
      const target2 = { x: from.x + (rand() - 0.5) * 160, y: from.y + (rand() - 0.5) * 160 };
      const result = dragTo(s, item, target2, { lengthChange: lengthChange2 && rand() < 0.5 });
      if (result.severe) severe++;
      try {
        checkScene(s);
      } catch (e) {
        throw new Error(`${i + 1}\uBC88\uC9F8 \uB4DC\uB798\uADF8(${item.kind} ${item.id}) \uB4A4 ${e.message}`);
      }
      for (const n of s.nodes) {
        if (n.fixed) ok(n.x === before.get(n.id).x && n.y === before.get(n.id).y, `\uACE0\uC815 \uB178\uB4DC ${n.id}\uC774(\uAC00) \uC6C0\uC9C1\uC784`);
      }
    }
    ok(severe === 0, `\uC2EC\uAC01 \uC624\uCC28 ${severe}\uD68C`);
  }
  function circle4() {
    const s = createScene();
    addCircle(s, "circle4", 0, 0, { width: 60, height: 50 });
    return { s, c: s.circles[0] };
  }
  function bar({ a = 40, b = 40, maxA = 40, maxB = 40 } = {}) {
    const s = createScene();
    const p = addNode(s, -a, 0);
    const m = addNode(s, 0, 0);
    const q = addNode(s, b, 0);
    const la = addLink(s, p, m, { maxLength: maxA });
    const lb = addLink(s, m, q, { maxLength: maxB });
    ok(addRule(s, "ratio", [p, m, q]).ok, "\uBE44\uC728 \uADDC\uCE59\uC744 \uCD94\uAC00\uD560 \uC218 \uC788\uC5B4\uC57C \uD568");
    return { s, p, m, q, la, lb };
  }
  var CASES = [
    // ── 스틱맨 ─────────────────────────────────────────────
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uCC98\uC74C \uBAA8\uC591\uC774 \uBAA8\uB4E0 \uADDC\uCE59\uC744 \uB9CC\uC871\uD55C\uB2E4", run() {
      checkScene(stickman().scene);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uC190\uC744 \uB04C\uBA74 \uAE38\uC774\uC640 \uADDC\uCE59\uC744 \uC720\uC9C0\uD558\uBA70 \uB530\uB77C\uC628\uB2E4", run() {
      const { scene: s, names } = stickman();
      const r = dragTo(s, node(names.handR), { x: 130, y: -40 });
      ok(r.reached, "\uC190\uC774 \uBAA9\uD45C\uC5D0 \uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uD314\uAFC8\uCE58\uB97C \uB04C\uBA74 \uC5B4\uAE68\uB294 \uBAB8\uD1B5 \uC704, \uC704\uD314\uC740 \uC77C\uC9C1\uC120\uC774\uB2E4", run() {
      const { scene: s, names } = stickman();
      const before = { ...at(s, names.shoulder) };
      dragTo(s, node(names.elbowR), { x: 20, y: 0 });
      checkScene(s);
      close(Math.hypot(at(s, names.shoulder).x - before.x, at(s, names.shoulder).y - before.y), 0, "\uC5B4\uAE68\uAC00 \uC6C0\uC9C1\uC778 \uAC70\uB9AC");
      ok(gap2(s, names.shoulder, names.elbowR) < 30, "\uC704\uD314\uC774 \uC904\uC5B4\uC57C \uD568");
      dragTo(s, node(names.elbowR), { x: 90, y: -60 });
      checkScene(s);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uC190\uC744 \uB04C \uB54C\uB294 \uC704\uD314 \uAE38\uC774\uAC00 \uBCC0\uD558\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { scene: s, names } = stickman();
      const link = findLink(s, names.shoulder, names.elbowR).length;
      dragTo(s, node(names.handR), { x: 4, y: 20 });
      close(gap2(s, names.shoulder, names.elbowR), link, "\uC704\uD314 \uAE38\uC774");
      checkScene(s);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBAB8\uD1B5\uC774 \uC6C0\uC9C1\uC5EC\uB3C4 \uC5B4\uAE68\uB294 \uC81C\uC790\uB9AC\uC5D0 \uB0A8\uC73C\uB824 \uD55C\uB2E4", run() {
      const { scene: s, names } = stickman();
      const before = { ...at(s, names.shoulder) };
      dragTo(s, node(names.hip), { x: 0, y: 122 });
      checkScene(s);
      ok(at(s, names.neck).y > 5, "\uBAA9\uC774 \uB530\uB77C \uB0B4\uB824\uC640\uC57C \uD568");
      ok(at(s, names.shoulder).y <= Math.max(before.y, at(s, names.neck).y) + 0.1, "\uC5B4\uAE68\uB294 \uBAA9\uC5D0 \uBC00\uB9B4 \uB54C\uB9CC \uB0B4\uB824\uAC00\uC57C \uD568");
      const up = stickman();
      dragTo(up.scene, node(up.names.hip), { x: 0, y: 62 });
      checkScene(up.scene);
      close(at(up.scene, up.names.shoulder).y, 16, "\uBAB8\uD1B5\uC774 \uC62C\uB77C\uAC00\uB294 \uB3D9\uC548 \uC5B4\uAE68 \uB192\uC774", 0.1);
      close(at(up.scene, up.names.handL).y, 48, "\uBAB8\uD1B5\uC774 \uC62C\uB77C\uAC00\uB294 \uB3D9\uC548 \uC190 \uB192\uC774", 0.1);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBAA9\uC774\uB098 \uACE8\uBC18\uC744 \uC606\uC73C\uB85C \uB04C\uBA74 \uBAB8\uD1B5 \uBC18\uB300\uCABD \uB05D\uC774 \uAC70\uAFB8\uB85C \uBC00\uB9AC\uC9C0 \uC54A\uB294\uB2E4", run() {
      for (const [pull, other] of [["neck", "hip"], ["hip", "neck"]]) {
        for (const dx of [-30, 30]) {
          const { scene: s, names } = stickman();
          const p = { ...at(s, names[pull]) };
          const q = { ...at(s, names[other]) };
          const d = new DragSession(s, node(names[pull]), p);
          for (let i = 1; i <= 20; i++) d.move({ x: p.x + dx * i / 20, y: p.y });
          d.end();
          checkScene(s);
          const back = -(at(s, names[other]).x - q.x) * Math.sign(dx);
          ok(back < 6, `${pull}\uC744(\uB97C) ${dx}px \uB04C \uB54C ${other}\uC774(\uAC00) \uBC18\uB300\uB85C ${back.toFixed(1)}px \uBC00\uB9BC`);
        }
      }
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBAB8\uD1B5 \uB9C1\uD06C\uB97C \uC606\uC73C\uB85C \uB04C\uBA74 \uC5B4\uAE68\uB294 \uBAB8\uD1B5 \uC704\uC5D0 \uC788\uB294 \uBC94\uC704\uC5D0\uC11C\uB9CC \uB530\uB77C\uC628\uB2E4", run() {
      const { scene: s, names, ids } = stickman();
      dragTo(s, linkItem(ids.torso), { x: 40, y: 46 + 12 });
      checkScene(s);
      close(at(s, names.shoulder).x, 40, "\uC5B4\uAE68 x", 0.1);
      close(at(s, names.shoulder).y, 16, "\uC5B4\uAE68 \uB192\uC774", 1.5);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uC7A0\uADFC \uC5B4\uAE68\uB294 \uBAB8\uD1B5\uC774 \uC6C0\uC9C1\uC774\uBA74 \uBAB8\uD1B5 \uC548\uC758 \uC704\uCE58\uB97C \uB530\uB77C\uAC04\uB2E4", run() {
      const { scene: s, names, ids } = stickman();
      s.rules.find((r) => r.type === "slider").locked = true;
      const t = onSegment2(s, names.shoulder, names.neck, names.hip).t;
      dragTo(s, linkItem(ids.torso), { x: 40, y: 46 + 12 });
      checkScene(s);
      close(at(s, names.shoulder).y, 28, "\uC5B4\uAE68 \uB192\uC774", 0.1);
      dragTo(s, node(names.hip), { x: 60, y: 60 });
      checkScene(s);
      close(onSegment2(s, names.shoulder, names.neck, names.hip).t, t, "\uC5B4\uAE68 \uC704\uCE58(0~1)", 2e-3);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uC7A0\uADFC \uC5B4\uAE68\uB294 \uD314\uC744 \uB2F9\uACA8\uB3C4 \uBBF8\uB044\uB7EC\uC9C0\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { scene: s, names } = stickman();
      const rule = s.rules.find((r) => r.type === "slider");
      rule.locked = true;
      const t = rule.value;
      dragTo(s, node(names.handL), { x: -90, y: 150 });
      checkScene(s);
      close(onSegment2(s, names.shoulder, names.neck, names.hip).t, t, "\uC5B4\uAE68 \uC704\uCE58(0~1)", 2e-3);
      ok(!dragTo(s, node(names.shoulder), { x: 0, y: 70 }).ok, "\uC7A0\uADFC \uC5B4\uAE68\uB294 \uB04C \uC218 \uC5C6\uC5B4\uC57C \uD568");
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uC5B4\uAE68\uB97C \uC9C1\uC811 \uB04C\uBA74 \uBAB8\uD1B5 \uC704\uC5D0\uC11C\uB9CC \uC6C0\uC9C1\uC778\uB2E4", run() {
      const { scene: s, names } = stickman();
      const neck = { ...at(s, names.neck) };
      dragTo(s, node(names.shoulder), { x: 50, y: 60 });
      checkScene(s);
      close(at(s, names.shoulder).y, 60, "\uC5B4\uAE68 \uB192\uC774");
      close(at(s, names.neck).x - neck.x, 0, "\uBAA9\uC774 \uC6C0\uC9C1\uC778 \uAC70\uB9AC");
      dragTo(s, node(names.shoulder), { x: 0, y: 400 });
      close(onSegment2(s, names.shoulder, names.neck, names.hip).t, 1, "\uBAB8\uD1B5 \uB05D\uC5D0\uC11C \uBA48\uCDA4", 2e-3);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBB34\uB98E \uAC01\uB3C4\uB294 \uBC1C\uC744 \uC9C1\uC811 \uB04C \uB54C\uB9CC \uBC14\uB010\uB2E4", run() {
      const { scene: s, names } = stickman();
      const rule = s.rules.find((r) => r.type === "angle");
      const value = rule.value;
      dragTo(s, node(names.kneeR), { x: 70, y: 110 });
      dragTo(s, node(names.hip), { x: -30, y: 80 });
      close(angleAt(s, names.footR, names.kneeR, names.hip), value, "\uBB34\uB98E \uAC01\uB3C4", SOLVER.angleTolerance);
      dragTo(s, node(names.footR), { x: at(s, names.kneeR).x, y: at(s, names.kneeR).y + 60 });
      ok(Math.abs(rule.value - value) > 0.2, "\uC0C8 \uAC01\uB3C4\uAC00 \uC800\uC7A5\uB418\uC5B4\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBA38\uB9AC(\uC6D02)\uB97C \uB04C\uC5B4\uB3C4 \uC6D0 \uBAA8\uC591\uC744 \uC720\uC9C0\uD55C\uB2E4", run() {
      const { scene: s, names } = stickman();
      dragTo(s, node(names.headTop), { x: 80, y: -90 });
      checkScene(s);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBA38\uB9AC \uC548\uCABD\uC744 \uB04C\uBA74 \uBA38\uB9AC\uB294 \uAE30\uC6B8\uC9C0 \uC54A\uACE0 \uD3C9\uD589\uC774\uB3D9\uD558\uACE0, \uBAB8\uC740 \uBAA9\uC5D0 \uC774\uC5B4\uC9C4 \uB9CC\uD07C\uB9CC \uB530\uB77C\uC628\uB2E4", run() {
      const { scene: s, names, ids } = stickman();
      const before = cloneScene(s);
      ok(dragTo(s, circle(ids.head), { x: -30, y: -20 }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
      const c = s.circles[0];
      for (const id of [c.top, c.bottom, c.left, c.right, c.center]) {
        close(at(s, id).x - at(before, id).x, -30, `\uBA38\uB9AC \uB178\uB4DC ${id} x \uC774\uB3D9`, 0.1);
        close(at(s, id).y - at(before, id).y, 5, `\uBA38\uB9AC \uB178\uB4DC ${id} y \uC774\uB3D9`, 0.1);
      }
      const foot = Math.hypot(at(s, names.footL).x - at(before, names.footL).x, at(s, names.footL).y - at(before, names.footL).y);
      ok(foot < 10, `\uBC1C\uC740 \uAC70\uC758 \uC81C\uC790\uB9AC\uC5EC\uC57C \uD568(${foot.toFixed(1)}px)`);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBAA9\uC744 \uACE0\uC815\uD558\uACE0 \uBA38\uB9AC \uC548\uCABD\uC744 \uB04C\uBA74 \uBA38\uB9AC\uB9CC \uBAA9\uC744 \uCD95\uC73C\uB85C \uB3C8\uB2E4", run() {
      const { scene: s, names, ids } = stickman();
      at(s, names.neck).fixed = true;
      const before = cloneScene(s);
      dragTo(s, circle(ids.head), { x: 80, y: 0 });
      checkScene(s);
      close(at(s, s.circles[0].center).x, 25, "\uBA38\uB9AC \uC911\uC2EC x", 0.2);
      for (const k of ["neck", "hip", "shoulder", "handL", "footR"]) {
        close(Math.hypot(at(s, names[k]).x - at(before, names[k]).x, at(s, names[k]).y - at(before, names[k]).y), 0, `${k} \uC774\uB3D9`, 0.01);
      }
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uAE38\uC774 \uBCC0\uACBD\uC73C\uB85C \uBA38\uB9AC \uC548\uCABD\uC744 \uB04C\uBA74 \uBAB8\uD1B5 \uB9C1\uD06C\uB9CC \uB298\uACE0 \uBA38\uB9AC\uB9CC \uC6C0\uC9C1\uC778\uB2E4", run() {
      const { scene: s, names, ids } = stickman();
      const hip = { ...at(s, names.hip) };
      dragTo(s, circle(ids.head), { x: 20, y: -60 }, { lengthChange: true, editMode: true });
      checkScene(s);
      close(s.circles[0].height, 50, "\uBA38\uB9AC \uD06C\uAE30");
      close(at(s, names.hip).x - hip.x, 0, "\uACE8\uBC18 x \uC774\uB3D9", 0.1);
      close(at(s, names.hip).y - hip.y, 0, "\uACE8\uBC18 y \uC774\uB3D9", 0.1);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uAE38\uC774 \uBCC0\uACBD\uC73C\uB85C \uBA38\uB9AC \uD06C\uAE30\uB97C \uBC14\uAFD4\uB3C4 \uAC00\uB85C\uC138\uB85C \uBE44\uC728\uC744 \uC720\uC9C0\uD55C\uB2E4", run() {
      const { scene: s, names } = stickman();
      dragTo(s, node(names.headTop), { x: 0, y: -80 }, { lengthChange: true, editMode: true });
      const c = s.circles[0];
      ok(c.height > 60, "\uBA38\uB9AC\uAC00 \uCEE4\uC838\uC57C \uD568");
      close(c.width / c.height, 1, "\uAC00\uB85C\uC138\uB85C \uBE44\uC728", 5e-3);
      checkScene(s);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBAA9\uC744 \uACE0\uC815\uD558\uBA74 \uBA38\uB9AC\uAC00 \uBAA9\uC744 \uCD95\uC73C\uB85C \uB3C8\uB2E4", run() {
      const { scene: s, names } = stickman();
      at(s, names.neck).fixed = true;
      dragTo(s, node(names.headTop), { x: 200, y: 0 });
      checkScene(s);
      close(at(s, names.headTop).x, 50, "\uBA38\uB9AC \uAF2D\uB300\uAE30 x", 0.2);
      close(at(s, names.headTop).y, 0, "\uBA38\uB9AC \uAF2D\uB300\uAE30 y", 0.2);
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uB450 \uBC1C\uC744 \uACE0\uC815\uD558\uACE0 \uC190\uC744 \uBA40\uB9AC \uB04C\uBA74 \uAC08 \uC218 \uC788\uB294 \uACF3\uAE4C\uC9C0\uB9CC \uAC04\uB2E4", run() {
      const { scene: s, names } = stickman();
      at(s, names.footL).fixed = true;
      at(s, names.footR).fixed = true;
      const r = dragTo(s, node(names.handR), { x: 900, y: -300 });
      ok(!r.reached && !r.severe, "\uB3C4\uB2EC\uD558\uC9C0 \uBABB\uD558\uACE0 \uBA48\uCDB0\uC57C \uD568");
      checkScene(s);
      ok(at(s, names.handR).x > 120, "\uC190\uC774 \uBAA9\uD45C \uCABD\uC73C\uB85C \uCD5C\uB300\uD55C \uBED7\uC5B4\uC57C \uD568");
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBB34\uC791\uC704 \uB4DC\uB798\uADF8 150\uD68C", run() {
      shake(stickman().scene, { seed: 11, count: 150 });
    } },
    { group: "\uC2A4\uD2F1\uB9E8", name: "\uBC1C \uACE0\uC815 + \uAE38\uC774 \uBCC0\uACBD\uC744 \uC11E\uC740 \uBB34\uC791\uC704 \uB4DC\uB798\uADF8 150\uD68C", run() {
      const { scene: scene2, names } = stickman();
      shake(scene2, { seed: 12, count: 150, lengthChange: true, fix: [names.footL] });
    } },
    // ── 트러스 ─────────────────────────────────────────────
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uB178\uB4DC \uD558\uB098\uB97C \uB04C\uC5B4\uB3C4 \uC0BC\uAC01\uD615 \uBAA8\uC591\uC774 \uADF8\uB300\uB85C\uB2E4", run() {
      const { scene: s, names } = truss();
      const span = gap2(s, names.a, names.e);
      const r = dragTo(s, node(names.d), { x: 60, y: -120 });
      ok(r.reached, "\uBAA9\uD45C\uC5D0 \uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
      close(gap2(s, names.a, names.e), span, "\uB9C1\uD06C\uAC00 \uC5C6\uB294 \uB450 \uB178\uB4DC \uC0AC\uC774 \uAC70\uB9AC", 0.1);
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uD55C \uC810\uC744 \uACE0\uC815\uD558\uBA74 \uD1B5\uC9F8\uB85C \uD68C\uC804\uD55C\uB2E4", run() {
      const { scene: s, names } = truss();
      at(s, names.a).fixed = true;
      dragTo(s, node(names.c), { x: -90, y: 300 });
      checkScene(s);
      close(at(s, names.c).x, -90, "\uD68C\uC804\uD55C \uB05D x", 0.3);
      close(at(s, names.c).y, 220, "\uD68C\uC804\uD55C \uB05D y", 0.3);
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uB450 \uC810\uC744 \uACE0\uC815\uD558\uBA74 \uC6C0\uC9C1\uC774\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { scene: s, names } = truss();
      at(s, names.a).fixed = true;
      at(s, names.c).fixed = true;
      const before = { ...at(s, names.d) };
      dragTo(s, node(names.d), { x: 0, y: -200 });
      checkScene(s);
      close(Math.hypot(at(s, names.d).x - before.x, at(s, names.d).y - before.y), 0, "\uC6C0\uC9C1\uC778 \uAC70\uB9AC", 0.1);
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uB9C1\uD06C\uB97C \uB04C\uBA74 \uD3C9\uD589\uC774\uB3D9\uD55C\uB2E4", run() {
      const { scene: s, names } = truss();
      const l = findLink(s, names.a, names.b);
      const before = cloneScene(s);
      dragTo(s, linkItem(l.id, 0.3), { x: 40, y: 140 });
      checkScene(s);
      for (const id of [names.a, names.b]) {
        close(at(s, id).x - at(before, id).x, 40 - (-90 + 0.3 * 90), `\uB178\uB4DC ${id} x \uC774\uB3D9`, 0.1);
        close(at(s, id).y - at(before, id).y, 100, `\uB178\uB4DC ${id} y \uC774\uB3D9`, 0.1);
      }
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uACE0\uC815\uC810\uC774 \uC5C6\uC73C\uBA74 \uBA74\uC744 \uB04C \uB54C \uD1B5\uC9F8\uB85C \uD3C9\uD589\uC774\uB3D9\uD55C\uB2E4", run() {
      const { scene: s, names } = truss();
      const before = cloneScene(s);
      ok(dragTo(s, face(s.faces[0].id), { x: 5, y: 120 }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
      const move = { x: at(s, names.a).x - at(before, names.a).x, y: at(s, names.a).y - at(before, names.a).y };
      for (const id of [names.b, names.d]) {
        close(at(s, id).x - at(before, id).x, move.x, `\uB178\uB4DC ${id} x \uC774\uB3D9`, 0.1);
        close(at(s, id).y - at(before, id).y, move.y, `\uB178\uB4DC ${id} y \uC774\uB3D9`, 0.1);
      }
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uAF2D\uC9D3\uC810 \uD558\uB098\uAC00 \uACE0\uC815\uB41C \uBA74\uC740 \uADF8 \uC810\uC744 \uCD95\uC73C\uB85C \uB3C8\uB2E4", run() {
      const { scene: s, names } = truss();
      at(s, names.a).fixed = true;
      const start = { x: -30, y: 25 };
      const d = new DragSession(s, face(s.faces[0].id), start);
      const radius = Math.hypot(60, 15);
      ok(d.move({ x: -90, y: 40 - radius }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
      d.end();
      checkScene(s);
      ok(at(s, names.a).x === -90 && at(s, names.a).y === 40, "\uACE0\uC815\uC810\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
      const turn = -Math.PI / 2 + Math.atan2(15, 60);
      close(at(s, names.b).x, -90 + 90 * Math.cos(turn), "\uB3CC\uC544\uAC04 \uAF2D\uC9D3\uC810 x", 0.2);
      close(at(s, names.b).y, 40 + 90 * Math.sin(turn), "\uB3CC\uC544\uAC04 \uAF2D\uC9D3\uC810 y", 0.2);
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uB2E4\uB978 \uC0BC\uAC01\uD615\uC758 \uB178\uB4DC\uAC00 \uACE0\uC815\uC774\uC5B4\uB3C4 \uBA74\uC744 \uB04C\uBA74 \uADF8 \uC810\uC744 \uCD95\uC73C\uB85C \uB3C8\uB2E4", run() {
      const { scene: s, names } = truss();
      at(s, names.c).fixed = true;
      const before = { ...at(s, names.a) };
      dragTo(s, face(s.faces[0].id), { x: 60, y: 200 });
      checkScene(s);
      ok(at(s, names.c).x === 90 && at(s, names.c).y === 40, "\uACE0\uC815\uC810\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
      ok(Math.hypot(at(s, names.a).x - before.x, at(s, names.a).y - before.y) > 60, "\uBA74\uC774 \uB3CC\uC544\uC57C \uD568");
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uAF2D\uC9D3\uC810 \uB458\uC774 \uACE0\uC815\uB41C \uC0BC\uAC01\uD615\uC740 \uC81C\uC790\uB9AC\uC5D0 \uC788\uACE0, \uC14B \uB2E4 \uACE0\uC815\uC774\uBA74 \uAC70\uBD80\uD55C\uB2E4", run() {
      const { scene: s, names } = truss();
      at(s, names.a).fixed = true;
      at(s, names.d).fixed = true;
      const before = cloneScene(s);
      dragTo(s, face(s.faces[0].id), { x: 0, y: 200 });
      checkScene(s);
      for (const n of s.nodes) close(Math.hypot(n.x - at(before, n.id).x, n.y - at(before, n.id).y), 0, `\uB178\uB4DC ${n.id} \uC774\uB3D9`, 0.1);
      at(s, names.b).fixed = true;
      ok(!dragTo(s, face(s.faces[0].id), { x: 0, y: 200 }).ok, "\uAC70\uBD80\uD574\uC57C \uD568");
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uAE38\uC774 \uBCC0\uACBD\uC740 \uB044\uB294 \uB178\uB4DC\uC758 \uB9C1\uD06C\uB9CC \uBC14\uAFBC\uB2E4", run() {
      const { scene: s, names } = truss();
      const before = cloneScene(s);
      dragTo(s, node(names.d), { x: -60, y: -90 }, { lengthChange: true, editMode: true });
      checkScene(s);
      for (const l of s.links) {
        const old = before.links.find((k) => k.id === l.id).length;
        if (l.a !== names.d && l.b !== names.d) close(l.length, old, `\uB9C1\uD06C ${l.id} \uAE38\uC774`);
      }
      close(gap2(s, names.a, names.d), Math.hypot(30, 130), "\uC0C8 \uAE38\uC774");
      close(findLink(s, names.a, names.d).maxLength, Math.hypot(30, 130), "\uC0C8 \uCD5C\uB300 \uAE38\uC774");
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uBB34\uC791\uC704 \uB4DC\uB798\uADF8 150\uD68C", run() {
      shake(truss().scene, { seed: 21, count: 150 });
    } },
    { group: "\uD2B8\uB7EC\uC2A4", name: "\uAE38\uC774 \uBCC0\uACBD\uC744 \uC11E\uC740 \uBB34\uC791\uC704 \uB4DC\uB798\uADF8 150\uD68C", run() {
      shake(truss().scene, { seed: 22, count: 150, lengthChange: true });
    } },
    // ── 폐곡선 ─────────────────────────────────────────────
    { group: "\uD3D0\uACE1\uC120", name: "\uAF2D\uC9D3\uC810\uC744 \uB04C\uC5B4\uB3C4 \uACE0\uB9AC\uAC00 \uB04A\uC5B4\uC9C0\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { scene: s, names } = polygon();
      const r = dragTo(s, node(names.p1), { x: 90, y: -150 });
      ok(r.reached, "\uBAA9\uD45C\uC5D0 \uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uD3D0\uACE1\uC120", name: "\uBC18\uB300\uD3B8\uC744 \uACE0\uC815\uD558\uACE0 \uB04C\uBA74 \uC77C\uC9C1\uC120\uAE4C\uC9C0\uB9CC \uD3B4\uC9C4\uB2E4", run() {
      const { scene: s, names } = polygon();
      at(s, names.p4).fixed = true;
      dragTo(s, node(names.p1), { x: 0, y: -600 });
      checkScene(s);
      close(gap2(s, names.p1, names.p4), 225, "\uC138 \uB9C1\uD06C\uAC00 \uD3B4\uC9C4 \uAC70\uB9AC", 1.5);
    } },
    { group: "\uD3D0\uACE1\uC120", name: "\uC548\uCABD\uC73C\uB85C \uB20C\uB7EC \uC811\uC5C8\uB2E4 \uD3BC \uC218 \uC788\uB2E4", run() {
      const { scene: s, names } = polygon();
      at(s, names.p3).fixed = true;
      at(s, names.p5).fixed = true;
      ok(dragTo(s, node(names.p1), { x: 6, y: 40 }).reached, "\uC548\uCABD \uC704\uCE58\uC5D0 \uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
      ok(dragTo(s, node(names.p1), { x: 0, y: -70 }).reached, "\uBC14\uAE65 \uC704\uCE58\uC5D0 \uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uD3D0\uACE1\uC120", name: "\uAF2D\uC9D3\uC810 \uD558\uB098\uB97C \uACE0\uC815\uD558\uACE0 \uBA74\uC744 \uB04C\uBA74 \uBAA8\uC591\uC744 \uC720\uC9C0\uD55C \uCC44 \uADF8 \uC810\uC744 \uCD95\uC73C\uB85C \uB3C8\uB2E4", run() {
      const { scene: s, names } = polygon();
      at(s, names.p4).fixed = true;
      const pivot = { ...at(s, names.p4) };
      const across = gap2(s, names.p1, names.p3);
      dragTo(s, face(s.faces[0].id), { x: 90, y: 75 });
      checkScene(s);
      ok(at(s, names.p4).x === pivot.x && at(s, names.p4).y === pivot.y, "\uACE0\uC815\uC810\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
      close(at(s, names.p1).x, 150, "\uB9DE\uC740\uD3B8 \uAF2D\uC9D3\uC810 x", 0.3);
      close(gap2(s, names.p1, names.p3), across, "\uB300\uAC01\uC120 \uAE38\uC774", 0.1);
    } },
    { group: "\uD3D0\uACE1\uC120", name: "\uAF2D\uC9D3\uC810 \uB458\uC744 \uACE0\uC815\uD558\uACE0 \uBA74\uC744 \uB04C\uBA74 \uB098\uBA38\uC9C0\uB9CC \uAE38\uC774\uB97C \uC9C0\uD0A4\uBA70 \uC6C0\uC9C1\uC778\uB2E4", run() {
      const { scene: s, names } = polygon();
      at(s, names.p3).fixed = true;
      at(s, names.p4).fixed = true;
      const before = cloneScene(s);
      dragTo(s, face(s.faces[0].id), { x: 40, y: 10 });
      checkScene(s);
      for (const id of [names.p3, names.p4]) ok(at(s, id).x === at(before, id).x && at(s, id).y === at(before, id).y, "\uACE0\uC815\uC810\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
      ok(at(s, names.p6).x - at(before, names.p6).x > 20, "\uC790\uC720\uB85C\uC6B4 \uAF2D\uC9D3\uC810\uC774 \uB530\uB77C\uC640\uC57C \uD568");
    } },
    { group: "\uD3D0\uACE1\uC120", name: "\uBCC0\uC744 \uB04C\uBA74 \uACE0\uB9AC \uC804\uCCB4\uAC00 \uB530\uB77C\uC628\uB2E4", run() {
      const { scene: s, names } = polygon();
      dragTo(s, linkItem(findLink(s, names.p1, names.p2).id), { x: 160, y: -120 });
      checkScene(s);
    } },
    { group: "\uD3D0\uACE1\uC120", name: "\uBB34\uC791\uC704 \uB4DC\uB798\uADF8 150\uD68C", run() {
      shake(polygon().scene, { seed: 31, count: 150 });
    } },
    { group: "\uD3D0\uACE1\uC120", name: "\uD55C \uC810 \uACE0\uC815 + \uAE38\uC774 \uBCC0\uACBD\uC744 \uC11E\uC740 \uBB34\uC791\uC704 \uB4DC\uB798\uADF8 150\uD68C", run() {
      const { scene: scene2, names } = polygon();
      shake(scene2, { seed: 32, count: 150, lengthChange: true, fix: [names.p4] });
    } },
    { group: "\uD3D0\uACE1\uC120", name: "12\uAC01\uD615 \uBB34\uC791\uC704 \uB4DC\uB798\uADF8 100\uD68C", run() {
      shake(polygon(12).scene, { seed: 33, count: 100 });
    } },
    // ── 원 ─────────────────────────────────────────────────
    { group: "\uC6D0", name: "\uACE0\uC815\uC810 \uC5C6\uB294 \uC6D04\uB294 \uC911\uC2EC\uC744 \uB450\uACE0 \uD55C \uCD95\uB9CC \uB298\uC5B4\uB09C\uB2E4", run() {
      const { s, c } = circle4();
      dragTo(s, node(c.top), { x: 20, y: -60 }, { lengthChange: true, editMode: true });
      checkScene(s);
      close(at(s, c.center).x, 0, "\uC911\uC2EC x");
      close(at(s, c.center).y, 0, "\uC911\uC2EC y");
      close(c.width, 60, "\uAC00\uB85C \uC9C0\uB984");
    } },
    { group: "\uC6D0", name: "\uBC18\uB300\uD3B8\uC774 \uACE0\uC815\uC774\uBA74 \uADF8 \uC810\uC744 \uCD95\uC73C\uB85C \uD68C\uC804\uD558\uACE0 \uB298\uC5B4\uB09C\uB2E4", run() {
      const { s, c } = circle4();
      at(s, c.bottom).fixed = true;
      dragTo(s, node(c.top), { x: 50, y: -45 }, { lengthChange: true, editMode: true });
      checkScene(s);
      close(at(s, c.top).x, 50, "\uC704 \uB178\uB4DC x");
      close(c.height, Math.hypot(50, 70), "\uC138\uB85C \uC9C0\uB984");
    } },
    { group: "\uC6D0", name: "\uC9C1\uAC01 \uB178\uB4DC \uD558\uB098\uAC00 \uACE0\uC815\uC774\uBA74 \uD06C\uAE30\uB97C \uB450\uACE0 \uD68C\uC804\uD55C\uB2E4", run() {
      const { s, c } = circle4();
      at(s, c.right).fixed = true;
      dragTo(s, node(c.top), { x: 60, y: -60 }, { lengthChange: true, editMode: true });
      checkScene(s);
      close(c.height, 50, "\uC138\uB85C \uC9C0\uB984");
      close(c.width, 60, "\uAC00\uB85C \uC9C0\uB984");
    } },
    { group: "\uC6D0", name: "\uB458 \uC774\uC0C1 \uACE0\uC815\uC774\uBA74 \uD604\uC7AC \uCD95\uC73C\uB85C\uB9CC \uB298\uC5B4\uB09C\uB2E4", run() {
      const { s, c } = circle4();
      at(s, c.left).fixed = true;
      at(s, c.right).fixed = true;
      dragTo(s, node(c.top), { x: 80, y: -70 }, { lengthChange: true, editMode: true });
      checkScene(s);
      close(at(s, c.top).x, 0, "\uC704 \uB178\uB4DC x");
      close(at(s, c.top).y, -70, "\uC704 \uB178\uB4DC y");
    } },
    { group: "\uC6D0", name: "\uC911\uC2EC\uC744 \uC9C0\uB098\uCCD0 \uB04C\uC5B4\uB3C4 \uC811\uD788\uAC70\uB098 \uB4A4\uC9D1\uD788\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { s, c } = circle4();
      dragTo(s, node(c.top), { x: 3, y: 60 }, { lengthChange: true, editMode: true });
      checkScene(s);
      const two = stickman();
      dragTo(two.scene, node(two.names.headTop), { x: 0, y: 40 }, { lengthChange: true });
      checkScene(two.scene);
    } },
    { group: "\uC6D0", name: "\uACE0\uC815 \uB178\uB4DC\uC5D0 \uB9C1\uD06C\uB85C \uB9E4\uB2EC\uB9B0 \uC6D0\uC740 \uD3C9\uC18C\uC5D0\uB294 \uB3CC\uACE0, \uAE38\uC774 \uBCC0\uACBD \uB54C\uB294 \uACE0\uC815\uC774\uB2E4", run() {
      const { s, c } = circle4();
      const anchor = addNode(s, 0, 65, { fixed: true });
      addLink(s, c.bottom, anchor);
      dragTo(s, node(c.top), { x: 90, y: 40 });
      checkScene(s);
      ok(Math.abs(at(s, c.bottom).x) > 5, "\uC544\uB798 \uB178\uB4DC\uAC00 \uB3CC\uC544\uC57C \uD568");
      const bottom = { ...at(s, c.bottom) };
      const top = at(s, c.top);
      dragTo(s, node(c.top), { x: top.x + 20, y: top.y - 10 }, { lengthChange: true, editMode: true });
      checkScene(s);
      close(Math.hypot(at(s, c.bottom).x - bottom.x, at(s, c.bottom).y - bottom.y), 0, "\uC544\uB798 \uB178\uB4DC\uAC00 \uC6C0\uC9C1\uC778 \uAC70\uB9AC");
    } },
    { group: "\uC6D0", name: "\uC77C\uBC18 \uBAA8\uB4DC\uC5D0\uC11C\uB294 \uCD5C\uB300 \uC9C0\uB984\uC744 \uB118\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { s, c } = circle4();
      dragTo(s, node(c.top), { x: 0, y: -12 }, { lengthChange: true });
      close(c.height, 24, "\uC904\uC778 \uC138\uB85C \uC9C0\uB984");
      at(s, c.bottom).fixed = true;
      dragTo(s, node(c.top), { x: 0, y: -300 }, { lengthChange: true });
      close(c.height, 50, "\uCD5C\uB300 \uC138\uB85C \uC9C0\uB984");
      checkScene(s);
    } },
    { group: "\uC6D0", name: "\uBB34\uC791\uC704 \uB4DC\uB798\uADF8 120\uD68C(\uAE38\uC774 \uBCC0\uACBD \uD3EC\uD568)", run() {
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
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uB05D\uC744 \uB04C\uBA74 \uC911\uC2EC\uC740 \uC81C\uC790\uB9AC, \uC591\uCABD\uC774 \uAC19\uC740 \uBE44\uC728\uB85C \uC900\uB2E4", run() {
      const { s, p, m, q } = bar({ a: 40, b: 20, maxA: 40, maxB: 20 });
      dragTo(s, node(p), { x: -10, y: -10 });
      checkScene(s);
      close(at(s, m).x, 0, "\uC911\uC2EC x");
      close(gap2(s, m, q), Math.hypot(10, 10) / 2, "\uC14B\uC9F8 \uCABD \uAE38\uC774");
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uC904\uC778 \uD314\uC744 \uB2E4\uC2DC \uCD5C\uB300 \uAE38\uC774\uAE4C\uC9C0 \uB298\uB9AC\uACE0, \uADF8\uB2E4\uC74C\uC5D0\uB294 \uC911\uC2EC\uC774 \uB04C\uB824\uC628\uB2E4", run() {
      const { s, p, m, la, lb } = bar();
      dragTo(s, node(p), { x: -12, y: 0 });
      dragTo(s, node(p), { x: -40, y: 0 });
      close(s.links.find((l) => l.id === la).length, 40, "\uB2E4\uC2DC \uB298\uB9B0 \uAE38\uC774");
      close(at(s, m).x, 0, "\uC911\uC2EC x");
      dragTo(s, node(p), { x: -100, y: 0 });
      checkScene(s);
      close(at(s, m).x, -60, "\uB04C\uB824\uC628 \uC911\uC2EC x", 0.2);
      close(s.links.find((l) => l.id === lb).length, 40, "\uC14B\uC9F8 \uCABD \uAE38\uC774");
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uCD5C\uB300 \uAE38\uC774\uAC00 \uB2E4\uB974\uBA74 \uBA3C\uC800 \uB2FF\uB294 \uCABD\uC5D0\uC11C \uBA48\uCD98\uB2E4", run() {
      const { s, p, m, la, lb } = bar({ a: 20, b: 20, maxA: 60, maxB: 30 });
      at(s, m).fixed = true;
      dragTo(s, node(p), { x: -200, y: 0 });
      checkScene(s);
      close(s.links.find((l) => l.id === la).length, 30, "\uCCAB \uCABD \uAE38\uC774");
      close(s.links.find((l) => l.id === lb).length, 30, "\uC14B\uC9F8 \uCABD \uAE38\uC774");
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uBC18\uB300\uCABD \uB05D\uC774 \uACE0\uC815\uC774\uBA74 \uC911\uC2EC\uC774 \uBE44\uC728 \uC704\uCE58\uB85C \uAC04\uB2E4", run() {
      const { s, p, m, q } = bar({ a: 40, b: 20, maxA: 60, maxB: 30 });
      at(s, q).fixed = true;
      dragTo(s, node(p), { x: -10, y: 24 });
      checkScene(s);
      close(at(s, m).x, 10, "\uC911\uC2EC x");
      close(at(s, m).y, 8, "\uC911\uC2EC y");
      dragTo(s, node(p), { x: -300, y: 0 });
      checkScene(s);
      close(gap2(s, p, q), 90, "\uC591\uCABD \uCD5C\uB300 \uAE38\uC774\uC758 \uD569", 0.2);
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uC911\uC2EC\uC744 \uB04C\uBA74 \uAE38\uC774 \uBCC0\uACBD \uC0C1\uD0DC\uC5D0\uC11C\uB3C4 \uB450 \uAE38\uC774\uB97C \uC720\uC9C0\uD55C\uB2E4", run() {
      for (const lengthChange2 of [false, true]) {
        const { s, p, m, q } = bar({ a: 40, b: 20, maxA: 80, maxB: 80 });
        dragTo(s, node(m), { x: 30, y: 50 }, { lengthChange: lengthChange2, editMode: true });
        checkScene(s);
        close(gap2(s, p, m), 40, "\uCCAB \uCABD \uAE38\uC774");
        close(gap2(s, m, q), 20, "\uC14B\uC9F8 \uCABD \uAE38\uC774");
      }
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uC911\uC2EC\uC744 \uB04C\uBA74 \uC591 \uB05D\uC740 \uAE38\uC774 \uBE44\uC728\uACFC \uC77C\uC9C1\uC120\uC744 \uC9C0\uD0A4\uBA70 \uAC01\uC790 \uC790\uC5F0\uC2A4\uB7FD\uAC8C \uB530\uB77C\uC628\uB2E4", run() {
      const slide = (s2, id, dx, dy) => {
        const p = { ...at(s2, id) };
        const d = new DragSession(s2, node(id), p);
        for (let i = 1; i <= 20; i++) {
          ok(d.move({ x: p.x + dx * i / 20, y: p.y + dy * i / 20 }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
          checkScene(s2);
        }
        d.end();
      };
      for (const forearm of [false, true]) {
        const { s: s2, p, m, q } = bar({ a: 40, b: 20, maxA: 40, maxB: 20 });
        if (forearm) addLink(s2, p, addNode(s2, -40, 30));
        const before = cloneScene(s2);
        slide(s2, m, 0, 60);
        close(gap2(s2, p, m), 40, "\uCCAB \uCABD \uAE38\uC774");
        close(gap2(s2, m, q), 20, "\uC14B\uC9F8 \uCABD \uAE38\uC774");
        const moved = (id) => Math.hypot(at(s2, id).x - at(before, id).x, at(s2, id).y - at(before, id).y);
        ok(Math.abs(moved(p) - moved(q)) > 1, "\uC591 \uB05D\uC774 \uB611\uAC19\uC774 \uC6C0\uC9C1\uC77C \uD544\uC694\uB294 \uC5C6\uC74C");
      }
      const { scene: s, names } = stickman();
      slide(s, names.shoulder, 0, 50);
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uD55C\uCABD \uB05D\uC774 \uACE0\uC815\uC774\uBA74 \uC911\uC2EC\uC744 \uB04C \uB54C \uACE0\uC815\uC810\uC744 \uCD95\uC73C\uB85C \uB3C8\uB2E4", run() {
      const { s, p, m } = bar();
      at(s, p).fixed = true;
      ok(dragTo(s, node(m), { x: -40, y: 90 }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
      close(at(s, m).x, -40, "\uC911\uC2EC x", 0.2);
      close(at(s, m).y, 40, "\uC911\uC2EC y", 0.2);
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728: \uB2E4\uB978 \uB178\uB4DC\uC5D0 \uB04C\uB824\uAC08 \uB54C\uB294 \uAE38\uC774\uB97C \uC720\uC9C0\uD55C\uB2E4", run() {
      const { s, p, m } = bar({ maxA: 80, maxB: 80 });
      const tip = addNode(s, -40, 30);
      addLink(s, p, tip);
      dragTo(s, node(tip), { x: -5, y: 10 });
      checkScene(s);
      close(gap2(s, p, m), 40, "\uCCAB \uCABD \uAE38\uC774");
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728\uACFC \uAC01\uB3C4\uAC00 \uAC19\uC740 \uC911\uC2EC\uC5D0 \uC788\uC5B4\uB3C4 \uD568\uAED8 \uC9C0\uCF1C\uC9C4\uB2E4", run() {
      const { s, p, m, q } = bar();
      const leg = addNode(s, 10, 40);
      addLink(s, m, leg);
      ok(addRule(s, "angle", [p, m, leg]).ok, "\uAC01\uB3C4 \uADDC\uCE59 \uCD94\uAC00");
      dragTo(s, node(leg), { x: -30, y: 30 });
      checkScene(s);
      const value = s.rules.find((r) => r.type === "angle").value;
      dragTo(s, node(q), { x: 20, y: -30 });
      checkScene(s);
      ok(Math.abs(s.rules.find((r) => r.type === "angle").value - value) > 0.1, "\uBE44\uC728\uC744 \uB530\uB77C \uC6C0\uC9C1\uC778 \uCCAB \uB178\uB4DC\uC758 \uC0C8 \uAC01\uB3C4\uAC00 \uC800\uC7A5\uB418\uC5B4\uC57C \uD568");
    } },
    { group: "\uADDC\uCE59", name: "\uAC01\uB3C4\uC758 \uCCAB \uB178\uB4DC\uAC00 \uACE0\uC815\uC774\uC5B4\uB3C4 \uBE44\uC728\uC758 \uB05D\uC744 \uB04C\uBA74 \uC911\uC2EC\uC740 \uC81C\uC790\uB9AC\uB2E4", run() {
      for (const held of ["\uC5C6\uC74C", "\uC601\uAD6C", "\uC784\uC2DC"]) {
        for (const pull of ["first", "third"]) {
          const { s, p, m, q } = bar();
          const leg = addNode(s, 0, 40);
          addLink(s, m, leg);
          ok(addRule(s, "angle", [leg, m, q]).ok, "\uAC01\uB3C4 \uADDC\uCE59 \uCD94\uAC00");
          if (held === "\uC601\uAD6C") at(s, leg).fixed = true;
          const value = () => s.rules.find((r) => r.type === "angle").value;
          const before = value();
          const id = pull === "first" ? p : q;
          const x = Math.sign(at(s, id).x) * 15;
          const result = dragTo(s, node(id), { x, y: 15 }, { tempFixed: held === "\uC784\uC2DC" ? [leg] : [] });
          checkScene(s);
          ok(result.reached, `${held} \uACE0\uC815: \uBAA9\uD45C\uC5D0 \uB3C4\uB2EC\uD574\uC57C \uD568`);
          close(at(s, m).x, 0, `${held} \uACE0\uC815: \uC911\uC2EC x`);
          close(at(s, m).y, 0, `${held} \uACE0\uC815: \uC911\uC2EC y`);
          if (held === "\uC5C6\uC74C") close(value(), before, "\uCCAB \uB178\uB4DC\uAC00 \uB3CC\uC544 \uC0AC\uC774\uAC01\uC744 \uC9C0\uCF1C\uC57C \uD568", 1e-3);
          else ok(Math.abs(value() - before) > 0.1, `${held} \uACE0\uC815: \uC0C8 \uAC01\uB3C4\uAC00 \uC800\uC7A5\uB418\uC5B4\uC57C \uD568`);
        }
      }
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728 \uADDC\uCE59\uB07C\uB9AC \uC774\uC5B4\uC9C0\uBA74 \uC5F0\uC1C4\uD574\uC11C \uBCC0\uD55C\uB2E4", run() {
      const { s, p, q, m } = bar();
      const m2 = addNode(s, 40, 30);
      const r2 = addNode(s, 40, 60);
      addLink(s, q, m2);
      addLink(s, m2, r2);
      ok(addRule(s, "ratio", [q, m2, r2]).ok, "\uB458\uC9F8 \uBE44\uC728 \uADDC\uCE59 \uCD94\uAC00");
      dragTo(s, node(p), { x: -36, y: -6 });
      checkScene(s);
      close(at(s, m).x, 0, "\uCCAB \uC911\uC2EC x");
      close(at(s, m2).y, 30, "\uB458\uC9F8 \uC911\uC2EC y");
      close(at(s, q).y, 6, "\uB530\uB77C\uC628 \uB05D y");
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728 \uADDC\uCE59\uB07C\uB9AC \uB9C1\uD06C\uB97C \uD568\uAED8 \uC4F0\uBA74 \uC774\uC5B4\uC9C4 \uB9C1\uD06C\uB3C4 \uAC19\uC740 \uBE44\uC728\uB85C \uBCC0\uD55C\uB2E4", run() {
      for (const [pick, x] of [["elbowR", 20], ["elbowL", -20], ["handL", -50]]) {
        const { scene: s, names: n } = stickman();
        ok(addRule(s, "ratio", [n.shoulder, n.elbowL, n.handL]).ok, "\uB458\uC9F8 \uBE44\uC728 \uADDC\uCE59 \uCD94\uAC00");
        const center = { ...at(s, n.shoulder) };
        const value = s.rules.at(-1).value;
        const result = dragTo(s, node(at(s, n[pick]).id), { x, y: 16 });
        ok(result.ok && result.reached, `${pick}: \uBAA9\uD45C\uC5D0 \uB2FF\uC544\uC57C \uD568`);
        checkScene(s);
        close(findLink(s, n.elbowL, n.handL).length, value * findLink(s, n.shoulder, n.elbowL).length, `${pick}: \uC774\uC5B4\uC9C4 \uB9C1\uD06C \uAE38\uC774`);
        if (pick !== "handL") close(Math.hypot(at(s, n.shoulder).x - center.x, at(s, n.shoulder).y - center.y), 0, `${pick}: \uC911\uC2EC \uC774\uB3D9`);
      }
    } },
    { group: "\uADDC\uCE59", name: "\uCD94\uAC00\uD560 \uB54C \uC798\uBABB\uB41C \uC120\uD0DD\uC744 \uAC70\uBD80\uD55C\uB2E4", run() {
      const { s, p, m, q } = bar();
      const n = addNode(s, 0, 50);
      ok(!addRule(s, "ratio", [p, m, q]).ok, "\uC911\uBCF5 \uBE44\uC728 \uADDC\uCE59 \uAC70\uBD80");
      ok(!addRule(s, "ratio", [p, m, n]).ok, "\uB9C1\uD06C\uAC00 \uC5C6\uB294 \uBE44\uC728 \uADDC\uCE59 \uAC70\uBD80");
      ok(!addRule(s, "slider", [n, p, q]).ok, "\uB9C1\uD06C\uAC00 \uC544\uB2CC \uC120\uBD84 \uAC70\uBD80");
      ok(!addRule(s, "angle", [p, m, p]).ok, "\uAC19\uC740 \uB178\uB4DC \uAC70\uBD80");
      ok(addRule(s, "slider", [n, p, m]).ok, "\uC2AC\uB77C\uC774\uB354 \uCD94\uAC00");
      close(onSegment2(s, n, p, m).off, 0, "\uC2AC\uB77C\uC774\uB354\uAC00 \uC120\uBD84 \uC704\uB85C \uC62E\uACA8\uC9D0");
      ok(!addRule(s, "slider", [n, m, q]).ok, "\uC774\uBBF8 \uC2AC\uB77C\uC774\uB354\uC778 \uB178\uB4DC \uAC70\uBD80");
    } },
    { group: "\uADDC\uCE59", name: "\uBE44\uC728 \uADDC\uCE59\uC744 \uCD94\uAC00\uD558\uBA74 \uC14B\uC9F8 \uB178\uB4DC\uAC00 \uAE38\uC774\uB97C \uC720\uC9C0\uD55C \uCC44 \uB9DE\uC740\uD3B8\uC73C\uB85C \uAC04\uB2E4", run() {
      const s = createScene();
      const p = addNode(s, -30, 0);
      const m = addNode(s, 0, 0);
      const q = addNode(s, 5, 20);
      addLink(s, p, m);
      addLink(s, m, q);
      const length2 = gap2(s, m, q);
      ok(addRule(s, "ratio", [p, m, q]).ok, "\uADDC\uCE59 \uCD94\uAC00");
      close(at(s, q).x, length2, "\uC62E\uACA8\uC9C4 \uC14B\uC9F8 \uB178\uB4DC x", 0.1);
      checkScene(s);
      at(s, q).fixed = true;
    } },
    { group: "\uADDC\uCE59", name: "\uC62E\uAE38 \uB178\uB4DC\uAC00 \uACE0\uC815\uC774\uBA74 \uADDC\uCE59\uC744 \uAC70\uBD80\uD558\uACE0 \uC7A5\uBA74\uC744 \uADF8\uB300\uB85C \uB454\uB2E4", run() {
      const s = createScene();
      const p = addNode(s, -30, 0);
      const m = addNode(s, 0, 0);
      const q = addNode(s, 5, 20, { fixed: true });
      addLink(s, p, m);
      addLink(s, m, q);
      const n = addNode(s, -10, 40, { fixed: true });
      const before = JSON.stringify(s);
      ok(!addRule(s, "ratio", [p, m, q]).ok, "\uACE0\uC815\uB41C \uC14B\uC9F8 \uB178\uB4DC \uAC70\uBD80");
      ok(!addRule(s, "slider", [n, p, m]).ok, "\uACE0\uC815\uB41C \uC2AC\uB77C\uC774\uB354 \uB178\uB4DC \uAC70\uBD80");
      ok(JSON.stringify(s) === before, "\uC7A5\uBA74\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
      const c = addNode(s, 0, 0);
      ok(!addRule(s, "angle", [p, m, c]).ok, "\uACB9\uCE5C \uB178\uB4DC \uAC70\uBD80");
      ok(!addRule(s, "angle", [p, m, m]).ok, "\uAC19\uC740 \uB178\uB4DC \uAC70\uBD80");
    } },
    { group: "\uADDC\uCE59", name: "\uAE38\uC774 \uB54C\uBB38\uC5D0 \uC62E\uAE38 \uC218 \uC5C6\uC73C\uBA74 \uAC70\uBD80\uD558\uACE0 \uC7A5\uBA74\uC744 \uADF8\uB300\uB85C \uB454\uB2E4", run() {
      const s = createScene();
      const a = addNode(s, 0, 0);
      const b = addNode(s, 100, 0);
      const n = addNode(s, 50, 60);
      const anchor = addNode(s, 50, 90, { fixed: true });
      addLink(s, a, b);
      addLink(s, n, anchor);
      const before = JSON.stringify(s);
      ok(!addRule(s, "slider", [n, a, b]).ok, "\uB2FF\uC9C0 \uC54A\uB294 \uC2AC\uB77C\uC774\uB354 \uAC70\uBD80");
      ok(JSON.stringify(s) === before, "\uC7A5\uBA74\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
    } },
    { group: "\uADDC\uCE59", name: "\uADDC\uCE59\uC744 \uC9C0\uC6B0\uBA74 \uB354\uB294 \uC801\uC6A9\uB418\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { s, p, m, q } = bar();
      const rule = s.rules[0].id;
      removeRule(s, rule);
      ok(s.rules.length === 0, "\uADDC\uCE59\uC774 \uC5C6\uC5B4\uC57C \uD568");
      const before = { ...at(s, q) };
      dragTo(s, node(p), { x: -20, y: 34 });
      checkScene(s);
      close(Math.hypot(at(s, q).x - before.x, at(s, q).y - before.y), 0, "\uC14B\uC9F8 \uB178\uB4DC \uC774\uB3D9", 8);
      ok(Math.abs(angleAt(s, p, m, q) - Math.PI) > 0.3, "\uC77C\uC9C1\uC120\uC774 \uC544\uB2C8\uC5B4\uB3C4 \uB428");
    } },
    // ── 공통 ───────────────────────────────────────────────
    { group: "\uACF5\uD1B5", name: "\uC77C\uBC18 \uBAA8\uB4DC \uAE38\uC774 \uBCC0\uACBD\uC740 1px\uBD80\uD130 \uCD5C\uB300 \uAE38\uC774\uAE4C\uC9C0\uB2E4", run() {
      const s = createScene();
      const a = addNode(s, 0, 0, { fixed: true });
      const b = addNode(s, 50, 0);
      const id = addLink(s, a, b);
      const l = s.links.find((k) => k.id === id);
      dragTo(s, node(b), { x: 0.2, y: 0 }, { lengthChange: true });
      ok(l.length >= 0.95 && l.length < 2, `\uD558\uD55C \uADFC\uCC98\uAE4C\uC9C0 \uC904\uC5B4\uC57C \uD568(${l.length.toFixed(2)})`);
      dragTo(s, node(b), { x: 300, y: 0 }, { lengthChange: true });
      close(l.length, 50, "\uCD5C\uB300 \uAE38\uC774");
      dragTo(s, node(b), { x: 90, y: 0 }, { lengthChange: true, editMode: true });
      close(l.maxLength, 90, "\uD3B8\uC9D1 \uBAA8\uB4DC\uC758 \uC0C8 \uCD5C\uB300 \uAE38\uC774");
    } },
    { group: "\uACF5\uD1B5", name: "\uACE0\uC815\uC810\uC5D0 \uB9E4\uB2EC\uB9B0 \uB178\uB4DC\uB294 \uBC18\uB300\uD3B8\uAE4C\uC9C0 \uC6D0\uC744 \uB530\uB77C \uB3C8\uB2E4", run() {
      const s = createScene();
      const a = addNode(s, 0, 0, { fixed: true });
      const b = addNode(s, 50, 0);
      addLink(s, a, b);
      ok(dragTo(s, node(b), { x: -200, y: 0 }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
      close(at(s, b).x, -50, "x");
    } },
    { group: "\uACF5\uD1B5", name: "\uACE7\uAC8C \uD3B4\uC9C4 \uD314\uB3C4 \uB2E4\uC2DC \uC811\uD78C\uB2E4", run() {
      const s = createScene();
      const a = addNode(s, 0, 0, { fixed: true });
      const b = addNode(s, 50, 0);
      const c = addNode(s, 100, 0);
      addLink(s, a, b);
      addLink(s, b, c);
      ok(dragTo(s, node(c), { x: 40, y: 0 }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uACF5\uD1B5", name: "\uB9C1\uD06C\uB97C \uC7A1\uC740 \uACF3\uC774 \uC190\uAC00\uB77D\uC744 \uADF8\uB300\uB85C \uB530\uB77C\uAC04\uB2E4", run() {
      const { scene: s, names } = truss();
      const l = findLink(s, names.a, names.b);
      const d = new DragSession(s, { kind: "link", id: l.id }, { x: -60, y: 45 });
      ok(d.move({ x: -20, y: 105 }).reached, "\uB3C4\uB2EC\uD574\uC57C \uD568");
      d.end();
      checkScene(s);
      close(at(s, names.a).x, -50, "\uC67C\uCABD \uB05D x", 0.1);
      close(at(s, names.a).y, 100, "\uC67C\uCABD \uB05D y", 0.1);
    } },
    { group: "\uACF5\uD1B5", name: "\uB9C8\uC9C0\uB9C9 \uD655\uC778\uC774 \uB9C1\uD06C, \uC6D0, \uADDC\uCE59\uC758 \uC624\uCC28\uB97C \uBAA8\uB450 \uC7A1\uC544\uB0B8\uB2E4", run() {
      const error = (break_) => {
        const { scene: s, names } = stickman();
        const { start, index, variants } = compile(s, { item: node(names.neck), target: { x: 0, y: 0 } });
        const move = (id) => {
          start[2 * index.get(id)] += 9;
          start[2 * index.get(id) + 1] += 9;
        };
        if (break_) move(break_(names, s));
        return largestError(start, variants.at(-1).constraints);
      };
      ok(error(null) < 0.01, "\uC815\uC0C1 \uC790\uC138\uB294 \uC624\uCC28\uAC00 \uC5C6\uC5B4\uC57C \uD568");
      ok(error((n) => n.footL) > SOLVER.severe, "\uB9C1\uD06C \uAE38\uC774 \uC624\uCC28");
      ok(error((n, s) => s.circles[0].right) > SOLVER.severe, "\uC6D0 \uBAA8\uC591 \uC624\uCC28");
      ok(error((n) => n.shoulder) > SOLVER.severe, "\uC2AC\uB77C\uC774\uB354\uC640 \uBE44\uC728 \uC624\uCC28");
    } },
    { group: "\uACF5\uD1B5", name: "\uC784\uC2DC \uACE0\uC815 \uB178\uB4DC\uB294 \uC6C0\uC9C1\uC774\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { scene: s, names } = stickman();
      const hip = { ...at(s, names.hip) };
      dragTo(s, node(names.handL), { x: -200, y: -200 }, { tempFixed: [names.hip] });
      checkScene(s);
      ok(at(s, names.hip).x === hip.x && at(s, names.hip).y === hip.y, "\uACE8\uBC18\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
    } },
    { group: "\uACF5\uD1B5", name: "\uB2E8\uACC4 \uC218\uB97C \uC81C\uD55C\uD574\uB3C4 \uC774\uC5B4\uC11C \uBD80\uB974\uBA74 \uAC19\uC740 \uBAA9\uD45C\uC5D0 \uB3C4\uB2EC\uD55C\uB2E4", run() {
      const { scene: s, names } = stickman();
      const p = at(s, names.handR);
      const d = new DragSession(s, node(names.handR), { x: p.x, y: p.y }, { maxSteps: 3 });
      let r = d.move({ x: 160, y: -60 });
      ok(r.pending, "\uD55C \uBC88\uC5D0 \uB2E4 \uAC00\uC9C0 \uC54A\uC544\uC57C \uD568");
      for (let i = 0; i < 40 && r.pending; i++) r = d.move({ x: 160, y: -60 });
      d.end();
      ok(r.reached, "\uACB0\uAD6D \uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uACF5\uD1B5", name: "\uACC4\uC0B0 \uC2DC\uAC04\uC744 \uC81C\uD55C\uD574\uB3C4 \uC815\uC0C1 \uC704\uCE58\uB9CC \uB3CC\uB824\uC8FC\uACE0 \uC774\uC5B4\uC11C \uB3C4\uB2EC\uD55C\uB2E4", run() {
      const { scene: s, names } = stickman();
      const p = at(s, names.handR);
      const d = new DragSession(s, node(names.handR), { x: p.x, y: p.y }, { maxMs: 0 });
      let r = d.move({ x: 160, y: -60 });
      ok(r.pending, "\uD55C \uBC88\uC5D0 \uB2E4 \uAC00\uC9C0 \uC54A\uC544\uC57C \uD568");
      for (let i = 0; i < 200 && r.pending; i++) {
        ok(r.ok && r.error < EPS, "\uC911\uAC04 \uC704\uCE58\uB3C4 \uAE38\uC774\uB97C \uC9C0\uCF1C\uC57C \uD568");
        r = d.move({ x: 160, y: -60 });
      }
      d.end();
      ok(r.reached, "\uACB0\uAD6D \uB3C4\uB2EC\uD574\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uACF5\uD1B5", name: "\uC194\uBC84\uB294 \uC7A5\uBA74\uC744 \uACE0\uCE58\uC9C0 \uC54A\uB294\uB2E4", run() {
      const { scene: s, names } = stickman();
      const before = JSON.stringify(s);
      const r = solve(s, { item: node(names.handL), target: { x: -100, y: -100 } });
      ok(r.ok && JSON.stringify(s) === before, "\uC7A5\uBA74\uC774 \uADF8\uB300\uB85C\uC5EC\uC57C \uD568");
    } },
    { group: "\uACF5\uD1B5", name: "\uC22B\uC790\uAC00 \uC544\uB2CC \uBAA9\uD45C\uB294 \uBC84\uB9AC\uACE0 \uC790\uC138\uB97C \uC720\uC9C0\uD55C\uB2E4", run() {
      const { scene: s, names } = stickman();
      const r = solve(s, { item: node(names.handL), target: { x: NaN, y: 0 } });
      ok(r.severe && !r.ok, "\uC2EC\uAC01 \uC624\uCC28\uB85C \uC54C\uB824\uC57C \uD568");
      checkScene(s);
    } },
    { group: "\uACF5\uD1B5", name: "\uB4DC\uB798\uADF8 \uC911 \uAE38\uC774 \uBCC0\uACBD\uC744 \uCF30\uB2E4 \uAEBC\uB3C4 \uC790\uC138\uAC00 \uD280\uC9C0 \uC54A\uB294\uB2E4", run() {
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
      for (const n of s.nodes) close(Math.hypot(n.x - at(pose, n.id).x, n.y - at(pose, n.id).y), 0, `\uB178\uB4DC ${n.id} \uC774\uB3D9`, 0.1);
    } },
    { group: "\uACF5\uD1B5", name: "\uB178\uB4DC 100\uAC1C \uD2B8\uB7EC\uC2A4\uB97C \uB044\uB294 \uACC4\uC0B0\uC774 \uD55C \uD504\uB808\uC784(16.7ms) \uC548\uC5D0 \uB05D\uB09C\uB2E4", run() {
      const s = createScene();
      const ids = [];
      for (let i = 0; i < 100; i++) ids.push(addNode(s, i * 15, i % 2 ? -26 : 0));
      for (let i = 0; i < 99; i++) addLink(s, ids[i], ids[i + 1]);
      for (let i = 0; i < 98; i++) addLink(s, ids[i], ids[i + 2]);
      addFace(s, ids.slice(0, 3));
      at(s, ids[0]).fixed = true;
      const session2 = new DragSession(s, node(ids[99]), { ...at(s, ids[99]) });
      const from = { ...at(s, ids[99]) };
      const times = [];
      for (let i = 1; i <= 40; i++) {
        const t = performance.now();
        session2.move({ x: from.x - i * i * 0.1, y: from.y + i * 8 });
        times.push(performance.now() - t);
      }
      session2.end();
      checkScene(s);
      times.sort((p, q) => p - q);
      ok(times[20] < 16.7, `\uC911\uAC04\uAC12 ${times[20].toFixed(1)}ms`);
      return `\uC911\uAC04\uAC12 ${times[20].toFixed(1)}ms`;
    } }
  ];

  // src/solver-test.js
  var $ = (id) => document.getElementById(id);
  var HINT = "\uB178\uB4DC, \uB9C1\uD06C, \uC6D0, \uBA74\uC744 \uB04C\uC5B4 \uBCF4\uC138\uC694. \uB178\uB4DC\uB97C \uB450 \uBC88 \uB204\uB974\uBA74 \uACE0\uC815\uB429\uB2C8\uB2E4.";
  var RULE_LABELS = { slider: "\uC2AC\uB77C\uC774\uB354", ratio: "\uC704\uD314 \uBE44\uC728", angle: "\uBB34\uB98E \uAC01\uB3C4" };
  var view = new View($("stage"));
  var model = MODELS[0];
  var scene = model.make().scene;
  var templates = [];
  var undo = [];
  var redo = [];
  var session = null;
  var snapshot = "";
  var target = null;
  var dirty = true;
  var working = false;
  var lengthButton = false;
  var altKey = false;
  var editMode = true;
  var lengthChange = () => lengthButton || altKey;
  var say = (text) => {
    $("message").textContent = text;
  };
  function record(before) {
    const now = JSON.stringify(scene);
    if (now === before) return;
    undo.push(before);
    if (undo.length > 100) undo.shift();
    redo = [];
  }
  function load(next2) {
    model = next2;
    scene = model.make().scene;
    templates = scene.rules.map((r) => ({ type: r.type, nodes: r.nodes }));
    undo = [];
    redo = [];
    session = null;
    view.fit(scene);
    say(HINT);
    $("error").textContent = "0.000px";
    refresh();
  }
  function travel(from, to) {
    if (session || !from.length) return;
    to.push(JSON.stringify(scene));
    scene = JSON.parse(from.pop());
    refresh();
  }
  var findRule = (t) => scene.rules.find((r) => r.type === t.type && r.nodes.join() === t.nodes.join());
  function refresh() {
    for (const b of $("models").children) b.setAttribute("aria-pressed", String(b.dataset.key === model.key));
    $("length").setAttribute("aria-pressed", String(lengthChange()));
    $("edit").setAttribute("aria-pressed", String(editMode));
    $("undo").disabled = !undo.length;
    $("redo").disabled = !redo.length;
    const box = $("rules");
    box.replaceChildren();
    const add = (label, on, act) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.setAttribute("aria-pressed", String(on));
      b.addEventListener("click", act);
      box.append(b);
    };
    for (const t of templates) {
      const rule = findRule(t);
      add(RULE_LABELS[t.type], Boolean(rule), () => toggleRule(t));
      if (t.type === "slider" && rule) add("\uC5B4\uAE68 \uC7A0\uAE08", rule.locked, () => toggleLock(rule.id));
    }
    $("rulebox").hidden = templates.length === 0;
    dirty = true;
  }
  function toggleRule(t) {
    if (session) return;
    const before = JSON.stringify(scene);
    const rule = findRule(t);
    if (rule) {
      removeRule(scene, rule.id);
      say(`${RULE_LABELS[t.type]} \uADDC\uCE59\uC744 \uAED0\uC2B5\uB2C8\uB2E4.`);
    } else {
      const result = addRule(scene, t.type, t.nodes);
      say(result.ok ? `${RULE_LABELS[t.type]} \uADDC\uCE59\uC744 \uCF30\uC2B5\uB2C8\uB2E4.` : `${result.reason}.`);
    }
    record(before);
    refresh();
  }
  function toggleLock(id) {
    if (session) return;
    const before = JSON.stringify(scene);
    const rule = scene.rules.find((r) => r.id === id);
    rule.locked = !rule.locked;
    say(rule.locked ? "\uC5B4\uAE68\uB97C \uBAB8\uD1B5\uC758 \uD604\uC7AC \uC704\uCE58\uC5D0 \uC7A0\uAC14\uC2B5\uB2C8\uB2E4." : "\uC5B4\uAE68 \uC7A0\uAE08\uC744 \uD480\uC5C8\uC2B5\uB2C8\uB2E4.");
    record(before);
    refresh();
  }
  function heldNodes(items) {
    return items.flatMap((i) => itemNodes(scene, i));
  }
  listen($("stage"), {
    pick: (p, touch) => view.pick(scene, p, touch),
    dragStart(item, p, held) {
      snapshot = JSON.stringify(scene);
      const next2 = new DragSession(scene, item, view.toScene(p), {
        lengthChange: lengthChange(),
        editMode,
        tempFixed: heldNodes(held),
        ...FRAME
      });
      if (next2.blocked) {
        say(`${next2.blocked}.`);
        return false;
      }
      session = next2;
      return true;
    },
    dragMove(p) {
      target = p;
      working = true;
      dirty = true;
    },
    dragEnd() {
      if (!session) return;
      while (working) step();
      session.end();
      session = null;
      target = null;
      record(snapshot);
      refresh();
    },
    heldChange(held) {
      if (!session) return;
      session.setOptions({ tempFixed: heldNodes(held) });
      working = true;
    },
    doubleTap(item) {
      const slider = scene.rules.find((r) => r.type === "slider" && r.nodes[0] === item.id);
      if (slider) {
        toggleLock(slider.id);
        return;
      }
      const before = JSON.stringify(scene);
      const n = getNode(scene, item.id);
      n.fixed = !n.fixed;
      say(n.fixed ? "\uB178\uB4DC\uB97C \uACE0\uC815\uD588\uC2B5\uB2C8\uB2E4." : "\uACE0\uC815\uC744 \uD480\uC5C8\uC2B5\uB2C8\uB2E4.");
      record(before);
      refresh();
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
  function step() {
    working = false;
    if (!session || !target || session.blocked) return;
    const began = performance.now();
    const result = session.move(view.toScene(target));
    $("time").textContent = `${(performance.now() - began).toFixed(1)}ms`;
    $("error").textContent = `${result.error.toFixed(3)}px`;
    working = result.pending;
    if (!result.pending) say(result.reached ? "\uBAA9\uD45C \uC704\uCE58\uC5D0 \uB3C4\uB2EC\uD588\uC2B5\uB2C8\uB2E4." : `${result.reason}.`);
    dirty = true;
  }
  function frame() {
    if (working) step();
    if (dirty) {
      dirty = false;
      view.draw(scene, { active: session?.item ?? null, pull: session ? target : null, base: false });
    }
    requestAnimationFrame(frame);
  }
  function setLength() {
    if (session) {
      session.setOptions({ lengthChange: lengthChange() });
      working = Boolean(target);
    }
    refresh();
  }
  function readColors() {
    const css = getComputedStyle($("stage"));
    for (const key of Object.keys(view.colors)) {
      $("probe").style.color = css.getPropertyValue(`--c-${key}`);
      view.colors[key] = getComputedStyle($("probe")).color;
    }
    dirty = true;
  }
  for (const m of MODELS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.key = m.key;
    b.textContent = m.label;
    b.addEventListener("click", () => {
      if (!session) load(m);
    });
    $("models").append(b);
  }
  $("length").addEventListener("click", () => {
    lengthButton = !lengthButton;
    say(lengthButton ? "\uAE38\uC774 \uBCC0\uACBD\uC744 \uCF30\uC2B5\uB2C8\uB2E4. \uB044\uB294 \uB178\uB4DC\uC758 \uB9C1\uD06C\uB098 \uC6D0\uC758 \uAE38\uC774\uAC00 \uBC14\uB01D\uB2C8\uB2E4." : "\uAE38\uC774 \uBCC0\uACBD\uC744 \uAED0\uC2B5\uB2C8\uB2E4.");
    setLength();
  });
  $("edit").addEventListener("click", () => {
    editMode = !editMode;
    if (session) session.setOptions({ editMode });
    say(editMode ? "\uD3B8\uC9D1 \uBAA8\uB4DC: \uAE38\uC774 \uBCC0\uACBD\uC5D0 \uCD5C\uB300 \uAE38\uC774 \uC81C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." : "\uC77C\uBC18 \uBAA8\uB4DC: \uAE38\uC774 \uBCC0\uACBD\uC740 \uCD5C\uB300 \uAE38\uC774\uAE4C\uC9C0\uB9CC \uB429\uB2C8\uB2E4.");
    refresh();
  });
  $("undo").addEventListener("click", () => travel(undo, redo));
  $("redo").addEventListener("click", () => travel(redo, undo));
  $("fit").addEventListener("click", () => {
    view.fit(scene);
    dirty = true;
  });
  $("reset").addEventListener("click", () => {
    if (session) return;
    const before = JSON.stringify(scene);
    scene = cloneScene(model.make().scene);
    record(before);
    view.fit(scene);
    say("\uCC98\uC74C \uBAA8\uC591\uC73C\uB85C \uB418\uB3CC\uB838\uC2B5\uB2C8\uB2E4.");
    refresh();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Alt") {
      e.preventDefault();
      if (!altKey) {
        altKey = true;
        setLength();
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) travel(redo, undo);
      else travel(undo, redo);
    } else if (e.ctrlKey && e.key.toLowerCase() === "y") {
      e.preventDefault();
      travel(redo, undo);
    }
  });
  addEventListener("keyup", (e) => {
    if (e.key === "Alt") {
      altKey = false;
      setLength();
    }
  });
  addEventListener("blur", () => {
    if (altKey) {
      altKey = false;
      setLength();
    }
  });
  var running = false;
  async function runCases() {
    if (running) return;
    running = true;
    const list = $("results");
    list.replaceChildren();
    $("report").hidden = false;
    let passed = 0;
    let failed = 0;
    let group = "";
    for (const c of CASES) {
      if (c.group !== group) {
        group = c.group;
        const h = document.createElement("li");
        h.className = "group";
        h.textContent = group;
        list.append(h);
      }
      $("summary").textContent = `${passed + failed} / ${CASES.length} \uAC80\uC0AC \uC911`;
      await new Promise((r) => setTimeout(r));
      const li = document.createElement("li");
      try {
        const note = c.run();
        passed++;
        li.textContent = note ? `${c.name} (${note})` : c.name;
      } catch (e) {
        failed++;
        li.className = "bad";
        li.textContent = `${c.name}: ${e.message}`;
      }
      list.append(li);
    }
    $("summary").textContent = failed ? `${CASES.length}\uAC1C \uC911 ${failed}\uAC1C \uC2E4\uD328` : `${CASES.length}\uAC1C \uBAA8\uB450 \uD1B5\uACFC`;
    running = false;
  }
  $("run").addEventListener("click", runCases);
  $("close").addEventListener("click", () => {
    $("report").hidden = true;
  });
  new ResizeObserver(() => {
    view.resize();
    dirty = true;
  }).observe($("stage"));
  new MutationObserver(readColors).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readColors);
  view.resize();
  readColors();
  load(MODELS[0]);
  requestAnimationFrame(frame);
})();
