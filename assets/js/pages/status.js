/*
 * 파일명: status.js
 * 역할: 데이터 소스별 상태와 확인 가능한 수집 시각을 표시합니다.
 * 주요 기능: 예시·미리보기 상태, KST 날짜, 재시도.
 * 관련 파일: status.html, content.js, collector/build.py.
 * 입출력: 공통 status.json → 접근 가능한 상태 목록.
 * 수정 시 주의사항: 예시 건수를 실제 API 수집 성공으로 표시하지 않습니다.
 */
(() => {
  "use strict";

  const { element, loadStatus, showState, retry, checkedTime, statusLabels } = FCInsight;
  const names = { players: "선수", classes: "클래스", owners: "구단주", matches: "경기 기록", matchDetails: "경기 상세" };
  const fields = { attemptedAt: "마지막 시도", succeededAt: "마지막 성공 기준", nextAt: "갱신 목표", expiresAt: "만료 시각" };
  const list = document.getElementById("status-datasets");
  const state = document.querySelector(".load-state");

  function row(data, example) {
    const item = element("li", "preview");
    item.append(element("h2", "", names[data.id]));
    item.append(element("p", "", (example ? "예시 · " : statusLabels[data.status] + " · ") + data.count + "건"));
    const details = element("dl");
    for (const [field, label] of Object.entries(fields)) {
      const value = element("dd");
      value.append(Number.isFinite(Date.parse(data[field])) ? checkedTime(data[field]) : "미확인");
      details.append(element("dt", "", label), value);
    }
    item.append(details);
    return item;
  }

  async function run() {
    showState(state, "loading");
    try {
      const data = await loadStatus();
      list.replaceChildren(...data.datasets.map((item) => row(item, data.mode === "example")));
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  run();
})();
