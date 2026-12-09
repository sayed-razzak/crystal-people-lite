const version = process.env.NEXT_PUBLIC_ARTWORK_VERSION;

export function artworkUrl(path: string) {
  return version ? `${path}?v=${version}` : path;
}
