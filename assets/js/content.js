/*
 * 파일명: content.js
 * 역할: 공통 예시 데이터·UI 처리
 * 주요 기능: jQuery JSON 요청, 응답 계약 확인, DOM·공식 출처·상태 헬퍼
 * 관련 파일: content/site.json, schemas/site.schema.json, assets/js/pages/
 * 수정 시 주의사항: defer 로드 순서와 data-content 상대 경로를 유지하고 문구는 textContent로 넣습니다.
 */
(() => {
  "use strict";

  const url = document.currentScript.dataset.content;
  const privatePreview = document.documentElement.dataset.dataMode === "private-preview" &&
    location.hostname === "127.0.0.1";
  const production = document.documentElement.dataset.dataMode === "production";
  const operational = privatePreview || production;
  const mode = production ? "production" : privatePreview ? "private-preview" : "example";
  let nextExpiry = Infinity;
  let expiryTimer;

  function validateMode(data, { statusOnly = false } = {}) {
    if (operational) {
      if (data?.mode !== mode || data.source !== "nexon-open-api") return false;
      if (data.validUntil === null) return privatePreview;
      const until = Date.parse(data.validUntil);
      if (!Number.isFinite(until)) return false;
      if (until <= Date.now()) {
        if (production) document.documentElement.dataset.dataExpired = "true";
        return production && statusOnly;
      }
      if (until < nextExpiry) {
        nextExpiry = until;
        clearTimeout(expiryTimer);
        scheduleExpiry();
      }
      return true;
    }
    return data?.mode === undefined || data.mode === "example";
  }

  function scheduleExpiry() {
    const remaining = nextExpiry - Date.now();
    if (remaining <= 0) {
      document.body.replaceChildren();
      location.reload();
    } else {
      expiryTimer = setTimeout(scheduleExpiry, Math.min(remaining, 86_400_000));
    }
  }

  if (operational) {
    window.addEventListener("pageshow", () => {
      if (nextExpiry <= Date.now()) scheduleExpiry();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && nextExpiry <= Date.now()) scheduleExpiry();
    });
  }

  function markPreview() {
    if (!operational) return;
    for (const target of document.querySelectorAll("[data-private-label]")) {
      target.textContent = production ? (target.dataset.productionLabel ?? "NEXON API · 승인 운영 데이터")
        : (target.dataset.privateLabel || "NEXON API · 비공개 미리보기");
    }
  }
  const officialPages = {
    notices: ["공식 공지 목록 ↗", "https://fconline.nexon.com/news/notice/list"],
    updates: ["공식 업데이트 목록 ↗", "https://fconline.nexon.com/news/update"],
    events: ["공식 이벤트 목록 ↗", "https://fconline.nexon.com/news/events/list"]
  };
  const states = {
    loading: ["◌", "데이터를 불러오는 중", "잠시만 기다려 주세요."],
    empty: ["○", "표시할 항목이 없습니다", "다른 분류를 선택하거나 목록에서 패치를 골라 주세요."],
    error: ["!", "데이터를 불러오지 못했습니다", "연결 상태를 확인한 뒤 다시 시도해 주세요."],
    stale: ["◷", "마지막으로 저장된 예시", "최신 확인 시각을 확인해 주세요."],
    expired: ["×", "데이터를 갱신 중입니다", "확인 기간이 지난 데이터는 표시하지 않습니다."],
    missing: ["?", "패치를 찾을 수 없습니다", "주소를 확인하거나 패치 목록에서 항목을 선택해 주세요."],
    missingArticle: ["?", "삭제되었거나 없는 글입니다.", "주소를 확인하거나 목록에서 글을 선택해 주세요."],
    missingPlayer: ["?", "삭제되었거나 없는 선수입니다.", "주소를 확인하거나 선수 목록에서 다시 찾아보세요."],
    missingClass: ["?", "삭제되었거나 없는 클래스입니다.", "주소를 확인하거나 클래스 목록에서 다시 찾아보세요."],
    missingOwner: ["?", "등록된 구단주를 찾을 수 없습니다.", "등록 구단주 목록에서 확인할 프로필을 선택해 주세요."],
    missingMatch: ["?", "경기 기록을 찾을 수 없습니다.", "구단주의 경기 목록에서 기록을 다시 선택해 주세요."]
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function link(text, url, className) {
    const anchor = element("a", className, text);
    anchor.href = url;
    return anchor;
  }

  function sourceExample(label, url) {
    const details = element("details", "source-example");
    details.append(element("summary", "source-link", label), element("code", "", url));
    return details;
  }

  function officialSource(record, group) {
    let destination;
    if (record.officialUrl) {
      try {
        const candidate = new URL(record.officialUrl);
        const hosts = ["fconline.nexon.com", "events.fconline.nexon.com"];
        if (candidate.protocol === "https:" && hosts.includes(candidate.hostname) &&
            !candidate.username && !candidate.password && !candidate.port) destination = candidate.href;
      } catch {
        // 형식이 잘못된 주소는 공식 목록 링크로 대체합니다.
      }
    }
    const [listLabel, listUrl] = officialPages[group];
    const title = group === "events" ? "공식 이벤트 페이지 ↗" : "공식 원문 ↗";
    return link(destination ? title : listLabel, destination ?? listUrl, "source-link");
  }

  function checkedTime(instant) {
    const time = element("time", "source-checked", "확인 " + instant.slice(0, 16).replace("T", " ") + " KST");
    time.dateTime = instant;
    return time;
  }

  function badge(type) {
    const labels = { unknown: "미확인", official: "공식", estimate: "추정", opinion: "개인 분석", new: "NEW" };
    const badge = element("span", "info-label label-" + type);
    const symbol = element("span", "label-symbol", type === "new" ? "N" : "●");
    symbol.setAttribute("aria-hidden", "true");
    badge.append(symbol, labels[type]);
    return badge;
  }

  function showState(target, type, action) {
    if (type === "error" && document.documentElement.dataset.dataExpired) type = "expired";
    target.hidden = !type;
    if (!type) {
      target.replaceChildren();
      return;
    }
    const [symbol, title, description] = states[type];
    const icon = element("span", "state-icon state-" + type, symbol);
    icon.setAttribute("aria-hidden", "true");
    target.replaceChildren(icon, element("strong", "", title), element("p", "", description));
    if (action) target.append(action);
  }

  function loadJson(address, fresh = false) {
    return Promise.resolve($.ajax({ url: address, dataType: "json", timeout: 8000, cache: !fresh && !operational }));
  }

  function load({ fresh = false } = {}) {
    return loadJson(url, fresh).then((data) => {
      if (data?.schemaVersion !== 1 || !validateMode(data) || data.example !== !production || !Array.isArray(data.patches) ||
          !Array.isArray(data.notices) || !Array.isArray(data.updates) ||
          !Array.isArray(data.events) || !Array.isArray(data.classes)) {
        throw new Error("Invalid example content");
      }
      markPreview();
      return data;
    });
  }

  async function loadPlayers(indexes) {
    if (!Array.isArray(indexes) || !indexes.length || indexes.some((name) => !/^players-\d{3}\.json$/.test(name))) {
      throw new Error("Invalid player search index");
    }
    const base = new URL(url, document.baseURI);
    const chunks = await Promise.all(indexes.map((name) => loadJson(new URL(name, base).href)));
    if (chunks.some((chunk) => !Array.isArray(chunk))) throw new Error("Invalid player search chunk");
    return chunks.flat();
  }

  async function loadOwnerRecords({ fresh = false } = {}) {
    const base = new URL(url, document.baseURI);
    const data = await loadJson(new URL("owner-records.json", base).href, fresh);
    if (data?.schemaVersion !== 1 || !validateMode(data) || data.example !== !operational ||
        !Array.isArray(data.owners) || !Array.isArray(data.matches)) {
      throw new Error("Invalid example owner records");
    }
    markPreview();
    return data;
  }

  async function loadStatus() {
    const base = new URL(url, document.baseURI);
    const data = await loadJson(new URL("status.json", base).href, true);
    if (data?.schemaVersion !== 1 || !validateMode(data, { statusOnly: true }) || !Array.isArray(data.datasets)) {
      throw new Error("Invalid data status");
    }
    markPreview();
    if (operational) {
      const now = Date.now();
      const releaseExpired = production && Date.parse(data.validUntil) <= now;
      data.datasets = data.datasets.map((row) => {
        if (releaseExpired || Date.parse(row.expiresAt) <= now) return { ...row, count: 0, status: "expired" };
        if (row.status === "ok" && Date.parse(row.nextAt) <= now) return { ...row, status: "stale" };
        return row;
      });
    }
    return data;
  }

  const statusLabels = { ok: "정상", stale: "갱신 지연", error: "수집 오류", expired: "만료", unknown: "미확인" };

  function retry(run) {
    const button = element("button", "button button-secondary", "다시 시도");
    button.type = "button";
    button.addEventListener("click", () => {
      run();
      document.querySelector(".load-state").focus();
    });
    return button;
  }

  window.FCInsight = { element, link, sourceExample, officialSource, checkedTime, badge, showState, load, loadPlayers,
    loadOwnerRecords, loadStatus, privatePreview, production, operational, mode, validateMode, statusLabels,
    previewExpiry: () => Number.isFinite(nextExpiry) ? new Date(nextExpiry).toISOString() : null, retry };
})();
