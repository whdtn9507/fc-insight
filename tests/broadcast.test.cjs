/*
 * 파일명: broadcast.test.cjs
 * 역할: 웹 브리핑 스냅샷, 저장 복구, 재생의 순수 규칙 검증
 * 주요 기능: 콘텐츠 고정, 자동 전환 범위, 수동 전환 후의 타이머 기준
 * 관련 파일: assets/js/broadcast/state.js
 * 수정 시 주의사항: 예시 데이터와 순수 함수만 테스트합니다.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
require("../assets/js/broadcast/state.js");
const { defaults, normalize, snapshot, step, setPlaying, MAX_SLIDES } = globalThis.FCBroadcastState;

const opening = { kind: "opening", id: "opening", title: "표지", subtitle: "", items: [] };
const closing = { kind: "closing", id: "closing", title: "마무리", subtitle: "", items: [] };

test("손상된 상태·잘못된 슬라이드·범위를 벗어난 설정을 복구한다", () => {
  assert.deepEqual(normalize("not a state"), defaults());
  const bad = normalize({ version: 1, queue: [null, opening], draftIndex: 9, interval: 4, playing: true,
    session: { createdAt: 1000, slides: [{ ...opening, items: Array(5).fill({}) }] } }, 1000);
  assert.deepEqual(bad.queue, [{ kind: "opening", id: "opening" }]);
  assert.equal(bad.draftIndex, 0);
  assert.equal(bad.interval, 0);
  assert.equal(bad.playing, false);
  assert.equal(bad.session, null);
  assert.equal(normalize({ version: 1, interval: 60 }).interval, 60);
  assert.equal(normalize({ version: 1, interval: 61 }).interval, 0);
});

test("편집 자료를 복제해 고정하고 스냅샷 안에서 순환한다", () => {
  const input = structuredClone(opening);
  const frozen = snapshot([input, null, closing], 1, 1000);
  input.title = "변경";
  assert.equal(frozen.slides[0].title, "표지");
  assert.equal(frozen.index, 1);
  const state = normalize({ ...defaults(), session: frozen, interval: 5, playing: true }, 1000);
  assert.equal(step(state, 1, 1000).session.index, 0);
  assert.equal(step(state, 1, 1000).deadline, 6000);
  assert.equal(snapshot(Array(MAX_SLIDES + 10).fill(opening)).slides.length, MAX_SLIDES);
  assert.equal(normalize({ ...state, session: snapshot([]) }).playing, false);
});

test("수동 전환 시 재생 마감 시각을 갱신하고 일시 정지하면 해제한다", () => {
  const draft = normalize({ ...defaults(), queue: [opening, closing], interval: 10, playing: true }, 1000);
  assert.equal(step(draft, 1, 4000).deadline, 14000);
  assert.equal(setPlaying(draft, false).deadline, null);
  assert.equal(normalize({ ...draft, interval: 0 }).playing, false);
  assert.deepEqual(normalize({ ...draft, queue: [] }).queue, []);
});
