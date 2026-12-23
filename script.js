const T = {
  uz: {
    page: "portfolio",
    close: "Yopish",
    prev: "Oldingi",
    next: "Keyingi",
    arx: "Eksteryer",
    int: "Interyer",
    contact: "Aloqa",
    sub: "Arxitektura va interyer vizualizatsiyasi",
    soon: "Interyer ishlari tez orada qo‘shiladi.",
  },
  ru: {
    page: "портфолио",
    close: "Закрыть",
    prev: "Назад",
    next: "Вперёд",
    arx: "Экстерьер",
    int: "Интерьер",
    contact: "Контакты",
    sub: "Архитектурная и интерьерная визуализация",
    soon: "Интерьерные работы скоро появятся.",
  },
  en: {
    page: "portfolio",
    close: "Close",
    prev: "Previous",
    next: "Next",
    arx: "Exterior",
    int: "Interior",
    contact: "Contact",
    sub: "Architectural and interior visualization",
    soon: "Interior work is coming soon.",
  },
};
const $ = (s) => document.querySelectorAll(s),
  el = (id) => document.getElementById(id);
function setLang(l) {
  document.documentElement.lang = l;
  $("[data-t]").forEach((e) => (e.textContent = T[l][e.dataset.t]));
  $("[data-l]").forEach((b) => b.classList.toggle("on", b.dataset.l === l));
  try {
    localStorage.lang = l;
  } catch (e) {}
  document.title = "CUDO VISUALS — " + T[l].page;
  for (const [id, k] of [
    ["x", "close"],
    ["p", "prev"],
    ["n", "next"],
  ])
    el(id).setAttribute("aria-label", T[l][k]);
  document.dispatchEvent(new Event("lang"));
}
$("[data-l]").forEach((b) => (b.onclick = () => setLang(b.dataset.l)));
let saved;
try {
  saved = localStorage.lang;
} catch (e) {}
setLang(T[saved] ? saved : "uz");

// Проекты: {id, cat:'arx'|'int', title, images:[путь или Blob]}
let projects = [],
  hero = [],
  slide = 0;
const urls = new WeakMap();
const url = (s) => {
  if (typeof s === "string") return s;
  if (!urls.has(s)) urls.set(s, URL.createObjectURL(s));
  return urls.get(s);
};

// Черновик админки хранится в IndexedDB этого браузера
function store(mode, fn) {
  return new Promise((ok, no) => {
    const o = indexedDB.open("cudo", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("s");
    o.onerror = () => no(o.error);
    o.onsuccess = () => {
      const db = o.result,
        t = db.transaction("s", mode),
        r = fn(t.objectStore("s"));
      t.oncomplete = () => {
        db.close();
        ok(r.result);
      };
      t.onabort = () => {
        db.close();
        no(t.error);
      };
    };
  });
}

// Фон главной страницы: если изображений несколько, они сменяются каждые 6 секунд
function paintHero() {
  const s = hero[slide % hero.length];
  document.querySelector(".hero").style.backgroundImage = s
    ? `url("${url(s)}")`
    : "none";
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
  setInterval(() => {
    if (hero.length > 1) {
      slide++;
      paintHero();
    }
  }, 6000);

// Название на выбранном языке; если перевода нет, показывается основное
const titleOf = (q) =>
  (q.titles && q.titles[document.documentElement.lang]) || q.title;
document.addEventListener("lang", () => render());

function render() {
  paintHero();
  $("[data-p]").forEach((g) => {
    const cat = g.dataset.p,
      mine = projects.filter((q) => q.cat === cat && q.images.length);
    const all = mine.flatMap((q) =>
      q.images.map((s) => ({ src: url(s), title: titleOf(q) })),
    );
    let start = 0;
    g.replaceChildren(
      ...mine.map((q) => {
        const b = document.createElement("button"),
          m = new Image(),
          k = start;
        m.src = url(q.images[0]);
        m.alt = titleOf(q) || "CUDO VISUALS";
        m.loading = "lazy";
        b.append(m);
        b.onclick = () => {
          list = all;
          show(k);
          dlg.showModal();
        };
        start += q.images.length;
        return b;
      }),
    );
    if (cat === "int")
      document.querySelector(".empty").hidden = mine.length > 0;
  });
}

// Опубликованные проекты: data.js, а если его нет, то images/arx-01.jpg и т. д.
async function published() {
  if (window.CUDO_DATA) return structuredClone(window.CUDO_DATA);
  const out = [];
  for (const cat of ["arx", "int"])
    for (let n = 1; n < 100; n++) {
      const src = `images/${cat}-${String(n).padStart(2, "0")}.jpg`;
      const found = await new Promise((ok) => {
        const m = new Image();
        m.onload = () => ok(true);
        m.onerror = () => ok(false);
        m.src = src;
      });
      if (!found) break;
      out.push({ id: cat + n, cat, title: "", images: [src] });
    }
  return out;
}
let cloudState = "off"; // off | empty | ok | error
async function fromCloud() {
  try {
    const d = await cloud.load();
    if (!d) {
      cloudState = "empty";
      return false;
    }
    projects = d.projects;
    hero = d.hero;
    cloudState = "ok";
    render();
    return true;
  } catch (e) {
    cloudState = "error";
    return false;
  }
}
const ready = (async () => {
  if (cloud.on && (await fromCloud())) return;
  let draft, back;
  try {
    draft = await store("readonly", (s) => s.get("projects"));
    back = await store("readonly", (s) => s.get("hero"));
  } catch (e) {}
  const list0 = back || window.CUDO_HERO || ["images/arx-07.jpg"];
  // пропускаем файлы, которых нет на сайте
  const ok = await Promise.all(
    list0.map(
      (s) =>
        typeof s !== "string" ||
        new Promise((r) => {
          const m = new Image();
          m.onload = () => r(true);
          m.onerror = () => r(false);
          m.src = s;
        }),
    ),
  );
  hero = list0.filter((s, n) => ok[n]);
  paintHero();
  projects = draft || (await published());
  render();
})();

// Просмотр: закрывается по ×, Esc и клику по фону
const dlg = el("view"),
  big = dlg.querySelector("img");
let list = [],
  i = 0;
const show = (k) => {
  i = (k + list.length) % list.length;
  big.src = list[i].src;
  el("cap").textContent = list[i].title;
};
dlg.onclick = (e) => {
  if (e.target === dlg) dlg.close();
};
el("x").onclick = () => dlg.close();
el("p").onclick = () => show(i - 1);
el("n").onclick = () => show(i + 1);
dlg.onkeydown = (e) => {
  if (e.key === "ArrowLeft") show(i - 1);
  if (e.key === "ArrowRight") show(i + 1);
};
