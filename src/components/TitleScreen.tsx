import { GameMode } from '../game/types';

interface TitleScreenProps {
  onStart: (mode: GameMode) => void;
  onTeleportStart: (spotId: string) => void;
}

export function TitleScreen({ onStart, onTeleportStart }: TitleScreenProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-[#0a1320]/45 via-transparent to-[#0a1320]/65 px-6 py-10">
      {/* Top spacer */}
      <div />

      {/* Authentic Minecraft Centered Menu over Live 3D Panorama */}
      <div className="pointer-events-auto flex w-full max-w-md flex-col items-center text-center">
        <div className="relative mb-9">
          <h1
            className="font-mc-title text-4xl leading-tight tracking-wider text-[#e8edf2] sm:text-5xl"
            style={{
              textShadow: '0 4px 0 #4d5966, 0 8px 0 #1f2730, 0 12px 22px rgba(0,0,0,0.65)',
            }}
          >
            DEEP FREEZE
          </h1>
          <div
            className="mc-splash pointer-events-none absolute -bottom-4 -right-6 whitespace-nowrap font-mc text-xs font-bold text-[#ffff55] sm:text-sm"
            style={{ textShadow: '2px 2px 0 #3f3f00' }}
          >
            Now with Villages!
          </div>
        </div>

        <div className="flex w-full max-w-[340px] flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onStart('survival')}
            className="mc-btn-green w-full py-3 text-sm tracking-wide cursor-pointer"
          >
            Singleplayer (Survival)
          </button>
          <button
            type="button"
            onClick={() => onStart('creative')}
            className="mc-btn w-full py-3 text-sm tracking-wide cursor-pointer"
          >
            Creative World
          </button>
          <div className="mt-1 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onTeleportStart('village')}
              className="mc-btn py-2.5 text-xs cursor-pointer"
            >
              Visit Village
            </button>
            <button
              type="button"
              onClick={() => onTeleportStart('ice-track')}
              className="mc-btn py-2.5 text-xs cursor-pointer"
            >
              Ice Caves
            </button>
          </div>
        </div>
      </div>

      {/* Authentic Minecraft Bottom-Left / Bottom-Right Edition Footer */}
      <div className="flex w-full items-end justify-between text-[11px] font-mc text-white/90 mc-shadow">
        <span>Deep Freeze 26.4</span>
        <span className="hidden sm:inline">WASD Move · LMB Break · RMB Use · E Inventory · F3 Debug</span>
      </div>
    </div>
  );
}
