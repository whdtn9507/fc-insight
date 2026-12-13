/*
 * 파일명: events.js
 * 역할: 이벤트 일정과 상태 필터를 렌더링합니다.
 * 주요 기능: KST 상태 요약, 목록·달력 보기, 상태·분류·정렬, 시간 경계 갱신
 * 관련 파일: events.html, event-calendar.js, event-status.js, content.js, content/site.json
 * 수정 시 주의사항: 상태 계산은 event-status.js에서 공유하며 펼친 출처를 유지합니다.
 */
(() => {
  "use strict";

  const { element, load, retry, showState, sourceExample, officialSource, checkedTime } = FCInsight;
  const { calculate, formatDate, nextRefresh, dayInKst, spansDay } = FCEventStatus;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const filters = [...byId("event-filters").querySelectorAll("button")];
  const views = [...byId("event-view").querySelectorAll("button")];
  const category = byId("event-category");
  const sort = byId("event-sort");
  const calendarSection = byId("event-calendar");
  const selectedDate = byId("event-selected-date");
  const list = byId("event-list");
  const symbols = { active: "●", upcoming: "◷", ended: "■" };
  let events = [];
  let timer;
  let activeFilter;
  let view = "list";
  let selectedDay;
  const calendar = FCEventCalendar.create(calendarSection, (day) => {
    selectedDay = day;
    renderResults();
  });

  function renderEvent(event) {
    const row = element("article", "event-schedule-row");
    row.dataset.eventId = event.id;
    const copy = element("div");
    const meta = element("div", "news-meta");
    meta.append(element("span", "schedule-status " + event.status, symbols[event.status] + " " + event.label));
    if (event.endingSoon) meta.append(element("span", "schedule-status ending", "▲ " + (event.dday === "D-DAY" ? "오늘 종료" : "종료 임박")));
    meta.append(element("span", "category-tag", event.category ?? "기타"));
    copy.append(meta, element("h3", "", event.title));
    const period = formatDate(event.startAt) + " ~ " + formatDate(event.endAt);
    copy.append(element("p", "event-period", period), element("p", "", event.summary));
    const source = sourceExample("출처 형식 보기", event.sourceUrl);
    source.open = list.querySelector('[data-event-id="' + event.id + '"] details')?.open ?? false;
    const sources = element("div", "source-row");
    sources.append(officialSource(event, "events"), checkedTime(event.checkedAt));
    copy.append(sources, source);
    row.append(element("strong", "dday", event.dday), copy);
    return row;
  }

  function compareEvents(left, right, now) {
    const latestFirst = right.startAt.localeCompare(left.startAt);
    if (sort.value === "earliest") return -latestFirst;
    if (sort.value !== "ending") return latestFirst;
    if (!left.endAt || !right.endAt) {
      if (left.endAt === right.endAt) return latestFirst;
      return left.endAt ? -1 : 1;
    }
    const leftPast = Date.parse(left.endAt) <= now;
    const rightPast = Date.parse(right.endAt) <= now;
    if (leftPast !== rightPast) return leftPast ? 1 : -1;
    const earlyEnd = left.endAt.localeCompare(right.endAt);
    return (leftPast ? -earlyEnd : earlyEnd) || latestFirst;
  }

  function renderResults(now = Date.now()) {
    const current = events.map((event) => ({ ...event, ...calculate(event, now) }));
    const filtered = current.filter((event) =>
      (!activeFilter || event.status === activeFilter) &&
      (!category.value || (event.category ?? "기타") === category.value)
    ).sort((left, right) => compareEvents(left, right, now));
    const isCalendar = view === "calendar";
    calendarSection.hidden = !isCalendar;
    selectedDate.hidden = !isCalendar;
    let matches = filtered;
    if (isCalendar) {
      const today = dayInKst(now);
      selectedDay ??= today;
      calendar.setEvents(filtered, today);
      selectedDate.textContent = FCEventCalendar.dateLabel(selectedDay) + " 일정";
      matches = filtered.filter((event) => spansDay(event, selectedDay));
    }
    const counts = { active: 0, upcoming: 0, ended: 0 };
    current.forEach((event) => counts[event.status]++);
    for (const [status, count] of Object.entries(counts)) byId(status + "-count").textContent = count;
    const visibleState = matches.map(({ id, status, dday }) => id + status + dday).join("|");
    if (list.dataset.visibleState !== visibleState) {
      const activeElement = document.activeElement;
      const focused = activeElement.closest(".event-schedule-row")?.dataset.eventId;
      const selector = activeElement.matches("a") ? "a" : "summary";
      list.replaceChildren(...matches.map(renderEvent));
      list.dataset.visibleState = visibleState;
      if (focused) {
        const retained = list.querySelector('[data-event-id="' + focused + '"] ' + selector);
        (retained ?? filters.find((button) => button.dataset.status === activeFilter)).focus();
      }
    }
    byId("event-result").textContent = "이벤트 " + matches.length + "건";
    byId("event-empty").hidden = matches.length !== 0;
    byId("event-empty").querySelector("p").textContent = isCalendar
      ? "선택한 날짜에 조건과 일치하는 이벤트가 없습니다."
      : "선택한 조건과 일치하는 이벤트가 없습니다.";
    filters.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.status === activeFilter)));
    views.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === view)));
  }

  function updateFilters() {
    const url = new URL(location.href);
    const values = { status: activeFilter, category: category.value, sort: sort.value === "latest" ? "" : sort.value,
      view: view === "calendar" ? view : "" };
    for (const [name, value] of Object.entries(values)) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    history.replaceState(null, "", url);
    renderResults();
  }

  function refresh() {
    const now = Date.now();
    renderResults(now);
    clearTimeout(timer);
    timer = setTimeout(refresh, Math.max(1, nextRefresh(events, now) - Date.now()));
  }

  async function run() {
    showState(state, "loading");
    try {
      const data = await load();
      events = data.events;
      const params = new URLSearchParams(location.search);
      const selected = params.get("status");
      activeFilter = filters.find((button) => button.dataset.status === selected)?.dataset.status ?? "";
      const categories = [...new Set(events.map((event) => event.category ?? "기타"))].sort((a, b) => a.localeCompare(b, "ko"));
      category.replaceChildren(new Option("전체 분류", ""), ...categories.map((name) => new Option(name, name)));
      const requestedCategory = params.get("category");
      category.value = categories.includes(requestedCategory) ? requestedCategory : "";
      const requestedSort = params.get("sort");
      sort.value = [...sort.options].some((option) => option.value === requestedSort) ? requestedSort : "latest";
      view = params.get("view") === "calendar" ? "calendar" : "list";
      refresh();
      byId("events-content").hidden = false;
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  for (const button of filters) {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.status;
      updateFilters();
    });
  }
  for (const button of views) {
    button.addEventListener("click", () => {
      view = button.dataset.view;
      updateFilters();
    });
  }
  category.addEventListener("change", updateFilters);
  sort.addEventListener("change", updateFilters);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && activeFilter !== undefined) refresh();
  });

  run();
})();
