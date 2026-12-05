import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type Request = { message: string; resolve: (answer: boolean) => void };
let receive: ((request: Request) => void) | null = null;
export function confirmAction(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (receive) receive({ message, resolve });
    else resolve(false);
  });
}
export function ConfirmActionHost() {
  const [request, setRequest] = useState<Request | null>(null);
  useEffect(() => {
    receive = (next) =>
      setRequest((previous) => {
        previous?.resolve(false);
        return next;
      });
    return () => {
      receive = null;
    };
  }, []);
  function finish(answer: boolean) {
    request?.resolve(answer);
    setRequest(null);
  }
  return (
    <Dialog
      open={Boolean(request)}
      onOpenChange={(open) => {
        if (!open) finish(false);
      }}
    >
      <DialogContent data-confirm-sheet>
        <DialogTitle>Confirm</DialogTitle>
        <DialogDescription>{request?.message}</DialogDescription>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => finish(false)}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={() => finish(true)}>
            Confirm
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
