import { useState } from 'react';
import {
  ALL_PLACEABLE_BLOCKS,
  ALL_SPECIAL_ITEMS,
  AnyItemId,
  BLOCK_DEFS,
  GameSnapshot,
  ItemKind,
  MUSIC_TRACKS,
  MusicTrackId,
  RECIPES,
  SPECIAL_ITEMS,
  SpecialItemId,
  getItemName,
  getItemShortDesc,
  isBlockId,
  isItem264,
} from '../game/types';
import { getItemIconUrl } from '../game/textures';

interface InventoryModalProps {
  snap: GameSnapshot;
  initialTab?: TabId;
  onClose: () => void;
  onEquip: (id: AnyItemId, slotIndex?: number) => void;
  onCraft: (recipeId: string) => void;
  onPlayTrack: (trackId: MusicTrackId) => void;
  onStopMusic: () => void;
}

export type TabId = 'catalog' | 'crafting' | 'brewing' | 'jukebox';
type ItemFilter = 'all' | '264' | 'building' | 'tools' | 'food' | 'utility';

function matchesFilter(id: AnyItemId, filter: ItemFilter): boolean {
  if (filter === 'all') return true;
  if (filter === '264') return isItem264(id);
  if (isBlockId(id)) {
    const def = BLOCK_DEFS[id];
    if (filter === 'building') return def.category === 'building' || def.category === 'deep-freeze' || def.category === 'nature';
    if (filter === 'utility') return def.category === 'utility';
    return false;
  }
  const item = SPECIAL_ITEMS[id as SpecialItemId];
  if (!item) return false;
  if (filter === 'tools') return item.kind === ItemKind.Tool || item.kind === ItemKind.Projectile;
  if (filter === 'food') return item.kind === ItemKind.Food || item.kind === ItemKind.Currency;
  if (filter === 'utility') return item.kind === ItemKind.Potion || item.kind === ItemKind.Disc || item.kind === ItemKind.Boat || item.category === 'utility';
  return false;
}

export function InventoryModal({
  snap,
  initialTab = 'catalog',
  onClose,
  onEquip,
  onCraft,
  onPlayTrack,
  onStopMusic,
}: InventoryModalProps) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [filter, setFilter] = useState<ItemFilter>('all');

  const allItems: AnyItemId[] = [...ALL_SPECIAL_ITEMS, ...ALL_PLACEABLE_BLOCKS];
  const filteredItems = allItems.filter((id) => matchesFilter(id, filter));

  const filteredRecipes = RECIPES.filter((r) =>
    tab === 'brewing' ? r.category === 'brewing' : r.category !== 'brewing',
  );

  const filterButtons: { id: ItemFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: '264', label: '26.4' },
    { id: 'building', label: 'Building' },
    { id: 'tools', label: 'Tools' },
    { id: 'food', label: 'Food & Gems' },
    { id: 'utility', label: 'Utility' },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-3 sm:p-6">
      <div className="mc-panel flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden">
        {/* Classic Minecraft GUI Header & Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#555555] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-mc text-sm font-bold text-[#3f3f3f] sm:text-base">
              {tab === 'catalog'
                ? 'Inventory'
                : tab === 'crafting'
                  ? 'Crafting Table'
                  : tab === 'brewing'
                    ? 'Brewing Stand'
                    : 'Jukebox'}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <TabBtn active={tab === 'catalog'} onClick={() => setTab('catalog')} label="Items" />
              <TabBtn active={tab === 'crafting'} onClick={() => setTab('crafting')} label="Crafting" />
              <TabBtn active={tab === 'brewing'} onClick={() => setTab('brewing')} label="Brewing" />
              <TabBtn active={tab === 'jukebox'} onClick={() => setTab('jukebox')} label="Jukebox" />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mc-btn px-3 py-1 text-xs cursor-pointer"
          >
            X
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'catalog' && (
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#3f3f3f]">
                <span>Click any item to place into hotbar slot {snap.selectedSlot + 1}.</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {filterButtons.map((fb) => (
                    <button
                      key={fb.id}
                      type="button"
                      onClick={() => setFilter(fb.id)}
                      className={`px-2 py-1 text-[10px] cursor-pointer ${filter === fb.id ? 'mc-btn-green' : 'mc-btn'}`}
                    >
                      {fb.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((id) => {
                  const owned = snap.inventory[id] ?? 0;
                  const canEquip = snap.mode === 'creative' || owned > 0;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!canEquip}
                      onClick={() => onEquip(id)}
                      className={`mc-slot flex items-center gap-2.5 p-1.5 text-left ${
                        canEquip ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#5a5a5a]/45 border border-[#373737]">
                        <img src={getItemIconUrl(id)} alt={getItemName(id)} className="h-8 w-8 pixelated" />
                      </div>
                      <div className="min-w-0 flex-1 text-white mc-shadow">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[11px] font-bold">{getItemName(id)}</span>
                          <span className="shrink-0 text-[10px] text-[#ffff55]">
                            {snap.mode === 'creative' ? '∞' : owned}
                          </span>
                        </div>
                        <p className="truncate text-[9px] text-[#d6d6d6]" style={{ textShadow: 'none' }}>
                          {getItemShortDesc(id)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(tab === 'crafting' || tab === 'brewing') && (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {filteredRecipes.map((recipe) => {
                const canCraft =
                  snap.mode === 'creative' ||
                  recipe.ingredients.every((ing) => (snap.inventory[ing.id] ?? 0) >= ing.count);
                return (
                  <div
                    key={recipe.id}
                    className="mc-slot flex items-center justify-between gap-3 p-2.5 text-white"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#373737] bg-[#666666]">
                        <img src={getItemIconUrl(recipe.output.id)} alt={recipe.name} className="h-8 w-8 pixelated" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mc-shadow">
                          <span className="truncate text-[11px] font-bold">{recipe.name}</span>
                          <span className="text-[10px] text-[#ffff55]">×{recipe.output.count}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px]">
                          {recipe.ingredients.map((ing, i) => {
                            const have = snap.inventory[ing.id] ?? 0;
                            const ok = snap.mode === 'creative' || have >= ing.count;
                            return (
                              <span key={i} className={ok ? 'text-[#e2ffe2]' : 'text-[#ffb8b8]'}>
                                {ing.count} {getItemName(ing.id)}
                                {snap.mode === 'survival' ? ` (${have})` : ''}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => onCraft(recipe.id)}
                      className={`shrink-0 px-3 py-1.5 text-[10px] cursor-pointer ${canCraft ? 'mc-btn-green' : 'mc-btn'}`}
                    >
                      Craft
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'jukebox' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#7a7a7a] pb-3 text-[#2f2f2f]">
                <div>
                  <h3 className="text-xs font-bold">Jukebox Playlist Automation</h3>
                  <p className="mt-1 text-[10px]">
                    Place a Chest directly on top of a Jukebox to automatically queue all music discs.
                  </p>
                </div>
                {snap.jukeboxPlaying && (
                  <button
                    type="button"
                    onClick={onStopMusic}
                    className="mc-btn px-3 py-1.5 text-[10px] cursor-pointer"
                  >
                    Stop Music
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {MUSIC_TRACKS.map((track) => {
                  const playing = snap.jukeboxPlaying && snap.jukeboxTrackTitle === track.title;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onPlayTrack(track.id)}
                      className={`mc-slot flex flex-col items-start gap-2 p-3 text-left text-white cursor-pointer ${
                        playing ? 'ring-2 ring-[#ffff55]' : ''
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <img src={getItemIconUrl(track.discId)} alt={track.title} className="h-9 w-9 pixelated" />
                        <span className="text-[10px] text-[#ffff55]">{track.bpm} BPM</span>
                      </div>
                      <div className="mc-shadow">
                        <div className="text-xs font-bold">{track.title}</div>
                        <div className="text-[10px] text-[#e0e0e0]">
                          {track.artist} · {playing ? 'Playing' : 'Play'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Classic Bottom Hotbar Preview & Done */}
        <div className="flex items-center justify-between border-t-2 border-[#555555] px-4 py-2.5 text-[11px] text-[#3f3f3f]">
          <span>
            Slot {snap.selectedSlot + 1} · <strong className="capitalize">{snap.mode}</strong> · Emeralds:{' '}
            <strong className="text-[#0c6b3f]">{snap.inventory[114] ?? 0}</strong>
          </span>
          <button type="button" onClick={onClose} className="mc-btn px-4 py-1.5 text-xs cursor-pointer">
            Done (E)
          </button>
        </div>
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 text-[11px] cursor-pointer ${active ? 'mc-btn-green' : 'mc-btn'}`}
    >
      {label}
    </button>
  );
}
