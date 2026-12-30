import { Ratelimit } from "@upstash/ratelimit";
import { Redis as UpstashRedis } from "@upstash/redis";
import { redis } from "./cache";

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL ?? "";
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN ?? "";
const useUpstash =
  upstashUrl.length > 0 &&
  !upstashUrl.includes("your-upstash-redis") &&
  upstashToken.length > 0 &&
  upstashToken !== "your_upstash_redis_rest_token";

export const rateLimit = useUpstash
  ? new Ratelimit({
      redis: UpstashRedis.fromEnv(),
      limiter: Ratelimit.slidingWindow(60, "60 s"),
      analytics: true,
      prefix: "Cash-Liquidity:ratelimit",
    })
  : null;

export async function checkRateLimit(identifier: string) {
  if (rateLimit) {
    return rateLimit.limit(identifier);
  }
  const key = `Cash-Liquidity:ratelimit:${identifier}`;
  const limit = 60;
  try {
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, 60);
    }
    const ttl = await redis.ttl(key);
    return {
      success: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      reset: Date.now() + Math.max(ttl, 0) * 1000,
    };
  } catch {
    if (process.env.NODE_ENV === "production") {
      return {
        success: false,
        limit,
        remaining: 0,
        reset: Date.now() + 60_000,
      };
    }
    // Redis is unavailable in local development: allow the request.
    return {
      success: true,
      limit,
      remaining: limit,
      reset: Date.now() + 60_000,
    };
  }
}
