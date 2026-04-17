import { redirect } from "next/navigation";

export default function GrafanaPage() {
  const baseUrl = process.env.NEXT_PUBLIC_GRAFANA_URL ?? "http://localhost:3100";

  redirect(
    `${baseUrl}/d/signal-lab-dashboard/signal-lab-overview?orgId=1&refresh=5s`,
  );
}
