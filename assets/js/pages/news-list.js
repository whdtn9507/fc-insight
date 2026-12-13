/*
 * 파일명: news-list.js
 * 역할: 공지·업데이트 목록의 공통 동작
 * 주요 기능: URL 검색 조건, 분류, 더 보기 및 상세 링크
 * 관련 파일: notices.html, updates.html, content.js, content/site.json
 * 수정 시 주의사항: 검색은 제목·요약에서 최대 50자로 수행합니다.
 */
(() => {
  "use strict";

  const { element, link, badge, load, retry, showState, sourceExample, officialSource, checkedTime } = FCInsight;
  const main = document.querySelector("[data-news-type]");
  const content = document.getElementById("news-list-content");
  const form = content.querySelector("form");
  const query = document.getElementById("news-query");
  const category = document.getElementById("news-category");
  const result = document.getElementById("news-result");
  const empty = document.getElementById("news-empty");
  const rows = document.getElementById("news-rows");
  const more = document.getElementById("news-more");
  const state = document.querySelector(".load-state");
  const pageSize = 5;
  const group = main.dataset.newsType;
  const detailPage = group === "notices" ? "notice.html" : "update.html";
  let articles = [];
  let limit = pageSize;

  function renderRow(article, index) {
    const row = element("article", "news-entry");
    const number = element("span", "news-sequence", String(index + 1).padStart(2, "0"));
    number.setAttribute("aria-hidden", "true");
    const copy = element("div");
    const meta = element("div", "news-meta");
    const date = element("time", "", (group === "updates" ? "발표 " : "") + article.date);
    date.dateTime = article.date.replaceAll(".", "-");
    meta.append(badge(article.status), element("span", "category-tag", article.category), date);
    if (group === "updates") {
      const applied = element(article.appliedAt ? "time" : "span", "source-checked", "적용 " + (article.appliedAt ?? "미확인"));
      if (article.appliedAt) applied.dateTime = article.appliedAt.replaceAll(".", "-");
      meta.append(applied);
    }
    const title = element("h3");
    const params = new URLSearchParams({ id: article.id });
    title.append(link(article.title, detailPage + "?" + params));
    const sources = element("div", "source-row");
    sources.append(officialSource(article, group), checkedTime(article.checkedAt));
    copy.append(meta, title, element("p", "", article.summary), sources, sourceExample("출처 형식 보기", article.sourceUrl));
    row.append(number, copy);
    return row;
  }

  function renderResults() {
    const search = query.value.trim().toLocaleLowerCase("ko");
    const matches = articles.filter((article) => {
      const matchesCategory = !category.value || category.value === article.category;
      const text = (article.title + " " + article.summary).toLocaleLowerCase("ko");
      return matchesCategory && text.includes(search);
    });
    rows.replaceChildren(...matches.slice(0, limit).map(renderRow));
    result.textContent = "검색 결과 " + matches.length + "건";
    empty.hidden = matches.length !== 0;
    empty.querySelector("p").textContent = query.value.trim()
      ? "‘" + query.value.trim() + "’에 대한 결과가 없습니다."
      : "선택한 분류의 소식이 없습니다.";
    more.hidden = matches.length <= limit;
  }

  function updateFilters() {
    const url = new URL(location.href);
    const filters = { q: query.value.trim(), category: category.value };
    for (const [key, value] of Object.entries(filters)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
    limit = pageSize;
    renderResults();
  }

  async function run() {
    showState(state, "loading");
    try {
      const data = await load();
      articles = [...data[group]].sort((left, right) => right.date.localeCompare(left.date));
      const categories = [...new Set(articles.map((article) => article.category))];
      category.replaceChildren(new Option("전체", ""), ...categories.map((name) => new Option(name, name)));
      const params = new URLSearchParams(location.search);
      query.value = (params.get("q") ?? "").slice(0, 50);
      const requested = params.get("category");
      category.value = categories.includes(requested) ? requested : "";
      renderResults();
      content.hidden = false;
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  query.addEventListener("input", updateFilters);
  category.addEventListener("change", updateFilters);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateFilters();
  });
  more.addEventListener("click", () => {
    const firstNewIndex = limit;
    limit += pageSize;
    renderResults();
    rows.querySelectorAll("h3 a")[firstNewIndex]?.focus();
  });
  document.getElementById("news-reset").addEventListener("click", () => {
    query.value = "";
    category.value = "";
    updateFilters();
    query.focus();
  });

  run();
})();
