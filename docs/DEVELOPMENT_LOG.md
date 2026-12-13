# FC INSIGHT 개발 기록

## 2026-12-14 ? Phase 06-2 Preview ???? ???

- dashboard.css? patch.css? ?? ? ? ?, player.html? ???? ? ? ??? ??????. ?? UTF-8? ??? ??? ??????.
- assets/vendor/Pretendard-LICENSE.txt 22?? ? ? ??? ??? ???? ??? ???? ?? ??? ??????. ?? ???? ???? ???? ?? ???? ?? ???? ?? ??? ???? ????.


## 2026-12-14 · Phase 06-1 Preview 연결 준비

- 기존 공개 원격을 별도 `Projects/fc-insight/`에 복제하고 `0771b3a`에서 `release/v1.0-preview` 로컬 브랜치를 만들었습니다.
- 공개 20페이지와 빌드 허용 자산, 검증 코드, 합성 데이터·테스트와 공개 문서만 복사했습니다. 기존 작업본과 비공개 로컬 저장소는 원위치에 보존했습니다.
- `README.md`, `.gitignore`, 개발 규칙·파일 지도·체크리스트와 변경 기록을 공개 범위에 맞게 갱신했습니다. 원본 상세 명세는 보존하고 이 체크아웃에는 공개 기능 요약을 제공합니다. OBS 회귀 테스트는 보류 원본 없이도 배포 제외 여부를 검증합니다.
- 공개 Python 25개, JavaScript 8개, 비공개 모의 Python 22개가 통과했습니다. 비공개 테스트 프로세스에서만 FC_INSIGHT_FRONTEND를 새 체크아웃으로 지정했습니다.
- 공개 파일 94개 중 Git 초기 커밋의 수정 파일 2개와 새 파일 92개를 검토했습니다. Chrome 390·1440px에서 공개 20페이지와 내부 URL 71개, 1920×1080 프레젠테이션을 확인했습니다. 예시 빌드 68개는 Phase 05 산출물과 바이트 단위로 일치합니다.
- 이 브랜치에 대한 커밋, 푸시, 원격 워크플로 실행과 Pages 활성화는 승인 대기 상태입니다.

## 2026-12-14 · Phase 05 최종 QA 및 배포 준비

| 구분 | 경로 | 변경 이유 |
| --- | --- | --- |
| 생성 | `docs/FINAL_QA_REPORT.md`, `docs/RELEASE_CHECKLIST.md`, `docs/CLEANUP_CANDIDATES.md` | 페이지·접근성·보안 검수 결과, 승인·호스트 파일 회수 절차, 미사용 후보 |
| 수정 | `assets/css/pages/dashboard.css`, `assets/css/pages/broadcast-studio.css` | 클래스 대체 숫자 대비와 브리핑 큐 버튼 터치 영역 |
| 수정 | `collector/audit.py`, `tests/test_release.py` | 기존 산출물의 허용 필드·출처·기한과 예시 일치 검증 |
| 수정 | `README.md`, `docs/{FILE_MAP,DATA_FLOW,DEVELOPMENT_LOG,CHANGELOG,TROUBLESHOOTING}.md`, `docs/learning/README.md` | 실행·입출력·검수·학습 순서 갱신 |

- 기존 파일 삭제·이동 없음. 공개 Python 25개, 비공개 모의 Python 22개, JavaScript 8개, 예시 빌드 HTML 20개 포함 68개 통과.
- Chrome 5개 너비 및 Edge 2개 너비에서 공개 20페이지와 내부 주소 71개를 검수했습니다. Chrome axe 40개 상태에서 수정 후 위반이 검출되지 않았습니다. Chrome 기능 회귀와 합성 운영 만료 검사도 통과했습니다.
- 다음 승인 범위는 Git 이력 보존 이관, 원격 수동 예시 빌드·게시입니다. 실제 인증·호스트 제거 훈련·공개 이용 조건은 운영 전 필수 확인이며 예약과 원격 전송은 비활성입니다.

## 2026-12-14 · Phase 04 실제 연동 준비와 로컬 자동화 검증

| 구분 | 경로 | 변경 이유 |
| --- | --- | --- |
| 생성 | `collector/release.py`, `collector/audit.py`, `tests/test_release.py` | 승인 해시·동의·만료 검증, 공개 파일 전체 감사와 합성 운영 테스트 |
| 수정 | `collector/build.py`, `collector/preview.py`, `.gitignore`, `.github/workflows/build-deploy.yml` | 단일 예시 빌드와 승인 운영 로컬 출력 분리, Pages 아티팩트 업로드 전 감사 |
| 수정 | `index.html`, `status.html`, `assets/js/content.js`, `assets/js/match-view.js`, `assets/js/pages/{dashboard,owner,owners,status}.js` | 운영 모드와 수집 시각, 만료·빈 상태, 유효 경기 유형 표시 |
| 수정 | `assets/js/broadcast/{render,studio,presentation}.js` | 운영 스냅샷을 브라우저 메모리에서 전달 |
| 수정 | `AGENTS.md`, `README.md`, `docs/{FILE_MAP,DATA_FLOW,CHANGELOG,DEVELOPMENT_LOG,TROUBLESHOOTING}.md`, `docs/learning/README.md` | 운영 조건과 파일·검증·학습 기록 |

- 기존 소스 파일의 삭제·이동은 없습니다. 공개 작업본에는 `.git`이 없고, 원격은 `main`의 초기 커밋 `0771b3a` 한 개입니다. 원격의 `.gitignore`와 `README.md`는 로컬과 달랐으며 원격에 없는 공개 후보 파일 128개를 확인했습니다. 로컬 비공개 저장소는 독립 Git 작업 공간이며 초기 커밋과 원격이 아직 없습니다.
- 공개 Python 24개, 비공개 모의 Python 22개, JavaScript 8개 통과. 공개 예시 빌드 HTML 20개 포함 68개, 공개 산출물 감사 통과. 공개 원격 이력과 로컬 공개 소스에서 키·내부 식별자 패턴 검출 0건.
- Chrome에서 예시 회귀, 비공개 합성 미리보기, 승인된 합성 운영 빌드의 대시보드·선수·구단주·브리핑·만료 차단을 확인했습니다. 워크플로 YAML의 구문과 기본 조건을 로컬에서 검증했습니다.
- 실제 키 미설정으로 API 요청은 실행하지 않았습니다. GitHub Secret 이름 조회 권한은 확인되지 않았습니다. 원격 생성·실행·배포와 사용자 공개 범위 승인, 외부 정적 호스트의 만료 JSON 제거는 남아 있습니다.

## 2026-12-14 · Phase 03 비공개 수집과 로컬 검증

| 구분 | 파일 | 변경 이유 |
| --- | --- | --- |
| 생성 | `collector/preview.py`, `assets/js/pages/status.js` | 로컬 전달 허용 목록 검증과 수집 상태 화면 |
| 수정 | `collector/build.py`, `collector/layout.py`, `tests/test_phase01.py`, `.gitignore` | 상태 예시 산출물, 빌드 경계 검증, 비공개 작업 공간 제외 |
| 수정 | `index.html`, `players.html`, `player.html`, `classes.html`, `class.html`, `owners.html`, `owner.html`, `match.html`, `status.html`, `broadcast/index.html` | 예시 콘텐츠와 로컬 미리보기용 데이터 출처 표시 |
| 수정 | `assets/js/content.js`, `assets/js/catalog-view.js`, `assets/js/match-view.js`, `assets/js/pages/{dashboard,player,owners,owner}.js` | 공통 모드·만료 처리, 미연결 클래스 상태, 경기 유형 연동 |
| 수정 | `assets/js/broadcast/{content,render,studio,presentation}.js` | 최근 경기·클래스 출처, 비공개 스냅샷 메모리 전달 |
| 수정 | `AGENTS.md`, `README.md`, 기능 명세서와 학습·파일·흐름·변경·문제 해결 문서 | 공개와 비공개 범위 정리 |

- 공개 Python 테스트 20개, 비공개 모의 테스트 15개, JavaScript 8개를 통과했습니다. 공개 빌드는 HTML 20개를 포함한 68개 파일을 생성했습니다.
- Chrome에서 기존 화면 회귀와 합성 데이터 상태·선수·클래스·구단주·경기·브리핑을 확인했습니다. 루프백 응답의 캐시 차단, Host 제한, 비공개 파일 경로 거부와 브라우저 저장소 미사용을 확인했습니다.
- 원격 저장소를 읽기 전용으로 복제해 접근 가능한 이력을 검사했습니다. 공개 예시 빌드 조회에서 실제 수집 데이터나 비공개 파일은 발견하지 못했습니다.
- 현재 작업 폴더의 공개 Git 메타데이터가 없어 원격 이력과 로컬 소스 상태를 별도로 검사했습니다. 실제 키로 API 호출하는 테스트, Secret 등록 확인, 선수·클래스 자동 매핑 및 실제 게시 정책은 검증이 남아 있습니다. 예약 수집과 저장소 간 전달은 Phase 04 범위입니다.

## 2026-12-14 · Phase 02-6 웹 브리핑

| 구분 | 파일 | 변경 이유 |
| --- | --- | --- |
| 수정 | `broadcast/index.html`, `broadcast/presentation.html` | 웹 브리핑 편집·미리보기와 독립 16:9 재생 화면 |
| 생성 | `assets/js/broadcast/content.js`, `assets/js/broadcast/render.js` | 공통 콘텐츠·전적에서 슬라이드 구성, 미리보기와 프레젠테이션 렌더링 재사용 |
| 생성 | `assets/js/broadcast/state.js` | 설정과 스냅샷 저장, 탭 동기화, 단일 타이머와 제어권 인계 |
| 생성 | `assets/js/broadcast/studio.js`, `assets/js/broadcast/presentation.js` | 큐·설정 UI, 스냅샷 시작, 재생·전체 화면과 단축키 |
| 생성 | `assets/css/pages/broadcast-studio.css`, `assets/css/pages/broadcast-output.css` | 편집 스타일과 1920 기준 출력 스타일 분리 |
| 보류 유지 | `broadcast/overlay.html`, `assets/js/broadcast/overlay.js`, `assets/js/broadcast/overlay-config.js`, `assets/css/pages/broadcast-overlay.css` | 앞서 작성한 OBS 화면·입력·스타일을 후속 확장용으로 보존 |
| 수정 | `config/pages.json`, `collector/build.py`, `assets/css/components.css` | 공개 목록에서 OBS를 제외하고 웹 브리핑 자산 등록 |
| 수정 | `assets/js/content.js`, `tests/test_phase01.py` | 스냅샷 시작 시 최신 예시 JSON 선택, 공개 범위 회귀 검증 |
| 생성 | `tests/broadcast.test.cjs` | 스냅샷, 저장 복구, 자동·수동 전환 경계 검증 |
| 수정 | `AGENTS.md`, `README.md`, `docs/FC_INSIGHT_feature_spec_v1.0.md`, `docs/FILE_MAP.md`, `docs/DATA_FLOW.md`, `docs/CHANGELOG.md`, `docs/DEVELOPMENT_LOG.md`, `docs/TROUBLESHOOTING.md`, `docs/learning/README.md` | 변경된 v1.0 범위와 구현·파일·테스트·학습 내용 반영 |

원본 소스의 삭제·이동은 없습니다. 범위 변경 전 산출물의 OBS 파일은 공개 `dist/` 밖에 보관했습니다.

- Python 검증과 테스트 20개, JavaScript 방송 상태·경기 통계 테스트 8개를 통과했습니다. 공개 빌드는 파일 66개와 HTML 20개입니다. OBS 보류 파일 4개의 원본 존재와 공개 산출물 제외를 확인했습니다.
- Chrome에서 320·390·768·1024·1440px 스튜디오와 1920×1080 프레젠테이션을 확인했습니다. 키보드 순서 변경, 전체 화면, 자동 전환 간격, 스냅샷 고정, 두 탭 단일 타이머와 제어권 인계, `storage` 단독 동기화, 손상된 설정 복원, 빈 대기열 저장, 상대 경로와 긴 패치 문구를 검증했습니다. 기존 공지·업데이트·패치·이벤트, 선수·클래스, 구단주·경기 회귀 테스트도 재실행했습니다.
- 스튜디오에서 선택한 콘텐츠를 별도 16:9 탭에 고정합니다. 편집은 다음 스냅샷을 만들 때 반영합니다. 같은 출처 탭에서는 자동 전환 제어권을 하나로 제한하고, 제어 탭을 닫으면 다른 탭이 이어받습니다.
- 실제 API 연동은 Phase 03 범위입니다. OBS Browser Source·투명 출력·OBS URL·원격 제어는 v1.0 공개 범위에서 보류합니다.

## 2026-12-14 · Phase 02-5 구단주 및 경기 분석

| 구분 | 파일 | 변경 이유 |
| --- | --- | --- |
| 수정 | `owners.html`, `owner.html`, `match.html` | 등록 구단주 검색, 프로필·최근 전적, 경기 비교 운영 화면 |
| 생성 | `assets/js/pages/owners.js`, `assets/js/pages/owner.js`, `assets/js/pages/match.js` | 이름·공개 키 조회, 필터, 경기 비교와 구단주 상세 복귀 구현 |
| 생성 | `assets/js/match-stats.js`, `assets/js/match-view.js`, `assets/css/pages/match-analysis.css` | 화면과 집계 분리, KST·공개 경로 공통 처리, 전적 차트와 반응형 비교 표 |
| 수정 | `assets/js/content.js` | 기존 jQuery 요청으로 공개 경기 JSON을 로드하고 등록·경기 없음 상태 추가 |
| 수정 | `content/site.json`, `schemas/site.schema.json` | 참고 시안의 예시 프로필·경기를 정규화하고 등록·동의와 공개 필드 제한 추가 |
| 수정 | `collector/build.py`, `collector/validate.py`, `tests/test_phase01.py` | 등록·동의가 있는 프로필만 별도 발행하고 식별자·공개 범위 검증 |
| 생성 | `tests/match-stats.test.cjs` | 최근 20경기, 유효 표본, 결측값·0분모, 합계 비율을 고정 테스트로 검증 |
| 수정 | `README.md`, `docs/FC_INSIGHT_feature_spec_v1.0.md`, `docs/FILE_MAP.md`, `docs/DATA_FLOW.md`, `docs/CHANGELOG.md`, `docs/DEVELOPMENT_LOG.md`, `docs/TROUBLESHOOTING.md`, `docs/learning/README.md` | 운영 범위, 파일·데이터 흐름, Phase 03 입력 후보와 집계 학습 자료 반영 |

삭제·이동한 원본 파일은 없습니다.

- 기존 Figma 예시 경기 키를 유지했습니다. 예시 수집 시각이 포함 경기보다 앞선 경우 최신 경기 시각까지 맞췄습니다. 등록·동의 플래그는 공개 범위를 검증하는 예시 설정입니다.
- Python 검증·정적 빌드와 기존 테스트 19개, `node --test tests/match-stats.test.cjs` 테스트 5개가 통과했습니다. 공개 산출물은 `owner-records.json`을 포함해 60개입니다.
- Chrome에서 320·390·768·1024·1440px의 구단주 검색·전적과 경기 상세, 21개 HTML 응답을 점검했습니다. URL 복원, 키보드 이동, 잘못된 구단주·경기 키, 로딩·빈 결과·요청 오류와 재시도, 경기 유형·승무패 필터, 최대 20경기, UTC 14:00 → KST 23:00을 확인했습니다. 이전 선수·클래스 및 소식·패치 상세·이벤트 점검도 재실행했습니다.
- 실제 API와 운영 동의 데이터는 Phase 03에서 연결합니다. 패스 지표는 예시이며 실응답 필드 확인 전 실제 데이터에는 적용을 보류합니다. 방송 스튜디오, OBS, 원격 게시는 이후 범위입니다.

## 2026-12-14 · Phase 02-4 선수·클래스 데이터베이스

| 구분 | 파일 | 변경 이유 |
| --- | --- | --- |
| 수정 | `players.html`, `player.html`, `classes.html`, `class.html` | Figma 배치에 맞춘 검색, 그리드·목록, 상세 정보와 링크 추가 |
| 수정 | `index.html`, `assets/js/pages/dashboard.js` | 공통 클래스 데이터에서 신규 클래스 최대 4개와 상세 링크, 빈 상태 표시 |
| 생성 | `assets/js/catalog.js`, `assets/js/catalog-view.js`, `assets/css/pages/catalog.css` | 검색·신규 판정·페이지 범위, 공통 카드·이미지 대체, 반응형 레이아웃 재사용 |
| 생성 | `assets/js/pages/players.js`, `assets/js/pages/player.js`, `assets/js/pages/classes.js` | 전체·클래스 소속 선수 검색, 선수 상세와 다른 클래스, 클래스 목록 연결 |
| 수정 | `assets/js/content.js` | 공통 jQuery 데이터 요청을 선수 검색 색인에도 재사용하고 잘못된 ID 상태 추가 |
| 수정 | `content/site.json`, `schemas/site.schema.json` | Figma 예시를 운영 레코드로 구조화하고 최초 확인일·이미지·식별자 규칙 추가 |
| 수정 | `collector/build.py`, `collector/validate.py`, `tests/test_phase01.py` | 500 KB 제한 선수 색인 2개 발행, 식별자·날짜 검사와 회귀 테스트 |
| 수정 | `README.md`, `docs/FILE_MAP.md`, `docs/DATA_FLOW.md`, `docs/CHANGELOG.md`, `docs/DEVELOPMENT_LOG.md`, `docs/TROUBLESHOOTING.md`, `docs/learning/README.md` | 기능·파일·데이터 관계, 사용법과 검색·페이지네이션·디바운스 동작 기록 |

삭제·이동한 원본 파일은 없습니다.

- `python -m collector.layout --check`, `python -m collector.validate`, `python -m unittest discover -s tests -v`, `python -m collector.build`를 실행했습니다. 테스트 16개가 통과했고 공개 파일 53개를 생성했습니다.
- Chrome에서 320·390·768·1024·1440px의 선수 목록·상세, 클래스 목록·상세와 HTML 경로 21개를 확인했습니다. 입력 후 299ms와 300ms의 차이, 2글자 제한, 클래스 필터, 40건 페이지 이동, URL 복원, 키보드, 잘못된 ID, 이미지 대체, 색인 오류 재시도를 검증했습니다.
- 픽스처 시계에서 신규 14일의 끝과 1ms 초과, 미래·누락 시각, 홈의 신규 클래스 최대 4개 및 빈 상태를 검증했습니다. 기존 공지·업데이트·패치 상세·이벤트 센터의 Chrome 점검도 재실행했습니다.
- 이번 단계 데이터는 예시입니다. 저장소 예시의 이미지 주소는 비어 있어 중립 실루엣을 표시하며, 이미지 전환은 브라우저에 주입한 테스트 응답으로 확인했습니다. 실제 API, 대규모 색인, 구단주와 경기 분석은 후속 범위입니다.

## 2026-12-14 · Phase 02-2 및 02-3

| 구분 | 파일 | 변경 이유 |
| --- | --- | --- |
| 생성 | `assets/js/event-calendar.js` | KST 월 탐색, 키보드 날짜 선택과 겹치는 일정의 기간 막대 렌더링 |
| 생성 | `assets/css/pages/event-calendar.css` | 달력과 보기 선택의 반응형 스타일 및 날짜 조작 영역 |
| 수정 | `events.html`, `assets/js/pages/events.js`, `assets/js/event-status.js` | 달력·목록 전환, 상태·분류 필터, 시작·종료 정렬, 자정 종료일의 달력 판정 |
| 수정 | `notice.html`, `update.html`, `assets/js/pages/news-list.js`, `assets/js/pages/news-detail.js` | 기존 검색·상세에 공식 출처·확인 정보, 업데이트 발표일과 적용일 추가 |
| 수정 | `assets/js/content.js`, `assets/css/pages/news.css` | 공식 링크의 도메인 허용 검사, 목록 대체 링크, 공통 확인 시각 스타일 |
| 수정 | `assets/js/pages/dashboard.js` | 동일한 예시 일정에서 홈의 진행 중 이벤트를 KST 상태 경계마다 갱신 |
| 수정 | `content/site.json`, `schemas/site.schema.json`, `collector/validate.py`, `tests/test_phase01.py` | 예시 적용일과 이벤트 분류, 선택적 공식 주소, 잘못된 날짜·주소 회귀 검증 |
| 수정 | `collector/build.py` | 달력 JS·CSS를 배포 허용 목록에 추가 |
| 수정 | `README.md`, `docs/FILE_MAP.md`, `docs/DATA_FLOW.md`, `docs/CHANGELOG.md`, `docs/DEVELOPMENT_LOG.md`, `docs/TROUBLESHOOTING.md` | 파일 관계, JSON 계약, 검증 결과, 운영 범위 반영 |

삭제·이동한 원본 파일은 없습니다.

- `python -m collector.layout --check`, `python -m collector.validate`, `python -m unittest discover -s tests -v`, `python -m collector.build`를 실행했습니다. 테스트 13개를 통과했고 공개 파일 45개를 생성했습니다.
- Chrome에서 `/fc-insight/` 하위 HTML 21개의 HTTP 200 응답과 320·390·768·1024·1440px의 소식, 상세, 이벤트 목록·달력, 홈, 패치 상세를 확인했습니다. URL 검색 복원, 분류·정렬, 상세 ID 오류, 공식 목록 링크, 로딩 실패 후 재시도, 키보드 날짜 이동과 선택이 동작했습니다.
- 서울과 로스앤젤레스 시간대 설정에서 KST 자정, 종료일 미정, 자정에 끝나는 일정의 달력 제외와 홈의 종료 경계 자동 갱신을 확인했습니다. 320px에서도 날짜 조작 영역은 44px 이상이었습니다. 별도 테스트 응답으로 개별 공식 원문 링크 표시도 확인했습니다.
- 현재 레코드는 예시입니다. 확인된 개별 공식 원문과 운영 콘텐츠 등록, 확인 시각 기반 오래됨 표시, API 연동과 원격 게시는 이후 검증 범위입니다.

## 2026-12-14 · v1.0 기술 스택 확정, 소식 및 KST 이벤트

| 구분 | 파일 | 변경 이유 |
| --- | --- | --- |
| 수정 | `AGENTS.md` | 운영 HTML 멀티 페이지 스택, jQuery 재사용 범위, React·TypeScript v2.0 계획 확정 |
| 수정 | `notices.html`, `updates.html` | 공지·업데이트 검색, 분류, 링크, 더 보기 구조 |
| 수정 | `notice.html`, `update.html` | ID 기반 요약, 핵심 항목, 확인 시각, 출처, 관련 패치 구조 |
| 수정 | `events.html` | KST 이벤트 현황, 진행 상태 필터와 일정 목록 구조 |
| 수정 | `index.html`, `assets/js/pages/dashboard.js`, `assets/css/pages/dashboard.css` | 홈의 소식 상세 링크와 공유 이벤트 상태 계산 |
| 수정 | `about.html`, `assets/js/content.js` | 예시 출처 안내 범위 확장, 없는 글 상태 추가 |
| 생성 | `assets/js/pages/news-list.js`, `assets/js/pages/news-detail.js` | 공지·업데이트의 공통 목록·상세 동작 |
| 생성 | `assets/js/event-status.js`, `assets/js/pages/events.js` | 시간 계산과 일정 UI 분리, KST 자정과 일정 경계 갱신 |
| 생성 | `assets/css/pages/news.css` | 소식·일정 공통 반응형 스타일 |
| 수정 | `content/site.json`, `schemas/site.schema.json` | 기존 소식과 일정에 상세 필드와 ISO KST 시각 부여, 예시 추가 |
| 수정 | `collector/validate.py`, `collector/build.py`, `tests/test_phase01.py` | 관련 패치·일정 검증과 실패 테스트, 새 공개 자산 등록 |
| 수정 | `README.md`, `docs/FILE_MAP.md`, `docs/DATA_FLOW.md`, `docs/TROUBLESHOOTING.md`, `docs/CHANGELOG.md`, `docs/DEVELOPMENT_LOG.md`, `docs/learning/README.md` | 실행 범위, 파일 관계, KST 계산, 변경 및 후속 작업 반영 |

삭제·이동된 원본 파일은 없습니다.

- Python 레이아웃·JSON 검증과 테스트 11개가 통과했습니다. 공개 산출물 43개를 빌드했습니다.
- Chrome에서 320·390·768·1024·1440px의 소식·이벤트와 홈·패치 상세를 확인했습니다. 검색·분류, 연속 검색 조건 복원, 더 보기, 상세·패치 이동, 빈 결과·요청 실패 후 재시도를 검증했습니다.
- 브라우저 시간대를 서울과 로스앤젤레스로 설정해 KST 자정과 종료 시각 전환, 종료일 미정, 예정 필터와 새로고침을 확인했습니다.
- 운영 콘텐츠와 실원문 등록, 확인 시각 기반 오래됨 표시, Figma 참고 시안의 월간 달력은 남아 있습니다. 실제 API 수집과 Pages 게시도 후속 검증 범위입니다.

## 2026-12-14 · 파일 관리 규칙과 패치 목록

### 생성

| 파일 | 이유 |
| --- | --- |
| [FILE_MAP.md](FILE_MAP.md) | 실제 운영·참고·지원 파일의 역할, 연결, 변경 시점을 찾을 수 있도록 정리 |
| [DATA_FLOW.md](DATA_FLOW.md) | 예시 원본에서 스키마 검증, 빌드, 브라우저까지 추적 |
| [CHANGELOG.md](CHANGELOG.md) | 사용자에게 보이는 변경을 기록 |
| [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) | 파일별 작업 이유, 검증 결과와 다음 작업을 기록 |
| [TROUBLESHOOTING.md](TROUBLESHOOTING.md) | 데이터 요청, 상세 ID, 스키마, 빌드 오류 진단 |
| [learning/README.md](learning/README.md) | 초급 JavaScript, React Hook, TypeScript, API 흐름과 실습 |
| [patch-list.js](../assets/js/pages/patch-list.js) | 기존 예시 원본으로 최신 패치와 제목·요약 검색, 분류, URL 상태 및 상세 링크를 표시 |

### 수정

| 파일 | 이유 |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | 파일 책임, 한국어 소스 주석, 기능 단위 문서 갱신 규칙 추가 |
| [README.md](../README.md) | 새 문서와 패치 목록의 실행 경로 연결 |
| [patches.html](../patches.html) | 준비 안내를 최신 패치·검색·분류·히스토리·빈 결과 화면으로 확장 |
| [patch.css](../assets/css/pages/patch.css) | 패치 목록 배치와 검색 입력 스타일 추가, 파일 주석 기록 |
| [build.py](../collector/build.py) | 새 패치 목록 스크립트를 공개 자산에 등록, 파일 주석 기록 |
| `collector/templates/header.html`, `collector/templates/footer.html` | 공통 마크업 원본의 역할과 동기화 방법을 주석으로 기록 |
| `index.html`, `patch.html`, `notices.html`, `notice.html`, `updates.html`, `update.html`, `events.html`, `players.html`, `player.html`, `classes.html`, `class.html`, `owners.html`, `owner.html`, `match.html`, `status.html`, `about.html`, `404.html`, `broadcast/index.html` | 각 화면의 역할·연결을 한국어 주석으로 기록하고 공통 템플릿을 동기화 |
| `broadcast/presentation.html`, `broadcast/overlay.html` | 독립 송출 문서의 역할과 수정 주의사항을 주석으로 기록 |
| `assets/css/tokens.css`, `assets/css/reset.css`, `assets/css/base.css`, `assets/css/components.css`, `assets/css/pages/dashboard.css` | 공통 토큰·정규화·레이아웃·컴포넌트·홈 스타일의 역할을 주석으로 기록 |
| `assets/js/site.js`, `assets/js/content.js`, `assets/js/pages/dashboard.js`, `assets/js/pages/patch.js` | 메뉴 동작, 공통 로드, 홈 렌더링과 상세 렌더링의 연결을 주석으로 기록 |
| `collector/__init__.py`, `collector/layout.py`, `collector/validate.py`, `tests/test_phase01.py`, `requirements.txt`, `.github/workflows/build-deploy.yml` | 각 빌드·검증·배포 파일의 책임과 수정 주의사항을 주석 또는 모듈 설명으로 기록 |

삭제·이동한 원본 파일은 없습니다. CSS 미사용 후보와 의도된 공통 마크업 반복은 [파일 지도](FILE_MAP.md)에 기록했습니다.

### 검증

- `python -m collector.layout`으로 공통 영역을 동기화했습니다. `python -m collector.layout --check`에서 HTML 21개의 차이가 없었습니다.
- `python -m collector.validate`와 `python -m unittest discover -s tests -v`를 실행했습니다. 예시 콘텐츠 검증과 테스트 8개가 통과했습니다.
- `python -m collector.build`로 공개 파일 38개를 생성했습니다.
- Chrome에서 `/fc-insight/` 하위 HTML 21개의 HTTP 200 응답과 320·390·768·1024·1440px의 홈·패치 목록·패치 상세를 확인했습니다. 최신순 정렬, 검색·분류 결합, 키보드 초기화, 상세 이동과 뒤로 가기, 새로고침, 네트워크 오류 후 재시도를 검증했습니다.
- Markdown 로컬 링크 73개와 주요 소스 41개의 주석 필드를 확인했습니다. 현재 작업 폴더에는 Git 메타데이터가 없어 변경 이력은 파일을 기준으로 기록했습니다.

### 다음 작업

공지와 업데이트 목록·상세, KST 기준 이벤트 상태 계산과 필터가 남아 있습니다. 이후 실제 API 수집과 공개 범위, 구단주 전적, 방송·OBS를 기능 명세에 따라 구현하고 검증합니다. 이번 작업은 로컬 예시 데이터와 Chrome을 기준으로 진행했습니다. GitHub Pages 게시, 실제 NEXON API, OBS 실기는 별도 검증 항목입니다.

## Phase 01 · 기반 구현

- 대시보드와 패치 상세, 공통 탐색, 21개 독립 문서의 기본 구조를 구현했습니다.
- 예시 JSON, JSON Schema, 정적 빌드, Pages 워크플로 및 테스트를 추가했습니다.
- 로컬 Python 검증과 테스트 8개가 통과했습니다. Chrome에서 `/fc-insight/` 경로 아래 HTML 21개 응답과 다섯 화면 폭의 홈·패치 상세를 확인했습니다.
