import { Link, useRouterState } from "@tanstack/react-router";
import { Home, MessageCircle, PlusCircle, Layers } from "lucide-react";
import type { ReactNode } from "react";
import { useHydrated, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { ProfileForm } from "./ProfileForm";
import { AppAppearance } from "./AppAppearance";
import { AutoFullscreen } from "./AutoFullscreen";
import { ProfilePage } from "@/routes/profile";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/chats", label: "Chats", icon: MessageCircle },
  { to: "/create", label: "Create", icon: PlusCircle },
  { to: "/personas", label: "Personas", icon: Layers },
] as const;

export function Logo({ className }: { className?: string }) {
  return <span className={cn("font-semibold", className)}>(msg.ai)</span>;
}

export function Shell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const profile = useStore((s) => s.profile);
  const hydrated = useHydrated();
  const inChat = path.startsWith("/chat/");
  const inSettings = path.startsWith("/settings");
  const isActive = (to: string) => (to === "/" ? path === "/" : path.startsWith(to));

  return (
    <div className="min-h-dvh bg-background text-foreground md:flex">
      <AppAppearance />
      <AutoFullscreen />
      {!inChat && (
        <aside className="desktop-rail glass-surface sticky top-4 m-4 hidden h-[calc(100dvh-2rem)] w-56 shrink-0 flex-col gap-1 rounded-3xl border border-sidebar-border p-4 md:flex">
          <Link to="/" className="mb-6 px-3 text-2xl">
            <Logo />
          </Link>
          <Link
            to="/create"
            className="press mb-4 flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 font-semibold text-primary-foreground"
          >
            <PlusCircle className="size-4" /> Create
          </Link>
          {NAV.filter((n) => n.to !== "/create").map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={cn(
                "press flex items-center gap-3 rounded-full px-3 py-2.5 text-sm transition-colors hover:bg-sidebar-accent",
                isActive(n.to) && "bg-sidebar-accent font-semibold",
              )}
            >
              <n.icon className="size-5" /> {n.label}
            </Link>
          ))}
          <div className="mt-auto">
            <Link
              to="/profile"
              className="press flex items-center gap-3 rounded-full px-3 py-2.5 hover:bg-sidebar-accent"
            >
              <Avatar
                src={profile?.avatar ?? ""}
                name={profile?.name ?? "?"}
                className="size-8 text-sm"
              />
              <span className="min-w-0 truncate text-sm font-medium">
                {profile?.name ?? "Guest"}
              </span>
            </Link>
          </div>
        </aside>
      )}
      <main className={cn("min-w-0 flex-1", !inChat && "pb-24 md:pb-8")}>
        {inSettings && (
          <div aria-hidden="true" inert>
            <ProfilePage />
          </div>
        )}
        {children}
      </main>
      {!inChat && (
        <nav className="floating-nav glass-surface fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-5 items-center rounded-full border border-border md:hidden">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              aria-label={n.label}
              title={n.label}
              aria-current={isActive(n.to) ? "page" : undefined}
              className={cn(
                "press nav-item flex h-14 items-center justify-center rounded-full",
                isActive(n.to) && "nav-item-active",
              )}
            >
              <n.icon
                className={cn(
                  "size-6 transition-all",
                  isActive(n.to) ? "text-accent" : "text-muted-foreground",
                )}
                strokeWidth={isActive(n.to) ? 2.4 : 1.8}
              />
            </Link>
          ))}
          <Link
            to="/profile"
            aria-label="Profile"
            className="press flex h-14 items-center justify-center"
          >
            <Avatar
              src={profile?.avatar ?? ""}
              name={profile?.name ?? "?"}
              className={cn(
                "size-8 text-xs ring-2 transition",
                isActive("/profile") ? "ring-foreground" : "ring-transparent",
              )}
            />
          </Link>
        </nav>
      )}
      {hydrated && !profile && (
        <div className="fixed inset-0 z-50 bg-background/40 animate-fade-in">
          <div className="sheet-window glass-window sheet-scroll scroll-fade fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] mx-auto max-w-md overflow-y-auto rounded-[28px] border border-border p-5 pt-8 animate-sheet-up">
            <span className="sheet-handle" aria-hidden="true" />
            <div className="mb-5 text-3xl">
              <Logo />
            </div>
            <ProfileForm initial={null} onDone={() => {}} submitLabel="Continue" />
          </div>
        </div>
      )}
    </div>
  );
}
