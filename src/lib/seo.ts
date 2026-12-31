export function canonicalUrl(
  pathname: string,
  site: URL | undefined,
): string | undefined {
  return site ? new URL(pathname, site).href : undefined;
}

export function robotsDirective(
  indexable: boolean,
  site: URL | undefined,
): string {
  return indexable && site ? "index, follow" : "noindex, nofollow";
}
