import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { finalize, tap } from 'rxjs/operators';
import { MetricsService } from '../../metrics/metrics.service';

@Injectable()
export class HttpMetricsInterceptor implements NestInterceptor {
  constructor(private readonly metricsService: MetricsService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    let statusCode = response.statusCode;

    return next.handle().pipe(
      tap({
        error: (error: unknown) => {
          statusCode =
            error instanceof HttpException ? error.getStatus() : 500;
        },
      }),
      finalize(() => {
        this.metricsService.incrementHttpRequest(
          request.method,
          getRequestPath(request),
          statusCode,
        );
      }),
    );
  }
}

function getRequestPath(request: Request): string {
  const originalUrl = request.originalUrl.split('?')[0];
  const routePath =
    typeof request.route?.path === 'string' ? request.route.path : '';

  if (!routePath) {
    return originalUrl || '/';
  }

  const normalized = `${request.baseUrl}/${routePath}`
    .replace(/\/+/g, '/')
    .replace(/\/$/, '');

  return normalized || '/';
}
