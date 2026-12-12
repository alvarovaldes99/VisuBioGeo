export type SpecimenBlock =
  | 'animal'
  | 'vegetal'
  | 'hongo'
  | 'liquen'
  | 'alga'
  | 'mineral'
  | 'roca'
  | 'fosil'
  | 'anatomia';

export type RockType = 'Magmática' | 'Sedimentaria' | 'Metamórfica';

export type GeologicalEra = 'Precámbrico' | 'Paleozoico' | 'Mesozoico' | 'Cenozoico';

export interface StudyNoteSource {
  id: string;
  label: string;
}

export type NoteFilterValue = 'all' | 'any_notes' | string;

export const BUILTIN_NOTE_SOURCES: StudyNoteSource[] = [
  { id: 'quercus', label: 'Apuntes Quercus' },
  { id: 'nuria', label: 'Apuntes Nuria' },
];

export interface Specimen {
  id: string;
  bloque: SpecimenBlock;
  nombreComun: string;
  subcategoria: string;
  rasgosClave: string[];
  // Biología (animal / vegetal / hongo / liquen / alga)
  nombreCientifico?: string;
  // Geología (mineral / roca / fosil) y Anatomía (anatomia)
  nombre?: string;
  // Mineralogía
  clase?: string;
  subclase?: string;
  // Petrología
  tipo?: RockType;
  subtipo?: string;
  // Paleontología (fósiles)
  grupo?: string;
  gruposAceptados?: string[];
  eraGeologica?: GeologicalEra;
  // Geología y Anatomía — Wikimedia Commons
  wikimediaCategory?: string;
  // Sinónimos oficiales aceptados en corrección (solo Geología)
  sinonimos?: string[];
  // Colecciones / documentos de apuntes a los que pertenece la ficha
  apuntesIds?: string[];
  // Origen del ejemplar
  isCustom?: boolean;
}

export interface SpecimenPhoto {
  url: string;
  source: 'inaturalist' | 'wikimedia';
  attribution: string;
  fileName: string;
  sourceUrl?: string;
}

export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export interface LeitnerRecord {
  specimenId: string;
  box: LeitnerBox;
  nextReviewAt: number;
  attempts: number;
  correctCount: number;
  failCount: number;
  lastReviewedAt: number;
}

export type StudyGrade = 'fail' | 'doubt' | 'easy';

export interface ExamAnswer {
  specimenId: string;
  photoUrl: string;
  // Biología (5 bloques)
  binomialInput: string;
  // Mineral / Roca / Fósil / Anatomía
  nombreInput: string;
  claseInput: string;
  subclaseInput: string;
  tipoInput: string;
  subtipoInput: string;
  // Fósil
  grupoInput: string;
  eraInput: string;
}

export interface ExamQuestionResult {
  specimen: Specimen;
  answer: ExamAnswer;
  isCorrect: boolean;
  warnings: string[];
  fieldErrors: string[];
  officialDisplay: string;
  userDisplay: string;
}

export interface ExamSessionSummary {
  id: string;
  date: number;
  totalQuestions: number;
  correctCount: number;
  scoreOver10: number;
  scoreOver2: number;
  blocks: SpecimenBlock[];
  durationSeconds: number;
}

export type ThemeMode = 'light' | 'dark';

export type ActiveTab = 'hoy' | 'memoria' | 'simulacro' | 'explorar' | 'estadisticas';

export type DailyNewGoal = 5 | 10 | 15 | 20;

export type MemoryQueueFilter = 'due' | 'new' | 'failed' | 'all';

export type BatchSizeOption = 10 | 15 | 20 | 'all';

export interface StudyPlanPrefs {
  dailyNewGoal: DailyNewGoal;
  planNoteFilter: NoteFilterValue;
  planBlocks: SpecimenBlock[];
  activeUnitKey: string | null;
  dailyNewDate: string;
  dailyNewCount: number;
  guideSeenVersion: number;
}

export interface MemoryLaunchRequest {
  nonce: number;
  queueFilter: MemoryQueueFilter;
  noteFilter: NoteFilterValue;
  blocks: SpecimenBlock[];
  subcategory: string;
  batchSize: BatchSizeOption;
  lockedSpecimenIds?: string[];
  lockedBatchLabel?: string;
  startInVisualPreview?: boolean;
  preferredStudyMode?: 'flashcard' | 'quiz' | 'write';
  adaptiveMode?: boolean;
}

export interface ExploreLaunchRequest {
  nonce: number;
  subView?: 'browse' | 'catalog';
  noteFilter?: NoteFilterValue;
  block?: 'all' | SpecimenBlock;
  subcategory?: string;
}

export interface PersistedState {
  version: number;
  theme: ThemeMode;
  catalogReplaced: boolean;
  customSpecimens: Specimen[];
  removedBaseIds: string[];
  leitner: Record<string, LeitnerRecord>;
  discardedPhotos: string[];
  examHistory: ExamSessionSummary[];
  studyPlan: StudyPlanPrefs;
}

export const BIO_BLOCKS: SpecimenBlock[] = ['animal', 'vegetal', 'hongo', 'liquen', 'alga'];
export const GEO_BLOCKS: SpecimenBlock[] = ['mineral', 'roca', 'fosil'];
export const ANATOMY_BLOCKS: SpecimenBlock[] = ['anatomia'];
export const ALL_BLOCKS: SpecimenBlock[] = [...BIO_BLOCKS, ...GEO_BLOCKS, ...ANATOMY_BLOCKS];

export function isBioBlock(block: SpecimenBlock): boolean {
  return BIO_BLOCKS.includes(block);
}

export function isAnatomyBlock(block: SpecimenBlock): boolean {
  return block === 'anatomia';
}

export function slugifyNoteId(raw: string): string {
  return raw
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getNoteSourceLabel(noteId: string): string {
  const builtin = BUILTIN_NOTE_SOURCES.find((src) => src.id === noteId);
  if (builtin) return builtin.label;
  return noteId
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function getAvailableNoteSources(catalog: Specimen[]): StudyNoteSource[] {
  const seen = new Map<string, StudyNoteSource>();
  for (const src of BUILTIN_NOTE_SOURCES) {
    if (catalog.some((sp) => sp.apuntesIds?.includes(src.id))) {
      seen.set(src.id, src);
    }
  }
  for (const sp of catalog) {
    for (const id of sp.apuntesIds || []) {
      const clean = id.trim();
      if (clean && !seen.has(clean)) {
        seen.set(clean, { id: clean, label: getNoteSourceLabel(clean) });
      }
    }
  }
  return Array.from(seen.values());
}

export function matchesNoteFilter(specimen: Specimen, noteFilter: NoteFilterValue): boolean {
  if (noteFilter === 'all') return true;
  const ids = specimen.apuntesIds || [];
  if (noteFilter === 'any_notes') return ids.length > 0;
  return ids.includes(noteFilter);
}

export const BLOCK_LABELS: Record<SpecimenBlock, string> = {
  animal: 'Animales',
  vegetal: 'Vegetales',
  hongo: 'Hongos',
  liquen: 'Líquenes',
  alga: 'Algas',
  mineral: 'Minerales',
  roca: 'Rocas',
  fosil: 'Fósiles',
  anatomia: 'Anatomía',
};

export const BLOCK_SINGULAR: Record<SpecimenBlock, string> = {
  animal: 'Animal',
  vegetal: 'Vegetal',
  hongo: 'Hongo',
  liquen: 'Liquen',
  alga: 'Alga',
  mineral: 'Mineral',
  roca: 'Roca',
  fosil: 'Fósil',
  anatomia: 'Anatomía',
};

export const MINERAL_CLASSES = [
  'Silicatos',
  'Sulfuros',
  'Óxidos',
  'Carbonatos',
  'Haluros',
  'Sulfatos',
  'Elementos nativos',
  'Fosfatos',
  'Hidróxidos',
] as const;

export const SILICATE_SUBCLASSES = [
  'Tectosilicatos',
  'Filosilicatos',
  'Nesosilicatos',
  'Inosilicatos',
  'Ciclosilicatos',
  'Sorosilicatos',
] as const;

export const ROCK_TYPES: RockType[] = ['Magmática', 'Sedimentaria', 'Metamórfica'];

export const ROCK_SUBTYPES = [
  'Plutónica',
  'Volcánica',
  'Filoniana',
  'Detrítica',
  'Química',
  'Orgánica',
  'Foliada',
  'No foliada',
] as const;

export const GEOLOGICAL_ERAS: GeologicalEra[] = [
  'Precámbrico',
  'Paleozoico',
  'Mesozoico',
  'Cenozoico',
];

export const FOSSIL_GROUPS = [
  'Cefalópodos',
  'Artrópodos',
  'Braquiópodos',
  'Bivalvos',
  'Gasterópodos',
  'Equinoideos',
  'Equinodermos',
  'Foraminíferos',
  'Cnidarios',
  'Poríferos',
  'Hemicordados',
  'Helechos',
  'Plantas',
  'Reptiles',
  'Cianobacterias',
] as const;
