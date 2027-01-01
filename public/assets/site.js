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
  const projects = buttons.map(button => document.getElementById(button.getAttribute("aria-controls")));
  if (projects.some(project => !project || !viewer.contains(project))) return;

  // Old links targeted figures. Resolve those as well as the project headings.
  function selectedProject() {
    const target = document.getElementById(location.hash.slice(1));
    return projects.find(project => project.contains(target));
  }

  function select(active) {
    buttons.forEach((button, i) => {
      const current = projects[i] === active;
      button.setAttribute("aria-pressed", String(current));
      projects[i].hidden = !current;
    });
  }

  function restore() {
    const target = selectedProject();
    if (target || location.hash === "#projects" || !location.hash) {
      select(target || projects[0]);
    }
    const card = document.getElementById(location.hash.slice(1));
    const more = card?.closest(".secondary-work");
    if (more) more.open = true;
  }

  buttons.forEach((button, i) => {
    button.addEventListener("click", () => {
      const target = projects[i];
      if (target.hidden) viewer.dataset.changed = "";
      select(target);
      const hash = "#" + target.id;
      if (location.hash !== hash) history.pushState(null, "", hash);
    });
  });
  restore();
  controls.hidden = false;
  window.addEventListener("popstate", restore);
  window.addEventListener("hashchange", restore);

  // Each address is a normal link even without clipboard permission or JS.
  document.querySelectorAll(".project-share").forEach(link => {
    if (!navigator.clipboard?.writeText) return;
    const label = link.querySelector("span");
    const title = link.closest("article").querySelector("h3,h4").textContent;
    label.textContent = "Copy link";
    label.setAttribute("aria-live", "polite");
    link.setAttribute("aria-label", "Copy link to " + title);
    let timer;
    link.addEventListener("click", async event => {
      if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
      event.preventDefault();
      if (link.getAttribute("aria-busy") === "true") return;
      link.setAttribute("aria-busy", "true");
      const originFocus = document.activeElement;
      clearTimeout(timer);
      label.textContent = "Copy link";
      try {
        await navigator.clipboard.writeText(link.href);
        label.textContent = "Copied";
        timer = setTimeout(() => { label.textContent = "Copy link"; }, 2200);
      } catch {
        console.warn("Could not copy the project address. Use the manual link while this project is active.");
        if (!link.getClientRects().length || document.activeElement !== originFocus) return;
        // Some browsers deny clipboard access. Select the address for manual copying.
        const field = document.createElement("input");
        field.className = "project-address";
        field.readOnly = true;
        field.value = link.href;
        field.setAttribute("aria-label", "Copy this link to " + title);
        link.replaceWith(field);
        field.focus();
        field.select();
        field.addEventListener("blur", () => field.replaceWith(link), { once: true });
      } finally {
        link.removeAttribute("aria-busy");
      }
    });
  });
})();
