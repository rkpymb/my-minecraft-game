import { GameSnapshot, getItemName } from '../game/types';
import { getItemIconUrl } from '../game/textures';

interface HotbarProps {
  snap: GameSnapshot;
  onSelectSlot: (idx: number) => void;
}

function PixelHeart({ state }: { state: 'full' | 'half' | 'empty' | 'frost' }) {
  const fill =
    state === 'frost' ? '#7de8ff' : state === 'full' ? '#ef1f1f' : '#2b2b2b';
  const shine = state === 'frost' ? '#e6fbff' : '#ff8c8c';
  return (
    <svg width="16" height="16" viewBox="0 0 9 9" className="pixelated shrink-0">
      <path d="M1 2h2V1h1v1h1V1h1v1h2v3H7v1H6v1H5v1H4V7H3V6H2V5H1V2z" fill="#000" />
      <path d="M2 2h1v1h1v1h1V3h1V2h1v2H6v1H5v1H4V5H3V4H2V2z" fill={state === 'empty' ? '#2b2b2b' : fill} />
      {state === 'half' && <path d="M4.5 2H7v2H6v1H5v1H4.5V2z" fill="#2b2b2b" />}
      {(state === 'full' || state === 'half' || state === 'frost') && (
        <rect x="2" y="2" width="1" height="1" fill={shine} />
      )}
    </svg>
  );
}

function PixelDrumstick({ state }: { state: 'full' | 'half' | 'empty' }) {
  const meat = state === 'empty' ? '#2b2b2b' : '#c97236';
  const crust = state === 'empty' ? '#2b2b2b' : '#8a481e';
  return (
    <svg width="16" height="16" viewBox="0 0 9 9" className="pixelated shrink-0">
      <path d="M1 1h4v1h1v1h1v2H6v1H5v1H4v1H2V7H1V6H0V3h1V1z" fill="#000" />
      <path d="M1 2h3v1h1v2H4v1H2V5H1V2z" fill={meat} />
      {state === 'half' && <rect x="1" y="2" width="2" height="3" fill="#2b2b2b" />}
      {state !== 'empty' && <rect x="3" y="4" width="1" height="1" fill={crust} />}
      <path d="M5 5h1v1h1v1H6v1H5V5z" fill={state === 'empty' ? '#3a3a3a' : '#f1f5f9'} />
    </svg>
  );
}

export function Hotbar({ snap, onSelectSlot }: HotbarProps) {
  const activeItem = snap.hotbar[snap.selectedSlot];
  const maxIcons = 10;
  const xpPct = Math.max(0, Math.min(100, snap.xp));

  return (
    <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1">
      {/* Classic fading item name right above hearts/hotbar */}
      <div className="min-h-[18px] text-center font-mc text-xs tracking-wide text-white mc-shadow">
        {activeItem ? getItemName(activeItem.id) : ''}
      </div>

      {/* Survival Status Bars: Hearts (left), XP Level (center), Hunger Drumsticks (right) */}
      {snap.mode === 'survival' && (
        <div className="flex w-full max-w-[428px] flex-col gap-1 px-0.5">
          <div className="flex items-center justify-between">
            {/* 10 Pixel Hearts (turns icy cyan when Freezing!) */}
            <div className="flex items-center gap-[1px]" aria-label={`Health ${snap.health} of ${snap.maxHealth}`}>
              {Array.from({ length: maxIcons }).map((_, i) => {
                const hp = snap.health - i * 2;
                const state =
                  hp >= 2 ? (snap.isFreezing ? 'frost' : 'full') : hp === 1 ? 'half' : 'empty';
                return <PixelHeart key={i} state={state} />;
              })}
            </div>

            {/* 10 Pixel Hunger Drumsticks */}
            <div className="flex items-center gap-[1px]" aria-label={`Hunger ${snap.hunger} of ${snap.maxHunger}`}>
              {Array.from({ length: maxIcons }).map((_, i) => {
                const hg = snap.hunger - i * 2;
                const state = hg >= 2 ? 'full' : hg === 1 ? 'half' : 'empty';
                return <PixelDrumstick key={i} state={state} />;
              })}
            </div>
          </div>

          {/* Authentic Green Minecraft XP Bar + Level Number */}
          <div className="relative h-2 w-full border border-black bg-[#1b2416]">
            <div
              className="h-full bg-[#80ff20] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${xpPct / 100})` }}
            />
            <span
              className="absolute left-1/2 -top-3.5 -translate-x-1/2 font-mc text-xs font-bold text-[#80ff20]"
              style={{ textShadow: '1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000' }}
            >
              {snap.xpLevel}
            </span>
          </div>
        </div>
      )}

      {/* Authentic 9-slot Minecraft Hotbar */}
      <div className="mc-hotbar-frame pointer-events-auto flex items-center p-[2px]">
        {snap.hotbar.map((slot, idx) => {
          const active = idx === snap.selectedSlot;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectSlot(idx)}
              className={`relative flex h-11 w-11 items-center justify-center cursor-pointer sm:h-12 sm:w-12 ${
                active ? 'mc-slot-active z-10' : 'border border-[#3d3d3d] bg-[#1f1f1f]/60 hover:bg-[#3a3a3a]/70'
              }`}
              title={slot ? getItemName(slot.id) : `Empty slot ${idx + 1}`}
            >
              <span className="absolute left-1 top-0.5 font-mc text-[8px] text-white/45">
                {idx + 1}
              </span>
              {slot && (
                <>
                  <img
                    src={getItemIconUrl(slot.id)}
                    alt={getItemName(slot.id)}
                    className="h-8 w-8 pixelated"
                    draggable={false}
                  />
                  {slot.count > 1 && snap.mode === 'survival' && (
                    <span className="absolute bottom-0.5 right-1 font-mc text-[10px] font-bold text-white mc-shadow">
                      {slot.count}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
