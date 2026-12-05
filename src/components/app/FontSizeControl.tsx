import { Slider } from "@/components/ui/slider";
import { setState, useStore } from "@/lib/store";

export function FontSizeControl() {
  const fontSize = useStore((s) => s.preferences.fontSize ?? 100);
  return (
    <div className="py-2">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span id="font-size-label">Font size</span>
        <span className="text-muted-foreground">{fontSize}%</span>
      </div>
      <Slider
        aria-labelledby="font-size-label"
        min={80}
        max={140}
        step={5}
        value={[fontSize]}
        onValueChange={([v]) =>
          setState((s) => ({ ...s, preferences: { ...s.preferences, fontSize: v ?? 100 } }))
        }
      />
    </div>
  );
}
