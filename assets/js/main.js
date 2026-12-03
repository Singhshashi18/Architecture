/* Mahagun — landing page behaviour. Vanilla, no dependencies. */
(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

  /* Shared animation loop: runs only while something actually needs it. */
  const ticker = {
    fns: new Set(),
    id: 0,
    add(fn) { this.fns.add(fn); this.kick(); },
    remove(fn) { this.fns.delete(fn); },
    kick() {
      if (this.id) return;
      const loop = () => {
        this.fns.forEach((fn) => fn());
        this.id = this.fns.size ? requestAnimationFrame(loop) : 0;
      };
      this.id = requestAnimationFrame(loop);
    },
  };

  /* ---------- Header, mobile menu, section spy ---------- */
  const header = $("[data-header]");
  const burger = $("[data-burger]");
  const menu = $("[data-menu]");
  const menuOpen = () => burger.getAttribute("aria-expanded") === "true";

  const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 16);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  $$("nav a", menu).forEach((a, i) => a.style.setProperty("--i", i));

  function setMenu(open) {
    burger.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
      $("a", menu)?.focus({ preventScroll: true });
    } else {
      menu.classList.remove("is-open");
      setTimeout(() => { if (!menuOpen()) menu.hidden = true; }, reduced.matches ? 0 : 450);
    }
  }
  burger.addEventListener("click", () => setMenu(!menuOpen()));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuOpen()) { setMenu(false); burger.focus(); }
  });
  matchMedia("(min-width: 861px)").addEventListener("change", (e) => { if (e.matches && menuOpen()) setMenu(false); });

  const navLinks = $$(".navlink");
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const hash = "#" + en.target.id;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.hash === hash));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  navLinks.forEach((a) => { const s = $(a.hash); if (s) spy.observe(s); });
  const top = $("#top");
  if (top) spy.observe(top);

  /* ---------- Wordmark roofline ----------
     The rule starts where the "M" ends and runs to the end of the word at the
     height of the ascenders. Every face has different metrics, so measure. */
  const fontMetrics = (() => {
    const ctx = document.createElement("canvas").getContext("2d");
    const cache = new Map();
    return (style) => {
      const key = `${style.fontStyle} ${style.fontWeight} 100px ${style.fontFamily}`;
      if (!cache.has(key)) {
        ctx.font = key;
        const asc = ctx.measureText("h").actualBoundingBoxAscent || 72;
        cache.set(key, { asc: asc / 100, m: ctx.measureText("M").width / 100 });
      }
      return cache.get(key);
    };
  })();

  // y of the text baseline, measured from the top of `box` (px)
  function baselineOffset(box) {
    const probe = document.createElement("i");
    probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    box.appendChild(probe);
    const top = probe.getBoundingClientRect().top - box.getBoundingClientRect().top;
    probe.remove();
    return top;
  }

  function fitLogo(logo) {
    const word = $(".logo__word", logo);
    const rule = $(".logo__rule", logo);
    const style = getComputedStyle(word);
    const fs = parseFloat(style.fontSize);
    const m = fontMetrics(style);
    rule.style.top = `${baselineOffset(word) / fs - m.asc}em`;
    rule.style.left = `${m.m}em`;
    rule.style.width = `${word.getBoundingClientRect().width / fs - m.m + 0.05}em`;
    logo.classList.add("is-fit");
  }

  /* ---------- Kinetic wordmark (footer) ---------- */
  const kinetic = $("[data-kinetic]");
  const kLetters = kinetic ? $$(".k", kinetic).map((el) => ({
    el, lift: $(".k__l", el), x: 0, w: 0, cur: 0, vel: 0, tgt: 0,
  })) : [];

  function fitKinetic() {
    if (!kinetic) return;
    const word = $(".kinetic__word", kinetic);
    const rule = $(".kinetic__rule", kinetic);
    const style = getComputedStyle(kinetic);
    const avail = kinetic.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);

    word.style.fontSize = "100px";
    const natural = word.getBoundingClientRect().width;
    word.style.fontSize = "";
    kinetic.style.setProperty("--kfs", `${clamp(avail / natural * 100, 40, 480)}px`);

    const fs = parseFloat(getComputedStyle(word).fontSize);
    const left = word.getBoundingClientRect().left;
    const first = kLetters[0].el.getBoundingClientRect();
    const last = kLetters[kLetters.length - 1].el.getBoundingClientRect();
    rule.style.left = `${(first.right - left) / fs}em`;
    rule.style.width = `${(last.right - first.right) / fs + 0.012}em`;
    rule.style.top = `${baselineOffset(word) / fs - fontMetrics(getComputedStyle(word)).asc}em`;
  }

  function initKinetic() {
    if (!kinetic || !kLetters.length) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { kinetic.classList.add("is-in"); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(kinetic);

    let px = -1e4, active = false, armed = false;

    // once the entrance transition ends, JS owns the transform of each letter
    kLetters[kLetters.length - 1].lift.addEventListener("transitionend", (e) => {
      if (e.propertyName !== "transform") return;
      kLetters.forEach((l) => { l.lift.style.transition = "none"; });
      armed = true;
    }, { once: true });

    if (!finePointer.matches || reduced.matches) return;

    const measure = () => kLetters.forEach((l) => {
      const r = l.el.getBoundingClientRect();
      l.x = r.left + r.width / 2; l.w = r.width;
    });
    const step = () => {
      let alive = false;
      for (const l of kLetters) {
        const reach = Math.max(l.w * 2.6, 140);
        const want = active ? Math.pow(Math.max(0, 1 - Math.abs(px - l.x) / reach), 1.6) : 0;
        l.tgt += (want - l.tgt) * 0.16;
        l.vel += (l.tgt - l.cur) * 0.085;   // spring
        l.vel *= 0.84;                       // damping
        l.cur += l.vel;
        if (Math.abs(l.cur) > 4e-4 || Math.abs(l.vel) > 4e-4 || Math.abs(l.tgt) > 4e-4) alive = true;
        l.lift.style.transform = `translateY(${(-l.cur * 0.26).toFixed(4)}em) rotate(${(-l.cur * 5).toFixed(3)}deg)`;
      }
      if (!alive) ticker.remove(step);
    };
    kinetic.addEventListener("pointerenter", (e) => {
      if (!armed) return;
      measure(); px = e.clientX; active = true; ticker.add(step);
    });
    kinetic.addEventListener("pointermove", (e) => { px = e.clientX; });
    kinetic.addEventListener("pointerleave", () => { active = false; });
  }

  /* ---------- Scroll reveals + section-title rule ---------- */
  function initReveals() {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal, .sec__title").forEach((el) => io.observe(el));
  }

  /* ---------- Count-up numbers ---------- */
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const dec = +(el.dataset.decimals || 0);
    const fmt = (v) => v.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (reduced.matches) { el.textContent = fmt(target); return; }
    const t0 = performance.now(), dur = 1900;
    const tick = (now) => {
      const p = clamp((now - t0) / dur, 0, 1);
      el.textContent = fmt(target * easeOut(p));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); } });
  }, { threshold: 0.5 });
  $$("[data-count]").forEach((el) => cio.observe(el));

  /* ---------- Portfolio: cursor-following elevation + enquiry pre-select ---------- */
  function initPreview() {
    const list = $("[data-preview]");
    const box = $("[data-pfloat]");
    if (!list || !box || !finePointer.matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, on = false;
    const step = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      box.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (!on && Math.abs(tx - x) < 0.5 && Math.abs(ty - y) < 0.5) ticker.remove(step);
    };
    const place = (e) => {
      const r = box.getBoundingClientRect();
      tx = e.clientX + 28; ty = e.clientY - r.height / 2;
      if (tx + r.width > innerWidth - 16) tx = e.clientX - r.width - 28;
      ty = clamp(ty, 16, innerHeight - r.height - 16);
    };
    list.addEventListener("pointerenter", (e) => { place(e); x = tx; y = ty; });
    list.addEventListener("pointermove", (e) => { place(e); if (on) ticker.add(step); });
    list.addEventListener("pointerleave", () => { box.classList.remove("is-on"); on = false; });
    $$(".prow", list).forEach((row) => {
      row.addEventListener("pointerenter", () => {
        box.dataset.show = row.dataset.fig; box.classList.add("is-on"); on = true; ticker.add(step);
      });
    });
  }

  const projectSelect = $("#f-project");
  $$("a[data-project]").forEach((a) => a.addEventListener("click", () => {
    const opt = projectSelect && Array.from(projectSelect.options).find((o) => o.text === a.dataset.project);
    if (opt) projectSelect.value = opt.value;
  }));

  /* ---------- Floor plan <-> room list ---------- */
  function initPlan() {
    const plan = $("[data-plan]");
    if (!plan) return;
    const items = $$("[data-room]", plan);
    const set = (id, on) => items.forEach((el) => el.classList.toggle("is-hot", on && el.dataset.room === id));
    items.forEach((el) => {
      el.addEventListener("pointerenter", () => set(el.dataset.room, true));
      el.addEventListener("pointerleave", () => set(el.dataset.room, false));
      el.addEventListener("focusin", () => set(el.dataset.room, true));
      el.addEventListener("focusout", () => set(el.dataset.room, false));
    });
  }

  /* ---------- Quotes ---------- */
  function initQuotes() {
    const root = $("[data-slider]");
    if (!root) return;
    const section = root.closest(".sec");
    const quotes = $$(".quote", root);
    const counter = $("[data-count-cur]", section);
    let i = 0;
    const show = (n) => {
      i = (n + quotes.length) % quotes.length;
      quotes.forEach((q, j) => {
        q.classList.toggle("is-active", j === i);
        q.setAttribute("aria-hidden", String(j !== i));
      });
      counter.textContent = String(i + 1).padStart(2, "0");
    };
    root.setAttribute("aria-live", "polite");
    $("[data-prev]", section).addEventListener("click", () => show(i - 1));
    $("[data-next]", section).addEventListener("click", () => show(i + 1));
    section.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(i - 1);
      if (e.key === "ArrowRight") show(i + 1);
    });
  }

  /* ---------- Enquiry form ---------- */
  function initForm() {
    const form = $("[data-form]");
    if (!form) return;
    const status = $(".form__status", form);
    const phone = $('[name="phone"]', form).closest(".contact").querySelector(".contact__details a[href^='tel:']");
    const rules = {
      name: (v) => v.trim().length >= 2 || "Please tell us your name.",
      phone: (v) => /^[+\d][\d\s\-()]{7,16}$/.test(v.trim()) || "Please enter a valid phone number.",
    };
    const validate = (input) => {
      const field = input.closest(".field");
      const result = rules[input.name] ? rules[input.name](input.value) : true;
      const ok = result === true;
      field.classList.toggle("is-invalid", !ok);
      $(".field__err", field).textContent = ok ? "" : result;
      input.setAttribute("aria-invalid", String(!ok));
      return ok;
    };
    $$("input", form).forEach((input) => {
      input.addEventListener("blur", () => { if (input.value) validate(input); });
      input.addEventListener("input", () => { if (input.closest(".field").classList.contains("is-invalid")) validate(input); });
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const inputs = $$("input", form);
      if (!inputs.map(validate).every(Boolean)) {
        inputs.find((inp) => inp.getAttribute("aria-invalid") === "true")?.focus();
        return;
      }
      const btn = $("[data-submit]", form);
      const label = btn.textContent;
      btn.classList.add("is-busy"); btn.textContent = "Sending";
      status.textContent = "";
      const data = Object.fromEntries(new FormData(form));
      try {
        if (form.dataset.endpoint) {
          const res = await fetch(form.dataset.endpoint, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
          });
          if (!res.ok) throw new Error(String(res.status));
        } else {
          await new Promise((r) => setTimeout(r, 900));   // front-end demo until an endpoint is set
        }
        form.classList.add("is-done");
        $(".form__done", form).focus({ preventScroll: true });
      } catch (err) {
        status.textContent = `That did not go through. Please call ${phone ? phone.textContent.trim() : "us"}.`;
      } finally {
        btn.classList.remove("is-busy"); btn.textContent = label;
      }
    });
  }

  /* ---------- Hero: light parallax across the elevation ---------- */
  function initParallax() {
    const fig = $("[data-parallax]");
    if (!fig || !finePointer.matches || reduced.matches) return;
    const layers = $$("[data-depth]", fig);
    let tx = 0, x = 0;
    const step = () => {
      x += (tx - x) * 0.08;
      layers.forEach((l) => { l.style.transform = `translateX(${(x * parseFloat(l.dataset.depth)).toFixed(2)}px)`; });
      if (tx === 0 && Math.abs(x) < 0.05) ticker.remove(step);
    };
    const hero = fig.closest(".hero");
    hero.addEventListener("pointermove", (e) => {
      tx = (e.clientX / innerWidth - 0.5) * 14;
      ticker.add(step);
    });
    hero.addEventListener("pointerleave", () => { tx = 0; ticker.add(step); });
  }

  /* ---------- Boot ---------- */
  initPreview(); initPlan(); initQuotes(); initForm();

  let raf = 0;
  addEventListener("resize", () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; fitKinetic(); });
  }, { passive: true });

  // everything that depends on type waits for the fonts (with a timeout so a slow
  // font can never hold the page hostage)
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(() => {
    $$(".logo").forEach(fitLogo);
    fitKinetic();
    initKinetic();
    initParallax();
    initReveals();
    requestAnimationFrame(() => document.documentElement.classList.add("is-ready"));
  });
})();
