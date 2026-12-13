/*
 * 파일명: content.js (broadcast)
 * 역할: 공통 예시 데이터를 방송 슬라이드로 변환합니다.
 * 주요 기능: 콘텐츠 카탈로그, 패치 항목별 구성, 스냅샷용 말뭉치 생성
 * 관련 파일: assets/js/content.js, event-status.js, catalog.js, match-stats.js
 * 수정 시 주의사항: 슬라이드별 항목은 최대 4개이며 추정과 후기를 각각 표시합니다.
 */
(() => {
  "use strict";

  const labels = {
    opening: "오프닝", update: "주요 업데이트", notice: "공지", patch: "패치 분석",
    event: "이벤트 안내", class: "신규 클래스", record: "최근 경기 분석", closing: "클로징"
  };
  const entry = (label, text, tone = "unknown", after = null) => ({ label, text, tone, after });
  const slide = (kind, id, title, subtitle, items = []) => ({ kind, id, title, subtitle, items });
  const latest = (items, field) => [...items].sort((a, b) => b[field].localeCompare(a[field]));

  function articleSlides(kind, articles) {
    return latest(articles, "date").flatMap((article) => {
      const points = article.points.map((point) => entry(point.title, point.summary, article.status));
      const parts = [];
      for (let start = 0; start < points.length; start += 4) {
        const id = article.id + (start ? ":" + (start / 4 + 1) : "");
        const date = kind === "update" ? "발표 " + article.date + " · 적용 " + (article.appliedAt ?? "미확인") : article.date;
        const title = article.title + (start ? " (" + (start / 4 + 1) + ")" : "");
        parts.push(slide(kind, id, title, date, points.slice(start, start + 4)));
      }
      return parts;
    });
  }

  function patchSlides(patches) {
    return latest(patches, "appliedAt").flatMap((patch) => patch.items.map((item) =>
      slide("patch", patch.id + ":" + item.itemId, item.name, patch.title + " · " + patch.appliedAt, [
        entry("발표 요약 · 미확인", item.official.statement),
        entry("변경 전 / 변경 후", item.before.value ?? "이전 상태 미확인", "unknown", item.after.value),
        entry("예상 영향", item.impact.text, "estimate"),
        entry("직접 플레이 후기", item.review?.text ?? "아직 직접 플레이 후기가 없습니다.", item.review ? "opinion" : "unknown")
      ])
    ));
  }

  function record(owner, matches) {
    const official = matches.find((match) => match.ownerKey === owner.ownerKey &&
      match.matchType.replace(/\s/g, "") === "공식경기")?.matchType;
    const recent = FCMatchStats.selectRecent(matches, owner.ownerKey, official ?? "");
    const stats = FCMatchStats.calculate(recent);
    const metric = ({ value, sample }, suffix = "") => value === null
      ? "미확인 · 표본 0경기"
      : value.toFixed(1) + suffix + " · 표본 " + sample + "경기";
    const outcomes = stats.wins.sample
      ? stats.wins.value + "승 " + stats.draws.value + "무 " + stats.losses.value + "패 · 표본 " + stats.wins.sample + "경기"
      : "결과 미확인 · 표본 0경기";
    return slide("record", owner.ownerKey, owner.nickname, (official ?? "전체 유형") + " 최근 " + stats.total.value + "경기", [
      entry("승무패", outcomes, "opinion"), entry("승률", metric(stats.winRate, "%"), "opinion"),
      entry("평균 득점", metric(stats.averageGoals), "opinion"), entry("평균 실점", metric(stats.averageConceded), "opinion")
    ]);
  }

  function catalog(site, records, now = Date.now()) {
    const empty = { updates: [], notices: [], patches: [], events: [], classes: [] };
    const data = site ?? empty;
    const events = data.events.map((event) => ({ ...event, ...FCEventStatus.calculate(event, now) }));
    const classes = FCCatalog.newestClasses(data.classes, now);
    return [
      slide("opening", "opening", "FC INSIGHT 브리핑", "FC온라인 소식과 경기 분석"),
      ...articleSlides("update", data.updates),
      ...articleSlides("notice", data.notices),
      ...patchSlides(data.patches),
      ...events.map((event) => slide("event", event.id, event.title, event.label + " · " + event.dday, [
        entry("일정 (KST)", FCEventStatus.formatDate(event.startAt) + " ~ " + FCEventStatus.formatDate(event.endAt)),
        entry("안내", event.summary),
        ...(event.endingSoon ? [entry("마감", event.dday === "D-DAY" ? "오늘 종료" : "종료 임박")] : [])
      ])),
      ...classes.map((item) => slide("class", item.code, item.name, item.englishName ?? item.code, [
        entry("클래스 코드", item.code), entry("최초 확인일 (KST)", FCCatalog.firstSeen(item))
      ])),
      ...(records?.owners ?? []).map((owner) => record(owner, records.matches)),
      slide("closing", "closing", "오늘의 브리핑을 마칩니다", "시청해 주셔서 감사합니다.")
    ];
  }

  function defaultQueue(slides) {
    const first = (kind) => slides.find((item) => item.kind === kind);
    const patch = first("patch")?.id.split(":")[0];
    const event = slides.find((item) => item.kind === "event" && item.subtitle.startsWith("진행 중"));
    const picks = [
      first("opening"), ...slides.filter((item) => item.kind === "patch" && item.id.split(":")[0] === patch),
      event, first("class"), first("closing")
    ];
    return picks.filter(Boolean).map(({ kind, id }) => ({ kind, id }));
  }

  function resolve(queue, slides) {
    const index = new Map(slides.map((item) => [item.kind + "|" + item.id, item]));
    return (queue ?? []).map((item) => index.get(item.kind + "|" + item.id) ?? null);
  }

  async function load({ fresh = false } = {}) {
    const [site, records] = await Promise.all([FCInsight.load({ fresh }), FCInsight.loadOwnerRecords({ fresh })]);
    return catalog(site, records).filter((item) => item.kind !== "event" || item.subtitle.startsWith("진행 중"));
  }

  window.FCBroadcastContent = { labels, catalog, defaultQueue, resolve, load };
})();
