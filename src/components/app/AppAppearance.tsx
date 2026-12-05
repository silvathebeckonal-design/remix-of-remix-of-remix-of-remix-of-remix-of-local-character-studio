import { useEffect } from 'react';
import { ACCENT_SWATCHES } from '@/lib/preferences';
import { useStore } from '@/lib/store';
export function AppAppearance() {
  const preferences = useStore(s => s.preferences);
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.classList.toggle('light', !dark);
      document.documentElement.classList.toggle('no-glass', !preferences.glass);
      document.documentElement.classList.toggle('reduce-motion', preferences.reducedMotion);
      document.documentElement.style.setProperty('--app-font-scale', `${(preferences.fontSize ?? 100) * (preferences.largeText ? 1.1 : 1)}%`);
      const swatch = ACCENT_SWATCHES.find(s => s.id === preferences.accent) ?? ACCENT_SWATCHES[0];
      document.documentElement.style.setProperty('--accent', swatch.value);
      document.documentElement.style.setProperty('--ring', swatch.value);
      document.documentElement.style.setProperty('--sidebar-ring', swatch.value);
    };
    apply(); media.addEventListener('change', apply); return () => media.removeEventListener('change', apply);
  }, [preferences]);
  return null;
}
