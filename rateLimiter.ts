class Cache {
  cache: Map<string, number>;
  last_cache_cleanup: number;
  retention_period_s: number;

  constructor(retention_period_s: number, now: number) {
    this.cache = new Map<string, number>();
    this.last_cache_cleanup = now;
    this.retention_period_s = retention_period_s;
  }

  getRetentionPeriod() {
    return this.retention_period_s;
  }

  getLastCleanup() {
    return this.last_cache_cleanup;
  }

  // cache interface separation
  clear(now: number) {
    this.cache.clear();
    this.last_cache_cleanup = now;
  }

  /** Returns true if the cache is expired and should be cleared */
  checkForStaleness(now: number): boolean {
    return now - this.last_cache_cleanup >= this.retention_period_s * 1000;
  }

  /** If the cache is stale, clears it */
  clearIfStale(now: number) {
    if (this.checkForStaleness(now)) {
      this.clear(now);
    }

    return this.last_cache_cleanup;
  }

  // cache interface separation
  getClientHits(client: string): number {
    return this.cache.get(client) || 0;
  }

  // cache interface separation
  setClientHits(client: string, value: number) {
    return this.cache.set(client, value);
  }

  /** Clears the cache if stale, updates the clients hit count and returns the client's new hit counts and the seconds unitl the next cache clear. */
  updateClientHits(
    client: string,
    now: number,
  ): { hits: number; cache_clear_in_s: number } {
    // clear the cache if it's stale
    const last_cache_cleanup = this.clearIfStale(now);
    const cache_clear_in_s =
      this.retention_period_s - Math.round((now - last_cache_cleanup) / 1000);

    // the the client's hit count, fallback to zero if not present in cache
    let hits = this.getClientHits(client);
    if (!hits) {
      hits = 0;
    }

    // update the client's hit count
    hits += 1;
    this.setClientHits(client, hits);

    return {
      hits,
      cache_clear_in_s,
    };
  }
}

class RateLimiter {
  cache: Cache;
  max_req_per_period: number;

  constructor(cache: Cache, max_req_per_period: number) {
    this.cache = cache;
    this.max_req_per_period = max_req_per_period;
  }

  getClientStatus(client: string) {
    return this.max_req_per_period - this.cache.getClientHits(client);
  }

  /** Updates the cache with the new client hit and returns true if they're over the quote or false it their within the quota. */
  checkAndUpdate(client: string, now: number) {
    const { hits, cache_clear_in_s } = this.cache.updateClientHits(client, now);
    return { is_over_q: hits > this.max_req_per_period, cache_clear_in_s };
  }
}

export { Cache, RateLimiter };
