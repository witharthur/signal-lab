import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import pino from 'pino';
import { randomUUID } from 'node:crypto';
import { HealthModule } from './health/health.module';
import { HttpMetricsInterceptor } from './common/interceptors/http-metrics.interceptor';
import { MetricsModule } from './metrics/metrics.module';
import { PrismaModule } from './prisma/prisma.module';
import { ScenariosModule } from './scenarios/scenarios.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env', '../../.env.local', '../../.env'],
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        base: undefined,
        messageKey: 'message',
        timestamp: pino.stdTimeFunctions.isoTime,
        autoLogging: false,
        genReqId: (request) =>
          request.headers['x-request-id']?.toString() ?? randomUUID(),
        customProps: () => ({
          app: 'signal-lab',
        }),
        serializers: {
          req: (request) => ({
            method: request.method,
            url: request.url,
          }),
          res: (response) => ({
            statusCode: response.statusCode,
          }),
          err: pino.stdSerializers.err,
        },
        formatters: {
          level: (label) => ({
            level: label,
          }),
        },
      },
    }),
    PrismaModule,
    MetricsModule,
    HealthModule,
    ScenariosModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpMetricsInterceptor,
    },
  ],
})
export class AppModule {}
