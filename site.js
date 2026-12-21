// Menu, slajdy na głównej, strzałka do góry i informacja o ciasteczkach. Bez skryptu strona też się czyta.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- menu ----------
  const burger = $(".burger");
  const menu = $("#menu");
  const drop = $(".drop button");
  const set = (b, on) => b.setAttribute("aria-expanded", String(on));
  const isOpen = (b) => b.getAttribute("aria-expanded") === "true";
  const toggleMenu = (on) => {
    set(burger, on);
    menu.classList.toggle("open", on);
  };
  burger.addEventListener("click", () => toggleMenu(!isOpen(burger)));
  drop.addEventListener("click", () => set(drop, !isOpen(drop)));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".drop")) set(drop, false);
    if (!e.target.closest(".top") || e.target.closest("#menu a")) toggleMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (isOpen(drop)) {
      set(drop, false);
      drop.focus();
    } else if (isOpen(burger)) {
      toggleMenu(false);
      burger.focus();
    }
  });
  $(".top").addEventListener("focusout", (e) => {
    if (!e.relatedTarget) return;
    if (!e.relatedTarget.closest(".drop")) set(drop, false);
    if (!e.relatedTarget.closest(".top")) toggleMenu(false);
  });

  // ---------- zgoda: do czasu decyzji nic nie jest zapisane ----------
  const VERSION = 1; // zmień, gdy dojdzie nowy rodzaj zapisu: wtedy pytamy jeszcze raz
  const YEAR = 365 * 24 * 3600 * 1000;
  const note = $(".cookies");
  const comfort = $("[name=comfort]", note);
  const more = $(".ck-more", note);
  const memory = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* tryb prywatny */ } },
    drop: (k) => { try { localStorage.removeItem(k); } catch { /* tryb prywatny */ } },
  };
  const lang = document.documentElement.lang;
  const readConsent = () => {
    try {
      const c = JSON.parse(memory.get("consent"));
      return c?.v === VERSION && Date.now() - Date.parse(c.at) < YEAR ? c : null;
    } catch {
      return null;
    }
  };
  const choosing = (on) => {
    set(more, on);
    $("#ck-choose").hidden = !on;
  };
  memory.drop("cookies-note"); // z poprzedniej wersji strony
  let consent = readConsent();
  if (!consent) {
    memory.drop("consent");
    memory.drop("lang");
    note.hidden = false;
  }
  let opener = null;
  const decide = (yes) => {
    consent = { v: VERSION, at: new Date().toISOString(), comfort: yes };
    memory.set("consent", JSON.stringify(consent));
    if (yes) memory.set("lang", lang);
    else memory.drop("lang");
    note.hidden = true;
    opener?.focus();
  };
  more.addEventListener("click", () => choosing(!isOpen(more)));
  note.addEventListener("click", (e) => {
    const what = e.target.closest("[data-consent]")?.dataset.consent;
    if (what) decide(what === "all" || (what === "save" && comfort.checked));
  });
  for (const b of document.querySelectorAll(".ck-open"))
    b.addEventListener("click", () => {
      opener = b;
      comfort.checked = !!consent?.comfort;
      choosing(true);
      note.hidden = false;
      $("h2", note).focus();
    });
  for (const f of document.querySelectorAll(".flags a")) f.addEventListener("click", () => consent?.comfort && memory.set("lang", f.lang));
  // Kto wchodzi z zewnątrz na stronę główną, dostaje ją w swoim języku.
  const saved = consent?.comfort && memory.get("lang");
  if ($(".hero") && saved && saved !== lang && !document.referrer.startsWith(location.origin)) {
    const there = [...document.querySelectorAll(".flags a")].find((f) => f.lang === saved);
    if (there) return location.replace(there.href);
  }

  // ---------- pomysły: gotowa wiadomość w poczcie piszącego ----------
  const idea = $(".idea");
  if (idea) {
    const box = idea.elements.text;
    const say = (t) => ($("#idea-say").textContent = t);
    const ready = () => {
      const ok = box.value.trim().length >= 10;
      box.setAttribute("aria-invalid", String(!ok));
      if (ok) return true;
      say(idea.dataset.short);
      box.focus();
      return false;
    };
    idea.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!ready()) return;
      const to = $('a[href^="mailto:"]', idea).href;
      location.href = `${to}?subject=${encodeURIComponent(`${idea.dataset.subject}: ${idea.elements.kind.value}`)}&body=${encodeURIComponent(box.value.trim().replace(/\r?\n/g, "\r\n"))}`;
      say(idea.dataset.opened);
    });
    $("[data-copy]", idea).addEventListener("click", async () => {
      if (!ready()) return;
      const text = `${idea.dataset.subject}: ${idea.elements.kind.value}\n\n${box.value.trim()}`;
      await navigator.clipboard.writeText(text).then(() => say(idea.dataset.copied), () => box.select());
    });
  }

  // ---------- przewijanie: cień pod menu, strzałka do góry, głębia sceny ----------
  const hero = $(".hero");
  const layers = hero ? [...hero.querySelectorAll("[data-speed]")] : [];
  let queued = false;
  const paint = () => {
    queued = false;
    const y = scrollY;
    document.documentElement.classList.toggle("scrolled", y > 8);
    document.documentElement.classList.toggle("far-down", y > innerHeight * 0.8);
    if (!hero || calm.matches || y > hero.offsetHeight) return;
    for (const l of layers) l.style.translate = `0 ${(y * l.dataset.speed).toFixed(1)}px`;
    hero.style.setProperty("--y", y.toFixed(0));
  };
  const queue = () => {
    if (!queued) requestAnimationFrame(paint);
    queued = true;
  };
  addEventListener("scroll", queue, { passive: true });
  paint();
  if (!hero) return;

  // Okna i wzgórza drgają lekko za myszą, im bliżej, tym mocniej.
  if (matchMedia("(hover: hover)").matches)
    hero.addEventListener("pointermove", (e) => {
      if (calm.matches) return;
      hero.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3));
      hero.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3));
    });

  // ---------- slajdy ----------
  const slides = [...hero.querySelectorAll(".slide")];
  const dots = [...hero.querySelectorAll("[data-slide]")];
  const live = $(".slides", hero);
  const play = $(".play", hero);
  const EVERY = 7000;
  let at = 0;
  let timer = 0;
  let playing = !calm.matches;
  $(".controls", hero).hidden = false;

  function show(i, byHand) {
    const next = (i + slides.length) % slides.length;
    hero.style.setProperty("--dir", i < at ? -1 : 1);
    at = next;
    live.setAttribute("aria-live", byHand ? "polite" : "off");
    slides.forEach((s, n) => (s.hidden = n !== at));
    // Główny nagłówek strony jest zawsze na widocznym slajdzie.
    slides.forEach((s, n) => {
      const h = $("h1, h2", s);
      h.setAttribute("role", "heading");
      h.setAttribute("aria-level", n === at ? 1 : 2);
    });
    dots.forEach((d, n) => (n === at ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")));
    hero.dataset.time = at;
  }
  function run() {
    clearInterval(timer);
    timer = playing ? setInterval(() => {
      // Nic nie ucieka spod myszy, spod klawiatury ani w karcie, na którą nikt nie patrzy.
      if (!document.hidden && !live.matches(":hover") && !hero.contains(document.activeElement) && scrollY < hero.offsetHeight / 2) show(at + 1);
    }, EVERY) : 0;
    hero.dataset.playing = playing;
    play.setAttribute("aria-label", playing ? play.dataset.pause : play.dataset.play);
  }
  const pick = (i) => {
    playing = false; // kto sam wybiera slajd, ten chce go obejrzeć
    show(i, true);
    run();
  };
  hero.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b === play) {
      playing = !playing;
      if (playing) b.blur();
      run();
    } else if (b.dataset.go) pick(at + Number(b.dataset.go));
    else if (b.dataset.slide) pick(Number(b.dataset.slide));
  });
  hero.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) pick(at + step);
  });
  // Przesuwanie palcem.
  let from = null;
  live.addEventListener("touchstart", (e) => (from = [e.touches[0].clientX, e.touches[0].clientY]), { passive: true });
  live.addEventListener("touchend", (e) => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from[0];
    const dy = e.changedTouches[0].clientY - from[1];
    from = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) pick(at + (dx < 0 ? 1 : -1));
  }, { passive: true });
  calm.addEventListener("change", () => {
    playing = playing && !calm.matches;
    run();
  });
  run();
})();
