/*
 * 파일명: event-status.js
 * 역할: 이벤트 시각을 KST 기준 진행 상태로 변환합니다.
 * 주요 기능: 예정·진행·종료, 달력 날짜 차이, 종료일 미정, KST 날짜 표시
 * 관련 파일: events.js, dashboard.js, content/site.json, schemas/site.schema.json
 * 수정 시 주의사항: 브라우저의 현지 시간대 대신 UTC+09:00을 사용합니다.
 */
(() => {
  "use strict";

  const dayMs = 86_400_000;
  const kstOffsetMs = 9 * 60 * 60 * 1000;
  const dayInKst = (time) => Math.floor((time + kstOffsetMs) / dayMs);
  const labels = { upcoming: "진행 예정", active: "진행 중", ended: "종료" };

  function calculate(event, now = Date.now()) {
    const start = Date.parse(event.startAt);
    const end = event.endAt === null ? null : Date.parse(event.endAt);
    if (now < start) {
      const days = dayInKst(start) - dayInKst(now);
      return { status: "upcoming", label: labels.upcoming, dday: days === 0 ? "D-DAY" : "D-" + days, endingSoon: false };
    }
    if (end !== null && now >= end) {
      return { status: "ended", label: labels.ended, dday: "종료", endingSoon: false };
    }
    const days = end === null ? null : dayInKst(end) - dayInKst(now);
    const dday = days === null ? "—" : days === 0 ? "D-DAY" : "D-" + days;
    return { status: "active", label: labels.active, dday, endingSoon: days !== null && days <= 3 };
  }

  function formatDate(instant, compact = false) {
    if (instant === null) return "종료일 미정";
    // 스키마는 시각에 +09:00을 요구하므로 표시할 날짜와 시각을 그대로 읽습니다.
    return compact ? instant.slice(5, 10).replace("-", ".") : instant.slice(0, 16).replace("T", " ");
  }

  function nextRefresh(events, now = Date.now()) {
    const midnight = (dayInKst(now) + 1) * dayMs - kstOffsetMs;
    let next = midnight;
    for (const event of events) {
      for (const instant of [event.startAt, event.endAt]) {
        const boundary = Date.parse(instant);
        if (boundary > now && boundary < next) next = boundary;
      }
    }
    return next;
  }

  function spansDay(event, day) {
    const dayStart = day * dayMs - kstOffsetMs;
    const dayEnd = dayStart + dayMs;
    const start = Date.parse(event.startAt);
    const end = event.endAt === null ? Infinity : Date.parse(event.endAt);
    return start < dayEnd && end > dayStart && start < end;
  }

  window.FCEventStatus = { calculate, formatDate, nextRefresh, dayInKst, spansDay, dayMs };
})();
