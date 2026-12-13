# FC INSIGHT · v1.0 Preview

FC INSIGHT는 FC온라인 소식과 변화, 선수·클래스, 경기 통계를 살펴보는 비공식 팬 서비스입니다. 현재는 v1.0 Preview 출시 후보이며 화면과 집계에 예시 데이터를 사용합니다. 실제 NEXON Open API 수집 데이터는 이 버전에 연동되어 있지 않습니다.

## 주요 기능

- 대시보드와 공지·업데이트 검색, 출처 안내
- 패치 변경 전후 비교와 KST 이벤트 달력
- 선수·클래스 검색과 상세, 등록 예시 구단주와 경기 분석
- 웹 브리핑 편집, 스냅샷, 16:9 프레젠테이션

## 기술 스택

HTML5 멀티 페이지, CSS3, JavaScript ES6+, jQuery 3.7.1, Python 3.12, JSON Schema, GitHub Actions와 GitHub Pages를 사용합니다.

## 로컬 실행

```sh
python -m pip install -r requirements.txt
python -m collector.layout --check
python -m collector.validate
python -m unittest discover -s tests -v
node --test tests/broadcast.test.cjs tests/match-stats.test.cjs
python -m collector.build
python -m collector.audit
python -m http.server 8000 --directory dist
```

브라우저에서 `http://localhost:8000/`를 엽니다. Node.js는 JavaScript 테스트를 실행할 때 사용합니다. GitHub Pages에서는 `/fc-insight/`를 기준으로 상대 경로를 해석합니다. 배포 진입점은 `dist/index.html`입니다.

## 공개 범위와 제한

이 저장소에는 웹 화면, 예시 JSON, 공개 데이터 검증·빌드 코드와 문서가 포함됩니다. 비공개 수집 코드·설정·응답은 별도 관리합니다. Figma 참고 원본과 OBS 보류 파일은 기존 개발 작업본에 보존합니다.

Preview의 구단주·경기 기록은 예시이며 실시간 조회는 제공하지 않습니다. 안내에 표시된 원문 링크는 공식 사이트에서 확인할 수 있습니다. 프로젝트 경로에서 직접 여는 `404.html`은 로컬 검증했으며, 깊은 미등록 URL에서의 GitHub Pages 오류 응답은 첫 실제 배포 후 확인합니다.

## 로드맵

1. Preview 후보 변경 검토 및 커밋·푸시 승인
2. GitHub Actions의 `publish=false`로 예시 아티팩트 검증
3. 별도 배포 승인 후 Pages 게시 및 호스트 점검
4. 실제 API, 데이터 공개 정책·동의·기한 및 회수 검증 후 운영 데이터 전환 검토

[기능 요약](docs/FC_INSIGHT_feature_spec_v1.0.md) · [파일 지도](docs/FILE_MAP.md) · [최종 QA](docs/FINAL_QA_REPORT.md) · [출시 체크리스트](docs/RELEASE_CHECKLIST.md)

Data based on NEXON Open API

FC INSIGHT는 팬이 만든 비공식 서비스입니다. NEXON 및 Electronic Arts와 관련이 없습니다.
