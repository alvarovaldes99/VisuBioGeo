import { isBioBlock, Specimen, SpecimenBlock, SpecimenPhoto } from '../types/visu';

const EXCLUDED_WIKIMEDIA_KEYWORDS = [
  'map',
  'diagram',
  'label',
  'chart',
  'structure',
  'schema',
  'logo',
  'icon',
  'svg',
  'pdf',
];

const ALLOWED_WIKIMEDIA_MIMES = new Set(['image/jpeg', 'image/png']);

const ANIMAL_ICONIC_TAXA = new Set([
  'Animalia',
  'Actinopterygii',
  'Amphibia',
  'Arachnida',
  'Aves',
  'Insecta',
  'Mammalia',
  'Mollusca',
  'Reptilia',
]);

// Session-level in-memory caches
const photoGalleryCache = new Map<string, SpecimenPhoto[]>();
const inFlightRequests = new Map<string, Promise<SpecimenPhoto[]>>();
const lastShownUrlBySpecimen = new Map<string, string>();
const resolvedTaxonCache = new Map<string, ResolvedInatTaxon | null>();

function isGenusOnlyQuery(scientificName: string): boolean {
  return /\s+spp?\.?$/i.test(scientificName.trim());
}

function normalizeInatTaxonQuery(scientificName: string): string {
  return scientificName.trim().replace(/\s+spp?\.?$/i, '').trim();
}

function getCacheKey(
  specimen: Pick<Specimen, 'bloque' | 'nombreCientifico' | 'wikimediaCategory' | 'nombre'>
): string {
  if (isBioBlock(specimen.bloque)) {
    return `inat:${specimen.bloque}:${normalizeInatTaxonQuery(
      specimen.nombreCientifico || ''
    ).toLowerCase()}`;
  }
  return `wiki:${(specimen.wikimediaCategory || specimen.nombre || '').trim().toLowerCase()}`;
}

function toLargeInatUrl(url: string): string {
  return url
    .replace(/\/square\./i, '/large.')
    .replace(/\/small\./i, '/large.')
    .replace(/\/medium\./i, '/large.')
    .replace(/\/thumb\./i, '/large.')
    .replace('square.', 'large.');
}

function isExcludedWikimediaTitle(title: string): boolean {
  const lower = title.toLowerCase();
  return EXCLUDED_WIKIMEDIA_KEYWORDS.some((kw) => lower.includes(kw));
}

function matchesIconicTaxonForBlock(
  iconicTaxonName: string | undefined,
  bloque?: SpecimenBlock
): boolean {
  if (!bloque || !iconicTaxonName) return true;
  if (bloque === 'animal') {
    return ANIMAL_ICONIC_TAXA.has(iconicTaxonName);
  }
  if (bloque === 'vegetal') {
    return iconicTaxonName === 'Plantae';
  }
  if (bloque === 'hongo' || bloque === 'liquen') {
    return iconicTaxonName === 'Fungi';
  }
  if (bloque === 'alga') {
    return (
      iconicTaxonName === 'Chromista' ||
      iconicTaxonName === 'Plantae' ||
      iconicTaxonName === 'Protozoa' ||
      iconicTaxonName === 'Bacteria' ||
      !ANIMAL_ICONIC_TAXA.has(iconicTaxonName)
    );
  }
  return true;
}

interface InatTaxonCandidate {
  id: number;
  name?: string;
  rank?: string;
  is_active?: boolean;
  matched_term?: string;
  iconic_taxon_name?: string;
  observations_count?: number;
  default_photo?: {
    medium_url?: string;
    url?: string;
    attribution?: string;
    license_code?: string;
  };
}

interface ResolvedInatTaxon {
  id: number;
  name: string;
  defaultPhoto?: SpecimenPhoto;
}

function toTaxonDefaultPhoto(taxon: InatTaxonCandidate): SpecimenPhoto | undefined {
  const rawUrl = taxon.default_photo?.medium_url || taxon.default_photo?.url;
  if (!rawUrl) return undefined;
  return {
    url: toLargeInatUrl(rawUrl),
    source: 'inaturalist',
    attribution: taxon.default_photo?.attribution || `${taxon.name || 'Taxón'} · iNaturalist`,
    fileName: `Taxón iNaturalist #${taxon.id}`,
    sourceUrl: `https://www.inaturalist.org/taxa/${taxon.id}`,
  };
}

function pickBestTaxonCandidate(
  candidates: InatTaxonCandidate[],
  targetLower: string,
  genusOnly: boolean,
  bloque?: SpecimenBlock
): InatTaxonCandidate | null {
  const active = candidates.filter((t) => t.is_active !== false);
  const pool = active.length > 0 ? active : candidates;

  const isExactName = (t: InatTaxonCandidate) => (t.name || '').trim().toLowerCase() === targetLower;
  const isExactMatched = (t: InatTaxonCandidate) =>
    (t.matched_term || '').trim().toLowerCase() === targetLower;
  const isPreferredRank = (t: InatTaxonCandidate) =>
    genusOnly
      ? t.rank === 'genus'
      : t.rank === 'species' || t.rank === 'subspecies' || t.rank === 'hybrid';
  const isRightBlock = (t: InatTaxonCandidate) =>
    matchesIconicTaxonForBlock(t.iconic_taxon_name, bloque);

  const byObsDesc = (a: InatTaxonCandidate, b: InatTaxonCandidate) =>
    (b.observations_count || 0) - (a.observations_count || 0);

  // Strict priority ladder — never accept partial word matches like "Myiopsitta monachus" for "Monachus monachus"
  const tiers: Array<(t: InatTaxonCandidate) => boolean> = [
    (t) => isExactName(t) && isRightBlock(t) && isPreferredRank(t),
    (t) => isExactName(t) && isRightBlock(t),
    (t) => isExactMatched(t) && isRightBlock(t) && isPreferredRank(t),
    (t) => isExactMatched(t) && isRightBlock(t),
    (t) => isExactName(t) && isPreferredRank(t),
    (t) => isExactName(t),
  ];

  for (const predicate of tiers) {
    const matches = pool.filter(predicate).sort(byObsDesc);
    if (matches.length > 0) {
      return matches[0];
    }
  }

  return null;
}

async function resolveInatTaxon(
  scientificName: string,
  bloque?: SpecimenBlock
): Promise<ResolvedInatTaxon | null> {
  const trimmed = normalizeInatTaxonQuery(scientificName);
  if (!trimmed) return null;

  const genusOnly = isGenusOnlyQuery(scientificName);
  const targetLower = trimmed.toLowerCase();
  const cacheKey = `${bloque || 'any'}:${genusOnly ? 'genus' : 'species'}:${targetLower}`;

  if (resolvedTaxonCache.has(cacheKey)) {
    return resolvedTaxonCache.get(cacheKey) ?? null;
  }

  const fetchCandidates = async (endpoint: 'autocomplete' | 'search'): Promise<InatTaxonCandidate[]> => {
    const url =
      endpoint === 'autocomplete'
        ? `https://api.inaturalist.org/v1/taxa/autocomplete?q=${encodeURIComponent(trimmed)}&per_page=15`
        : `https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(trimmed)}&is_active=true&per_page=20`;
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`iNaturalist Taxa HTTP ${resp.status}`);
    }
    const data = (await resp.json()) as { results?: InatTaxonCandidate[] };
    return data.results || [];
  };

  let best: InatTaxonCandidate | null = null;
  const autoCandidates = await fetchCandidates('autocomplete');
  best = pickBestTaxonCandidate(autoCandidates, targetLower, genusOnly, bloque);

  if (!best) {
    const searchCandidates = await fetchCandidates('search');
    best = pickBestTaxonCandidate(searchCandidates, targetLower, genusOnly, bloque);
  }

  const resolved: ResolvedInatTaxon | null = best
    ? {
        id: best.id,
        name: best.name || trimmed,
        defaultPhoto: toTaxonDefaultPhoto(best),
      }
    : null;

  resolvedTaxonCache.set(cacheKey, resolved);
  return resolved;
}

interface InatObservation {
  id: number;
  uri?: string;
  taxon?: {
    id?: number;
    ancestor_ids?: number[];
  };
  user?: {
    name?: string;
    login?: string;
  };
  photos?: Array<{
    url?: string;
    attribution?: string;
    license_code?: string;
  }>;
}

export async function fetchInaturalistPhotos(
  scientificName: string,
  bloque?: SpecimenBlock
): Promise<SpecimenPhoto[]> {
  const trimmed = normalizeInatTaxonQuery(scientificName);
  if (!trimmed) return [];

  const resolved = await resolveInatTaxon(scientificName, bloque);
  if (!resolved) {
    return [];
  }

  const queryObservations = async (researchOnly: boolean): Promise<SpecimenPhoto[]> => {
    const gradeParam = researchOnly ? '&quality_grade=research' : '';
    const url = `https://api.inaturalist.org/v1/observations?taxon_id=${resolved.id}${gradeParam}&photos=true&per_page=15&order_by=votes`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`iNaturalist HTTP ${response.status}`);
    }
    const data = (await response.json()) as { results?: InatObservation[] };
    const results = data.results || [];
    const seen = new Set<string>();
    const photos: SpecimenPhoto[] = [];

    for (const obs of results) {
      if (!obs.photos || obs.photos.length === 0) continue;

      // Double-check taxon membership so unrelated species can never leak in
      if (obs.taxon) {
        const matchesId = obs.taxon.id === resolved.id;
        const matchesDescendant =
          Array.isArray(obs.taxon.ancestor_ids) && obs.taxon.ancestor_ids.includes(resolved.id);
        if (!matchesId && !matchesDescendant) continue;
      }

      // Take up to 2 photos per observation to maximize visual variety across different specimens
      let takenFromObs = 0;
      for (const p of obs.photos) {
        if (!p.url || takenFromObs >= 2) continue;
        const largeUrl = toLargeInatUrl(p.url);
        if (seen.has(largeUrl)) continue;
        seen.add(largeUrl);
        takenFromObs += 1;

        const author = obs.user?.name || obs.user?.login || 'Observador de iNaturalist';
        const license = p.license_code ? ` (${p.license_code.toUpperCase()})` : '';
        photos.push({
          url: largeUrl,
          source: 'inaturalist',
          attribution: p.attribution || `${author} · iNaturalist${license}`,
          fileName: `Observación iNaturalist #${obs.id}`,
          sourceUrl: obs.uri || `https://www.inaturalist.org/observations/${obs.id}`,
        });
      }
      if (photos.length >= 18) break;
    }

    return photos;
  };

  const primary = await queryObservations(true);
  if (primary.length > 0) return primary;

  const secondary = await queryObservations(false);
  if (secondary.length > 0) return secondary;

  return resolved.defaultPhoto ? [resolved.defaultPhoto] : [];
}

interface WikimediaPage {
  pageid?: number;
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    descriptionurl?: string;
  }>;
}

function extractWikimediaPhotos(pages: Record<string, WikimediaPage> | undefined): SpecimenPhoto[] {
  if (!pages) return [];
  const photos: SpecimenPhoto[] = [];
  const seen = new Set<string>();

  for (const page of Object.values(pages)) {
    const title = page.title || '';
    if (!title || isExcludedWikimediaTitle(title)) continue;

    const info = page.imageinfo?.[0];
    if (!info || !info.mime || !ALLOWED_WIKIMEDIA_MIMES.has(info.mime)) continue;

    const imageUrl = info.thumburl || info.url;
    if (!imageUrl || seen.has(imageUrl)) continue;
    seen.add(imageUrl);

    const cleanFileName = title.replace(/^File:/i, '');
    photos.push({
      url: imageUrl,
      source: 'wikimedia',
      attribution: `Wikimedia Commons · ${cleanFileName}`,
      fileName: cleanFileName,
      sourceUrl:
        info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
    });
  }

  return photos;
}

export async function fetchWikimediaPhotos(
  wikimediaCategory: string,
  bloque?: Specimen['bloque']
): Promise<SpecimenPhoto[]> {
  const cleanCategory = wikimediaCategory.trim().replace(/^Category:/i, '');
  if (!cleanCategory) return [];

  // 1. Primary official query: Wikimedia Commons Category members
  const categoryUrl =
    `https://commons.wikimedia.org/w/api.php?action=query` +
    `&generator=categorymembers` +
    `&gcmtitle=Category:${encodeURIComponent(cleanCategory)}` +
    `&gcmtype=file` +
    `&prop=imageinfo` +
    `&iiprop=url|mime` +
    `&iiurlwidth=900` +
    `&gcmlimit=15` +
    `&format=json` +
    `&origin=*`;

  const response = await fetch(categoryUrl);
  if (!response.ok) {
    throw new Error(`Wikimedia Commons HTTP ${response.status}`);
  }
  const data = (await response.json()) as { query?: { pages?: Record<string, WikimediaPage> } };
  const primaryPhotos = extractWikimediaPhotos(data.query?.pages);

  if (primaryPhotos.length >= 4) {
    return primaryPhotos;
  }

  // 2. Clean secondary fallback if the Wikimedia category stores mainly subcategories or few direct files
  const searchTerm = cleanCategory.replace(/_/g, ' ');
  const fallbackSuffix =
    bloque === 'fosil'
      ? 'fossil'
      : bloque === 'anatomia'
        ? 'anatomy OR bone OR skull OR specimen'
        : 'specimen OR rock OR mineral';
  const searchUrl =
    `https://commons.wikimedia.org/w/api.php?action=query` +
    `&generator=search` +
    `&gsrnamespace=6` +
    `&gsrsearch=${encodeURIComponent(`${searchTerm} ${fallbackSuffix}`)}` +
    `&prop=imageinfo` +
    `&iiprop=url|mime` +
    `&iiurlwidth=900` +
    `&gsrlimit=15` +
    `&format=json` +
    `&origin=*`;

  try {
    const searchResp = await fetch(searchUrl);
    if (!searchResp.ok) return primaryPhotos;
    const searchData = (await searchResp.json()) as {
      query?: { pages?: Record<string, WikimediaPage> };
    };
    const fallbackPhotos = extractWikimediaPhotos(searchData.query?.pages);

    const merged: SpecimenPhoto[] = [...primaryPhotos];
    const existingUrls = new Set(primaryPhotos.map((p) => p.url));
    for (const photo of fallbackPhotos) {
      if (!existingUrls.has(photo.url)) {
        merged.push(photo);
        existingUrls.add(photo.url);
      }
      if (merged.length >= 15) break;
    }
    return merged;
  } catch {
    return primaryPhotos;
  }
}

export async function getSpecimenPhotos(
  specimen: Pick<Specimen, 'bloque' | 'nombreCientifico' | 'wikimediaCategory' | 'nombre'>,
  forceRefresh = false
): Promise<SpecimenPhoto[]> {
  const key = getCacheKey(specimen);
  if (!forceRefresh && photoGalleryCache.has(key)) {
    return photoGalleryCache.get(key)!;
  }

  if (!forceRefresh && inFlightRequests.has(key)) {
    return inFlightRequests.get(key)!;
  }

  const promise = (async () => {
    try {
      let photos: SpecimenPhoto[] = [];
      if (isBioBlock(specimen.bloque)) {
        photos = await fetchInaturalistPhotos(specimen.nombreCientifico || '', specimen.bloque);
      } else {
        photos = await fetchWikimediaPhotos(
          specimen.wikimediaCategory || specimen.nombre || '',
          specimen.bloque
        );
      }
      photoGalleryCache.set(key, photos);
      return photos;
    } catch {
      return [];
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

export function getCachedSpecimenPhotos(
  specimen: Pick<Specimen, 'bloque' | 'nombreCientifico' | 'wikimediaCategory' | 'nombre'>
): SpecimenPhoto[] | undefined {
  return photoGalleryCache.get(getCacheKey(specimen));
}

export function pickRandomSpecimenPhoto(
  specimenId: string,
  photos: SpecimenPhoto[],
  discardedPhotos: Set<string>,
  excludeUrl?: string
): SpecimenPhoto | null {
  const available = photos.filter((p) => !discardedPhotos.has(p.url));
  if (available.length === 0) return null;

  const lastUrl = excludeUrl ?? lastShownUrlBySpecimen.get(specimenId);
  const candidates =
    available.length > 1 && lastUrl ? available.filter((p) => p.url !== lastUrl) : available;

  const chosen = candidates[Math.floor(Math.random() * candidates.length)] || available[0];
  lastShownUrlBySpecimen.set(specimenId, chosen.url);
  return chosen;
}

export function prefetchSpecimens(specimens: Specimen[]): void {
  specimens.slice(0, 3).forEach((sp) => {
    const key = getCacheKey(sp);
    if (!photoGalleryCache.has(key) && !inFlightRequests.has(key)) {
      void getSpecimenPhotos(sp);
    }
  });
}
