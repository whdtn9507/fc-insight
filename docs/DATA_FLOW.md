# FC INSIGHT 데이터 흐름

공개 배포 데이터는 `schemaVersion: 1`과 `example: true`를 가진 화면 검증용 예시입니다.

```text
content/site.json + schemas/site.schema.json
  → collector.validate.load_validated()
  → collector.build.build()
  → dist/data/v1/site.json (+ 선수 검색 색인 2개, 구단주 경기 JSON, 상태 JSON)
  → content.js의 FCInsight.load()
  → 대시보드 / 소식·패치 / 이벤트 / 선수·클래스 / 구단주·경기 / 웹 브리핑
```

## 입력에서 배포 파일까지

1. [site.json](../content/site.json)은 패치, 공지, 업데이트, 이벤트, 클래스 배열을 담습니다. 패치 목록·상세·대시보드 패치는 같은 `patches` 배열을 사용합니다.
2. [validate.py](../collector/validate.py)는 [JSON Schema](../schemas/site.schema.json)로 필수 속성·자료형·출처를 확인한 뒤 ID 중복, 관련 패치 참조, 실제 날짜와 이벤트 시작·종료 순서를 검사합니다. 변경 전 상태가 `unknown`이면 값과 출처가 모두 `null`이어야 합니다.
3. [build.py](../collector/build.py)는 검증한 객체를 UTF-8 JSON으로 작성합니다. 임시 산출물에서 HTML·CSS의 로컬 참조를 확인한 뒤 공개 허용 목록의 파일을 `dist/`에 반영합니다. [pages.json](../config/pages.json)은 빌드 대상 문서와 공통 메뉴를 정의합니다.
4. [build-deploy.yml](../.github/workflows/build-deploy.yml)은 검증·테스트·빌드 후 Pages 아티팩트를 생성합니다. 게시 작업은 `main`에서 수동 실행의 `publish`를 선택했을 때 수행합니다.

## 비공개 로컬 검증

별도 작업 공간에서 수집·정제한 데이터를 [preview.py](../collector/preview.py)의 허용 목록 계약에 맞춰 검증합니다. 검증된 모델만 루프백에서 기존 선수·클래스·구단주·경기 구조와 상태 JSON으로 전달합니다. 공지·업데이트·패치·이벤트는 기존 수동 콘텐츠를 사용합니다. 예시와 비공개 미리보기의 출처는 화면에서 확인할 수 있습니다.

브리핑은 공개 예시 모드에서 탭 동기화를 유지합니다. 비공개 미리보기에서 고정한 스냅샷은 스튜디오가 연 프레젠테이션에 메모리로 전달합니다.

## 승인된 로컬 운영 빌드

정제 후보 → 승인한 내용 해시 확인 → 공개 범위 및 구단주별 동의·만료 확인 → 운영 JSON 변환 → 정적 링크와 공개 파일 전체 감사 → `.release-dist/`로 저장합니다. 예시 입력은 기존 `dist/` 경로를 사용합니다. 운영 데이터의 유효 기한은 수집·동의·승인 기한에서 가장 가까운 날짜입니다. 원격 전송과 Pages 게시를 연결하기 전에 직접 JSON 접근을 포함한 호스트 데이터 삭제 절차를 확정합니다.

공통 로더는 문서와 JSON의 모드를 대조합니다. 상태 화면과 대시보드는 정상·갱신 지연·오류·만료·미확인과 수집 시각을 렌더링합니다. 만료 운영 레코드는 화면에서 차단되며 상태 화면에는 만료 안내가 남습니다.

Phase 05에서 `collector.audit`는 파일 목록에 더해 JSON 내용도 확인합니다. 예시 출력은 검증한 예시 입력에서 다시 생성한 JSON과 비교합니다. 운영 출력은 공개 파일을 모아 전달 계약을 다시 검증하고, 소스·유효 기한·모드가 일치하며 레코드가 수집 기한을 넘기지 않는지 확인합니다. 호스트의 기존 JSON 제거는 [출시 체크리스트](RELEASE_CHECKLIST.md)의 별도 절차를 따릅니다.

## 브라우저에서 표시하기까지

| 파일 | 역할 |
| --- | --- |
| [content.js](../assets/js/content.js) | 스크립트의 `data-content` 상대 URL로 jQuery JSON 요청을 보냅니다. 타임아웃은 8초입니다. 버전·예시 여부와 최상위 배열을 확인하며 실패는 호출한 페이지에 전달합니다. |
| [dashboard.js](../assets/js/pages/dashboard.js) | 최신 패치와 요약 피드를 렌더링합니다. 홈 소식은 목록과 같은 ID를 사용하고, 진행 중 이벤트는 공통 KST 계산을 적용합니다. |
| [news-list.js](../assets/js/pages/news-list.js), [news-detail.js](../assets/js/pages/news-detail.js) | 제목·요약 검색, 카테고리와 ID를 처리합니다. 업데이트는 `date`를 발표일, `appliedAt`을 적용일로 표시합니다. `relatedPatchId`는 같은 응답의 패치에 연결합니다. |
| [event-status.js](../assets/js/event-status.js), [events.js](../assets/js/pages/events.js) | UTC+09:00 날짜 차이로 D-day를 계산합니다. 상태·분류·정렬을 거친 동일한 일정이 목록과 달력에 사용됩니다. 홈과 일정 화면은 KST 자정과 시작·종료 경계에 갱신됩니다. |
| [event-calendar.js](../assets/js/event-calendar.js) | 일정이 겹치는 KST 날짜를 주별 막대로 표시합니다. 날짜 선택 시 해당 날짜의 일정 목록을 표시합니다. |
| [patch-list.js](../assets/js/pages/patch-list.js) | 적용일 최신순 복사본에서 제목·요약과 변경 분류를 함께 필터링합니다. URL의 `q`와 `category`를 읽고 입력이 바뀔 때 현재 주소를 갱신합니다. |
| [patch.js](../assets/js/pages/patch.js) | `URLSearchParams`에서 단일 `id`를 읽어 형식을 확인하고 패치를 찾습니다. 분류에 맞는 변경 항목을 표시하고 `#change-…`로 항목을 연결합니다. |

페이지가 HTML 골격을 제공하고 스크립트는 반복 데이터에 필요한 요소를 추가합니다. 표시 문자열은 `textContent`로 삽입합니다. 로딩 중에는 상태 메시지를, 요청 실패 시에는 재시도 버튼을 보여 줍니다. 패치 목록의 빈 결과와 패치 상세의 없는 ID는 각각 별도 메시지로 표시합니다.

소식과 이벤트의 `sourceUrl`은 예시 주소입니다. 확인된 개별 원문을 `officialUrl`에 등록하면 공통 출처 함수가 허용된 HTTPS 공식 도메인으로 연결합니다. 값이 없는 예시 레코드는 종류별 공식 목록으로 연결하며, 주소 형식과 확인 시각은 별도로 표시합니다. 업데이트 적용일과 이벤트 종료일은 `null`로 미확인 상태를 표현합니다. 종료 시각에 도달한 이벤트는 종료되며 KST 자정에 끝나는 일정은 그날 달력에 포함되지 않습니다.

## 선수 검색 색인과 클래스 공유

- 원본 `classes`와 `players`는 모두 [site.json](../content/site.json)에 있습니다. 빌드는 공개 `site.json`의 `classes`를 그대로 유지하고 `players`를 식별자순으로 정렬해 `players-001.json`, `players-002.json`으로 분할합니다. 공개 `site.json`에는 두 파일명만 `playerIndexes`로 기록하며 각 색인은 500 KB를 넘기면 빌드를 중단합니다.
- 선수 목록·상세와 클래스 상세에서만 [content.js](../assets/js/content.js)의 `loadPlayers()`로 색인을 요청합니다. 선수명 검색은 한글과 예시 영문명을 대상으로 2글자부터 적용합니다. 입력이 멈춘 뒤 300ms에 조건을 반영하고, 필터 결과의 최대 40건을 표시합니다. 선수는 `spid`로 조회하고 다른 클래스는 같은 `pid`로 찾습니다.
- 클래스 목록·상세와 홈은 동일한 클래스 레코드를 참조합니다. 신규 판정은 최초 확인 시각 이후 경과 시간이 0~14일인 경우에만 적용합니다. 날짜가 없거나 미래면 신규로 표시하지 않습니다. 홈은 최신 확인순으로 최대 4개를 표시합니다.
- 예시 이미지 주소는 로컬 이미지 경로만 사용합니다. 선수 전용 이미지와 등록된 기본 이미지 순으로 시도하고 둘 다 사용할 수 없으면 중립 실루엣을 표시합니다. 클래스 메타데이터가 없는 선수는 코드와 이름 확인 중 상태를 표시합니다.

## 구단주 공개 범위와 경기 통계

- [site.json](../content/site.json)의 `owners`와 `matches`에는 등록 흐름을 테스트하는 예시만 있습니다. 빌드는 두 배열을 본문 JSON에서 분리하고 등록과 동의가 모두 참인 프로필과 해당 경기만 `dist/data/v1/owner-records.json`으로 발행합니다. 공개 레코드에는 등록·동의 플래그를 넣지 않으며 경기의 상대 통계에는 수치만 있습니다.
- 구단주·경기 페이지는 [content.js](../assets/js/content.js)의 `loadOwnerRecords()`를 사용합니다. 구단주 상세는 `key`를, 경기 상세는 `owner`와 `id`를 함께 확인합니다. 공개 별칭이 일치하지 않으면 해당 프로필이나 경기 내용을 표시하지 않습니다.
- [match-stats.js](../assets/js/match-stats.js)는 경기 유형으로 선별한 기록에서 시각이 최신인 최대 20경기를 사용합니다. 승무패 필터는 경기 목록에만 적용합니다. 전체 경기 수에는 결과 미확인 경기도 포함하고 승률에는 유효한 승·무·패만 포함합니다.
- 경기력 평균은 정상 종료 경기의 지표별 유효값으로 계산합니다. 슈팅·패스 비율은 양쪽 값이 유효하고 시도 횟수가 양수인 경기만 집계해 성공 합계를 전체 시도 합계로 나눕니다. 표본이 없으면 `null`이며 화면에서는 미확인으로 표시합니다. [match-view.js](../assets/js/match-view.js)는 시각을 KST로 출력합니다.

## 웹 브리핑과 탭 상태 공유

- [content.js](../assets/js/broadcast/content.js)는 공통 소식·패치·이벤트·클래스와 공개 경기 JSON에서 슬라이드를 구성합니다. 패치는 변경 항목별 한 장, 공지와 업데이트는 핵심 항목을 최대 4개씩 나눕니다. 진행 중 이벤트 상태, 신규 클래스 판정, 등록 구단주 전적은 각각의 기존 계산을 재사용합니다.
- 편집 순서는 콘텐츠 종류와 ID만 저장합니다. 스튜디오에서 프레젠테이션을 열 때 조회한 데이터로 슬라이드를 복제해 스냅샷에 저장합니다. 진행 중 편집과 외부 데이터 갱신은 현재 스냅샷에 영향을 주지 않습니다.
- [state.js](../assets/js/broadcast/state.js)는 localStorage의 편집 순서·전환 시간·스냅샷을 저장하고 BroadcastChannel과 storage 이벤트로 같은 출처에 전달합니다. Web Locks로 상태 쓰기를 직렬화하며 자동 전환은 한 탭만 예약합니다. 제어 탭을 닫으면 대기 탭이 이어받습니다.
- 프레젠테이션에 선택 URL을 직접 전달하면 해당 탭의 독립 스냅샷을 사용합니다. OBS 관련 소스는 보류 상태이며 공개 산출물에는 웹 브리핑과 프레젠테이션만 포함합니다.

## API 연동 단계에서 적용할 경계

실제 NEXON API 수집은 이후 단계입니다. 연동 시 입력을 Python 실행 환경에서 받아 정규화·검증하고 공개가 허용된 필드만 화면용 JSON으로 내보냅니다. 키와 내부 식별자의 처리, 동의 구단주 범위, 만료 기준, 실제 데이터 게시 조건은 [AGENTS.md](../AGENTS.md)와 [기능 명세](FC_INSIGHT_feature_spec_v1.0.md)를 따릅니다.
