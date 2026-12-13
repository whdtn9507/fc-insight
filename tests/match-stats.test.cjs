/*
 * 파일명: match-stats.test.cjs
 * 역할: 경기 표본·비율 계산을 고정 예시로 검증합니다.
 * 주요 기능: 최근 20경기, 승률, 정상 종료, 결측값, 0분모, 가중 비율
 * 관련 파일: assets/js/match-stats.js
 * 수정 시 주의사항: 테스트 데이터는 합성 예시이며 라이브 API를 호출하지 않습니다.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
require("../assets/js/match-stats.js");
const { calculate, selectRecent, compare } = globalThis.FCMatchStats;

test("최근 20경기는 구단주와 경기 유형을 고른 뒤 절대 시각으로 내림차순 정렬한다", () => {
  const records = Array.from({ length: 25 }, (_, index) => ({
    key: String(index), ownerKey: "demo-a", matchType: "공식 경기",
    playedAt: new Date(Date.UTC(2026, 11, 1, index)).toISOString()
  }));
  records.push(
    { ...records[0], key: "otro", ownerKey: "demo-b" },
    { ...records[0], key: "friendly", matchType: "친선 경기", playedAt: "2026-12-02T18:00:00+09:00" }
  );
  const recent = selectRecent(records, "demo-a", "공식 경기");
  assert.equal(recent.length, 20);
  assert.equal(recent[0].key, "24");
  assert.equal(recent.at(-1).key, "5");
  assert.equal(records[0].key, "0");
  assert.equal(selectRecent(records, "demo-a")[0].key, "friendly");
});

test("승률에는 유효한 종료 결과만, 경기력에는 정상 종료와 지표별 값만 포함한다", () => {
  const summary = calculate([
    { result: "win", endType: "정상 종료", goals: 2, conceded: 0, possession: 40 },
    { result: "draw", endType: "정상 종료", goals: null, conceded: 2, possession: 60 },
    { result: null, endType: "정상 종료", goals: 4, conceded: null, possession: null },
    { result: "loss", endType: "상대 종료", goals: 50, conceded: 50, possession: 100 },
    { result: "win", endType: "네트워크 종료", goals: 99, conceded: 99, possession: 99 }
  ]);
  assert.deepEqual(summary.total, { value: 5, sample: 5 });
  assert.deepEqual(summary.wins, { value: 2, sample: 4 });
  assert.deepEqual(summary.draws, { value: 1, sample: 4 });
  assert.deepEqual(summary.losses, { value: 1, sample: 4 });
  assert.deepEqual(summary.winRate, { value: 50, sample: 4 });
  assert.deepEqual(summary.averageGoals, { value: 3, sample: 2 });
  assert.deepEqual(summary.averageConceded, { value: 1, sample: 2 });
  assert.deepEqual(summary.averagePossession, { value: 50, sample: 2 });
});

test("비율은 같은 경기에서 유효한 양쪽 값만 더해 분모를 만든다", () => {
  const summary = calculate([
    { endType: "정상 종료", totalShots: 1, effectiveShots: 1, passAttempts: 10, successfulPasses: 10 },
    { endType: "정상 종료", totalShots: 9, effectiveShots: 2, passAttempts: 90, successfulPasses: 20 },
    { endType: "정상 종료", totalShots: 4, effectiveShots: null, passAttempts: null, successfulPasses: 8 },
    { endType: "정상 종료", totalShots: 0, effectiveShots: 0, passAttempts: 0, successfulPasses: 0 },
    { endType: "정상 종료", totalShots: 2, effectiveShots: 3, passAttempts: 4, successfulPasses: 5 },
    { endType: "비정상 종료", totalShots: 10, effectiveShots: 10, passAttempts: 10, successfulPasses: 10 },
  ]);
  assert.deepEqual(summary.effectiveShotRate, { value: 30, sample: 2 });
  assert.deepEqual(summary.passSuccessRate, { value: 30, sample: 2 });
});

test("경기 0건, 승무패 미확인, 실제 0값과 0분모를 구분한다", () => {
  const empty = calculate([]);
  assert.equal(empty.total.value, 0);
  assert.deepEqual(empty.wins, { value: null, sample: 0 });
  assert.deepEqual(empty.averagePossession, { value: null, sample: 0 });
  const one = calculate([{ result: "loss", endType: "정상 종료", goals: 0,
    totalShots: 0, effectiveShots: 0, passAttempts: 0, successfulPasses: 0 }]);
  assert.deepEqual(one.winRate, { value: 0, sample: 1 });
  assert.deepEqual(one.averageGoals, { value: 0, sample: 1 });
  assert.deepEqual(one.effectiveShotRate, { value: null, sample: 0 });
  assert.deepEqual(one.passSuccessRate, { value: null, sample: 0 });
});

test("상대 기록 누락과 비정상 종료는 경기력 비교에서 미확인으로 표시한다", () => {
  const base = { endType: "정상 종료", goals: 2, conceded: 0, possession: 51, passAttempts: 20, successfulPasses: 15 };
  const rows = compare(base);
  assert.equal(rows[0].opponent, 0);
  assert.equal(rows[1].owner, 51);
  assert.equal(rows[1].opponent, null);
  assert.equal(rows.at(-1).owner, 75);
  assert.equal(compare({ ...base, endType: "네트워크 종료" })[1].owner, null);
});
