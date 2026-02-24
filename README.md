# ratelimiter

This small project was created in preparation for a coding interview. It's a simple fixed-window rate limiter written in TypeScript using Bun.
It's using an associative cache to count the number of requests coming from a single client (identified by their IP address). The cache is cleared on-demand on a request if the cache is stale.
Checking for exceeding the rate quota is then as simple as checking if the count chaced for a given user exceeds the maximum allowed limit.
The code is abstracted into two classes - Cache and RateLimiter. The Cache class encapsulates all the logic for reading and writing into the cache as well as clearing it if it's stale (after timeout).
The RateLimiter class encapsulates the logic to check if a given client exceeded their quota and in what time the limit resets.
The code was architectured for clear separation of concerns, for example the Cache and RateLimiter classes are independent of the current system time or the Cache class is separating the interface for the underlying cache provider into methods for easier refactoring when switchiing to another cache provider.

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

To run tests:

```bash
bun test
```
