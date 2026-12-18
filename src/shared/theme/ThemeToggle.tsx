import { Icon, type IconName } from '../components/Icon';
import { cn } from '../lib/cn';
import { type ThemePreference, useTheme } from './ThemeProvider';

const OPTIONS: { value: ThemePreference; icon: IconName; label: string }[] = [
  { value: 'light', icon: 'sun', label: 'Light' },
  { value: 'system', icon: 'monitor', label: 'System' },
  { value: 'dark', icon: 'moon', label: 'Dark' },
];

/** Segmented control for choosing light / system / dark. */
export function ThemeToggle() {
  const { preference, setPreference } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex items-center gap-0.5 rounded-full bg-surface-2 p-1"
    >
      {OPTIONS.map((opt) => {
        const active = preference === opt.value;
        return (
          <button
            key={opt.value}
            role="radio"
            aria-checked={active}
            title={opt.label}
            onClick={() => setPreference(opt.value)}
            className={cn(
              'flex h-[34px] w-[38px] items-center justify-center rounded-full transition',
              active
                ? 'bg-surface text-content shadow-soft'
                : 'text-content-muted hover:text-content',
            )}
          >
            <Icon name={opt.icon} size={18} />
          </button>
        );
      })}
    </div>
  );
}
