export type Artwork = { id: string; artist: string; title: string; place: string; country?: string; image: string; created: string };

// Re-encoding also avoids publishing the original file's embedded metadata.
export async function optimizeArtwork(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Please choose a JPG, PNG, or WebP image. For iPhone HEIC photos, export as JPG first.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Please choose an image smaller than 15 MB.');
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('This image could not be opened. Please try another.')); img.src = url; });
    if (img.naturalWidth * img.naturalHeight > 40000000) throw new Error('Please choose an image under 40 megapixels.');
    async function encode(edge: number, limit: number) {
      const canvas = document.createElement('canvas');
      const ratio = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image processing is unavailable in this browser.');
      context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      let blob: Blob | null = null;
      for (const quality of [0.86, 0.75, 0.62, 0.48]) {
        blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
        if (blob && blob.type !== 'image/webp') blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob && blob.size <= limit) break;
      }
      if (!blob || blob.size > limit) throw new Error('This artwork is too detailed to compress. Please try a smaller image.');
      const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Could not process this image.')); reader.readAsDataURL(blob!); });
      return { data, bytes: blob.size };
    }
    return { display: await encode(1600, 450000), thumbnail: await encode(480, 55000), originalBytes: file.size };
  } finally { URL.revokeObjectURL(url); }
}
