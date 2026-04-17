import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { ScenarioRun } from '@prisma/client';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../metrics/metrics.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  addScenarioBreadcrumb,
  captureScenarioException,
} from '../common/observability/sentry';
import { RunScenarioDto, ScenarioType } from './dto/run-scenario.dto';

type ScenarioResult =
  | { id: string; status: string; duration: number }
  | {
      id: string;
      status: string;
      duration: number;
      signal: number;
      message: string;
    };

@Injectable()
export class ScenariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ScenariosService.name);
  }

  async runScenario({ type, name }: RunScenarioDto): Promise<ScenarioResult> {
    const startedAt = Date.now();
    const run = await this.prisma.scenarioRun.create({
      data: {
        type,
        name,
        status: 'running',
      },
    });

    this.logger.info(
      {
        scenarioId: run.id,
        scenarioType: type,
        scenarioName: name,
      },
      'Scenario run started',
    );

    switch (type) {
      case ScenarioType.SUCCESS:
        return this.completeScenario(run, startedAt, 'completed');
      case ScenarioType.SLOW_REQUEST:
        return this.runSlowScenario(run, startedAt);
      case ScenarioType.VALIDATION_ERROR:
        return this.runValidationScenario(run, startedAt);
      case ScenarioType.SYSTEM_ERROR:
        return this.runSystemErrorScenario(run, startedAt);
      case ScenarioType.TEAPOT:
        return this.runTeapotScenario(run, startedAt);
      default:
        throw new BadRequestException('Unsupported scenario type');
    }
  }

  async getRecentRuns(limit: number) {
    const safeLimit = Math.min(Math.max(limit, 1), 20);
    const runs = await this.prisma.scenarioRun.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      take: safeLimit,
    });

    return runs.map((run) => ({
      ...run,
      createdAt: run.createdAt.toISOString(),
    }));
  }

  private async completeScenario(
    run: ScenarioRun,
    startedAt: number,
    status: 'completed',
  ): Promise<ScenarioResult> {
    const duration = Date.now() - startedAt;
    const updatedRun = await this.prisma.scenarioRun.update({
      where: { id: run.id },
      data: {
        status,
        duration,
      },
    });

    this.metricsService.incrementScenarioRun(updatedRun.type, status);
    this.metricsService.observeScenarioDuration(updatedRun.type, duration);

    this.logger.info(
      {
        scenarioId: updatedRun.id,
        scenarioType: updatedRun.type,
        duration,
      },
      'Scenario run completed',
    );

    return {
      id: updatedRun.id,
      status: updatedRun.status,
      duration,
    };
  }

  private async runSlowScenario(
    run: ScenarioRun,
    startedAt: number,
  ): Promise<ScenarioResult> {
    const delayMs = randomDelay(2000, 5000);

    this.logger.warn(
      {
        scenarioId: run.id,
        scenarioType: run.type,
        delayMs,
      },
      'Scenario run intentionally slowed down',
    );

    await sleep(delayMs);

    return this.completeScenario(run, startedAt, 'completed');
  }

  private async runValidationScenario(
    run: ScenarioRun,
    startedAt: number,
  ): Promise<never> {
    const duration = Date.now() - startedAt;
    const errorMessage =
      'Ошибка валидации сценария: проверьте входные данные запроса.';

    await this.prisma.scenarioRun.update({
      where: { id: run.id },
      data: {
        status: 'error',
        duration,
        error: errorMessage,
      },
    });

    this.metricsService.incrementScenarioRun(run.type, 'error');
    this.metricsService.observeScenarioDuration(run.type, duration);
    addScenarioBreadcrumb('Scenario validation failed', {
      scenarioId: run.id,
      scenarioType: run.type,
    });

    this.logger.warn(
      {
        scenarioId: run.id,
        scenarioType: run.type,
        duration,
        error: errorMessage,
      },
      'Scenario run failed validation',
    );

    throw new BadRequestException(errorMessage);
  }

  private async runSystemErrorScenario(
    run: ScenarioRun,
    startedAt: number,
  ): Promise<never> {
    const duration = Date.now() - startedAt;
    const error = new Error('Signal Lab simulated a system failure');

    await this.prisma.scenarioRun.update({
      where: { id: run.id },
      data: {
        status: 'error',
        duration,
        error: error.message,
      },
    });

    this.metricsService.incrementScenarioRun(run.type, 'error');
    this.metricsService.observeScenarioDuration(run.type, duration);
    captureScenarioException(error, {
      scenarioId: run.id,
      scenarioType: run.type,
      duration,
    });

    this.logger.error(
      {
        scenarioId: run.id,
        scenarioType: run.type,
        duration,
        error: error.message,
      },
      'Scenario run crashed with a system error',
    );

    throw new InternalServerErrorException(
      'Сценарий завершился системной ошибкой. Проверьте Sentry и логи.',
    );
  }

  private async runTeapotScenario(
    run: ScenarioRun,
    startedAt: number,
  ): Promise<never> {
    const duration = Date.now() - startedAt;

    await this.prisma.scenarioRun.update({
      where: { id: run.id },
      data: {
        status: 'teapot',
        duration,
        metadata: {
          easter: true,
          signal: 42,
        },
      },
    });

    this.metricsService.incrementScenarioRun(run.type, 'teapot');
    this.metricsService.observeScenarioDuration(run.type, duration);

    this.logger.warn(
      {
        scenarioId: run.id,
        scenarioType: run.type,
        duration,
        signal: 42,
      },
      'Scenario run returned a teapot response',
    );

    throw new HttpException(
      {
        id: run.id,
        status: 'teapot',
        duration,
        signal: 42,
        message: "I'm a teapot",
      },
      HttpStatus.I_AM_A_TEAPOT,
    );
  }
}

function randomDelay(minMs: number, maxMs: number): number {
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
