import {
  GeologicalEra,
  isBioBlock,
  RockType,
  slugifyNoteId,
  Specimen,
  SpecimenBlock,
} from '../types/visu';
import { getOfficialPrimaryName, normalizeText } from './gradingService';

export const CSV_HEADERS = [
  'bloque',
  'nombreComun',
  'subcategoria',
  'nombreCientifico',
  'nombre',
  'clase',
  'subclase',
  'tipo',
  'subtipo',
  'grupo',
  'eraGeologica',
  'wikimediaCategory',
  'sinonimos',
  'apuntes',
  'rasgosClave',
] as const;

function escapeCsvCell(value: string): string {
  if (/[",\r\n;]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function specimenToCsvRow(sp: Specimen): string {
  const cells = [
    sp.bloque,
    sp.nombreComun || '',
    sp.subcategoria || '',
    sp.nombreCientifico || '',
    sp.nombre || '',
    sp.clase || '',
    sp.subclase || '',
    sp.tipo || '',
    sp.subtipo || '',
    sp.grupo || '',
    sp.eraGeologica || '',
    sp.wikimediaCategory || '',
    isBioBlock(sp.bloque) ? '' : (sp.sinonimos || []).join(' | '),
    (sp.apuntesIds || []).join(' | '),
    (sp.rasgosClave || []).join(' | '),
  ];
  return cells.map(escapeCsvCell).join(',');
}

export function generateTemplateCsv(): string {
  const examples: Specimen[] = [
    {
      id: 'tpl-animal',
      bloque: 'animal',
      nombreComun: 'Garza real',
      subcategoria: 'Aves',
      nombreCientifico: 'Ardea cinerea',
      rasgosClave: [
        'Garza grande de plumaje gris ceniza con cuello blanco listado en negro.',
        'Cresta nucal negra en adultos y pico amarillento largo en forma de puñal.',
      ],
    },
    {
      id: 'tpl-vegetal',
      bloque: 'vegetal',
      nombreComun: 'Higuera común',
      subcategoria: 'Árboles',
      nombreCientifico: 'Ficus carica',
      rasgosClave: [
        'Hojas grandes palmatilobadas de tacto áspero con látex blanco al cortar el pecíolo.',
        'Infrutescencia carnosa en sicono (higo / breva).',
      ],
    },
    {
      id: 'tpl-hongo',
      bloque: 'hongo',
      nombreComun: 'Seta de cardo',
      subcategoria: 'Basidiomicetos',
      nombreCientifico: 'Pleurotus eryngii',
      rasgosClave: [
        'Sombrero pardo grisáceo algo excéntrico con láminas blancas muy decurrentes.',
        'Crece asociada a raíces de cardo corredor (Eryngium campestre) en pastizales.',
      ],
    },
    {
      id: 'tpl-liquen',
      bloque: 'liquen',
      nombreComun: 'Liquen copa de duende',
      subcategoria: 'Fruticulosos',
      nombreCientifico: 'Cladonia fimbriata',
      rasgosClave: [
        'Podecios erectos en forma de trompeta o copa recubiertos de soredios verde grisáceos.',
        'Frecuente sobre musgos, tocones y suelos ácidos húmedos.',
      ],
    },
    {
      id: 'tpl-alga',
      bloque: 'alga',
      nombreComun: 'Codium ramoso',
      subcategoria: 'Clorofitas (algas verdes)',
      nombreCientifico: 'Codium fragile',
      rasgosClave: [
        'Alga verde invasora de talo cilíndrico ramificado dicotómicamente y tacto esponjoso.',
        'Color verde oscuro aterciopelado, fijada sobre sustratos rocosos litorales.',
      ],
    },
    {
      id: 'tpl-mineral',
      bloque: 'mineral',
      nombreComun: 'Turmalina negra (chorlo)',
      subcategoria: 'Silicatos',
      nombre: 'Turmalina',
      clase: 'Silicatos',
      subclase: 'Ciclosilicatos',
      wikimediaCategory: 'Tourmaline',
      rasgosClave: [
        'Cristales prismáticos alargados con estriación longitudinal intensa y sección triangular redondeada.',
        'Dureza 7–7,5, brillo vítreo y color negro intenso en la variedad chorlo.',
      ],
    },
    {
      id: 'tpl-roca',
      bloque: 'roca',
      nombreComun: 'Brecha sedimentaria',
      subcategoria: 'Sedimentaria · Detrítica',
      nombre: 'Brecha',
      tipo: 'Sedimentaria',
      subtipo: 'Detrítica',
      wikimediaCategory: 'Breccia',
      rasgosClave: [
        'Roca detrítica de grano grueso (>2 mm) compuesta por fragmentos marcadamente angulosos.',
        'Indica escaso transporte desde el área fuente antes de su cementación.',
      ],
    },
    {
      id: 'tpl-fosil',
      bloque: 'fosil',
      nombreComun: 'Ceratites',
      subcategoria: 'Mesozoico',
      nombre: 'Ceratites',
      grupo: 'Cefalópodos',
      eraGeologica: 'Mesozoico',
      wikimediaCategory: 'Ceratitida',
      rasgosClave: [
        'Ammonoideo característico del Triásico con sutura ceratítica (sillas redondeadas lisas y lóbulos dentados).',
        'Concha planoespiral con fuertes costillas y nodos laterales.',
      ],
    },
    {
      id: 'tpl-anatomia',
      bloque: 'anatomia',
      nombreComun: 'Vértebra axis (C2)',
      subcategoria: 'Osteología y dentición',
      nombre: 'Vértebra axis',
      wikimediaCategory: 'Axis_(anatomy)',
      apuntesIds: ['quercus'],
      rasgosClave: [
        'Segunda vértebra cervical inconfundible por la apófisis odontoides (diente) proyectada cranealmente sobre el cuerpo vertebral.',
        'Articula con el atlas permitiendo el giro lateral de la cabeza.',
      ],
    },
  ];

  const lines = [CSV_HEADERS.join(','), ...examples.map(specimenToCsvRow)];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportCatalogToCsv(specimens: Specimen[]): string {
  const lines = [CSV_HEADERS.join(','), ...specimens.map(specimenToCsvRow)];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function detectDelimiter(headerLine: string): ',' | ';' {
  const semicolons = (headerLine.match(/;/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  return semicolons > commas ? ';' : ',';
}

function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const firstNewline = clean.search(/\r?\n/);
  const firstLine = firstNewline === -1 ? clean : clean.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c.length > 0)) rows.push(currentRow);
  }

  return rows;
}

export interface CsvImportPreviewRow {
  rowNumber: number;
  specimen?: Specimen;
  status: 'valid' | 'duplicate' | 'error';
  message: string;
  rawLabel: string;
}

export interface CsvImportPreview {
  rows: CsvImportPreviewRow[];
  validCount: number;
  duplicateCount: number;
  errorCount: number;
}

function parseBlock(raw: string): SpecimenBlock | null {
  const n = normalizeText(raw);
  if (n === 'animal' || n === 'animales') return 'animal';
  if (n === 'vegetal' || n === 'vegetales' || n === 'planta' || n === 'plantas') return 'vegetal';
  if (n === 'hongo' || n === 'hongos' || n === 'seta' || n === 'setas') return 'hongo';
  if (n === 'liquen' || n === 'liquenes') return 'liquen';
  if (n === 'alga' || n === 'algas') return 'alga';
  if (n === 'mineral' || n === 'minerales') return 'mineral';
  if (n === 'roca' || n === 'rocas') return 'roca';
  if (n === 'fosil' || n === 'fosiles') return 'fosil';
  if (n === 'anatomia' || n === 'osteologia' || n === 'histologia') return 'anatomia';
  return null;
}

function parseRockType(raw: string): RockType | null {
  const n = normalizeText(raw);
  if (n === 'magmatica' || n === 'ignea') return 'Magmática';
  if (n === 'sedimentaria') return 'Sedimentaria';
  if (n === 'metamorfica') return 'Metamórfica';
  return null;
}

function parseGeologicalEra(raw: string): GeologicalEra | null {
  const n = normalizeText(raw);
  if (n === 'precambrico') return 'Precámbrico';
  if (n === 'paleozoico' || n === 'primaria') return 'Paleozoico';
  if (n === 'mesozoico' || n === 'secundaria') return 'Mesozoico';
  if (n === 'cenozoico' || n === 'terciario' || n === 'cuaternario') return 'Cenozoico';
  return null;
}

export function parseAndValidateCsv(csvText: string, existingCatalog: Specimen[]): CsvImportPreview {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return {
      rows: [
        {
          rowNumber: 1,
          status: 'error',
          message: 'El archivo CSV está vacío o no contiene filas de datos debajo de las cabeceras.',
          rawLabel: 'Archivo',
        },
      ],
      validCount: 0,
      duplicateCount: 0,
      errorCount: 1,
    };
  }

  const headerMap = new Map<string, number>();
  matrix[0].forEach((h, idx) => {
    headerMap.set(normalizeText(h), idx);
  });

  const getField = (row: string[], key: string): string => {
    const idx = headerMap.get(normalizeText(key));
    return idx !== undefined ? (row[idx] || '').trim() : '';
  };

  const existingKeys = new Set(
    existingCatalog.map((sp) => `${sp.bloque}:${normalizeText(getOfficialPrimaryName(sp))}`)
  );
  const seenInImport = new Set<string>();
  const previewRows: CsvImportPreviewRow[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    const rowNumber = r + 1;
    const bloqueRaw = getField(row, 'bloque');
    const bloque = parseBlock(bloqueRaw);

    if (!bloque) {
      previewRows.push({
        rowNumber,
        status: 'error',
        message: `Bloque no válido ("${bloqueRaw}"). Usa animal, vegetal, hongo, liquen, alga, mineral, roca, fosil o anatomia.`,
        rawLabel: getField(row, 'nombreComun') || `Fila ${rowNumber}`,
      });
      continue;
    }

    const nombreComun = getField(row, 'nombreComun');
    const subcategoria = getField(row, 'subcategoria');
    const nombreCientifico = getField(row, 'nombreCientifico');
    const nombre = getField(row, 'nombre');
    const clase = getField(row, 'clase');
    const subclase = getField(row, 'subclase');
    const tipoRaw = getField(row, 'tipo');
    const subtipo = getField(row, 'subtipo');
    const grupo = getField(row, 'grupo');
    const eraRaw = getField(row, 'eraGeologica');
    const wikimediaCategory = getField(row, 'wikimediaCategory');
    const sinonimosRaw = getField(row, 'sinonimos');
    const apuntesRaw = getField(row, 'apuntes');
    const rasgosRaw = getField(row, 'rasgosClave');

    const rasgosClave = rasgosRaw
      ? rasgosRaw
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const sinonimos =
      !isBioBlock(bloque) && bloque !== 'anatomia' && sinonimosRaw
        ? sinonimosRaw
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    const apuntesIds = apuntesRaw
      ? Array.from(
          new Set(
            apuntesRaw
              .split('|')
              .map((s) => slugifyNoteId(s))
              .filter(Boolean)
          )
        )
      : undefined;

    const errors: string[] = [];

    if (isBioBlock(bloque)) {
      if (!nombreCientifico) errors.push('Falta nombreCientifico');
      if (!nombreComun) errors.push('Falta nombreComun');
    } else if (bloque === 'anatomia') {
      if (!nombre) errors.push('Falta nombre de la pieza anatómica');
      if (!wikimediaCategory) errors.push('Falta wikimediaCategory');
    } else if (bloque === 'mineral') {
      if (!nombre) errors.push('Falta nombre');
      if (!clase) errors.push('Falta clase');
      if (normalizeText(clase) === 'silicatos' && !subclase) {
        errors.push('Falta subclase obligatoria en Silicatos');
      }
      if (!wikimediaCategory) errors.push('Falta wikimediaCategory');
    } else if (bloque === 'roca') {
      if (!nombre) errors.push('Falta nombre');
      if (!parseRockType(tipoRaw)) errors.push('Tipo de roca no válido (Magmática/Sedimentaria/Metamórfica)');
      if (!subtipo) errors.push('Falta subtipo');
      if (!wikimediaCategory) errors.push('Falta wikimediaCategory');
    } else if (bloque === 'fosil') {
      if (!nombre) errors.push('Falta nombre');
      if (!grupo) errors.push('Falta grupo taxonómico');
      if (!parseGeologicalEra(eraRaw)) {
        errors.push('Era geológica no válida (Precámbrico/Paleozoico/Mesozoico/Cenozoico)');
      }
      if (!wikimediaCategory) errors.push('Falta wikimediaCategory');
    }

    const primaryLabel = isBioBlock(bloque)
      ? nombreCientifico || nombreComun
      : nombre || nombreComun;

    if (errors.length > 0) {
      previewRows.push({
        rowNumber,
        status: 'error',
        message: errors.join('. '),
        rawLabel: primaryLabel || `Fila ${rowNumber}`,
      });
      continue;
    }

    const parsedEra = parseGeologicalEra(eraRaw);
    const parsedRock = parseRockType(tipoRaw);

    const specimen: Specimen = {
      id: `csv-${bloque}-${normalizeText(primaryLabel).replace(/[^a-z0-9]+/g, '-')}-${rowNumber}`,
      bloque,
      nombreComun: nombreComun || primaryLabel,
      subcategoria:
        subcategoria ||
        (bloque === 'mineral'
          ? clase
          : bloque === 'roca'
            ? `${parsedRock} · ${subtipo}`
            : bloque === 'fosil'
              ? parsedEra === 'Precámbrico' || parsedEra === 'Paleozoico'
                ? 'Precámbrico y Paleozoico'
                : parsedEra || 'General'
              : bloque === 'anatomia'
                ? 'Osteología y dentición'
                : 'General'),
      rasgosClave:
        rasgosClave.length > 0
          ? rasgosClave
          : ['Ejemplar importado desde CSV. Revisa las fotografías de galería para identificarlo.'],
      ...(isBioBlock(bloque)
        ? { nombreCientifico }
        : bloque === 'anatomia'
          ? { nombre, wikimediaCategory }
          : bloque === 'mineral'
            ? { nombre, clase, subclase: subclase || '', wikimediaCategory }
            : bloque === 'fosil'
              ? { nombre, grupo, eraGeologica: parsedEra!, wikimediaCategory }
              : { nombre, tipo: parsedRock!, subtipo, wikimediaCategory }),
      ...(sinonimos && sinonimos.length > 0 ? { sinonimos } : {}),
      ...(apuntesIds && apuntesIds.length > 0 ? { apuntesIds } : {}),
      isCustom: true,
    };

    const dedupeKey = `${bloque}:${normalizeText(primaryLabel)}`;
    if (seenInImport.has(dedupeKey)) {
      previewRows.push({
        rowNumber,
        specimen,
        status: 'duplicate',
        message: 'Duplicado dentro del propio archivo CSV.',
        rawLabel: primaryLabel,
      });
      continue;
    }
    seenInImport.add(dedupeKey);

    if (existingKeys.has(dedupeKey)) {
      previewRows.push({
        rowNumber,
        specimen,
        status: 'duplicate',
        message: 'Ya existe en el catálogo actual (se omitirá al añadir sin duplicar).',
        rawLabel: primaryLabel,
      });
    } else {
      previewRows.push({
        rowNumber,
        specimen,
        status: 'valid',
        message: 'Listo para importar.',
        rawLabel: primaryLabel,
      });
    }
  }

  return {
    rows: previewRows,
    validCount: previewRows.filter((r) => r.status === 'valid').length,
    duplicateCount: previewRows.filter((r) => r.status === 'duplicate').length,
    errorCount: previewRows.filter((r) => r.status === 'error').length,
  };
}
