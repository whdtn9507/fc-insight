/*
 * 파일명: render.js
 * 역할: 방송 미리보기와 프레젠테이션의 공통 슬라이드를 렌더링합니다.
 * 주요 기능: 방송 유형별 배치, 비교 항목과 출처 구분, 넘침 제한
 * 관련 파일: broadcast/content.js, broadcast/studio.js, broadcast/presentation.js, broadcast-output.css
 * 수정 시 주의사항: 문자열은 textContent로 넣고 한 장에 항목 4개만 표시합니다.
 */
(() => {
  "use strict";

  const { element, badge } = FCInsight;
  const { labels } = FCBroadcastContent;

  function render(target, data, index, total) {
    target.replaceChildren();
    target.dataset.kind = data?.kind ?? "empty";
    if (!data) {
      target.append(element("p", "broadcast-empty", "표시할 슬라이드가 없습니다."));
      return;
    }
    const masthead = element("header", "broadcast-masthead");
    masthead.append(element("strong", "", "FC INSIGHT"), element("span", "", (index + 1) + " / " + total));
    const main = element("div", "broadcast-slide-main");
    const category = element("p", "broadcast-category", labels[data.kind]);
    const title = element(target.closest(".studio-preview") ? "h3" : "h1", "broadcast-slide-title", data.title);
    const subtitle = element("p", "broadcast-subtitle", data.subtitle);
    main.append(category, title, subtitle);
    if (data.items.length) {
      const items = element("ul", "broadcast-points");
      for (const item of data.items.slice(0, 4)) {
        const row = element("li", "broadcast-point");
        const head = element("div", "broadcast-point-head");
        head.append(badge(item.tone), element("strong", "", item.label));
        const copy = element("div", item.after ? "broadcast-comparison" : "broadcast-point-copy");
        copy.append(element("p", "", item.text));
        if (item.after) copy.append(element("span", "", "→"), element("p", "", item.after));
        row.append(head, copy);
        items.append(row);
      }
      main.append(items);
    }
    const footer = element("footer", "broadcast-credit");
    const collected = ["class", "record"].includes(data.kind);
    const label = FCInsight.production ? (collected ? "NEXON API · 승인 운영 데이터" : "FC INSIGHT")
      : FCInsight.privatePreview && collected ? "NEXON API · 비공개 미리보기" : "예시 데이터";
    footer.append(element("span", "", label), element("span", "", "Data based on NEXON Open API"));
    target.append(masthead, main, footer);
  }

  window.FCBroadcastRender = { render };
})();
