"use client";
/** Downscale + compress a chosen image file to a small data URL (no server storage needed). */
export async function fileToResizedDataUrl(file, { maxDim = 256, quality = 0.85, maxBytes = 100000 } = {}) {
  if (!file || !file.type?.startsWith("image/")) throw new Error("Please choose an image file.");
  const dataUrl = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error("read failed")); fr.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("that image couldn't be read")); i.src = dataUrl; });
  let w = img.width, h = img.height;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  w = Math.max(1, Math.round(w * scale)); h = Math.max(1, Math.round(h * scale));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, w, h);
  let mime = "image/webp";
  let out = c.toDataURL(mime, quality);
  if (!out.startsWith("data:image/webp")) { mime = "image/jpeg"; out = c.toDataURL(mime, quality); }
  let q = quality;
  while (out.length > maxBytes && q > 0.4) { q -= 0.1; out = c.toDataURL(mime, q); }
  return out;
}
