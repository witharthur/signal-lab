import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Registry } from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly registry = new Registry();

  private readonly scenarioRunsTotal = new Counter({
    name: 'scenario_runs_total',
    help: 'Total amount of scenario runs by type and status',
    labelNames: ['type', 'status'],
    registers: [this.registry],
  });

  private readonly scenarioRunDurationSeconds = new Histogram({
    name: 'scenario_run_duration_seconds',
    help: 'Scenario execution latency in seconds',
    labelNames: ['type'],
    buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 3, 5, 8],
    registers: [this.registry],
  });

  private readonly httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'Total amount of HTTP requests handled by the API',
    labelNames: ['method', 'path', 'status_code'],
    registers: [this.registry],
  });

  get contentType(): string {
    return this.registry.contentType;
  }

  incrementScenarioRun(type: string, status: string): void {
    this.scenarioRunsTotal.inc({ type, status });
  }

  observeScenarioDuration(type: string, durationMs: number): void {
    this.scenarioRunDurationSeconds.observe({ type }, durationMs / 1000);
  }

  incrementHttpRequest(
    method: string,
    path: string,
    statusCode: number,
  ): void {
    this.httpRequestsTotal.inc({
      method,
      path,
      status_code: String(statusCode),
    });
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}
