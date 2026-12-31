export function initMobileNav(menu: HTMLDetailsElement) {
  const trigger = menu.querySelector("summary");
  const nav = menu.querySelector("nav");
  if (!trigger || !nav) return;
  const panel = nav;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const compact = matchMedia("(max-width:900px)");
  let sheet: Animation | undefined;
  function reset() {
    sheet?.cancel();
    sheet = undefined;
    menu.open = false;
    panel.inert = false;
    menu.removeAttribute("data-closing");
  }
  function show() {
    menu.open = true;
    panel.inert = false;
    menu.removeAttribute("data-closing");
    if (reduce.matches) return;
    if (sheet) {
      sheet.onfinish = null;
      sheet.updatePlaybackRate(1);
      sheet.play();
      return;
    }
    sheet = panel.animate(
      [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)" }],
      { duration: 480, easing: "cubic-bezier(.76,0,.24,1)", fill: "both" },
    );
  }
  function hide() {
    if (!menu.open || menu.hasAttribute("data-closing")) return;
    if (!sheet || reduce.matches) {
      reset();
      return;
    }
    menu.setAttribute("data-closing", "");
    panel.inert = true;
    sheet.updatePlaybackRate(-1.5);
    sheet.onfinish = reset;
    sheet.play();
  }
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    if (menu.open && !menu.hasAttribute("data-closing")) hide();
    else show();
  });
  panel.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) hide();
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      event.preventDefault();
      trigger.focus();
      hide();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (event.target instanceof Node && !menu.contains(event.target)) hide();
  });
  menu.addEventListener("focusout", (event) => {
    if (
      event.relatedTarget instanceof Node &&
      !menu.contains(event.relatedTarget)
    )
      hide();
  });
  compact.addEventListener("change", reset);
  reduce.addEventListener("change", () => {
    if (menu.hasAttribute("data-closing")) reset();
    else sheet?.finish();
  });
  window.addEventListener("pagehide", reset);
}
