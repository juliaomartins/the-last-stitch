import type { ReactNode } from 'react';

export function KeyCap({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <span
      className={`inline-flex h-7 items-center justify-center rounded-md border border-white/70 bg-black/40 font-semibold text-[13px] text-white shadow-[inset_0_-2px_0_rgba(255,255,255,0.15)] ${wide ? 'px-2' : 'w-7'}`}
    >
      {children}
    </span>
  );
}
