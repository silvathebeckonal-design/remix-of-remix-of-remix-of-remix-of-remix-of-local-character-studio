import { Slider } from "@/components/ui/slider";
import { setState, useStore } from "@/lib/store";

export function UISizeControl() {
  const uiScale = useStore((state) => state.preferences.uiScale ?? 100);
  return (
    <div className="py-2">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span id="ui-size-label">UI size</span>
        <span className="text-muted-foreground">{uiScale}%</span>
      </div>
      <Slider
        aria-labelledby="ui-size-label"
        min={80}
        max={140}
        step={5}
        value={[uiScale]}
        onValueChange={([value]) =>
          setState((state) => ({
            ...state,
            preferences: { ...state.preferences, uiScale: value ?? 100 },
          }))
        }
      />
    </div>
  );
}
