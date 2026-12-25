import { GameSnapshot, TELEPORT_SPOTS } from '../game/types';

interface PauseModalProps {
  snap: GameSnapshot;
  onResume: () => void;
  onTeleport: (spotId: string) => void;
  onToggleFog: () => void;
  onCycleShader: () => void;
  onCycleWeather: () => void;
  onSetTime: (t: number) => void;
  onToggleMute: () => void;
  onToggleMode: () => void;
  onResetWorld: () => void;
}

export function PauseModal({
  snap,
  onResume,
  onTeleport,
  onToggleFog,
  onCycleShader,
  onCycleWeather,
  onSetTime,
  onToggleMute,
  onToggleMode,
  onResetWorld,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-4">
      <div className="flex w-full max-w-lg flex-col items-center gap-3 text-center">
        <h2 className="font-mc text-lg font-bold text-white mc-shadow">Game Menu</h2>

        <button
          type="button"
          onClick={onResume}
          className="mc-btn-green w-full max-w-[360px] py-2.5 text-sm cursor-pointer"
        >
          Back to Game
        </button>

        {/* Teleport buttons to Village, Ice Boat Track, Ice Caves & Ancient City */}
        <div className="mt-1 grid w-full grid-cols-2 gap-2">
          {TELEPORT_SPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => onTeleport(spot.id)}
              className="mc-btn px-2.5 py-2 text-center cursor-pointer"
            >
              <div className="text-[11px] font-bold leading-tight">{spot.name}</div>
              <div className="mt-0.5 text-[9px] text-[#e0e0e0]" style={{ textShadow: 'none' }}>
                {spot.subtitle}
              </div>
            </button>
          ))}
        </div>

        {/* Classic Options Row */}
        <div className="grid w-full grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onToggleFog}
            className="mc-btn px-2 py-2 text-[10px] cursor-pointer"
          >
            Fog: {snap.improvedFog ? 'Sky' : 'Classic'}
          </button>
          <button
            type="button"
            onClick={onToggleMode}
            className="mc-btn px-2 py-2 text-[10px] capitalize cursor-pointer"
          >
            Mode: {snap.mode}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="mc-btn px-2 py-2 text-[10px] cursor-pointer"
          >
            Audio: {snap.muted ? 'Off' : 'On'}
          </button>
        </div>

        {/* Shader & Weather Row */}
        <div className="grid w-full grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCycleShader}
            className="mc-btn px-2 py-2 text-[10px] capitalize cursor-pointer"
          >
            Shaders: {snap.shaderMode}
          </button>
          <button
            type="button"
            onClick={onCycleWeather}
            className="mc-btn px-2 py-2 text-[10px] capitalize cursor-pointer"
          >
            Weather: {snap.weatherMode}
          </button>
        </div>

        {/* Time Presets */}
        <div className="grid w-full grid-cols-3 gap-2">
          <button type="button" onClick={() => onSetTime(0.22)} className="mc-btn py-1.5 text-[10px] cursor-pointer">
            Day
          </button>
          <button type="button" onClick={() => onSetTime(0.5)} className="mc-btn py-1.5 text-[10px] cursor-pointer">
            Sunset
          </button>
          <button type="button" onClick={() => onSetTime(0.75)} className="mc-btn py-1.5 text-[10px] cursor-pointer">
            Night
          </button>
        </div>

        <button
          type="button"
          onClick={onResetWorld}
          className="mc-btn mt-1 w-full max-w-[360px] py-2 text-xs text-[#ffcccc] cursor-pointer"
        >
          Reset World &amp; Seed
        </button>
      </div>
    </div>
  );
}
