/*
 * 파일명: state.js
 * 역할: 방송 편집본·스냅샷과 탭 동기화 및 단일 자동 전환 제어
 * 주요 기능: 저장값 복구, BroadcastChannel 및 storage, Web Locks 제어권
 * 관련 파일: broadcast/studio.js, broadcast/presentation.js, tests/broadcast.test.cjs
 * 수정 시 주의사항: 같은 출처의 웹 브리핑 탭에서만 상태를 공유합니다.
 */
(() => {
  "use strict";

  const STORAGE = "fc-insight-broadcast-v1";
  const MAX_SLIDES = 100;
  const kinds = ["opening", "update", "notice", "patch", "event", "class", "record", "closing"];
  const identifier = /^[A-Za-z0-9-]+(?::[A-Za-z0-9-]+)*$/;
  const validRef = (item) => Boolean(item && kinds.includes(item.kind) && typeof item.id === "string" &&
    item.id.length <= 128 && identifier.test(item.id));
  const validText = (text) => typeof text === "string" && text.length <= 3000;
  const tones = ["unknown", "official", "estimate", "opinion"];
  const validSlide = (item) => validRef(item) && validText(item.title) && validText(item.subtitle) &&
    Array.isArray(item.items) && item.items.length <= 4 && item.items.every((point) => point &&
      validText(point.label) && validText(point.text) && tones.includes(point.tone) &&
      (point.after === null || validText(point.after)));

  function intervalValue(value) {
    return Number.isInteger(value) && value >= 5 && value <= 60 ? value : 0;
  }

  function clampIndex(index, count) {
    return Number.isInteger(index) ? Math.min(Math.max(0, index), Math.max(0, count - 1)) : 0;
  }

  function defaults() {
    return { version: 1, queue: null, draftIndex: 0, session: null, interval: 0,
      playing: false, deadline: null };
  }

  function normalize(raw, now = Date.now()) {
    if (!raw || raw.version !== 1) return defaults();
    const queue = Array.isArray(raw.queue) ? raw.queue.filter(validRef).slice(0, MAX_SLIDES)
      .map(({ kind, id }) => ({ kind, id })) : null;
    const saved = raw.session;
    const session = saved && Number.isFinite(saved.createdAt) && Array.isArray(saved.slides) &&
      saved.slides.length <= MAX_SLIDES && saved.slides.every(validSlide)
      ? { createdAt: saved.createdAt, index: clampIndex(saved.index, saved.slides.length), slides: saved.slides }
      : null;
    const interval = intervalValue(raw.interval);
    const count = session ? session.slides.length : queue?.length ?? 0;
    const playing = raw.playing === true && interval !== 0 && count > 1;
    const deadline = Number.isFinite(raw.deadline) && raw.deadline > 0 && raw.deadline <= now + 60_000
      ? raw.deadline : now + interval * 1000;
    return { version: 1, queue, draftIndex: clampIndex(raw.draftIndex, queue?.length ?? 0), session,
      interval, playing, deadline: playing ? deadline : null };
  }

  function snapshot(slides, index = 0, now = Date.now()) {
    const valid = slides.filter(validSlide);
    const before = slides.slice(0, index).filter(validSlide).length;
    return {
      createdAt: now, index: clampIndex(before, valid.length), slides: structuredClone(valid.slice(0, MAX_SLIDES))
    };
  }

  function goTo(state, index, now = Date.now()) {
    const count = state.session ? state.session.slides.length : state.queue?.length ?? 0;
    if (!count) return state;
    const position = ((index % count) + count) % count;
    const next = state.session ? { ...state, session: { ...state.session, index: position } }
      : { ...state, draftIndex: position };
    return { ...next, deadline: state.playing ? now + state.interval * 1000 : null };
  }

  function step(state, delta, now = Date.now()) {
    return goTo(state, (state.session?.index ?? state.draftIndex) + delta, now);
  }

  function setPlaying(state, playing) {
    return { ...state, playing, deadline: playing ? Date.now() + state.interval * 1000 : null };
  }

  function decode(value) {
    try { return normalize(JSON.parse(value)); } catch { return defaults(); }
  }

  function create({ shared = true } = {}) {
    const listeners = new Set();
    let storageAvailable = shared;
    let current = defaults();
    let fingerprint = JSON.stringify(current);
    let timer;
    let controller = !shared;
    let channel;
    let lockRequest;
    let releaseControl;
    const locks = shared ? globalThis.navigator?.locks : null;

    function read() {
      if (!storageAvailable) return current;
      try { return decode(localStorage.getItem(STORAGE)); }
      catch { storageAvailable = false; return current; }
    }

    function refresh() {
      const value = read();
      const key = JSON.stringify(value);
      if (key === fingerprint) return;
      current = value;
      fingerprint = key;
      notify();
    }

    function commit(change) {
      current = normalize(change(read()));
      fingerprint = JSON.stringify(current);
      if (storageAvailable) {
        try { localStorage.setItem(STORAGE, fingerprint); }
        catch { storageAvailable = false; }
      }
      if (storageAvailable) channel?.postMessage("state");
      notify();
      return current;
    }

    function update(change) {
      return locks ? locks.request(STORAGE + "-write", () => commit(change)) : Promise.resolve(commit(change));
    }

    function schedule() {
      clearTimeout(timer);
      if (!controller || (shared && !storageAvailable) || !current.playing) return;
      timer = setTimeout(() => {
        update((state) => state.playing && state.deadline <= Date.now() ? step(state, 1) : state);
      }, Math.max(1, current.deadline - Date.now()));
    }

    function notify() {
      schedule();
      for (const listener of listeners) listener(current);
    }

    function claimControl() {
      if (!locks || lockRequest) return;
      lockRequest = new AbortController();
      locks.request(STORAGE + "-timer", { signal: lockRequest.signal }, () => new Promise((resolve) => {
        releaseControl = resolve;
        controller = true;
        refresh();
        schedule();
      })).catch(() => {});
    }

    function leave() {
      clearTimeout(timer);
      controller = !shared;
      lockRequest?.abort();
      lockRequest = null;
      releaseControl?.();
      releaseControl = undefined;
    }

    current = read();
    fingerprint = JSON.stringify(current);
    if (shared) {
      if ("BroadcastChannel" in globalThis) {
        channel = new BroadcastChannel(STORAGE);
        channel.addEventListener("message", refresh);
      }
      addEventListener("storage", (event) => {
        if (event.key === STORAGE || event.key === null) refresh();
      });
      addEventListener("pageshow", () => { refresh(); claimControl(); });
      claimControl();
    } else {
      addEventListener("pageshow", schedule);
    }
    addEventListener("pagehide", leave);

    return {
      get: () => current, update, subscribe: (callback) => listeners.add(callback),
      canPlay: () => !shared || Boolean(locks && storageAvailable),
      canShare: () => storageAvailable
    };
  }

  globalThis.FCBroadcastState = { MAX_SLIDES, defaults, normalize, snapshot, clampIndex, goTo, step, setPlaying, create };
})();
