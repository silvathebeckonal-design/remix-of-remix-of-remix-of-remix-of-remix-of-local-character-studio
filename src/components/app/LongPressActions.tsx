import { Link } from "@tanstack/react-router";
import { Heart, MessageCircleX, Pencil, Trash2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { removeCharacter, setState, type Character } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { confirmAction } from "./ConfirmAction";

const HOLD_MS = 450;

/** Long-press (or right-click) a character to manage it from a floating sheet. */
export function LongPressActions({
  c,
  children,
  className,
}: {
  c: Character;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const cancel = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const close = () => setOpen(false);
  const like = () => {
    setState((s) => ({
      ...s,
      characters: s.characters.map((x) => (x.id === c.id ? { ...x, liked: !x.liked } : x)),
    }));
    close();
  };
  const deleteChat = async () => {
    if (!(await confirmAction(`Delete chats with ${c.name}?`))) return;
    setState((s) => {
      const { [c.id]: _gone, ...chats } = s.chats;
      return { ...s, chats, archived: s.archived.filter((a) => a.characterId !== c.id) };
    });
    toast.success("Chat deleted");
    close();
  };
  const deleteCharacter = async () => {
    if (!(await confirmAction(`Delete ${c.name} and its chats?`))) return;
    setState((s) => removeCharacter(s, c.id));
    toast.success(`${c.name} deleted`);
    close();
  };
  return (
    <>
      <div
        className={cn("long-press-target", className)}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          fired.current = false;
          start.current = { x: e.clientX, y: e.clientY };
          cancel();
          timer.current = window.setTimeout(() => {
            fired.current = true;
            navigator.vibrate?.(12);
            setOpen(true);
          }, HOLD_MS);
        }}
        onPointerMove={(e) => {
          if (
            start.current &&
            Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10
          )
            cancel();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => {
          e.preventDefault();
          cancel();
          setOpen(true);
        }}
        onClickCapture={(e) => {
          if (fired.current) {
            e.preventDefault();
            e.stopPropagation();
            fired.current = false;
          }
        }}
      >
        {children}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md gap-2">
          <div className="flex items-center gap-3 pb-2">
            <Avatar src={c.avatar} name={c.name} className="size-11 shrink-0 rounded-xl" />
            <DialogTitle className="min-w-0 flex-1 break-words text-base">{c.name}</DialogTitle>
          </div>
          <DialogDescription className="sr-only">Actions for {c.name}</DialogDescription>
          <Button variant="secondary" className="h-12 justify-start rounded-2xl" onClick={like}>
            <Heart className={c.liked ? "fill-accent text-accent" : ""} />
            {c.liked ? "Unlike" : "Like"}
          </Button>
          <Button asChild variant="secondary" className="h-12 justify-start rounded-2xl">
            <Link to="/create" search={{ edit: c.id }} onClick={close}>
              <Pencil /> Edit character
            </Link>
          </Button>
          <Button
            variant="secondary"
            className="h-12 justify-start rounded-2xl text-destructive"
            onClick={deleteChat}
          >
            <MessageCircleX /> Delete chat
          </Button>
          <Button
            variant="secondary"
            className="h-12 justify-start rounded-2xl text-destructive"
            onClick={deleteCharacter}
          >
            <Trash2 /> Delete character
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
