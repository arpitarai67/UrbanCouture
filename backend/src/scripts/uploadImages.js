import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import cloudinary from "../config/cloudinary.js";

const IMAGES_DIR = path.resolve("seed-images");
const MANIFEST_PATH = path.resolve("seed/manifest.json");
const ALLOWED = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const uploadBuffer = (buffer, options) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(options, (err, res) => (err ? reject(err) : resolve(res)))
      .end(buffer);
  });

const manifest = {};
const failed = [];

const entries = await fs.readdir(IMAGES_DIR, { withFileTypes: true });

for (const entry of entries) {
  if (!entry.isDirectory()) continue;
  const category = entry.name;
  const files = await fs.readdir(path.join(IMAGES_DIR, category));

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!ALLOWED.has(ext)) continue;

    const slug = path.basename(file, ext);
    const key = `${category}/${slug}`;

    try {
      const buffer = await sharp(path.join(IMAGES_DIR, category, file))
        .rotate() // respect the photo's EXIF orientation
        .resize({ width: 2000, withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();

      const result = await uploadBuffer(buffer, {
        public_id: `urban-couture/products/${category}/${slug}`,
        overwrite: true, // re-running replaces instead of duplicating
      });

      manifest[key] = result.public_id;
      console.log("uploaded", key);
    } catch (err) {
      failed.push(key);
      console.error("FAILED", key, err.message);
    }
  }
}

await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });
await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2));

console.log(`\nDone. ${Object.keys(manifest).length} uploaded, ${failed.length} failed.`);
if (failed.length) console.log("Failed:", failed);