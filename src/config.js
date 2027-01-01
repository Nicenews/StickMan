/**
 * 설정값. 감도, 허용 오차, 반복 횟수는 모두 여기서 관리한다(DEV-05).
 */

/** 솔버. 길이 단위는 객체 좌표의 px다. */
export const SOLVER = Object.freeze({
  // ── 정확도 ──
  /** 이 오차보다 작으면 제약을 만족한 것으로 본다 */
  tolerance: 0.005,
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
  minProgress: 0.0005,
  /** 한 단계를 받아들이는 최소 거리. 이보다 적게 가까워지면 멈춘다 */
  minStepGain: 0.00025,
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
  compliance: Object.freeze({ length: 1e-10, slider: 1e-8, ratio: 1e-7, angle: 1e-6 }),
});

/** 편집 명령. 길이 단위는 객체 좌표의 px다. */
export const EDIT = Object.freeze({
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
  connectReach: 16,
});

/** 화면 배율(INP-04) */
export const ZOOM = Object.freeze({ min: 0.25, max: 4, button: 1.25, wheel: 0.0015 });

/** 한 프레임에 솔버가 쓰는 한도. 남은 이동은 다음 프레임에 이어 간다. */
export const FRAME = Object.freeze({ maxSteps: 8, maxMs: 8 });

/**
 * 잡는 반경(화면 px, INP-01).
 * nodeCore 안은 언제나 노드, node까지는 가까운 링크나 원이 없을 때 노드다.
 * linkEnd는 링크 위에서 노드로 보는 양 끝의 비율이다.
 */
export const PICK = Object.freeze({
  mouse: Object.freeze({ node: 10, nodeCore: 10, link: 6 }),
  touch: Object.freeze({ node: 28, nodeCore: 18, link: 16 }),
  linkEnd: 0.35,
});

/** 포인터 입력. 거리는 화면 px, 시간은 ms다. */
export const POINTER = Object.freeze({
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
  takeoverPx: 8,
});

/** 애니메이터 */
export const ANIM = Object.freeze({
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
  autosaveMs: 800,
});
