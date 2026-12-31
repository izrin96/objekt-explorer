export async function resizeToWebp(source: ArrayBuffer, width: number) {
  return await new Bun.Image(source).resize(width).webp({ quality: 80 }).toBuffer();
}
