const fs = require("fs");
const path = require("path");
const mod = require("../init/data.js");
const list = Array.isArray(mod) ? mod : (mod.data || Object.values(mod)[0]);
const dir = path.join(__dirname, "..", "eval", "data", "own_images");
fs.mkdirSync(dir, { recursive: true });
const q = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
(async () => {
  const rows = ["id,title,location,country,image_url,category,second_choice,notes"];
  for (const [i, l] of list.entries()) {
    const id = String(i + 1).padStart(2, "0");
    const url = l.image?.url || l.image || "";
    rows.push([id, q(l.title), q(l.location), q(l.country), q(url), "", "", ""].join(","));
    try {
      const r = await fetch(url);
      fs.writeFileSync(path.join(dir, id + ".jpg"), Buffer.from(await r.arrayBuffer()));
    } catch (e) { console.log("failed", id, e.message); }
  }
  fs.writeFileSync(path.join(dir, "labels.csv"), rows.join("\n") + "\n");
  console.log("done", list.length);
})();