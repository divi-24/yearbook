/** Decode before accepting. Downsample and re-encode locally; no EXIF or original filename is retained. */
export async function preparePhoto(file: File): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 15 * 1024 * 1024
  )
    throw Error("Choose a PNG, JPEG or WebP photo up to 15 MB.");
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw Error("This file could not be decoded as an image.");
  }
  try {
    if (
      image.width < 32 ||
      image.height < 32 ||
      image.width * image.height > 40000000 ||
      image.width > 12000 ||
      image.height > 12000
    )
      throw Error(
        "Use an image at least 32 px across, at most 12,000 px per side and 40 megapixels.",
      );
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const c = document.createElement("canvas");
    c.width = Math.round(image.width * scale);
    c.height = Math.round(image.height * scale);
    const ctx = c.getContext("2d");
    if (!ctx) throw Error("Image processing is unavailable in this browser.");
    ctx.fillStyle = "#f7f3ea";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(image, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.84);
  } finally {
    image.close();
  }
}
export async function decodePhoto(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
