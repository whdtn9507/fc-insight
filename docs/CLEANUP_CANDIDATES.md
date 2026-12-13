# FC INSIGHT 정리 후보

Phase 05는 후보 조사와 확인까지 진행했습니다. 기존 파일은 삭제하거나 이동하지 않았습니다.

| 위치 | 조사 결과 | 정리 조건 |
| --- | --- | --- |
| `assets/css/pages/dashboard.css`의 `.notice-arrow`, `.briefing-panel` | 운영 HTML·JS에서 참조를 찾지 못한 선택자 | 참고 화면과의 연결 여부를 확인하고 스타일 변경을 승인한 뒤 제거 검토 |
| `assets/css/components.css`의 `.button`, `.filter-tabs`, `.filter-tabs button` | 같은 선택자가 기본 선언과 후속 보정에 반복됨 | 선언 순서와 페이지별 상태를 비교한 뒤 한 규칙으로 통합 검토 |
| `.venv/`의 `browser-phase*.cjs`, 스크린샷, `tmp*` | 로컬 검증에 사용한 임시 스크립트·이미지·합성 파일 | 필요한 재현 스크립트를 먼저 보존하고, 본인이 만든 임시 결과만 선별 정리 |
| `dist/`, `.release-dist/`, `__pycache__/` | 빌드 및 실행 생성물 | 소스와 분리, 승인 운영 파일만 보존 정책에 따라 정리 |
| `broadcast/overlay.html` 및 전용 JS·CSS | OBS 보류 기능의 의도된 원본 | 기능 범위 확정 때 별도 검토. 공개 제외 유지 |
| `docs/figma-reference/`의 TSX, Tailwind, Vite | 디자인 참고 원본과 별도 선언 파일 | 참고 및 React 학습에 보존. 공개 빌드 제외 유지 |

Git 메타데이터·빌드·가상환경·캐시를 제외한 소스 파일을 SHA-256으로 비교했고, 바이트가 동일한 파일 그룹은 없었습니다. 운영 파일 내부에서 같은 이름으로 중복 선언된 함수도 발견하지 않았습니다. 페이지별 `run`·`render`는 페이지마다 다른 일을 하고, 공통 헤더·푸터의 HTML 반복은 템플릿을 통해 동기화됩니다. 운영에서 사용하는 외부 파일은 jQuery와 Pretendard이며, 검수용 axe-core와 브라우저 자동화는 로컬에서만 사용했습니다.
