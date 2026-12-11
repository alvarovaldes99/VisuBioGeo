import { ExamAnswer, ExamQuestionResult, isBioBlock, Specimen } from '../types/visu';

export function normalizeText(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function getOfficialPrimaryName(specimen: Specimen): string {
  if (isBioBlock(specimen.bloque)) {
    return specimen.nombreCientifico || specimen.nombreComun;
  }
  return specimen.nombre || specimen.nombreComun;
}

export function getOfficialFullSummary(specimen: Specimen): string {
  if (isBioBlock(specimen.bloque)) {
    return `${specimen.nombreCientifico} (${specimen.nombreComun})`;
  }
  if (specimen.bloque === 'anatomia') {
    return `${specimen.nombre || specimen.nombreComun} · ${specimen.subcategoria}`;
  }
  if (specimen.bloque === 'mineral') {
    const parts = [specimen.nombre, specimen.clase];
    if (specimen.subclase) parts.push(specimen.subclase);
    return parts.filter(Boolean).join(' · ');
  }
  if (specimen.bloque === 'fosil') {
    return [specimen.nombre, specimen.grupo, specimen.eraGeologica].filter(Boolean).join(' · ');
  }
  return [specimen.nombre, specimen.tipo, specimen.subtipo].filter(Boolean).join(' · ');
}

function normalizeRockType(raw: string): string {
  const n = normalizeText(raw);
  if (n === 'ignea' || n === 'magmatica' || n === 'igneas' || n === 'magmaticas') {
    return 'magmatica';
  }
  if (n === 'sedimentaria' || n === 'sedimentarias') {
    return 'sedimentaria';
  }
  if (n === 'metamorfica' || n === 'metamorficas') {
    return 'metamorfica';
  }
  return n;
}

function normalizeGeologicalEra(raw: string): string {
  const n = normalizeText(raw);
  if (n === 'precambrico' || n === 'arcaico' || n === 'proterozoico') return 'precambrico';
  if (n === 'paleozoico' || n === 'era primaria' || n === 'primaria' || n === 'paleozoica') {
    return 'paleozoico';
  }
  if (n === 'mesozoico' || n === 'era secundaria' || n === 'secundaria' || n === 'mesozoica') {
    return 'mesozoico';
  }
  if (
    n === 'cenozoico' ||
    n === 'era terciaria' ||
    n === 'terciario' ||
    n === 'terciaria' ||
    n === 'cuaternario' ||
    n === 'cenozoica'
  ) {
    return 'cenozoico';
  }
  return n;
}

export function isGenusOnlyTaxon(scientificName: string): boolean {
  return /\s+sp\.$/i.test(scientificName.trim());
}

function validateBinomialFormat(rawInput: string, expectsGenusSp: boolean): string[] {
  const warnings: string[] = [];
  const collapsed = rawInput.trim().replace(/\s+/g, ' ');
  if (!collapsed) return warnings;

  const parts = collapsed.split(' ');
  if (parts.length !== 2) {
    if (expectsGenusSp) {
      warnings.push("En taxones de género debes escribir exactamente 'Género sp.' (dos términos).");
    } else {
      warnings.push('La nomenclatura binomial debe constar exactamente de dos términos: Género y epíteto.');
    }
    return warnings;
  }

  const [genus, epithet] = parts;

  const firstChar = genus.charAt(0);
  const restGenus = genus.slice(1);
  if (firstChar !== firstChar.toUpperCase() || firstChar === firstChar.toLowerCase()) {
    warnings.push('Falta la mayúscula inicial en el género.');
  } else if (restGenus !== restGenus.toLowerCase()) {
    warnings.push('Solo la primera letra del género debe ir en mayúscula.');
  }

  if (expectsGenusSp) {
    if (epithet !== 'sp.') {
      warnings.push("En taxones de género debes escribir exactamente 'Género sp.' (con 'sp.' en minúscula y punto final).");
    }
  } else if (epithet !== epithet.toLowerCase()) {
    warnings.push('El epíteto específico debe escribirse íntegramente en minúscula.');
  }

  return warnings;
}

export function gradeExamAnswer(specimen: Specimen, answer: ExamAnswer): ExamQuestionResult {
  const warnings: string[] = [];
  const fieldErrors: string[] = [];

  if (isBioBlock(specimen.bloque)) {
    const raw = answer.binomialInput.trim().replace(/\s+/g, ' ');
    const official = (specimen.nombreCientifico || '').trim();
    const expectsGenusSp = isGenusOnlyTaxon(official);

    // Strict official scientific name ONLY (no synonyms, no common names)
    const userNorm = normalizeText(raw);
    const officialNorm = normalizeText(official);
    const spellingMatch = userNorm.length > 0 && userNorm === officialNorm;
    const formatWarnings = validateBinomialFormat(raw, expectsGenusSp);
    warnings.push(...formatWarnings);

    if (!raw) {
      fieldErrors.push('Sin respuesta.');
    } else if (!spellingMatch) {
      fieldErrors.push(
        expectsGenusSp
          ? `No coincide con el taxón oficial esperado (${official}). No se aceptan nombres comunes ni sinónimos.`
          : 'El nombre científico no coincide con el nombre oficial del ejemplar (no se aceptan sinónimos ni nombres comunes).'
      );
    } else if (formatWarnings.length > 0) {
      fieldErrors.push(
        expectsGenusSp
          ? "Formato incorrecto: escribe exactamente 'Género sp.' (mayúscula inicial en el género y 'sp.' en minúscula)."
          : 'Ortografía binomial incorrecta (criterio estricto de mayúsculas/minúsculas).'
      );
    }

    const isCorrect = spellingMatch && formatWarnings.length === 0;

    return {
      specimen,
      answer,
      isCorrect,
      warnings,
      fieldErrors,
      officialDisplay: official,
      userDisplay: raw || '—',
    };
  }

  if (specimen.bloque === 'anatomia') {
    const rawName = answer.nombreInput.trim().replace(/\s+/g, ' ');
    const official = (specimen.nombre || specimen.nombreComun || '').trim();
    const nameOk = rawName.length > 0 && normalizeText(rawName) === normalizeText(official);

    if (!rawName) {
      fieldErrors.push('Sin respuesta.');
    } else if (!nameOk) {
      fieldErrors.push(`Pieza anatómica esperada: ${official}`);
    }

    return {
      specimen,
      answer,
      isCorrect: nameOk,
      warnings,
      fieldErrors,
      officialDisplay: official,
      userDisplay: rawName || '—',
    };
  }

  if (specimen.bloque === 'mineral') {
    const rawName = answer.nombreInput.trim();
    const rawClase = answer.claseInput.trim();
    const rawSubclase = answer.subclaseInput.trim();

    const acceptedNames = [specimen.nombre || '', ...(specimen.sinonimos || [])]
      .filter(Boolean)
      .map(normalizeText);

    const nameOk = rawName.length > 0 && acceptedNames.includes(normalizeText(rawName));
    const claseOk = rawClase.length > 0 && normalizeText(rawClase) === normalizeText(specimen.clase || '');

    const requiresSubclase = Boolean(specimen.subclase && specimen.subclase.trim().length > 0);
    const subclaseOk = requiresSubclase
      ? normalizeText(rawSubclase) === normalizeText(specimen.subclase || '')
      : true;

    if (!nameOk) fieldErrors.push(`Nombre esperado: ${specimen.nombre}`);
    if (!claseOk) fieldErrors.push(`Clase esperada: ${specimen.clase}`);
    if (requiresSubclase && !subclaseOk) {
      fieldErrors.push(`Subclase esperada: ${specimen.subclase}`);
    }

    const userParts = [
      rawName || '—',
      rawClase || '—',
      requiresSubclase || rawSubclase ? rawSubclase || '—' : null,
    ].filter(Boolean);

    const officialParts = [specimen.nombre, specimen.clase, specimen.subclase || null].filter(Boolean);

    return {
      specimen,
      answer,
      isCorrect: nameOk && claseOk && subclaseOk,
      warnings,
      fieldErrors,
      officialDisplay: officialParts.join(' · '),
      userDisplay: userParts.join(' · '),
    };
  }

  if (specimen.bloque === 'fosil') {
    const rawName = answer.nombreInput.trim();
    const rawGrupo = answer.grupoInput.trim();
    const rawEra = answer.eraInput.trim();

    const acceptedNames = [specimen.nombre || '', ...(specimen.sinonimos || [])]
      .filter(Boolean)
      .map(normalizeText);
    const acceptedGroups = [specimen.grupo || '', ...(specimen.gruposAceptados || [])]
      .filter(Boolean)
      .map(normalizeText);

    const nameOk = rawName.length > 0 && acceptedNames.includes(normalizeText(rawName));
    const groupOk = rawGrupo.length > 0 && acceptedGroups.includes(normalizeText(rawGrupo));
    const eraOk =
      rawEra.length > 0 &&
      normalizeGeologicalEra(rawEra) === normalizeGeologicalEra(specimen.eraGeologica || '');

    if (!nameOk) fieldErrors.push(`Nombre/taxón esperado: ${specimen.nombre}`);
    if (!groupOk) fieldErrors.push(`Grupo esperado: ${specimen.grupo}`);
    if (!eraOk) fieldErrors.push(`Era geológica esperada: ${specimen.eraGeologica}`);

    const userParts = [rawName || '—', rawGrupo || '—', rawEra || '—'];
    const officialParts = [specimen.nombre, specimen.grupo, specimen.eraGeologica].filter(Boolean);

    return {
      specimen,
      answer,
      isCorrect: nameOk && groupOk && eraOk,
      warnings,
      fieldErrors,
      officialDisplay: officialParts.join(' · '),
      userDisplay: userParts.join(' · '),
    };
  }

  // Roca
  const rawName = answer.nombreInput.trim();
  const rawTipo = answer.tipoInput.trim();
  const rawSubtipo = answer.subtipoInput.trim();

  const acceptedNames = [specimen.nombre || '', ...(specimen.sinonimos || [])]
    .filter(Boolean)
    .map(normalizeText);

  const nameOk = rawName.length > 0 && acceptedNames.includes(normalizeText(rawName));
  const tipoOk =
    rawTipo.length > 0 && normalizeRockType(rawTipo) === normalizeRockType(specimen.tipo || '');
  const subtipoOk =
    rawSubtipo.length > 0 && normalizeText(rawSubtipo) === normalizeText(specimen.subtipo || '');

  if (!nameOk) fieldErrors.push(`Nombre esperado: ${specimen.nombre}`);
  if (!tipoOk) fieldErrors.push(`Tipo esperado: ${specimen.tipo} (o Ígnea)`);
  if (!subtipoOk) fieldErrors.push(`Subtipo esperado: ${specimen.subtipo}`);

  const userParts = [rawName || '—', rawTipo || '—', rawSubtipo || '—'];
  const officialParts = [specimen.nombre, specimen.tipo, specimen.subtipo].filter(Boolean);

  return {
    specimen,
    answer,
    isCorrect: nameOk && tipoOk && subtipoOk,
    warnings,
    fieldErrors,
    officialDisplay: officialParts.join(' · '),
    userDisplay: userParts.join(' · '),
  };
}

export interface MemoryWriteGradeResult {
  isCorrect: boolean;
  warnings: string[];
  fieldErrors: string[];
  officialDisplay: string;
  userDisplay: string;
}

export function gradeSpecimenNameOnly(
  specimen: Specimen,
  rawInput: string
): MemoryWriteGradeResult {
  if (isBioBlock(specimen.bloque)) {
    const res = gradeExamAnswer(specimen, {
      specimenId: specimen.id,
      photoUrl: '',
      binomialInput: rawInput,
      nombreInput: '',
      claseInput: '',
      subclaseInput: '',
      tipoInput: '',
      subtipoInput: '',
      grupoInput: '',
      eraInput: '',
    });
    return {
      isCorrect: res.isCorrect,
      warnings: res.warnings,
      fieldErrors: res.fieldErrors,
      officialDisplay: res.officialDisplay,
      userDisplay: res.userDisplay,
    };
  }

  if (specimen.bloque === 'anatomia') {
    const res = gradeExamAnswer(specimen, {
      specimenId: specimen.id,
      photoUrl: '',
      binomialInput: '',
      nombreInput: rawInput,
      claseInput: '',
      subclaseInput: '',
      tipoInput: '',
      subtipoInput: '',
      grupoInput: '',
      eraInput: '',
    });
    return {
      isCorrect: res.isCorrect,
      warnings: res.warnings,
      fieldErrors: res.fieldErrors,
      officialDisplay: res.officialDisplay,
      userDisplay: res.userDisplay,
    };
  }

  const raw = rawInput.trim().replace(/\s+/g, ' ');
  const official = (specimen.nombre || specimen.nombreComun || '').trim();
  const acceptedNames = [official, ...(specimen.sinonimos || [])]
    .filter(Boolean)
    .map(normalizeText);

  const nameOk = raw.length > 0 && acceptedNames.includes(normalizeText(raw));
  const fieldErrors: string[] = [];

  if (!raw) {
    fieldErrors.push('Sin respuesta.');
  } else if (!nameOk) {
    fieldErrors.push(`Nombre oficial esperado: ${official}`);
  }

  return {
    isCorrect: nameOk,
    warnings: [],
    fieldErrors,
    officialDisplay: official,
    userDisplay: raw || '—',
  };
}

export function calculateExamScores(results: ExamQuestionResult[]): {
  correctCount: number;
  totalQuestions: number;
  scoreOver10: number;
  scoreOver2: number;
} {
  const totalQuestions = results.length;
  const correctCount = results.filter((r) => r.isCorrect).length;
  const scoreOver10 = totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 10).toFixed(2)) : 0;
  const scoreOver2 = Number((scoreOver10 * 0.2).toFixed(2));
  return { correctCount, totalQuestions, scoreOver10, scoreOver2 };
}
