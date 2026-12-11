import { Specimen } from '../types/visu';
import { QUERCUS_ARTHROPODS } from './catalogQuercusArthropods';
import { QUERCUS_FLORA } from './catalogQuercusFlora';
import { QUERCUS_ANATOMY, QUERCUS_MAMMALS } from './catalogQuercusMammalsAnatomy';

export const QUERCUS_NOTE_ID = 'quercus';

/**
 * IDs de fichas que ya existían en el catálogo base y que también aparecen en
 * APUNTES VISU QUERCUS.pdf. Se etiquetan con apuntesIds: ['quercus'] sin duplicarlas
 * para preservar intacto el progreso Leitner del usuario.
 */
export const QUERCUS_EXISTING_BASE_IDS = new Set<string>([
  // Animales (12)
  'ani-lucanus-cervus',
  'ani-papilio-machaon',
  'ani-mantis-religiosa',
  'ani-meles-meles',
  'ani-oryctolagus-cuniculus',
  'ani-sus-scrofa',
  'ani-ursus-arctos',
  'ani-vulpes-vulpes',
  'ani-canis-lupus',
  'ani-capra-pyrenaica',
  'ani-erinaceus-europaeus',
  'ani-genetta-genetta',
  // Vegetales (23)
  'veg-betula-pendula',
  'veg-juniperus-phoenicea',
  'veg-juniperus-oxycedrus',
  'veg-juniperus-thurifera',
  'veg-pinus-pinaster',
  'veg-pinus-sylvestris',
  'veg-pinus-halepensis',
  'veg-populus-alba',
  'veg-olea-europaea',
  'veg-ilex-aquifolium',
  'veg-quercus-suber',
  'veg-quercus-ilex',
  'veg-quercus-robur',
  'veg-arbutus-unedo',
  'veg-castanea-sativa',
  'veg-taxus-baccata',
  'veg-fagus-sylvatica',
  'veg-pistacia-lentiscus',
  'veg-rhamnus-alaternus',
  'veg-rubus-ulmifolius',
  'veg-salvia-rosmarinus',
  'veg-ailanthus-altissima',
  'veg-ceratonia-siliqua',
]);

export const QUERCUS_NEW_SPECIMENS: Specimen[] = [
  ...QUERCUS_ARTHROPODS,
  ...QUERCUS_FLORA,
  ...QUERCUS_MAMMALS,
  ...QUERCUS_ANATOMY,
];
