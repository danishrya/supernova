import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase/config';

const MAX_SIDE = 1600;
const MAX_BYTES = 8 * 1024 * 1024;

// Downscale to WebP in the browser so uploads stay small either way.
async function toWebp(file, maxSide) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  return canvas;
}

// Returns a URL for <img src>. With Firebase Storage: a public download URL.
// Without it: a data URL kept in this browser only.
export async function uploadImage(file, folder = 'cms') {
  if (!file || !file.type.startsWith('image/')) throw new Error('File harus berupa gambar (JPG, PNG, WebP).');
  if (file.size > MAX_BYTES) throw new Error('Gambar maksimal 8 MB.');

  if (storage) {
    const canvas = await toWebp(file, MAX_SIDE);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.85));
    const safe = file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9-]+/gi, '-').slice(0, 40);
    const r = ref(storage, `${folder}/${Date.now()}-${safe}.webp`);
    await uploadBytes(r, blob, { contentType: 'image/webp' });
    return getDownloadURL(r);
  }

  // shortcut: data URLs live in localStorage (~5 MB total), fine for a few images; set up Firebase for real hosting.
  const canvas = await toWebp(file, 1000);
  return canvas.toDataURL('image/webp', 0.78);
}
