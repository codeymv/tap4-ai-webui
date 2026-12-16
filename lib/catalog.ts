export type ToolSort = 'latest' | 'top';
export type ToolView = 'grid' | 'list';

type ParamValue = string | string[] | undefined | null;

function firstValue(value: ParamValue): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

export function parseSort(value: ParamValue): ToolSort {
  return firstValue(value) === 'top' ? 'top' : 'latest';
}

export function parseView(value: ParamValue, fallback: ToolView = 'grid'): ToolView {
  const raw = firstValue(value);
  if (raw === 'grid' || raw === 'list') return raw;
  return fallback;
}

export function parseTag(value: ParamValue): string | undefined {
  const raw = firstValue(value)?.trim();
  if (!raw) return undefined;
  return raw.slice(0, 60);
}

export function sortToOrder(sort: ToolSort) {
  return sort === 'top' ? ('rating_desc' as const) : ('collection_time_desc' as const);
}

export function buildCatalogHref(
  basePath: string,
  options: { sort?: ToolSort; view?: ToolView; tag?: string } = {},
): string {
  const params = new URLSearchParams();
  if (options.sort) params.set('sort', options.sort);
  if (options.view) params.set('view', options.view);
  if (options.tag) params.set('tag', options.tag);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
