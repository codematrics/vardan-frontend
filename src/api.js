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

export function today() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
export const showDate = (d) => (d ? d.split('-').reverse().join('-') : '—');
