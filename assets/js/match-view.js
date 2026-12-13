/*
 * 파일명: match-view.js
 * 역할: 구단주·경기 화면의 KST 시각, 결과 문구, 안전한 상세 경로를 처리합니다.
 * 주요 기능: 공개 키 검증, 상대 URL 생성, 미확인 숫자와 승무패 표시
 * 관련 파일: owners.js, owner.js, match.js, match-stats.js, content.js
 * 수정 시 주의사항: 공개 키만 URL에 넣으며 돌아가기 링크에 외부 주소를 받지 않습니다.
 */
(() => {
  "use strict";

  const { element } = FCInsight;
  const labels = { win: "승리", draw: "무승부", loss: "패배" };
  const types = ["공식 경기", "친선 경기", "연습 경기"];
  const OWNER_KEY = /^(?:demo|owner)-[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const MATCH_KEY = /^match-[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const kst = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });

  function readKey(params, name, pattern) {
    const value = params.get(name);
    return value && value.length <= 64 && params.getAll(name).length === 1 && pattern.test(value) ? value : null;
  }

  function readFilters(params) {
    const type = params.get("type");
    const result = params.get("result");
    return {
      type: type === "" || types.includes(type) || (FCInsight.operational && type && type.length <= 80) ? type : "공식 경기",
      result: FCMatchStats.RESULTS.includes(result) ? result : ""
    };
  }

  function withFilters(query, filters) {
    if (filters) {
      if (filters.type !== "공식 경기") query.set("type", filters.type);
      if (filters.result) query.set("result", filters.result);
    }
    return query;
  }

  function ownerUrl(key, filters) {
    return "owner.html?" + withFilters(new URLSearchParams({ key }), filters);
  }

  function matchUrl(owner, id, filters) {
    return "match.html?" + withFilters(new URLSearchParams({ owner, id }), filters);
  }

  function kstTime(instant) {
    const value = Date.parse(instant);
    if (!Number.isFinite(value)) return element("span", "analysis-muted", "미확인");
    const time = element("time", "", kst.format(value) + " KST");
    time.dateTime = instant;
    return time;
  }

  function formatMetric(value, suffix = "", digits = 0) {
    return Number.isFinite(value) ? value.toFixed(digits) + suffix : "미확인";
  }

  function resultBadge(result, short = false) {
    const known = FCMatchStats.RESULTS.includes(result);
    const label = known ? labels[result] : "결과 미확인";
    const node = element("span", "analysis-result result-" + (known ? result : "unknown"),
      short && known ? label[0] : label);
    if (short && known) node.setAttribute("aria-label", label);
    return node;
  }

  window.FCMatchView = { OWNER_KEY, MATCH_KEY, readKey, readFilters, ownerUrl, matchUrl, kstTime, formatMetric, resultBadge };
})();
