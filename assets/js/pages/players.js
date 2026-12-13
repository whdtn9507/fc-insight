/*
 * 파일명: players.js
 * 역할: 전체 선수 목록과 클래스 상세의 소속 선수 목록을 구동합니다.
 * 주요 기능: 300ms 검색, 2글자 제한, 클래스 필터, 40건 페이지네이션, URL 복원
 * 관련 파일: players.html, class.html, catalog.js, catalog-view.js, content.js
 * 수정 시 주의사항: 클래스 상세의 검색은 해당 클래스 코드 범위를 유지합니다.
 */
(() => {
  "use strict";

  const { link, load, loadPlayers, retry, showState, badge } = FCInsight;
  const { CLASS_CODE, normalize, matchesName, normalizeQuery, detailId, updateUrl, paginate, debounce, isNew } = FCCatalog;
  const { image, firstSeenElement, playerCard } = FCCatalogView;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const scoped = byId("main").hasAttribute("data-class-detail");
  const input = byId("player-query");
  const classFilter = byId("player-class-filter");
  const result = byId("player-result-count");
  const rows = byId("player-rows");
  const empty = byId("player-empty");
  const controls = byId("player-pages");
  const previous = byId("player-prev");
  const next = byId("player-next");
  const views = [...byId("player-view").querySelectorAll("button")];
  const params = new URLSearchParams(location.search);
  const classCode = scoped ? detailId(params, "code", CLASS_CODE) : null;
  let classes;
  let players = [];
  let appliedQuery = "";
  let page = 1;
  let view = "grid";
  let composing = false;

  function renderResults() {
    const query = normalize(appliedQuery);
    const isShort = Array.from(query).length === 1;
    const selected = classFilter?.value;
    const matches = isShort ? [] : players.filter((player) =>
      (!selected || player.classCode === selected) && matchesName(player, query)
    );
    const paginated = paginate(matches, page);
    page = paginated.page;
    result.textContent = "검색 결과 " + matches.length + "건";
    empty.querySelector("p").textContent = isShort
      ? "두 글자 이상 입력해 주세요."
      : "조건에 맞는 선수가 없습니다.";
    empty.hidden = matches.length !== 0;
    rows.dataset.view = view;
    rows.replaceChildren(...paginated.items.map((player) => playerCard(player, classes)));
    views.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === view)));

    controls.hidden = paginated.pageCount <= 1;
    byId("player-page-label").textContent = page + " / " + paginated.pageCount + " 페이지";
    previous.disabled = page === 1;
    next.disabled = page === paginated.pageCount;
    const filters = { q: appliedQuery.trim(), page: page > 1 ? page : "", view: view === "list" ? "list" : "" };
    if (classFilter) filters.class = selected;
    updateUrl(filters);
  }

  function applySearch() {
    appliedQuery = normalizeQuery(input.value);
    page = 1;
    renderResults();
  }

  function renderClass(item) {
    byId("class-name").textContent = item.name;
    byId("class-english").textContent = item.englishName ?? "";
    byId("class-code").textContent = item.code;
    byId("class-image").replaceChildren(image(item, item.name));
    byId("class-seen").replaceChildren(firstSeenElement(item));
    if (isNew(item)) byId("class-new").replaceChildren(badge("new"));
    byId("catalog-fallback").hidden = true;
    document.title = item.name + " | FC INSIGHT";
  }

  function showMissing() {
    const back = link("클래스 목록으로 돌아가기", "classes.html", "button button-secondary");
    showState(state, "missingClass", back);
  }

  async function run() {
    showState(state, "loading");
    if (scoped && !classCode) {
      showMissing();
      return;
    }
    try {
      const data = await load();
      classes = new Map(data.classes.map((item) => [item.code, item]));
      const selectedClass = classes.get(classCode);
      if (scoped && !selectedClass) {
        showMissing();
        return;
      }
      const index = await loadPlayers(data.playerIndexes);
      players = scoped ? index.filter((player) => player.classCode === classCode) : index;
      if (scoped) renderClass(selectedClass);
      if (classFilter) {
        classFilter.replaceChildren(new Option("전체 클래스", ""), ...data.classes.map((item) => new Option(item.name, item.code)));
        const requestedClass = params.get("class");
        classFilter.value = classes.has(requestedClass) ? requestedClass : "";
      }
      appliedQuery = normalizeQuery(params.get("q"));
      input.value = appliedQuery;
      view = params.get("view") === "list" ? "list" : "grid";
      const pageValue = params.get("page") ?? "";
      page = /^[1-9]\d{0,8}$/.test(pageValue) ? Number(pageValue) : 1;
      renderResults();
      byId("catalog-content").hidden = false;
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  const scheduleSearch = debounce(applySearch, 300);
  input.addEventListener("compositionstart", () => {
    composing = true;
    scheduleSearch.cancel();
  });
  input.addEventListener("compositionend", () => {
    composing = false;
    scheduleSearch();
  });
  input.addEventListener("input", (event) => {
    if (!event.isComposing && !composing) scheduleSearch();
  });
  byId("player-filters").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!composing && input.value !== appliedQuery) scheduleSearch();
  });
  classFilter?.addEventListener("change", () => {
    page = 1;
    renderResults();
  });
  for (const button of views) {
    button.addEventListener("click", () => {
      view = button.dataset.view;
      renderResults();
    });
  }

  function movePage(by) {
    page += by;
    renderResults();
    byId("player-results-title").focus();
  }
  previous.addEventListener("click", () => movePage(-1));
  next.addEventListener("click", () => movePage(1));

  run();
})();
