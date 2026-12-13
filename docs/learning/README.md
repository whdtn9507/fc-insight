# FC INSIGHT 코드 학습

## v1.0 권장 학습 순서

| 순서 | 읽을 코드 | 로컬 실습 |
| --- | --- | --- |
| 1. HTML과 CSS 구조 | `index.html`, `assets/css/{tokens,base}.css` | 홈의 랜드마크를 찾고 간격 토큰이 모바일에 적용되는 위치를 확인합니다. |
| 2. JavaScript 변수와 자료형 | `assets/js/catalog.js` | 검색 문자열, 페이지 숫자, `null`에 서로 다른 입력을 넣고 결과를 관찰합니다. |
| 3. 조건문과 반복문 | `assets/js/event-calendar.js` | 종료일이 없는 이벤트가 달력에 표시되는 조건을 추적합니다. |
| 4. 함수 | `assets/js/event-status.js` | 같은 이벤트에 두 시각을 넣어 상태와 D-day 차이를 비교합니다. |
| 5. 배열과 객체 | `assets/js/match-stats.js` | 배열에 합성 경기 한 건을 추가해 표본과 승률의 변화를 확인합니다. |
| 6. DOM과 이벤트 | `assets/js/site.js`, `assets/js/pages/patch-list.js` | 메뉴를 키보드로 열고 포커스 복귀를 확인한 뒤 검색 입력 이벤트를 추적합니다. |
| 7. 비동기 처리와 JSON | `assets/js/content.js`, `assets/js/pages/status.js` | 개발자 도구에서 JSON 요청을 차단해 오류와 재시도 화면을 확인합니다. |
| 8. jQuery와 Vanilla JavaScript | `assets/js/content.js`, `assets/js/pages/players.js` | jQuery의 요청과 표준 DOM 렌더링이 만나는 Promise 경계를 찾아봅니다. |
| 9. Python과 API | `collector/build.py`, `collector/preview.py` | 공개 정적 JSON을 빌드해 HTTP에서 읽는 경로를 확인합니다. 실제 인증 실습은 비공개 학습 자료를 사용합니다. |
| 10. 데이터 정제와 검증 | `collector/validate.py`, `schemas/site.schema.json`, `collector/audit.py` | 복사한 예시 JSON에 잘못된 필드를 넣어 검증이 거부하는지 확인합니다. |
| 11. 테스트와 디버깅 | `tests/test_release.py`, `tests/match-stats.test.cjs` | 합성 승인 기한을 앞당기고 실패 메시지와 테스트 스택을 읽습니다. |
| 12. Git과 GitHub Actions | `.gitignore`, `.github/workflows/build-deploy.yml` | 별도 검토 브랜치에서 변경과 제외 경로를 확인하고 수동 게시 조건을 읽습니다. |
| 13. React 마이그레이션 준비 | `assets/js/broadcast/{state,render}.js` | 참고 시안의 Hook과 운영 모듈을 비교해 상태·화면·순수 계산의 경계를 그립니다. |

## 승인과 만료

같은 파일이라도 사용할 수 있는 목적과 기한은 다를 수 있습니다. Python 빌드는 검토한 데이터와 입력 데이터의 해시가 같은지 확인하고, 브라우저는 운영 모드와 유효 시각을 확인합니다. `tests/test_release.py`의 합성 fixture에서 승인 만료를 앞당겨 거부 조건을 실습할 수 있습니다.

## JSON이 화면으로 전달되는 과정

Python은 입력 자료형을 검사하고 화면용 JSON을 준비합니다. 브라우저의 `content.js`는 JSON을 읽고, `status.js`는 상태와 날짜를 DOM으로 옮깁니다. 예시 빌드의 `status.json`에서 한 항목을 골라 화면에 표시되는 경로를 따라가 보세요. HTTP 인증과 수집 코드는 비공개 백엔드 학습 문서에서 다룹니다.

v1.0 개발 중에는 변경한 코드와 관련된 부분만 메모합니다. 아래 순서는 서비스 화면을 직접 따라가며 읽는 데 맞췄습니다.

## 1. HTML과 JavaScript 연결

[패치 목록 HTML](../../patches.html)의 `id="patch-query"`를 찾고 [patch-list.js](../../assets/js/pages/patch-list.js)의 `byId("patch-query")`와 연결해 보세요. `addEventListener("input", updateFilters)`는 입력값이 바뀔 때 실행할 함수를 등록합니다. `const`는 재할당하지 않는 변수에, `let`은 분류 상태처럼 값이 바뀌는 변수에 사용합니다.

- `.map()`은 배열 항목을 각각 변환합니다. `matches.map(renderRow)`는 패치 객체를 화면 행으로 바꿉니다.
- `.filter()`는 조건을 만족하는 항목을 모읍니다. `.some()`은 패치의 변경 항목 중 분류가 일치하는 항목이 하나라도 있는지 확인합니다.
- `textContent`는 문자열을 화면 문구로 삽입합니다. `replaceChildren()`은 검색 조건이 바뀌면 이전 결과의 자리를 새 결과로 채웁니다.
- `??`는 값이 `null`이나 `undefined`일 때 기본값을 선택합니다.

## 2. JSON 요청과 API 처리

[content.js](../../assets/js/content.js)의 `load()`가 반환하는 Promise는 요청이 끝나면 응답이나 실패를 전달합니다. [patch.js](../../assets/js/pages/patch.js)의 `await load()`는 응답을 기다리고 `catch`는 실패 시 재시도 상태를 표시합니다. 이 프로젝트의 현재 요청 대상은 빌드된 정적 JSON입니다. [데이터 흐름](../DATA_FLOW.md)에서 원본, 검증, 공개 JSON까지의 연결과 이후 API 처리 경계를 확인하세요.

이벤트 상태 계산은 운영 코드의 [event-status.js](../../assets/js/event-status.js)에서 읽어 보세요. `Date.parse()`로 두 시점을 비교하면 시작·종료 상태를 구할 수 있습니다. 자정을 기준으로 세는 D-day는 UTC+09:00을 더해 날짜 단위로 나눈 뒤 차이를 구합니다.

## 3. React 컴포넌트와 상태의 경계

[브리핑 상태](../../assets/js/broadcast/state.js)와 [렌더러](../../assets/js/broadcast/render.js)가 주고받는 값을 살펴보세요. 이 분리는 향후 React의 상태와 표현 컴포넌트로 옮길 때 참고할 수 있습니다. 기존 작업본에는 React와 Hook을 따로 비교할 수 있는 Figma 원본이 있습니다.

## 4. TypeScript 타입과 런타임 검증

[공개 JSON 스키마](../../schemas/site.schema.json)의 경기 결과 값과 필수 속성을 확인해 보세요. TypeScript 타입의 개발 시 검사와 JSON Schema의 런타임 검증은 적용 시점이 다릅니다.

## 5. 작은 수정 실습

1. [site.json](../../content/site.json)의 예시 패치 요약 한 줄에 검색하기 쉬운 짧은 표현을 추가합니다.
2. `python -m collector.validate`와 `python -m collector.build`를 실행한 뒤 로컬 패치 목록에서 해당 표현을 검색합니다. 상세 화면에서 같은 요약을 찾습니다.
3. 목록에서 검색과 분류를 하나씩 바꾸며 주소의 `q`와 `category` 및 결과 건수를 비교합니다.
4. 여유가 있으면 [patches.html](../../patches.html)의 빈 결과 설명을 수정하고, 결과가 없는 검색어를 입력해 화면과 키보드 초기화 동작을 확인합니다.

실습은 별도 변경으로 관리하고 [파일 지도](../FILE_MAP.md)에서 수정한 파일과 연결 경로를 다시 확인합니다.

## 6. 선수 배열에서 찾고 나눠 표시하기

[players.js](../../assets/js/pages/players.js)는 `.filter()`로 이름과 클래스 조건을 모두 만족하는 선수를 모읍니다. [player.js](../../assets/js/pages/player.js)의 `.find()`는 `spid`가 일치하는 첫 선수를 찾고, `.map()`은 같은 `pid`의 다른 클래스 정보를 링크로 변환합니다. [catalog.js](../../assets/js/catalog.js)의 `paginate()`는 현재 페이지의 시작 위치부터 `.slice()`로 최대 40개를 가져옵니다.

`debounce()`는 새 입력이 올 때마다 이전 타이머를 취소합니다. 입력이 300ms 동안 멈추면 검색 조건을 적용하므로 글자마다 전체 목록을 다시 그리는 일을 줄입니다. 한글 조합이 끝난 뒤 검색을 예약합니다.

## 7. 경기 배열에서 통계 구하기

[match-stats.js](../../assets/js/match-stats.js)는 경기 하나를 객체, 경기 목록을 객체의 배열로 받습니다. `filter()`로 정상 종료나 유효한 승무패만 고르고, `map()`으로 평균에 쓸 값을 꺼냅니다. `reduce()`는 여러 경기의 값을 합계 하나로 모읍니다.

예를 들어 1회 시도 중 1회 성공하고 다른 경기에서 9회 시도 중 2회 성공하면, 전체 성공률은 합계인 3 ÷ 10으로 계산합니다. 조건문은 분모가 0이거나 값이 빠진 경기를 제외합니다. 표본이 없을 때 계산 함수는 `null`을 반환하고 화면 함수가 이를 미확인으로 표시합니다.

계산을 DOM에서 분리하면 같은 함수에 배열을 넣어 화면 없이 테스트할 수 있습니다. `node --test tests/match-stats.test.cjs`에서 0 득점과 결측값, 정상·비정상 종료를 비교해 보세요.

## 8. 웹 브리핑의 스냅샷과 탭 상태

[방송 상태 모듈](../../assets/js/broadcast/state.js)의 `snapshot()`은 `structuredClone()`으로 슬라이드 배열을 복제합니다. 편집 배열에 항목을 추가하거나 지워도 프레젠테이션이 읽는 배열은 그대로입니다.

`localStorage`는 새로고침 뒤 읽을 상태를 저장하고, BroadcastChannel과 storage 이벤트는 다른 탭에 변경을 알립니다. Web Locks를 사용하면 여러 탭 중 하나만 다음 전환을 예약할 수 있습니다. 끝 시각을 공유 상태에 기록하므로 제어 탭이 닫혀도 다음 탭이 남은 시간부터 이어서 처리합니다.
