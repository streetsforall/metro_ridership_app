/**
 * Builds the URL of a file in `public/`; pass a bare filename, because a leading slash
 * drops the base path.
 */
export function assetUrl(
  path: string,
  base: string = import.meta.env.BASE_URL,
  from: string = document.baseURI,
): string {
  // `URL` keeps the base path only when it ends in a slash.
  const dir = base.endsWith('/') ? base : `${base}/`;
  return new URL(path, new URL(dir, from)).href;
}
