import { useEffect, useRef, useState } from 'react';
import { DeepFreezeEngine } from './game/engine';
import { GameSnapshot } from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { Hotbar } from './components/Hotbar';
import { InventoryModal, TabId } from './components/InventoryModal';
import { PauseModal } from './components/PauseModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DeepFreezeEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryTab, setInventoryTab] = useState<TabId>('catalog');

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new DeepFreezeEngine(el, (next) => {
      setSnap(next);
    });
    engine.onOpenCrafting = () => {
      if (document.pointerLockElement) document.exitPointerLock();
      setInventoryTab('crafting');
      setInventoryOpen(true);
    };
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global E / Escape toggles for Inventory and Pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine || !snap) return;

      if (e.code === 'KeyE' && snap.screen === 'playing') {
        e.preventDefault();
        setInventoryTab('catalog');
        setInventoryOpen((open) => {
          const next = !open;
          if (next && document.pointerLockElement) {
            document.exitPointerLock();
          } else if (!next) {
            engine.requestLock();
          }
          return next;
        });
      } else if (e.code === 'Escape') {
        if (inventoryOpen) {
          setInventoryOpen(false);
          engine.requestLock();
        } else if (snap.screen === 'playing') {
          engine.pauseGame();
        } else if (snap.screen === 'paused') {
          engine.resumeGame();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap, inventoryOpen]);

  const frostOpacity = snap ? Math.min(0.62, Math.max(0, (snap.frost - 10) / 100) * 0.72) : 0;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0a1624]">
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Freezing icy screen-edge vignette (26.4 Freezing Effect) */}
      {snap && snap.screen === 'playing' && frostOpacity > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-200"
          style={{
            opacity: frostOpacity,
            boxShadow: 'inset 0 0 110px 38px rgba(132, 224, 255, 0.85), inset 0 0 36px 8px rgba(224, 247, 255, 0.75)',
          }}
        />
      )}

      {/* Damage hit flash overlay */}
      {snap && snap.damageFlash > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 bg-rose-600/35"
          style={{ opacity: snap.damageFlash }}
        />
      )}

      {/* Live 3D Panorama Title Screen */}
      {snap?.screen === 'title' && (
        <TitleScreen
          onStart={(mode) => engineRef.current?.startGame(mode)}
          onTeleportStart={(spotId) => {
            engineRef.current?.startGame('survival');
            engineRef.current?.teleportTo(spotId);
          }}
        />
      )}

      {/* Minimal Authentic Minecraft In-Game HUD */}
      {snap?.screen === 'playing' && !inventoryOpen && (
        <>
          {/* Classic F3 Debug Overlay (toggled with F3 key, hidden by default) */}
          {snap.f3Open && (
            <div className="pointer-events-none fixed left-2 top-2 z-20 flex flex-col gap-0.5 bg-black/50 px-2 py-1 font-mono-tech text-[11px] leading-snug text-white">
              <span>Deep Freeze 26.4 (Vanilla Mechanics)</span>
              <span>XYZ: {snap.coords.x} / {snap.coords.y} / {snap.coords.z}</span>
              <span>Facing: {snap.facing}</span>
              <span>Biome: {snap.biome}</span>
              <span>Entities: {snap.frostbiteCount} Frostbites · {snap.villagerCount} Villagers</span>
              <span>Freezing: {snap.frost}% · Fog: {snap.improvedFog ? 'Sky-Blended' : 'Classic'}</span>
              <span>Shaders: {snap.shaderMode} · Weather: {snap.weatherMode}</span>
            </div>
          )}

          {/* Top-right compact classic Minecraft utility buttons */}
          <div className="fixed right-3 top-3 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (document.pointerLockElement) document.exitPointerLock();
                setInventoryTab('catalog');
                setInventoryOpen(true);
              }}
              className="mc-btn px-2.5 py-1.5 text-[10px] cursor-pointer"
              title="Inventory & Crafting (E)"
            >
              Craft (E)
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMute()}
              className="mc-btn px-2.5 py-1.5 text-[10px] cursor-pointer"
              title="Toggle Sound"
            >
              {snap.muted ? 'Muted' : 'Sound'}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.pauseGame()}
              className="mc-btn px-2.5 py-1.5 text-[10px] cursor-pointer"
              title="Game Menu & Teleports (Esc)"
            >
              Menu
            </button>
          </div>

          {/* Center crisp Minecraft plus crosshair */}
          <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
            <div className="relative h-4 w-4">
              <div className="absolute left-1/2 top-0 h-4 w-[2px] -translate-x-1/2 bg-white mix-blend-difference" />
              <div className="absolute left-0 top-1/2 h-[2px] w-4 -translate-y-1/2 bg-white mix-blend-difference" />
            </div>
          </div>

          {/* Subtle targeted block name below crosshair */}
          {snap.targetName && (
            <div className="pointer-events-none fixed left-1/2 top-[54%] z-20 -translate-x-1/2 text-center font-mc">
              <div className="text-[11px] font-bold text-white mc-shadow">
                {snap.targetName}
              </div>
              {snap.targetHint && (
                <div className="mt-0.5 text-[9px] text-[#ffff88] mc-shadow">
                  {snap.targetHint}
                </div>
              )}
            </div>
          )}

          {/* Classic Minecraft actionbar / toast text */}
          {snap.toast && (
            <div className="pointer-events-none fixed left-1/2 top-12 z-30 -translate-x-1/2 border-2 border-black bg-[#1c1c1c]/90 px-3 py-1 font-mc text-[11px] text-[#ffff55] shadow-lg">
              {snap.toast}
            </div>
          )}

          {/* Jukebox Now Playing banner */}
          {snap.jukeboxPlaying && snap.jukeboxTrackTitle && (
            <div className="pointer-events-none fixed bottom-32 left-1/2 z-20 -translate-x-1/2 font-mc text-[11px] text-[#7dff29] mc-shadow">
              Now Playing: {snap.jukeboxTrackTitle}
              {snap.jukeboxPlaylistActive ? ` (Playlist ${snap.jukeboxPlaylistCount})` : ''}
            </div>
          )}

          {/* Ice Boat riding speed & exit bar */}
          {snap.ridingBoat && (
            <div className="mc-panel fixed bottom-28 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 px-3 py-1.5 text-[10px]">
              <span className="font-bold text-[#3f3f3f]">{snap.boatSpeed.toFixed(1)} m/s</span>
              <span>WASD steer · Shift exit</span>
              <button
                type="button"
                onClick={() => engineRef.current?.exitBoat()}
                className="mc-btn px-2 py-0.5 text-[10px] cursor-pointer"
              >
                Exit
              </button>
            </div>
          )}

          {/* Subtle Elytra gliding indicator */}
          {snap.gliding && (
            <div className="pointer-events-none fixed bottom-28 left-1/2 z-20 -translate-x-1/2 font-mc text-[11px] text-[#bae6fd] mc-shadow">
              Gliding (Elytra) · Aim to soar
            </div>
          )}

          {/* Authentic bottom-center hotbar with Hearts, Hunger & XP bar */}
          <Hotbar snap={snap} onSelectSlot={(i) => engineRef.current?.selectSlot(i)} />
        </>
      )}

      {/* Classic Minecraft Inventory / Crafting / Brewing / Jukebox Modal */}
      {snap && inventoryOpen && (
        <InventoryModal
          snap={snap}
          initialTab={inventoryTab}
          onClose={() => {
            setInventoryOpen(false);
            engineRef.current?.requestLock();
          }}
          onEquip={(id, slotIdx) => engineRef.current?.equipItemToHotbar(id, slotIdx)}
          onCraft={(recipeId) => engineRef.current?.craftRecipe(recipeId)}
          onPlayTrack={(trackId) => engineRef.current?.toggleJukebox(trackId)}
          onStopMusic={() => engineRef.current?.stopJukebox()}
        />
      )}

      {/* Authentic Minecraft Game Menu & Landmark Teleports */}
      {snap?.screen === 'paused' && (
        <PauseModal
          snap={snap}
          onResume={() => engineRef.current?.resumeGame()}
          onTeleport={(spotId) => engineRef.current?.teleportTo(spotId)}
          onToggleFog={() => engineRef.current?.toggleImprovedFog()}
          onCycleShader={() => engineRef.current?.cycleShaderMode()}
          onCycleWeather={() => engineRef.current?.cycleWeatherMode()}
          onSetTime={(t) => engineRef.current?.setTimeOfDay(t)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMode={() => engineRef.current?.setMode(snap.mode === 'survival' ? 'creative' : 'survival')}
          onResetWorld={() => engineRef.current?.resetWorld()}
        />
      )}
    </div>
  );
}
