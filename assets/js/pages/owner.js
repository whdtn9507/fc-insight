/*
 * 파일명: owner.js
 * 역할: 등록 예시 구단주의 프로필과 최근 경기 요약을 표시합니다.
 * 주요 기능: 경기 유형 선택, 20경기 분석, 표본 수, 승무패 목록 필터
 * 관련 파일: owner.html, match-stats.js, match-view.js, content.js
 * 수정 시 주의사항: 승무패 필터는 경기 목록에만 적용하며 집계 표본을 바꾸지 않습니다.
 */
(() => {
  "use strict";

  const { element, link, loadOwnerRecords, retry, showState } = FCInsight;
  const { selectRecent, calculate } = FCMatchStats;
  const { OWNER_KEY, readKey, readFilters, ownerUrl, matchUrl, kstTime, formatMetric, resultBadge } = FCMatchView;
  const byId = (id) => document.getElementById(id);
  const state = document.querySelector(".load-state");
  const params = new URLSearchParams(location.search);
  const key = readKey(params, "key", OWNER_KEY);
  const selected = readFilters(params);
  const type = byId("match-type");
  const buttons = [...byId("match-results").querySelectorAll("button")];
  const outcomes = [
    ["total", "전체 경기"], ["wins", "승리"], ["draws", "무승부"], ["losses", "패배"],
    ["winRate", "승률", "%", 1]
  ];
  const performance = [
    ["averageGoals", "평균 득점", "", 1], ["averageConceded", "평균 실점", "", 1],
    ["averagePossession", "평균 점유율", "%", 1], ["effectiveShotRate", "유효 슈팅률", "%", 1],
    ["passSuccessRate", "패스 성공률", "%", 1]
  ];
  let records = [];
  let recent = [];

  function metric(label, data, suffix, digits, field) {
    const item = element("div", "analysis-metric");
    item.dataset.metric = field;
    const value = element("dd");
    value.append(element("strong", "", formatMetric(data.value, suffix, digits)),
      element("small", "", "유효 표본 " + data.sample + "경기"));
    item.append(element("dt", "", label), value);
    return item;
  }

  function renderSummary() {
    recent = selectRecent(records, key, selected.type);
    const stats = calculate(recent);
    byId("record-outcomes").replaceChildren(...outcomes.map(([field, label, suffix, digits]) =>
      metric(label, stats[field], suffix, digits, field)
    ));
    byId("record-performance").replaceChildren(...performance.map(([field, label, suffix, digits]) =>
      metric(label, stats[field], suffix, digits, field)
    ));
    const chart = byId("record-donut");
    chart.classList.toggle("has-results", stats.wins.sample > 0);
    if (stats.wins.sample) {
      chart.style.setProperty("--win-stop", stats.wins.value * 100 / stats.wins.sample + "%");
      chart.style.setProperty("--draw-stop", (stats.wins.value + stats.draws.value) * 100 / stats.wins.sample + "%");
    }
    byId("recent-form").replaceChildren(...recent.slice(0, 10).map((match) => resultBadge(match.result, true)));
  }

  function matchRow(match) {
    const row = element("article", "analysis-history-row");
    row.dataset.matchKey = match.key;
    const score = formatMetric(match.goals) + " : " + formatMetric(match.conceded);
    const title = element("h3");
    title.append(link(score + " 경기 상세 →", matchUrl(key, match.key, selected), "analysis-link"));
    const summary = element("div");
    summary.append(resultBadge(match.result), title);
    const other = element("div", "analysis-muted");
    other.append(element("span", "", match.endType ?? "종료 유형 미확인"));
    row.append(kstTime(match.playedAt), summary, other);
    return row;
  }

  function renderHistory() {
    const history = recent.filter((match) => !selected.result || match.result === selected.result);
    byId("match-rows").replaceChildren(...history.map(matchRow));
    byId("matches-count").textContent = "표시 경기 " + history.length + "건";
    const empty = byId("matches-empty");
    empty.hidden = history.length !== 0;
    empty.textContent = recent.length ? "선택한 경기 결과가 없습니다." : "최근 경기 기록이 없습니다.";
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.result === selected.result)));
  }

  function renderOwner(owner) {
    document.title = owner.nickname + " | FC INSIGHT";
    byId("owner-name").textContent = owner.nickname;
    byId("owner-level").textContent = formatMetric(owner.level);
    byId("owner-division").textContent = owner.maxDivision ?? "미확인";
    byId("owner-achieved").replaceChildren(kstTime(owner.achievedAt));
    byId("owner-fetched").replaceChildren(kstTime(owner.fetchedAt));
    type.value = selected.type;
    renderSummary();
    renderHistory();
    byId("owner-fallback").hidden = true;
    byId("owner-content").hidden = false;
  }

  function showMissing() {
    showState(state, "missingOwner", link("구단주 목록으로 돌아가기", "owners.html", "button button-secondary"));
  }

  async function run() {
    showState(state, "loading");
    if (!key) {
      showMissing();
      return;
    }
    try {
      const data = await loadOwnerRecords();
      const owner = data.owners.find((item) => item.ownerKey === key);
      if (!owner) {
        showMissing();
        return;
      }
      records = data.matches;
      if (FCInsight.operational) {
        const types = [...new Set(records.filter((match) => match.ownerKey === key).map((match) => match.matchType))];
        type.replaceChildren(new Option("전체 경기", ""), ...types.map((name) => new Option(name, name)));
        if (!types.includes(selected.type) && selected.type !== "") {
          selected.type = types.find((name) => name.replace(/\s+/g, "") === "공식경기") ?? "";
        }
      }
      renderOwner(owner);
      showState(state, null);
    } catch {
      showState(state, "error", retry(run));
    }
  }

  type.addEventListener("change", () => {
    selected.type = type.value;
    history.replaceState(null, "", ownerUrl(key, selected));
    renderSummary();
    renderHistory();
  });
  for (const button of buttons) {
    button.addEventListener("click", () => {
      selected.result = button.dataset.result;
      history.replaceState(null, "", ownerUrl(key, selected));
      renderHistory();
    });
  }

  run();
})();
