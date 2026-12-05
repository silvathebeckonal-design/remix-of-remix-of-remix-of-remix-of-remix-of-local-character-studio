import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { ReactNode } from "react";
import type { Character } from "@/lib/store";
import { Avatar } from "./Avatar";
import { LongPressActions } from "./LongPressActions";

export function CharacterRow({
  c,
  chats,
  index = 0,
  action,
}: {
  c: Character;
  chats: number;
  index?: number;
  action?: ReactNode;
}) {
  return (
    <div
      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl bg-card p-3 transition-colors hover:bg-secondary animate-fade-up"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <Link to="/chat/$id" params={{ id: c.id }} className="press flex min-w-0 items-center gap-3">
        <Avatar src={c.avatar} name={c.name} className="size-14 shrink-0 rounded-2xl text-lg" />
        <div className="min-w-0">
          <div className="truncate font-semibold">{c.name}</div>
          <div className="truncate text-sm text-muted-foreground">{c.tagline || "No tagline"}</div>
          {c.tags.length > 0 && (
            <div className="mt-1 flex gap-1 overflow-hidden">
              {c.tags.slice(0, 4).map((t) => (
                <span
                  key={t}
                  className="shrink-0 rounded-xl bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
          <div className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MessageCircle className="size-3 shrink-0" />
            {chats} · 
            {formatDistanceToNow(c.createdAt, { addSuffix: true })}
          </div>
        </div>
      </Link>
      {action}
    </div>
  );
}

export function CharacterTile({
  c,
  index = 0,
  chats = 0,
  action,
}: {
  c: Character;
  index?: number;
  chats?: number;
  action?: ReactNode;
}) {
  return (
    <LongPressActions c={c} className="group relative min-w-0">
      <article className="animate-fade-up" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
      <Link to="/chat/$id" params={{ id: c.id }} className="block min-w-0">
        <Avatar
          src={c.avatar}
          name={c.name}
          className="aspect-square h-auto w-full rounded-2xl text-4xl"
        />
        <h2 className="mt-1.5 truncate text-[0.9375rem] font-semibold">{c.name}</h2>
        <p className="line-clamp-2 text-sm leading-5 text-muted-foreground">
          {c.tagline}
        </p>
        <div className="mt-1 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <MessageCircle className="size-3.5 shrink-0" />
          <span>{chats}</span>
        </div>
      </Link>
      {action && (
        <div className="absolute top-2 right-2 rounded-full bg-background/70 backdrop-blur-md">
          {action}
        </div>
      )}
      </article>
    </LongPressActions>
  );
}
