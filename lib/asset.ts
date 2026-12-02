const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/+$/, '');

export function assetUrl(url: string): string {
  return url.startsWith('/') && !url.startsWith('//') ? `${basePath}${url}` : url;
}

export function sitePath(pathname: string): string {
  const path = basePath && (pathname === basePath || pathname.startsWith(`${basePath}/`))
    ? pathname.slice(basePath.length)
    : pathname;
  return path.replace(/\/+$/, '') || '/';
}
