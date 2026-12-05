import { useState } from "react";
import { Camera } from "lucide-react";
import { resizeImage, setState, type Profile } from "@/lib/store";
import { Avatar } from "./Avatar";
import { Button } from "@/components/ui/button";
import { isValidName } from "@/lib/profile";

export function ProfileForm({
  initial,
  onDone,
  submitLabel,
}: {
  initial: Profile | null;
  onDone: () => void;
  submitLabel: string;
}) {
  const [p, setP] = useState<Profile>(initial ?? { name: "", avatar: "", bio: "" });
  const valid = isValidName(p.name);
  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        setState((state) => ({ ...state, profile: { ...p, name: p.name.trim() } }));
        onDone();
      }}
    >
      <div className="flex justify-center rounded-[24px] border border-border bg-card/60 px-4 py-5">
        <label className="group relative block cursor-pointer">
          <Avatar
            src={p.avatar}
            name={p.name}
            className="size-24 rounded-[28px] text-3xl shadow-lg transition group-hover:opacity-80"
          />
          <span className="absolute -right-2 -bottom-2 flex size-10 items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground">
            <Camera className="size-4" />
          </span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Profile picture"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (file) setP({ ...p, avatar: await resizeImage(file, 256) });
            }}
          />
        </label>
      </div>
      <Field label="Name">
        <input
          value={p.name}
          onChange={(event) => setP({ ...p, name: event.target.value })}
          aria-label="Name"
          autoComplete="name"
          placeholder="Name"
          maxLength={40}
          className="field"
        />
      </Field>
      <Field label="Bio">
        <textarea
          value={p.bio}
          onChange={(event) => setP({ ...p, bio: event.target.value })}
          maxLength={300}
          rows={3}
          placeholder="About you"
          className="field resize-none"
        />
      </Field>
      <Button type="submit" disabled={!valid} className="h-12 w-full rounded-full text-base">
        {submitLabel}
      </Button>
    </form>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-sm font-medium text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}
