(() => {
  "use strict";
  const main = document.querySelector(".blog-index");
  const controls = document.querySelector("[data-index-controls]");
  if (!main || !controls) return;
  const key = "a4-blog-index-position";
  const modes = ["adaptive", "left", "center"];
  const buttons = [...controls.querySelectorAll("[data-index-position]")];
  let mode = "adaptive";
  try { mode = localStorage.getItem(key) || mode; } catch (_) {}
  // Measure actual unwrapped title widths without changing page layout.
  function measureTitles() {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;white-space:nowrap;inset-inline-start:0;width:max-content";
    probe.setAttribute("aria-hidden", "true");
    main.append(probe);
    let longest = 0;
    for (const title of main.querySelectorAll(".article-preview h2 a, .blog-title")) {
      const style = getComputedStyle(title);
      probe.style.font = style.font;
      probe.style.letterSpacing = style.letterSpacing;
      probe.textContent = title.textContent.trim();
      longest = Math.max(longest, probe.getBoundingClientRect().width);
    }
    probe.style.font = getComputedStyle(main).font;
    probe.style.letterSpacing = "normal";
    probe.style.width = "100ch";
    const abstractWidth = probe.getBoundingClientRect().width;
    probe.remove();
    main.style.setProperty("--index-title-width", Math.ceil(longest) + "px");
    main.dataset.indexFit = String(Math.max(longest, abstractWidth) <= document.documentElement.clientWidth * .8);
  }
  function apply(value, persist = false) {
    mode = modes.includes(value) ? value : "adaptive";
    main.dataset.indexMode = mode;
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.indexPosition === mode)));
    if (persist) { try { localStorage.setItem(key, mode); } catch (_) {} }
  }
  measureTitles();
  apply(mode);
  controls.hidden = false;
  buttons.forEach(button => button.addEventListener("click", () => apply(button.dataset.indexPosition, true)));
  let frame = 0;
  function scheduleMeasure() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measureTitles);
  }
  window.addEventListener("resize", scheduleMeasure);
  if (document.fonts) document.fonts.ready.then(scheduleMeasure);
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
})();
