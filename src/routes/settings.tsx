import { useState } from "react";
import { AnimatedPanel } from "@/components/app/AnimatedPanel";
import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  Archive,
  Bell,
  ChevronRight,
  Globe,
  Heart,
  Info,
  KeyRound,
  MessageSquare,
  Settings2,
  Shield,
  Sparkles,
  UserRound,
  Users,
  Volume2,
  Vibrate,
  Accessibility,
  Palette,
  EyeOff,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { setState, useStore } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — msg.ai" },
      { name: "description", content: "Manage your model connection and local data in msg.ai." },
      { property: "og:title", content: "Settings — msg.ai" },
      {
        property: "og:description",
        content: "Manage your model connection and local data in msg.ai.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const preferences = useStore((s) => s.preferences);
  const [selectedGroup, setSelectedGroup] = useState("Account");
  const groups = [
    {
      label: "Account",
      rows: [
        ["privacy", "Data & privacy", Shield],
        ["advanced", "Advanced", Settings2],
      ],
    },
    {
      label: "Content",
      rows: [
        ["archived", "Archived chats", Archive],
        ["interests", "My interests", Heart],
      ],
    },
    { label: "Model", rows: [["models", "Models", KeyRound]] },
    {
      label: "App",
      rows: [
        ["notifications", "Notifications", Bell],
        ["muted", "Muted words", EyeOff],
        ["theme", "App theme", Palette],
        ["customization", "Chat customization", MessageSquare],
        ["accessibility", "Accessibility", Accessibility],
        ["language", "Language", Globe],
      ],
    },
    { label: "Safety", rows: [["safety", "Safety & wellness", Shield]] },
    { label: "Support", rows: [["about", "About", Info]] },
  ] as const;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) void navigate({ to: "/profile" });
      }}
    >
      <DialogContent className="settings-window">
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <DialogDescription className="sr-only">
          Your app preferences and connections
        </DialogDescription>
        {path !== "/settings" ? (
          <AnimatedPanel panelKey={path}>
            <Outlet />
          </AnimatedPanel>
        ) : (
          <div className="px-5 py-6">
            <h1 className="mb-5 text-xl font-semibold">Settings</h1>
            <div
              role="tablist"
              aria-label="Settings categories"
              className="mb-5 flex gap-2 overflow-x-auto pb-1"
            >
              {groups.map((group) => (
                <Button
                  key={group.label}
                  role="tab"
                  aria-selected={selectedGroup === group.label}
                  variant={selectedGroup === group.label ? "secondary" : "ghost"}
                  size="sm"
                  className="shrink-0"
                  onClick={() => setSelectedGroup(group.label)}
                >
                  {group.label}
                </Button>
              ))}
            </div>
            <AnimatedPanel panelKey={selectedGroup}>
              {groups
                .filter((group) => group.label === selectedGroup)
                .map((group) => (
                  <section key={group.label} className="mb-5">
                    <h2 className="mb-2 text-xs font-medium text-muted-foreground">
                      {group.label}
                    </h2>
                    {group.label === "Account" && (
                      <>
                        <Button asChild variant="ghost" className="h-12 w-full justify-start px-1">
                          <Link to="/profile">
                            <UserRound />
                            My profile
                            <ChevronRight className="ml-auto text-muted-foreground" />
                          </Link>
                        </Button>
                        <Button asChild variant="ghost" className="h-12 w-full justify-start px-1">
                          <Link to="/personas">
                            <Users />
                            Personas
                            <ChevronRight className="ml-auto text-muted-foreground" />
                          </Link>
                        </Button>
                      </>
                    )}
                    {group.rows.map(([section, title, Icon]) => (
                      <Button
                        key={section}
                        asChild
                        variant="ghost"
                        className="h-12 w-full justify-start px-1"
                      >
                        <Link to="/settings/$section" params={{ section }}>
                          <Icon />
                          <span>{title}</span>
                          {section === "theme" && (
                            <span className="ml-auto text-xs capitalize text-muted-foreground">
                              {preferences.theme}
                            </span>
                          )}
                          {section === "language" && (
                            <span className="ml-auto text-xs text-muted-foreground">English</span>
                          )}
                          <ChevronRight
                            className={
                              section === "theme" || section === "language"
                                ? "text-muted-foreground"
                                : "ml-auto text-muted-foreground"
                            }
                          />
                        </Link>
                      </Button>
                    ))}
                    {group.label === "App" && (
                      <>
                        <div className="flex h-12 items-center gap-2 px-1">
                          <Vibrate className="size-4" />
                          <label htmlFor="settings-haptics">Haptics</label>
                          <Switch
                            className="ml-auto"
                            id="settings-haptics"
                            checked={preferences.haptics}
                            onCheckedChange={(haptics) => {
                              setState((s) => ({
                                ...s,
                                preferences: { ...s.preferences, haptics },
                              }));
                              if (haptics) navigator.vibrate?.(15);
                            }}
                          />
                        </div>
                        <div className="flex h-12 items-center gap-2 px-1">
                          <Volume2 className="size-4" />
                          <label htmlFor="settings-sound">Sound effects</label>
                          <Switch
                            className="ml-auto"
                            id="settings-sound"
                            checked={preferences.sound}
                            onCheckedChange={(sound) =>
                              setState((s) => ({ ...s, preferences: { ...s.preferences, sound } }))
                            }
                          />
                        </div>
                      </>
                    )}
                  </section>
                ))}
            </AnimatedPanel>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
