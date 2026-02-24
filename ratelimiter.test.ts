import { expect, test } from "bun:test";

import { Cache, RateLimiter } from "./rateLimiter";

test("first hit", () => {
  const now = 0;
  const timeout = 10;
  const max_reqs = 3;
  const cache = new Cache(timeout, now);
  const ratelim = new RateLimiter(cache, max_reqs);

  const mock_client = "client1";

  expect(ratelim.getClientStatus(mock_client)).toBe(max_reqs);

  expect(ratelim.checkAndUpdate(mock_client, now + 1000)).toMatchObject({
    is_over_q: false,
    cache_clear_in_s: timeout - 1,
  });
});

test("exceed the limit", () => {
  let now = 0;
  const timeout = 10;
  const max_reqs = 3;
  const cache = new Cache(timeout, now);
  const ratelim = new RateLimiter(cache, max_reqs);

  const mock_client = "client1";

  for (let i = 1; i <= max_reqs; i++) {
    now += 1000;
    expect(ratelim.checkAndUpdate(mock_client, now)).toMatchObject({
      is_over_q: false,
      cache_clear_in_s: timeout - i,
    });
  }
  now += 1000;

  const { is_over_q } = ratelim.checkAndUpdate(mock_client, now);
  expect(is_over_q).toBe(true);
});

test("limit reset", () => {
  let now = 0;
  const timeout = 10;
  const max_reqs = 3;
  const cache = new Cache(timeout, now);
  const ratelim = new RateLimiter(cache, max_reqs);

  const mock_client = "client1";

  for (let i = 1; i <= max_reqs; i++) {
    now += 1000;
    expect(ratelim.checkAndUpdate(mock_client, now)).toMatchObject({
      is_over_q: false,
      cache_clear_in_s: timeout - i,
    });
  }
  now += 1000;

  expect(ratelim.checkAndUpdate(mock_client, timeout * 1000)).toMatchObject({
    is_over_q: false,
    cache_clear_in_s: timeout,
  });
});
