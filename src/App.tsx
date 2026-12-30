import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Download,
  FolderOpen,
  HelpCircle,
  Map as MapIcon,
  Save,
  Skull,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { AppView, EditorStatus, WorldIndex } from './types';
import { WorldAtlas } from './components/WorldAtlas';
import { DungeonViewer } from './components/DungeonViewer';
import { OfflineGuide } from './components/OfflineGuide';
import {
  downloadTextFile,
  pickOfflineFolder,
  readPieceFromFolder,
  supportsFolderLinking,
  writeDungeonToFolder,
  writePieceToFolder,
  type LinkedOfflineFolder,
} from './utils/offlineFs';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'ok' | 'warn';
}

export default function App() {
  const [view, setView] = useState<AppView>('editor');
  const [worldIndex, setWorldIndex] = useState<WorldIndex | null>(null);
  const [status, setStatus] = useState<EditorStatus | null>(null);
  const [linkedFolder, setLinkedFolder] = useState<LinkedOfflineFolder | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [dungeonId, setDungeonId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastSeq = useRef(1);

  const pushToast = useCallback((text: string, tone: 'ok' | 'warn' = 'ok') => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const postToEditor = useCallback((msg: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(msg, '*');
  }, []);

  // Load 640x640 world index
  useEffect(() => {
    fetch('/hollowmere/world/full/index.json')
      .then((r) => r.json() as Promise<WorldIndex>)
      .then(setWorldIndex)
      .catch(() => {
        pushToast('Could not load Hollowmere world index.', 'warn');
      });
  }, [pushToast]);

  // Listen to messages from the embedded Hollowmere 3D editor
  useEffect(() => {
    const onMessage = async (ev: MessageEvent) => {
      const d = ev.data;
      if (!d || typeof d !== 'object') return;

      if (d.type === 'hm:status') {
        setStatus({
          ready: Boolean(d.ready),
          name: String(d.name || ''),
          filename: String(d.filename || ''),
          isPiece: Boolean(d.isPiece),
          piece: Array.isArray(d.piece) ? (d.piece as [number, number]) : null,
          origin: Array.isArray(d.origin) ? (d.origin as [number, number]) : [0, 0],
          width: Number(d.width || 0),
          depth: Number(d.depth || 0),
          buildings: Number(d.buildings || 0),
          objects: Number(d.objects || 0),
          spawns: Number(d.spawns || 0),
          warnings: Number(d.warnings || 0),
          dirty: Boolean(d.dirty),
        });
      } else if (d.type === 'hm:saveRequest' && typeof d.json === 'string') {
        const filename = String(d.filename || 'map.json');
        if (linkedFolder && d.isPiece) {
          try {
            const rel = await writePieceToFolder(linkedFolder, filename, d.json);
            postToEditor({ type: 'hm:savedToDisk', filename });
            pushToast(`Saved directly to ${linkedFolder.rootName}/${rel}`, 'ok');
            return;
          } catch (err) {
            pushToast(
              err instanceof Error ? `Disk save failed: ${err.message}` : 'Could not write to linked folder.',
              'warn'
            );
          }
        }
        downloadTextFile(filename, d.json, 'application/json');
        pushToast(`Downloaded ${filename}${d.isPiece ? ' — place in game/world/full/pieces/' : ''}`, 'ok');
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [linkedFolder, postToEditor, pushToast]);

  const handleLinkFolder = async () => {
    try {
      const folder = await pickOfflineFolder();
      setLinkedFolder(folder);
      pushToast(`Linked offline folder: ${folder.rootName}`, 'ok');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      pushToast(err instanceof Error ? err.message : 'Could not link folder.', 'warn');
    }
  };

  const handleOpenPiece = async (pieceId: string, focus?: [number, number]) => {
    setView('editor');
    if (linkedFolder) {
      const localJson = await readPieceFromFolder(linkedFolder, pieceId);
      if (localJson) {
        postToEditor({ type: 'hm:loadJson', json: localJson, filename: `pieces/${pieceId}.json` });
        if (focus) postToEditor({ type: 'hm:focusCoords', coords: focus, dist: 38 });
        pushToast(`Opened live ${pieceId}.json from ${linkedFolder.rootName}`, 'ok');
        return;
      }
    }
    postToEditor({ type: 'hm:loadPiece', pieceId, focus });
  };

  const handleOpenLegacyTown = () => {
    setView('editor');
    postToEditor({ type: 'hm:loadTown' });
  };

  const handleLocalFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setView('editor');
      postToEditor({ type: 'hm:loadJson', json: text, filename: file.name });
    } catch {
      pushToast('Could not read that JSON file.', 'warn');
    }
  };

  const handleSaveDungeon = async (filename: string, json: string) => {
    if (linkedFolder) {
      try {
        const rel = await writeDungeonToFolder(linkedFolder, filename, json);
        pushToast(`Saved directly to ${linkedFolder.rootName}/${rel}`, 'ok');
        return;
      } catch (err) {
        pushToast(
          err instanceof Error ? `Disk save failed: ${err.message}` : 'Could not write dungeon file.',
          'warn'
        );
      }
    }
    downloadTextFile(filename, json, 'application/json');
    pushToast(`Downloaded ${filename} — place in game/world/dungeons/`, 'ok');
  };

  const activePieceId = status?.isPiece && status.piece ? `p_${status.piece[0]}_${status.piece[1]}` : null;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-oak-950 text-parchment">
      {/* Unified Studio Header */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b-2 border-[#6b5236] bg-gradient-to-b from-[#332518] to-[#231910] px-3 shadow-md">
        {/* Left: Brand & View Tabs */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 pr-2">
            <span className="flex h-7 w-7 items-center justify-center rounded border border-brass-500/70 bg-oak-950 font-display text-sm font-bold text-brass-400">
              H
            </span>
            <div className="leading-none">
              <div className="font-display text-sm font-bold tracking-wider text-brass-400">
                HOLLOWMERE
              </div>
              <div className="text-[10px] font-semibold tracking-wide text-parchment-dim">
                Offline v16 World Studio
              </div>
            </div>
          </div>

          <nav className="flex items-center gap-1 border-l border-oak-600 pl-3" aria-label="Workspace views">
            <button
              onClick={() => setView('editor')}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition ${
                view === 'editor'
                  ? 'border-brass-400 bg-oak-700 text-brass-300'
                  : 'border-transparent text-parchment-dim hover:bg-oak-800 hover:text-parchment'
              }`}
            >
              <Box className="h-3.5 w-3.5" /> 3D Editor
            </button>
            <button
              onClick={() => setView('atlas')}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition ${
                view === 'atlas'
                  ? 'border-brass-400 bg-oak-700 text-brass-300'
                  : 'border-transparent text-parchment-dim hover:bg-oak-800 hover:text-parchment'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> World Atlas
            </button>
            <button
              onClick={() => setView('dungeons')}
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition ${
                view === 'dungeons'
                  ? 'border-brass-400 bg-oak-700 text-brass-300'
                  : 'border-transparent text-parchment-dim hover:bg-oak-800 hover:text-parchment'
              }`}
            >
              <Skull className="h-3.5 w-3.5" /> Dungeons
            </button>
          </nav>
        </div>

        {/* Center: Live Active Piece Readout */}
        {status && status.filename && (
          <button
            onClick={() => setView('atlas')}
            className="hidden items-center gap-2 rounded border border-oak-600 bg-oak-950/70 px-2.5 py-1 text-xs transition hover:border-brass-500 xl:flex"
            title="Click to switch piece in World Atlas"
          >
            <span className="font-mono font-bold text-brass-300">{status.filename}</span>
            {status.isPiece && (
              <span className="text-parchment-dim">
                origin {status.origin[0]},{status.origin[1]}
              </span>
            )}
            <span className="text-parchment-dim">
              {status.buildings}B · {status.objects}O · {status.spawns}S
            </span>
            {status.dirty && (
              <span className="h-2 w-2 rounded-full bg-brass-400" title="Unsaved changes" />
            )}
          </button>
        )}

        {/* Right: Offline Folder Link, Save, Guide */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleLinkFolder}
            className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-bold transition ${
              linkedFolder
                ? 'border-[#6ca052] bg-[#24381b] text-[#d5f0c4]'
                : 'border-oak-600 bg-oak-800 text-parchment hover:border-brass-500 hover:bg-oak-700'
            }`}
            title={
              supportsFolderLinking()
                ? 'Link your extracted Hollowmere-offline-v16-spells folder for direct disk saving'
                : 'Use Download Save (folder linking requires Edge or Chrome)'
            }
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {linkedFolder ? linkedFolder.rootName : 'Link Offline Folder'}
            </span>
          </button>

          {view === 'editor' && (
            <button
              onClick={() => postToEditor({ type: 'hm:requestExport' })}
              className="flex items-center gap-1.5 rounded border border-brass-400 bg-gradient-to-b from-brass-400 to-[#b08338] px-3 py-1 text-xs font-bold text-oak-950 shadow transition hover:brightness-110"
              title="Save current piece or map back to your offline game"
            >
              {linkedFolder ? <Save className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              {linkedFolder ? 'Save to Game' : 'Export Piece'}
            </button>
          )}

          <button
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-1 rounded border border-oak-600 bg-oak-800 px-2.5 py-1 text-xs font-bold text-parchment-dim transition hover:border-brass-500 hover:text-parchment"
            title="Offline compatibility fixes & standalone install guide"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Offline Setup</span>
          </button>
        </div>
      </header>

      {/* Main Workspace (3D Editor iframe stays mounted for instant tab switching) */}
      <main className="relative flex-1 overflow-hidden">
        <iframe
          ref={iframeRef}
          src="/hollowmere/editor/index.html?piece=p_1_3"
          title="Hollowmere 3D Offline World Editor"
          className={`h-full w-full border-0 ${view === 'editor' ? 'block' : 'hidden'}`}
        />

        {view === 'atlas' && (
          <WorldAtlas
            worldIndex={worldIndex}
            activePieceId={activePieceId}
            linkedFolderName={linkedFolder?.rootName || null}
            onOpenPiece={handleOpenPiece}
            onOpenLegacyTown={handleOpenLegacyTown}
            onOpenLocalFile={() => fileInputRef.current?.click()}
            onOpenDungeon={(id) => {
              setDungeonId(id);
              setView('dungeons');
            }}
          />
        )}

        {view === 'dungeons' && (
          <DungeonViewer
            initialDungeonId={dungeonId}
            canWriteDisk={Boolean(linkedFolder)}
            onSaveDungeon={handleSaveDungeon}
          />
        )}
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleLocalFileChange}
      />

      {showGuide && <OfflineGuide onClose={() => setShowGuide(false)} />}

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed right-4 bottom-10 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2 rounded border-2 px-3 py-2 text-xs font-bold shadow-xl ${
              t.tone === 'ok'
                ? 'border-[#5d8a46] bg-[#1f2e18ee] text-[#d9f5c8]'
                : 'border-[#c0604a] bg-[#361c16ee] text-[#ffd4c8]'
            }`}
          >
            {t.tone === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
