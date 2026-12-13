/*
 * 파일명: patch.js
 * 역할: 패치 상세 화면 동작
 * 주요 기능: ID 확인, 분류 필터, 변경 영역·리비전·출처 표시
 * 관련 파일: patch.html, patches.html, assets/js/content.js
 * 수정 시 주의사항: unknown 변경 전 값과 출처는 추정해 채우지 않습니다.
 */
(() => {
  "use strict";

  const { element, link, sourceExample, badge, showState, load, retry } = FCInsight;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const buttons = [...document.querySelectorAll("[data-category]")];
  const list = byId("change-list");
  const nav = byId("change-nav-list");
  const template = byId("change-template");
  const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  let patch;

  function setText(id, text) {
    byId(id).textContent = text;
  }

  function changeArticle(item, number) {
    const row = template.content.firstElementChild.cloneNode(true);
    row.id = "change-" + item.itemId;
    row.querySelector(".change-number").textContent = number;
    row.querySelector(".category-tag").textContent = item.category;
    row.querySelector("h3").textContent = item.name;

    const fields = {
      statement: item.official.statement,
      before: item.before.value ?? "이전 상태를 확인할 수 없습니다.",
      after: item.after.value,
      delta: "변화량 · — (설명형 변경)",
      impact: item.impact.text,
      review: item.review?.text ?? "아직 직접 플레이 후기가 없습니다."
    };
    Object.entries(fields).forEach(([field, text]) => {
      row.querySelector('[data-field="' + field + '"]').textContent = text;
    });

    const labels = row.querySelectorAll(".area-label");
    ["unknown", "unknown", "unknown", "estimate", "opinion", "unknown"]
      .forEach((type, index) => labels[index].append(badge(type)));
    if (item.before.value === null) row.querySelector('[data-field="before"]').classList.add("unavailable");
    if (item.before.sourceUrl) {
      row.querySelector(".compare-before").append(sourceExample("변경 전 출처 형식", item.before.sourceUrl));
    }
    row.querySelector(".compare-after").append(sourceExample("변경 후 출처 형식", item.after.sourceUrl));
    const reviewMeta = row.querySelector(".review-meta");
    if (item.review) {
      const { reviewer, playedAt, sampleCount } = item.review;
      if (reviewer) reviewMeta.append(element("li", "", "작성자 " + reviewer));
      if (playedAt) reviewMeta.append(element("li", "", "플레이일 " + playedAt));
      if (sampleCount !== undefined) reviewMeta.append(element("li", "", "표본 " + sampleCount + "경기"));
      reviewMeta.hidden = !reviewMeta.childElementCount;
    } else {
      row.querySelector('[data-field="review"]').classList.add("unavailable");
    }
    for (const source of item.sources) {
      const entry = element("li");
      entry.append(sourceExample(source.label, source.url));
      row.querySelector(".source-list").append(entry);
    }
    return row;
  }

  function renderChanges() {
    const requested = new URLSearchParams(location.search).get("category");
    const category = buttons.find((button) => button.dataset.category === requested)?.dataset.category ?? "";
    const items = patch.items.filter((item) => !category || category === item.category);
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.category === category)));
    const rows = items.map((item, index) => {
      const number = String(index + 1).padStart(2, "0");
      const article = changeArticle(item, number);
      const anchor = link(item.name, "#" + article.id);
      const marker = element("span", "", number);
      marker.setAttribute("aria-hidden", "true");
      anchor.prepend(marker);
      const entry = element("li");
      entry.append(anchor);
      return { article, entry };
    });
    list.replaceChildren(...rows.map(({ article }) => article));
    nav.replaceChildren(...rows.map(({ entry }) => entry));
    setText("change-count", "표시 항목 " + items.length + "개");
    showState(byId("changes-state"), items.length ? null : "empty");
  }

  function renderPatch() {
    document.title = patch.title + " | FC INSIGHT";
    setText("patch-crumb", patch.title);
    setText("patch-title", patch.title);
    setText("patch-revision", "예시 데이터 · " + patch.revision);
    setText("patch-date", patch.appliedAt);
    setText("patch-checked", patch.checkedAt);
    setText("patch-count", patch.items.length + "개");
    setText("patch-summary", patch.summary);
    setText("patch-source-url", patch.sourceUrl);
    byId("revision-list").replaceChildren(...patch.revisions.map((revision, index) => {
      const row = element("li");
      row.append(element("strong", "", revision.revision), element("time", "", revision.date),
        element("span", "", revision.note));
      if (index === 0) row.append(badge("new"));
      return row;
    }));
    renderChanges();
    byId("fallback-title").hidden = true;
    byId("patch-content").hidden = false;
    const target = document.getElementById(location.hash.slice(1));
    if (target?.classList.contains("change-item")) target.scrollIntoView();
  }

  function showMissing() {
    showState(state, "missing", link("패치 목록으로 돌아가기", "patches.html", "button button-secondary"));
  }

  async function run() {
    showState(state, "loading");
    if (!id || id.length > 64 || !validId.test(id) || params.getAll("id").length !== 1) {
      showMissing();
      return;
    }
    try {
      const data = await load();
      patch = data.patches.find((item) => item.id === id);
      if (!patch) {
        showMissing();
        return;
      }
      renderPatch();
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  buttons.forEach((button) => button.addEventListener("click", () => {
    const next = new URLSearchParams(location.search);
    if (button.dataset.category) next.set("category", button.dataset.category);
    else next.delete("category");
    history.replaceState(null, "", "?" + next);
    renderChanges();
  }));
  run();
})();
