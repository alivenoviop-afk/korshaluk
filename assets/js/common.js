// Shared UI helpers: language switch, custom cursor, decode-typing, intro gate, dive transition.
(function () {
  "use strict";
  const Q = {};

  /* ---------- i18n ---------- */
  Q.lang = "ru";
  const applyLang = (l) => {
    Q.lang = l;
    document.documentElement.lang = l;
    document.querySelectorAll("[data-setlang]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-setlang") === l));
    });
    try { localStorage.setItem("korshaluk.lang", l); } catch (e) { /* private mode */ }
    window.dispatchEvent(new CustomEvent("korshaluk:lang", { detail: l }));
  };
  Q.initLang = function () {
    let saved = null;
    try { saved = localStorage.getItem("korshaluk.lang"); } catch (e) { /* ignore */ }
    applyLang(saved === "kk" ? "kk" : "ru");
    document.querySelectorAll("[data-setlang]").forEach((b) => {
      b.addEventListener("click", () => applyLang(b.getAttribute("data-setlang")));
    });
  };

  /* ---------- custom cursor ---------- */
  Q.cursor = function () {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    document.body.classList.add("qc");
    const ring = document.createElement("div"); ring.className = "cur-ring"; ring.setAttribute("aria-hidden", "true");
    const dot = document.createElement("div"); dot.className = "cur-dot"; dot.setAttribute("aria-hidden", "true");
    document.body.append(ring, dot);
    window.addEventListener("mousemove", (e) => {
      const t = "translate(" + e.clientX + "px," + e.clientY + "px)";
      ring.style.transform = t; dot.style.transform = t;
    }, { passive: true });
  };

  /* ---------- decode typing ---------- */
  const JUNK = "█▓▒░#@$%&01<>/";
  Q.decode = function (el, text, speed) {
    return new Promise((resolve) => {
      let n = 0, tick = 0;
      el.textContent = "";
      const main = document.createTextNode("");
      const tail = document.createElement("span"); tail.className = "accent";
      el.append(main, tail);
      const iv = setInterval(() => {
        tick++; n++;
        main.nodeValue = text.slice(0, n);
        let t = "";
        for (let i = 0; i < Math.min(3, text.length - n); i++) t += JUNK[(tick * 7 + i * 5 + n) % JUNK.length];
        tail.textContent = t;
        if (n >= text.length) { clearInterval(iv); tail.remove(); resolve(); }
      }, speed || 34);
    });
  };

  /* ---------- intro gate ---------- */
  const sessionSafe = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const setSessionSafe = (k) => { try { sessionStorage.setItem(k, "1"); } catch (e) { /* private mode */ } };

  Q.gate = function (gate, onEnter) {
    if (!gate) { onEnter(); return; }
    if (sessionSafe("korshaluk.entered")) { gate.remove(); onEnter(true); return; }
    const glyph = gate.querySelector(".gate-glyph");
    const pct = gate.querySelector("[data-boot]");
    const word = "KORSHALUK";
    let g = 0, boot = 0;
    const iv = setInterval(() => {
      g++; boot = Math.min(100, boot + 4);
      glyph.textContent = word[g % word.length];
      pct.textContent = String(boot).padStart(3, "0");
      if (boot >= 100) { clearInterval(iv); gate.classList.add("ready"); gate.querySelector("[data-enter]").focus(); }
    }, 90);
    const enter = () => {
      if (!gate.classList.contains("ready")) return;
      gate.classList.add("open");
      setSessionSafe("korshaluk.entered");
      setTimeout(() => gate.remove(), 1400);
      onEnter(false);
    };
    gate.querySelector("[data-enter]").addEventListener("click", enter);
    const skip = gate.querySelector("[data-skip]");
    if (skip) skip.addEventListener("click", () => { gate.classList.add("ready"); clearInterval(iv); enter(); });
  };

  /* ---------- wipe transitions: 4 types cycling — snow wave, city map, frost, blizzard ---------- */
  let wipes = null, wipeN = 0;
  Q.initWipes = function () {
    if (!wipes) {
      wipes = [];
      if (window.PlowWipe) wipes.push(new window.PlowWipe());
      if (window.MapWipe) wipes.push(new window.MapWipe());
      if (window.FrostWipe) wipes.push(new window.FrostWipe());
      if (window.BlizzardWipe) wipes.push(new window.BlizzardWipe());
    }
    return wipes;
  };
  Q.wipeTo = function (scene, targetId) {
    const list = Q.initWipes();
    if (!list.length) {
      const t = document.querySelector(targetId);
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const w = list[wipeN++ % list.length];   // each click gets the next animation
    if (scene && scene.ok) scene.diveTo(true);
    w.run(() => {
      const target = document.querySelector(targetId);
      if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
      if (scene && scene.ok) scene.diveTo(false);
    });
  };

  window.Q = Q;
})();
