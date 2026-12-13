/*
 * 파일명: owners.js
 * 역할: 공개된 등록 예시 구단주를 검색합니다.
 * 주요 기능: 이름 검색, URL 복원, 수집 시각, 상세 이동과 요청 재시도
 * 관련 파일: owners.html, content.js, match-view.js
 * 수정 시 주의사항: 정적 등록 목록만 사용하고 외부 계정 검색을 호출하지 않습니다.
 */
(() => {
  "use strict";

  const { element, link, loadOwnerRecords, retry, showState } = FCInsight;
  const { ownerUrl, kstTime, formatMetric } = FCMatchView;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const input = byId("owner-query");
  const normalize = (value) => value.normalize("NFKC").trim().toLocaleLowerCase("ko");
  let owners = [];

  function row(owner) {
    const record = element("article", "owner-list-row");
    const copy = element("div");
    const title = element("h3");
    title.append(link(owner.nickname, ownerUrl(owner.ownerKey), "analysis-link"));
    copy.append(title, element("p", "analysis-muted",
      "레벨 " + formatMetric(owner.level) + " · " + (owner.maxDivision ?? "최고 등급 미확인")));
    const checked = element("p", "analysis-muted", "데이터 확인 ");
    checked.append(kstTime(owner.fetchedAt));
    record.append(copy, checked);
    return record;
  }

  function renderResults() {
    const query = normalize(input.value);
    const matches = owners.filter((owner) => normalize(owner.nickname).includes(query));
    byId("owner-rows").replaceChildren(...matches.map(row));
    byId("owner-count").textContent = "검색 결과 " + matches.length + "명";
    const empty = byId("owners-empty");
    empty.hidden = matches.length !== 0;
    empty.querySelector("p").textContent = owners.length
      ? "일치하는 구단주가 없습니다. v1.0에서는 등록된 구단주만 조회할 수 있습니다."
      : FCInsight.operational ? "등록된 구단주 데이터가 없습니다." : "등록된 예시 구단주가 없습니다.";
  }

  function updateSearch() {
    const url = new URL(location.href);
    const value = input.value.trim();
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    history.replaceState(null, "", url);
    renderResults();
  }

  async function run() {
    showState(state, "loading");
    try {
      const data = await loadOwnerRecords();
      owners = data.owners;
      input.value = (new URLSearchParams(location.search).get("q") ?? "").slice(0, 60);
      renderResults();
      byId("owners-content").hidden = false;
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  input.addEventListener("input", updateSearch);
  byId("owner-search").addEventListener("submit", (event) => {
    event.preventDefault();
    updateSearch();
  });

  run();
})();
