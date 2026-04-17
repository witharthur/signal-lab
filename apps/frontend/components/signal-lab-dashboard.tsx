"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Clock3,
  Database,
  Gauge,
  Logs,
  Radar,
  Server,
  Siren,
  TestTubeDiagonal,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { getHealthStatus, getScenarioRuns, runScenario } from "@/lib/api";
import type { ScenarioRun, ScenarioType } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ScenarioDefinition = {
  value: ScenarioType;
  label: string;
  title: string;
  httpStatus: string;
  severity: "success" | "warning" | "danger";
  signalSummary: string;
  description: string;
};

const scenarioOptions: ReadonlyArray<ScenarioDefinition> = [
  {
    value: "success",
    label: "SUCCESS",
    title: "Успешный ответ",
    httpStatus: "200 OK",
    severity: "success",
    signalSummary: "metric + info log",
    description:
      "Фиксирует успешный проход, пишет info-лог и увеличивает счётчики Prometheus.",
  },
  {
    value: "validation_error",
    label: "VALIDATION_ERROR",
    title: "Ошибка валидации",
    httpStatus: "400 Bad Request",
    severity: "warning",
    signalSummary: "warn log + breadcrumb",
    description:
      "Возвращает контролируемую ошибку запроса, пишет warn-лог и добавляет breadcrumb в Sentry.",
  },
  {
    value: "system_error",
    label: "SYSTEM_ERROR",
    title: "Системная ошибка",
    httpStatus: "500 Internal Server Error",
    severity: "danger",
    signalSummary: "error log + exception",
    description:
      "Сценарий аварийного пути: error-лог, ошибка API и отправка exception в Sentry.",
  },
  {
    value: "slow_request",
    label: "SLOW_REQUEST",
    title: "Медленный запрос",
    httpStatus: "200 OK",
    severity: "warning",
    signalSummary: "latency spike",
    description:
      "Искусственно задерживает ответ на 2-5 секунд, чтобы было видно всплеск latency.",
  },
  {
    value: "teapot",
    label: "TEAPOT",
    title: "Бонусный teapot",
    httpStatus: "418 I'm a teapot",
    severity: "warning",
    signalSummary: "custom payload",
    description:
      "Нестандартный ответ с HTTP 418 и пользовательскими метаданными для проверки edge-case обработки.",
  },
];

const formSchema = z.object({
  type: z.enum([
    "success",
    "validation_error",
    "system_error",
    "slow_request",
    "teapot",
  ]),
  name: z
    .string()
    .trim()
    .max(80, "Название не должно быть длиннее 80 символов.")
    .optional()
    .or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

export function SignalLabDashboard() {
  const queryClient = useQueryClient();
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "success",
      name: "",
    },
  });

  const selectedType = form.watch("type");
  const scenarioName = form.watch("name");
  const selectedScenario =
    scenarioOptions.find((option) => option.value === selectedType) ??
    scenarioOptions[0];

  const healthQuery = useQuery({
    queryKey: ["health-status"],
    queryFn: getHealthStatus,
    refetchInterval: 10_000,
  });

  const runsQuery = useQuery({
    queryKey: ["scenario-runs"],
    queryFn: () => getScenarioRuns(20),
    refetchInterval: 5_000,
  });

  const runScenarioMutation = useMutation({
    mutationFn: runScenario,
    onSuccess: (result, variables) => {
      toast.success("Сценарий выполнен", {
        description: `Статус ${result.status}, длительность ${formatDuration(result.duration)}.`,
      });
      form.reset({
        type: variables.type,
        name: "",
      });
    },
    onError: (error) => {
      toast.error("Сценарий завершился ошибкой", {
        description: error.message,
      });
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["scenario-runs"] }),
        queryClient.invalidateQueries({ queryKey: ["health-status"] }),
      ]);
    },
  });

  const runs = runsQuery.data ?? [];
  const latestRun = runs[0] ?? null;
  const completedRuns = runs.filter((run) => run.status === "completed").length;
  const errorRuns = runs.filter((run) => run.status === "error").length;
  const averageDuration = getAverageDuration(runs);

  const grafanaBase =
    process.env.NEXT_PUBLIC_GRAFANA_URL ?? "http://localhost:3100";
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";
  const lokiQuery = process.env.NEXT_PUBLIC_LOKI_QUERY ?? '{app="signal-lab"}';

  const requestPreview = JSON.stringify(
    {
      type: selectedScenario.value,
      ...(scenarioName?.trim() ? { name: scenarioName.trim() } : {}),
    },
    null,
    2,
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1520px] flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8">
      <section className="grid gap-6 xl:grid-cols-[1.35fr_0.9fr]">
        <Card className="overflow-hidden">
          <CardContent className="space-y-6 pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[color:var(--accent-soft)] text-[color:var(--accent)]">
                Signal Lab
              </Badge>
              <StatusPill
                label={healthQuery.data?.status === "ok" ? "API healthy" : "API sync"}
                tone={healthQuery.data?.status === "ok" ? "success" : "neutral"}
              />
              <StatusPill label="PostgreSQL history" tone="neutral" />
              <StatusPill label="Prometheus / Loki / Grafana" tone="neutral" />
            </div>

            <div className="space-y-4">
              <div className="technical-rule pt-4" />
              <p className="panel-label">Operations console</p>
              <h1 className="max-w-5xl text-4xl font-semibold leading-[1.02] tracking-[-0.06em] text-balance sm:text-5xl lg:text-[4.3rem]">
                Генерация сигналов для API, логов, latency и error-path из одной
                контрольной панели.
              </h1>
              <p className="max-w-3xl text-base leading-7 text-[color:var(--muted-foreground)] sm:text-lg">
                Интерфейс построен как рабочая консоль: запускайте сценарии,
                проверяйте историю записей в PostgreSQL и переходите к реальным
                поверхностям наблюдаемости без лишней витрины.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <MetricTile
                icon={Server}
                label="API"
                value={healthQuery.data?.status === "ok" ? "ONLINE" : "SYNC"}
                detail={
                  healthQuery.data
                    ? formatDateTime(healthQuery.data.timestamp)
                    : "Ожидаем ответ /api/health"
                }
              />
              <MetricTile
                icon={Database}
                label="RUNS"
                value={`${runs.length}`}
                detail="Последние 20 записей из history endpoint"
              />
              <MetricTile
                icon={AlertTriangle}
                label="ERRORS"
                value={`${errorRuns}`}
                detail="Запуски со статусом error в текущем окне"
              />
              <MetricTile
                icon={Clock3}
                label="AVG"
                value={averageDuration}
                detail="Средняя длительность по доступной истории"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden bg-[linear-gradient(180deg,#122033_0%,#0e1726_100%)] text-white">
          <CardHeader className="border-white/10">
            <p className="panel-label text-white/60">Runbook</p>
            <CardTitle className="text-white">Операционный маршрут</CardTitle>
            <CardDescription className="text-white/68">
              Минимальный путь, чтобы быстро проверить, что весь контур сигнала
              живой и связан между собой.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[
              "Запустить один из сценариев через POST /api/scenarios/run.",
              "Убедиться, что запись появилась в истории и сохранилась в PostgreSQL.",
              "Открыть /metrics и проверить изменение scenario_runs_total.",
              "Перейти в Grafana dashboard или Loki Explore для проверки следов.",
              "Для SYSTEM_ERROR подтвердить exception в Sentry при наличии DSN.",
            ].map((item, index) => (
              <div
                key={item}
                className="rounded-[14px] border border-white/10 bg-white/5 px-4 py-3 leading-6 text-white/84"
              >
                <span className="mr-2 font-mono text-white/50">
                  0{index + 1}
                </span>
                {item}
              </div>
            ))}

            <div className="grid gap-3 pt-3">
              <SurfaceShortcut
                href={`${apiBase}/metrics`}
                title="Prometheus metrics"
                subtitle="Сырые counters и histogram"
              />
              <SurfaceShortcut
                href={`${grafanaBase}/d/signal-lab-dashboard/signal-lab-overview?orgId=1&refresh=5s`}
                title="Grafana dashboard"
                subtitle="Готовый обзорный экран"
              />
              <SurfaceShortcut
                href={`${grafanaBase}/explore`}
                title="Loki Explore"
                subtitle={lokiQuery}
              />
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <Card>
          <CardHeader>
            <p className="panel-label">Scenario runner</p>
            <CardTitle>Запуск сценария</CardTitle>
            <CardDescription>
              Форма работает через React Hook Form, запрос уходит через TanStack
              Query mutation, а результат фиксируется в backend history.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 xl:grid-cols-[0.95fr_0.85fr]">
            <form
              className="grid gap-5"
              onSubmit={form.handleSubmit(async (values) => {
                await runScenarioMutation.mutateAsync({
                  type: values.type,
                  name: values.name || undefined,
                });
              })}
            >
              <div className="grid gap-2">
                <label htmlFor="scenario-type" className="panel-label">
                  Тип сценария
                </label>
                <Controller
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="scenario-type">
                        <SelectValue placeholder="Выберите сценарий" />
                      </SelectTrigger>
                      <SelectContent>
                        {scenarioOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="grid gap-2">
                <label htmlFor="scenario-name" className="panel-label">
                  Название запуска
                </label>
                <Input
                  id="scenario-name"
                  placeholder="Например: smoke-cycle-01"
                  {...form.register("name")}
                />
                <FieldError message={form.formState.errors.name?.message} />
              </div>

              <div className="rounded-[16px] border border-[color:var(--line)] bg-black/[0.02] p-4">
                <div className="mb-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="panel-label">Выбранный сценарий</p>
                    <p className="mt-2 text-lg font-semibold tracking-[-0.03em]">
                      {selectedScenario.title}
                    </p>
                  </div>
                  <Badge variant={getSeverityBadge(selectedScenario.severity)}>
                    {selectedScenario.label}
                  </Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailCell label="HTTP" value={selectedScenario.httpStatus} />
                  <DetailCell
                    label="Primary signal"
                    value={selectedScenario.signalSummary}
                  />
                </div>
                <p className="mt-3 text-sm leading-6 text-[color:var(--muted-foreground)]">
                  {selectedScenario.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="submit"
                  size="lg"
                  disabled={runScenarioMutation.isPending}
                >
                  <TestTubeDiagonal className="h-4 w-4" />
                  {runScenarioMutation.isPending
                    ? "Выполняется..."
                    : "Запустить сценарий"}
                </Button>
                <span className="text-sm text-[color:var(--muted-foreground)]">
                  Endpoint: <code className="font-mono">POST /api/scenarios/run</code>
                </span>
              </div>
            </form>

            <div className="grid gap-4">
              <div className="rounded-[16px] border border-[color:var(--line)] bg-[#0f1726] p-4 text-white">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="panel-label text-white/56">Request preview</p>
                  <Badge className="border-white/14 bg-white/6 text-white/72">
                    JSON
                  </Badge>
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[12px] leading-6 text-white/86">
                  {requestPreview}
                </pre>
              </div>

              <div className="rounded-[16px] border border-[color:var(--line)] bg-black/[0.02] p-4">
                <p className="panel-label">Последнее событие</p>
                {latestRun ? (
                  <div className="mt-3 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm">{latestRun.type}</span>
                      <StatusBadge status={latestRun.status} />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <DetailCell
                        label="Duration"
                        value={
                          latestRun.duration
                            ? formatDuration(latestRun.duration)
                            : "n/a"
                        }
                      />
                      <DetailCell
                        label="Timestamp"
                        value={formatDateTime(latestRun.createdAt)}
                      />
                    </div>
                    <p className="text-sm leading-6 text-[color:var(--muted-foreground)]">
                      {latestRun.error ??
                        latestRun.name ??
                        "Без пользовательского названия."}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm leading-6 text-[color:var(--muted-foreground)]">
                    История пока пустая. Первый запуск сразу появится здесь и в
                    таблице ниже.
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <MiniStat
                  label="Completed"
                  value={`${completedRuns}`}
                  tone="success"
                />
                <MiniStat label="Errors" value={`${errorRuns}`} tone="danger" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <p className="panel-label">Observability surfaces</p>
            <CardTitle>Ссылки и точки входа</CardTitle>
            <CardDescription>
              Все рабочие поверхности наблюдаемости собраны в одном месте.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <SurfaceLink
              icon={Gauge}
              title="Grafana dashboard"
              href="/grafana/d/signal-lab-dashboard/signal-lab-overview?orgId=1&refresh=5s"
              targetLabel="dashboard"
              description="Преднастроенный обзор метрик и активности сервиса."
            />
            <SurfaceLink
              icon={Radar}
              title="Prometheus metrics"
              href={`${apiBase}/metrics`}
              targetLabel="/metrics"
              description="Сырые counters и histogram на backend endpoint."
            />
            <SurfaceLink
              icon={Logs}
              title="Loki Explore"
              href={`${grafanaBase}/explore`}
              targetLabel={lokiQuery}
              description="Фильтруйте логи по labels вроде scenarioType и status."
            />
            <SurfaceLink
              icon={Siren}
              title="Sentry"
              href="https://sentry.io"
              targetLabel="external"
              description="Для SYSTEM_ERROR событие появится при наличии рабочего DSN."
            />
            <SurfaceLink
              icon={Activity}
              title="Health endpoint"
              href={`${apiBase}/api/health`}
              targetLabel="/api/health"
              description="Быстрая проверка статуса приложения и времени отклика."
            />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.18fr_0.82fr]">
        <Card>
          <CardHeader>
            <p className="panel-label">Execution history</p>
            <CardTitle>История запусков</CardTitle>
            <CardDescription>
              Последние записи приходят из <code className="font-mono">GET /api/scenarios/runs</code>
              {" "}и обновляются автоматически каждые 5 секунд.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="hidden grid-cols-[1.35fr_0.65fr_0.65fr_0.9fr] gap-4 border-b border-[color:var(--line)] pb-3 text-[11px] font-mono uppercase tracking-[0.08em] text-[color:var(--muted-foreground)] md:grid">
              <span>Scenario</span>
              <span>Status</span>
              <span>Duration</span>
              <span>Timestamp</span>
            </div>
            {runsQuery.isLoading ? (
              <EmptyState message="Загружаем историю запусков..." />
            ) : runs.length === 0 ? (
              <EmptyState message="История пока пуста. Выполните первый сценарий." />
            ) : (
              runs.map((run) => <HistoryRow key={run.id} run={run} />)
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <p className="panel-label">Signal matrix</p>
            <CardTitle>Каталог сценариев</CardTitle>
            <CardDescription>
              Сводка по HTTP-ответу, типу следа и ожидаемому поведению системы.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {scenarioOptions.map((scenario) => (
              <ScenarioRow key={scenario.value} scenario={scenario} />
            ))}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

function MetricTile({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-[16px] border border-[color:var(--line)] bg-black/[0.02] p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="panel-label">{label}</span>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[color:var(--accent-soft)] text-[color:var(--accent)]">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-4 font-mono text-2xl font-medium tracking-[-0.04em]">
        {value}
      </p>
      <p className="mt-2 text-sm leading-6 text-[color:var(--muted-foreground)]">
        {detail}
      </p>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "danger";
}) {
  const toneClasses =
    tone === "success"
      ? "border-[color:var(--success-border)] bg-[color:var(--success-bg)] text-[color:var(--success-fg)]"
      : "border-[color:var(--danger-border)] bg-[color:var(--danger-bg)] text-[color:var(--danger-fg)]";

  return (
    <div className={`rounded-[16px] border p-4 ${toneClasses}`}>
      <p className="panel-label !text-current/70">{label}</p>
      <p className="mt-2 font-mono text-2xl font-medium">{value}</p>
    </div>
  );
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: "neutral" | "success";
}) {
  const toneClasses =
    tone === "success"
      ? "border-[color:var(--success-border)] bg-[color:var(--success-bg)] text-[color:var(--success-fg)]"
      : "border-[color:var(--line)] bg-black/[0.03] text-[color:var(--muted-foreground)]";

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] ${toneClasses}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          tone === "success" ? "bg-[color:var(--success-fg)]" : "bg-[color:var(--accent)]"
        }`}
      />
      {label}
    </span>
  );
}

function DetailCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[14px] border border-[color:var(--line)] bg-white/60 px-3 py-3">
      <p className="panel-label">{label}</p>
      <p className="mt-2 text-sm font-medium leading-6">{value}</p>
    </div>
  );
}

function SurfaceShortcut({
  href,
  title,
  subtitle,
}: {
  href: string;
  title: string;
  subtitle: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex items-center justify-between gap-4 rounded-[14px] border border-white/10 bg-white/4 px-4 py-3 transition hover:border-white/18 hover:bg-white/8"
    >
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-white/52">
          {subtitle}
        </p>
      </div>
      <ArrowUpRight className="h-4 w-4 text-white/55" />
    </a>
  );
}

function SurfaceLink({
  icon: Icon,
  title,
  href,
  targetLabel,
  description,
}: {
  icon: LucideIcon;
  title: string;
  href: string;
  targetLabel: string;
  description: string;
}) {
  return (
    <a
      className="group flex items-start justify-between gap-4 rounded-[16px] border border-[color:var(--line)] bg-black/[0.02] px-4 py-4 transition hover:border-[color:var(--accent)] hover:bg-white"
      href={href}
      target="_blank"
      rel="noreferrer"
    >
      <div className="flex gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--accent-soft)] text-[color:var(--accent)]">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">{title}</p>
            <Badge variant="neutral">{targetLabel}</Badge>
          </div>
          <p className="mt-2 text-sm leading-6 text-[color:var(--muted-foreground)]">
            {description}
          </p>
        </div>
      </div>
      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[color:var(--muted-foreground)] transition group-hover:text-[color:var(--accent)]" />
    </a>
  );
}

function HistoryRow({ run }: { run: ScenarioRun }) {
  return (
    <div className="grid gap-3 rounded-[16px] border border-[color:var(--line)] bg-black/[0.02] px-4 py-4 md:grid-cols-[1.35fr_0.65fr_0.65fr_0.9fr] md:items-start">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm">{run.type}</span>
          <StatusBadge status={run.status} />
        </div>
        <p className="text-sm leading-6 text-[color:var(--muted-foreground)]">
          {run.name || "Без пользовательского имени"}
        </p>
        {run.error ? (
          <p className="text-sm leading-6 text-[color:var(--danger-fg)]">
            {run.error}
          </p>
        ) : null}
      </div>

      <CellWithLabel label="Status">
        <span className="font-mono text-sm uppercase">{run.status}</span>
      </CellWithLabel>

      <CellWithLabel label="Duration">
        <span className="font-mono text-sm">
          {run.duration ? formatDuration(run.duration) : "n/a"}
        </span>
      </CellWithLabel>

      <CellWithLabel label="Timestamp">
        <span className="text-sm">{formatDateTime(run.createdAt)}</span>
      </CellWithLabel>
    </div>
  );
}

function ScenarioRow({ scenario }: { scenario: ScenarioDefinition }) {
  return (
    <div className="rounded-[16px] border border-[color:var(--line)] bg-black/[0.02] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold sm:text-base">{scenario.title}</p>
            <Badge variant={getSeverityBadge(scenario.severity)}>
              {scenario.label}
            </Badge>
          </div>
          <p className="mt-2 text-sm leading-6 text-[color:var(--muted-foreground)]">
            {scenario.description}
          </p>
        </div>
        <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-[color:var(--muted-foreground)]">
          {scenario.httpStatus}
        </span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <DetailCell label="Signal profile" value={scenario.signalSummary} />
        <DetailCell label="Endpoint" value="POST /api/scenarios/run" />
      </div>
    </div>
  );
}

function CellWithLabel({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="panel-label md:hidden">{label}</p>
      <div className="mt-1 md:mt-0">{children}</div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--line-strong)] bg-black/[0.015] px-4 py-6 text-sm leading-6 text-[color:var(--muted-foreground)]">
      {message}
    </div>
  );
}

function StatusBadge({ status }: { status: ScenarioRun["status"] }) {
  switch (status) {
    case "completed":
      return <Badge variant="success">completed</Badge>;
    case "error":
      return <Badge variant="danger">error</Badge>;
    case "teapot":
      return <Badge variant="warning">teapot</Badge>;
    default:
      return <Badge variant="neutral">{status}</Badge>;
  }
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-[color:var(--danger-fg)]">{message}</p>;
}

function getSeverityBadge(
  severity: ScenarioDefinition["severity"],
): "success" | "warning" | "danger" {
  switch (severity) {
    case "success":
      return "success";
    case "warning":
      return "warning";
    case "danger":
      return "danger";
    default:
      return "warning";
  }
}

function getAverageDuration(runs: ScenarioRun[]): string {
  const durations = runs
    .map((run) => run.duration)
    .filter((duration): duration is number => typeof duration === "number");

  if (durations.length === 0) {
    return "n/a";
  }

  const sum = durations.reduce((total, value) => total + value, 0);
  return formatDuration(Math.round(sum / durations.length));
}

function formatDuration(duration: number): string {
  if (duration < 1_000) {
    return `${duration} ms`;
  }

  return `${new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 2,
  }).format(duration / 1_000)} s`;
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(value));
}
