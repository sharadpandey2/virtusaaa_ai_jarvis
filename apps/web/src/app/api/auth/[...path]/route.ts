import { getAuth } from "@/lib/auth/server";

type RouteContext = { params: Promise<{ path: string[] }> };
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function handle(request: Request, context: RouteContext, method: Method) {
  try {
    return await getAuth().handler()[method](request, context);
  } catch {
    return new Response("Auth is not configured", { status: 500 });
  }
}

export const GET = (request: Request, context: RouteContext) => handle(request, context, "GET");
export const POST = (request: Request, context: RouteContext) => handle(request, context, "POST");
export const PUT = (request: Request, context: RouteContext) => handle(request, context, "PUT");
export const PATCH = (request: Request, context: RouteContext) => handle(request, context, "PATCH");
export const DELETE = (request: Request, context: RouteContext) => handle(request, context, "DELETE");
