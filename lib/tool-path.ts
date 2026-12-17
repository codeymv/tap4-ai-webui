// The database stores the raw name, including any literal percent signs.
export default function toolPath(name: string) {
  return `/ai/${encodeURIComponent(name)}`;
}
