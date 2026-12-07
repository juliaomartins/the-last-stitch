import { useEffect, useRef, type KeyboardEvent } from 'react';
import { uiHover, uiSelect } from '../../audio';

export type MenuEntry = {
  id: string;
  label: string;
  onSelect: (event: MouseEvent) => void;
  primary?: boolean;
  /** A short note beside the label, e.g. when a saved run was last played. */
  hint?: string;
};

const ARC =
  '0,5 14,3 26,7 39,2 52,6 66,4 79,8 92,3 106,6 119,2 133,7 146,4 160,6 173,3 187,7 200,5';

/**
 * A game menu: a vertical list of actions. Arrow keys, Home and End move between items, Enter or a
 * click selects. The item in focus (or under the pointer) carries the galvanic current.
 */
export function MenuList({
  entries,
  label,
  autoFocus = false,
  baseDelay = 0,
}: {
  entries: MenuEntry[];
  label: string;
  autoFocus?: boolean;
  /** Seconds before the first item's entrance; items follow in a short cascade. */
  baseDelay?: number;
}) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!autoFocus) return;
    list.current
      ?.querySelector<HTMLButtonElement>('button')
      ?.focus({ preventScroll: true });
  }, [autoFocus]);

  // If focus has wandered off (a click on the background), arrow keys bring it back to the menu,
  // unless a menu panel is open (its sliders and buttons use the arrows themselves).
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const root = list.current;
      if (!root || root.contains(document.activeElement)) return;
      if (document.querySelector('.menu-backdrop')) return;
      const buttons = root.querySelectorAll<HTMLButtonElement>('button');
      const target =
        e.key === 'ArrowDown' ? buttons[0] : buttons[buttons.length - 1];
      if (!target) return;
      e.preventDefault();
      target.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const buttons = [
      ...(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? []),
    ];
    const at = buttons.findIndex((b) => b === document.activeElement);
    const go = (i: number) => {
      e.preventDefault();
      buttons[(i + buttons.length) % buttons.length]?.focus();
    };
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at < 0 ? buttons.length - 1 : at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(buttons.length - 1);
  };

  return (
    <nav aria-label={label}>
      <ul ref={list} className="menu-list" onKeyDown={onKeyDown}>
        {entries.map((entry, i) => (
          <li key={entry.id}>
            <button
              type="button"
              className={`menu-item ${entry.primary ? 'menu-item--primary' : ''}`}
              style={{ animationDelay: `${baseDelay + i * 0.06}s` }}
              onMouseEnter={uiHover}
              onFocus={uiHover}
              onClick={(e) => {
                uiSelect();
                entry.onSelect(e.nativeEvent);
              }}
            >
              <span className="menu-item__label">{entry.label}</span>
              {entry.hint && (
                <span className="menu-item__hint">{entry.hint}</span>
              )}
              <svg
                className="menu-item__arc"
                viewBox="0 0 200 10"
                preserveAspectRatio="none"
                aria-hidden
              >
                <polyline points={ARC} />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
