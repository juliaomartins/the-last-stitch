import type { ReactNode } from 'react';
import { uiSelect } from '../../audio';

/**
 * The panel every menu screen opens in (settings, how to play, credits, community, confirmations).
 * Esc closes it through the game store, returning to the menu beneath.
 */
export function MenuPanel({
  title,
  subtitle,
  children,
  onClose,
  width = 'max-w-xl',
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  width?: string;
}) {
  return (
    <div
      className="menu-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`menu-panel ${width}`}
      >
        <button
          type="button"
          className="menu-panel__close"
          onClick={onClose}
          aria-label="Close"
        >
          ×
        </button>
        <h2 className="menu-panel__title pr-10">{title}</h2>
        {subtitle && <p className="menu-panel__subtitle">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </section>
    </div>
  );
}

export function MenuButton({
  children,
  onClick,
  variant = 'default',
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: 'default' | 'primary' | 'danger';
}) {
  return (
    <button
      type="button"
      className={`menu-button ${variant === 'primary' ? 'menu-button--primary' : variant === 'danger' ? 'menu-button--danger' : ''}`}
      onClick={() => {
        uiSelect();
        onClick();
      }}
    >
      {children}
    </button>
  );
}
