import { isBioBlock, Specimen, SpecimenPhoto } from '../types/visu';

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

// Session-level in-memory caches
const photoGalleryCache = new Map<string, SpecimenPhoto[]>();
const inFlightRequests = new Map<string, Promise<SpecimenPhoto[]>>();
const lastShownUrlBySpecimen = new Map<string, string>();

function normalizeInatTaxonQuery(scientificName: string): string {
  return scientificName.trim().replace(/\s+spp?\.?$/i, '').trim();
}

function getCacheKey(specimen: Pick<Specimen, 'bloque' | 'nombreCientifico' | 'wikimediaCategory' | 'nombre'>): string {
  if (isBioBlock(specimen.bloque)) {
    return `inat:${normalizeInatTaxonQuery(specimen.nombreCientifico || '').toLowerCase()}`;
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

interface InatObservation {
  id: number;
  uri?: string;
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

export async function fetchInaturalistPhotos(scientificName: string): Promise<SpecimenPhoto[]> {
  const trimmed = normalizeInatTaxonQuery(scientificName);
  if (!trimmed) return [];

  const queryObservations = async (researchOnly: boolean): Promise<SpecimenPhoto[]> => {
    const gradeParam = researchOnly ? '&quality_grade=research' : '';
    const url = `https://api.inaturalist.org/v1/observations?taxon_name=${encodeURIComponent(
      trimmed
    )}${gradeParam}&photos=true&per_page=15&order_by=votes`;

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
  return queryObservations(false);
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
      sourceUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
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
    const searchData = (await searchResp.json()) as { query?: { pages?: Record<string, WikimediaPage> } };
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
        photos = await fetchInaturalistPhotos(specimen.nombreCientifico || '');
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
  const candidates = available.length > 1 && lastUrl
    ? available.filter((p) => p.url !== lastUrl)
    : available;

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
