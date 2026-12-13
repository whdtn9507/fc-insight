/*
 * 파일명: site.js
 * 역할: 공통 메뉴 동작
 * 주요 기능: 모바일 dialog 열기와 닫기, 포커스 복귀
 * 관련 파일: collector/templates/header.html, assets/css/base.css
 * 수정 시 주의사항: dialog ID와 접근성 상태를 공통 템플릿과 함께 확인합니다.
 */
(() => {
  "use strict";

  const menuButton = document.querySelector(".menu-button");
  const drawer = document.querySelector(".mobile-drawer");
  if (!menuButton || !drawer) return;

  menuButton.addEventListener("click", () => {
    drawer.showModal();
    menuButton.setAttribute("aria-expanded", "true");
  });

  drawer.querySelector("button").addEventListener("click", () => drawer.close());
  drawer.addEventListener("click", (event) => {
    if (event.target !== drawer) return;
    const bounds = drawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) drawer.close();
  });
  drawer.addEventListener("close", () => {
    menuButton.setAttribute("aria-expanded", "false");
    if (menuButton.getClientRects().length) menuButton.focus();
  });

  window.matchMedia("(max-width: 900px)").addEventListener("change", (event) => {
    if (!event.matches && drawer.open) drawer.close();
  });
})();
