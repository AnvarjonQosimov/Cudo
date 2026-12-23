// Общее хранилище Supabase: проекты видны всем посетителям
const cloud = (() => {
  const c = window.CUDO_CONFIG || {},
    base = (c.url || "").replace(/\/+$/, "");
  let token = "";
  async function call(path, opt = {}) {
    const r = await fetch(base + path, {
      cache: "no-store",
      ...opt,
      headers: {
        apikey: c.key,
        ...(token && { Authorization: "Bearer " + token }),
        ...opt.headers,
      },
    });
    if (!r.ok)
      throw Object.assign(new Error(await r.text()), { status: r.status });
    return r;
  }
  const json = { "Content-Type": "application/json" };
  return {
    on: !!(base && c.key && c.email),
    async login(password) {
      token = "";
      const r = await call("/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: json,
        body: JSON.stringify({ email: c.email, password }),
      });
      token = (await r.json()).access_token;
    },
    logout() {
      token = "";
    },
    async load() {
      const rows = await (
        await call("/rest/v1/site?id=eq.1&select=data")
      ).json();
      return rows[0]?.data || null;
    },
    async upload(blob) {
      const name =
        Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ".jpg";
      await call("/storage/v1/object/images/" + name, {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: blob,
      });
      return base + "/storage/v1/object/public/images/" + name;
    },
    async save(data) {
      await call("/rest/v1/site", {
        method: "POST",
        headers: { ...json, Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ id: 1, data }),
      });
    },
  };
})();