import { navigateTo } from '@devvit/web/client';
import type { ReactNode } from 'react';
import { MenuButton, MenuPanel } from './MenuPanel';

const HACKATHON_URL = 'https://redditgameofday2026.devpost.com/';
const APP_URL = 'https://developers.reddit.com/apps/the-last-stitch';

/** Opens an external page. Inside Reddit's iframe this must go through Devvit's navigateTo. */
function CreditLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      className="underline decoration-brass/50 underline-offset-2 hover:text-galvanic"
      href={href}
      onClick={(event) => {
        event.preventDefault();
        try {
          navigateTo(href);
        } catch {
          window.open(href, '_blank', 'noopener,noreferrer');
        }
      }}
    >
      {children}
    </a>
  );
}

function CreditRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="menu-section-title mb-1">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function CreditsPanel({ onClose }: { onClose: () => void }) {
  return (
    <MenuPanel
      title="Credits"
      subtitle="The Last Stitch: Frankenstein, The Creator's Choice"
      onClose={onClose}
    >
      <dl className="space-y-4 font-serif text-[17px] leading-snug text-bone/90">
        <CreditRow label="Made for">
          <CreditLink href={HACKATHON_URL}>
            Reddit Game of the Day 2026
          </CreditLink>
        </CreditRow>
        <CreditRow label="Reddit app">
          <CreditLink href={APP_URL}>the-last-stitch</CreditLink> on the Reddit
          Developer Platform
        </CreditRow>
        <CreditRow label="Inspired by">
          Mary Shelley, <i>Frankenstein; or, The Modern Prometheus</i> (1818)
        </CreditRow>
        <CreditRow label="Creature model">
          <CreditLink href="https://sketchfab.com/3d-models/frankenstein-s-monster-0e8d66cb3d4b486b9172f320f70b520f">
            &ldquo;Frankenstein S Monster&rdquo;
          </CreditLink>{' '}
          by{' '}
          <CreditLink href="https://sketchfab.com/samierh49">ennana</CreditLink>
          ,{' '}
          <CreditLink href="https://creativecommons.org/licenses/by/4.0/">
            CC BY 4.0
          </CreditLink>
        </CreditRow>
        <CreditRow label="First-person hands">
          <CreditLink href="https://sketchfab.com/3d-models/hands-animation-9f63e924253b4179adb79b117a26d385">
            &ldquo;hands animation&rdquo;
          </CreditLink>{' '}
          by{' '}
          <CreditLink href="https://sketchfab.com/hugocolauto">
            hugo colauto
          </CreditLink>
          , Sketchfab Standard licence
        </CreditRow>
        <CreditRow label="Music and sound">
          Generated live in the browser; no recordings are used.
        </CreditRow>
        <CreditRow label="Built with">
          Reddit Devvit, React Three Fiber, Three.js, Drei, Zustand and Tailwind
          CSS
        </CreditRow>
      </dl>
      <div className="mt-6 flex justify-end">
        <MenuButton variant="primary" onClick={onClose}>
          Close
        </MenuButton>
      </div>
    </MenuPanel>
  );
}
