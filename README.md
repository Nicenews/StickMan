# StickMan

- 객체 에디터 `index.html`: 스틱맨과 구조물을 만든다.
- 애니메이터 `animator.html`: 만든 객체를 여러 개 놓고 레이어와 포즈를 다룬다(명세서 11장, 1단계).

Stman3 객체 에디터: [요구사항명세서 v8](docs/requirements.md)을 구현한 2D 객체 에디터다.

## 실행

- PC: `index.html`을 더블클릭한다. 서버가 필요 없다.
- 태블릿: 이 폴더를 웹 서버(정적 호스팅)에 올려 브라우저로 연다. 파일 하나만 올리려면 `dist/editor.html`을 쓴다.
- 자동 검사: `npm test` (Node 20 이상, 설치할 패키지 없음)
- 소스를 고친 뒤 다시 묶기: `npm install` 후 `npm run build`
- 솔버만 시험하기: `solver-test.html`

## 구조

| 파일 | 내용 |
| --- | --- |
| `src/config.js` | 설정값 전부: 솔버, 편집, 배율, 잡는 반경, 포인터 입력 |
| `src/core/editor.js` | 에디터: 명령 실행, 선택, 모드, 도구, 끌기, 되돌리기, 이벤트 |
| `src/core/elements.js` | 요소의 추가, 삭제, 연결, 순서, 고정, 기준점 |
| `src/core/properties.js` | 좌표, 길이, 원의 크기, 색과 굵기 |
| `src/core/rules.js` | 규칙 추가와 거부 조건 |
| `src/core/file.js` | 저장 형식과 열기 전 검사 |
| `src/core/pose.js` | 포즈 읽기와 적용 |
| `src/core/history.js` | 되돌리기 기록. 같은 메서드를 가진 다른 방식으로 바꿀 수 있다 |
| `src/core/model.js` | 객체와 요소의 형태(JSDoc) |
| `src/core/solver.js`, `problem.js`, `motion.js`, `constraints.js`, `linear.js`, `drag.js` | 솔버와 끌기 |
| `src/view/view.js` | 캔버스 그리기, 좌표 변환, 확대·이동, 집기 판정 |
| `src/input/pointer.js` | 마우스·터치·펜 입력 |
| `src/anim/project.js` | 애니메이션 프로젝트의 형태, 좌표 변환, 포즈 |
| `src/anim/commands.js` | 레이어와 오브젝트 편집 명령 |
| `src/anim/animator.js` | 애니메이터의 선택, 끌기, 되돌리기, 이벤트 |
| `src/anim/project-file.js` | 프로젝트 파일의 저장과 검사 |
| `src/view/stage-view.js` | 여러 오브젝트와 레이어 그리기, 집기, 배치 손잡이 |
| `src/animator-main.js`, `src/ui/anim-panels.js`, `animator.html` | 애니메이터 화면 |
| `src/ui`, `src/main.js`, `index.html` | 버튼, 패널, 파일 열기·저장, 단축키 |
| `test` | 자동 검사. `SEED=5 npm test`처럼 무작위 편집의 씨앗을 바꿀 수 있다 |

`src/core`와 `src/anim`은 화면을 쓰지 않는다. `src/view`와 `src/input`은 `src/ui`를 모르므로 애니메이터에서 다시 쓸 수 있다.

## 명세서에 없어 정한 것

- 노드 좌표를 숫자로 넣으면 끌 때와 같은 규칙(길이, 고정, 길이 변경 상태)을 따른다.
- 원의 가로·세로를 숫자로 바꾸면 중심을 되도록 제자리에 둔다. 원2도 따로 바꿀 수 있고, 그 비율을 새 비율로 지킨다.
- 연결할 때 조금 어긋난 만큼은 길이를 지키며 자리를 맞춘다. 단단한 구조라 맞출 수 없으면 그 노드에 달린 링크의 길이를 바꾼다.
- 고정된 노드를 슬라이더로 만들면 그 자리에 잠근 슬라이더가 된다.
- 슬라이더 노드끼리는 연결할 수 없다.
- 삼각형과 사각형의 면은 자기 링크 바로 뒤에, 직접 만든 면은 맨 뒤에 놓는다.
- 저장하지 않은 변경이 있으면 데모를 불러올 때도 경고한다.
- New, Open, 데모 뒤에는 되돌리기 기록을 비운다.
- 파일의 좌표가 길이나 규칙 값과 1px 넘게 어긋나면 잘못된 파일로 본다.
- 어두운 배경에서는 어두운 요소가 보이도록 이어진 전체의 바깥 윤곽에 밝은 선을 두른다. 저장되는 색은 바뀌지 않는다.

## 이전 에디터

`stman3_editor_v5ui.html`은 다시 만들기 전의 에디터(v5.13)다. 참고용으로 남겨 두었으며 지금 코드와는 이어져 있지 않다.
