import { useMemo, useState } from 'react';
import { Compass, MapPin, Skull, Upload, Home, Boxes, Users, Layers } from 'lucide-react';
import type { DungeonSummary, PieceSummary, TownEntry, WorldIndex } from '../types';

interface WorldAtlasProps {
  worldIndex: WorldIndex | null;
  activePieceId: string | null;
  linkedFolderName: string | null;
  onOpenPiece: (pieceId: string, focus?: [number, number]) => void;
  onOpenLegacyTown: () => void;
  onOpenLocalFile: () => void;
  onOpenDungeon: (dungeonId: string) => void;
}

export function WorldAtlas({
  worldIndex,
  activePieceId,
  linkedFolderName,
  onOpenPiece,
  onOpenLegacyTown,
  onOpenLocalFile,
  onOpenDungeon,
}: WorldAtlasProps) {
  const [hoveredPiece, setHoveredPiece] = useState<PieceSummary | null>(null);
  const [showTowns, setShowTowns] = useState(true);
  const [showDungeons, setShowDungeons] = useState(true);

  const pieceMap = useMemo(() => {
    const m = new Map<string, PieceSummary>();
    if (worldIndex) {
      for (const p of worldIndex.pieces) m.set(`${p.cx}_${p.cz}`, p);
    }
    return m;
  }, [worldIndex]);

  if (!worldIndex) {
    return (
      <div className="flex h-full items-center justify-center bg-oak-950 text-parchment-dim">
        Loading Hollowmere world index…
      </div>
    );
  }

  const [worldW, worldD] = worldIndex.size;
  const pieceSize = worldIndex.pieceSize;
  const cols = Math.ceil(worldW / pieceSize);
  const rows = Math.ceil(worldD / pieceSize);
  const focusPiece = hoveredPiece || worldIndex.pieces.find((p) => p.id === activePieceId) || worldIndex.pieces[0];

  const townsInPiece = (p: PieceSummary) =>
    worldIndex.towns.filter(
      (t) =>
        t.x >= p.cx * pieceSize &&
        t.x < (p.cx + 1) * pieceSize &&
        t.z >= p.cz * pieceSize &&
        t.z < (p.cz + 1) * pieceSize
    );

  const dungeonsInPiece = (p: PieceSummary) =>
    worldIndex.dungeons.filter(
      (d) =>
        d.x >= p.cx * pieceSize &&
        d.x < (p.cx + 1) * pieceSize &&
        d.z >= p.cz * pieceSize &&
        d.z < (p.cz + 1) * pieceSize
    );

  const jumpToTown = (t: TownEntry) => {
    const cx = Math.floor(t.x / pieceSize);
    const cz = Math.floor(t.z / pieceSize);
    onOpenPiece(`p_${cx}_${cz}`, [t.x, t.z]);
  };

  const jumpToDungeonEntrance = (d: DungeonSummary) => {
    const cx = Math.floor(d.x / pieceSize);
    const cz = Math.floor(d.z / pieceSize);
    onOpenPiece(`p_${cx}_${cz}`, [d.x, d.z]);
  };

  return (
    <div className="flex h-full overflow-hidden bg-oak-950">
      {/* Left: Interactive 640x640 World Map */}
      <div className="flex flex-1 flex-col items-center justify-center overflow-auto p-6">
        <div className="mb-3 flex w-full max-w-[700px] items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-brass-400">
              {worldIndex.name} World Atlas
            </h2>
            <p className="text-sm text-parchment-dim">
              {worldW} × {worldD} tiles across {worldIndex.pieces.length} streamed pieces ({pieceSize} × {pieceSize} each). Click any tile to open it in 3D.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTowns((v) => !v)}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold transition ${
                showTowns
                  ? 'border-brass-500 bg-oak-700 text-brass-300'
                  : 'border-oak-600 bg-oak-900 text-parchment-dim hover:text-parchment'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" /> Towns
            </button>
            <button
              onClick={() => setShowDungeons((v) => !v)}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold transition ${
                showDungeons
                  ? 'border-brass-500 bg-oak-700 text-brass-300'
                  : 'border-oak-600 bg-oak-900 text-parchment-dim hover:text-parchment'
              }`}
            >
              <Skull className="h-3.5 w-3.5" /> Dungeons
            </button>
          </div>
        </div>

        <div className="relative aspect-square w-full max-w-[700px] overflow-hidden rounded-lg border-2 border-[#6b5236] bg-[#120d08] shadow-2xl">
          <img
            src="/hollowmere/world/full/overview.png"
            alt="Hollowmere 640 by 640 world overview"
            className="h-full w-full object-cover select-none"
            draggable={false}
          />

          {/* 5x5 Clickable Piece Grid */}
          <div
            className="absolute inset-0 grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, 1fr)`,
              gridTemplateRows: `repeat(${rows}, 1fr)`,
            }}
          >
            {Array.from({ length: rows }).map((_, cz) =>
              Array.from({ length: cols }).map((_, cx) => {
                const p = pieceMap.get(`${cx}_${cz}`);
                if (!p) return <div key={`${cx}_${cz}`} />;
                const isActive = p.id === activePieceId;
                const isHovered = hoveredPiece?.id === p.id;
                return (
                  <button
                    key={p.id}
                    onMouseEnter={() => setHoveredPiece(p)}
                    onMouseLeave={() => setHoveredPiece(null)}
                    onClick={() => onOpenPiece(p.id)}
                    className={`group relative flex flex-col items-start justify-between border text-left transition ${
                      isActive
                        ? 'border-brass-300 bg-brass-500/20 shadow-[inset_0_0_0_2px_rgba(240,210,143,0.9)]'
                        : isHovered
                        ? 'border-brass-400/90 bg-brass-500/15'
                        : 'border-[#00000055] hover:bg-white/5'
                    }`}
                    title={`Open ${p.id}.json (${cx * pieceSize}..${(cx + 1) * pieceSize}, ${cz * pieceSize}..${(cz + 1) * pieceSize})`}
                  >
                    <span
                      className={`m-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-tight ${
                        isActive
                          ? 'bg-brass-500 text-oak-950'
                          : 'bg-oak-950/75 text-parchment/90 group-hover:bg-oak-950'
                      }`}
                    >
                      {p.id}
                    </span>
                    <div className="m-1 flex flex-wrap gap-1 rounded bg-oak-950/70 px-1.5 py-0.5 text-[10px] text-parchment-dim opacity-0 transition group-hover:opacity-100">
                      <span>{p.buildings}B</span>
                      <span>·</span>
                      <span>{p.objects}O</span>
                      <span>·</span>
                      <span>{p.spawns}S</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Town Markers */}
          {showTowns &&
            worldIndex.towns.map((t) => (
              <button
                key={t.id}
                onClick={(e) => {
                  e.stopPropagation();
                  jumpToTown(t);
                }}
                style={{ left: `${(t.x / worldW) * 100}%`, top: `${(t.z / worldD) * 100}%` }}
                className="group absolute z-10 -translate-x-1/2 -translate-y-1/2"
                title={`${t.name} (${t.x}, ${t.z}) — click to edit in 3D`}
              >
                <span className="block h-3 w-3 rounded-full border-2 border-oak-950 bg-brass-400 shadow transition group-hover:scale-125 group-hover:bg-brass-300" />
                <span className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-oak-950/90 px-1.5 py-0.5 font-display text-[10px] font-bold text-brass-300 shadow">
                  {t.name}
                </span>
              </button>
            ))}

          {/* Dungeon Markers */}
          {showDungeons &&
            worldIndex.dungeons.map((d) => (
              <button
                key={d.id}
                onClick={(e) => {
                  e.stopPropagation();
                  jumpToDungeonEntrance(d);
                }}
                style={{ left: `${(d.x / worldW) * 100}%`, top: `${(d.z / worldD) * 100}%` }}
                className="group absolute z-10 -translate-x-1/2 -translate-y-1/2"
                title={`${d.name} (Lv ${d.level[0]}–${d.level[1]})`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded border border-[#f8a08a] bg-[#5c1e16]/95 text-[#ffd2c6] shadow transition group-hover:scale-115">
                  <Skull className="h-3 w-3" />
                </span>
              </button>
            ))}
        </div>
      </div>

      {/* Right: Inspector & Quick Actions */}
      <aside className="flex w-[330px] shrink-0 flex-col gap-4 overflow-y-auto border-l-2 border-[#4d3927] bg-oak-900 p-4">
        {focusPiece && (
          <section className="rounded border border-[#4d3927] bg-oak-800/80 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-bold text-brass-400">{focusPiece.id}.json</div>
                <div className="font-display text-base font-bold text-parchment">
                  Piece ({focusPiece.cx}, {focusPiece.cz})
                </div>
              </div>
              {focusPiece.id === activePieceId && (
                <span className="rounded bg-brass-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brass-300">
                  Open
                </span>
              )}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded border border-oak-700 bg-oak-950/70 py-1.5">
                <div className="flex items-center justify-center gap-1 text-brass-400">
                  <Home className="h-3.5 w-3.5" />
                  <span className="text-sm font-bold text-parchment">{focusPiece.buildings}</span>
                </div>
                <div className="text-[10px] text-parchment-dim">Buildings</div>
              </div>
              <div className="rounded border border-oak-700 bg-oak-950/70 py-1.5">
                <div className="flex items-center justify-center gap-1 text-brass-400">
                  <Boxes className="h-3.5 w-3.5" />
                  <span className="text-sm font-bold text-parchment">{focusPiece.objects}</span>
                </div>
                <div className="text-[10px] text-parchment-dim">Objects</div>
              </div>
              <div className="rounded border border-oak-700 bg-oak-950/70 py-1.5">
                <div className="flex items-center justify-center gap-1 text-brass-400">
                  <Users className="h-3.5 w-3.5" />
                  <span className="text-sm font-bold text-parchment">{focusPiece.spawns}</span>
                </div>
                <div className="text-[10px] text-parchment-dim">Spawns</div>
              </div>
            </div>

            <div className="mt-2.5 flex justify-between text-xs text-parchment-dim">
              <span>World bounds</span>
              <span className="font-mono text-parchment">
                {focusPiece.cx * pieceSize}–{(focusPiece.cx + 1) * pieceSize}, {focusPiece.cz * pieceSize}–{(focusPiece.cz + 1) * pieceSize}
              </span>
            </div>

            {(townsInPiece(focusPiece).length > 0 || dungeonsInPiece(focusPiece).length > 0) && (
              <div className="mt-3 space-y-1.5 border-t border-oak-700 pt-2.5">
                {townsInPiece(focusPiece).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => jumpToTown(t)}
                    className="flex w-full items-center justify-between rounded bg-oak-900/80 px-2 py-1 text-left text-xs hover:bg-oak-700"
                  >
                    <span className="flex items-center gap-1.5 text-brass-300">
                      <MapPin className="h-3 w-3" /> {t.name}
                    </span>
                    <span className="font-mono text-[10px] text-parchment-dim">
                      {t.x},{t.z}
                    </span>
                  </button>
                ))}
                {dungeonsInPiece(focusPiece).map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onOpenDungeon(d.id)}
                    className="flex w-full items-center justify-between rounded bg-[#3a1813]/70 px-2 py-1 text-left text-xs hover:bg-[#4e211b]"
                  >
                    <span className="flex items-center gap-1.5 text-[#ffb4a0]">
                      <Skull className="h-3 w-3" /> {d.name}
                    </span>
                    <span className="text-[10px] text-parchment-dim">
                      Lv {d.level[0]}–{d.level[1]}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => onOpenPiece(focusPiece.id)}
              className="mt-3 w-full rounded border border-brass-400 bg-gradient-to-b from-brass-400 to-[#b08338] px-3 py-1.5 text-sm font-bold text-oak-950 shadow transition hover:brightness-110"
            >
              Open {focusPiece.id}.json in 3D Editor
            </button>
          </section>
        )}

        {/* Quick Open */}
        <section className="space-y-2">
          <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-brass-400">
            <Compass className="h-3.5 w-3.5" /> Quick Open
          </h3>
          <button
            onClick={onOpenLocalFile}
            className="flex w-full items-center gap-2 rounded border border-[#5a4430] bg-oak-800 px-3 py-2 text-left text-sm font-semibold text-parchment transition hover:border-brass-500 hover:bg-oak-700"
          >
            <Upload className="h-4 w-4 text-brass-400" />
            Open Local Piece or .map.json
          </button>
          <button
            onClick={onOpenLegacyTown}
            className="flex w-full items-center gap-2 rounded border border-[#5a4430] bg-oak-800 px-3 py-2 text-left text-sm font-semibold text-parchment transition hover:border-brass-500 hover:bg-oak-700"
          >
            <Layers className="h-4 w-4 text-brass-400" />
            Legacy Hollowmere Town (72×72)
          </button>
          {linkedFolderName && (
            <p className="rounded border border-[#4c6f38] bg-[#1e2d16]/70 px-2.5 py-1.5 text-xs text-[#c7e8b0]">
              Reading & saving directly with <strong>{linkedFolderName}</strong>.
            </p>
          )}
        </section>

        {/* Regions */}
        <section className="space-y-1.5">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-brass-400">
            World Regions
          </h3>
          <div className="space-y-1">
            {worldIndex.regions.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded border border-oak-700/70 bg-oak-950/50 px-2.5 py-1.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-sm border border-black"
                    style={{ background: r.color }}
                  />
                  <span className="font-semibold text-parchment">{r.name}</span>
                </span>
                <span className="text-[11px] text-parchment-dim">
                  Lv {r.min}–{r.max}
                </span>
              </div>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}
