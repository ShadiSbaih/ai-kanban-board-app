import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(error: unknown, host: ArgumentsHost) {
    let status = 500;
    let message = "Internal server error";

    if (error instanceof HttpException) {
      status = error.getStatus();
      message = error.message;
    } else if (error && typeof error === "object" && "code" in error) {
      if (error.code === "P2002") {
        status = 409;
        message = "Resource already exists";
      }
      if (error.code === "P2025") {
        status = 404;
        message = "Resource not found";
      }
    }

    if (status === 500) this.logger.error(error);
    this.adapterHost.httpAdapter.reply(
      host.switchToHttp().getResponse(),
      { error: message },
      status,
    );
  }
}
