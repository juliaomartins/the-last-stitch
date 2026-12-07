import { useCommunity } from '../../api';
import { MenuButton, MenuPanel } from './MenuPanel';

/**
 * How everyone who played this Reddit post has fared, from the post's real tally. There are no
 * player rankings in this game, so none are shown.
 */
export function CommunityPanel({ onClose }: { onClose: () => void }) {
  const endings = useCommunity((s) => s.endings);
  const total = endings ? endings.good + endings.bad : 0;
  const gentle =
    endings && total > 0 ? Math.round((endings.good / total) * 100) : 0;
  return (
    <MenuPanel
      title="Community"
      subtitle="Every awakening on this Reddit post"
      onClose={onClose}
    >
      {!endings || total === 0 ? (
        <p className="font-serif text-[17px] leading-relaxed text-bone/85">
          No one has pulled the lever on this post yet. Yours could be the first
          awakening.
        </p>
      ) : (
        <div className="space-y-5">
          <p className="font-serif text-[17px] leading-relaxed text-bone/90">
            {total.toLocaleString()}{' '}
            {total === 1 ? 'creator has' : 'creators have'} pulled the lever
            here.
          </p>
          <div>
            <div
              className="flex h-3 overflow-hidden rounded-full bg-white/10"
              aria-hidden
            >
              <div className="bg-galvanic/80" style={{ width: `${gentle}%` }} />
              <div
                className="bg-[#c0574e]/80"
                style={{ width: `${100 - gentle}%` }}
              />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-[15px]">
              <div>
                <dt className="text-ash">A gentle awakening</dt>
                <dd className="font-display text-2xl text-galvanic">
                  {gentle}%{' '}
                  <span className="font-sans text-sm text-ash">
                    ({endings.good})
                  </span>
                </dd>
              </div>
              <div className="text-right">
                <dt className="text-ash">The creator destroyed</dt>
                <dd className="font-display text-2xl text-[#e08a80]">
                  {100 - gentle}%{' '}
                  <span className="font-sans text-sm text-ash">
                    ({endings.bad})
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
      <div className="mt-6 flex justify-end">
        <MenuButton variant="primary" onClick={onClose}>
          Close
        </MenuButton>
      </div>
    </MenuPanel>
  );
}
