/*
 * 파일명: catalog-view.js
 * 역할: 여러 화면이 공유하는 선수·클래스 DOM을 만듭니다.
 * 주요 기능: 이미지 대체, 선수 카드, 클래스 링크, 최초 확인일 표시
 * 관련 파일: catalog.js, content.js, catalog.css, 운영 선수·클래스 페이지
 * 수정 시 주의사항: 로컬 이미지 후보를 순서대로 시도한 뒤 중립 이미지를 표시합니다.
 */
(() => {
  "use strict";

  const { element, link, badge } = FCInsight;
  const { firstSeen, detailUrl, isNew } = FCCatalog;
  const allowedImage = /^assets\/img\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:png|webp|jpe?g|avif)$/;

  function image(item, label) {
    const wrapper = element("div", "catalog-media");
    const placeholder = element("div", "catalog-silhouette");
    placeholder.setAttribute("role", "img");
    placeholder.setAttribute("aria-label", label + " 대체 이미지");
    placeholder.append(element("span"), element("i"));
    wrapper.append(placeholder);

    const sources = [...new Set([item.imageUrl, item.baseImageUrl])].filter((url) =>
      typeof url === "string" && allowedImage.test(url)
    );
    if (!sources.length) return wrapper;

    const picture = element("img", "catalog-picture");
    picture.alt = label + " 예시 이미지";
    picture.decoding = "async";
    picture.hidden = true;
    wrapper.append(picture);
    picture.addEventListener("load", () => {
      placeholder.hidden = true;
      picture.hidden = false;
    });
    picture.addEventListener("error", () => {
      const next = sources.shift();
      if (next) picture.src = next;
      else picture.remove();
    });
    picture.src = sources.shift();
    return wrapper;
  }

  function classLink(code, classes) {
    const item = classes.get(code);
    return item
      ? link(item.name, detailUrl("class.html", "code", code), "catalog-link")
      : element("span", "catalog-muted", code ? code + " · 이름 확인 중" : "클래스 미확인");
  }

  function playerCard(player, classes) {
    const card = element("article", "catalog-player");
    const copy = element("div", "catalog-player-copy");
    const name = element("h3");
    name.append(link(player.name, detailUrl("player.html", "spid", player.spid), "catalog-link"));
    copy.append(name);
    if (player.englishName) copy.append(element("p", "catalog-muted", player.englishName));
    copy.append(classLink(player.classCode, classes));
    card.append(image(player, player.name), copy);
    return card;
  }

  function firstSeenElement(item) {
    const label = firstSeen(item);
    if (label === "미확인") return element("span", "", "미확인");
    const time = element("time", "", label);
    time.dateTime = item.firstSeenAt;
    return time;
  }

  function classRow(item, now) {
    const row = element("article", "catalog-class-row");
    const copy = element("div", "catalog-player-copy");
    const title = element("h3");
    if (isNew(item, now)) copy.append(badge("new"));
    title.append(link(item.name, detailUrl("class.html", "code", item.code), "catalog-link"));
    const seen = element("p", "catalog-muted", "최초 확인일 ");
    seen.append(firstSeenElement(item));
    copy.append(title, element("p", "catalog-muted", item.code), seen);
    row.append(image(item, item.name), copy);
    return row;
  }

  window.FCCatalogView = { image, classLink, playerCard, firstSeenElement, classRow };
})();
