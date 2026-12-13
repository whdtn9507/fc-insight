/*
 * 파일명: presentation.js
 * 역할: 고정 스냅샷을 출력하고 프레젠테이션 키보드를 처리합니다.
 * 주요 기능: 공유 세션, 직접 브리핑 URL, 이전·다음, 재생, 전체 화면, 제어 숨김
 * 관련 파일: broadcast/presentation.html, state.js, content.js, render.js
 * 수정 시 주의사항: 진행 중인 스냅샷은 외부 데이터를 다시 요청하지 않습니다.
 */
(() => {
  "use strict";

  const { create, snapshot, step, setPlaying, normalize } = FCBroadcastState;
  const { load, defaultQueue, resolve } = FCBroadcastContent;
  const params = new URLSearchParams(location.search);
  const direct = ["patch", "section", "slide", "auto"].some((param) => params.has(param));
  const operational = FCInsight.operational;
  const store = create({ shared: !direct && !operational });
  const byId = (id) => document.getElementById(id);
  const controls = byId("presentation-controls");
  const play = byId("presentation-play");
  const intervalInput = byId("presentation-interval");
  const output = byId("presentation-slide");
  let rendered;

  function render(state) {
    const session = state.session;
    const count = session?.slides.length ?? 0;
    const index = session?.index ?? 0;
    const key = JSON.stringify([session?.slides[index], index, count]);
    if (key !== rendered) {
      rendered = key;
      FCBroadcastRender.render(output, session?.slides[index], index, count);
    }
    byId("presentation-prev").disabled = count <= 1;
    byId("presentation-next").disabled = count <= 1;
    play.disabled = count <= 1 || !state.interval || !store.canPlay();
    play.textContent = state.playing ? "일시정지" : "자동 재생";
    if (document.activeElement !== intervalInput) intervalInput.value = state.interval;
    byId("presentation-status").textContent = state.interval ? state.interval + "초 간격" : "자동 전환 꺼짐";
  }

  function directSlides(slides) {
    const only = params.get("slide");
    const patch = params.get("patch");
    const section = params.get("section");
    if (only) return slides.filter((slide) => slide.id === only || (slide.kind === "patch" && slide.id.split(":")[0] === only));
    if (section && !["patch", "event", "class"].includes(section)) return [];
    const patchItems = patch ? slides.filter((slide) => slide.kind === "patch" && slide.id.split(":")[0] === patch) : [];
    if (patch && !patchItems.length) return [];
    const deck = resolve(defaultQueue(slides), slides);
    const selected = patch ? [...deck.slice(0, 1), ...patchItems, ...deck.slice(1).filter((slide) => slide.kind !== "patch")] : deck;
    return section ? selected.filter((slide) => slide.kind === section) : selected;
  }

  async function run() {
    if (operational && !direct) {
      let briefing;
      try { briefing = window.opener?.takePrivateBriefing?.(window); } catch { /* 같은 출처의 스튜디오만 사용합니다. */ }
      window.opener = null;
      if (briefing && FCInsight.validateMode({ mode: FCInsight.mode, source: "nexon-open-api", validUntil: briefing.validUntil })) {
        await store.update(() => briefing.state);
        return;
      }
    }
    if (store.get().session) {
      render(store.get());
      return;
    }
    try {
      const slides = await load();
      await store.update((state) => {
        if (state.session) return state;
        const queue = state.queue ?? defaultQueue(slides);
        const deck = direct ? directSlides(slides) : resolve(queue, slides);
        const rawAuto = params.get("auto");
        const value = rawAuto !== null && /^\d{1,2}$/.test(rawAuto) ? Number(rawAuto) : 0;
        const interval = direct ? normalize({ version: 1, interval: value }).interval : state.interval;
        return setPlaying({ ...state, queue, interval, session: snapshot(deck, direct ? 0 : state.draftIndex) },
          direct ? interval > 0 : state.playing);
      });
    } catch {
      if (store.get().session) render(store.get());
      else output.replaceChildren(FCInsight.element("p", "broadcast-empty", "프레젠테이션을 불러오지 못했습니다."));
    }
  }

  function move(offset) {
    if (store.get().session) store.update((state) => step(state, offset));
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      byId("presentation-status").textContent = "이 환경에서는 전체 화면을 열 수 없습니다.";
    }
  }

  function toggleControls() {
    controls.hidden = !controls.hidden;
    if (!controls.hidden) byId("presentation-hide").focus();
  }

  function togglePlay() {
    if (!play.disabled) store.update((state) => setPlaying(state, !state.playing));
  }

  byId("presentation-prev").addEventListener("click", () => move(-1));
  byId("presentation-next").addEventListener("click", () => move(1));
  byId("presentation-fullscreen").addEventListener("click", toggleFullscreen);
  byId("presentation-hide").addEventListener("click", toggleControls);
  play.addEventListener("click", togglePlay);
  intervalInput.addEventListener("change", async () => {
    const interval = Number(intervalInput.value);
    if (!intervalInput.value || (interval && (!Number.isInteger(interval) || interval < 5 || interval > 60))) {
      intervalInput.value = store.get().interval;
      byId("presentation-status").textContent = "전환 시간은 0 또는 5~60초로 입력하세요.";
      return;
    }
    await store.update((state) => setPlaying({ ...state, interval }, state.playing && interval > 0));
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const key = event.key.toLowerCase();
    if (event.target.closest?.("input, select, textarea")) return;
    if (key === " " && event.target.closest?.("button, a, input, select, textarea")) return;
    const action = { arrowleft: () => move(-1), arrowright: () => move(1), " ": togglePlay, f: toggleFullscreen, h: toggleControls };
    if (!Object.hasOwn(action, key)) return;
    event.preventDefault();
    action[key]();
  });

  store.subscribe(render);
  run();
})();
