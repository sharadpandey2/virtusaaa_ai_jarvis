import { requireWorkspaceSession } from "@/lib/auth/require-session";

export const dynamic = "force-dynamic";

export default async function OverviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireWorkspaceSession();
  return <>{children}</>;
}
