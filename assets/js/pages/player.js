/*
 * 파일명: player.js
 * 역할: 선수 상세의 프로필과 같은 선수의 다른 클래스를 표시합니다.
 * 주요 기능: spid 조회, 이미지 대체, 클래스 상세 연결, 잘못된 ID 처리
 * 관련 파일: player.html, catalog.js, catalog-view.js, content.js
 * 수정 시 주의사항: 동명이인은 이름 대신 pid로 구분합니다.
 */
(() => {
  "use strict";

  const { element, link, load, loadPlayers, retry, showState } = FCInsight;
  const { PLAYER_ID, detailId, detailUrl } = FCCatalog;
  const { image, classLink } = FCCatalogView;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const id = detailId(new URLSearchParams(location.search), "spid", PLAYER_ID);

  function showMissing() {
    showState(state, "missingPlayer", link("선수 목록으로 돌아가기", "players.html", "button button-secondary"));
  }

  function renderPlayer(player, players, classData) {
    const classes = new Map(classData.map((item) => [item.code, item]));
    document.title = player.name + " | FC INSIGHT";
    byId("player-name").textContent = player.name;
    byId("player-english").textContent = player.englishName ?? "";
    byId("player-class").replaceChildren(classLink(player.classCode, classes));
    byId("player-id").textContent = player.spid;
    byId("player-image").replaceChildren(image(player, player.name));

    const variants = players.filter((item) => item.pid === player.pid && item.spid !== player.spid &&
      (item.classCode !== player.classCode || !item.classCode));
    byId("other-classes").replaceChildren(...variants.map((variant) => {
      const row = element("li");
      const playerUrl = detailUrl("player.html", "spid", variant.spid);
      const label = classes.get(variant.classCode)?.name ?? variant.classCode ?? variant.name;
      row.append(classLink(variant.classCode, classes),
        link(label + " 선수 상세 →", playerUrl, "catalog-link"));
      return row;
    }));
    byId("other-empty").hidden = variants.length !== 0;
    byId("catalog-fallback").hidden = true;
    byId("catalog-content").hidden = false;
  }

  async function run() {
    showState(state, "loading");
    if (!id) {
      showMissing();
      return;
    }
    try {
      const data = await load();
      const players = await loadPlayers(data.playerIndexes);
      const player = players.find((item) => item.spid === id);
      if (!player) {
        showMissing();
        return;
      }
      renderPlayer(player, players, data.classes);
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  run();
})();
