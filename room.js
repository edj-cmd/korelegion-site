/* Kore TV: the lamp goes down, the screen comes on and its light fills the room. Then favorites, the guide, today's games, full picture.
   Every channel, show, team and score in here is made up */
import { mix, sm, run } from "./stage.js";
import { match } from "./game.js";

const SHOWS = [["Night Street", "hero", "#3d6fb8"], ["Eye of the Storm", "storm", "#2f8fa8"], ["Liftoff", "lift", "#6a86b8"], ["Glass", "glass", "#2a5cff"], ["Level", "level", "#d98a45"], ["Four Rotors", "top", "#7f93b5"]], L = SHOWS.length;
const GUIDE = [["Porchlight", ["Night Street", 1.3], ["Glass", 1.7]], ["Halfcourt", ["Herons at Foxes", 2.1], ["Postgame", .9]], ["Low Tide", ["Eye of the Storm", .9], ["The Long Pier", 1.2], ["Tide", .9]], ["Sobremesa", ["La Cocina de Inés", 1.1], ["Noche Larga", 1.9]], ["Night Desk", ["Tonight", .6], ["Weather", .6], ["The Late Hour", 1.8]], ["Big Engine", ["Four Rotors", 1.6], ["Garage Finds", 1.4]]];
const GAMES = [["Live", "Harbor City", "Northgate", 2, 1, "Halfcourt", 1], ["Live", "Herons", "Foxes", 98, 96, "Porchlight", 1], ["8:30", "Ironwood", "Bay Kings", "", "", "Big Engine", 1], ["9:00", "Los Faros", "San Telmo", "", "", "Sobremesa", 1], ["9:15", "Copper Hill", "Lakeside", "", "", "Not on your channels", 0]];
const SCREEN = { l: 34.57, t: 28.95, w: 30.77, h: 30.78 }; // where the TV is in the renders, in %

export const start = async (el, opt) => {
  const pic = s => `background-image:url(img/tv-${s[1]}.webp)`;
  el.innerHTML = `<div class="den"><img src="img/room-night.webp" alt=""><img class="lit" src="img/room-lamp.webp" alt=""><div class="wash"></div><div class="screen" style="left:${SCREEN.l}%;top:${SCREEN.t}%;width:${SCREEN.w}%;height:${SCREEN.h}%"><div class="pics">${SHOWS.map(s => `<i class="pic" style="${pic(s)}"></i>`).join("")}<canvas class="game"></canvas></div><div class="shade"></div>
    <div class="tvrail"><img src="img/icon-tv.svg" alt=""><b></b><b></b><b></b><b></b></div><div class="top"><em>Favorites</em><em>Channels</em><em>Sports</em><span>8:12</span></div><div class="ttl"><strong></strong><span>Playing now</span></div>
    <div class="tiles">${[...SHOWS, ...SHOWS, ...SHOWS].map(s => `<u style="${pic(s)}"></u>`).join("")}</div><div class="ring"></div>
    <div class="guide"><p><span>8:00</span><span>8:30</span><span>9:00</span></p>${GUIDE.map(c => `<div><b>${c[0]}</b>${c.slice(1).map(s => `<i style="flex:${s[1]}">${s[0]}</i>`).join("")}</div>`).join("")}<s></s></div>
    <div class="games"><p>Today's games</p>${GAMES.map(g => `<div${g[6] ? "" : ' class="no"'}><em>${g[0]}</em><b>${g[1]}<u>${g[3]}</u></b><b>${g[2]}<u>${g[4]}</u></b><i>${g[5]}</i><q></q></div>`).join("")}</div>
    <div class="score"><b>Harbor City</b><u>2</u><u>1</u><b>Northgate</b><i>71:20</i></div><div class="bar"><strong></strong><q></q></div></div></div>`;
  const $ = s => el.querySelector(s), all = s => [...el.querySelectorAll(s)], den = $(".den"), lit = $(".lit"), wash = $(".wash"), scr = $(".screen"), pics = all(".pic"), row = $(".tiles"), us = [...row.children], name = $(".ttl strong"), tabs = all(".top em"), side = all(".tvrail b"), rows = all(".guide>div"), games = all(".games>div"), clock = $(".score i"), play = match($(".game"));
  let now = -1, view = ""; await Promise.all(all(".den>img").map(i => i.decode?.().catch(() => {}))); el.classList.add("live"); $(".bar strong").textContent = "Harbor City at Northgate";
  return run(el, (b, t, dt, quiet) => {
    const W = el.clientWidth, H = el.clientHeight, tall = W / H < .85, on = sm(.45, .8, b), v = b > 3.5 ? "full" : b > 2.5 ? "sports" : b > 1.5 ? "list" : "", D = den.offsetWidth;
    const fit = (tall ? W * 1.0 : W * .50) / (D * SCREEN.w / 100), far = tall ? .62 : 1.27, z = mix(far, Math.max(far, fit), sm(1.1, 2, b)) * mix(1, tall ? 1.0 : 1.22, sm(3.45, 4, b)) + .006 * Math.sin(t * .4) * (1 - sm(1.4, 1.8, b));
    const cy = (SCREEN.t + SCREEN.h / 2) / 100 * D * 9 / 16, X = tall ? W / 2 : W * mix(.62, .70, sm(1, 2, b)), Y = H * (tall ? .33 : .46);
    den.style.transformOrigin = `50% ${(SCREEN.t + SCREEN.h / 2)}%`; den.style.left = `${X - D / 2}px`; den.style.top = `${Y - cy}px`; den.style.transform = `scale(${z.toFixed(4)})`;
    lit.style.opacity = 1 - sm(.15, .7, b); wash.style.opacity = on * (.92 + .05 * Math.sin(t * 7) * Math.sin(t * 2.3)); scr.style.opacity = on;
    if (v !== view) { scr.classList.remove("full", "list", "sports"); if (v) scr.classList.add(v); view = v; now = -1; const n = v === "list" ? 1 : v ? 2 : 0; tabs.forEach((e, i) => e.toggleAttribute("data-on", i === n)); side.forEach((e, i) => e.toggleAttribute("data-on", i === n)); }
    /* favorites, one press at a time; then down the guide; then down the games */
    const k = v ? (v === "list" ? Math.floor(t / 1.1) % GUIDE.length : v === "sports" ? Math.floor(t / 1.5) % 4 : 0) : Math.floor(t / 1.6) % L;
    if (k !== now) { now = k; const p = v ? [0, 1, 1, 4, 3, 5][k] : k; pics.forEach((n, i) => n.toggleAttribute("data-on", i === p)); el.style.setProperty("--hue", v === "full" || v === "sports" ? "#3f9a78" : SHOWS[p][2]); if (!v) { us.forEach((u, i) => u.toggleAttribute("data-on", i === k)); row.style.transform = `translateX(${-k * 19.6}cqw)`; name.textContent = SHOWS[k][0]; } rows.forEach((n, i) => n.toggleAttribute("data-on", v === "list" && i === k)); games.forEach((n, i) => n.toggleAttribute("data-on", v === "sports" && i === k)); }
    if (b > 2.2 && !quiet) { play(t, dt); const s = 4280 + Math.floor(t); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  }, opt);
};
