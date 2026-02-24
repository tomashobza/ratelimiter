import { serve } from "bun";
import { Cache, RateLimiter } from "./rateLimiter";

const now = Date.now();
const cache = new Cache(10, now);
const ratelim = new RateLimiter(cache, 3);

const server = Bun.serve({
  port: 3000,
  routes: {
    "/status/:clientId": (req) => {
      const clientId: string = req.params.clientId;
      const remaining_hits = ratelim.getClientStatus(clientId);
      return Response.json({
        clientId,
        remaining_hits,
      });
    },
  },
  fetch(request, server) {
    const req_ip = server.requestIP(request);
    const req_ip_addr = req_ip?.address;

    const now = Date.now();

    if (req_ip_addr) {
      const { is_over_q, cache_clear_in_s } = ratelim.checkAndUpdate(
        req_ip_addr,
        now,
      );

      if (is_over_q) {
        console.log(`${req_ip_addr} reached quota`);
        return new Response("Too many requests.", {
          status: 429,
          statusText: "Too Many Requests",
          headers: {
            "Content-Type": "text/plain",
            "Retry-After": `${Math.round(cache_clear_in_s)}`,
          },
        });
      }

      return new Response("Welcome to Bun!", {
        headers: {
          "X-RateLimit-Remaining": `${ratelim.getClientStatus(req_ip_addr)}`,
        },
      });
    }

    return new Response("Welcome to Bun!");
  },
});

console.log(`Listening on ${server.url}`);
