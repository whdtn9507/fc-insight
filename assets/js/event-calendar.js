/*
 * 파일명: event-calendar.js
 * 역할: KST 월간 이벤트 달력의 날짜 탐색과 기간 표시
 * 주요 기능: 월 이동, 날짜 선택, 키보드 탐색, 주별 일정 막대
 * 관련 파일: events.html, events.js, event-status.js, event-calendar.css
 * 수정 시 주의사항: 날짜 번호는 KST 기준이며 시각 비교는 event-status.js를 사용합니다.
 */
(() => {
  "use strict";

  const { element } = FCInsight;
  const { dayMs, spansDay } = FCEventStatus;
  const dateFor = (day) => new Date(day * dayMs);
  const dayNumber = (date) => Math.floor(date.getTime() / dayMs);
  const statusSymbols = { active: "●", upcoming: "◷", ended: "■" };

  function moveMonth(day, offset) {
    const date = dateFor(day);
    const wanted = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + offset + 1, 0);
    date.setUTCDate(Math.min(wanted, date.getUTCDate()));
    return dayNumber(date);
  }

  function dateLabel(day) {
    const date = dateFor(day);
    return date.getUTCFullYear() + "년 " + (date.getUTCMonth() + 1) + "월 " + date.getUTCDate() + "일";
  }

  function renderWeekBars(week, events) {
    const bars = element("div", "calendar-week-bars");
    bars.setAttribute("aria-hidden", "true");
    const laneEnds = [];
    for (const event of events) {
      const columns = week.map((day, index) => spansDay(event, day) ? index : -1).filter((index) => index >= 0);
      if (!columns.length) continue;
      const first = columns[0];
      const last = columns[columns.length - 1];
      const openLane = laneEnds.findIndex((end) => end < first);
      const lane = openLane === -1 ? laneEnds.length : openLane;
      if (lane >= 3) continue;
      laneEnds[lane] = last;
      const status = event.endingSoon ? "ending" : event.status;
      const symbol = event.endingSoon ? "▲" : statusSymbols[event.status];
      const bar = element("span", "calendar-bar " + status, symbol + " " + event.title);
      bar.style.gridColumn = (first + 1) + " / " + (last + 2);
      bar.style.gridRow = lane + 1;
      bars.append(bar);
    }
    return bars;
  }

  function create(root, onSelect) {
    const calendar = root.querySelector(".calendar-days");
    const heading = root.querySelector("#event-month");
    let selectedDay;
    let focusedDay;
    let today;
    let events = [];
    let previousRender;

    function render(forceFocus = false) {
      const date = dateFor(focusedDay);
      const year = date.getUTCFullYear();
      const month = date.getUTCMonth();
      const key = JSON.stringify([focusedDay, selectedDay, today, events.map(({ id, status, endingSoon }) => [id, status, endingSoon])]);
      if (key === previousRender && !forceFocus) return;
      previousRender = key;

      const wasFocused = calendar.contains(document.activeElement);
      heading.textContent = year + "년 " + (month + 1) + "월";
      date.setUTCDate(1);
      const firstDay = dayNumber(date) - date.getUTCDay();
      const weeks = [];
      for (let index = 0; index < 6; index += 1) {
        const week = Array.from({ length: 7 }, (_, column) => firstDay + index * 7 + column);
        const row = element("div", "calendar-week");
        const days = element("div", "calendar-week-days");
        for (const day of week) {
          const current = dateFor(day);
          const count = events.filter((event) => spansDay(event, day)).length;
          const button = element("button", "calendar-day");
          button.type = "button";
          button.dataset.day = day;
          button.tabIndex = day === focusedDay ? 0 : -1;
          button.setAttribute("aria-pressed", String(day === selectedDay));
          const label = dateLabel(day) + (day === today ? " 오늘" : "") + ", 이벤트 " + count + "건";
          button.setAttribute("aria-label", label);
          button.append(element("span", "calendar-number", current.getUTCDate()));
          if (count) button.append(element("span", "calendar-count", count + "건"));
          if (current.getUTCMonth() !== month) button.classList.add("outside-month");
          if (day === today) button.setAttribute("aria-current", "date");
          days.append(button);
        }
        row.append(days, renderWeekBars(week, events));
        weeks.push(row);
      }
      calendar.replaceChildren(...weeks);
      if (forceFocus || wasFocused) calendar.querySelector('[data-day="' + focusedDay + '"]').focus();
    }

    function select(day) {
      selectedDay = day;
      focusedDay = day;
      render();
      onSelect(day);
    }

    function setEvents(nextEvents, currentDay) {
      events = nextEvents;
      today = currentDay;
      selectedDay ??= today;
      focusedDay ??= selectedDay;
      render();
    }

    root.querySelectorAll("[data-month]").forEach((button) => {
      button.addEventListener("click", () => select(moveMonth(focusedDay, Number(button.dataset.month))));
    });
    root.querySelector("#event-today").addEventListener("click", () => select(today));
    calendar.addEventListener("click", (event) => {
      const button = event.target.closest("[data-day]");
      if (button) select(Number(button.dataset.day));
    });
    calendar.addEventListener("keydown", (event) => {
      const button = event.target.closest("[data-day]");
      if (!button) return;
      const day = Number(button.dataset.day);
      const weekday = dateFor(day).getUTCDay();
      const distance = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday };
      if (event.key in distance) focusedDay = day + distance[event.key];
      else if (event.key === "PageUp") focusedDay = moveMonth(day, -1);
      else if (event.key === "PageDown") focusedDay = moveMonth(day, 1);
      else return;
      event.preventDefault();
      render(true);
    });

    return { setEvents };
  }

  window.FCEventCalendar = { create, dateLabel };
})();
