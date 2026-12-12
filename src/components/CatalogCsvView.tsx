import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CsvImportPreview,
  exportCatalogToCsv,
  generateTemplateCsv,
  parseAndValidateCsv,
  triggerFileDownload,
} from '../services/csvService';
import { getOfficialPrimaryName, normalizeText } from '../services/gradingService';
import { getSpecimenPhotos } from '../services/imageService';
import { INITIAL_CATALOG } from '../data/catalog';
import {
  ALL_BLOCKS,
  BLOCK_LABELS,
  BLOCK_SINGULAR,
  FOSSIL_GROUPS,
  GEOLOGICAL_ERAS,
  GeologicalEra,
  getAvailableNoteSources,
  isBioBlock,
  MINERAL_CLASSES,
  ROCK_SUBTYPES,
  ROCK_TYPES,
  RockType,
  SILICATE_SUBCLASSES,
  slugifyNoteId,
  Specimen,
  SpecimenBlock,
  SpecimenPhoto,
} from '../types/visu';

interface CatalogCsvViewProps {
  catalog: Specimen[];
  catalogReplaced: boolean;
  onAddSpecimen: (specimen: Specimen) => void;
  onDeleteSpecimen: (specimenId: string) => void;
  onImportSpecimens: (specimens: Specimen[], mode: 'append' | 'replace') => void;
  onRestoreDefaultCatalog: () => void;
  onNotify: (msg: string) => void;
}

export function CatalogCsvView({
  catalog,
  catalogReplaced,
  onAddSpecimen,
  onDeleteSpecimen,
  onImportSpecimens,
  onRestoreDefaultCatalog,
  onNotify,
}: CatalogCsvViewProps) {
  // Manual form state
  const [bloque, setBloque] = useState<SpecimenBlock>('animal');
  const [nombreComun, setNombreComun] = useState('');
  const [subcategoria, setSubcategoria] = useState('');
  const [nombreCientifico, setNombreCientifico] = useState('');
  const [nombreGeo, setNombreGeo] = useState('');
  const [clase, setClase] = useState('Silicatos');
  const [subclase, setSubclase] = useState('Tectosilicatos');
  const [tipo, setTipo] = useState<RockType>('Magmática');
  const [subtipo, setSubtipo] = useState('Plutónica');
  const [grupo, setGrupo] = useState<string>('Cefalópodos');
  const [eraGeologica, setEraGeologica] = useState<GeologicalEra>('Mesozoico');
  const [wikimediaCategory, setWikimediaCategory] = useState('');
  const [apuntesCollection, setApuntesCollection] = useState('');
  const [rasgo1, setRasgo1] = useState('');
  const [rasgo2, setRasgo2] = useState('');
  const [rasgo3, setRasgo3] = useState('');

  // Live photo test state
  const [testingPhotos, setTestingPhotos] = useState(false);
  const [testedPhotos, setTestedPhotos] = useState<SpecimenPhoto[] | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // CSV import preview state
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const [csvPreview, setCsvPreview] = useState<CsvImportPreview | null>(null);
  const [csvFileName, setCsvFileName] = useState('');
  const [confirmRestore, setConfirmRestore] = useState(false);

  const isBio = isBioBlock(bloque);
  const isSilicate = bloque === 'mineral' && normalizeText(clase) === 'silicatos';
  const existingNoteSources = getAvailableNoteSources(catalog);

  const handleTestPhotos = async () => {
    setFormError(null);
    if (isBio && !nombreCientifico.trim()) {
      setFormError('Introduce primero el nombre científico binomial para consultar iNaturalist.');
      return;
    }
    if (!isBio && !wikimediaCategory.trim()) {
      setFormError('Introduce primero la categoría exacta de Wikimedia Commons en inglés.');
      return;
    }

    setTestingPhotos(true);
    setTestedPhotos(null);
    try {
      const photos = await getSpecimenPhotos(
        {
          bloque,
          nombreCientifico: isBio ? nombreCientifico.trim() : undefined,
          wikimediaCategory: !isBio ? wikimediaCategory.trim() : undefined,
          nombre: !isBio ? nombreGeo.trim() : undefined,
        },
        true
      );
      setTestedPhotos(photos);
    } finally {
      setTestingPhotos(false);
    }
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isBio) {
      if (!nombreCientifico.trim()) {
        setFormError('El nombre científico oficial es obligatorio.');
        return;
      }
      if (!nombreComun.trim()) {
        setFormError('El nombre común es obligatorio.');
        return;
      }
    } else if (bloque === 'anatomia') {
      if (!nombreGeo.trim() || !wikimediaCategory.trim()) {
        setFormError('El nombre oficial de la pieza anatómica y la categoría de Wikimedia Commons son obligatorios.');
        return;
      }
    } else if (bloque === 'mineral') {
      if (!nombreGeo.trim() || !clase.trim() || !wikimediaCategory.trim()) {
        setFormError('Nombre, clase y categoría de Wikimedia Commons son obligatorios.');
        return;
      }
      if (isSilicate && !subclase.trim()) {
        setFormError('La subclase es obligatoria para minerales de la clase Silicatos.');
        return;
      }
    } else if (bloque === 'fosil') {
      if (!nombreGeo.trim() || !grupo.trim() || !eraGeologica || !wikimediaCategory.trim()) {
        setFormError('Nombre, grupo taxonómico, era geológica y categoría de Wikimedia son obligatorios.');
        return;
      }
    } else {
      if (!nombreGeo.trim() || !tipo || !subtipo.trim() || !wikimediaCategory.trim()) {
        setFormError('Nombre, tipo, subtipo y categoría de Wikimedia Commons son obligatorios.');
        return;
      }
    }

    const rasgos = [rasgo1, rasgo2, rasgo3].map((r) => r.trim()).filter(Boolean);
    if (rasgos.length === 0) {
      setFormError('Añade al menos 1 rasgo diagnóstico clave de visu.');
      return;
    }

    const primaryName = isBio ? nombreCientifico.trim() : nombreGeo.trim();
    const duplicate = catalog.some(
      (sp) =>
        sp.bloque === bloque &&
        normalizeText(getOfficialPrimaryName(sp)) === normalizeText(primaryName)
    );
    if (duplicate) {
      setFormError(`Ya existe un ejemplar llamado "${primaryName}" en este bloque.`);
      return;
    }

    const parsedNoteIds = apuntesCollection
      .split(',')
      .map((s) => slugifyNoteId(s))
      .filter(Boolean);

    const newSpecimen: Specimen = {
      id: `custom-${bloque}-${Date.now()}`,
      bloque,
      nombreComun: nombreComun.trim() || primaryName,
      subcategoria:
        subcategoria.trim() ||
        (bloque === 'mineral'
          ? clase
          : bloque === 'roca'
            ? `${tipo} · ${subtipo}`
            : bloque === 'fosil'
              ? eraGeologica === 'Precámbrico' || eraGeologica === 'Paleozoico'
                ? 'Precámbrico y Paleozoico'
                : eraGeologica
              : bloque === 'anatomia'
                ? 'Osteología y dentición'
                : 'General'),
      rasgosClave: rasgos,
      ...(isBio
        ? { nombreCientifico: nombreCientifico.trim() }
        : bloque === 'anatomia'
          ? {
              nombre: nombreGeo.trim(),
              wikimediaCategory: wikimediaCategory.trim(),
            }
          : bloque === 'mineral'
            ? {
                nombre: nombreGeo.trim(),
                clase: clase.trim(),
                subclase: isSilicate ? subclase.trim() : '',
                wikimediaCategory: wikimediaCategory.trim(),
              }
            : bloque === 'fosil'
              ? {
                  nombre: nombreGeo.trim(),
                  grupo: grupo.trim(),
                  eraGeologica,
                  wikimediaCategory: wikimediaCategory.trim(),
                }
              : {
                  nombre: nombreGeo.trim(),
                  tipo,
                  subtipo: subtipo.trim(),
                  wikimediaCategory: wikimediaCategory.trim(),
                }),
      ...(parsedNoteIds.length > 0 ? { apuntesIds: Array.from(new Set(parsedNoteIds)) } : {}),
      isCustom: true,
    };

    onAddSpecimen(newSpecimen);
    onNotify(`"${primaryName}" añadido al catálogo.`);

    // Reset fields
    setNombreComun('');
    setSubcategoria('');
    setNombreCientifico('');
    setNombreGeo('');
    setWikimediaCategory('');
    setApuntesCollection('');
    setRasgo1('');
    setRasgo2('');
    setRasgo3('');
    setTestedPhotos(null);
  };

  const handleDownloadTemplate = () => {
    const csv = generateTemplateCsv();
    triggerFileDownload(csv, 'plantilla-visubiogeo-cv.csv', 'text/csv;charset=utf-8');
    onNotify('Plantilla CSV descargada (UTF-8 con BOM para Excel).');
  };

  const handleExportCatalogCsv = () => {
    const csv = exportCatalogToCsv(catalog);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(csv, `catalogo-visubiogeo-cv-${dateStamp}.csv`, 'text/csv;charset=utf-8');
    onNotify(`Catálogo exportado a CSV (${catalog.length} ejemplares).`);
  };

  const handleCsvFileSelected = (file: File | undefined) => {
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const preview = parseAndValidateCsv(text, catalog);
      setCsvPreview(preview);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleConfirmCsvImport = (mode: 'append' | 'replace') => {
    if (!csvPreview) return;
    const validSpecimens = csvPreview.rows
      .filter((r) => r.specimen && (mode === 'replace' ? r.status !== 'error' : r.status === 'valid'))
      .map((r) => r.specimen!);

    if (validSpecimens.length === 0) {
      onNotify('No hay filas nuevas válidas para importar.');
      return;
    }

    onImportSpecimens(validSpecimens, mode);
    onNotify(
      mode === 'append'
        ? `Se añadieron ${validSpecimens.length} ejemplares al catálogo.`
        : `Catálogo reemplazado con ${validSpecimens.length} ejemplares.`
    );
    setCsvPreview(null);
    setCsvFileName('');
  };

  const customList = catalog.filter((sp) => sp.isCustom);

  return (
    <div className="space-y-8">
      {/* CSV Tools Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Gestión masiva por CSV (compatible con Excel)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              El catálogo oficial de {INITIAL_CATALOG.length} ejemplares (9 bloques, incluidos los
              Apuntes Quercus sin duplicados) ya viene cargado y listo para usar. Puedes ampliar
              listas o crear nuevas colecciones de apuntes con la columna <code className="font-mono">apuntes</code> del CSV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Descargar plantilla CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportCatalogCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar catálogo CSV ({catalog.length})</span>
            </button>

            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                handleCsvFileSelected(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Importar CSV</span>
            </button>
          </div>
        </div>

        {/* CSV Import Validation Preview */}
        {csvPreview && (
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Vista previa de validación · {csvFileName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {csvPreview.validCount} válidos nuevos · {csvPreview.duplicateCount} duplicados ·{' '}
                  {csvPreview.errorCount} con errores
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={csvPreview.validCount === 0}
                  onClick={() => handleConfirmCsvImport('append')}
                  className="rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-40 text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Añadir sin duplicar ({csvPreview.validCount})
                </button>
                <button
                  type="button"
                  disabled={csvPreview.validCount + csvPreview.duplicateCount === 0}
                  onClick={() => handleConfirmCsvImport('replace')}
                  className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 disabled:opacity-40 text-amber-900 dark:text-amber-300 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Reemplazar catálogo ({csvPreview.validCount + csvPreview.duplicateCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCsvPreview(null);
                    setCsvFileName('');
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-500">
                    <th className="py-2 px-3">Fila</th>
                    <th className="py-2 px-3">Ejemplar</th>
                    <th className="py-2 px-3">Estado</th>
                    <th className="py-2 px-3">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {csvPreview.rows.map((row) => (
                    <tr key={row.rowNumber}>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-500">
                        {row.rowNumber}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                        {row.rawLabel}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {row.status === 'valid' && (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Válido
                          </span>
                        )}
                        {row.status === 'duplicate' && (
                          <span className="text-amber-700 dark:text-amber-400 font-semibold">
                            Duplicado
                          </span>
                        )}
                        {row.status === 'error' && (
                          <span className="text-red-700 dark:text-red-400 font-semibold">
                            Error
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                        {row.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Specimen Manually + Live Photo Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveManual}
          className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Añadir ejemplar manualmente
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Comprueba en directo con "Probar fotos" que iNaturalist o Wikimedia Commons devuelven
              fotografías limpias antes de guardar.
            </p>
          </div>

          {/* Block selector (9 blocks in clean 3x3 / 5+4 grid) */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {ALL_BLOCKS.map((blk) => (
              <button
                key={blk}
                type="button"
                onClick={() => {
                  setBloque(blk);
                  setTestedPhotos(null);
                  setFormError(null);
                }}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  bloque === blk
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {BLOCK_SINGULAR[blk]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {isBio ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nombre científico oficial *
                  </label>
                  <input
                    type="text"
                    value={nombreCientifico}
                    onChange={(e) => setNombreCientifico(e.target.value)}
                    placeholder="Ej. Ardea cinerea o Eresus sp."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-scientific text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:not-italic placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nombre común *
                  </label>
                  <input
                    type="text"
                    value={nombreComun}
                    onChange={(e) => setNombreComun(e.target.value)}
                    placeholder="Ej. Garza real"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Subcategoría
                  </label>
                  <input
                    type="text"
                    value={subcategoria}
                    onChange={(e) => setSubcategoria(e.target.value)}
                    placeholder={
                      bloque === 'animal'
                        ? 'Aves, Mamíferos, Insectos · Coleópteros...'
                        : bloque === 'vegetal'
                          ? 'Árboles, Arbustos, Gimnospermas...'
                          : bloque === 'hongo'
                            ? 'Basidiomicetos, Ascomicetos...'
                            : bloque === 'liquen'
                              ? 'Foliáceos, Crustáceos, Fruticulosos...'
                              : 'Clorofitas, Feofitas, Rodofitas...'
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
              </>
            ) : bloque === 'anatomia' ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Pieza o estructura anatómica *
                  </label>
                  <input
                    type="text"
                    value={nombreGeo}
                    onChange={(e) => setNombreGeo(e.target.value)}
                    placeholder="Ej. Vértebra axis, Molar de Equus..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Categoría Wikimedia Commons (inglés) *
                  </label>
                  <input
                    type="text"
                    value={wikimediaCategory}
                    onChange={(e) => setWikimediaCategory(e.target.value)}
                    placeholder="Ej. Axis_(anatomy), Sternum, Baleen"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Descripción / detalle anatómico
                  </label>
                  <input
                    type="text"
                    value={nombreComun}
                    onChange={(e) => setNombreComun(e.target.value)}
                    placeholder="Ej. Segunda vértebra cervical (C2)"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Subcategoría
                  </label>
                  <input
                    type="text"
                    value={subcategoria}
                    onChange={(e) => setSubcategoria(e.target.value)}
                    placeholder="Osteología y dentición, Anatomía comparada..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
              </>
            ) : bloque === 'mineral' ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nombre del mineral *
                  </label>
                  <input
                    type="text"
                    value={nombreGeo}
                    onChange={(e) => setNombreGeo(e.target.value)}
                    placeholder="Ej. Turmalina"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Categoría Wikimedia Commons (inglés) *
                  </label>
                  <input
                    type="text"
                    value={wikimediaCategory}
                    onChange={(e) => setWikimediaCategory(e.target.value)}
                    placeholder="Ej. Tourmaline"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Clase mineralógica *
                  </label>
                  <select
                    value={clase}
                    onChange={(e) => setClase(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  >
                    {MINERAL_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Subclase {isSilicate ? '(obligatoria en Silicatos) *' : '(no aplica)'}
                  </label>
                  <select
                    disabled={!isSilicate}
                    value={isSilicate ? subclase : ''}
                    onChange={(e) => setSubclase(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-45 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  >
                    {!isSilicate && <option value="">No aplica</option>}
                    {SILICATE_SUBCLASSES.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : bloque === 'roca' ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nombre de la roca *
                  </label>
                  <input
                    type="text"
                    value={nombreGeo}
                    onChange={(e) => setNombreGeo(e.target.value)}
                    placeholder="Ej. Brecha"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Categoría Wikimedia Commons (inglés) *
                  </label>
                  <input
                    type="text"
                    value={wikimediaCategory}
                    onChange={(e) => setWikimediaCategory(e.target.value)}
                    placeholder="Ej. Breccia"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Tipo de roca *
                  </label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as RockType)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  >
                    {ROCK_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Subtipo *
                  </label>
                  <select
                    value={subtipo}
                    onChange={(e) => setSubtipo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                  >
                    {ROCK_SUBTYPES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : null}
          </div>

          {bloque === 'fosil' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nombre o taxón del fósil *
                </label>
                <input
                  type="text"
                  value={nombreGeo}
                  onChange={(e) => setNombreGeo(e.target.value)}
                  placeholder="Ej. Ceratites"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Categoría Wikimedia Commons (inglés) *
                </label>
                <input
                  type="text"
                  value={wikimediaCategory}
                  onChange={(e) => setWikimediaCategory(e.target.value)}
                  placeholder="Ej. Ceratitida"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Grupo taxonómico *
                </label>
                <select
                  value={grupo}
                  onChange={(e) => setGrupo(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                >
                  {FOSSIL_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Era geológica *
                </label>
                <select
                  value={eraGeologica}
                  onChange={(e) => setEraGeologica(e.target.value as GeologicalEra)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                >
                  {GEOLOGICAL_ERAS.map((era) => (
                    <option key={era} value={era}>
                      {era}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Extensible Study Notes Tagging */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Colección de apuntes (opcional, para filtrar luego en Explorar, Memoria y Simulacro)
            </label>
            <input
              type="text"
              list="existing-note-collections"
              value={apuntesCollection}
              onChange={(e) => setApuntesCollection(e.target.value)}
              placeholder="Ej. quercus, apuntes-tema-2, academia-semana-10..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
            <datalist id="existing-note-collections">
              {existingNoteSources.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.label}
                </option>
              ))}
            </datalist>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Rasgos clave diagnósticos de visu (2–3 pistas) *
            </label>
            <input
              type="text"
              value={rasgo1}
              onChange={(e) => setRasgo1(e.target.value)}
              placeholder="Rasgo diagnóstico 1 (obligatorio)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
            <input
              type="text"
              value={rasgo2}
              onChange={(e) => setRasgo2(e.target.value)}
              placeholder="Rasgo diagnóstico 2 (recomendado)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
            <input
              type="text"
              value={rasgo3}
              onChange={(e) => setRasgo3(e.target.value)}
              placeholder="Rasgo diagnóstico 3 (opcional)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
          </div>

          {formError && (
            <div className="flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={testingPhotos}
              onClick={handleTestPhotos}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              {testingPhotos ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5" />
              )}
              <span>Probar fotos</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white px-5 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Guardar ejemplar</span>
            </button>
          </div>
        </form>

        {/* Right: Live Photo Test Preview Panel */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Comprobación fotográfica en vivo
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fuente consultada: {isBio ? 'iNaturalist (grado investigación)' : 'Wikimedia Commons (JPEG/PNG sin diagramas)'}
            </p>
          </div>

          {testingPhotos && (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-sky-700 dark:text-sky-400" />
              <span>Consultando fotografías reales...</span>
            </div>
          )}

          {!testingPhotos && testedPhotos === null && (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg px-4">
              Escribe un nombre científico (o categoría de Wikimedia) y pulsa{' '}
              <strong className="text-slate-700 dark:text-slate-200">Probar fotos</strong> para
              verificar las imágenes antes de añadir la ficha.
            </div>
          )}

          {!testingPhotos && testedPhotos !== null && testedPhotos.length === 0 && (
            <div className="py-8 text-center space-y-1.5 text-xs text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/30 rounded-lg px-4">
              <p className="font-semibold">No se encontraron fotografías válidas</p>
              <p className="text-slate-600 dark:text-slate-400">
                Revisa la ortografía exacta del binomio científico o el nombre exacto de la categoría
                en inglés en Wikimedia Commons.
              </p>
            </div>
          )}

          {!testingPhotos && testedPhotos !== null && testedPhotos.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="tabular-nums">
                  {testedPhotos.length} fotografías reales encontradas
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {testedPhotos.slice(0, 6).map((p) => (
                  <div
                    key={p.url}
                    className="aspect-square overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800"
                  >
                    <img
                      src={p.url}
                      alt={p.fileName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Catalog Summary & Custom Specimens Management */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Estado del catálogo activo ({catalog.length} ejemplares)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {ALL_BLOCKS.map(
                (b) => `${BLOCK_LABELS[b]}: ${catalog.filter((sp) => sp.bloque === b).length}`
              ).join(' · ')}
            </p>
          </div>

          {(customList.length > 0 || catalogReplaced) && (
            <div>
              {!confirmRestore ? (
                <button
                  type="button"
                  onClick={() => setConfirmRestore(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restaurar catálogo base ({INITIAL_CATALOG.length})</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 text-xs">
                  <span className="text-amber-900 dark:text-amber-200 font-medium">
                    ¿Restaurar los {INITIAL_CATALOG.length} ejemplares iniciales?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreDefaultCatalog();
                      setConfirmRestore(false);
                      onNotify(`Catálogo oficial restaurado a los ${INITIAL_CATALOG.length} ejemplares iniciales.`);
                    }}
                    className="font-semibold text-amber-800 dark:text-amber-300 underline cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRestore(false)}
                    className="text-slate-600 dark:text-slate-400 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {customList.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Ejemplares añadidos o importados ({customList.length})
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-auto">
              {customList.map((sp) => (
                <div
                  key={sp.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <span
                      className={`font-medium text-slate-900 dark:text-slate-100 ${
                        isBioBlock(sp.bloque) ? 'font-scientific' : ''
                      }`}
                    >
                      {getOfficialPrimaryName(sp)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                      {BLOCK_SINGULAR[sp.bloque]} · {sp.nombreComun}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSpecimen(sp.id);
                      onNotify(`"${getOfficialPrimaryName(sp)}" eliminado del catálogo.`);
                    }}
                    className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
                    title="Eliminar ejemplar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
