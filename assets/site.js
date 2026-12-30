(() => {
  const year = String(new Date().getFullYear());
  document.querySelectorAll("[data-current-year]").forEach(node => { node.textContent = year; });

  const machine = document.querySelector(".machine");
  if (machine && "IntersectionObserver" in window &&
      window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    // Run the email check once, when the CRT screen has come into view.
    machine.dataset.waiting = "";
    const monitor = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .45) return;
      delete machine.dataset.waiting;
      machine.classList.add("is-ready");
      monitor.disconnect();
    }, { threshold: .45 });
    monitor.observe(machine);
  }

  const viewer = document.querySelector("[data-case-viewer]");
  if (!viewer) return;
  const controls = viewer.querySelector(".case-controls");
  const buttons = [...controls.querySelectorAll("button")];
  const figures = buttons.map(button => document.getElementById(button.getAttribute("aria-controls")));
  if (figures.some(figure => !figure || !viewer.contains(figure))) return;

  function select(index) {
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      figures[i].hidden = i !== index;
    });
  }
  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      if (!figures[i].hidden) return;
      viewer.dataset.changed = "";
      select(i);
    });
  });
  select(0);
  controls.hidden = false;
})();
