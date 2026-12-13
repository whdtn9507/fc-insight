/*
 * 파일명: classes.js
 * 역할: 클래스 목록의 검색과 신규 필터를 연결합니다.
 * 주요 기능: 이름·코드 검색, 최초 확인일 기반 신규 필터, URL 상태
 * 관련 파일: classes.html, catalog.js, catalog-view.js, content.js
 * 수정 시 주의사항: 신규 표시는 대시보드와 같은 `isNew` 함수를 사용합니다.
 */
(() => {
  "use strict";

  const { load, retry, showState } = FCInsight;
  const { normalize, normalizeQuery, matchesName, isNew, updateUrl } = FCCatalog;
  const { classRow } = FCCatalogView;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const input = byId("class-query");
  const onlyNew = byId("class-new-only");
  let classes = [];

  function renderResults() {
    const query = normalize(input.value);
    const now = Date.now();
    const matches = classes.filter((item) =>
      (!onlyNew.checked || isNew(item, now)) &&
      (matchesName(item, query) || normalize(item.code).includes(query))
    );
    byId("class-result-count").textContent = "검색 결과 " + matches.length + "개";
    byId("class-empty").hidden = matches.length !== 0;
    byId("class-results").replaceChildren(...matches.map((item) => classRow(item, now)));
  }

  function refreshFilters() {
    updateUrl({ q: input.value.trim(), new: onlyNew.checked ? "1" : "" });
    renderResults();
  }

  async function run() {
    showState(state, "loading");
    try {
      const data = await load();
      classes = data.classes;
      const params = new URLSearchParams(location.search);
      input.value = normalizeQuery(params.get("q"));
      onlyNew.checked = params.get("new") === "1";
      renderResults();
      byId("catalog-content").hidden = false;
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  input.addEventListener("input", refreshFilters);
  onlyNew.addEventListener("change", refreshFilters);
  byId("class-filters").addEventListener("submit", (event) => {
    event.preventDefault();
    refreshFilters();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !byId("catalog-content").hidden) renderResults();
  });

  run();
})();
