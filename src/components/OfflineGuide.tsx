import { CheckCircle2, Download, FolderOpen, X } from 'lucide-react';
import { downloadTextFile } from '../utils/offlineFs';

interface OfflineGuideProps {
  onClose: () => void;
}

const STANDALONE_FILES = [
  { file: 'index.html', desc: 'Offline editor entry page (uses local fonts & no cloud stubs)' },
  { file: 'editor.js', desc: 'Adapted editor with packed-asset loading & piece I/O' },
  { file: 'packs-loader.js', desc: 'Hooks Three.js FileLoader to read ../packs/*.bin' },
  { file: 'piece-io.js', desc: 'Preserves origin, paint2, tint, liquid & recomputes walk bitmask' },
  { file: 'catalog.js', desc: 'Adds star_altar from packs/places.bin (all 80 world models)' },
];

export function OfflineGuide({ onClose }: OfflineGuideProps) {
  const downloadFile = async (filename: string) => {
    const res = await fetch(`/hollowmere/editor/${filename}`);
    if (!res.ok) return;
    const text = await res.text();
    const mime = filename.endsWith('.html') ? 'text/html' : 'text/javascript';
    downloadTextFile(filename, text, mime);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border-2 border-[#6b5236] bg-oak-900 shadow-2xl">
        <header className="flex items-center justify-between border-b border-oak-700 bg-oak-800 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-brass-400">
              How This Works With Hollowmere Offline v16
            </h2>
            <p className="text-xs text-parchment-dim">
              Fixed all 5 incompatibilities between the old online editor and your offline game.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1.5 text-parchment-dim hover:bg-oak-700 hover:text-parchment"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 overflow-y-auto p-5 text-sm">
          <section className="space-y-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-brass-400">
              What Was Fixed
            </h3>
            <ul className="space-y-1.5 text-parchment/90">
              {[
                'Loads 3D models directly from game/packs/*.bin instead of missing loose .gltf/.glb files.',
                'Supports all 25 streamed 128×128 world pieces (640×640 total) instead of only the old 72×72 town map.',
                'Shifts buildings, objects, spawns, and areas cleanly between global world coordinates and piece-local editing.',
                'Preserves paint2, tint, liquid, skill/bankWalk data, and recomputes the compact walk bitmask on save.',
                'Removes online cloud-account stubs and adds direct offline folder saving (Edge/Chrome).',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#86be69]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-2 rounded border border-oak-700 bg-oak-950/60 p-3.5">
            <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-brass-400">
              <FolderOpen className="h-3.5 w-3.5" /> Direct Save Back to Your Game
            </h3>
            <ol className="list-decimal space-y-1 pl-5 text-xs text-parchment/85">
              <li>Click <strong>Link Offline Folder</strong> in the top bar (Edge or Chrome).</li>
              <li>Select your extracted <strong>Hollowmere-offline-v16-spells</strong> folder.</li>
              <li>Edit any piece or dungeon and press <strong>Save</strong> (or <kbd className="rounded border border-oak-600 bg-oak-800 px-1">Ctrl+S</kbd>).</li>
              <li>Launch <strong>Start Hollowmere.bat</strong> — your changes load live in the offline game.</li>
            </ol>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-brass-400">
              Optional: Run Locally at http://localhost:8746/editor/
            </h3>
            <p className="text-xs text-parchment-dim">
              Drop these 5 updated files straight into <code className="text-parchment">Hollowmere-offline-v16-spells/game/editor/</code> alongside your existing <code className="text-parchment">world.js</code>, <code className="text-parchment">mapdata.js</code>, and <code className="text-parchment">three.module.min.js</code>:
            </p>
            <div className="divide-y divide-oak-700 rounded border border-oak-700 bg-oak-950/60">
              {STANDALONE_FILES.map((item) => (
                <div key={item.file} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div>
                    <div className="font-mono text-xs font-bold text-brass-300">{item.file}</div>
                    <div className="text-[11px] text-parchment-dim">{item.desc}</div>
                  </div>
                  <button
                    onClick={() => downloadFile(item.file)}
                    className="flex shrink-0 items-center gap-1 rounded border border-oak-600 bg-oak-800 px-2.5 py-1 text-xs font-semibold text-parchment hover:border-brass-500 hover:bg-oak-700"
                  >
                    <Download className="h-3.5 w-3.5" /> Get
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="flex justify-end border-t border-oak-700 bg-oak-800 px-5 py-3">
          <button
            onClick={onClose}
            className="rounded border border-brass-400 bg-gradient-to-b from-brass-400 to-[#b08338] px-4 py-1.5 text-sm font-bold text-oak-950"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
