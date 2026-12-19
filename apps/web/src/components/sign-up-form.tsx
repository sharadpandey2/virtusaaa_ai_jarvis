"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";
import { Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import z from "zod";
import { authClient } from "@/lib/auth-client";
import {
  ROLE_LIST,
  TREASURY_ROLES,
  getWorkspaceRouteForRole,
  persistSelectedRole,
  type TreasuryRoleId,
} from "@/lib/role-access";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export default function SignUpForm({
  selectedRole,
  onRoleChange,
  roleLocked = false,
}: {
  selectedRole: TreasuryRoleId;
  onRoleChange?: (role: TreasuryRoleId) => void;
  roleLocked?: boolean;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
    onSubmit: async ({ value }) => {
      try {
        await authClient.signUp.email(
          {
            email: value.email,
            password: value.password,
            name: value.name,
          },
          {
            onSuccess: () => {
              const roleDef = TREASURY_ROLES[selectedRole];
              persistSelectedRole(selectedRole);
              toast.success(`Account provisioned for ${roleDef.label}`, {
                description: "Opening your dashboard",
              });
              router.push(getWorkspaceRouteForRole(selectedRole));
            },
            onError: (error) => {
              toast.error(error.error.message || error.error.statusText || "Sign up failed");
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
        name: z.string().min(2, "Name must be at least 2 characters"),
        email: z.email("Invalid enterprise email address"),
        password: z.string().min(8, "Password must be at least 8 characters"),
      }),
    },
  });

  const activeRole = TREASURY_ROLES[selectedRole];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
      className="space-y-4"
    >
      <form.Field name="name">
        {(field) => (
          <div className="space-y-1.5">
            <Label htmlFor={field.name}>Full Name</Label>
            <Input
              id={field.name}
              name={field.name}
              placeholder="Priya Sharma"
              className="h-10 bg-background/70"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
            {field.state.meta.errors.map((error) => (
              <p key={error?.message} className="text-xs text-destructive">
                {error?.message}
              </p>
            ))}
          </div>
        )}
      </form.Field>

      <form.Field name="email">
        {(field) => (
          <div className="space-y-1.5">
            <Label htmlFor={field.name}>Corporate Email</Label>
            <Input
              id={field.name}
              name={field.name}
              type="email"
              placeholder="priya@treasury.corp"
              className="h-10 bg-background/70"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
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
            <Label htmlFor={field.name}>Password</Label>
            <div className="relative">
              <Input
                id={field.name}
                name={field.name}
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 characters"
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

      {!roleLocked && (
      <div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/35 p-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="signup-role-select" className="text-xs font-medium">
            Initial Role Assignment
          </Label>
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3 w-3" />
            {activeRole.permissions.length} scopes
          </span>
        </div>
        <select
          id="signup-role-select"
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
      </div>
      )}

      <form.Subscribe>
        {(state) => (
          <Button
            type="submit"
            className="h-10 w-full gap-2 shadow-sm"
            disabled={!state.canSubmit || state.isSubmitting}
          >
            <UserPlus className="h-4 w-4" />
            {state.isSubmitting
              ? "Provisioning..."
              : `Create ${activeRole.label} Account`}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
