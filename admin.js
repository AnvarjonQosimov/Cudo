(() => {
  const HASH =
    "895b17f3dc4d71348f9ac0699e0a9f330af365c50f1d8de014144db499ef7733";
  let unlocked = false,
    note = "",
    dirty = false,
    queue = Promise.resolve();
  const adm = document.createElement("dialog");
  adm.id = "adm";
  document.body.append(adm);

  // Переводы: ключ на русском → [узбекский, английский]
  const D = {
    "Сохранение…": ["Saqlanmoqda…", "Saving…"],
    "Сохранено для всех посетителей": [
      "Barcha tashrif buyuruvchilar uchun saqlandi",
      "Saved for all visitors",
    ],
    "Нет связи с хранилищем. Изменения не опубликованы": [
      "Ombor bilan aloqa yo‘q. O‘zgarishlar e’lon qilinmadi",
      "No connection to storage. Changes are not published",
    ],
    "Войдите снова, чтобы опубликовать изменения": [
      "E’lon qilish uchun qayta kiring",
      "Log in again to publish your changes",
    ],
    "Повторить публикацию": ["Qayta e’lon qilish", "Retry publishing"],
    "Панель управления": ["Boshqaruv paneli", "Control panel"],
    Закрыть: ["Yopish", "Close"],
    Пароль: ["Parol", "Password"],
    Войти: ["Kirish", "Log in"],
    Выйти: ["Chiqish", "Log out"],
    "Откройте сайт по https:// или localhost": [
      "Saytni https:// yoki localhost orqali oching",
      "Open the site via https:// or localhost",
    ],
    "Неверный пароль": ["Parol noto‘g‘ri", "Wrong password"],
    "Сохранено в этом браузере": [
      "Shu brauzerda saqlandi",
      "Saved in this browser",
    ],
    "Не удалось сохранить: возможно, не хватает места в браузере": [
      "Saqlanmadi: brauzerda joy yetmasligi mumkin",
      "Could not save: the browser may be out of space",
    ],
    "Обработка файлов…": ["Fayllar qayta ishlanmoqda…", "Processing files…"],
    "Не удалось открыть": ["Ochib bo‘lmadi", "Could not open"],
    "Выбрать файлы": ["Fayllarni tanlash", "Choose files"],
    Выбрано: ["Tanlandi", "Selected"],
    "Выберите хотя бы одно изображение": [
      "Kamida bitta rasm tanlang",
      "Choose at least one image",
    ],
    Выше: ["Yuqoriga", "Up"],
    Ниже: ["Pastga", "Down"],
    Удалить: ["O‘chirish", "Delete"],
    Изображение: ["Rasm", "Image"],
    "Добавить изображения": ["Rasm qo‘shish", "Add images"],
    "Удалить это изображение?": [
      "Bu rasm o‘chirilsinmi?",
      "Delete this image?",
    ],
    "Название проекта": ["Loyiha nomi", "Project title"],
    "Название на узбекском": ["O‘zbekcha nomi", "Title in Uzbek"],
    "Название на русском": ["Ruscha nomi", "Title in Russian"],
    "Название на английском": ["Inglizcha nomi", "Title in English"],
    Экстерьер: ["Eksteryer", "Exterior"],
    Интерьер: ["Interyer", "Interior"],
    "Проект раньше": ["Loyihani oldinga", "Move earlier"],
    "Проект позже": ["Loyihani keyinga", "Move later"],
    "Удалить проект": ["Loyihani o‘chirish", "Delete project"],
    "Удалить проект?": ["Loyiha o‘chirilsinmi?", "Delete the project?"],
    "Добавить проект": ["Loyiha qo‘shish", "Add project"],
    "Проект добавлен": ["Loyiha qo‘shildi", "Project added"],
    "Фон главной страницы": ["Bosh sahifa foni", "Home page background"],
    Проекты: ["Loyihalar", "Projects"],
  };
  const lang = () => document.documentElement.lang;
  const tr = (s) =>
    lang() === "ru" || !D[s] ? s : D[s][lang() === "uz" ? 0 : 1];

  function h(tag, props = {}, ...kids) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  }
  const btn = (text, onclick, cls = "") =>
    h("button", {
      type: "button",
      textContent: tr(text),
      className: "btn " + cls,
      onclick,
    });
  const submit = (text) =>
    h("button", { className: "btn main", textContent: tr(text) });
  const cats = (v) => {
    const s = h(
      "select",
      {},
      h("option", { value: "arx", textContent: tr("Экстерьер") }),
      h("option", { value: "int", textContent: tr("Интерьер") }),
    );
    s.value = v;
    return s;
  };
  const msg = h("p", { id: "msg", role: "status" });
  const say = (key) => {
    note = key;
    msg.textContent = tr(key);
  };

  function head() {
    const x = btn("×", () => adm.close());
    x.setAttribute("aria-label", tr("Закрыть"));
    const langs = h(
      "span",
      { className: "lang" },
      ...["uz", "ru", "en"].map((l) =>
        h("button", {
          type: "button",
          textContent: l.toUpperCase(),
          className: l === lang() ? "on" : "",
          onclick: () => setLang(l),
        }),
      ),
    );
    return h(
      "h2",
      {},
      tr("Панель управления"),
      h("span", { className: "row" }, langs, x),
    );
  }
  // Своя кнопка выбора файлов, чтобы текст переводился
  function picker(label, onpick) {
    const count = h("span");
    const input = h("input", {
      type: "file",
      accept: "image/*",
      multiple: true,
      className: "hide",
    });
    input.onchange = () => {
      count.textContent = input.files.length
        ? tr("Выбрано") + ": " + input.files.length
        : "";
      if (onpick) onpick(input.files);
    };
    return {
      input,
      node: h(
        "div",
        {},
        h("p", { textContent: tr(label) }),
        h(
          "div",
          { className: "row" },
          h("label", { className: "btn" }, tr("Выбрать файлы"), input),
          count,
        ),
      ),
    };
  }

  function login() {
    const pass = h("input", {
      type: "password",
      placeholder: tr("Пароль"),
      autocomplete: "current-password",
    });
    const form = h("form", {}, pass, submit("Войти"), msg);
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (cloud.on) {
        try {
          await cloud.login(pass.value);
        } catch (err) {
          return say(
            err.status === 400
              ? "Неверный пароль"
              : "Нет связи с хранилищем. Изменения не опубликованы",
          );
        }
        unlocked = true;
        note = "";
        if (dirty) return save();
        if (!(await fromCloud())) {
          // без связи не пускаем: иначе можно затереть опубликованные проекты старыми
          if (cloudState === "error") {
            unlocked = false;
            return say("Нет связи с хранилищем. Изменения не опубликованы");
          }
          return save(); // хранилище пустое: переносим то, что есть в этом браузере
        }
        return panel();
      }
      if (!crypto.subtle) return say("Откройте сайт по https:// или localhost");
      const d = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(pass.value),
      );
      if (
        [...new Uint8Array(d)]
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("") === HASH
      ) {
        unlocked = true;
        note = "";
        panel();
      } else say("Неверный пароль");
    };
    msg.textContent = tr(note);
    adm.replaceChildren(head(), form);
    pass.focus();
  }

  // Сохранения выполняются по очереди
  function save(text) {
    return (queue = queue.then(() => write(text)));
  }
  async function write(text) {
    render();
    if (!cloud.on) {
      try {
        await store("readwrite", (s) => {
          s.put(hero, "hero");
          return s.put(projects, "projects");
        });
        note = text || "Сохранено в этом браузере";
      } catch (e) {
        note = "Не удалось сохранить: возможно, не хватает места в браузере";
      }
      return panel();
    }
    dirty = true;
    say("Сохранение…");
    try {
      for (const list of [hero, ...projects.map((q) => q.images)])
        for (const s of [...list]) {
          if (typeof s === "string") continue;
          const link = await cloud.upload(s),
            k = list.indexOf(s);
          if (k >= 0) list[k] = link;
        }
      await cloud.save({ projects, hero });
      dirty = false;
      cloudState = "ok";
      note = "Сохранено для всех посетителей";
      render();
    } catch (e) {
      if (e.status === 401 || /expired|jwt/i.test(e.message)) {
        unlocked = false;
        note = "Войдите снова, чтобы опубликовать изменения";
        return login();
      }
      note = "Нет связи с хранилищем. Изменения не опубликованы";
    }
    panel();
  }

  // Уменьшаем до 2400 px и переводим в JPEG
  async function shrink(file) {
    const bmp = await createImageBitmap(file),
      k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const c = h("canvas", {
        width: Math.round(bmp.width * k),
        height: Math.round(bmp.height * k),
      }),
      x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.88));
  }
  async function read(files) {
    say("Обработка файлов…");
    const out = [];
    for (const f of files) {
      try {
        out.push(await shrink(f));
      } catch (e) {
        alert(tr("Не удалось открыть") + ": " + f.name);
      }
    }
    return out;
  }

  const selected = new WeakMap();
  // Миниатюры: нажмите на изображение, затем «Выше» или «Ниже»
  function gallery(images, order = true) {
    let k = Math.min(selected.get(images) || 0, images.length - 1);
    const up = btn("Выше", () => swap(-1)),
      down = btn("Ниже", () => swap(1));
    const figs = images.map((s, n) => {
      const img = h("img", {
        src: url(s),
        alt: tr("Изображение") + " " + (n + 1),
      });
      return h(
        "figure",
        {},
        order
          ? h(
              "button",
              {
                type: "button",
                className: "pick",
                onclick: () => {
                  k = n;
                  mark();
                },
              },
              img,
            )
          : img,
        h("button", {
          type: "button",
          textContent: tr("Удалить"),
          onclick: () => {
            if (confirm(tr("Удалить это изображение?"))) {
              images.splice(n, 1);
              save();
            }
          },
        }),
      );
    });
    function mark() {
      selected.set(images, k);
      figs.forEach((f, n) =>
        f.firstChild.setAttribute("aria-pressed", n === k),
      );
      up.disabled = k <= 0;
      down.disabled = k >= images.length - 1;
    }
    function swap(d) {
      const j = k + d;
      [images[k], images[j]] = [images[j], images[k]];
      selected.set(images, j);
      slide = 0;
      save();
    }
    if (order) mark();
    const add = picker("Добавить изображения", async (files) => {
      images.push(...(await read(files)));
      save();
    });
    return [
      h("div", { className: "thumbs" }, ...figs),
      ...(order ? [h("div", { className: "row" }, up, down)] : []),
      add.node,
    ];
  }

  // Порядок по кругу: с последнего места «позже» переносит в начало, и наоборот
  async function shift(q, d, button) {
    const y = button.getBoundingClientRect().top;
    const same = projects.filter((p) => p.cat === q.cat),
      at = same.indexOf(q);
    same.splice(at, 1);
    same.splice((at + d + same.length + 1) % (same.length + 1), 0, q);
    let n = 0;
    projects = projects.map((p) => (p.cat === q.cat ? same[n++] : p));
    await save();
    // прокручиваем панель, чтобы кнопка этого проекта осталась на месте
    const next = adm.querySelector(`[data-id="${q.id}"] [data-d="${d}"]`);
    adm.scrollTop += next.getBoundingClientRect().top - y;
    next.focus({ preventScroll: true });
  }

  function card(q) {
    const title = h("input", {
      value: q.title,
      placeholder: tr("Название проекта"),
      onchange: () => {
        q.title = title.value.trim();
        save();
      },
    });
    const names = [
      ["uz", "Название на узбекском"],
      ["ru", "Название на русском"],
      ["en", "Название на английском"],
    ].map(([l, label]) => {
      const i = h("input", {
        value: q.titles?.[l] || "",
        placeholder: tr(label),
        onchange: () => {
          q.titles = { ...q.titles, [l]: i.value.trim() };
          save();
        },
      });
      return i;
    });
    const cat = cats(q.cat);
    cat.onchange = () => {
      q.cat = cat.value;
      save();
    };
    const alone = projects.filter((p) => p.cat === q.cat).length < 2;
    const move = (text, d) => {
      const b = btn(text, () => shift(q, d, b));
      b.dataset.d = d;
      b.disabled = alone;
      return b;
    };
    const art = h(
      "article",
      {},
      title,
      ...names,
      cat,
      ...gallery(q.images),
      h(
        "div",
        { className: "row" },
        move("Проект раньше", -1),
        move("Проект позже", 1),
        btn("Удалить проект", () => {
          if (confirm(tr("Удалить проект?"))) {
            projects.splice(projects.indexOf(q), 1);
            save();
          }
        }),
      ),
    );
    art.dataset.id = q.id;
    return art;
  }

  function panel() {
    const top = adm.scrollTop;
    const title = h("input", { placeholder: tr("Название проекта") }),
      cat = cats("arx"),
      files = picker("Добавить изображения");
    const form = h(
      "form",
      {},
      title,
      cat,
      files.node,
      submit("Добавить проект"),
    );
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!files.input.files.length)
        return say("Выберите хотя бы одно изображение");
      const images = await read(files.input.files);
      if (!images.length) return;
      projects.push({
        id: Date.now().toString(36),
        cat: cat.value,
        title: title.value.trim(),
        images,
      });
      save("Проект добавлен");
    };
    msg.textContent = tr(note);
    adm.replaceChildren(
      head(),
      h(
        "div",
        { className: "row" },
        btn("Выйти", () => {
          unlocked = false;
          note = "";
          cloud.logout();
          adm.close();
        }),
        ...(dirty ? [btn("Повторить публикацию", () => save(), "main")] : []),
      ),
      msg,
      h(
        "article",
        {},
        h("h3", { textContent: tr("Фон главной страницы") }),
        ...gallery(hero, false),
      ),
      h("h3", { textContent: tr("Проекты") }),
      form,
      ...projects.map(card),
    );
    adm.scrollTop = top;
  }

  document.querySelector(".logo").addEventListener("dblclick", async (e) => {
    e.preventDefault();
    await ready;
    note = "";
    unlocked ? panel() : login();
    if (!adm.open) adm.showModal();
  });
  document.addEventListener("lang", () => {
    if (adm.open) unlocked ? panel() : login();
  });
})();
