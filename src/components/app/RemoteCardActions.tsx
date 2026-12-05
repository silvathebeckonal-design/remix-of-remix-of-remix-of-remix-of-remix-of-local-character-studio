import { useRef, useState, type ReactNode } from "react";
import { Download, Heart, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function RemoteCardActions({
  name,
  children,
  onDownload,
  onFavorite,
  onChat,
}: {
  name: string;
  children: ReactNode;
  onDownload: () => Promise<void>;
  onFavorite: () => Promise<void>;
  onChat: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const origin = useRef({ x: 0, y: 0 });
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div
        className="long-press-target"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          cancel();
          fired.current = false;
          origin.current = { x: event.clientX, y: event.clientY };
          timer.current = setTimeout(() => {
            fired.current = true;
            setOpen(true);
          }, 450);
        }}
        onPointerMove={(event) => {
          if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 10)
            cancel();
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onContextMenu={(event) => {
          event.preventDefault();
          cancel();
          setOpen(true);
        }}
        onClickCapture={(event) => {
          if (fired.current) {
            event.preventDefault();
            event.stopPropagation();
            fired.current = false;
          }
        }}
      >
        {children}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle className="break-words pr-6">{name}</DialogTitle>
          <DialogDescription className="sr-only">Character actions</DialogDescription>
          <Button variant="secondary" disabled={busy} onClick={() => void run(onChat)}>
            <MessageCircle />
            Chat
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void run(onDownload)}>
            <Download />
            Download
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void run(onFavorite)}>
            <Heart />
            Favorite
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
