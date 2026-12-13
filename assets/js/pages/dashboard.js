/*
 * 파일명: dashboard.js
 * 역할: 대시보드용 데이터 표시
 * 주요 기능: 대표 패치, 소식·상태, KST 이벤트 갱신과 공통 신규 클래스 표시
 * 관련 파일: index.html, dashboard.css, content.js, event-status.js, catalog.js, catalog-view.js
 * 수정 시 주의사항: 대표 패치와 상세 데이터는 같은 원본에서 읽습니다.
 */
(() => {
  "use strict";

  const { element, link, badge, showState, load, retry } = FCInsight;
  const { calculate, formatDate, nextRefresh } = FCEventStatus;
  const { newestClasses, detailUrl } = FCCatalog;
  const byId = (id) => document.getElementById(id);
  const indexLabel = (index) => String(index + 1).padStart(2, "0");
  const state = document.querySelector(".load-state");
  const content = byId("dashboard-content");
  let eventTimer;
  let eventRecords;

  function renderFeatured(patch) {
    const feature = document.querySelector(".featured-patch");
    feature.hidden = !patch;
    if (!patch) return;
    byId("feature-date").textContent = "예시 데이터 · 적용일 " + patch.appliedAt;
    byId("feature-title").textContent = patch.title;
    byId("feature-summary").textContent = patch.summary;
    byId("feature-detail").href = "patch.html?" + new URLSearchParams({ id: patch.id });
    byId("key-count").textContent = String(patch.items.length).padStart(2, "0");
    byId("key-changes").replaceChildren(...patch.items.map((item, index) => {
      const row = element("li");
      const copy = element("div");
      copy.append(element("strong", "", item.name), element("p", "", item.official.statement));
      row.append(element("span", "", indexLabel(index)), copy);
      return row;
    }));
  }

  function renderEvent(event) {
    const row = element("article", "event-row");
    const copy = element("div");
    const period = formatDate(event.startAt, true) + " ~ " + formatDate(event.endAt, true);
    copy.append(element("h3", "", event.title), element("p", "", period),
      element("p", "", event.endingSoon ? "마감 임박" : event.label));
    row.append(element("span", "dday", event.dday), copy);
    return row;
  }

  function renderNotice(notice, index) {
    const row = element("article", "dashboard-notice");
    const copy = element("div");
    const meta = element("div", "notice-meta");
    meta.append(badge(notice.status), element("span", "", notice.category), element("time", "", notice.date.slice(5)));
    const title = element("h3");
    title.append(link(notice.title, "notice.html?" + new URLSearchParams({ id: notice.id }), "dashboard-story-link"));
    copy.append(meta, title);
    row.append(element("span", "notice-index", indexLabel(index)), copy);
    return row;
  }

  function renderUpdate(update, index) {
    const row = element("article", "recent-update");
    const order = element("div", "update-order");
    const copy = element("div");
    order.append(element("span", "", indexLabel(index)), element("time", "", update.date));
    const title = element("h3");
    title.append(link(update.title, "update.html?" + new URLSearchParams({ id: update.id }), "dashboard-story-link"));
    copy.append(element("span", "update-category", update.category), title,
      element("p", "", update.summary));
    row.append(order, copy);
    if (index === 0) row.append(badge("new"));
    return row;
  }

  function renderClass(item, index) {
    const row = element("article", "class-item");
    const placeholder = element("div", "class-placeholder");
    const figure = element("div", "placeholder-person");
    const copy = element("div", "class-info");
    const meta = element("div");
    if (item.imageUrl) {
      placeholder.append(FCCatalogView.image(item, item.name));
    } else {
      placeholder.setAttribute("aria-hidden", "true");
      figure.append(element("i"), element("b"));
      placeholder.append(element("span", "", indexLabel(index)), figure,
        element("small", "", "IMAGE PLACEHOLDER"));
    }
    const source = FCInsight.production ? "NEXON API" : FCInsight.privatePreview ? "NEXON API · 비공개" : "예시 데이터";
    meta.append(badge("new"), element("span", "", source));
    const title = element("h3");
    title.append(link(item.englishName ?? item.name, detailUrl("class.html", "code", item.code), "dashboard-story-link"));
    copy.append(meta, title, element("p", "", item.code));
    row.append(placeholder, copy);
    return row;
  }

  function renderFeed(id, items, row) {
    const target = byId(id);
    target.replaceChildren(...items.map(row));
    if (!items.length) target.append(element("p", "feed-empty", "표시할 항목이 없습니다."));
  }

  async function refreshHealth() {
    const summary = byId("health-status");
    const headline = byId("source-status");
    try {
      const data = await FCInsight.loadStatus();
      if (data.mode === "example") return;
      const severity = ["expired", "error", "stale", "unknown", "ok"];
      const status = severity.find((level) => data.datasets.some((row) => row.status === level));
      const label = FCInsight.statusLabels[status] ?? FCInsight.statusLabels.unknown;
      headline.textContent = label;
      const latest = (field) => data.datasets.map((row) => row[field]).filter(Boolean)
        .sort((left, right) => Date.parse(right) - Date.parse(left))[0];
      const display = (instant) => instant ? FCInsight.checkedTime(instant).textContent.replace(/^확인 /, "") : "미확인";
      summary.textContent = label + " · 시도 " + display(latest("attemptedAt")) +
        " · 성공 " + display(latest("succeededAt"));
    } catch {
      if (FCInsight.operational) {
        headline.textContent = "미확인";
        summary.textContent = "수집 상태를 불러오지 못했습니다.";
      }
    }
  }

  function refreshEvents() {
    const now = Date.now();
    const activeEvents = eventRecords.map((event) => ({ ...event, ...calculate(event, now) }))
      .filter((event) => event.status === "active")
      .sort((left, right) => (left.endAt ?? "9999").localeCompare(right.endAt ?? "9999"));
    renderFeed("event-rows", activeEvents.slice(0, 4), renderEvent);
    clearTimeout(eventTimer);
    eventTimer = setTimeout(refreshEvents, Math.max(1, nextRefresh(eventRecords, now) - Date.now()));
  }

  async function run() {
    showState(state, "loading");
    try {
      const data = await load();
      void refreshHealth();
      eventRecords = data.events;
      refreshEvents();
      const newestFirst = (left, right) => right.date.localeCompare(left.date);
      renderFeed("notice-rows", [...data.notices].sort(newestFirst).slice(0, 5), renderNotice);
      renderFeed("update-rows", [...data.updates].sort(newestFirst).slice(0, 5), renderUpdate);
      const newClasses = newestClasses(data.classes).slice(0, 4);
      renderFeed("class-rows", newClasses, renderClass);
      if (!newClasses.length) byId("class-rows").firstElementChild.textContent = "현재 신규 클래스가 없습니다.";
      const latestPatch = data.patches.reduce((latest, patch) =>
        !latest || latest.appliedAt < patch.appliedAt ? patch : latest, null);
      renderFeatured(latestPatch);
      content.hidden = false;
      showState(state, null);
    } catch {
      if (FCInsight.operational) void refreshHealth();
      showState(state, "error", retry(run));
    }
  }

  const demo = byId("state-examples");
  const toggle = document.querySelector(".state-toggle");
  const buttons = demo.querySelectorAll("button[data-state]");
  function selectState(active) {
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === active)));
    const action = active.dataset.state === "error"
      ? link("데이터 상태 보기", "status.html", "button button-secondary")
      : null;
    showState(byId("state-demo"), active.dataset.state, action);
  }
  buttons.forEach((button) => button.addEventListener("click", () => selectState(button)));
  selectState(demo.querySelector('[aria-pressed="true"]'));
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    demo.hidden = !demo.hidden;
    toggle.setAttribute("aria-expanded", String(!demo.hidden));
    toggle.textContent = demo.hidden ? "상태 예시 보기 ↓" : "상태 예시 닫기 ↑";
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && eventRecords) refreshEvents();
  });

  run();
})();
