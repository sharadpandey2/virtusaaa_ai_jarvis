import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RoleLoginView from "@/components/role-login-view";
import { ROLE_LIST, TREASURY_ROLES, isValidRole } from "@/lib/role-access";

export function generateStaticParams() {
  return ROLE_LIST.map((role) => ({ role: role.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role } = await params;
  if (!isValidRole(role)) return { title: "Role Login" };
  return { title: `${TREASURY_ROLES[role].label} Login` };
}

export default async function RoleLoginPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!isValidRole(role)) notFound();
  return <RoleLoginView roleId={role} />;
}
