export interface PieceSummary {
  id: string;
  cx: number;
  cz: number;
  file: string;
  bytes: number;
  objects: number;
  buildings: number;
  spawns: number;
  empty: boolean;
}

export interface RegionEntry {
  id: string;
  name: string;
  min: number;
  max: number;
  color: string;
  tint?: string;
  look?: string;
  story?: string;
}

export interface TownEntry {
  id: string;
  name: string;
  kind?: string;
  x: number;
  z: number;
  w?: number;
  d?: number;
  region?: string;
  services?: string[];
  story?: string;
}

export interface DungeonSummary {
  id: string;
  name: string;
  x: number;
  z: number;
  level: [number, number];
  floors?: { name: string; min?: number; max?: number }[];
}

export interface WorldIndex {
  format: string;
  version: number;
  name: string;
  size: [number, number];
  pieceSize: number;
  waterLevel: number;
  start: [number, number];
  pieces: PieceSummary[];
  regions: RegionEntry[];
  towns: TownEntry[];
  dungeons: DungeonSummary[];
}

export interface EditorStatus {
  ready?: boolean;
  name: string;
  filename: string;
  isPiece: boolean;
  piece: [number, number] | null;
  origin: [number, number];
  width: number;
  depth: number;
  buildings: number;
  objects: number;
  spawns: number;
  warnings: number;
  dirty: boolean;
}

export interface DungeonRoom {
  id: string;
  name: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface DungeonLink {
  use: string;
  x: number;
  z: number;
}

export interface DungeonObject {
  id: string;
  kind?: string;
  name?: string;
  x: number;
  z: number;
  rot?: number;
  use?: string;
  [key: string]: unknown;
}

export interface DungeonSpawn {
  id: string;
  kind: string;
  monsterId?: string;
  name?: string;
  level?: number;
  x: number;
  z: number;
  count?: number;
  wander?: number;
  respawnTicks?: number;
  [key: string]: unknown;
}

export interface DungeonLight {
  x: number;
  y?: number;
  z: number;
  r?: number;
  i?: number;
  c?: string;
}

export interface DungeonFloor {
  id: string;
  name: string;
  w: number;
  d: number;
  rows: string[];
  rooms: DungeonRoom[];
  links: DungeonLink[];
  objects: DungeonObject[];
  spawns: DungeonSpawn[];
  lights: DungeonLight[];
}

export interface DungeonFile {
  format: string;
  version: number;
  id: string;
  name: string;
  level: [number, number];
  look?: string;
  story?: string;
  enter?: string;
  floors: DungeonFloor[];
}

export type AppView = 'editor' | 'atlas' | 'dungeons';
