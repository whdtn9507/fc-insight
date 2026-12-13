# FC INSIGHT 파일 지도

## 읽는 순서

1. [README.md](../README.md)에서 실행 방법을 확인합니다.
2. 첫 화면은 [index.html](../index.html)과 [dashboard.js](../assets/js/pages/dashboard.js), 패치 비교는 [patch.html](../patch.html)과 [patch.js](../assets/js/pages/patch.js)부터 읽습니다.
3. [DATA_FLOW.md](DATA_FLOW.md)에서 예시 원본부터 브라우저까지의 흐름을 따라갑니다.

## 저장소 경계와 입출력

공개 원본은 루트 HTML, `broadcast/`, `assets/`, `content/`, `schemas/`, `config/`, `collector/`, `tests/`, `.github/`, `docs/`에 있습니다. `dist/`는 예시 배포용, `.release-dist/`는 승인 운영의 로컬 출력, `.venv/`는 로컬 도구와 검수 자료입니다. 비공개 수집 작업 공간은 독립 Git과 자체 파일 지도를 유지합니다.

아래 표는 주요 실행 파일의 입출력과 학습 항목입니다. 연결 파일·함수·수정 시점은 뒤의 상세 표와 함께 확인합니다.

| 경로 | 입력 → 출력 | 학습 기술 |
| --- | --- | --- |
| 루트 HTML 18개, `broadcast/index.html`, `broadcast/presentation.html` | 페이지 URL, 상대 경로와 페이지별 쿼리 → 랜드마크, 폼, 화면 골격 | 시맨틱 HTML, 독립 페이지, 접근성 |
| `assets/css/{tokens,reset,base,components}.css` | 디자인 토큰과 공통 HTML → 폰트, 레이아웃, 포커스, 컨트롤 | 캐스케이드, 변수, 반응형 |
| `assets/css/pages/` | 페이지별 DOM과 화면 너비 → 편집 목록, 표, 달력, 프레젠테이션 배치 | Grid, Flexbox, 미디어 쿼리 |
| `assets/js/content.js` | 상대 URL, JSON, 운영 모드 → 검증한 데이터와 공통 상태 DOM | Promise, jQuery, 모드·만료 확인 |
| `assets/js/site.js` | 모바일 메뉴의 클릭·키보드 이벤트 → 대화상자 열기·닫기·포커스 복귀 | dialog, 키보드 이벤트 |
| `assets/js/event-status.js`, `assets/js/event-calendar.js` | 일정과 현재 시각 → KST D-day·선택 날짜·달력 셀 | 날짜 계산, DOM·접근성 |
| `assets/js/catalog.js`, `assets/js/catalog-view.js` | 선수와 클래스, 검색어·페이지 → 결과 구간과 카드·링크 | 배열, URL, 이미지 폴백 |
| `assets/js/match-stats.js`, `assets/js/match-view.js` | 정제 경기·URL → 최근 경기 표본, 통계·KST 표기 | 순수 함수, 검증·집계 |
| `assets/js/pages/{dashboard,news-list,news-detail,patch-list,patch,events}.js` | 공통 콘텐츠, 조건·상세 ID → 요약·목록·상세·빈 상태 DOM | 정렬, 필터, 이벤트 |
| `assets/js/pages/{classes,players,player,owners,owner,match,status}.js` | 공통 색인·경기·상태 JSON → 목록·상세·상태 화면 | 페이지네이션, null·재시도 처리 |
| `assets/js/broadcast/{content,state,render,studio,presentation}.js` | 공통 콘텐츠와 큐·명령 → 고정 스냅샷, 슬라이드, 재생 상태 | 배열 변환, 탭 통신, 타이머 |
| `collector/{layout,validate,preview,release,build,audit}.py` | 템플릿, 예시 또는 승인 입력 → 검증 결과, HTML 및 JSON 산출물 | Python, 스키마, 승인·만료, 파일 감사 |
| `tests/`, `.github/workflows/build-deploy.yml` | 합성 입력과 실행 이벤트 → 검증 결과, 예시 Pages 아티팩트 | 회귀 테스트, CI와 수동 게시 |

정리 후보는 [CLEANUP_CANDIDATES.md](CLEANUP_CANDIDATES.md), 공개 전 확인은 [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md)에 기록합니다.

## 공개 운영 페이지 20개

기술은 HTML5입니다. 독립 프레젠테이션을 제외한 공개 페이지는 `header.html`, `footer.html` 템플릿 및 `site.js`에 연결됩니다. OBS 보류 화면과 Figma 시안은 기존 작업본에서 관리합니다.

| 파일 경로 | 파일명 | 역할 및 주요 영역 | 연결 파일 | 수정할 때 |
| --- | --- | --- | --- | --- |
| `index.html` | index.html | 대표 패치, 소식, 이벤트, 공통 데이터의 신규 클래스 최대 4개 | `dashboard.js`, `dashboard.css`, `content.js`, `event-status.js`, `catalog.js` | 홈 섹션이나 신규 클래스 연결 변경 |
| `notices.html` | notices.html | 공지 목록, 검색·분류, 더 보기 | `news-list.js`, `news.css`, `notice.html`, `updates.html` | 공지 탐색이나 검색 폼 변경 |
| `notice.html` | notice.html | 공지 요약, 핵심 항목, 확인 시각과 공식 출처 | `news-detail.js`, `news.css`, `notices.html` | 공지 상세의 본문과 링크 변경 |
| `updates.html` | updates.html | 업데이트 목록, 검색·분류, 더 보기 | `news-list.js`, `news.css`, `update.html`, `notices.html` | 업데이트 탐색이나 검색 폼 변경 |
| `update.html` | update.html | 업데이트 요약·핵심 항목, 발표일·적용일, 출처와 관련 패치 | `news-detail.js`, `news.css`, `updates.html`, `patch.html` | 업데이트 상세와 패치 연결 변경 |
| `patches.html` | patches.html | 최신 패치와 히스토리, 제목·요약 검색, 분류 | `patch-list.js`, `patch.css`, `content.js`, `patch.html` | 검색과 상세 연결 변경 |
| `patch.html` | patch.html | 변경 항목 6개 영역, 리비전, 분류, 출처 예시 | `patch.js`, `patch.css`, `content.js`, `patches.html` | 상세 영역이나 필터 변경 |
| `events.html` | events.html | 일정 상태, 분류·정렬, 월간 달력·목록 보기 | `events.js`, `event-status.js`, `event-calendar.js`, `event-calendar.css`, `news.css` | 일정 표시, 월 이동 또는 필터 변경 |
| `players.html` | players.html | 선수 이름 검색, 클래스 필터, 그리드·목록, 페이지 이동 | `players.js`, `catalog.js`, `catalog-view.js`, `player.html` | 선수 검색 조건이나 보기 변경 |
| `player.html` | player.html | 선수 이름·이미지, 클래스와 동일 선수의 다른 클래스 | `player.js`, `catalog-view.js`, `class.html` | 선수 ID 조회나 다른 클래스 링크 변경 |
| `classes.html` | classes.html | 전체 클래스, 검색, 신규 필터, 최초 확인일 | `classes.js`, `catalog-view.js`, `class.html` | 클래스 목록과 신규 필터 변경 |
| `class.html` | class.html | 클래스 상세, 최초 확인일, 소속 선수 검색·페이지네이션 | `players.js`, `catalog-view.js`, `classes.html`, `player.html` | 클래스 코드 조회나 소속 선수 검색 변경 |
| `owners.html` | owners.html | 등록 예시 검색과 확인 시각 | `owners.js`, `match-view.js`, `owner.html` | 검색과 등록 목록 표시 변경 |
| `owner.html` | owner.html | 프로필, 최근 20경기, 지표별 표본, 경기 유형·결과 탐색 | `owner.js`, `match-stats.js`, `match-view.js`, `match.html` | 분석 표본과 경기 목록 표시 변경 |
| `match.html` | match.html | 점수, 종료 유형, 구단주와 익명 상대 비교 | `match.js`, `match-stats.js`, `match-view.js`, `owner.html` | 상세 비교나 복귀 링크 변경 |
| `broadcast/index.html` | index.html | 웹 브리핑 편집·순서·미리보기·재생 설정 | `broadcast/studio.js`, `broadcast-studio.css`, `presentation.html` | 편집 조작이나 송출 시작 변경 |
| `broadcast/presentation.html` | presentation.html | 독립 16:9 스냅샷 출력과 전체 화면·키보드 조작 | `broadcast/presentation.js`, `broadcast-output.css` | 출력이나 제어 변경 |
| `status.html` | status.html | 소스별 건수, 갱신 목표와 수집 상태 | `status.js`, `content.js` | 상태 항목 또는 운영 모드 변경 |
| `about.html` | about.html | 서비스 소개와 출처 안내 | `status.html`, 공통 푸터 | 출처 및 운영 안내 변경 |
| `404.html` | 404.html | 잘못된 경로 안내 | `index.html` | 대체 탐색 경로 변경 |

## 화면 자산, 데이터, 빌드

| 파일 경로 | 파일명 | 기술과 주요 역할 | 연결 파일 | 수정할 때 |
| --- | --- | --- | --- | --- |
| `assets/js/pages/status.js` | status.js | JavaScript로 상태, KST 시각, 건수, 재시도 렌더링 | `status.html`, `content.js` | 상태 필드나 재시도 UI 변경 |
| `collector/preview.py` | preview.py | Python으로 로컬 전달 계약 검증과 메모리 응답 생성 | `site.schema.json`, `build.py`, `content.js` | 허용 필드와 미리보기 만료 규칙 변경 |
| `collector/release.py` | release.py | Python으로 승인, 해시, 소유자별 동의 및 만료를 검사 | `preview.py`, `build.py` | 운영 후보·승인 계약 변경 |
| `collector/audit.py` | audit.py | Python으로 산출물 허용 목록과 민감 필드·모드 검사 | `build.py`, `build-deploy.yml` | 공개 파일이나 데이터 정책 변경 |
| `tests/test_release.py` | test_release.py | Python unittest로 합성 운영 산출물·거부 조건 확인 | `release.py`, `audit.py` | 승인·만료·산출물 경계 변경 |

비공개 수집 코드와 기술 문서는 별도의 로컬 Git 작업 공간에서 관리합니다. 원본 명세·Figma 소스·OBS 보류 파일·착수 프롬프트는 기존 작업본에 보존합니다.

경로 열의 마지막 항목이 파일명입니다.

| 파일 경로 및 파일명 | 기술 | 역할 및 주요 함수·구성 | 연결 파일 | 수정할 때 |
| --- | --- | --- | --- | --- |
| `assets/css/tokens.css` | CSS | 색, 간격, 컨테이너, Pretendard의 `@font-face` | `PretendardVariable.woff2`, 모든 화면 스타일 | 디자인 시스템 토큰 변경 |
| `assets/css/reset.css` | CSS | 기본 여백, 상속, `[hidden]` 표시 규칙 | 모든 운영 HTML | 브라우저 기본값 정규화 |
| `assets/css/base.css` | CSS | 본문, 헤더·푸터, 모바일 메뉴, 포커스 | `header.html`, `footer.html`, `site.js` | 공통 레이아웃이나 접근성 변경 |
| `assets/css/components.css` | CSS | 버튼, 배지, 분류 필터, 출처 펼침, 상태 표시 | `content.js`, 운영 HTML | 여러 페이지가 공유하는 UI 변경 |
| `assets/css/pages/dashboard.css` | CSS | 대표 패치, 소식 그리드, 클래스, 상태 시연 | `index.html`, `dashboard.js` | 홈 전용 배치 변경 |
| `assets/css/pages/catalog.css` | CSS | 선수 그리드·목록, 클래스 편집형 목록, 상세, 대체 이미지 | 선수·클래스 HTML 4개, `catalog-view.js`, `index.html` | 가독성, 이미지 프레임과 조작 영역 변경 |
| `assets/css/pages/broadcast-studio.css` | CSS | 웹 브리핑 편집 패널·큐·재생 조작 | `broadcast/index.html`, `broadcast/studio.js` | 스튜디오 배치 변경 |
| `assets/css/pages/broadcast-output.css` | CSS | 16:9 프레임과 1920 기준 템플릿 타이포그래피 | `broadcast/presentation.html`, `broadcast/render.js` | 프레젠테이션과 미리보기 스타일 변경 |
| `assets/css/pages/event-calendar.css` | CSS | 7열 월간 달력, 기간 막대와 날짜 포커스 | `events.html`, `event-calendar.js` | 달력 레이아웃과 모바일 조작 영역 변경 |
| `assets/css/pages/news.css` | CSS | 소식 탭·검색·상세와 이벤트 목록·현황 | 소식 HTML 4개, `events.html` | 편집형 목록·본문 또는 이벤트 배치 변경 |
| `assets/css/pages/match-analysis.css` | CSS | 구단주 목록, 승무패 차트, 지표·경기 목록, 비교 표 | `owners.html`, `owner.html`, `match.html` | 경기 분석 배치나 반응형 표 변경 |
| `assets/css/pages/patch.css` | CSS | 패치 목록·검색, 상세 비교, 변경 항목 이동, 리비전 | `patches.html`, `patch.html` | 패치 목록·상세 배치 변경 |
| `assets/js/site.js` | JavaScript | 네이티브 `dialog` 열기·닫기·포커스 복귀 | 공통 헤더 | 전역 탐색 동작 변경 |
| `assets/js/content.js` | JavaScript, jQuery | `load`, `loadPlayers`, `loadOwnerRecords`, `element`, `link`, `badge`, `officialSource`, `checkedTime`, `sourceExample`, `showState`, `retry` | HTML의 `data-content`, `jquery-3.7.1.min.js`, 페이지 스크립트 | JSON 목록·색인·경기 요청 또는 공통 UI 정책 변경 |
| `assets/js/match-stats.js` | JavaScript | 순수 계산 `selectRecent`, `calculate`, `compare` | `owner.js`, `match.js`, `match-stats.test.cjs` | 표본·유효 결과·비율 계산 변경 |
| `assets/js/match-view.js` | JavaScript | `readKey`, `readFilters`, `ownerUrl`, `matchUrl`, `kstTime`, `resultBadge` | 구단주·경기 페이지와 `match-stats.js` | 공개 URL, KST 문구, 결과 표시 변경 |
| `assets/js/broadcast/content.js` | JavaScript | `catalog`, `load`, `resolve`, `defaultQueue`로 공통 데이터에서 슬라이드 구성 | 공통 JSON 로더, 이벤트·클래스·전적 계산 | 브리핑 항목이나 데이터 연결 변경 |
| `assets/js/broadcast/state.js` | JavaScript | `create`, `normalize`, `snapshot`, `step`과 탭 동기화·타이머 | `broadcast/studio.js`, `broadcast/presentation.js`, `broadcast.test.cjs` | 저장 스키마·재생 정책 변경 |
| `assets/js/broadcast/render.js` | JavaScript | `render`로 스튜디오·독립 프레임에 슬라이드 작성 | `broadcast/content.js`, `broadcast-output.css` | 템플릿·출처 라벨 변경 |
| `assets/js/broadcast/studio.js` | JavaScript | 큐 수정, 순서 키보드 조작, 스냅샷 시작·초기화 | `broadcast/index.html`, 방송 공통 모듈 | 편집·재생 조작 변경 |
| `assets/js/broadcast/presentation.js` | JavaScript | `run`, 직접 브리핑 URL, 전체 화면·키보드 | `broadcast/presentation.html`, 방송 공통 모듈 | 출력 제어·직접 URL 변경 |
| `assets/js/catalog.js` | JavaScript | `matchesName`, `paginate`, `debounce`, `isNew`, `newestClasses`, `detailId`, `updateUrl` | 선수·클래스 페이지, 대시보드 | 검색어·URL·신규 판정 또는 페이지 정책 변경 |
| `assets/js/catalog-view.js` | JavaScript | `image`, `classLink`, `playerCard`, `classRow`, `firstSeenElement` | `catalog.js`, `catalog.css`, 선수·클래스 페이지 | 이미지 대체, 카드나 관련 링크 변경 |
| `assets/js/event-status.js` | JavaScript | `calculate`, `formatDate`, `nextRefresh`, `spansDay` | `events.js`, `dashboard.js`, `event-calendar.js`, `site.json` | KST 상태·경계·날짜 형식 변경 |
| `assets/js/event-calendar.js` | JavaScript | `create`, `dateLabel`, 월 이동·주별 기간 막대 | `events.html`, `events.js`, `event-status.js`, `event-calendar.css` | 달력 날짜 선택과 키보드 탐색 변경 |
| `assets/js/pages/dashboard.js` | JavaScript | `renderFeatured`, `renderFeed`, `refreshEvents`, `selectState`, `run` | `index.html`, `content.js`, `event-status.js` | 홈 목록·대표 패치·이벤트 갱신 변경 |
| `assets/js/pages/players.js` | JavaScript | `renderResults`, `applySearch`, `renderClass`, `movePage`, `run` | `players.html`, `class.html`, `catalog.js`, `catalog-view.js` | 선수 검색·필터·보기·40건 페이지네이션 변경 |
| `assets/js/pages/player.js` | JavaScript | `renderPlayer`, `showMissing`, `run` | `player.html`, `catalog.js`, `catalog-view.js`, 선수 색인 | 상세 조회와 같은 선수의 다른 클래스 변경 |
| `assets/js/pages/classes.js` | JavaScript | `renderResults`, `refreshFilters`, `run` | `classes.html`, `catalog.js`, `catalog-view.js` | 클래스 검색·신규 필터 변경 |
| `assets/js/pages/owners.js` | JavaScript | `renderResults`, `updateSearch`, `run` | `owners.html`, `match-view.js`, `content.js` | 등록 목록 검색·복원 변경 |
| `assets/js/pages/owner.js` | JavaScript | `renderOwner`, `renderSummary`, `renderHistory`, `run` | `owner.html`, `match-stats.js`, `match-view.js` | 프로필·집계·유형·결과 필터 변경 |
| `assets/js/pages/match.js` | JavaScript | `comparisonRow`, `renderMatch`, `run` | `match.html`, `match-stats.js`, `match-view.js` | 구단주·경기 조회나 비교 행 변경 |
| `assets/js/pages/events.js` | JavaScript | `renderResults`, `compareEvents`, `updateFilters`, `refresh`, `run` | `events.html`, `event-status.js`, `event-calendar.js`, `content.js` | 보기 전환·필터·정렬·갱신 변경 |
| `assets/js/pages/news-list.js` | JavaScript | `renderRow`, `renderResults`, `updateFilters`, `run` | `notices.html`, `updates.html`, `content.js` | 검색·분류와 더 보기 변경 |
| `assets/js/pages/news-detail.js` | JavaScript | `renderArticle`, `showMissing`, `run` | `notice.html`, `update.html`, `content.js` | 단일 ID 선택, 핵심 내용이나 출처 변경 |
| `assets/js/pages/patch-list.js` | JavaScript | `renderLatest`, `renderResults`, `readFilters`, `updateFilters`, `run` | `patches.html`, `patch.html`, `content.js` | 최신순 정렬, 검색, 분류, URL 유지 변경 |
| `assets/js/pages/patch.js` | JavaScript | `changeArticle`, `renderChanges`, `renderPatch`, `run` | `patch.html`, `content.js` | 상세 ID 검증이나 비교 영역 변경 |
| `assets/vendor/jquery-3.7.1.min.js` | JavaScript | 공식 배포본, `$.ajax` | `content.js`, `jquery-LICENSE.txt` | 검증된 버전 교체 |
| `assets/vendor/jquery-LICENSE.txt` | 텍스트 | jQuery 라이선스 | jQuery 배포본 | 배포본·라이선스 버전 동기화 |
| `assets/vendor/PretendardVariable.woff2` | WOFF2 | 가변 글꼴 | `tokens.css`, `Pretendard-LICENSE.txt` | 글꼴 버전 교체 |
| `assets/vendor/Pretendard-LICENSE.txt` | 텍스트 | Pretendard 라이선스 | Pretendard 글꼴 | 글꼴·라이선스 버전 동기화 |
| `content/site.json` | JSON | 패치·소식·이벤트·선수·클래스, 등록 및 동의가 표시된 예시 구단주와 경기 | `site.schema.json`, `validate.py`, `build.py` | 예시 레코드 수정 |
| `schemas/site.schema.json` | JSON Schema | 필수 속성, 예시·공식 출처, 소식 날짜와 이벤트 일정, 변경 전 값 규칙 | `site.json`, `validate.py`, `test_phase01.py` | 데이터 계약 변경 |
| `config/pages.json` | JSON | 메뉴, 페이지 그룹과 독립 방송 경로 | `layout.py`, `build.py` | 페이지 추가 또는 메뉴 변경 |
| `collector/__init__.py` | Python | `collector` 패키지 진입 표식 | 세 CLI 모듈 | 패키지 설명 변경 |
| `collector/validate.py` | Python | `read_json`, `validate_content`, `load_validated`, `main` | `site.json`, `site.schema.json`, `requirements.txt` | 구조·중복·날짜 순서·관련 패치 검사 변경 |
| `collector/layout.py` | Python | `page_paths`, `navigation`, `render_layout`, `main` | `pages.json`, 두 공통 템플릿 | 공통 마크업 동기화 변경 |
| `collector/build.py` | Python | `ASSETS`, `player_indexes`, `owner_records`, `check_links`, `publish_file`, `build` | `layout.py`, `validate.py`, 워크플로 | 선수 색인·구단주 공개 범위나 허용 목록 변경 |
| `collector/templates/header.html` | HTML 템플릿 | 본문 바로가기, GNB, 모바일 메뉴 | `layout.py`, `pages.json`, `site.js` | 전체 헤더 갱신 후 레이아웃 동기화 |
| `collector/templates/footer.html` | HTML 템플릿 | 서비스 링크와 출처 고지 | `layout.py`, `status.html`, `about.html` | 전체 푸터 갱신 후 레이아웃 동기화 |
| `tests/test_phase01.py` | Python, unittest | `ContentValidationTests`, `SiteBuildTests` | 콘텐츠, 스키마, 빌드와 레이아웃 모듈 | 데이터·산출물 규칙 회귀 검증 |
| `tests/match-stats.test.cjs` | JavaScript, Node 내장 테스트 | 20경기 제한, 유효 결과, 정상 종료, 결측값과 합계 비율 | `match-stats.js` | 집계 규칙 회귀 검증 |
| `tests/broadcast.test.cjs` | JavaScript, Node 내장 테스트 | 스냅샷 복제, 상태 복구, 자동·수동 전환 | `broadcast/state.js` | 웹 브리핑 상태 회귀 검증 |
| `requirements.txt` | pip 요구사항 | JSON Schema 검증 라이브러리 버전 | `validate.py`, README, 워크플로 | Python 의존성 변경 |
| `.github/workflows/build-deploy.yml` | GitHub Actions YAML | `build`, 수동 실행의 `publish` 선택에 따라 동작하는 `deploy` | Python CLI, 테스트, `dist/` | CI·Pages 실행 조건 변경 |
| `.gitignore` | Git 설정 | 산출물, 가상환경, 캐시 및 로컬 환경 파일 제외 | `dist/`, `.venv/` | 새 로컬 생성물 분류 |

## 프로젝트 문서

| 파일 | 먼저 확인할 내용 |
| --- | --- |
| [README.md](../README.md) | 설치, 빌드, 실행, 작업 순서 |
| [AGENTS.md](../AGENTS.md) | 변경 전에 적용할 프로젝트 규칙 |
| [FC_INSIGHT_feature_spec_v1.0.md](FC_INSIGHT_feature_spec_v1.0.md) | v1.0 기능 명세와 검증 시나리오 |
| [design-system.md](design-system.md) | 디자인 토큰과 화면 원칙 |
| [FILE_MAP.md](FILE_MAP.md) | 실제 파일과 파일 간 연결 |
| [DATA_FLOW.md](DATA_FLOW.md) | 입력 검증, 빌드, 화면 처리 |
| [CHANGELOG.md](CHANGELOG.md) | 사용자에게 보이는 기능 변경 |
| [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) | 변경 이유, 실행한 테스트, 개발 잔여 작업 |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | 재현 가능한 오류 진단 |
| [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) | 공개 20페이지 QA 결과 |
| [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) | Preview 게시 승인과 확인 절차 |
| [CLEANUP_CANDIDATES.md](CLEANUP_CANDIDATES.md) | 정리 후보와 보존 기준 |
| [learning/README.md](learning/README.md) | 실제 코드 기반 학습 순서와 실습 |

## 중복·미사용 점검

- 산출물·가상환경·캐시를 제외한 원본 파일을 SHA-256으로 비교했으며 내용이 완전히 같은 파일은 없었습니다.
- 공통 헤더와 푸터의 반복은 각 HTML의 독립 실행을 위한 의도된 복제입니다. 변경은 템플릿에서 시작합니다. `dist/`의 HTML·자산은 빌드 결과입니다.
- 예시 패치 등은 운영 콘텐츠와 Figma 원본에 함께 존재합니다. 운영 화면은 `content/site.json`에서 생성한 JSON을 사용하고 참고본은 디자인·학습용으로 보존합니다.
- `assets/css/pages/dashboard.css`의 `.notice-arrow`, `.briefing-panel`은 현재 운영 마크업과 페이지 스크립트에서 참조를 찾지 못한 선택자입니다. 미사용 파일로 취급하거나 이번 범위에서 제거할 대상은 아닙니다.
- `.venv/`의 설치 파일과 브라우저 점검 스크립트·이미지, `__pycache__/`, `dist/`는 로컬 생성물입니다. 소스 파일별 설명과 수정은 원본 기준으로 관리합니다.
