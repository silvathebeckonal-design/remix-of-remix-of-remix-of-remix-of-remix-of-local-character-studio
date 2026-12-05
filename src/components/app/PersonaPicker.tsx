import { Check, UserRound } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Avatar } from "./Avatar";
import { emptyChat, setState, useStore } from "@/lib/store";
export function PersonaPicker({ chatId }: { chatId?: string }) {
  const profile = useStore((s) => s.profile);
  const personas = useStore((s) => s.personas);
  const globalId = useStore((s) => s.defaultPersonaId);
  const chatPersonaId = useStore((s) => (chatId ? s.chats[chatId]?.personaId : undefined));
  const current = chatPersonaId ?? globalId;
  function select(id: string) {
    setState((s) =>
      chatId
        ? {
            ...s,
            chats: { ...s.chats, [chatId]: { ...(s.chats[chatId] ?? emptyChat()), personaId: id } },
          }
        : { ...s, defaultPersonaId: id },
    );
  }
  const items = [
    {
      id: "",
      name: profile?.name ?? "My profile",
      avatar: profile?.avatar ?? "",
      bio: profile?.bio ?? "",
    },
    ...personas,
  ];
  return (
    <div className="space-y-3">
      {chatId && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() =>
            setState((s) => {
              const { personaId: _id, ...rest } = s.chats[chatId] ?? emptyChat();
              return { ...s, chats: { ...s.chats, [chatId]: rest } };
            })
          }
        >
          Use global persona
        </Button>
      )}
      <div
        className="persona-carousel flex overflow-x-auto pb-2"
        role="radiogroup"
        aria-label="Persona"
      >
        {items.map((p) => (
          <Button
            key={p.id}
            role="radio"
            aria-checked={current === p.id}
            variant={current === p.id ? "secondary" : "outline"}
            className="h-auto w-32 shrink-0 flex-col gap-2 p-3"
            onClick={() => select(p.id)}
          >
            <Avatar src={p.avatar} name={p.name} className="size-12" />
            <span className="w-full truncate text-xs">{p.name}</span>
            {current === p.id ? (
              <Check className="text-accent" />
            ) : (
              <UserRound className="text-muted-foreground" />
            )}
          </Button>
        ))}
      </div>
      {chatId && (
        <Button asChild variant="link">
          <Link to="/personas">Manage personas</Link>
        </Button>
      )}
    </div>
  );
}
