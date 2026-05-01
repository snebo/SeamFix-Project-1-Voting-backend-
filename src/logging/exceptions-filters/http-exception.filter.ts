import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Request } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();

    const request = ctx.getRequest<Request>();

    if (exception instanceof HttpException) {
      const httpStatus = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      const responseBody =
        typeof exceptionResponse === 'object' && exceptionResponse !== null
          ? {
              ...exceptionResponse,
              timestamp: new Date().toISOString(),
              path: httpAdapter.getRequestUrl(request) as string,
            }
          : {
              statusCode: httpStatus,
              message: exceptionResponse,
              timestamp: new Date().toISOString(),
              path: httpAdapter.getRequestUrl(request) as string,
            };

      httpAdapter.reply(ctx.getResponse(), responseBody, httpStatus);
    } else {
      httpAdapter.reply(
        ctx.getResponse(),
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error',
          timestamp: new Date().toISOString(),
          path: httpAdapter.getRequestUrl(request) as string,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
