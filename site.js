{
  // Put the public contact address here and it shows up in the footer. Blank keeps it hidden.
  const CONTACT = "";

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const pages = { home: "Kore Ventures", robotics: "Kore Robotics", software: "Kore software", "kore-legion": "Kore Legion", "kore-zero": "Kore Zero", "kore-ai": "Kore AI", "kore-tv": "Kore TV", "kore-remote": "Kore Remote", dynasty: "Kore Dynasty", about: "About Kore Ventures" };
  const also = { "kore-si": "kore-ai" }; // other names for a page
  const where = () => { const h = location.hash.slice(1), id = also[h] || h; return pages[id] ? id : "home"; };
  const root = document.documentElement, head = $("header"), menu = $("#menu"), menuBtn = $(".menu-btn"), hero = $("#hero");

  if (CONTACT) { const m = $("#mail"); m.href = "mailto:" + CONTACT; m.textContent = CONTACT; m.hidden = false; }

  /* The phone's menu: every page, one tap away */
  const setMenu = on => { if (menu.hidden === !on) return; menu.hidden = !on; menuBtn.setAttribute("aria-expanded", on); root.style.overflow = on ? "hidden" : ""; if (on) head.classList.remove("away"); };
  menuBtn.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* ---------- 3D that belongs to one page is built when that page opens and handed back when it closes,
     so a phone is only ever holding the scene it's looking at ---------- */
  const fresh = cv => { const n = cv.cloneNode(false); n.classList.remove("live"); cv.replaceWith(n); return n; }; // a canvas can't be reused once its 3D is released

  /* Home: the drone wakes up (wake.js). Until it's ready the page shows its own ring of light; if it can't run, the photo */
  let waker = null, wakeTried = false, wakeSeen = false;
  const heroFlat = () => {
    hero.classList.add("flat", "said"); hero.classList.remove("live"); waker = null;
    for (const n of $$("[data-srcset]", hero)) n.srcset = n.dataset.srcset; for (const n of $$("[data-src]", hero)) n.src = n.dataset.src;
    $(".poster", hero).removeAttribute("aria-hidden"); $("#wake").setAttribute("aria-hidden", "true");
  };
  const rouse = async () => {
    if (!hero.clientHeight) return;
    if (waker) return waker.wake();
    if (wakeTried) return; wakeTried = true; if (calm) return heroFlat();
    try {
      const kit = await import("./live.js"); if (!kit.can()) return heroFlat();
      const m = await import("./wake.js"), api = await m.start($("#wake"), { skip: wakeSeen, fail: () => { fresh($("#wake")); heroFlat(); } });
      wakeSeen = true; waker = api; if (!hero.clientHeight) restHero(); else later();
    } catch (e) { console.warn("Opening:", e); heroFlat(); }
  };
  const restHero = () => { if (!waker) return; waker.free(); waker = null; wakeTried = false; fresh($("#wake")); };
  /* once the opening has played, quietly fetch what the Robotics page will ask for */
  let fetched = false;
  const later = () => {
    if (fetched || navigator.connection?.saveData) return; fetched = true;
    const idle = window.requestIdleCallback || (f => setTimeout(f, 300));
    setTimeout(() => idle(async () => { try { const kit = await import("./live.js"); for (const n of ["person", "car", "pack"]) { await kit.fetchModel(n); await new Promise(r => idle(r)); } new Image().src = `img/first-world-${matchMedia("(max-width: 760px)").matches ? "tall" : "wide"}.webp`; } catch {} }), 6500);
  };

  /* Kore Dynasty's rings: a picture until the browser draws them live */
  const rings = $$("[data-live]"); let ringsUp = false;
  const spinUp = async box => {
    if (calm || box.dataset.off || !box.clientHeight) return;
    try { const kit = await import("./live.js"); if (kit.can()) { ringsUp = true; return await kit.show(box, box.dataset.live, () => { box.dataset.off = 1; }); } } catch (e) { console.warn("Rings:", e); }
    box.dataset.off = 1;
  };
  for (const b of rings) new IntersectionObserver(e => { if (e[0].isIntersecting) spinUp(b); }, { rootMargin: "400px" }).observe(b);
  /* Kore AI's face: the app's own head. Built as you get near it, drawn only while it's on screen, and with motion turned off it holds
     one still frame. Without 3D a picture of it stands in */
  const holo = $(".holo"), saying = { listening: "Listening", thinking: "Thinking", speaking: "Speaking" }; let face = null, facing = false, faced = false;
  const faceUp = () => import("./face.js").then(m => m.start($("canvas", holo), { still: calm, said: s => { holo.dataset.say = calm ? "listening" : s; $(".chip b", holo).textContent = saying[s]; } })).catch(e => { if (e.message !== "no 3D") console.warn("Face:", e); $("img", holo).hidden = false; return null; });
  const faceDown = () => { const f = face; face = null; faced = false; fresh($("canvas", holo)); f?.then(f => f?.free()); }; // a new canvas at once, so coming straight back never meets the old one
  const faceSet = async () => { if (facing) face ??= faceUp(); const f = await face; if (!f) return; facing ? f.wake() : f.sleep(); if (faced) f.reveal(); };
  if (holo) { new IntersectionObserver(e => { facing = e[0].isIntersecting; faceSet(); }, { rootMargin: "160px" }).observe(holo);
    new IntersectionObserver(e => { if (e[0].isIntersecting) { faced = true; faceSet(); } }, { threshold: .3 }).observe($(".booth", holo)); } // it prints itself in once it's properly in view

  /* The rides: scrolling walks you through one live scene per page. Each caption is a beat; the scene rests on it
     for a moment, then glides to the next. If a scene can't run, the same captions read as an ordinary page */
  const files = { world: "./world.js", legion: "./legion.js", zero: "./zero.js", brain: "./brain.js", room: "./room.js", link: "./link.js", trade: "./trade.js" };
  const linger = x => { const i = Math.floor(x), f = x - i, e = f * f * f * (f * (6 * f - 15) + 10); return i + .35 * f + .65 * e; };
  const two = n => String(n).padStart(2, "0");
  const rides = $$(".ride").map(el => {
    const says = $$(".says > li", el), last = says.length - 1, name = el.dataset.ride, memo = says.map(() => ({ o: -1, y: "" }));
    /* where you are: a tick for every beat down the side, and a count in the corner */
    const rail = document.createElement("div"), count = document.createElement("div"); rail.className = "rail"; count.className = "count"; rail.setAttribute("aria-hidden", "true"); count.setAttribute("aria-hidden", "true");
    rail.innerHTML = says.map(() => "<i></i>").join(""); count.innerHTML = `<b>01</b><u></u><span>${two(last + 1)}</span>`; $(".stage", el).append(rail, count);
    const ticks = [...rail.children], num = count.firstChild; let at = -1, fill = "", scene = null, tried = false;
    const goal = () => { const r = el.getBoundingClientRect(); return linger(clamp(-r.top / (r.height - innerHeight)) * (last + .55)); };
    const flat = () => { el.classList.add("still"); el.classList.remove("on", "wait"); const s = scene; scene = el.scene = null; try { s?.free?.(); } catch {} };
    const said = b => {
      for (let i = 0; i <= last; i++) {
        const d = b - i, end = i === last && d > 0, o = end ? 1 : clamp(1 - (Math.abs(d) - .26) / .2), m = memo[i], n = says[i];
        if (o === 0 && m.o === 0) continue;
        const y = end || o === 0 ? "0" : (-d * 46).toFixed(1);
        if (o !== m.o) { n.style.opacity = o.toFixed(3); if (!o !== !m.o || m.o < 0) n.style.visibility = o ? "" : "hidden"; m.o = o; }
        if (y !== m.y) { n.style.transform = `translate3d(0,${y}px,0)`; m.y = y; }
      }
      const i = clamp(Math.round(b), 0, last), f = clamp(b / last).toFixed(3);
      if (i !== at) { at = i; ticks.forEach((t, k) => t.classList.toggle("at", k === i)); num.textContent = two(i + 1); }
      if (f !== fill) count.style.setProperty("--f", fill = f);
    };
    said(0);
    const steer = async () => {
      if (!el.clientHeight) return;
      if (scene) { scene.beat = goal(); scene.wake(); return; }
      if (tried) return; tried = true; if (calm) return flat();
      /* A phone that has never drawn this scene needs a few seconds to get it ready. If it is still not there after half a second, its first
         frame goes on the stage as a picture, and the scene fades in over that. Only where the ride begins, since that is what the picture shows */
      const pic = $(".cover img", el);
      if (pic && goal() < .45) { const got = pic.complete && pic.naturalWidth ? Promise.resolve() : new Promise(f => pic.addEventListener("load", f, { once: true })); setTimeout(() => got.then(() => { if (tried && !scene && !el.classList.contains("still")) el.classList.add("wait"); }), 550); }
      try {
        if (["world", "legion", "brain", "trade"].includes(name) && !(await import("./live.js")).can()) return flat();
        const m = await import(files[name]); el.classList.add("on");
        scene = el.scene = await m.start($(".scene", el), { beat: goal(), fail: flat, said }); el.classList.remove("wait");
        if (!el.clientHeight) return rest(); steer();
      } catch (e) { console.warn("Scene:", e); flat(); }
    };
    /* its page closed: a 3D scene gives its memory back and is rebuilt next time. The lighter ones just sleep */
    const rest = () => { if (!scene?.free) return; scene.free(); scene = el.scene = null; tried = false; el.classList.remove("on", "wait"); fresh($(".scene", el)); };
    return { el, steer, rest };
  });
  const remote = $("[data-remote]"); let hand;
  const drive = () => { if (!remote.closest("section").clientHeight) return; if (hand) return hand.then(h => h.wake()); hand = import("./remote.js").then(m => m.start(remote)); };

  /* ---------- pages: one file, one hash per page ---------- */
  let drifts = [], lits = [], slabs = [];
  const show = first => {
    if (location.hash === "#main") return;
    const id = where();
    $$(".page").forEach(p => p.hidden = p.id !== "p-" + id);
    $$("header nav a").forEach(a => a.hash === "#" + (id.startsWith("kore-") ? "software" : id) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    document.title = pages[id]; setMenu(false); head.classList.remove("away");
    if (!first) { scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }
    for (const r of rides) if (!r.el.clientHeight) r.rest();
    if (!hero.clientHeight) restHero();
    if (ringsUp && !rings.some(b => b.clientHeight)) { ringsUp = false; import("./live.js").then(k => k.drop()); }
    if (face && !holo.clientHeight) faceDown();
    const page = $("#p-" + id); drifts = $$(".drift", page); lits = calm ? [] : $$(".reads", page); slabs = calm ? [] : $$(".slab", page);
    lastY = 0; tick();
  };

  /* ---------- everything that follows the scroll, once a frame: read every position first, then write ---------- */
  const litUp = el => { // one span per word, so a line can light up as you read down to it
    if (el.dataset.words) return; const words = el.textContent.trim().split(/\s+/); el.textContent = "";
    words.forEach((w, i) => { const s = document.createElement("span"); s.className = "w"; s.style.setProperty("--i", i); s.textContent = w; el.append(s, i < words.length - 1 ? " " : ""); });
    el.dataset.words = words.length; el.style.setProperty("--wn", words.length);
  };
  if (!calm) $$(".reads").forEach(litUp);
  let queued = false, lastY = 0;
  const tick = () => {
    queued = false; const y = scrollY, vh = innerHeight;
    for (const r of rides) r.steer(); drive(); rouse();
    head.classList.toggle("on", y > 40);
    if (!calm && Math.abs(y - lastY) > 8) { head.classList.toggle("away", y > lastY && y > 260 && menu.hidden); lastY = y; }
    const a = drifts.map(d => d.parentElement.getBoundingClientRect()), b = lits.map(l => l.getBoundingClientRect()), c = slabs.map(s => s.getBoundingClientRect());
    if (!calm) drifts.forEach((d, i) => { const r = a[i]; if (r.bottom > 0 && r.top < vh && r.height) d.style.transform = `translate3d(0,${((clamp((vh - r.top) / (vh + r.height)) - .5) * -56).toFixed(1)}px,0) scale(1.1)`; });
    lits.forEach((l, i) => { const r = b[i]; if (r.bottom < -80 || r.top > vh + 80) return; const p = clamp((vh * .92 - r.top) / (vh * .5)).toFixed(3); if (l.dataset.p !== p) l.style.setProperty("--p", l.dataset.p = p); });
    slabs.forEach((s, i) => { const card = s.firstElementChild, cover = i < slabs.length - 1 ? clamp(1 - c[i + 1].top / vh) : 0, k = cover.toFixed(3), t = clamp(c[i].top / (vh * .22)).toFixed(2);
      if (card.dataset.k !== k) { card.dataset.k = k; card.style.transform = `scale(${(1 - .055 * cover).toFixed(4)})`; card.style.setProperty("--cover", k); }
      if (card.dataset.t !== t) card.style.setProperty("--tab", card.dataset.t = t); });
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);

  /* Moving between pages: the next page opens out of the spot you tapped, like the drone's eye coming on.
     Tap an app's icon and the icon itself flies across to its place on the app's own page */
  const tap = [innerWidth / 2, 60]; let from = null;
  addEventListener("pointerdown", e => { tap[0] = e.clientX; tap[1] = e.clientY; }, true);
  addEventListener("click", e => { const a = e.target.closest?.('a[href^="#kore-"]'); from = a ? $(".icon", a) : null; }, true);
  let open = where(), fade = null; /* the page change that is fading right now, if there is one */
  addEventListener("hashchange", () => {
    const id = where(), same = id === open; open = id; const icon = from; from = null;
    if (same || calm || !document.startViewTransition || location.hash === "#main") return show(false);
    root.style.setProperty("--tap", `${tap[0]}px ${tap[1]}px`);
    const to = icon && $(".says .icon, .drive .icon", $("#p-" + id));
    if (to) icon.style.viewTransitionName = "app-icon";
    const done = () => { if (to) to.style.viewTransitionName = ""; if (icon) icon.style.viewTransitionName = ""; };
    try { const f = fade = document.startViewTransition(() => { show(false); if (to) { icon.style.viewTransitionName = ""; to.style.viewTransitionName = "app-icon"; } }), over = () => { if (fade === f) fade = null; done(); }; f.finished.then(over, over); } catch { fade = null; done(); show(false); }
  });
  /* While one page fades into the next the browser holds every tap, which is right for the page itself: a second tap can't land on something that wasn't there a moment ago.
     The top bar never moves, though, so a tap on it is never lost. It cuts the fade short and still counts */
  addEventListener("click", e => {
    if (!fade || e.target !== root) return;
    const hit = $$("a, button", head).find(c => { const b = c.getBoundingClientRect(); return b.width > 0 && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; });
    if (!hit || hit.hash && hit.hash.slice(1) === where()) return;
    const f = fade, act = () => hit.click(); f.skipTransition(); f.finished.then(act, act);
  }, true);

  /* Home: point at an app and its world shows through behind the list */
  const five = $(".five");
  if (five && !calm) { $$("li", five).forEach((li, i) => { for (const k of ["pointerenter", "focusin"]) li.addEventListener(k, e => { if (e.pointerType !== "touch") five.dataset.at = i; }); }); for (const k of ["pointerleave", "focusout"]) $("ul", five).addEventListener(k, () => delete five.dataset.at); }

  /* Words settle into place the first time they come on screen */
  if (!calm) {
    const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } }, { threshold: .08, rootMargin: "0px 0px -6% 0px" });
    for (const n of $$("main h1, main h2, .door p, .door .more, .door .tag, .five li, .five .more, .five .tag, .creed3 li, .intro p, .intro ul, .crew li, .seats > *, .kit li, .call, .facecall p, .lineup li, .guards li, .creed .lines p, .creed .fine, .story article, .fields li, .houses li, .say > p, .fineprint, .about .tag")) {
      if (n.closest(".says, .hero, .slab") || n.classList.contains("lit")) continue; n.classList.add("rise"); n.style.setProperty("--n", Math.min(5, [...n.parentElement.children].filter(c => c.matches(".rise")).indexOf(n))); io.observe(n);
    }
  }
  show(true);
}
