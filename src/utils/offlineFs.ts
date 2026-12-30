// Helpers for linking the user's local Hollowmere-offline-v16-spells folder via File System Access API
// and saving edited pieces/dungeons back to disk cleanly (with instant browser download fallback).

export interface LinkedOfflineFolder {
  rootName: string;
  gameDir: FileSystemDirectoryHandle;
}

interface DirPickerWindow extends Window {
  showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
}

export function supportsFolderLinking(): boolean {
  return typeof (window as DirPickerWindow).showDirectoryPicker === 'function';
}

export async function pickOfflineFolder(): Promise<LinkedOfflineFolder> {
  const picker = (window as DirPickerWindow).showDirectoryPicker;
  if (!picker) {
    throw new Error('Direct folder linking requires a Chromium browser (Edge or Chrome). Use Download Save instead.');
  }
  const picked = await picker({ mode: 'readwrite' });

  // Accept either the top-level Hollowmere-offline-v16-spells folder or the inner `game` folder.
  let gameDir: FileSystemDirectoryHandle = picked;
  try {
    await picked.getDirectoryHandle('world', { create: false });
    gameDir = picked;
  } catch {
    try {
      const inner = await picked.getDirectoryHandle('game', { create: false });
      await inner.getDirectoryHandle('world', { create: false });
      gameDir = inner;
    } catch {
      throw new Error(
        'Selected folder does not contain a "world" folder (or "game/world"). Pick your extracted Hollowmere-offline-v16-spells folder.'
      );
    }
  }

  return { rootName: picked.name, gameDir };
}

async function getSubDir(
  root: FileSystemDirectoryHandle,
  segments: string[],
  create = false
): Promise<FileSystemDirectoryHandle> {
  let cur = root;
  for (const seg of segments) {
    cur = await cur.getDirectoryHandle(seg, { create });
  }
  return cur;
}

export async function readPieceFromFolder(
  folder: LinkedOfflineFolder,
  pieceId: string
): Promise<string | null> {
  try {
    const piecesDir = await getSubDir(folder.gameDir, ['world', 'full', 'pieces'], false);
    const fileHandle = await piecesDir.getFileHandle(`${pieceId}.json`, { create: false });
    const file = await fileHandle.getFile();
    return await file.text();
  } catch {
    return null;
  }
}

export async function writePieceToFolder(
  folder: LinkedOfflineFolder,
  filename: string,
  json: string
): Promise<string> {
  const piecesDir = await getSubDir(folder.gameDir, ['world', 'full', 'pieces'], true);
  const fileHandle = await piecesDir.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(json);
  await writable.close();
  return `world/full/pieces/${filename}`;
}

export async function writeDungeonToFolder(
  folder: LinkedOfflineFolder,
  filename: string,
  json: string
): Promise<string> {
  const dungeonsDir = await getSubDir(folder.gameDir, ['world', 'dungeons'], true);
  const fileHandle = await dungeonsDir.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(json);
  await writable.close();
  return `world/dungeons/${filename}`;
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 1000);
}
