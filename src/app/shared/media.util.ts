import { environment } from '../../environments/environment';

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const base = environment.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
  return `${base}${url.startsWith('/') ? url : '/' + url}`;
}

export function parseMediaUrls(value?: string | string[] | null): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.filter(Boolean).map(u => resolveMediaUrl(String(u).trim())).filter(Boolean);
  }
  const raw = String(value).trim();
  if (!raw) return [];
  const parts = raw.includes(';') ? raw.split(';') : [raw];
  return parts.map(u => resolveMediaUrl(u.trim())).filter(Boolean);
}
