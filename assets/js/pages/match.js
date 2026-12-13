/*
 * 파일명: match.js
 * 역할: 등록 구단주에 속한 한 경기의 비교 정보를 표시합니다.
 * 주요 기능: 복합 키 검증, KST 날짜·종료 유형, 점유율·슈팅·패스 비교
 * 관련 파일: match.html, match-stats.js, match-view.js, owner.html
 * 수정 시 주의사항: 상대는 익명으로 표시하며 필터를 내부 구단주 링크에만 전달합니다.
 */
(() => {
  "use strict";

  const { element, link, loadOwnerRecords, retry, showState } = FCInsight;
  const { END_NORMAL, compare } = FCMatchStats;
  const { OWNER_KEY, MATCH_KEY, readKey, readFilters, ownerUrl, kstTime, formatMetric, resultBadge } = FCMatchView;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const params = new URLSearchParams(location.search);
  const ownerKey = readKey(params, "owner", OWNER_KEY);
  const id = readKey(params, "id", MATCH_KEY);
  const filters = readFilters(params);

  function comparisonRow(metric) {
    const row = element("tr");
    const label = element("th", "", metric.label);
    label.scope = "row";
    if (metric.owner !== null && metric.opponent !== null && metric.owner + metric.opponent > 0) {
      const chart = element("span", "analysis-bar");
      chart.setAttribute("aria-hidden", "true");
      chart.style.setProperty("--owner-share", metric.owner * 100 / (metric.owner + metric.opponent) + "%");
      label.append(chart);
    }
    const asText = (value) => formatMetric(value, metric.suffix, Number.isInteger(value) ? 0 : 1);
    row.append(label, element("td", "", asText(metric.owner)), element("td", "", asText(metric.opponent)));
    return row;
  }

  function renderMatch(owner, match) {
    document.title = owner.nickname + " 경기 상세 | FC INSIGHT";
    byId("match-title").textContent = owner.nickname + " 경기 상세";
    byId("detail-score").textContent = formatMetric(match.goals) + " : " + formatMetric(match.conceded);
    byId("detail-type").textContent = match.matchType;
    byId("detail-date").replaceChildren(kstTime(match.playedAt));
    byId("detail-result").replaceChildren(resultBadge(match.result));
    byId("detail-ending").textContent = match.endType ?? "미확인";
    byId("comparison-note").hidden = match.endType === END_NORMAL;
    byId("comparison-rows").replaceChildren(...compare(match).map(comparisonRow));
    byId("match-owner-link").href = ownerUrl(owner.ownerKey, filters);
    byId("match-fallback").hidden = true;
    byId("match-content").hidden = false;
  }

  async function run() {
    showState(state, "loading");
    if (!ownerKey) {
      showState(state, "missingOwner", link("구단주 목록으로 돌아가기", "owners.html", "button button-secondary"));
      return;
    }
    try {
      const data = await loadOwnerRecords();
      const owner = data.owners.find((item) => item.ownerKey === ownerKey);
      if (!owner) {
        showState(state, "missingOwner", link("구단주 목록으로 돌아가기", "owners.html", "button button-secondary"));
        return;
      }
      const match = id && data.matches.find((item) => item.ownerKey === ownerKey && item.key === id);
      if (!match) {
        showState(state, "missingMatch", link("구단주 상세로 돌아가기", ownerUrl(ownerKey, filters), "button button-secondary"));
        return;
      }
      renderMatch(owner, match);
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  run();
})();
