"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { shouldDismissSheet } from "@/lib/chat-presentation";
import { Button } from "@/components/ui/button";

const SheetContext = React.createContext({ open: false, close: () => {} });
function Dialog({
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  const [localOpen, setLocalOpen] = React.useState(defaultOpen);
  const isOpen = open ?? localOpen;
  function change(next: boolean) {
    setLocalOpen(next);
    onOpenChange?.(next);
  }
  return (
    <SheetContext.Provider value={{ open: isOpen, close: () => change(false) }}>
      <DialogPrimitive.Root {...props} open={isOpen} onOpenChange={change}>
        {children}
      </DialogPrimitive.Root>
    </SheetContext.Provider>
  );
}

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-transparent data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, style, ...props }, ref) => {
  const sheet = React.useContext(SheetContext);
  const element = React.useRef<HTMLDivElement | null>(null);
  const start = React.useRef<number | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [offset, setOffset] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  React.useEffect(() => {
    setOffset(0);
    setDragging(false);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [sheet.open]);
  function endDrag(event: React.PointerEvent<HTMLButtonElement>, cancel = false) {
    if (start.current === null) return;
    const distance = Math.max(0, event.clientY - start.current);
    start.current = null;
    setDragging(false);
    const height = element.current?.getBoundingClientRect().height ?? 400;
    if (!cancel && shouldDismissSheet(distance, height)) {
      setOffset(height + 40);
      timer.current = setTimeout(sheet.close, 220);
    } else setOffset(0);
  }
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={(node) => {
          element.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        className={cn(
          "sheet-window glass-window focus:outline-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto grid w-[calc(100%-1.5rem)] max-w-xl max-h-[82dvh] overflow-hidden gap-4 rounded-[28px] border p-5 pt-7 duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          className,
        )}
        tabIndex={-1}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          element.current?.focus({ preventScroll: true });
        }}
        {...props}
        style={{
          ...style,
          transform: `translateY(${offset}px)`,
          transition: dragging ? "none" : "transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        <Button
          type="button"
          variant="ghost"
          aria-label="Drag down to close"
          className="sheet-handle"
          onClick={(event) => event.detail === 0 && sheet.close()}
          onPointerDown={(event) => {
            start.current = event.clientY;
            setDragging(true);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (start.current !== null) setOffset(Math.max(0, event.clientY - start.current));
          }}
          onPointerUp={(event) => endDrag(event)}
          onPointerCancel={(event) => endDrag(event, true)}
        />
        <div className="sheet-scroll scroll-fade grid min-h-0 gap-4 overflow-y-auto overscroll-contain">
          {children}
        </div>
        <DialogPrimitive.Close className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full bg-secondary/70 opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)} {...props} />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("pr-10 text-lg font-semibold leading-normal", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
