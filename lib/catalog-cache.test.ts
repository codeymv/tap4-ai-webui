import { beforeEach, describe, expect, it, vi } from 'vitest';

import { revalidateCatalog, revalidateCatalogBatch } from './catalog-cache';

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: mocks.revalidatePath,
  revalidateTag: mocks.revalidateTag,
}));

describe('revalidateCatalog', () => {
  beforeEach(() => {
    mocks.revalidatePath.mockReset();
    mocks.revalidateTag.mockReset();
  });

  it('invalidates the catalog cache tag after a published write', () => {
    revalidateCatalog({ categoryName: 'image', toolName: 'space name' });

    expect(mocks.revalidateTag).toHaveBeenCalledTimes(1);
    expect(mocks.revalidateTag).toHaveBeenCalledWith('catalog');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/explore');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/category/image');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/ai/space%20name');
  });

  it('deduplicates routes and invalidates the tag once for a batch', () => {
    revalidateCatalogBatch([
      { categoryName: 'image', toolName: 'space name' },
      { categoryName: 'image', toolName: 'other tool' },
      { categoryName: 'writing', toolName: 'space name' },
    ]);

    expect(mocks.revalidateTag).toHaveBeenCalledTimes(1);
    expect(mocks.revalidateTag).toHaveBeenCalledWith('catalog');
    expect(mocks.revalidatePath.mock.calls.filter(([path]) => path === '/')).toHaveLength(1);
    expect(mocks.revalidatePath.mock.calls.filter(([path]) => path === '/category/image')).toHaveLength(1);
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/category/writing');
    expect(mocks.revalidatePath.mock.calls.filter(([path]) => path === '/ai/space%20name')).toHaveLength(1);
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/ai/other%20tool');
  });

  it('still invalidates the catalog tag when no tool name is available', () => {
    revalidateCatalog({ categoryName: 'image' });

    expect(mocks.revalidateTag).toHaveBeenCalledWith('catalog');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/category/image');
  });
});
