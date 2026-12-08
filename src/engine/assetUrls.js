export const DEFAULT_ASSET_BASE =
  'https://raw.githubusercontent.com/shiyuzi-ship-it/umamusumedb/main/public/img';
export const DEFAULT_UMATOOLS_ASSET_BASE = 'https://daftuyda.moe';

function readEnv(key) {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    return String(import.meta.env[key]);
  }
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return String(process.env[key]);
  }
  return '';
}

function stripTrailingSlash(url) {
  return String(url || '').replace(/\/+$/, '');
}

export function getAssetBase() {
  return stripTrailingSlash(readEnv('VITE_ASSET_BASE') || DEFAULT_ASSET_BASE);
}

export function getUmaToolsAssetBase() {
  return stripTrailingSlash(
    readEnv('VITE_UMATOOLS_ASSET_BASE') || DEFAULT_UMATOOLS_ASSET_BASE
  );
}

export function getCharacterImageUrl(rawId) {
  if (!rawId) return '';
  return `${getAssetBase()}/characters/${rawId}.webp`;
}

export function getSupportCardImageUrl(rawId) {
  if (!rawId) return '';
  return `${getAssetBase()}/cards/${rawId}.webp`;
}

export function resolveUmaToolsAssetUrl(path) {
  if (!path) return '';
  const text = String(path);
  if (text.startsWith('http://') || text.startsWith('https://')) return text;
  const normalized = text.startsWith('/') ? text : `/${text}`;
  return `${getUmaToolsAssetBase()}${normalized}`;
}
