// Chromium's new-tab Lens form posts an encoded_image file or navigates with an image URL.
const endpoint = 'https://lens.google.com/v3/upload';
export const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/tiff', 'image/avif', 'image/heic', 'image/heif'];

export function validImage(files) {
  return files.length === 1 && imageTypes.includes(files[0].type)
    && files[0].size > 0 && files[0].size <= 20 * 1024 * 1024;
}

export function buildLensUrl(locale, { imageUrl, query, aiMode } = {}) {
  const url = new URL(endpoint);
  if (imageUrl !== undefined) {
    try {
      const image = new URL(imageUrl);
      if (!['http:', 'https:'].includes(image.protocol) || image.username || image.password) return '';
      if (encodeURIComponent(image.href).length > 2000) return '';
      url.searchParams.set('url', image.href);
    } catch {
      return '';
    }
  }
  url.searchParams.set('ep', imageUrl === undefined ? 'cntpubb' : 'cntpubu');
  url.searchParams.set('hl', locale);
  url.searchParams.set('st', Date.now().toString());
  url.searchParams.set('re', 'df');
  url.searchParams.set('s', '4');
  if (query?.trim()) url.searchParams.set('q', query.trim());
  if (aiMode) url.searchParams.set('udm', '50');
  return url.href;
}
