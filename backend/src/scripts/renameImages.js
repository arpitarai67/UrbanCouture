import fs from "fs/promises";
import path from "path";

const IMAGES_DIR = path.resolve("seed-images");
const PREFIX = { women: "w", men: "m", kids: "k", beauty: "b" };
const ALLOWED = new Set([".jpg", ".jpeg", ".png", ".webp"]);

for (const [category, prefix] of Object.entries(PREFIX)) {
  const dir = path.join(IMAGES_DIR, category);
  const files = (await fs.readdir(dir))
    .filter((f) => ALLOWED.has(path.extname(f).toLowerCase()))
    .sort();

  // Two passes: temp names first, so renaming never collides with existing names
  const temp = [];
  for (const [i, file] of files.entries()) {
    const tmp = `tmp-${i}${path.extname(file).toLowerCase()}`;
    await fs.rename(path.join(dir, file), path.join(dir, tmp));
    temp.push(tmp);
  }

  for (const [i, tmp] of temp.entries()) {
    const num = String(i + 1).padStart(2, "0");
    const final = `${prefix}-img-${num}${path.extname(tmp)}`;
    await fs.rename(path.join(dir, tmp), path.join(dir, final));
    console.log(category, "→", final);
  }
}