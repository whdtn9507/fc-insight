/*
 * 파일명: catalog.js
 * 역할: 선수·클래스의 검색, 신규 판정, 상대 URL을 처리합니다.
 * 주요 기능: 이름 정규화, 14일 기준, 페이지 범위 계산 및 입력 디바운스
 * 관련 파일: catalog-view.js, players.js, player.js, classes.js, dashboard.js
 * 수정 시 주의사항: 14일은 최초 확인 시각부터의 실제 경과 시간입니다.
 */
(() => {
  "use strict";

  const PAGE_SIZE = 40;
  const NEW_PERIOD = 14 * 86_400_000;
  const normalize = (value) => (value ?? "").normalize("NFKC").trim().toLocaleLowerCase("ko");
  const PLAYER_ID = /^(?:[0-9]{9}|EX-SPID-[A-Z0-9]+(?:-[A-Z0-9]+)*)$/;
  const CLASS_CODE = /^(?:[0-9]{3}|EX[A-Z0-9]{2,12})$/;
  const kstDate = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
  });

  function isNew(item, now = Date.now()) {
    const age = now - Date.parse(item.firstSeenAt);
    return age >= 0 && age <= NEW_PERIOD;
  }

  function newestClasses(items, now = Date.now()) {
    return items.filter((item) => isNew(item, now))
      .sort((left, right) => Date.parse(right.firstSeenAt) - Date.parse(left.firstSeenAt));
  }

  function firstSeen(item) {
    const value = Date.parse(item.firstSeenAt);
    return Number.isFinite(value) ? kstDate.format(value) : "미확인";
  }

  function matchesName(item, search) {
    return [item.name, item.englishName].some((name) => normalize(name).includes(search));
  }

  function normalizeQuery(value) {
    return (value ?? "").slice(0, 60);
  }

  function detailId(params, key, validator) {
    const value = params.get(key);
    return value && value.length <= 64 && params.getAll(key).length === 1 && validator.test(value) ? value : null;
  }

  function detailUrl(page, key, value) {
    return page + "?" + new URLSearchParams({ [key]: value });
  }

  function updateUrl(values) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
  }

  function paginate(results, requestedPage) {
    const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
    const page = Math.min(Math.max(1, requestedPage), pageCount);
    const start = (page - 1) * PAGE_SIZE;
    return { page, pageCount, items: results.slice(start, start + PAGE_SIZE) };
  }

  function debounce(handler, delay) {
    let timer;
    const delayed = () => {
      clearTimeout(timer);
      timer = setTimeout(handler, delay);
    };
    delayed.cancel = () => clearTimeout(timer);
    return delayed;
  }

  window.FCCatalog = {
    PLAYER_ID, CLASS_CODE, normalize, isNew, newestClasses, firstSeen, matchesName, normalizeQuery,
    detailId, detailUrl, updateUrl, paginate, debounce
  };
})();
