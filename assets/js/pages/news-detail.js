/*
 * 파일명: news-detail.js
 * 역할: 공지·업데이트 상세의 공통 동작
 * 주요 기능: ID 검증, 핵심 내용·발표일·적용일·확인 시각·출처 표시, 관련 패치 연결
 * 관련 파일: notice.html, update.html, content.js, content/site.json
 * 수정 시 주의사항: 예시 출처는 형식으로 표시하고 문구는 텍스트로 출력합니다.
 */
(() => {
  "use strict";

  const { element, link, load, retry, showState, sourceExample, officialSource } = FCInsight;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const group = document.querySelector("[data-news-type]").dataset.newsType;
  const listPage = group === "notices" ? "notices.html" : "updates.html";
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  function renderArticle(article, patches) {
    byId("news-detail-title").textContent = article.title;
    document.title = article.title + " | FC INSIGHT";
    byId("news-detail-category").textContent = article.category;
    renderDate(byId("news-date"), article.date);
    const appliedDate = byId("news-applied");
    if (appliedDate) renderDate(appliedDate, article.appliedAt);
    const checked = element("time", "", article.checkedAt.slice(0, 16).replace("T", " "));
    checked.dateTime = article.checkedAt;
    byId("news-checked").replaceChildren(checked);
    byId("news-summary").textContent = article.summary;
    byId("news-points").replaceChildren(...article.points.map((point) => {
      const entry = element("li");
      entry.append(element("h3", "", point.title), element("p", "", point.summary));
      return entry;
    }));
    byId("news-source").replaceChildren(
      officialSource(article, group), sourceExample("원문 주소 형식 보기", article.sourceUrl)
    );
    const related = patches.find((patch) => patch.id === article.relatedPatchId);
    if (related) {
      const anchor = byId("news-related-link");
      anchor.textContent = related.title + " →";
      anchor.href = "patch.html?" + new URLSearchParams({ id: related.id });
      byId("news-related").hidden = false;
    }
    byId("news-fallback").hidden = true;
    byId("news-detail").hidden = false;
  }

  function renderDate(target, date) {
    if (!date) {
      target.textContent = "미확인";
      return;
    }
    const time = element("time", "", date);
    time.dateTime = date.replaceAll(".", "-");
    target.replaceChildren(time);
  }

  function showMissing() {
    showState(state, "missingArticle", link("목록으로 돌아가기", listPage, "button button-secondary"));
  }

  async function run() {
    showState(state, "loading");
    if (!id || id.length > 64 || !validId.test(id) || params.getAll("id").length !== 1) {
      showMissing();
      return;
    }
    try {
      const data = await load();
      const article = data[group].find((record) => record.id === id);
      if (!article) {
        showMissing();
        return;
      }
      renderArticle(article, data.patches);
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  run();
})();
