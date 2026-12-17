// Next 14's App Router passes encoded dynamic segments to pages, layouts and metadata.
// Decode one segment once, preserving literal escapes such as the search term "%20".
export default function decodeRouteParam(value = '') {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
