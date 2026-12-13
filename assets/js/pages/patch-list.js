/*
 * 파일명: patch-list.js
 * 역할: 패치 목록 데이터와 검색 UI를 연결합니다.
 * 주요 기능: 최신순 정렬, 검색과 분류, URL 상태, 상세 링크 생성
 * 관련 파일: patches.html, patch.html, assets/js/content.js, content/site.json
 * 수정 시 주의사항: 목록과 상세의 ID는 같은 원본을 사용하며 예시 문장은 텍스트로 출력합니다.
 */
(() => {
  "use strict";

  const { element, link, load, retry, showState } = FCInsight;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const form = byId("patch-list-filters");
  const query = byId("patch-query");
  const categories = [...form.querySelectorAll("[data-category]")];
  const detailUrl = (id) => "patch.html?" + new URLSearchParams({ id });
  let patches = [];
  let category = "";

  function renderLatest(latest) {
    if (!latest) return;
    byId("latest-patch-title").textContent = latest.title;
    byId("latest-patch-summary").textContent = latest.summary;
    byId("latest-patch-link").href = detailUrl(latest.id);
    byId("latest-patch-date").textContent = latest.appliedAt;
    byId("latest-patch-revision").textContent = latest.revision;
    byId("latest-patch-count").textContent = latest.items.length + "개";
    document.querySelector(".patch-list-feature").hidden = false;
  }

  function renderRow(patch) {
    const row = element("article", "patch-list-row");
    const header = element("div", "patch-list-row-header");
    const date = element("time", "", patch.appliedAt);
    date.dateTime = patch.appliedAt.replaceAll(".", "-");
    header.append(date, element("span", "", patch.revision));

    const copy = element("div");
    const meta = element("div", "patch-list-meta");
    const labels = new Set(patch.items.map((item) => item.category));
    for (const label of labels) meta.append(element("span", "category-tag tag-update", label));
    const title = element("h3");
    title.append(link(patch.title, detailUrl(patch.id)));
    copy.append(meta, title, element("p", "", patch.summary));
    row.append(header, copy);
    return row;
  }

  function renderResults() {
    const search = query.value.trim().toLocaleLowerCase("ko");
    const matches = patches.filter((patch) => {
      const inCategory = !category || patch.items.some((item) => item.category === category);
      const text = (patch.title + " " + patch.summary).toLocaleLowerCase("ko");
      return inCategory && text.includes(search);
    });

    byId("patch-list-count").textContent = "검색 결과 " + matches.length + "건";
    byId("patch-list-empty").hidden = matches.length !== 0;
    byId("patch-list-rows").replaceChildren(...matches.map(renderRow));
    categories.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.category === category)));
  }

  function readFilters() {
    const params = new URLSearchParams(location.search);
    query.value = params.get("q") ?? "";
    const requested = params.get("category");
    category = categories.find((button) => button.dataset.category === requested)?.dataset.category ?? "";
  }

  function updateFilters() {
    const url = new URL(location.href);
    const filters = { q: query.value.trim(), category };
    for (const [key, value] of Object.entries(filters)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
    renderResults();
  }

  async function run() {
    showState(state, "loading");
    try {
      const data = await load();
      patches = [...data.patches].sort((left, right) => right.appliedAt.localeCompare(left.appliedAt));
      readFilters();
      renderLatest(patches[0]);
      renderResults();
      byId("patch-list-content").hidden = false;
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  query.addEventListener("input", updateFilters);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateFilters();
  });
  categories.forEach((button) => button.addEventListener("click", () => {
    category = button.dataset.category;
    updateFilters();
  }));
  byId("patch-list-reset").addEventListener("click", () => {
    query.value = "";
    category = "";
    updateFilters();
    query.focus();
  });

  run();
})();
