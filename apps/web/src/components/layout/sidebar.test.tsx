// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Sidebar } from "./sidebar";
import { ROLE_STORAGE_KEY } from "@/lib/role-access";

let currentPathname = "/risk/dashboard";

vi.mock("next/navigation", () => ({
  usePathname: () => currentPathname,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children?: ReactNode;
  } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function renderSidebar(options: { collapsed?: boolean; onToggle?: () => void } = {}) {
  return render(
    <Sidebar
      collapsed={options.collapsed ?? false}
      onToggle={options.onToggle ?? (() => {})}
    />,
  );
}

function linkHrefs(): string[] {
  return screen
    .getAllByRole("link")
    .map((link) => link.getAttribute("href") ?? "");
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => {
      store.clear();
    },
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

beforeEach(() => {
  currentPathname = "/risk/dashboard";
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: createMemoryStorage(),
  });
  document.cookie = `${ROLE_STORAGE_KEY}=; path=/; max-age=0`;
});

afterEach(() => {
  cleanup();
});

describe("sidebar links", () => {
  it("shows the risk links and shared links on a risk page", () => {
    renderSidebar();
    const hrefs = linkHrefs();
    expect(hrefs).toContain("/risk/dashboard");
    expect(hrefs).toContain("/risk/escalations");
    expect(hrefs).toContain("/shared/exceptions");
    expect(hrefs).toContain("/shared/ai-copilot");
    expect(hrefs).toContain("/shared/notifications");
    expect(hrefs).toContain("/overview");
    expect(hrefs).not.toContain("/settlements/dashboard");
    expect(hrefs).not.toContain("/treasury/dashboard");
  });

  it("shows the settlements links on a settlements page", () => {
    currentPathname = "/settlements/disposition";
    renderSidebar();
    const hrefs = linkHrefs();
    expect(hrefs).toContain("/settlements/dashboard");
    expect(hrefs).toContain("/settlements/cutoff-queue");
    expect(hrefs).toContain("/settlements/disposition");
    expect(hrefs).toContain("/shared/notifications");
    expect(hrefs).not.toContain("/risk/dashboard");
  });

  it("shows the treasury links on a treasury page", () => {
    currentPathname = "/treasury/anomalies";
    renderSidebar();
    const hrefs = linkHrefs();
    expect(hrefs).toContain("/treasury/dashboard");
    expect(hrefs).toContain("/treasury/bcbs248");
    expect(hrefs).toContain("/treasury/anomalies");
    expect(hrefs).not.toContain("/reconciliation/dashboard");
  });

  it("shows the reconciliation links on a reconciliation page", () => {
    currentPathname = "/reconciliation/feedback";
    renderSidebar();
    const hrefs = linkHrefs();
    expect(hrefs).toContain("/reconciliation/dashboard");
    expect(hrefs).toContain("/reconciliation/matching");
    expect(hrefs).toContain("/reconciliation/feedback");
    expect(hrefs).not.toContain("/treasury/dashboard");
  });

  it("uses the stored role on the overview page", async () => {
    currentPathname = "/overview";
    window.localStorage.setItem(ROLE_STORAGE_KEY, "recon-analyst");
    renderSidebar();

    await waitFor(() => {
      expect(linkHrefs()).toContain("/reconciliation/dashboard");
    });
    expect(linkHrefs()).toContain("/reconciliation/investigations");
    expect(linkHrefs()).not.toContain("/treasury/dashboard");
  });

  it("defaults to the liquidity manager when no role is stored on the overview page", () => {
    currentPathname = "/overview";
    renderSidebar();
    expect(linkHrefs()).toContain("/treasury/dashboard");
    expect(linkHrefs()).not.toContain("/risk/dashboard");
  });

  it("marks the current page link as active", () => {
    currentPathname = "/risk/dashboard";
    renderSidebar();
    const active = screen.getByRole("link", { name: "Dashboard" });
    expect(active).toHaveAttribute("href", "/risk/dashboard");
    expect(active.className).toContain("from-sky-500");

    const other = screen.getByRole("link", { name: "Compliance" });
    expect(other.className).not.toContain("from-sky-500");
  });

  it("keeps every link in collapsed mode with a title label", () => {
    currentPathname = "/risk/dashboard";
    const onToggle = vi.fn();
    renderSidebar({ collapsed: true, onToggle });

    const notifications = screen.getByTitle("Notifications");
    expect(notifications).toHaveAttribute("href", "/shared/notifications");
    expect(screen.queryByText("Notifications")).toBeNull();
    expect(screen.queryByText("Shared")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("calls onToggle from the collapse button", () => {
    const onToggle = vi.fn();
    renderSidebar({ onToggle });
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
