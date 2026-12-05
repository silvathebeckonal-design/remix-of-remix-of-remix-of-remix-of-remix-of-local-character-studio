import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Coins, Settings } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/app/Avatar";
import { PageTools } from "@/components/app/PageTools";
import { ProfileForm } from "@/components/app/ProfileForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — msg.ai" },
      { name: "description", content: "Your local profile and app settings." },
      { property: "og:title", content: "Profile — msg.ai" },
      { property: "og:description", content: "Your local profile and app settings." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

export function ProfilePage() {
  const profile = useStore((state) => state.profile);
  const [editing, setEditing] = useState(false);
  const [credits, setCredits] = useState(false);

  return (
    <div className="reference-page mx-auto max-w-2xl px-4 pt-6 md:pt-8">
      <div className="reference-header mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate text-2xl font-semibold">Profile</h1>
        <PageTools />
      </div>

      <section className="animate-fade-up rounded-[24px] border border-border bg-card/50 p-5">
        <div className="flex items-center gap-4">
          <Avatar
            src={profile?.avatar ?? ""}
            name={profile?.name ?? "?"}
            className="profile-avatar size-20 rounded-[24px] text-3xl"
          />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-2xl font-semibold">{profile?.name}</h2>
            {profile?.bio && (
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{profile.bio}</p>
            )}
          </div>
        </div>
        <Button
          variant="secondary"
          className="mt-5 h-11 w-full rounded-full"
          onClick={() => setEditing(true)}
        >
          Edit profile
        </Button>
      </section>

      <div className="mt-4 divide-y divide-border rounded-[24px] border border-border bg-card/50 px-4">
        <Button
          variant="ghost"
          className="h-14 w-full justify-start px-1"
          onClick={() => setCredits(true)}
        >
          <Coins className="size-5" />
          Credits
          <ChevronRight className="ml-auto text-muted-foreground" />
        </Button>
        <Button asChild variant="ghost" className="h-14 w-full justify-start px-1">
          <Link to="/settings">
            <Settings className="size-5" />
            Settings
            <ChevronRight className="ml-auto text-muted-foreground" />
          </Link>
        </Button>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-w-md">
          <DialogTitle>Profile</DialogTitle>
          <DialogDescription className="sr-only">Profile editor</DialogDescription>
          <ProfileForm initial={profile} onDone={() => setEditing(false)} submitLabel="Save" />
        </DialogContent>
      </Dialog>

      <Dialog open={credits} onOpenChange={setCredits}>
        <DialogContent className="max-w-md">
          <DialogTitle>Credits</DialogTitle>
          <DialogDescription>No credits required.</DialogDescription>
          <p className="text-sm text-muted-foreground">
            Any model charges are handled by your provider.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
