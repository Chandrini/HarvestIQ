export function photoSize(width: number, height: number) {
  const scale = Math.min(1, 1600 / Math.max(width, height));
  return [width, height].map(n => Math.max(1, Math.round(n * scale)));
}

export async function preparePhoto(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = photoSize(image.naturalWidth, image.naturalHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error();
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.88));
    if (!blob || blob.size > 8 * 1024 * 1024) throw new Error();
    return new File([blob], "crop.jpg", { type: "image/jpeg" });
  } catch {
    throw new Error("Could not prepare this photo. Try a smaller JPEG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
