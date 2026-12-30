import { initContract } from "@ts-rest/core";
import { z } from "zod";

const c = initContract();

export const contract = c.router({
  healthCheck: {
    method: "GET",
    path: "/health",
    responses: {
      200: z.object({
        status: z.string(),
        service: z.string(),
      }),
    },
  },
  privateData: {
    method: "GET",
    path: "/private",
    responses: {
      200: z.object({
        message: z.string(),
        user: z.object({
          id: z.string(),
          email: z.string(),
          name: z.string().nullable(),
        }),
      }),
      401: z.object({
        message: z.string(),
      }),
    },
  },
  me: {
    method: "GET",
    path: "/api/me",
    responses: {
      200: z.object({
        user: z.record(z.string(), z.unknown()),
      }),
      401: z.object({
        message: z.string(),
      }),
    },
  },
  ingestTransaction: {
    method: "POST",
    path: "/api/transactions/ingest",
    body: z.record(z.string(), z.unknown()),
    responses: {
      200: z.unknown(),
      201: z.unknown(),
      401: z.object({ message: z.string() }),
      403: z.object({ message: z.string() }),
    },
  },
  forecastLiquidity: {
    method: "POST",
    path: "/api/forecasts/liquidity",
    body: z.record(z.string(), z.unknown()),
    responses: {
      200: z.unknown(),
      401: z.object({ message: z.string() }),
      403: z.object({ message: z.string() }),
    },
  },
  copilotBriefing: {
    method: "POST",
    path: "/api/copilot/briefing",
    body: z.record(z.string(), z.unknown()),
    responses: {
      200: z.unknown(),
      201: z.unknown(),
      400: z.object({ message: z.string() }),
      401: z.object({ message: z.string() }),
    },
  },
  listCopilotBriefings: {
    method: "GET",
    path: "/api/copilot/briefings",
    query: z.object({
      limit: z.string().optional(),
    }),
    responses: {
      200: z.object({
        briefings: z.array(z.unknown()),
      }),
      401: z.object({ message: z.string() }),
    },
  },
  listCases: {
    method: "GET",
    path: "/api/cases",
    query: z.object({
      limit: z.string().optional(),
      offset: z.string().optional(),
    }),
    responses: {
      200: z.unknown(),
      401: z.object({ message: z.string() }),
    },
  },
  enqueueJob: {
    method: "POST",
    path: "/api/jobs",
    body: z.object({
      name: z.enum(["reconcile", "liquidity-forecast", "copilot-briefing"]),
      data: z.record(z.string(), z.unknown()).optional(),
    }),
    responses: {
      200: z.unknown(),
      201: z.unknown(),
      401: z.object({ message: z.string() }),
      403: z.object({ message: z.string() }),
    },
  },
});

export type AppContract = typeof contract;
