import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ModelSettings } from "./ModelSettings";

/** Page-level tools open in place so the current screen stays put underneath. */
export function PageTools({ onSearch }: { onSearch?: () => void }) {
  const [models, setModels] = useState(false);
  return (
    <div className="page-tools flex shrink-0 items-center gap-2">
      {onSearch && (
        <Button variant="ghost" size="icon" aria-label="Search" title="Search" onClick={onSearch}>
          <Search />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        aria-label="Model connections"
        title="Model connections"
        onClick={() => setModels(true)}
      >
        <SlidersHorizontal />
      </Button>
      <Dialog open={models} onOpenChange={setModels}>
        <DialogContent>
          <DialogTitle>Model connection</DialogTitle>
          <DialogDescription className="sr-only">Connections and default model</DialogDescription>
          <ModelSettings />
        </DialogContent>
      </Dialog>
    </div>
  );
}
