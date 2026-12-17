import { beforeEach, describe, expect, it, vi } from 'vitest';

import { revalidateCatalog } from './catalog-cache';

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

  it('still invalidates the catalog tag when no tool name is available', () => {
    revalidateCatalog({ categoryName: 'image' });

    expect(mocks.revalidateTag).toHaveBeenCalledWith('catalog');
    expect(mocks.revalidatePath).toHaveBeenCalledWith('/category/image');
  });
});
