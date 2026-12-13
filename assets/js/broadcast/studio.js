/*
 * 파일명: studio.js
 * 역할: 웹 브리핑 편집 순서, 미리보기와 재생 설정을 연결합니다.
 * 주요 기능: 순서 조작, 스냅샷 시작·종료와 설정 초기화
 * 관련 파일: broadcast/index.html, state.js, content.js, render.js
 * 수정 시 주의사항: 편집 순서 수정이 진행 중인 스냅샷을 변경하지 않도록 합니다.
 */
(() => {
  "use strict";

  const { element, showState, retry } = FCInsight;
  const { load, labels, resolve, defaultQueue } = FCBroadcastContent;
  const { create, defaults, snapshot, clampIndex, step, setPlaying, MAX_SLIDES } = FCBroadcastState;
  const operational = FCInsight.operational;
  const store = create({ shared: !operational });
  const byId = (id) => document.getElementById(id);
  const status = document.querySelector(".load-state");
  const queueList = byId("studio-queue");
  const kind = byId("studio-kind");
  const item = byId("studio-item");
  const interval = byId("studio-interval");
  const play = byId("studio-play");
  const preview = byId("studio-preview");
  let slides;
  let queueKey;
  let previewKey;
  let itemKind;
  let opening = false;

  function replaceOptions(select, entries, value) {
    select.replaceChildren(...entries.map(([label, key]) => new Option(label, key)));
    if (entries.some(([, key]) => key === value)) select.value = value;
  }

  function partOptions() {
    if (itemKind !== kind.value) {
      itemKind = kind.value;
      replaceOptions(item, slides.filter((entry) => entry.kind === kind.value)
        .map((entry) => [entry.title, entry.id]), item.value);
    }
    byId("studio-add").disabled = !item.value || (store.get().queue?.length ?? 0) >= MAX_SLIDES;
  }

  function queueButton(text, action, index, disabled = false) {
    const button = element("button", "button button-secondary", text);
    button.type = "button";
    button.dataset.action = action;
    button.dataset.index = index;
    button.disabled = disabled;
    return button;
  }

  function renderQueue(state, draft) {
    const queue = state.queue ?? [];
    byId("studio-queue-count").textContent = queue.length + "개";
    const key = JSON.stringify([queue, state.draftIndex]);
    if (queueKey === key) return;
    queueKey = key;
    if (!queue.length) {
      queueList.replaceChildren(element("li", "studio-muted", "추가된 슬라이드가 없습니다."));
      return;
    }
    queueList.replaceChildren(...queue.map((ref, index) => {
      const row = element("li");
      const title = draft[index]?.title ?? "콘텐츠 확인 필요";
      const select = queueButton((index + 1) + ". " + labels[ref.kind] + " · " + title, "select", index);
      select.classList.add("studio-queue-title");
      select.setAttribute("aria-pressed", String(index === state.draftIndex));
      const actions = element("div", "studio-queue-actions");
      const moveUp = queueButton("위로", "up", index, index === 0);
      const moveDown = queueButton("아래로", "down", index, index === queue.length - 1);
      const remove = queueButton("삭제", "remove", index);
      for (const button of [moveUp, moveDown, remove]) {
        button.setAttribute("aria-label", (index + 1) + "번 " + button.textContent);
      }
      actions.append(moveUp, moveDown, remove);
      row.append(select, actions);
      return row;
    }));
  }


  function render(state) {
    if (!slides) return;
    const draft = resolve(state.queue, slides);
    const active = state.session?.slides ?? draft;
    const index = state.session?.index ?? state.draftIndex;
    const nextKey = JSON.stringify([active[index], index, active.length]);
    if (previewKey !== nextKey) {
      previewKey = nextKey;
      FCBroadcastRender.render(preview, active[index], index, active.length);
    }
    byId("studio-mode").textContent = state.session
      ? "고정 스냅샷 · 편집 변경은 다음 송출에 반영됩니다."
      : "편집본 미리보기";
    for (const name of ["studio-prev", "studio-next"]) byId(name).disabled = active.length <= 1;
    play.disabled = active.length <= 1 || !state.interval || !store.canPlay();
    play.textContent = state.playing ? "일시정지" : "자동 재생";
    byId("studio-open").disabled = opening || !draft.some(Boolean);
    byId("studio-end").hidden = !state.session;
    if (document.activeElement !== interval) interval.value = state.interval;
    renderQueue(state, draft);
    partOptions();
  }

  async function run() {
    showState(status, "loading");
    try {
      slides = await load();
      replaceOptions(kind, Object.entries(labels).map(([key, label]) => [label, key]), "update");
      await store.update((state) => ({ ...state, queue: state.queue ?? defaultQueue(slides) }));
      byId("studio-content").hidden = false;
      showState(status, null);
      if (!store.canPlay()) byId("studio-status").textContent = "이 브라우저에서 자동 전환 또는 탭 공유를 사용할 수 없습니다.";
    } catch {
      showState(status, "error", retry(run));
    }
  }

  store.subscribe(render);
  kind.addEventListener("change", partOptions);
  byId("studio-add-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const ref = { kind: kind.value, id: item.value };
    if (!ref.id) return;
    store.update((state) => {
      const queue = state.queue ?? [];
      return queue.length >= MAX_SLIDES ? state : { ...state, queue: [...queue, ref] };
    });
  });

  queueList.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    const index = Number(button.dataset.index);
    let focusIndex = index;
    await store.update((state) => {
      const queue = [...(state.queue ?? [])];
      if (!queue[index]) return state;
      if (action === "select") return state.session
        ? { ...state, draftIndex: index }
        : step(state, index - state.draftIndex);
      const selected = queue[state.draftIndex];
      if (action === "remove") {
        queue.splice(index, 1);
        focusIndex = clampIndex(index, queue.length);
      } else {
        const next = index + (action === "up" ? -1 : 1);
        if (!queue[next]) return state;
        [queue[index], queue[next]] = [queue[next], queue[index]];
        focusIndex = next;
      }
      const draftIndex = queue.includes(selected) ? queue.indexOf(selected) : clampIndex(state.draftIndex, queue.length);
      return { ...state, queue, draftIndex };
    });
    const focus = queueList.querySelector('button[data-index="' + focusIndex + '"][data-action="' + action + '"]:not(:disabled)') ??
      queueList.querySelector('button[data-index="' + focusIndex + '"][data-action="select"]');
    (focus ?? kind).focus();
  });

  byId("studio-prev").addEventListener("click", () => store.update((state) => step(state, -1)));
  byId("studio-next").addEventListener("click", () => store.update((state) => step(state, 1)));
  play.addEventListener("click", () => {
    if (store.canPlay()) store.update((state) => setPlaying(state, !state.playing));
  });
  interval.addEventListener("change", async () => {
    const value = Number(interval.value);
    if (!interval.value || (value !== 0 && (!Number.isInteger(value) || value < 5 || value > 60))) {
      interval.value = store.get().interval;
      byId("studio-status").textContent = "전환 시간은 0 또는 5~60초로 입력하세요.";
      return;
    }
    await store.update((state) => setPlaying({ ...state, interval: value }, state.playing && value > 0));
    byId("studio-status").textContent = "전환 시간을 저장했습니다.";
  });

  byId("studio-open").addEventListener("click", async () => {
    const tab = window.open("about:blank", "_blank");
    if (tab && !operational) tab.opener = null;
    opening = true;
    render(store.get());
    let message = "";
    try {
      try {
        slides = await load({ fresh: true });
        itemKind = undefined;
        queueKey = undefined;
      } catch {
        message = "최신 데이터를 불러오지 못해 마지막 편집 데이터를 사용합니다.";
      }
      let started = false;
      await store.update((state) => {
        const deck = resolve(state.queue, slides);
        if (!deck.some(Boolean)) return state;
        started = true;
        return setPlaying({ ...state, session: snapshot(deck, state.draftIndex) }, state.playing);
      });
      if (!started) {
        tab?.close();
        message = "송출할 수 있는 콘텐츠가 없습니다.";
      } else if (tab) {
        if (operational) {
          const briefing = { state: structuredClone(store.get()), validUntil: FCInsight.previewExpiry() };
          window.takePrivateBriefing = (requester) => {
            if (requester !== tab) return null;
            delete window.takePrivateBriefing;
            return briefing;
          };
          await store.update((state) => setPlaying(state, false));
        }
        tab.location.href = new URL("presentation.html", location.href).href;
      } else if (operational) {
        message = "고정 미리보기를 열려면 브라우저에서 팝업을 허용하세요.";
      } else {
        location.assign("presentation.html");
      }
    } finally {
      opening = false;
      render(store.get());
      byId("studio-status").textContent = message;
    }
  });
  byId("studio-end").addEventListener("click", () => {
    store.update((state) => setPlaying({ ...state, session: null }, false));
    byId("studio-open").focus();
  });
  byId("studio-reset").addEventListener("click", () => {
    store.update(() => ({ ...defaults(), queue: defaultQueue(slides) }));
    byId("studio-status").textContent = "기본 순서와 설정을 복원했습니다.";
  });


  run();
})();
