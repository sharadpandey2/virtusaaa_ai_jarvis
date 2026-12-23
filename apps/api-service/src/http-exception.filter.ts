import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";

type ErrorRequest = { requestId?: string; headers?: Record<string, string | string[] | undefined> };
type ErrorResponse = { status: (code: number) => { json: (body: unknown) => void } };

/** Standard error envelope: { code, message, requestId }. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<ErrorResponse>();
    const req = ctx.getRequest<ErrorRequest>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    let code = "INTERNAL_ERROR";
    let message = "Unexpected error";
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      code = exception.getStatus() >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR";
      if (typeof body === "string") message = body;
      else if (body && typeof body === "object" && "message" in body) {
        const m = (body as { message?: unknown }).message;
        message = Array.isArray(m) ? m.join(", ") : String(m ?? exception.message);
      }
    } else if (exception instanceof Error) {
      message = exception.message || message;
    }

    const headerId = req.headers?.["x-request-id"];
    const requestId = req.requestId ?? (Array.isArray(headerId) ? headerId[0] : headerId) ?? null;

    res.status(status).json({ code, message, requestId });
  }
}
