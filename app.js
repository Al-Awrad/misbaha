const $ = (s) => document.querySelector(s),
  root = document.documentElement;
const num = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const today = () => new Date().toLocaleDateString("sv-SE");
const paints = [
  ["لؤلؤ", "#fff", "#f8ebd0", "#998463"],
  ["يشم", "#bcffe2", "#40ae83", "#0c443e"],
  ["كهرمان", "#fff1ae", "#ffa32d", "#8c360c"],
  ["مرجان", "#ffd1ba", "#e36254", "#762339"],
  ["فيروز", "#dcffff", "#35c5d2", "#125067"],
  ["خشب", "#f1bc86", "#a7653f", "#402115"],
];
const themes = {
  jade: "المحراب",
  night: "الليل",
  wine: "الورد",
  sand: "العاج",
};
const initial = [
  "سُبْحَانَ اللّٰهِ",
  "الْحَمْدُ لِلّٰهِ",
  "اللّٰهُ أَكْبَرُ",
  "لَا إِلٰهَ إِلَّا اللّٰهُ",
  "أَسْتَغْفِرُ اللّٰهَ",
  "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ",
  "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ",
  "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ",
  "تسبيح حرّ",
];
const key = "misbaha.v1";
let state = {
  items: initial.map((name) => ({ name, count: 0 })),
  index: 0,
  size: 33,
  theme: "jade",
  paint: 0,
  sound: true,
  vibrate: false,
  days: {},
};
let timer,
  ctx,
  lock,
  awake = false,
  storageWarned = false;
function notice(s) {
  clearTimeout(timer);
  $("#toast").textContent = s;
  timer = setTimeout(() => ($("#toast").textContent = ""), 1900);
}
try {
  state = JSON.parse(localStorage.getItem(key)) || state;
} catch {
  notice("تعذّر استرجاع البيانات");
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    if (!storageWarned) {
      notice("تعذّر الحفظ على الجهاز");
      storageWarned = true;
    }
  }
}
const current = () => state.items[state.index];
const dlg = $("dialog"),
  panel = $("#panel");
function colors(el, p) {
  ["--shine", "--stone", "--shadow"].forEach((k, i) =>
    el.style.setProperty(k, paints[p][i + 1]),
  );
}
function beadLayout() {
  const ring = $("#beads");
  ring.replaceChildren();
  $("#count").classList.toggle("long", state.size === 99);
  const section = state.size / 3,
    gap = 0.83,
    step = (Math.PI * 2) / (state.size + 3 * gap);
  function put(type, pos) {
    const bead = document.createElement("i"),
      a = pos * step;
    bead.className = type;
    bead.style.left = 50 - 46 * Math.sin(a) + "%";
    bead.style.top = 50 - 46 * Math.cos(a) + "%";
    ring.append(bead);
  }
  for (let i = 0; i < 3; i++) {
    const start = i * (section + gap);
    put("divider", start);
    for (let j = 0; j < section; j++) put("bead", start + (1 + gap) / 2 + j);
  }
}
function update() {
  const { count } = current(),
    n = state.size,
    filled = count ? ((count - 1) % n) + 1 : 0;
  $("#number").textContent = num(count);
  $("#number").style.setProperty(
    "--digits",
    Math.min(31, 120 / String(count).length) + "cqw",
  );
  $("#round").textContent = "الجولة " + num(Math.max(1, Math.ceil(count / n)));
  $("#target").textContent = num(filled) + " من " + num(n);
  for (const choice of document.querySelectorAll("[data-size]"))
    choice.setAttribute("aria-pressed", Number(choice.dataset.size) === n);
  $("#count").setAttribute("aria-label", "تسبيح، العدد " + num(count));
  $("#undo").disabled = $("#reset").disabled = count === 0;
  document.querySelectorAll(".bead").forEach((b, i) => {
    b.classList.toggle("done", i < filled);
    b.classList.toggle("last", i === filled - 1);
  });
}
function soundIcon() {
  $("#sound").setAttribute("aria-pressed", state.sound);
  $("#sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="' +
    (state.sound ? "M16 8q4 4 0 8m3-11q7 7 0 14" : "M16 10l5 5m0-5-5 5") +
    '"/></svg>';
}
function render() {
  root.dataset.theme = state.theme;
  colors(root, state.paint);
  $("#phrase").textContent = current().name;
  $("#choose").classList.toggle("lengthy", current().name.length > 23);
  soundIcon();
  beadLayout();
  update();
}
function feedback(end) {
  if (state.vibrate && navigator.vibrate)
    navigator.vibrate(end ? [45, 45, 65] : 12);
  if (!state.sound) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const t = ctx.currentTime,
      osc = ctx.createOscillator(),
      g = ctx.createGain(),
      duration = end ? 0.42 : 0.055;
    osc.frequency.setValueAtTime(end ? 880 : 640, t);
    if (!end) osc.frequency.exponentialRampToValueAtTime(205, t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.115, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  } catch {}
}
function count() {
  const item = current(),
    day = today();
  item.count++;
  // Keep dates for undo across midnight, grouped by day rather than by tap.
  item.runs ??= [];
  let run = item.runs.at(-1);
  if (run?.day !== day) {
    run = { day, n: 0 };
    item.runs.push(run);
  }
  run.n++;
  const log = (state.days[day] ??= {});
  log[state.index] = (log[state.index] || 0) + 1;
  save();
  update();
  const end = item.count % state.size === 0;
  if (end) notice("اكتملت الجولة " + num(item.count / state.size));
  feedback(end);
}
$("#count").onclick = count;
$("#undo").onclick = () => {
  const item = current();
  if (!item.count) return;
  const run = item.runs.at(-1);
  state.days[run.day][state.index]--;
  if (!--run.n) item.runs.pop();
  item.count--;
  notice("تم التراجع");
  save();
  update();
};
$("#sound").onclick = () => {
  state.sound = !state.sound;
  soundIcon();
  save();
  if (state.sound) feedback(false);
};
document.addEventListener("keydown", (e) => {
  if (dlg.open || e.code !== "Space" || e.altKey || e.ctrlKey || e.metaKey)
    return;
  if (
    e.target.closest("button") &&
    e.target !== $("#count") &&
    e.target.matches(":focus-visible")
  )
    return;
  e.preventDefault();
  if (!e.repeat) count();
});
function element(tag, text, parent = panel, cls = "") {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  parent.append(node);
  return node;
}
function button(text, fn, parent = panel, cls = "") {
  const b = element("button", text, parent, cls);
  b.onclick = fn;
  return b;
}
function done() {
  save();
  render();
  dlg.close();
}
function words() {
  const form = element("form", "", panel, "row"),
    input = element("input", "", form);
  input.type = "text";
  input.maxLength = 90;
  input.required = true;
  input.placeholder = "أضف ذكرًا خاصًا";
  input.setAttribute("aria-label", input.placeholder);
  element("button", "إضافة", form);
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    let i = state.items.findIndex((x) => x.name === name);
    if (i < 0) i = state.items.push({ name, count: 0 }) - 1;
    state.index = i;
    done();
  };
  state.items.forEach((item, i) => {
    const b = button(
      "",
      () => {
        state.index = i;
        done();
      },
      panel,
      "row",
    );
    element("span", item.name, b);
    element("b", num(item.count), b);
    b.setAttribute("aria-pressed", i === state.index);
  });
}
for (const choice of document.querySelectorAll("[data-size]")) {
  choice.onclick = () => {
    state.size = Number(choice.dataset.size);
    save();
    render();
    notice(num(state.size) + " حبّة · ٣ مجموعات من " + num(state.size / 3));
  };
}
function style() {
  element("h3", "لون المسبحة");
  const grid = element("div", "", panel, "chips swatches");
  paints.forEach(([name], i) => {
    const b = button(
      "",
      () => {
        state.paint = i;
        save();
        render();
        refresh();
      },
      grid,
    );
    colors(element("span", "", b, "sample"), i);
    element("span", name, b);
    b.setAttribute("aria-pressed", state.paint === i);
  });
  element("h3", "الخلفية");
  const list = element("div", "", panel, "chips");
  for (const [id, name] of Object.entries(themes)) {
    button(
      name,
      () => {
        state.theme = id;
        save();
        render();
        refresh();
      },
      list,
    ).setAttribute("aria-pressed", state.theme === id);
  }
}
function historyView() {
  const sum = (obj) => Object.values(obj || {}).reduce((a, b) => a + b, 0);
  const days = Object.keys(state.days)
    .filter((day) => sum(state.days[day]))
    .sort()
    .reverse();
  function row(name, value) {
    const r = element("div", "", panel, "row");
    element("span", name, r);
    element("b", num(value), r);
  }
  row("تسبيحات اليوم", sum(state.days[today()]));
  row(
    "المجموع الكلي",
    days.reduce((a, d) => a + sum(state.days[d]), 0),
  );
  for (const day of days) {
    const detail = element("details", "");
    element(
      "summary",
      num(day) + "  ·  " + num(sum(state.days[day])) + " تسبيحة",
      detail,
    );
    for (const [i, n] of Object.entries(state.days[day]))
      if (n) element("p", state.items[i].name + "  ·  " + num(n), detail);
  }
  element(
    "small",
    "تُحفظ بياناتك في هذا المتصفح فقط. اضغط على التاريخ لعرض التفاصيل.",
  );
}
async function wake() {
  try {
    if (!awake) {
      await lock?.release();
      lock = null;
      return;
    }
    if (document.visibilityState === "visible" && !lock) {
      const handle = await navigator.wakeLock.request("screen");
      lock = handle;
      handle.onrelease = () => {
        if (lock === handle) lock = null;
      };
      if (!awake) await handle.release();
    }
  } catch {
    awake = false;
    notice("تعذّر إبقاء الشاشة مضاءة");
    if (dlg.open) refresh();
  }
}
document.addEventListener("visibilitychange", () => {
  if (awake) wake();
});
function settings() {
  function option(name, on, fn) {
    const l = element("label", name, panel, "row"),
      c = element("input", "", l);
    c.type = "checkbox";
    c.checked = on;
    c.onchange = () => fn(c.checked);
  }
  option("صوت التسبيح", state.sound, (on) => {
    state.sound = on;
    soundIcon();
    save();
  });
  if (navigator.vibrate)
    option("اهتزاز خفيف", state.vibrate, (on) => {
      state.vibrate = on;
      save();
    });
  if (navigator.wakeLock)
    option("إبقاء الشاشة مضاءة لهذه الجلسة", awake, (on) => {
      awake = on;
      wake();
    });
  element(
    "small",
    "على الحاسوب يمكنك التسبيح بمفتاح المسافة. على الهاتف يمكنك إضافة المسبحة إلى الشاشة الرئيسية من قائمة المتصفح.",
  );
}
function reset() {
  const item = current();
  element("p", "تصفير عدّاد «" + item.name + "»؟ سيبقى سجلّك اليومي محفوظًا.");
  button(
    "تصفير العدد",
    () => {
      item.count = 0;
      item.runs = [];
      done();
    },
    panel,
    "primary",
  );
  button("إلغاء", () => dlg.close(), panel, "cancel");
}
const views = {
  words: ["الأذكار", words],

  settings: ["الإعدادات", settings],
  history: ["سجل التسبيح", historyView],
  style: ["المظهر", style],
  reset: ["تصفير العدّاد", reset],
};
let view;
function refresh() {
  panel.replaceChildren();
  views[view][1]();
}
function openPanel(id) {
  view = id;
  $("#title").textContent = views[id][0];
  refresh();
  dlg.showModal();
  dlg.scrollTop = 0;
}
document
  .querySelectorAll("[data-open]")
  .forEach((b) => (b.onclick = () => openPanel(b.dataset.open)));
$("#reset").onclick = () => openPanel("reset");
$("#close").onclick = () => dlg.close();
dlg.onclick = (e) => {
  const r = dlg.getBoundingClientRect();
  if (
    e.target === dlg &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    dlg.close();
};
window.addEventListener("storage", (e) => {
  if (e.key === key && e.newValue) {
    state = JSON.parse(e.newValue);
    dlg.close();
    render();
  }
});
render();
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("./sw.js").catch(() => {});
