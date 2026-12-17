import { defineCloudflareConfig } from '@opennextjs/cloudflare/config';
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache';
import doQueue from '@opennextjs/cloudflare/overrides/queue/do-queue';
import doShardedTagCache from '@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache';

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  // Required for `revalidateTag` / `revalidatePath`: the default "dummy" tag cache
  // and queue make both calls no-ops in production.
  tagCache: doShardedTagCache({ baseShardSize: 1 }),
  queue: doQueue,
});
