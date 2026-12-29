export async function api(path, { method = 'GET', body, raw } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method: body !== undefined && method === 'GET' ? 'POST' : method,
      headers: body === undefined ? {} : { 'Content-Type': raw ? 'application/octet-stream' : 'application/json' },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('The server cannot be reached.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !['/login', '/session'].includes(path)) window.dispatchEvent(new Event('signed-out'));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

export async function download(path) {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'The file could not be made.');
  const name = /filename="(.+?)"/.exec(res.headers.get('Content-Disposition'))?.[1] ?? 'download';
  const url = URL.createObjectURL(await res.blob());
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return name;
}

// Makes a picture small enough to keep in the database. WebP keeps a signature's clear background.
export async function shrinkImage(file, max = 1000) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('This picture cannot be opened. Use a PNG, JPG or WebP file.'); });
  const scale = Math.min(1, max / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(picture.width * scale)), height: Math.max(1, Math.round(picture.height * scale)) });
  const pen = canvas.getContext('2d');
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.92);
}

export function today() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
export const showDate = (d) => (d ? d.split('-').reverse().join('-') : '—');
