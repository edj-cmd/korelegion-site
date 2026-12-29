/* Kore Zero: a storm comes in over Florida, the lights go out city by city, and the phone in front of you keeps working */
import { clamp, mix, sm, near, run } from "./stage.js";

const bars = `<span class="sig"><i></i><i></i><i></i><i></i></span>`;
const HTML = `<div class="sky"><img class="map" src="img/map.webp" alt=""><img class="map off" src="img/map.webp" alt=""><img class="eye" src="img/storm.webp" alt=""></div>
<div class="handset"><div class="face"><div class="st"><b>9:41</b><em>No service</em>${bars}<u></u></div>
<div class="v v-radar"><div class="mini"><img src="img/map-s.webp" alt=""><img class="eye" src="img/storm.webp" alt=""><s></s></div><h5>Storm offshore</h5><p>Getting closer. Two days out.</p><div class="chips"><i>Radar</i><i>Storms</i><i>Fires</i><i>Cameras</i></div></div>
<div class="v v-stock"><small>Your home lasts</small><h4><span>0</span> days</h4><ul><li>Water<i style="--w:.60"></i><b>9 days</b></li><li>Food<i style="--w:.80"></i><b>12 days</b></li><li>Medicine<i style="--w:1"></i><b>30 days</b></li><li class="low">Batteries<i style="--w:.16"></i><b>2 days</b></li></ul><p class="tip2">Add batteries first.</p></div>
<div class="v v-card"><small>Hurricane, step 3 of 7</small><h4>Go to an inside room.</h4><p>Lowest floor, no windows. Bring the radio, the water and the shoes.</p><ol><li class="ok">Charge everything</li><li class="ok">Fill the tub</li><li class="now">Go to an inside room</li><li>Stay until it's fully passed</li></ol><div class="done">Done, next step</div></div>
<div class="v v-ask"><small>Ask Kore, on this phone</small><p class="me">Power's out. How long is the fridge good?</p><p class="it">About 4 hours if you keep the door shut. A full freezer holds about 48.</p><p class="me">And our water?</p><p class="it">9 days for the four of you. You counted it on Tuesday.</p></div>
<div class="v v-map"><div class="mini"><img src="img/map-s.webp" alt=""><svg viewBox="0 0 100 100"><path d="M30 82C34 66 26 60 40 50S58 40 62 22"/><circle cx="30" cy="82" r="3.4"/><circle class="to" cx="62" cy="22" r="4.4"/></svg></div><h5>Shelter, 11 miles</h5><p>Saved on this phone</p></div>
</div></div>`;

export const start = async (el, opt) => {
  el.innerHTML = HTML; const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
  const eye = $(".sky .eye"), off = $(".off"), hs = $(".handset"), st = $(".st"), num = $(".v-stock h4 span"), sig = $$(".sig i"), path = $(".v-map path"), v = Object.fromEntries(["radar", "stock", "card", "ask", "map"].map(k => [k, $(".v-" + k)])), asks = $$(".v-ask p"), tick = $$(".v-stock li i"), scan = $(".v-radar s");
  el.classList.add("live");
  return run(el, (b, t) => {
    const come = sm(.2, 3.2, b), away = sm(5.4, 7, b), out = sm(2.7, 3.25, b) * (1 - sm(6.55, 7, b));
    eye.style.transform = `translate(${mix(34, -30, come) - 30 * away}%,${mix(4, 8, come) - 26 * away}%) scale(${mix(.8, 1.35, come).toFixed(3)}) rotate(${(-t * 5 - b * 40).toFixed(2)}deg)`; eye.style.opacity = mix(.85, 1, come) * (1 - .8 * away);
    off.style.setProperty("--out", (out * 130).toFixed(2) + "%"); el.style.setProperty("--dark", out.toFixed(3));
    hs.style.transform = `translateY(${mix(26, 0, sm(-.1, .5, b + t * .6)).toFixed(1)}px) rotate(${(1.1 * Math.sin(t * .5)).toFixed(2)}deg)`;
    const drop = clamp((b - 2.55) * 7, 0, 4) * (b < 6.7 ? 1 : 0); sig.forEach((n, i) => n.style.opacity = 3 - i >= drop ? 1 : .2); st.classList.toggle("none", drop >= 4);
    const on = { radar: 1 - sm(1.4, 1.62, b), stock: sm(1.4, 1.62, b) * (1 - sm(3.4, 3.62, b)), card: sm(3.4, 3.62, b) * (1 - sm(4.4, 4.62, b)), ask: sm(4.4, 4.62, b) * (1 - sm(5.4, 5.62, b)), map: sm(5.4, 5.62, b) };
    for (const k in v) { v[k].style.opacity = on[k].toFixed(3); v[k].style.transform = `translateX(${((1 - on[k]) * 14).toFixed(1)}%)`; v[k].style.visibility = on[k] > .01 ? "" : "hidden"; }
    const fill = sm(1.55, 2.0, b); num.textContent = Math.round(9 * fill); tick.forEach(n => n.style.setProperty("--f", fill.toFixed(3)));
    scan.style.transform = `rotate(${(t * 70) % 360}deg)`;
    const u = near(b, 5, .4, .2) ? clamp((b - 4.6) / .5) : 1; asks.forEach((n, i) => n.style.opacity = b > 5.2 ? 1 : sm(i * .22, i * .22 + .2, u));
    path.style.strokeDashoffset = 100 - 100 * sm(5.6, 6.2, b);
  }, opt);
};
