# FC INSIGHT v1.0 출시 체크리스트

## GitHub 연결

- [x] 기존 `origin/main`의 초기 커밋 `0771b3a`를 별도 `Projects/fc-insight/`에 복제했습니다.
- [x] 로컬 `release/v1.0-preview` 브랜치에 공개 소스 후보를 복사했습니다. 기존 작업본과 비공개 로컬 Git은 원위치에 보존했습니다.
- [ ] 커밋 승인 전 `git status --short --untracked-files=all`과 `git diff -- README.md .gitignore`를 확인합니다. 새 파일을 스테이지하기로 승인한 뒤 `git diff --cached --name-only`에서 비공개·임시 경로가 없는지 확인합니다.
- [ ] 푸시 승인 시 원격 기본 브랜치를 다시 확인합니다. 작업 브랜치 업로드와 코드 검토를 거쳐 `main`에 반영합니다. 실제 Pages 게시 승인은 별도로 받습니다.

## 예시 모드 배포 승인 전

- [x] 공개 Git 체크아웃에서 Python 검증·테스트·정적 빌드·`collector.audit`를 통과했습니다.
- [ ] 기본 브랜치에 워크플로가 반영된 뒤 **Actions → build-deploy → Run workflow → main**에서 `publish`를 끈 채 실행합니다. `build`가 성공하고 `deploy`가 건너뛰어진 것을 확인한 뒤 아티팩트의 `index.html`과 공개 파일 목록을 확인합니다.
- [ ] 실제 배포 승인 후 **Settings → Pages → Source → GitHub Actions**를 확인하고 **Actions → build-deploy → Run workflow → main → publish**를 선택합니다.
- [ ] 배포 후 `/fc-insight/` 홈·상세·404·브리핑 URL과 직접 JSON URL을 확인합니다. 예시 표시, NEXON 출처 표기, 팬 서비스 안내를 확인합니다.

## 운영 모드 배포 승인 전

- [ ] 키는 비공개 **Settings → Secrets and variables → Actions → Secrets** 또는 비공개 로컬 실행 환경에 주입합니다. 공개 저장소에서는 Secret 이름의 존재만 점검합니다.
- [ ] 비공개 수동 `verify → probe → collect`를 실행합니다. 실제 인증과 응답 모양, 선수-클래스 연결 근거, 경기 패스 필드, API 호출 한도와 운영 앱 단계는 비공개로 기록합니다.
- [ ] 재배포·이미지·영리 이용 범위, 구단주별 동의 및 철회 경로, 승인된 목적지와 기한을 확인합니다. `prepare-release` 후보와 운영자 승인 기록을 대조합니다. [NEXON Open API 이용약관](https://openapi.nexon.com/ko/support/terms/)
- [ ] 공지·업데이트·패치·이벤트의 제목과 설명, 공식 원문 링크, KST 확인 시각을 편집자가 별도로 준비합니다. 기존 `content/site.json`은 예시 전용입니다. 현재 운영 빌드는 이 네 유형을 빈 목록으로 제공하므로 승인된 편집 데이터의 발행 방법을 운영 전 확정합니다.
- [ ] 전송·예약·배포는 각각 승인 후 활성화합니다. 기존 Pages 워크플로는 예시 모드만 배포하도록 유지합니다.

## 만료·동의 철회 대응 절차

1. 담당자가 변경을 접수하면 비공개 등록·승인 목록을 갱신하고 원격 운영 전송·배포를 중지합니다. 비공개 `purge`로 캐시와 승인 후보, 만료·철회 로컬 산출물을 정리합니다.
2. 공개 운영 사이트가 생긴 이후에는 게시 중지부터 적용합니다. GitHub Pages의 **Settings → Pages → 게시 영역 메뉴 → Unpublish site**는 현재 배포를 제거합니다. 이후 승인된 대체본을 새로 만들어 배포하거나 예시 빌드로 복구합니다. 비공개 수정과 로컬 빌드만으로 기존 호스트 파일은 교체되지 않습니다. [GitHub Pages 게시 중지](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)
3. 만료 전 사용하던 정확한 `site.json`, 선수 분할 JSON, `owner-records.json`, 해당 상세 URL에 캐시 없는 세션과 기존 주소 그대로 요청합니다. 404/410을 반환하거나 교체본에 대상 레코드가 없음을 확인하고 점검 시각을 기록합니다. 관리하는 CDN·배포 아티팩트·백업에 남은 사본도 범위에 포함합니다. 외부 이용자가 이미 저장한 사본은 호스트에서 회수할 수 없습니다.
4. 운영 데이터 배포에 앞서 담당자, 대응 시한, 게시 중지 권한, 원본 URL 확인 방법을 정하고 합성 데이터로 실제 호스트에서 연습합니다. 호스트 훈련과 공개 운영 전환은 현재 미실행입니다.

## Actions 사용량 계획

현재 원격 실행·예약 사용량은 0회입니다. 승인 후의 3시간 간격은 30일에 약 240회 실행 기회이며, 사설 수집은 회당 20분 제한을 둡니다. 모두 제한까지 실행한다면 전용 러너 점유는 30일에 최대 4,800분이라는 계획용 상한입니다. 실제 API 횟수와 실행 시간은 등록 구단주 수, 경기 유형과 재시도에 따라 변합니다. 공개 빌드는 회당 10분 제한이고 수동 게시 빈도는 운영자가 결정합니다. 요금은 GitHub 계정 정책과 전용 러너 운영 환경에서 따로 확인합니다. [GitHub Actions 러너 요금](https://docs.github.com/en/billing/reference/actions-runner-pricing)
