/*
 * 파일명: match-stats.js
 * 역할: 정규화된 경기 기록을 집계하는 공통 계산 모듈
 * 주요 기능: 최근 20경기, 승무패, 지표별 표본, 합계 기반 비율과 상세 비교
 * 관련 파일: owner.js, match.js, tests/match-stats.test.cjs, schemas/site.schema.json
 * 수정 시 주의사항: DOM이나 API에 의존하지 않으며 미확인 값은 null로 돌려줍니다.
 */
(() => {
  "use strict";

  const MAX_RECENT = 20;
  const END_NORMAL = "정상 종료";
  const RESULTS = ["win", "draw", "loss"];
  const stat = (value, sample) => ({ value, sample });
  const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
  const isPercent = (value) => Number.isFinite(value) && value >= 0 && value <= 100;

  function selectRecent(records, ownerKey, type = "") {
    return records.filter((match) => match.ownerKey === ownerKey && (!type || match.matchType === type))
      .sort((left, right) => Date.parse(right.playedAt) - Date.parse(left.playedAt) || left.key.localeCompare(right.key))
      .slice(0, MAX_RECENT);
  }

  function average(records, field, valid) {
    const values = records.map((match) => match[field]).filter(valid);
    if (!values.length) return stat(null, 0);
    return stat(values.reduce((total, value) => total + value, 0) / values.length, values.length);
  }

  function validPair(part, all) {
    return isCount(part) && isCount(all) && all > 0 && part <= all;
  }

  function ratioOfTotals(records, partField, allField) {
    const pairs = records.filter((match) => validPair(match[partField], match[allField]));
    if (!pairs.length) return stat(null, 0);
    const sums = pairs.reduce((sum, match) => ({
      part: sum.part + match[partField],
      all: sum.all + match[allField]
    }), { part: 0, all: 0 });
    return stat(sums.part * 100 / sums.all, pairs.length);
  }

  function calculate(records) {
    const results = records.filter((match) => RESULTS.includes(match.result));
    const normal = records.filter((match) => match.endType === END_NORMAL);
    const sample = results.length;
    const [wins, draws, losses] = RESULTS.map((result) => results.filter((match) => match.result === result).length);
    return {
      total: stat(records.length, records.length),
      wins: stat(sample ? wins : null, sample),
      draws: stat(sample ? draws : null, sample),
      losses: stat(sample ? losses : null, sample),
      winRate: stat(sample ? wins * 100 / sample : null, sample),
      averageGoals: average(normal, "goals", isCount),
      averageConceded: average(normal, "conceded", isCount),
      averagePossession: average(normal, "possession", isPercent),
      effectiveShotRate: ratioOfTotals(normal, "effectiveShots", "totalShots"),
      passSuccessRate: ratioOfTotals(normal, "successfulPasses", "passAttempts")
    };
  }

  function compare(match) {
    const opponent = match.opponentStats;
    const normal = match.endType === END_NORMAL;
    const metric = (label, field, valid, suffix = "") => ({
      label,
      owner: normal && valid(match[field]) ? match[field] : null,
      opponent: normal && valid(opponent?.[field]) ? opponent[field] : null,
      suffix
    });
    return [
      { label: "득점", owner: isCount(match.goals) ? match.goals : null,
        opponent: isCount(match.conceded) ? match.conceded : null, suffix: "" },
      metric("점유율", "possession", isPercent, "%"),
      metric("전체 슈팅", "totalShots", isCount),
      metric("유효 슈팅", "effectiveShots", isCount),
      { label: "패스 성공률",
        owner: normal ? ratioOfTotals([match], "successfulPasses", "passAttempts").value : null,
        opponent: normal && opponent ? ratioOfTotals([opponent], "successfulPasses", "passAttempts").value : null,
        suffix: "%" }
    ];
  }

  globalThis.FCMatchStats = { RESULTS, END_NORMAL, selectRecent, calculate, compare };
})();
