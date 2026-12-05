import { cn } from "@/lib/utils";

export function Avatar({ src, name, className }: { src?: string; name: string; className?: string }) {
  return src ? (
    <img src={src} alt={name} className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <div
      aria-label={name}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-muted-foreground",
        className,
      )}
    >
      {(name || "?").slice(0, 1).toUpperCase()}
    </div>
  );
}
