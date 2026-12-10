// Landing: gate → typed headline → sections → dive to anchor.
(function () {
  "use strict";
  const scene = new window.KorshalukScene(document.getElementById("scene"));
  const Q = window.Q;

  Q.initLang();
  Q.cursor();

  const fillAll = () => {
    document.querySelectorAll("[data-type]").forEach((el) => { el.textContent = el.getAttribute("data-type"); });
  };
  let typed = false;

  const typeHero = async () => {
    const h1 = document.querySelector('.hero-h[data-l="' + Q.lang + '"]');
    document.querySelectorAll('.hero-h:not([data-l="' + Q.lang + '"]) [data-type]').forEach((el) => {
      el.textContent = el.getAttribute("data-type");
    });
    for (const el of h1.querySelectorAll("[data-type]")) {
      if (typed) break;
      await Q.decode(el, el.getAttribute("data-type"), 38);
    }
    typed = true;
    fillAll();
    document.querySelectorAll(".after").forEach((el) => el.classList.add("on"));
  };

  window.addEventListener("korshaluk:lang", () => { if (typed) fillAll(); });

  Q.gate(document.getElementById("gate"), (skipped) => {
    setTimeout(typeHero, skipped ? 0 : 900);
  });

  // Reveal fallback for browsers without scroll-driven animations
  if (!CSS.supports("animation-timeline", "view()")) {
    document.documentElement.classList.add("no-rv");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    document.querySelectorAll(".rv").forEach((el) => io.observe(el));
  }

  document.querySelectorAll("[data-dive]").forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href || href[0] !== "#") return;
      e.preventDefault();
      Q.wipeTo(scene, href);
    });
  });

  // nav links also go through the plow-wipe
  document.querySelectorAll("header.top nav a[href^='#']").forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href || href.length < 2) return;
      if (!document.querySelector(href)) return;
      e.preventDefault();
      Q.wipeTo(scene, href);
    });
  });

  // street section (scroll-driven snow → plow)
  const streetRoot = document.querySelector(".street-sec");
  if (streetRoot && window.KorshalukStreet) {
    const street = new window.KorshalukStreet(streetRoot);
    if (street.ok) {
      const onScroll = () => {
        const r = streetRoot.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        const p = total > 0 ? (-r.top) / total : 0;
        street.setProgress(p);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      onScroll();
    }
  }

  // page dividers (scroll-driven snow → plow → next page title)
  const dividers = [];
  document.querySelectorAll("[data-divider]").forEach((el, i) => {
    const d = window.KorshalukDivider ? new window.KorshalukDivider(el, i) : null;
    if (d && d.ok) dividers.push(d);
  });
  if (dividers.length) {
    const onDivScroll = () => {
      for (const d of dividers) {
        const r = d.root.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        d.setProgress(total > 0 ? (-r.top) / total : 0);
      }
    };
    window.addEventListener("scroll", onDivScroll, { passive: true });
    window.addEventListener("resize", onDivScroll, { passive: true });
    onDivScroll();
  }

  const form = document.getElementById("waitlist");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      form.hidden = true;
      const ok = document.getElementById("waitlist-ok");
      if (ok) ok.hidden = false;
    });
  }
})();
