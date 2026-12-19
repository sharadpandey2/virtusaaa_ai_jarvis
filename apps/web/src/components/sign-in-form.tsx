"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";
import { Building2, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import {
  ROLE_LIST,
  TREASURY_ROLES,
  getWorkspaceRouteForRole,
  persistSelectedRole,
  resolveRoleFromEmail,
  type TreasuryRoleId,
} from "@/lib/role-access";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export default function SignInForm({
  selectedRole,
  onRoleChange,
  roleLocked = false,
}: {
  selectedRole: TreasuryRoleId;
  onRoleChange?: (role: TreasuryRoleId) => void;
  roleLocked?: boolean;
}) {
  const router = useRouter();
  const [ssoPending, setSsoPending] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      try {
        await authClient.signIn.email(
          {
            email: value.email,
            password: value.password,
          },
          {
            onSuccess: () => {
              const roleDef = TREASURY_ROLES[selectedRole];
              persistSelectedRole(selectedRole);
              toast.success(`Authenticated as ${roleDef.label}`, {
                description: "Opening your dashboard",
              });
              router.push(getWorkspaceRouteForRole(selectedRole));
            },
            onError: (error) => {
              toast.error(error.error.message || error.error.statusText || "Sign in failed");
            },
          },
        );
      } catch {
        toast.error("Cannot reach the server", {
          description: "Check that the API server is running on port 3000.",
        });
      }
    },
    validators: {
      onSubmit: z.object({
        email: z.email("Invalid enterprise email address"),
        password: z.string().min(8, "Password must be at least 8 characters"),
      }),
    },
  });

  const handleEnterpriseSso = async (providerLabel: string, providerId: string) => {
    setSsoPending(providerId);
    try {
      const result = await authClient.signIn.social({
        provider: providerId as "microsoft" | "google",
        callbackURL: `${window.location.origin}${getWorkspaceRouteForRole(selectedRole)}`,
      });
      if (result?.error) {
        toast.info(`${providerLabel} SSO requires IdP client credentials`, {
          description:
            "Configure SSO provider keys in packages/auth or sign in with enterprise credentials below.",
        });
      }
    } catch {
      toast.info(`${providerLabel} SSO not configured in local dev`, {
        description: "Use credentials sign-in below or provision an account for your role.",
      });
    } finally {
      setSsoPending(null);
    }
  };

  const activeRole = TREASURY_ROLES[selectedRole];

  return (
    <div className="space-y-5">
      {/* Enterprise SSO Providers */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          className="h-10 justify-start gap-2.5 border-border/80 bg-background/60 hover:bg-muted/70"
          disabled={ssoPending !== null}
          onClick={() => handleEnterpriseSso("Microsoft Entra ID", "microsoft")}
        >
          <Building2 className="h-4 w-4 text-sky-500" />
          <span>{ssoPending === "microsoft" ? "Connecting..." : "Entra ID SSO"}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-10 justify-start gap-2.5 border-border/80 bg-background/60 hover:bg-muted/70"
          disabled={ssoPending !== null}
          onClick={() => handleEnterpriseSso("Okta SAML 2.0", "google")}
        >
          <KeyRound className="h-4 w-4 text-amber-500" />
          <span>{ssoPending === "google" ? "Connecting..." : "Okta SAML 2.0"}</span>
        </Button>
      </div>

      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-border/80" />
        <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Or corporate credentials
        </span>
        <div className="flex-grow border-t border-border/80" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="space-y-4"
      >
        <form.Field name="email">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor={field.name}>Corporate Email</Label>
              <Input
                id={field.name}
                name={field.name}
                type="email"
                placeholder="analyst@treasury.corp"
                className="h-10 bg-background/70"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => {
                  const val = e.target.value;
                  field.handleChange(val);
                  if (!roleLocked && val.includes("@")) {
                    onRoleChange?.(resolveRoleFromEmail(val));
                  }
                }}
              />
              {field.state.meta.errors.map((error) => (
                <p key={error?.message} className="text-xs text-destructive">
                  {error?.message}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="password">
          {(field) => (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor={field.name}>Password</Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-sky-600 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id={field.name}
                  name={field.name}
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••"
                  className="h-10 bg-background/70 pr-10"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {field.state.meta.errors.map((error) => (
                <p key={error?.message} className="text-xs text-destructive">
                  {error?.message}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        {/* Role & Workspace Routing Selector */}
        {!roleLocked && (
        <div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/35 p-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="role-select" className="text-xs font-medium">
              Target Role & Workspace
            </Label>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3" />
              {activeRole.permissions.length} scopes
            </span>
          </div>
          <select
            id="role-select"
            value={selectedRole}
            onChange={(e) => onRoleChange?.(e.target.value as TreasuryRoleId)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {ROLE_LIST.map((role) => (
              <option key={role.id} value={role.id}>
                {role.label} — {role.workspaceTitle}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-muted-foreground">
            Dashboard route:{" "}
            <code className="rounded bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground">
              {getWorkspaceRouteForRole(selectedRole)}
            </code>
          </p>
        </div>
        )}

        <form.Subscribe>
          {(state) => (
            <Button
              type="submit"
              className="h-10 w-full gap-2 shadow-sm"
              disabled={!state.canSubmit || state.isSubmitting}
            >
              <Lock className="h-4 w-4" />
              {state.isSubmitting
                ? "Verifying Credentials & Role..."
                : `Sign In as ${activeRole.label}`}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
