import { useEffect, useRef, useState } from 'react';
import { Download, Flame, Footprints, Save, Skull, ArrowUpRight, Sparkles } from 'lucide-react';
import type { DungeonFile, DungeonFloor, DungeonSpawn } from '../types';

const DUNGEONS = [
  { id: 'old-barrow', label: 'Old Barrow' },
  { id: 'smugglers-grotto', label: "Smuggler's Grotto" },
];

interface DungeonViewerProps {
  initialDungeonId?: string | null;
  canWriteDisk: boolean;
  onSaveDungeon: (filename: string, json: string) => Promise<void>;
}

const TILE_COLOR: Record<string, string> = {
  '#': '#1d1510',
  ' ': '#120d09',
  '.': '#4a3d31',
  ',': '#3d332a',
  '_': '#56473a',
  '~': '#2d5160',
  '+': '#7e5932',
  'D': '#8f6233',
  'P': '#6b5b49',
};

export function DungeonViewer({ initialDungeonId, canWriteDisk, onSaveDungeon }: DungeonViewerProps) {
  const [selectedId, setSelectedId] = useState(initialDungeonId || 'old-barrow');
  const [dungeon, setDungeon] = useState<DungeonFile | null>(null);
  const [floorIdx, setFloorIdx] = useState(0);
  const [selectedSpawn, setSelectedSpawn] = useState<number | null>(null);
  const [showLights, setShowLights] = useState(true);
  const [showRooms, setShowRooms] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (initialDungeonId) setSelectedId(initialDungeonId);
  }, [initialDungeonId]);

  useEffect(() => {
    let alive = true;
    setError(null);
    setSelectedSpawn(null);
    setFloorIdx(0);
    setDirty(false);
    fetch(`/hollowmere/world/dungeons/${selectedId}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`Could not load ${selectedId}.json (${r.status})`);
        return r.json() as Promise<DungeonFile>;
      })
      .then((data) => {
        if (alive) setDungeon(data);
      })
      .catch((e: Error) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [selectedId]);

  const floor: DungeonFloor | null = dungeon?.floors[floorIdx] || null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !floor) return;
    const scale = 11;
    canvas.width = floor.w * scale;
    canvas.height = floor.d * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#120d09';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw tile rows
    for (let z = 0; z < floor.rows.length; z++) {
      const row = floor.rows[z];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        ctx.fillStyle = TILE_COLOR[ch] || (ch === '#' ? '#1d1510' : '#4a3d31');
        ctx.fillRect(x * scale, z * scale, scale, scale);
        if (ch !== '#' && ch !== ' ') {
          ctx.strokeStyle = 'rgba(0,0,0,0.22)';
          ctx.strokeRect(x * scale, z * scale, scale, scale);
        }
      }
    }

    // Rooms
    if (showRooms && floor.rooms) {
      ctx.font = 'bold 10px "Alegreya Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const r of floor.rooms) {
        const rx = r.x0 * scale;
        const rz = r.z0 * scale;
        const rw = (r.x1 - r.x0 + 1) * scale;
        const rd = (r.z1 - r.z0 + 1) * scale;
        ctx.strokeStyle = 'rgba(224, 187, 115, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, rz + 0.5, rw - 1, rd - 1);
        ctx.fillStyle = 'rgba(240, 227, 202, 0.85)';
        ctx.fillText(r.name, rx + rw / 2, rz + rd / 2);
      }
    }

    // Lights
    if (showLights && floor.lights) {
      for (const l of floor.lights) {
        const lx = l.x * scale;
        const lz = l.z * scale;
        const rad = (l.r || 6) * scale * 0.65;
        const grad = ctx.createRadialGradient(lx, lz, 2, lx, lz, rad);
        const col = l.c === 'day' ? 'rgba(255, 240, 205, 0.25)' : 'rgba(255, 168, 70, 0.32)';
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(255, 168, 70, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, lz, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd080';
        ctx.beginPath();
        ctx.arc(lx, lz, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Links (stairs up/down/out)
    for (const link of floor.links || []) {
      const lx = (link.x + 0.5) * scale;
      const lz = (link.z + 0.5) * scale;
      ctx.fillStyle = link.use === 'out' ? '#6bc27e' : '#73b3ff';
      ctx.strokeStyle = '#0e0a07';
      ctx.lineWidth = 1.5;
      ctx.fillRect(lx - 5, lz - 5, 10, 10);
      ctx.strokeRect(lx - 5, lz - 5, 10, 10);
    }

    // Spawns
    for (let i = 0; i < (floor.spawns || []).length; i++) {
      const s = floor.spawns[i];
      const sx = (s.x + 0.5) * scale;
      const sz = (s.z + 0.5) * scale;
      const isSel = selectedSpawn === i;
      ctx.fillStyle = s.kind === 'monster' ? (isSel ? '#ffd27a' : '#d9534f') : '#66b8e0';
      ctx.strokeStyle = isSel ? '#ffffff' : '#120d09';
      ctx.lineWidth = isSel ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(sx, sz, isSel ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, [floor, showLights, showRooms, selectedSpawn]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!floor || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cz = (e.clientY - rect.top) * scaleY;
    const tx = cx / 11;
    const tz = cz / 11;

    let bestIdx: number | null = null;
    let bestDist = 1.8;
    floor.spawns.forEach((s, i) => {
      const d = Math.hypot(s.x + 0.5 - tx, s.z + 0.5 - tz);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    });
    setSelectedSpawn(bestIdx);
  };

  const updateSpawn = (patch: Partial<DungeonSpawn>) => {
    if (!dungeon || selectedSpawn === null) return;
    const next: DungeonFile = structuredClone(dungeon);
    next.floors[floorIdx].spawns[selectedSpawn] = {
      ...next.floors[floorIdx].spawns[selectedSpawn],
      ...patch,
    };
    setDungeon(next);
    setDirty(true);
  };

  const handleSave = async () => {
    if (!dungeon) return;
    const json = JSON.stringify(dungeon, null, 2);
    await onSaveDungeon(`${dungeon.id}.json`, json);
    setDirty(false);
  };

  const activeSpawn = floor && selectedSpawn !== null ? floor.spawns[selectedSpawn] : null;

  return (
    <div className="flex h-full overflow-hidden bg-oak-950">
      {/* Main Canvas Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-oak-700 bg-oak-900 px-5 py-2.5">
          <div className="flex items-center gap-2">
            {DUNGEONS.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedId(d.id)}
                className={`rounded border px-3 py-1 text-sm font-semibold transition ${
                  selectedId === d.id
                    ? 'border-brass-400 bg-oak-700 text-brass-300'
                    : 'border-oak-600 bg-oak-800 text-parchment-dim hover:text-parchment'
                }`}
              >
                {d.label}
              </button>
            ))}
            {dungeon && (
              <div className="ml-3 flex items-center gap-1 border-l border-oak-700 pl-3">
                {dungeon.floors.map((f, i) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setFloorIdx(i);
                      setSelectedSpawn(null);
                    }}
                    className={`rounded px-2.5 py-1 text-xs font-semibold transition ${
                      floorIdx === i
                        ? 'bg-brass-500 text-oak-950'
                        : 'bg-oak-800 text-parchment-dim hover:text-parchment'
                    }`}
                  >
                    Floor {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowRooms((v) => !v)}
              className={`flex items-center gap-1 rounded border px-2 py-1 text-xs font-semibold ${
                showRooms ? 'border-brass-500 bg-oak-700 text-brass-300' : 'border-oak-600 bg-oak-800 text-parchment-dim'
              }`}
            >
              <Sparkles className="h-3 w-3" /> Rooms
            </button>
            <button
              onClick={() => setShowLights((v) => !v)}
              className={`flex items-center gap-1 rounded border px-2 py-1 text-xs font-semibold ${
                showLights ? 'border-brass-500 bg-oak-700 text-brass-300' : 'border-oak-600 bg-oak-800 text-parchment-dim'
              }`}
            >
              <Flame className="h-3 w-3" /> Lights
            </button>
            <button
              onClick={handleSave}
              disabled={!dungeon}
              className="flex items-center gap-1.5 rounded border border-brass-400 bg-gradient-to-b from-brass-400 to-[#b08338] px-3 py-1 text-xs font-bold text-oak-950 shadow hover:brightness-110 disabled:opacity-50"
            >
              {canWriteDisk ? <Save className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              {canWriteDisk ? 'Save to Offline Folder' : 'Download JSON'}
              {dirty ? '*' : ''}
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-[#0f0b07] p-6">
          {error ? (
            <div className="rounded border border-[#8f3f34] bg-[#2f1512] px-4 py-3 text-sm text-[#ffc0b4]">
              {error}
            </div>
          ) : floor ? (
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="max-h-full max-w-full cursor-pointer rounded border-2 border-[#6b5236] shadow-2xl"
              title="Click a red spawn marker to inspect or edit it"
            />
          ) : (
            <span className="text-parchment-dim">Loading dungeon floor…</span>
          )}
        </div>
      </div>

      {/* Right Inspector */}
      <aside className="flex w-[310px] shrink-0 flex-col gap-4 overflow-y-auto border-l-2 border-[#4d3927] bg-oak-900 p-4">
        {dungeon && floor && (
          <>
            <section>
              <h2 className="font-display text-base font-bold text-brass-400">{dungeon.name}</h2>
              <p className="text-xs font-semibold text-parchment">
                {floor.name} · {floor.w} × {floor.d}
              </p>
              {dungeon.story && <p className="mt-1.5 text-xs text-parchment-dim">{dungeon.story}</p>}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded border border-oak-700 bg-oak-950/60 py-1.5">
                  <div className="font-bold text-parchment">{floor.rooms.length}</div>
                  <div className="text-[10px] text-parchment-dim">Rooms</div>
                </div>
                <div className="rounded border border-oak-700 bg-oak-950/60 py-1.5">
                  <div className="font-bold text-parchment">{floor.spawns.length}</div>
                  <div className="text-[10px] text-parchment-dim">Spawns</div>
                </div>
                <div className="rounded border border-oak-700 bg-oak-950/60 py-1.5">
                  <div className="font-bold text-parchment">{floor.lights.length}</div>
                  <div className="text-[10px] text-parchment-dim">Lights</div>
                </div>
              </div>
            </section>

            {/* Selected Spawn Editor */}
            {activeSpawn ? (
              <section className="space-y-2 rounded border border-brass-500/60 bg-oak-800/90 p-3">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase text-brass-300">
                    <Skull className="h-3.5 w-3.5" /> Selected Spawn
                  </h3>
                  <span className="font-mono text-[10px] text-parchment-dim">{activeSpawn.id}</span>
                </div>
                <label className="block text-xs text-parchment-dim">
                  Name
                  <input
                    type="text"
                    value={activeSpawn.name || ''}
                    onChange={(e) => updateSpawn({ name: e.target.value })}
                    className="mt-0.5 w-full rounded border border-oak-600 bg-oak-950 px-2 py-1 text-sm text-parchment"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs text-parchment-dim">
                    Tile X
                    <input
                      type="number"
                      value={activeSpawn.x}
                      onChange={(e) => updateSpawn({ x: Number(e.target.value) })}
                      className="mt-0.5 w-full rounded border border-oak-600 bg-oak-950 px-2 py-1 text-sm text-parchment"
                    />
                  </label>
                  <label className="block text-xs text-parchment-dim">
                    Tile Z
                    <input
                      type="number"
                      value={activeSpawn.z}
                      onChange={(e) => updateSpawn({ z: Number(e.target.value) })}
                      className="mt-0.5 w-full rounded border border-oak-600 bg-oak-950 px-2 py-1 text-sm text-parchment"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs text-parchment-dim">
                    Level
                    <input
                      type="number"
                      value={activeSpawn.level ?? 1}
                      onChange={(e) => updateSpawn({ level: Number(e.target.value) })}
                      className="mt-0.5 w-full rounded border border-oak-600 bg-oak-950 px-2 py-1 text-sm text-parchment"
                    />
                  </label>
                  <label className="block text-xs text-parchment-dim">
                    Count
                    <input
                      type="number"
                      min={1}
                      value={activeSpawn.count ?? 1}
                      onChange={(e) => updateSpawn({ count: Number(e.target.value) })}
                      className="mt-0.5 w-full rounded border border-oak-600 bg-oak-950 px-2 py-1 text-sm text-parchment"
                    />
                  </label>
                </div>
                <label className="block text-xs text-parchment-dim">
                  Wander radius
                  <input
                    type="number"
                    min={0}
                    value={activeSpawn.wander ?? 0}
                    onChange={(e) => updateSpawn({ wander: Number(e.target.value) })}
                    className="mt-0.5 w-full rounded border border-oak-600 bg-oak-950 px-2 py-1 text-sm text-parchment"
                  />
                </label>
              </section>
            ) : (
              <div className="rounded border border-oak-700 bg-oak-950/60 p-3 text-xs text-parchment-dim">
                <Footprints className="mb-1 h-4 w-4 text-brass-400" />
                Click any red spawn dot on the floor plan to inspect or edit its position, level, count, or wander radius.
              </div>
            )}

            {/* Links Legend */}
            <section className="space-y-1.5">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-brass-400">
                <ArrowUpRight className="h-3.5 w-3.5" /> Floor Links
              </h3>
              <div className="space-y-1">
                {floor.links.map((l, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded border border-oak-700 bg-oak-950/50 px-2.5 py-1 text-xs"
                  >
                    <span className="flex items-center gap-2 font-semibold capitalize text-parchment">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ background: l.use === 'out' ? '#6bc27e' : '#73b3ff' }}
                      />
                      {l.use}
                    </span>
                    <span className="font-mono text-[11px] text-parchment-dim">
                      {l.x}, {l.z}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
