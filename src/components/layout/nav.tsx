"use client";

import {
  ChartNoAxesColumn,
  CodeXml,
  Flag,
  LayoutTemplate,
  House,
  Link2,
  Menu,
  Plus,
  QrCode,
  Settings,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  WorkspaceSwitcher,
  type WorkspaceOption,
} from "@/components/team/workspace-switcher";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Home", icon: House },
  { href: "/dashboard/links", label: "Links", icon: Link2 },
  { href: "/dashboard/qr-codes", label: "QR Codes", icon: QrCode },
  { href: "/dashboard/analytics", label: "Analytics", icon: ChartNoAxesColumn },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: Flag },
  { href: "/dashboard/pages", label: "Pages", icon: LayoutTemplate },
  { href: "/dashboard/team", label: "Team", icon: Users },
  { href: "/dashboard/developers", label: "Developers", icon: CodeXml },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

type NavProps = {
  workspace: string;
  workspaces: WorkspaceOption[];
  canEdit: boolean;
};

function NavList({
  workspace,
  workspaces,
  canEdit,
  onNavigate,
}: NavProps & { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-3 px-3">
      <WorkspaceSwitcher current={workspace} workspaces={workspaces} onSwitch={onNavigate} />
      {canEdit && (
        <Button asChild variant="outline">
          <Link href="/dashboard/links/new" onClick={onNavigate}>
            <Plus /> Create new
          </Link>
        </Button>
      )}
      <nav className="flex flex-col gap-0.5 border-t pt-3">
        {items.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === href
              : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                active && "bg-muted font-medium text-foreground",
              )}
            >
              <Icon className={cn("size-4", active ? "text-brand" : "text-faint")} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function Sidebar(props: NavProps) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-5 overflow-y-auto border-r bg-card py-4 md:flex">
      <Logo href="/dashboard" className="px-5" />
      <NavList {...props} />
      <div className="mt-auto px-3">
        <ThemeToggle />
      </div>
    </aside>
  );
}

export function MobileNav(props: NavProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu />
          <span className="sr-only">Open menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 gap-5 overflow-y-auto py-4" aria-describedby={undefined}>
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <Logo href="/dashboard" className="px-5" />
        <NavList {...props} onNavigate={() => setOpen(false)} />
        <div className="mt-auto px-3">
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}
