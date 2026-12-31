(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ksh = n => "Ksh " + Number(n || 0).toLocaleString("en-KE");
const app = $("#app");
const store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { sessionStorage.removeItem(k); } catch {} }
};
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const todayIso = () => iso(new Date());
const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const dayName = s => s === todayIso() ? "Today" : s === addDays(todayIso(), 1) ? "Tomorrow" : new Date(s + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short" });
const longDate = s => new Date(s + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
const ord = n => n + (["th","st","nd","rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]);
const fullDate = s => { const d = new Date(s + "T12:00:00"); return d.toLocaleDateString("en-GB", { weekday: "short" }) + ", " + ord(d.getDate()) + " " + d.toLocaleDateString("en-GB", { month: "short" }) + " " + d.getFullYear(); };
const kes = n => "KES " + Number(n || 0).toLocaleString("en-KE");
const mins = t => { const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(String(t || "").trim()); if (!m) return 0; let h = Number(m[1]) % 12; if ((m[3] || "").toUpperCase() === "PM") h += 12; return h * 60 + Number(m[2]); };
const ico = {
  pin: c => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><path d="M12 21s7-5.5 7-11a7 7 0 10-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>`,
  cal: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0a9be8" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`
};

const PHOTO = { Mombasa: "mombasa", Nairobi: "nairobi", Kampala: "kampala", Busia: "busia", Malindi: "malindi", Malaba: "malaba" };
const photo = r => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a9be8"/><stop offset="1" stop-color="#0b2a4a"/></linearGradient></defs><rect width="640" height="420" fill="url(#g)"/><circle cx="520" cy="80" r="150" fill="#fff" fill-opacity=".07"/><circle cx="90" cy="380" r="130" fill="#fff" fill-opacity=".06"/><text x="36" y="372" font-family="Arial,sans-serif" font-size="56" font-weight="800" fill="#fff">${String(r.destination).replace(/[<>&"']/g, "")}</text></svg>`);
const logoImg = h => `<img src="/logo.png" alt="Guardian Angel" style="height:${h}px;width:auto;display:block">`;
let cfg = null;
async function routes() {
  if (!cfg) {
    let cached = null; try { cached = JSON.parse(localStorage.getItem("mp_cfg")); } catch {}
    const load = async () => { const r = await fetch("/api/booking-config?light=1"); const d = await r.json(); try { localStorage.setItem("mp_cfg", JSON.stringify(d)); } catch {} return d; };
    if (cached && cached.routes) { cfg = cached; load().then(d => { cfg = d; }).catch(() => {}); } else { cfg = await load(); }
  }
  return (cfg.routes || []).filter(r => r.active !== false);
}

/* ---------- router ---------- */
function go(url, replace) { history[replace ? "replaceState" : "pushState"]({}, "", url); render(); window.scrollTo(0, 0); }
document.addEventListener("click", e => { const a = e.target.closest("a[data-link]"); if (a) { e.preventDefault(); $("#menu").hidden = true; go(a.getAttribute("href")); } });
window.addEventListener("popstate", render);
$("#menu-btn").onclick = () => { const m = $("#menu"); m.hidden = !m.hidden; };
document.addEventListener("click", e => { if (!e.target.closest("#menu,#menu-btn")) $("#menu").hidden = true; });
$("#year").textContent = new Date().getFullYear();
function render() {
  closeSheet();
  const p = location.pathname;
  if (p.startsWith("/booking/")) return viewResults();
  if (p === "/checkout") return viewCheckout();
  return viewHome();
}

/* ---------- home ---------- */
function featured(rs) {
  const wanted = [["Nairobi", "Mombasa"], ["Mombasa", "Nairobi"], ["Nairobi", "Kampala"], ["Mombasa", "Busia"], ["Nairobi", "Malindi"], ["Mombasa", "Malaba"], ["Nairobi", "Busia"], ["Nairobi", "Malaba"]];
  const out = [];
  wanted.forEach(([a, b]) => { const r = rs.find(x => x.origin === a && x.destination === b); if (r) out.push(r); });
  rs.forEach(r => { if (out.length < 6 && !out.includes(r)) out.push(r); });
  return out.slice(0, 6);
}
async function viewHome() {
  document.title = "Guardian Angel – Official Online Bus Booking Website";
  const rs = await routes();
  const saved = store.get("mp_search") || {};
  const origins = [...new Set(rs.map(r => r.origin))].sort();
  const opt = (list, v) => list.map(x => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("");
  const feats = featured(rs);
  app.innerHTML = `
  <section class="hero"><div class="wrap">
    <h1>The Guardian Angel Online</h1>
    <p>Welcome to Guardian Angel Online Booking!</p>
    <p>The Guardian Coach Bus Service provides travelers with genuine comfort they deserve - from the time you book your ticket to the time you board the bus.</p>
  </div></section>
  <div class="wrap"><form class="search" id="search">
    <div class="tabs"><button type="button" class="tab on" data-trip="one">One way</button><button type="button" class="tab" data-trip="round">Round trip</button></div>
    <h2 class="travel">I would like to travel ...</h2>
    <div class="fld"><label>FROM</label><div class="ctl"><input id="from" type="text" placeholder="Enter departure city (e.g. Nairobi)" autocomplete="off" autocapitalize="words" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="from-list"><button type="button" class="ctl-clear" id="from-clear" aria-label="Clear departure city">×</button></div><small class="city-change-note" id="from-change-note" hidden>To change departure city, tap × and enter a new departure city.</small><ul class="sugg" id="from-list" role="listbox" hidden></ul></div>
    <div class="swap-row"><button type="button" class="swap" id="swap" aria-label="Swap">⇄</button></div>
    <div class="fld"><label>TO</label><div class="ctl"><input id="to" type="text" placeholder="Enter destination city (e.g. Busia)" autocomplete="off" autocapitalize="words" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="to-list"><button type="button" class="ctl-clear" id="to-clear" aria-label="Clear destination city">×</button></div><small class="city-change-note" id="to-change-note" hidden>To change destination city, tap × and enter a new destination city.</small><ul class="sugg" id="to-list" role="listbox" hidden></ul></div>
    <div class="fld"><label>ON THIS DATE</label><div class="ctl date-picker-wrap"><input id="date" class="date-native" type="date" required><button type="button" class="date-display" id="date-display" aria-haspopup="dialog" aria-expanded="false"><span class="date-icon">▦</span><span id="date-display-text">Select date</span><span class="date-caret">▾</span></button><div class="guardian-calendar" id="guardian-calendar" role="dialog" aria-label="Choose travel date" hidden><div class="gc-head"><button type="button" id="gc-prev" aria-label="Previous month">‹</button><strong id="gc-month"></strong><button type="button" id="gc-next" aria-label="Next month">›</button></div><div class="gc-week"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div><div class="gc-days" id="gc-days"></div><div class="gc-quick" id="gc-quick"></div></div></div></div>
    <div class="fld" id="retfld" hidden><label>Return</label><div class="ctl"><input id="retdate" type="date"></div></div>
    <button class="btn block search-btn" type="submit"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg> Search Bus</button>
    <div class="feedback" id="feedback" role="status"></div>
    <div class="pay-via">You can pay via <span class="mpesa">M-PESA</span></div>
  </form></div>`;

  const dateEl = $("#date"); dateEl.min = todayIso(); dateEl.value = saved.date && saved.date >= todayIso() ? saved.date : todayIso();
  const dateDisplay = $("#date-display"), dateText = $("#date-display-text"), calendar = $("#guardian-calendar");
  const safeDate = value => { const d = value ? new Date(value+"T12:00:00") : new Date(todayIso()+"T12:00:00"); return Number.isNaN(d.getTime()) ? new Date(todayIso()+"T12:00:00") : d; };
  let calendarMonth = safeDate(dateEl.value); calendarMonth.setDate(1);
  const isoDate = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const dateLabel = v => safeDate(v).toLocaleDateString("en-GB",{weekday:"short",day:"2-digit",month:"short",year:"numeric"});
  const syncDateDisplay = () => { if(!dateEl.value) dateEl.value=todayIso(); dateText.textContent = dateLabel(dateEl.value); };
  const openCalendar = () => { if(!dateEl.value) dateEl.value=todayIso(); calendar.hidden = false; dateDisplay.setAttribute("aria-expanded","true"); calendarMonth = safeDate(dateEl.value); calendarMonth.setDate(1); renderCalendar(); };
  const closeCalendar = () => { calendar.hidden = true; dateDisplay.setAttribute("aria-expanded","false"); };
  const renderCalendar = () => {
    $("#gc-month").textContent = calendarMonth.toLocaleDateString("en-GB",{month:"long",year:"numeric"});
    const days = $("#gc-days"); days.innerHTML = "";
    const first = new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1).getDay();
    const count = new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,0).getDate();
    const today = todayIso();
    if(Number.isNaN(calendarMonth.getTime())) calendarMonth=safeDate(today);
    for(let n=0;n<first;n++){ const blank=document.createElement("span"); blank.className="gc-empty"; days.appendChild(blank); }
    for(let n=1;n<=count;n++){
      const d=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),n), value=isoDate(d), btn=document.createElement("button");
      btn.type="button"; btn.className="gc-day"; btn.textContent=n;
      if(value===dateEl.value) btn.classList.add("selected");
      if(value===today) btn.classList.add("today");
      btn.disabled=value<today; btn.dataset.date=value; days.appendChild(btn);
    }
    $("#gc-prev").disabled = calendarMonth.getFullYear()===new Date(today+"T12:00:00").getFullYear() && calendarMonth.getMonth()===new Date(today+"T12:00:00").getMonth();
    const quick=$("#gc-quick"); quick.innerHTML="";
    const base=new Date(today+"T12:00:00");
    const nextWeekday=w=>{const d=new Date(base);d.setDate(d.getDate()+((w-d.getDay()+7)%7));return d;};
    const choices=[["Today",base],["Tomorrow",new Date(base.getFullYear(),base.getMonth(),base.getDate()+1)],["Friday",nextWeekday(5)],["Saturday",nextWeekday(6)]];
    choices.forEach(([label,d])=>{const btn=document.createElement("button");btn.type="button";btn.className="gc-shortcut"+(isoDate(d)===dateEl.value?" selected":"");btn.textContent=label;btn.dataset.date=isoDate(d);quick.appendChild(btn);});
  };
  dateDisplay.onclick = () => calendar.hidden ? openCalendar() : closeCalendar();
  $("#gc-prev").onclick=()=>{calendarMonth.setMonth(calendarMonth.getMonth()-1);renderCalendar();};
  $("#gc-next").onclick=()=>{calendarMonth.setMonth(calendarMonth.getMonth()+1);renderCalendar();};
  calendar.onclick=e=>{const btn=e.target.closest("[data-date]");if(!btn||btn.disabled)return;dateEl.value=btn.dataset.date;dateEl.dispatchEvent(new Event("change",{bubbles:true}));syncDateDisplay();closeCalendar();};
  dateEl.addEventListener("change",syncDateDisplay); syncDateDisplay();
  document.addEventListener("click",e=>{if(!e.target.closest(".date-picker-wrap"))closeCalendar();});

  const fromEl = $("#from"), toEl = $("#to");
  const destsFor = from => [...new Set(rs.filter(r => !from || r.origin === from).map(r => r.destination))].sort();
  const exact = (list, v) => list.find(x => x.toLowerCase() === String(v || "").trim().toLowerCase()) || "";
  const dtowns = (cfg && cfg.destinations && cfg.destinations.towns) || [];
  const places = [...new Set(rs.flatMap(r => [r.origin, r.destination]).concat(dtowns))].sort();
  const served = (f, t) => !!f && !!t && f !== t && (rs.some(r => r.origin === f && r.destination === t) || (dtowns.includes(f) && dtowns.includes(t)));
  const titleCase = v => String(v).trim().replace(/\s+/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  const resolve = v => exact(places, v);
  // Dropdown: opens on tap with our routes first, then the full destination list; typing filters it.
  const dcoast = new Set(((cfg && cfg.destinations && cfg.destinations.coast) || []).map(x => x.toLowerCase()));
  const region = t => t === "Nairobi" ? "Kenya · Capital" : ["Kampala", "Mbale"].includes(t) ? "Uganda" : dcoast.has(t.toLowerCase()) ? "Kenya · Coast" : "Kenya";
  const combo = (input, listEl, getGroups, onPick, badge, clearBtn, noteEl) => {
    let lastQ = null;
    const hide = () => { listEl.hidden = true; lastQ = null; input.setAttribute("aria-expanded", "false"); };
    const syncClear = () => { const ctl = input.closest(".ctl"); if (ctl) ctl.classList.toggle("has-value", !!input.value.trim()); };
    const pick = v => { input.value = v; hide(); if (noteEl) noteEl.hidden = true; syncClear(); onPick && onPick(v); setTimeout(() => input.blur(), 0); };
    const flat = () => getGroups("").flatMap(g => g.items);
    const show = (forceAll = false, fromTyping = false) => {
      const completed = exact(places, input.value);
      if (completed && !forceAll && !fromTyping) {
        input.value = completed;
        hide();
        if (noteEl) noteEl.hidden = false;
        syncClear();
        return;
      }
      if (noteEl) noteEl.hidden = true;
      const q = forceAll ? "" : input.value.trim().toLowerCase();
      if (completed && fromTyping) {
        input.value = completed;
        hide();
        syncClear();
        onPick && onPick(completed);
        setTimeout(() => input.blur(), 0);
        return;
      }
      if (!forceAll && q.length < 3) { hide(); return; }
      if (!listEl.hidden && q === lastQ) return; lastQ = q;
      const groups = getGroups(q).map(g => ({ title: g.title, items: g.items.filter(x => !q || x.toLowerCase().includes(q)).sort((a, b) => (!q ? 0 : (b.toLowerCase().startsWith(q) - a.toLowerCase().startsWith(q)))).slice(0, 40) })).filter(g => g.items.length);
      listEl.innerHTML = groups.length ? `<li class="hint-li sel">Select city</li>` + groups.map(g => `<li class="grp">${esc(g.title)}</li>` + g.items.map(h => `<li role="option" data-v="${esc(h)}"><span class="ci">${ico.pin("#0a9be8")}</span><span class="cn"><b>${esc(h)}</b><small>${esc(region(h))}</small></span>${badge && badge(h) ? `<span class="tag">${esc(badge(h))}</span>` : ""}</li>`).join("")).join("") : `<li class="hint-li">No matching place. Check the spelling or chat with us.</li>`;
      const ctl = input.closest(".ctl") || input, rect = ctl.getBoundingClientRect();
      listEl.style.bottom = (listEl.parentElement.offsetHeight - ctl.offsetTop + 6) + "px";
      listEl.style.maxHeight = Math.max(150, Math.min(320, rect.top - 24)) + "px";
      listEl.hidden = false; input.setAttribute("aria-expanded", "true"); listEl.scrollTop = 0;
    };
    input.addEventListener("input", () => { syncClear(); show(false, true); });
    input.addEventListener("focus", () => show(false, false));
    input.addEventListener("click", () => { if (listEl.hidden) show(false, false); });
    if (clearBtn) clearBtn.addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation();
      input.value = ""; syncClear(); hide(); if (noteEl) noteEl.hidden = true;
      input.focus(); show(true, false);
    });
    input.addEventListener("blur", () => setTimeout(() => { hide(); const m = exact(flat(), input.value); if (m) input.value = m; syncClear(); }, 150));
    input.addEventListener("keydown", e => { if (e.key === "Enter" && !listEl.hidden) { const f = listEl.querySelector("[data-v]"); if (f) { e.preventDefault(); pick(f.dataset.v); } } });
    listEl.addEventListener("mousedown", e => e.preventDefault());
    listEl.addEventListener("click", e => { const li = e.target.closest("[data-v]"); if (li) pick(li.dataset.v); });
    syncClear();
  };
  const POPULAR = ["Nairobi", "Mombasa", "Malindi", "Kisumu", "Nakuru", "Kampala"];
  const byPopular = list => [...list].sort((a, b) => ((POPULAR.indexOf(a) + 1 || 99) - (POPULAR.indexOf(b) + 1 || 99)) || a.localeCompare(b));
  combo(fromEl, $("#from-list"), () => {
    const ours = byPopular(origins), rest = dtowns.filter(t => !origins.includes(t)).sort();
    return [{ title: "Our routes", items: ours }, { title: "More destinations", items: rest }];
  }, null, null, $("#from-clear"), $("#from-change-note"));
  const toGroups = () => {
    const f = exact(places, fromEl.value);
    const direct = f ? destsFor(f) : [];
    const routeTowns = [...new Set(rs.flatMap(r => [r.origin, r.destination]))].filter(p => p !== f && !direct.includes(p));
    const rest = dtowns.filter(p => p !== f && !direct.includes(p) && !routeTowns.includes(p)).sort();
    const groups = [];
    if (direct.length) groups.push({ title: "Routes from " + f, items: byPopular(direct) });
    groups.push({ title: direct.length ? "Other routes" : "Our routes", items: byPopular(routeTowns) });
    groups.push({ title: "More destinations", items: rest });
    return groups;
  };
  combo(toEl, $("#to-list"), toGroups, null, h => { const f = exact(places, fromEl.value); return f && !served(f, h) ? "Chat to book" : ""; }, $("#to-clear"), $("#to-change-note"));
  fromEl.value = saved.from || ""; toEl.value = saved.to || "";
  fromEl.closest(".ctl").classList.toggle("has-value", !!fromEl.value.trim());
  toEl.closest(".ctl").classList.toggle("has-value", !!toEl.value.trim());
  $("#swap").onclick = () => {
    const a = fromEl.value; fromEl.value = toEl.value; toEl.value = a;
  };
  let round = !!saved.round;
  const retEl = $("#retdate");
  const syncRound = () => {
    $$(".tab").forEach(x => x.classList.toggle("on", (x.dataset.trip === "round") === round));
    $("#retfld").hidden = !round; retEl.required = round; $("#feedback").textContent = "";
    retEl.min = dateEl.value; if (!retEl.value || retEl.value < dateEl.value) retEl.value = saved.ret && saved.ret >= dateEl.value ? saved.ret : addDays(dateEl.value, 1);
  };
  $$(".tab").forEach(t => t.onclick = () => { round = t.dataset.trip === "round"; syncRound(); });
  dateEl.onchange = () => { if (round) { retEl.min = dateEl.value; if (retEl.value < dateEl.value) retEl.value = dateEl.value; } };
  syncRound();
  $("#search").onsubmit = e => {
    e.preventDefault();
    const from = resolve(fromEl.value), to = resolve(toEl.value), date = dateEl.value;
    if (!from || !to) { $("#feedback").textContent = !from ? "Pick the place you are leaving from from the list. Type at least 3 letters." : "Pick the place you are going to from the list. Type at least 3 letters."; return; }
    if (from.toLowerCase() === to.toLowerCase()) { $("#feedback").textContent = "Leaving from and going to cannot be the same place."; return; }
    const ret = retEl.value;
    if (round && (!ret || ret < date)) { $("#feedback").textContent = "Choose a return date on or after your departure date."; return; }
    if (!served(from, to) || (round && !served(to, from))) {
      store.set("mp_enquiry", { from, to, date, round, ret: round ? ret : "", missing: !served(from, to) ? "outbound" : "return" });
      $("#feedback").textContent = "We don't list this trip online yet. Opening live chat so we can book it for you…";
      setTimeout(() => { location.href = "/chat.html"; }, 700);
      return;
    }
    store.del("mp_enquiry");
    fetch("/api/schedules?" + new URLSearchParams({ from, to, date })).then(r => r.json()).then(t => { try { sessionStorage.setItem("mp_s:" + from + "|" + to + "|" + date, JSON.stringify(t)); } catch {} }).catch(() => {});
    store.set("mp_search", { from, to, date, round, ret });
    store.del("mp_out");
    go(`/booking/${date}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}${round ? "&return=" + ret : ""}`);
  };
  renderFooter(rs);
}
function renderFooter(rs) {
  $("#footer-routes").innerHTML = featured(rs).map(r => `<a data-link href="/booking/${todayIso()}?from=${encodeURIComponent(r.origin)}&to=${encodeURIComponent(r.destination)}">${esc(r.origin)} → ${esc(r.destination)}</a>`).join("");
}

/* ---------- results ---------- */
async function viewResults() {
  const date = location.pathname.split("/")[2] || todayIso();
  const q = new URLSearchParams(location.search), from = q.get("from") || "", to = q.get("to") || "";
  if (!from || !to) { go("/", true); return; }
  document.title = `${from} to ${to} bus tickets – Guardian Angel`;
  const isRet = q.get("leg") === "return", retDate = q.get("return") || "";
  const out0 = store.get("mp_out");
  if (isRet && !out0) { go("/", true); return; }
  const minDate = isRet ? out0.trip.date : todayIso();
  const url = d => `/booking/${d}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}${isRet ? "&leg=return" : ""}${retDate ? "&return=" + retDate : ""}`;
  const days = [0, 1, 2, 3].map(i => addDays(date, i));
  app.innerHTML = `
  <section class="hero slim"><div class="wrap"><h1>${esc(from)} to ${esc(to)}</h1><p>${isRet ? "Return bus · " : retDate ? "Outbound bus · " : ""}${esc(fullDate(date))}</p><button class="edit-search" id="edit">Edit search</button></div></section>
  <div class="wrap">
    <div class="datestrip"><button class="arrow" id="prev" ${date <= minDate ? "disabled" : ""}>‹</button>${days.map((d, i) => `<button class="${i === 0 ? "on" : ""}" data-d="${d}">${esc(dayName(d))}<b>${Number(d.slice(8))}</b>${new Date(d + "T12:00:00").toLocaleDateString("en-GB", { month: "short" })}</button>`).join("")}<button class="arrow" id="next">›</button></div>
    <h3 class="res-h"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M3 11h18M7 19v-3M17 19v-3"/><circle cx="7" cy="14" r=".6"/><circle cx="17" cy="14" r=".6"/></svg> Scheduled departure results...</h3>
    <div class="count-row"><span id="count">Searching…</span></div>
    <div class="bus-list" id="buses"></div>
  </div>`;
  $("#edit").onclick = () => go("/");
  if (isRet) $("#edit").textContent = "Change outbound";
  $("#prev").onclick = () => go(url(addDays(date, -1)));
  $("#next").onclick = () => go(url(addDays(date, 1)));
  $$("[data-d]").forEach(b => b.onclick = () => go(url(b.dataset.d)));
  const list = $("#buses");
  const note = store.get("mp_note"); store.del("mp_note");
  const noteHtml = note ? `<div class="note">${esc(note)}</div>` : "";
  const ck = "mp_s:" + from + "|" + to + "|" + date;
  const paintTrips = all => {
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const trips = all.filter(t => date !== todayIso() || mins(t.time) > nowMin).sort((a, b) => mins(a.time) - mins(b.time));
    if (!trips.length && date === todayIso() && all.length) {
      store.set("mp_note", "Today's buses have already left. Showing tomorrow's buses.");
      go(url(addDays(date, 1)), true); return;
    }
    $("#count").textContent = "";
    if (!trips.length) { list.innerHTML = noteHtml + `<div class="info-alert">There are 0 scheduled departures for the selected route departing on the selected date. Please choose a different route or a different date.</div>`; return; }
    list.innerHTML = noteHtml + trips.map(t => { const f = t.tiers || { normal: t.fare_kes }; return `<article class="bus">
    <h3 class="co">Guardian Coach Ltd</h3>
    <div class="dd"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M8 14l3 3 5-6"/></svg> DEPARTURE DATE: ${esc(fullDate(t.date).toUpperCase())}</div>
    <div class="paywith">…pay with <b>M-PESA</b></div>
    <div class="rows">
      <div><span>ROUTE:</span><b>${esc(t.route.origin)} to ${esc(t.route.destination)}</b></div>
      <div><span>BUS TYPE:</span><b>${esc(t.busType || "Luxury")}</b></div>
      <div><span>DEPARTURE:</span><b>${esc(String(t.time).toLowerCase())}</b></div>
      <div><span>AVAILABILITY:</span><b>${t.availableSeats ? t.availableSeats + " Seats available" : "Sold out"}</b></div>
      <div><span>FARE:</span><b>${kes(f.normal)}</b></div>
    </div>
    <button class="btn block book" data-id="${esc(t._id)}" ${t.availableSeats ? "" : "disabled"}>➦ Book Seats</button>
  </article>`; }).join("");
    $$("[data-id]", list).forEach(b => b.onclick = () => openSeats(trips.find(t => t._id === b.dataset.id), null, isRet ? out0.seats.length : 0));
  };
  // show something instantly: last result if we have one, otherwise placeholders
  let cached = null; try { cached = JSON.parse(sessionStorage.getItem(ck)); } catch {}
  if (cached) paintTrips(cached);
  else { $("#count").textContent = "Searching…"; list.innerHTML = noteHtml + '<div class="skel"><i></i><i></i><i></i></div>'.repeat(3); }
  try {
    const r = await fetch("/api/schedules?" + new URLSearchParams({ from, to, date }));
    const fresh = await r.json(); if (!r.ok) throw Error(fresh.error || "Could not load buses.");
    try { sessionStorage.setItem(ck, JSON.stringify(fresh)); } catch {}
    paintTrips(fresh);
  } catch (e) { if (!cached) { $("#count").textContent = ""; list.innerHTML = `<div class="empty"><b>We could not load buses</b>${esc(e.message)}</div>`; } }
}

/* ---------- bottom sheets: seats, boarding & drop-off ---------- */
let sheet = null;
function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } }
function openSheet(html) {
  closeSheet();
  sheet = document.createElement("div"); sheet.className = "sheet-back";
  sheet.innerHTML = `<div class="sheet">${html}</div>`;
  sheet.addEventListener("click", e => { if (e.target === sheet) closeSheet(); });
  document.body.appendChild(sheet);
  return sheet.firstElementChild;
}
function arrDate(t) { return t.arrival && mins(t.arrival) < mins(t.time) ? addDays(t.date, 1) : t.date; }
function tierOf(n) { return "normal"; }
function seatsCost(trip, seats) { const f = trip.tiers || { normal: trip.fare_kes }; return seats.reduce((x, s) => x + (f[tierOf(s)] || f.normal), 0); }
function openSeats(trip, keep, need) {
  need = need || 0;
  const sel = new Set(keep || []);
  const cap = trip.capacity;
  const logo = logoImg(26);
  const el = openSheet(`
    <div class="sheet-head">${logo}<div><h3>${esc(trip.route.origin)} → ${esc(trip.route.destination)}</h3><small>${esc(longDate(trip.date))} · ${esc(trip.time)}${trip.arrival ? " → " + esc(trip.arrival) : ""}</small><small class="ok">${trip.availableSeats} seats remaining</small></div><button class="x" aria-label="Close">×</button></div>
    <div class="sheet-body"><div class="seat-help">Select a seat by tapping on the amber seat buttons. You may select as many seats as you wish (up to 8).</div><div class="bus-map"><div class="bus-top"><span class="door">Door</span><b class="drv">DRIVER</b></div><div id="grid"></div></div>
      <div class="legend"><span><i></i>Available</span><span><i class="m"></i>Your seat</span><span><i class="t"></i>Booked</span></div>
      <p class="hint" style="text-align:center;margin-top:12px">${(() => { const f = trip.tiers || { normal: trip.fare_kes }; return `Normal ${ksh(f.normal)}${f.business ? ` · Business ${ksh(f.business)} · VIP ${ksh(f.vip)}` : ""}`; })()} · ${need ? `choose exactly ${need} seat${need > 1 ? "s" : ""} to match your outbound trip` : "choose up to 8 seats"}</p></div>
    <div class="sheet-foot"><div><small id="cnt"></small><b id="tot"></b></div><button class="btn" id="go">Continue</button></div>`);
  $$(".x", el).forEach(x => { if (x.id !== "bk") x.onclick = closeSheet; });
  // Guardian coach: 12 rows of 2 + 2 seats either side of the aisle; the back row has a fifth seat (49) in the aisle.
  const layout = [];
  for (let r = 1; r <= 12; r++) layout.push([4 * r - 1, 4 * r, r === 12 ? 49 : "aisle", 4 * r - 2, 4 * r - 3]);
  const draw = () => {
    let h = "";
    for (const row of layout) {
      h += '<div class="srow">';
      for (const n of row) {
        if (n === "aisle") { h += '<span class="aisle"></span>'; continue; }
        if (n === null) { h += '<span class="seat ghost"></span>'; continue; }
        const s = String(n), taken = trip.takenSeats.includes(s);
        h += `<button type="button" class="seat ${taken ? "taken" : sel.has(s) ? "mine" : tierOf(s) !== "normal" ? tierOf(s) : ""}" data-s="${s}" ${taken ? "disabled" : ""}>${s}</button>`;
      }
      h += "</div>";
    }
    $("#grid", el).innerHTML = h;
    $("#cnt", el).textContent = `${sel.size} seat(s) selected`;
    $("#tot", el).textContent = ksh(seatsCost(trip, [...sel]));
    const go = $("#go", el); go.disabled = need ? sel.size !== need : !sel.size; go.textContent = need && sel.size !== need ? `Select ${need} seat${need > 1 ? "s" : ""} (${sel.size}/${need})` : sel.size ? `Continue with ${sel.size} seat${sel.size > 1 ? "s" : ""}` : "Select seats to continue";
    $$("[data-s]", el).forEach(b => b.onclick = () => { const s = b.dataset.s; if (sel.has(s)) sel.delete(s); else if (sel.size < (need || 8)) sel.add(s); draw(); });
  };
  draw();
  $("#go", el).onclick = () => openPoints(trip, [...sel], need);
}
function openPoints(trip, seats, need) {
  let boarding = "", drop = "";
  const o = trip.route.origin, d = trip.route.destination;
  const el = openSheet(`
    <div class="sheet-head"><button class="x" id="bk" style="margin:0" aria-label="Back">←</button><div><h3 id="points-heading">Choose boarding point</h3><small>${seats.length} seat${seats.length > 1 ? "s" : ""} · ${esc(seats.join(", "))}</small></div><button class="x" aria-label="Close">×</button></div>
    <div class="sheet-body points-body">
      <div class="points-intro"><b id="points-intro-title">Where would you like to board?</b><small id="points-intro-help">Select your boarding location to continue.</small></div>
      <section class="point-section" id="boarding-section">
        <div class="pt-title"><b>1</b><span>Boarding point</span><small>Choose where you will get on</small></div>
        <div class="point-grid" id="bp"></div>
      </section>
      <section class="point-section drop-section" id="dropping-section" hidden>
        <div class="pt-title"><b class="r">2</b><span>Dropping point</span><small>Choose where you will get off</small></div>
        <div class="point-grid" id="dp"></div>
        <button type="button" class="points-back" id="back-boarding">← Change boarding point</button>
      </section>
      <div class="note">Please arrive at your boarding point at least 30 minutes before departure.</div>
    </div>
    <div class="sheet-foot"><div><small>Total (${seats.length} seat${seats.length > 1 ? "s" : ""})</small><b>${ksh(seatsCost(trip, seats))}</b></div><button class="btn" id="cont" disabled>Select a boarding point</button></div>`);
  let pointStep = "boarding";
  const ptBtn = (k, name, tm, red) => `<button type="button" class="pt" data-k="${k}" data-v="${esc(name)}" aria-pressed="false"><span class="dot"></span><span class="pt-copy"><b>${esc(name)}</b><small>${k === "b" ? "Boarding location" : "Dropping location"}</small></span>${tm ? `<span class="tm"${red ? ' style="color:var(--red)"' : ""}>${red ? "Arrival " : "Departs "}${esc(tm)}</span>` : ""}<span class="pt-check" aria-hidden="true">✓</span></button>`;
  const bps = trip.boardPoints && trip.boardPoints.length ? trip.boardPoints : [o + " Office", o + " Stage"];
  const dps = trip.dropPoints && trip.dropPoints.length ? trip.dropPoints : [d + " Office", d + " Stage"];
  $("#bp", el).innerHTML = bps.map(n => ptBtn("b", n, trip.time, false)).join("");
  $("#dp", el).innerHTML = dps.map(n => ptBtn("d", n, trip.arrival, true)).join("");
  const showDrop = () => {
    pointStep = "dropping";
    $("#boarding-section", el).hidden = true;
    $("#dropping-section", el).hidden = false;
    $("#points-heading", el).textContent = "Choose dropping point";
    $("#points-intro-title", el).textContent = "Where would you like to get off?";
    $("#points-intro-help", el).textContent = "Now select your dropping location.";
    const c = $("#cont", el); c.disabled = true; c.textContent = "Select a dropping point";
  };
  $("#back-boarding", el).onclick = () => {
    pointStep = "boarding";
    $("#dropping-section", el).hidden = true;
    $("#boarding-section", el).hidden = false;
    $("#points-heading", el).textContent = "Choose boarding point";
    $("#points-intro-title", el).textContent = "Where would you like to board?";
    $("#points-intro-help", el).textContent = "Your selected boarding point is saved. You can change it below.";
    const c = $("#cont", el); c.disabled = !boarding; c.textContent = boarding ? "Proceed to choose dropping point →" : "Select a boarding point";
  };
  $$(".x", el).forEach(x => { if (x.id !== "bk") x.onclick = closeSheet; });
  $("#bk", el).onclick = () => openSeats(trip, seats, need);
  $$(".pt", el).forEach(b => b.onclick = () => {
    $$(`.pt[data-k="${b.dataset.k}"]`, el).forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    if (b.dataset.k === "b") {
      boarding = b.dataset.v;
      const c = $("#cont", el); c.disabled = false; c.textContent = "Proceed to choose dropping point →";
    } else {
      drop = b.dataset.v;
      const c = $("#cont", el); c.disabled = false; c.textContent = "Continue to passenger details →";
    }
  });
  $("#cont", el).onclick = () => {
    if (pointStep === "boarding") { if (boarding) showDrop(); return; }
    if (!drop) return;
    const leg = { trip: { _id: trip._id, routeId: trip.route._id, origin: o, destination: d, date: trip.date, time: trip.time, arrival: trip.arrival || "", fare: trip.fare_kes, tiers: trip.tiers }, seats, boarding, drop };
    const q = new URLSearchParams(location.search);
    if (q.get("return") && q.get("leg") !== "return") {
      store.set("mp_out", leg);
      go(`/booking/${q.get("return")}?from=${encodeURIComponent(d)}&to=${encodeURIComponent(o)}&leg=return&return=${q.get("return")}`);
      return;
    }
    const out = q.get("leg") === "return" ? store.get("mp_out") : null;
    store.set("mp_trip", out ? { ...out, ret: leg } : leg);
    store.del("mp_out"); store.del("mp_pax"); store.set("mp_step", "details");
    go("/checkout");
  };
}

/* ---------- checkout ---------- */
const NATIONS = ["Kenyan", "Ugandan", "Tanzanian", "Rwandan", "Burundian", "South Sudanese", "Other"];
const CODES = [["+254", "Kenya"], ["+256", "Uganda"], ["+255", "Tanzania"], ["+250", "Rwanda"]];
function stepsBar(step) {
  const d = step === "pay";
  return `<div class="steps"><div class="s done"><span class="n">✓</span>Seats</div><span class="ln done"></span><div class="s ${d ? "done" : "cur"}"><span class="n">${d ? "✓" : "2"}</span>Passenger details</div><span class="ln ${d ? "done" : ""}"></span><div class="s ${d ? "cur" : ""}"><span class="n">3</span>Payment</div></div>`;
}
function viewCheckout() {
  const T = store.get("mp_trip");
  if (!T) { go("/", true); return; }
  document.title = "Checkout – Guardian Angel";
  const pax = (store.get("mp_pax") || T.seats.map(s => ({ seat: s, done: false }))).map(p => ({ docType: "National ID", nationality: "Kenya", ...p, docType: "National ID", nationality: "Kenya" }));
  let open = Math.max(0, pax.findIndex(p => !p.done));
  let step = store.get("mp_step") || "details";
  const R = T.ret || null;
  const legCost = L => seatsCost({ tiers: L.trip.tiers, fare_kes: L.trip.fare }, L.seats);
  const total = legCost(T) + (R ? legCost(R) : 0);
  const legBox = (tag, L, full) => `<div class="sum-trip"><span class="tag">${tag}</span>
      <div class="sum-row"><b>${esc(L.trip.origin)} → ${esc(L.trip.destination)}</b><span>${esc(longDate(L.trip.date))}</span></div>
      <div class="sum-row"><span>${esc(L.trip.time)}${L.trip.arrival ? " → " + esc(L.trip.arrival) : ""}</span></div>
      ${full ? `<div class="sum-row"><span>Boarding</span><b>${esc(L.boarding.toUpperCase())}</b></div><div class="sum-row"><span>Drop-off</span><b>${esc(L.drop.toUpperCase())}</b></div><div class="sum-row"><span>Seats</span><b>${esc(L.seats.join(", "))}</b></div>` : ""}
      <div class="sum-row"><span>Seat${L.seats.length > 1 ? "s" : ""} × ${L.seats.length}</span><b>${ksh(legCost(L))}</b></div></div>`;
  const save = () => store.set("mp_pax", pax);
  const summary = full => `<div class="card"><h3>${full ? "Booking summary" : "Fare summary"}</h3>
    ${legBox(R ? "OUTBOUND" : "TRIP", T, full)}${R ? legBox("RETURN", R, full) : ""}
    <div class="total"><span>Total payable</span><b>${ksh(total)}</b></div>`;
  const paint = () => {
    if (step === "pay") return paintPay();
    app.innerHTML = `<div class="wrap">${`<button class="back" id="bk">← Back to buses</button>`}${stepsBar("details")}
      <div class="cols"><div>
        <div class="card trip-strip"><div><small style="color:var(--red);font-weight:800">${R ? "OUTBOUND" : "TRIP"}</small><b>${esc(T.trip.origin)} → ${esc(T.trip.destination)}</b><small>${esc(longDate(T.trip.date))} · ${esc(T.trip.time)}${T.trip.arrival ? " → " + esc(T.trip.arrival) : ""}</small></div><span class="pill">${T.seats.length} seat${T.seats.length > 1 ? "s" : ""} · ${esc(T.seats.join(", "))}</span></div>
        <h3 style="margin:16px 2px 10px;font-size:14px">Passenger details</h3>
        <div id="paxlist">${pax.map((p, i) => paxHtml(p, i, i === open)).join("")}</div>
        ${R ? `<div class="card trip-strip"><div><small style="color:var(--red);font-weight:800">RETURN</small><b>${esc(R.trip.origin)} → ${esc(R.trip.destination)}</b><small>${esc(longDate(R.trip.date))} · ${esc(R.trip.time)}</small></div><span class="pill">${R.seats.length} seat${R.seats.length > 1 ? "s" : ""} · ${esc(R.seats.join(", "))}</span></div>` : ""}
        <div class="card pts-card"><div><small>Boarding</small><b>${esc(T.boarding.toUpperCase())}</b><small style="margin-top:8px">Drop-off</small><b>${esc(T.drop.toUpperCase())}</b></div><button class="btn ghost sm" id="editpts">Edit</button></div>
      </div><div>${summary(false)}<button class="btn block" id="topay" ${pax.every(p => p.done) ? "" : "disabled"}>Continue to payment</button><div class="secure">256-bit secured booking</div></div></div></div>`;
    $("#bk").onclick = () => history.back();
    $("#editpts").onclick = () => history.back();
    $("#topay").onclick = () => { step = "pay"; store.set("mp_step", "pay"); paint(); window.scrollTo(0, 0); };
    $$(".pax-h").forEach(h => h.onclick = () => { open = Number(h.dataset.i); paint(); });
    $$(".pax-f").forEach(f => {
      const i = Number(f.dataset.i);
      const sync = () => {
        const wasAllDone = pax.every(x => x.done);
        const v = n => (f.querySelector(`[name="${n}"]`)?.value || "").trim();
        const d = { first:v("first"), last:v("last"), docType:v("docType") || "National ID", docNumber:v("docNumber"), nationality:v("nationality") || "Kenya", code:v("code"), phone:v("phone").replace(/\D/g,"").replace(/^0+/,""), email:v("email") };
        Object.assign(pax[i], d);
        pax[i].done = !!(d.first && d.last && d.docNumber.length >= 5 && d.phone.length >= 8 && d.phone.length <= 12 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email));
        save();
        const head = f.parentElement.querySelector(".pax-h");
        if (head) {
          head.classList.toggle("ok", pax[i].done);
          const pill = head.querySelector(".pill");
          if (pill) { pill.textContent = pax[i].done ? "Complete" : "Action required"; pill.classList.toggle("ok", pax[i].done); pill.classList.toggle("warn", !pax[i].done); }
          const small = head.querySelector("small");
          if (small) small.textContent = (R ? "Outbound seat " + pax[i].seat + " · Return seat " + R.seats[i] : "Seat " + pax[i].seat) + " · Standard" + (pax[i].done ? " · " + pax[i].first + " " + pax[i].last : "");
        }
        const pay = $("#topay");
        const allDone = pax.every(x => x.done);
        if (pay) {
          pay.disabled = !allDone;
          pay.classList.toggle("ready", allDone);
          // Once the final passenger's details (including email) are valid,
          // close the mobile keyboard and bring the payment button into view.
          if (!wasAllDone && allDone) {
            setTimeout(() => {
              if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
              pay.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 120);
          }
        }
      };
      f.querySelectorAll("input,select").forEach(el => el.addEventListener("input", sync));
      f.querySelectorAll("select").forEach(el => el.addEventListener("change", sync));
      sync();
    });
  };
  const paxHtml = (p, i, isOpen) => {
    const head = `<div class="pax-h ${p.done ? "ok" : ""}" data-i="${i}"><span class="num">${p.done ? "✓" : i + 1}</span><div><b>Passenger ${i + 1}</b><small>${R ? "Outbound seat " + esc(p.seat) + " · Return seat " + esc(R.seats[i]) : "Seat " + esc(p.seat)} · Standard${p.done ? " · " + esc(p.first + " " + p.last) : ""}</small></div><span class="pill ${p.done ? "ok" : "warn"}">${p.done ? "Complete" : "Action required"}</span></div>`;
    if (!isOpen) return `<div class="pax">${head}</div>`;
    return `<div class="pax open">${head}<div class="pax-f" data-i="${i}">
      <div><label>First name <em>*</em></label><input class="in" name="first" value="${esc(p.first)}" placeholder="First name" autocomplete="given-name"></div>
      <div><label>Last name <em>*</em></label><input class="in" name="last" value="${esc(p.last)}" placeholder="Last name" autocomplete="family-name"></div>
      <div><label>Document type <em>*</em></label><select class="in" name="docType"><option selected>National ID</option>${["Passport", "Alien ID"].map(x => `<option>${x}</option>`).join("")}</select></div>
      <div><label>Document number <em>*</em></label><input class="in" name="docNumber" value="${esc(p.docNumber)}" placeholder="Enter document number"></div>
      <div><label>Nationality <em>*</em></label><select class="in" name="nationality"><option selected>Kenya</option>${NATIONS.filter(x => x !== "Kenya").map(x => `<option>${x}</option>`).join("")}</select></div>
      <div class="phone-wrap"><label>Passenger phone <em>*</em></label><div class="phone"><select class="in" name="code">${CODES.map(([c, n]) => `<option value="${c}" ${p.code === c ? "selected" : ""}>${c} ${n}</option>`).join("")}</select><input class="in" name="phone" inputmode="tel" value="${esc(p.phone)}" placeholder="712 345 678"></div></div>
      <div class="full"><label>Ticket email <em>*</em></label><input class="in" name="email" type="email" value="${esc(p.email)}" placeholder="you@example.com" autocomplete="email"></div>
      <div class="full"><div class="err" id="err${i}"></div></div></div></div>`;
  };
  const savePax = i => {
    const f = $(`.pax-f[data-i="${i}"]`), v = n => (f.querySelector(`[name="${n}"]`).value || "").trim();
    const d = { first: v("first"), last: v("last"), docType: v("docType"), docNumber: v("docNumber"), nationality: v("nationality"), code: v("code"), phone: v("phone").replace(/\D/g, "").replace(/^0+/, ""), email: v("email") };
    const err = m => { $("#err" + i).textContent = m; };
    if (!d.first || !d.last) return err("Enter the passenger's first and last name.");
    if (d.docNumber.length < 5) return err("Enter a valid document number.");
    if (!d.nationality) return err("Select the passenger's nationality.");
    if (d.phone.length < 8 || d.phone.length > 12) return err("Enter a valid phone number, for example 712 345 678.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return err("Enter a valid email for the ticket.");
    Object.assign(pax[i], d, { done: true }); save();
    open = pax.findIndex(p => !p.done); paint();
  };
  const paintPay = () => {
    const p1 = pax[0], phone = (p1.code || "+254") + p1.phone;
    app.innerHTML = `<div class="wrap"><button class="back" id="bk">← Back to passenger details</button>${stepsBar("pay")}
      <div class="cols"><div>
        <h3 style="margin:16px 2px 10px;font-size:14px">Choose how to pay</h3>
        <div class="method"><span class="dot"></span><div><b>M-PESA</b><small>Pay securely with M-PESA</small></div><span class="mpesa">M-PESA</span></div>
        <div class="card"><div class="pay-logo">${logoImg(40)}<span>Secure checkout</span></div><div class="amount-box"><span style="color:var(--muted);font-size:12px">Amount to pay</span><b>${ksh(total)}</b></div>
          <label style="font-size:11px;font-weight:700;color:var(--muted)">Payment phone number</label>
          <input class="in" id="payphone" inputmode="tel" value="${esc(phone)}" style="margin-top:5px">
          <p class="hint">We never ask for your M-PESA PIN on this website. An agent will send official payment details in live chat.</p>
          <label class="chk"><input type="checkbox" id="agree" checked><span>I confirm the passenger details and accept the applicable terms and conditions.</span></label>
          <button class="btn block" id="paybtn">Confirm booking</button><div class="err" id="payerr"></div></div>
      </div><div>${summary(true)}</div>
        <div class="card" style="grid-column:auto"><h3>Passenger details</h3>${pax.map((p, i) => `<div class="sum-row"><b>${esc(p.first + " " + p.last)}</b><span>Seat ${esc(p.seat)}${R ? " / " + esc(R.seats[i]) : ""}</span></div>`).join("")}</div></div></div>`;
    $("#bk").onclick = () => { step = "details"; store.set("mp_step", "details"); paint(); };
    $("#paybtn").onclick = async () => {
      const b = $("#paybtn"), err = $("#payerr"); err.textContent = "";
      if (!$("#agree").checked) { err.textContent = "Please accept the terms and conditions to continue."; return; }
      const digits = $("#payphone").value.replace(/\D/g, ""); if (digits.length < 9) { err.textContent = "Enter a valid phone number."; return; }
      b.disabled = true; b.textContent = "Creating your booking…";
      try {
        const passengers = pax.map(p => ({ name: (p.first + " " + p.last).trim(), phone: (p.code || "+254") + p.phone, docType: p.docType, docNumber: p.docNumber, nationality: p.nationality, email: p.email }));
        const legs = [T].concat(R ? [R] : []), made = [];
        for (const L of legs) {
          const r = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ routeId: L.trip.routeId, scheduleId: L.trip._id, seats: L.seats, passengers, boarding: L.boarding, dropoff: L.drop }) });
          const data = await r.json(); if (!r.ok) throw Error((made.length ? "Your outbound seats were reserved, but the return could not be booked: " : "") + (data.error || "Could not create the booking."));
          made.push(data.booking);
        }
        store.set("mp_booking", { name: passengers[0].name, phone: "+" + digits.replace(/^\+/, ""), bookings: made.map(bk => ({ ref: bk.ref, from: bk.from, to: bk.to, date: bk.date, time: bk.time, seats: bk.seats, amount: bk.amount, boarding: bk.boarding, dropoff: bk.dropoff })) });
        store.del("mp_trip"); store.del("mp_pax"); store.del("mp_step");
        location.href = "/chat.html";
      } catch (e) { err.textContent = e.message; b.disabled = false; b.textContent = "Confirm booking"; }
    };
  };
  paint();
}

render();
})();
