/* ==========================================================================
   NANO•CURE — interactive behaviour
   Sections: progress, header/nav, theme, search, scrollspy, reveal,
   scale widget, type cards + modal, stepper, cell explorer, app cards,
   back-to-top
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Reading progress (vessel motif) ---------------- */
  const progressFill = document.getElementById("progressFill");
  const progressParticle = document.getElementById("progressParticle");

  function updateProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    if (progressFill) progressFill.style.width = pct + "%";
    if (progressParticle) progressParticle.style.left = pct + "%";
  }
  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);

  /* ---------------- Back to top ---------------- */
  const backToTop = document.getElementById("backToTop");
  window.addEventListener("scroll", () => {
    if (window.scrollY > 700) backToTop.classList.add("is-visible");
    else backToTop.classList.remove("is-visible");
  }, { passive: true });
  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  /* ---------------- Mobile nav toggle ---------------- */
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
    mainNav.style.display = open ? "flex" : "";
    if (open) {
      mainNav.style.position = "absolute";
      mainNav.style.top = "var(--header-h)";
      mainNav.style.left = "0";
      mainNav.style.right = "0";
      mainNav.style.flexDirection = "column";
      mainNav.style.background = "var(--panel)";
      mainNav.style.padding = "1rem 1.5rem";
      mainNav.style.borderBottom = "1px solid var(--line)";
    }
  });

  /* ---------------- Theme toggle ---------------- */
  const themeToggle = document.getElementById("themeToggle");
  const root = document.documentElement;
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    themeToggle.setAttribute("aria-pressed", String(t === "dark"));
    try { localStorage.setItem("nanocure-theme", t); } catch (e) {}
  }
  let savedTheme = null;
  try { savedTheme = localStorage.getItem("nanocure-theme"); } catch (e) {}
  if (savedTheme) setTheme(savedTheme);
  themeToggle.addEventListener("click", () => {
    const isDark = root.getAttribute("data-theme") === "dark";
    setTheme(isDark ? "light" : "dark");
  });

  /* ---------------- Mobile TOC toggle ---------------- */
  const tocMobileToggle = document.getElementById("tocMobileToggle");
  const tocSidebar = document.getElementById("tocSidebar");
  if (tocMobileToggle) {
    tocSidebar.style.display = "none";
    tocMobileToggle.addEventListener("click", () => {
      const open = tocMobileToggle.getAttribute("aria-expanded") === "true";
      tocMobileToggle.setAttribute("aria-expanded", String(!open));
      tocSidebar.style.display = open ? "none" : "block";
    });
    // Only hide-by-default on narrow layouts
    function syncTocVisibility() {
      if (window.innerWidth > 1080) {
        tocSidebar.style.display = "";
      } else if (tocMobileToggle.getAttribute("aria-expanded") !== "true") {
        tocSidebar.style.display = "none";
      }
    }
    window.addEventListener("resize", syncTocVisibility);
    syncTocVisibility();
  }

  /* ---------------- Scrollspy (TOC + header nav) ---------------- */
  const sections = Array.from(document.querySelectorAll(".article-section[id]"));
  const tocLinks = Array.from(document.querySelectorAll(".toc-list a"));
  const navLinks = Array.from(document.querySelectorAll(".main-nav a"));

  function setActive(id) {
    tocLinks.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
    navLinks.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
  }

  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      let best = null;
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (!best || entry.intersectionRatio > best.intersectionRatio) best = entry;
        }
      });
      if (best) setActive(best.target.id);
    }, { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] });
    sections.forEach(s => spy.observe(s));
  }

  /* ---------------- Scroll reveal ---------------- */
  const revealTargets = document.querySelectorAll(
    ".article-section > *, .type-card, .app-card, .myth-card, .future-card, .timeline__item"
  );
  revealTargets.forEach(el => el.classList.add("reveal"));
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealTargets.forEach(el => revealObserver.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add("is-visible"));
  }

  /* ---------------- Search ---------------- */
  const searchToggle = document.getElementById("searchToggle");
  const searchPanel = document.getElementById("searchPanel");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");

  searchToggle.addEventListener("click", () => {
    const hidden = searchPanel.hasAttribute("hidden");
    if (hidden) {
      searchPanel.removeAttribute("hidden");
      searchToggle.setAttribute("aria-expanded", "true");
      searchInput.focus();
    } else {
      searchPanel.setAttribute("hidden", "");
      searchToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("click", (e) => {
    if (!searchPanel.contains(e.target) && e.target !== searchToggle && !searchToggle.contains(e.target)) {
      searchPanel.setAttribute("hidden", "");
      searchToggle.setAttribute("aria-expanded", "false");
    }
  });

  // Build a lightweight search index from each article section
  const searchIndex = sections.map(sec => {
    const heading = sec.querySelector("h2");
    return {
      id: sec.id,
      title: heading ? heading.textContent.trim() : sec.id,
      text: sec.textContent.replace(/\s+/g, " ").trim()
    };
  });

  function runSearch(query) {
    searchResults.innerHTML = "";
    const q = query.trim().toLowerCase();
    if (q.length < 2) return;

    const matches = searchIndex
      .map(entry => {
        const idx = entry.text.toLowerCase().indexOf(q);
        return idx > -1 ? { ...entry, idx } : null;
      })
      .filter(Boolean)
      .slice(0, 8);

    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "search-results__empty";
      empty.textContent = "No matches in this article.";
      searchResults.appendChild(empty);
      return;
    }

    matches.forEach(m => {
      const start = Math.max(0, m.idx - 40);
      const snippet = (start > 0 ? "…" : "") + m.text.slice(start, m.idx + q.length + 60) + "…";
      const re = new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
      const highlighted = snippet.replace(re, "<mark>$1</mark>");

      const a = document.createElement("a");
      a.href = "#" + m.id;
      a.innerHTML = `<strong>${m.title}</strong><br><span>${highlighted}</span>`;
      a.addEventListener("click", () => {
        searchPanel.setAttribute("hidden", "");
        searchToggle.setAttribute("aria-expanded", "false");
      });
      searchResults.appendChild(a);
    });
  }

  searchInput.addEventListener("input", (e) => runSearch(e.target.value));

  /* ---------------- Scale comparison widget ---------------- */
  const scaleSlider = document.getElementById("scaleSlider");
  const scaleObject = document.getElementById("scaleObject");
  const scaleValue = document.getElementById("scaleValue");
  const scaleCompare = document.getElementById("scaleCompare");

  // log scale from 1nm (0) to 100,000 nm ~ 100 micron (4) -> position 0..4 maps to 10^0..10^4 nm-ish range but
  // we anchor meaningful stops at 1nm, 10nm, 100nm, 1000nm(1um), 80000nm(hair)
  const scaleStops = [
    { pos: 0, nm: 1, label: "1 nm", compare: "A single small molecule" },
    { pos: 1, nm: 10, label: "10 nm", compare: "A small protein or virus component" },
    { pos: 2, nm: 100, label: "100 nm", compare: "A typical drug-carrying nanoparticle" },
    { pos: 3, nm: 1000, label: "1 &micro;m", compare: "Roughly the size of a small cell" },
    { pos: 4, nm: 80000, label: "80 &micro;m", compare: "About the width of a human hair" }
  ];

  function interpolateScale(pos) {
    const lower = Math.floor(pos);
    const upper = Math.min(4, Math.ceil(pos));
    const frac = pos - lower;
    const a = scaleStops[lower], b = scaleStops[upper] || a;
    const nm = a.nm * Math.pow(b.nm / a.nm || 1, frac);
    const label = frac < 0.5 ? a.label : b.label;
    const compare = frac < 0.5 ? a.compare : b.compare;
    return { nm, label, compare };
  }

  function updateScaleWidget() {
    const pos = parseFloat(scaleSlider.value);
    const { label, compare } = interpolateScale(pos);
    scaleValue.innerHTML = label;
    scaleCompare.textContent = compare;
    // visual size: min 8px at pos0, max 64px at pos4
    const size = 8 + (pos / 4) * 56;
    scaleObject.style.width = size + "px";
    scaleObject.style.height = size + "px";
  }
  if (scaleSlider) {
    scaleSlider.addEventListener("input", updateScaleWidget);
    updateScaleWidget();
  }

  /* ---------------- Type card modal ---------------- */
  const typeData = {
    liposomes: {
      title: "Liposomes",
      body: "Liposomes are spherical vesicles made of one or more lipid bilayers, similar in structure to a cell membrane. This structure lets them enclose water-soluble drugs inside their core and embed fat-soluble drugs within the membrane itself. Surface modifications, such as coating with polyethylene glycol (PEG), can extend how long they circulate in the bloodstream before being cleared.",
      apps: "Chemotherapy drug delivery, some already used in approved clinical formulations."
    },
    polymeric: {
      title: "Polymeric nanoparticles",
      body: "Built from biodegradable or biocompatible polymers, these particles form a solid or matrix-like structure that can encapsulate a drug and release it gradually as the polymer degrades or responds to its environment. Their composition and structure can be engineered to tune degradation rate and release timing.",
      apps: "Controlled and sustained drug release, combination drug delivery research."
    },
    gold: {
      title: "Gold nanoparticles",
      body: "Gold nanoparticles are prized in research for their tunable optical properties: their size and shape determine how they absorb and scatter light. This makes them of interest both as imaging contrast agents and, in photothermal approaches, as particles that convert absorbed light into localized heat.",
      apps: "Imaging contrast research, investigational photothermal therapy."
    },
    magnetic: {
      title: "Magnetic nanoparticles",
      body: "Typically based on iron oxide, these particles respond to external magnetic fields. Researchers are investigating their use as contrast agents for magnetic resonance imaging (MRI) and as a possible mechanism to help direct particles toward a target region using an external magnet.",
      apps: "MRI contrast research, magnetically-assisted targeting studies."
    },
    silica: {
      title: "Silica nanoparticles",
      body: "Mesoporous (nano-porous) silica nanoparticles have a honeycomb-like internal structure that can be loaded with drug molecules. Their pore size, surface chemistry, and particle size are all tunable, making them a flexible research platform for both drug delivery and imaging.",
      apps: "Tunable drug loading, imaging agent research, combination platforms."
    }
  };

  const typeModal = document.getElementById("typeModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const modalApps = document.getElementById("modalApps");
  const modalEyebrow = document.getElementById("modalEyebrow");
  let lastFocusedEl = null;

  function openModal(key) {
    const data = typeData[key];
    if (!data) return;
    modalEyebrow.textContent = "Nanoparticle platform";
    modalTitle.textContent = data.title;
    modalBody.textContent = data.body;
    modalApps.textContent = data.apps;
    lastFocusedEl = document.activeElement;
    typeModal.removeAttribute("hidden");
    document.getElementById("typeModalClose").focus();
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    typeModal.setAttribute("hidden", "");
    document.body.style.overflow = "";
    if (lastFocusedEl) lastFocusedEl.focus();
  }

  document.querySelectorAll(".type-card").forEach(card => {
    card.addEventListener("click", () => openModal(card.dataset.type));
  });
  document.getElementById("typeModalClose").addEventListener("click", closeModal);
  document.getElementById("typeModalBackdrop").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !typeModal.hasAttribute("hidden")) closeModal();
  });

  /* ---------------- Stepper ---------------- */
  const stepperEl = document.getElementById("stepper");
  const stepperItems = Array.from(document.querySelectorAll(".stepper__item"));
  const stepperFleet = document.getElementById("stepperFleet");

  function activateStep(stepNum) {
    stepperItems.forEach(item => {
      item.classList.toggle("is-active", item.dataset.step === String(stepNum));
    });
    stepperEl.setAttribute("data-active-step", String(stepNum));
    // nudge the fleet animation speed slightly per step for a responsive feel
    if (stepperFleet) {
      const speed = 4.2 - Math.min(3, (stepNum - 1)) * 0.5;
      stepperFleet.querySelectorAll(".sp").forEach((p, i) => {
        p.style.animationDuration = (speed - i * 0.3) + "s";
      });
    }
  }
  stepperItems.forEach(item => {
    item.querySelector(".stepper__btn").addEventListener("click", () => activateStep(item.dataset.step));
  });
  activateStep(1);

  /* ---------------- Cell explorer tooltip ---------------- */
  const cellExplorer = document.getElementById("cellExplorer");
  const cellTooltip = document.getElementById("cellTooltip");
  const tooltipName = document.getElementById("tooltipName");
  const tooltipDesc = document.getElementById("tooltipDesc");

  function showTooltip(target) {
    tooltipName.textContent = target.dataset.name;
    tooltipDesc.textContent = target.dataset.tip;
    const rect = target.getBoundingClientRect();
    const parentRect = cellExplorer.getBoundingClientRect();
    let left = rect.left - parentRect.left + rect.width / 2 - 110;
    left = Math.max(4, Math.min(left, parentRect.width - 224));
    const top = rect.top - parentRect.top - 70;
    cellTooltip.style.left = left + "px";
    cellTooltip.style.top = Math.max(4, top) + "px";
    cellTooltip.removeAttribute("hidden");
  }
  function hideTooltip() { cellTooltip.setAttribute("hidden", ""); }

  document.querySelectorAll(".hover-np").forEach(np => {
    np.addEventListener("mouseenter", () => showTooltip(np));
    np.addEventListener("mouseleave", hideTooltip);
    np.addEventListener("focus", () => showTooltip(np));
    np.addEventListener("blur", hideTooltip);
    np.addEventListener("click", () => showTooltip(np));
  });

  /* ---------------- Applications cards ---------------- */
  const appData = {
    delivery: { title: "Drug Delivery", body: "Nanoparticles can encapsulate chemotherapeutic agents, protecting them from degradation and allowing engineered release profiles — a well-established use case, with several approved formulations already in clinical use." },
    imaging: { title: "Imaging", body: "Certain nanoparticles act as contrast agents for MRI, CT, or optical imaging, helping researchers and clinicians visualize tumor tissue with greater detail in research and diagnostic settings." },
    photothermal: { title: "Photothermal Therapy", body: "Some nanoparticles, particularly gold-based ones, absorb near-infrared light and convert it into localized heat. This approach is under active investigation as a way to damage targeted tissue with minimal invasiveness." },
    gene: { title: "Gene / Nucleic Acid Delivery", body: "Lipid and polymer nanoparticles can protect fragile RNA or DNA-based therapeutics from degradation in the body and help transport them into target cells — a mechanism that gained significant research attention through nucleic-acid-based medicine." },
    targeted: { title: "Targeted Therapy", body: "By attaching targeting ligands — antibodies, peptides, or small molecules — to a nanoparticle's surface, researchers aim to help particles preferentially engage receptors associated with tumor cells, an approach known as active targeting." },
    theranostics: { title: "Theranostics", body: "Theranostic platforms combine therapeutic and diagnostic functions in one nanoparticle system, in principle allowing treatment and monitoring of response to be linked more closely together." }
  };

  const appDetail = document.getElementById("appDetail");
  const appDetailTitle = document.getElementById("appDetailTitle");
  const appDetailBody = document.getElementById("appDetailBody");

  document.querySelectorAll(".app-card").forEach(card => {
    card.addEventListener("click", () => {
      const data = appData[card.dataset.app];
      if (!data) return;
      appDetailTitle.textContent = data.title;
      appDetailBody.textContent = data.body;
      appDetail.removeAttribute("hidden");
      appDetail.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "nearest" });
    });
  });
  document.getElementById("appDetailClose").addEventListener("click", () => {
    appDetail.setAttribute("hidden", "");
  });

})();
