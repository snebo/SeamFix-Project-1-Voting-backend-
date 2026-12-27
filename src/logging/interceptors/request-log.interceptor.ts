import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { RequestLog } from '../../database/entities';
import { Repository } from 'typeorm';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';
import { redact } from '../redact';

interface HttpError {
  status?: number;
  message: string;
}

@Injectable()
export class RequestLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');
  private readonly isDev: boolean;

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(RequestLog)
    private readonly requestLogRepo: Repository<RequestLog>,
  ) {
    this.isDev = this.config.get<string>('NODE_ENV') === 'development';
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const startTime = Date.now();

    (req as Request & { requestId: string }).requestId = requestId;

    return next.handle().pipe(
      tap({
        next: (responseBody: unknown) => {
          const statusCode = res.statusCode;
          const durationMs = Date.now() - startTime;

          if (this.isDev) {
            this.logger.debug(
              `[${requestId}] ${req.method} ${req.url} → ${statusCode} (${durationMs}ms)`,
            );
          }

          this.saveLog({
            requestId,
            method: req.method,
            url: req.url,
            userAgent: (req.headers['user-agent'] as string) ?? null,
            ip: req.ip,
            requestBody: redact((req.body ?? null) as Record<string, unknown>),
            responseBody: redact(
              (responseBody ?? null) as Record<string, unknown>,
            ),
            statusCode,
            durationMs,
          }).catch((err: unknown) =>
            this.logger.error('Failed to save request log', err),
          );
        },
        error: (err: unknown) => {
          const error = err as HttpError;
          const durationMs = Date.now() - startTime;
          const statusCode = error.status ?? 500;

          if (this.isDev) {
            this.logger.warn(
              `[${requestId}] ${req.method} ${req.url} → ${statusCode} ERROR (${durationMs}ms): ${error.message}`,
            );
          }

          this.saveLog({
            requestId,
            method: req.method,
            url: req.url,
            userAgent: (req.headers['user-agent'] as string) ?? null,
            ip: req.ip,
            requestBody: redact((req.body ?? null) as Record<string, unknown>),
            responseBody: { error: error.message },
            statusCode,
            durationMs,
          }).catch((saveErr: unknown) =>
            this.logger.error('Failed to save error log', saveErr),
          );
        },
      }),
    );
  }

  private async saveLog(data: Partial<RequestLog>): Promise<void> {
    const log = this.requestLogRepo.create(data);
    await this.requestLogRepo.save(log);
  }

  async getLogs(): Promise<RequestLog[]> {
    //TODO: add a cron job to delete logs past 3days old
    return await this.requestLogRepo.find();
  }
}
