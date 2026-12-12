import { Specimen } from '../types/visu';

const N = ['nuria'];

function plant(
  subcategoria:
    | 'Gimnospermas'
    | 'Árboles'
    | 'Arbustos'
    | 'Herbáceas y trepadoras'
    | 'Flora invasora',
  nombreCientifico: string,
  nombreComun: string,
  rasgosClave: string[],
  sinonimos?: string[]
): Specimen {
  const slug = nombreCientifico
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return {
    id: `n-veg-${slug}`,
    bloque: 'vegetal',
    nombreCientifico,
    nombreComun,
    subcategoria,
    rasgosClave,
    ...(sinonimos ? { sinonimos } : {}),
    apuntesIds: N,
  };
}

export const NURIA_FLORA: Specimen[] = [
  // =========================================================================
  // GIMNOSPERMAS Y CONÍFERAS NUEVAS (ya existen: Abies alba, Araucaria araucana,
  // Cupressus arizonica, Ginkgo biloba, Juniperus communis/oxycedrus/phoenicea/thurifera,
  // Larix decidua, Picea abies, Pinus halepensis/pinaster/pinea/sylvestris, Taxus baccata)
  // =========================================================================
  plant('Gimnospermas', 'Abies pinsapo', 'Pinsapo', [
    'Abeto endémico de las sierras de Málaga y Cádiz con acículas cortas, gruesas, rígidas y dispuestas radialmente en escobilla alrededor de toda la ramilla.',
    'Piñas cilíndricas erectas que se deshacen en el árbol dejando el raquis persistente.',
  ]),
  plant('Gimnospermas', 'Cedrus atlantica', 'Cedro del Atlas', [
    'Conífera de copa piramidal con acículas cortas azulado-glaucas o verdes agrupadas en densos ramilletes sobre braquiblastos.',
    'Piñas erectas en forma de tonel achatado en el ápice; ramillas terminales erguidas (no colgantes como C. deodara).',
  ]),
  plant('Gimnospermas', 'Cupressus sempervirens', 'Ciprés común', [
    'Conífera de porte estrecho columnar (o extendido) con hojas escuamiformes verde oscuro fuertemente imbricadas.',
    'Gálbulos leñosos globosos (2–4 cm) formados por escamas poligonales peltadas con pequeño mucrón central.',
  ]),
  plant('Gimnospermas', 'Ephedra fragilis', 'Efedra / Hierba de las coyunturas', [
    'Arbusto gimnospermo dioico de tallos verdes fotosintéticos articulados y muy quebradizos (aspecto de equiseto), con hojas reducidas a minúsculas escamas.',
    'Pseudobayas carnosas rojo vivo en los ejemplares femeninos; típica de matorrales cálidos mediterráneos.',
  ]),
  plant('Gimnospermas', 'Pinus nigra', 'Pino laricio / Pino salgareño', [
    'Pino de montaña con corteza gris plateada muy característica y acículas de 2 en 2, largas (10–16 cm) y flexibles de color verde oscuro.',
    'Piñas medianas (5–8 cm) casi sentadas con escudetes amarillentos brillantes y ombligo oscuro.',
  ], ['Pinus nigra subsp. salzmannii']),
  plant('Gimnospermas', 'Pinus radiata', 'Pino insigne / de Monterrey', [
    'Pino de repoblación de rápido crecimiento con acículas reunidas en grupos de TRES (carácter clave frente a los pinos ibéricos de 2 en 2).',
    'Piñas grandes, gruesas, fuertemente asimétricas y persistentes en las ramas durante años.',
  ]),
  plant('Gimnospermas', 'Pinus uncinata', 'Pino negro (pirenaico)', [
    'Pino de alta montaña pirenaica de copa cónica oscura y acículas cortas y rígidas de 2 en 2.',
    'Piñas asimétricas con escamas basales provistas de una apófisis prominente recurvada en gancho hacia atrás.',
  ], ['Pinus mugo subsp. uncinata']),
  plant('Gimnospermas', 'Pseudotsuga menziesii', 'Abeto de Douglas', [
    'Gran conífera de acículas planas suaves y flexibles que desprenden agradable olor cítrico al frotarlas.',
    'Piñas colgantes absolutamente inconfundibles por sus brácteas trífidas sobresalientes en forma de «cola y patitas de ratón».',
  ]),
  plant('Gimnospermas', 'Sequoiadendron giganteum', 'Secuoya gigante', [
    'Árbol colosal de corteza fibrosa pardo rojiza muy gruesa y esponjosa.',
    'Hojas cortas escuamiformes/punzantes dispuestas helicoidalmente (en cordón) y piñas ovoides leñosas (5–8 cm).',
  ]),
  plant('Gimnospermas', 'Tetraclinis articulata', 'Araar / Sabina de Cartagena', [
    'Cupresácea relíctica iberoafricana (Sierra de Cartagena) con ramillas planas articuladas de hojas escuamiformes en verticilos de cuatro.',
    'Gálbulos tetrágonos leñosos inconfundibles de solo 4 valvas que se abren en cruz.',
  ]),
  plant('Gimnospermas', 'Platycladus orientalis', 'Tuya oriental / Árbol de la vida', [
    'Cupresácea ornamental de ramillas aplanadas dispuestas en planos estrictamente verticales (como hojas de un libro).',
    'Gálbulos azulados y luego leñosos con escamas provistas de característicos ganchos recurvados.',
  ], ['Thuja orientalis']),

  // =========================================================================
  // ÁRBOLES NUEVOS
  // =========================================================================
  plant('Árboles', 'Acer negundo', 'Arce negundo / Arce de hojas de fresno', [
    'Único arce habitual con hojas compuestas imparipinnadas de 3 a 7 foliolos aserrados (no palmeadas).',
    'Ramillas jóvenes verde brillante y frutos en disámaras colgantes formando ángulo agudo.',
  ]),
  plant('Árboles', 'Acer opalus', 'Arce granadino / Orón', [
    'Arce mediterráneo de montaña (incluida la subsp. granatense en la Comunitat Valenciana) con hojas palmeadas de 5 lóbulos obtusos o festoneados.',
    'Disámaras con alas formando ángulo agudo o casi paralelas.',
  ]),
  plant('Árboles', 'Acer platanoides', 'Arce real / Arce noruego', [
    'Arce de grandes hojas palmeadas con 5 lóbulos terminados en puntas muy agudas y afiladas; el pecíolo exuda látex blanco al cortarlo.',
    'Disámaras muy abiertas formando casi un ángulo llano (180°).',
  ]),
  plant('Árboles', 'Citrus limon', 'Limonero', [
    'Árbol frutal perennifolio de ramas espinosas y hojas coriáceas ovaladas aromáticas con pecíolo apenas alado.',
    'Flores de azahar blancas teñidas de púrpura por fuera y fruto hesperidio amarillo ácido con mamelón apical.',
  ], ['Citrus limonum']),
  plant('Árboles', 'Corylus avellana', 'Avellano', [
    'Árbol o arbusto caducifolio de hojas redondeadas doblemente aserradas con base acorazonada y ápice acuminado brusco.',
    'Amentos masculinos colgantes amarillentos en invierno y fruto avellana rodeado por una bráctea foliácea laciniada.',
  ]),
  plant('Árboles', 'Eriobotrya japonica', 'Níspero japonés', [
    'Árbol perennifolio de grandes hojas coriáceas rugosas con nervios hundidos en el haz y envés densamente tomentoso ocráceo.',
    'Floración otoñal y frutos carnosos amarillo-anaranjados en racimos en primavera.',
  ]),
  plant('Árboles', 'Eucalyptus camaldulensis', 'Eucalipto rojo', [
    'Gran eucalipto de corteza lisa manchada de blanco, gris y pardo que se desprende en placas irregulares.',
    'Hojas adultas colgantes estrechamente lanceoladas y falcadas con aroma cineólico y cápsulas pequeñas con valvas sobresalientes.',
  ]),
  plant('Árboles', 'Populus nigra', 'Chopo negro / Álamo negro', [
    'Árbol de ribera de corteza gris oscura profundamente agrietada y hojas romboidales o deltoides verdes por ambas caras (no blancas por el envés como P. alba).',
    'Pecíolo aplanado lateralmente que hace vibrar las hojas con la brisa.',
  ]),
  plant('Árboles', 'Prunus dulcis', 'Almendro', [
    'Árbol caducifolio mediterráneo de floración invernal muy temprana (flores blancas o rosadas antes de las hojas).',
    'Hojas estrechamente lanceoladas y finamente aserradas; drupa seca aterciopelada verde que se abre mostrando el hueso perforado.',
  ]),
  plant('Árboles', 'Punica granatum', 'Granado', [
    'Arbusto o arbolillo caducifolio de ramillas algo espinosas y hojas opuestas estrechas, brillantes y enteras.',
    'Flores grandes rojo escarlata con cáliz carnoso y fruto balausta globoso coronado por los sépalos persistentes.',
  ]),
  plant('Árboles', 'Quercus cerrioides', 'Roble cerrioide', [
    'Roble marcescente del NE ibérico (híbrido estabilizado entre Q. faginea y Q. humilis).',
    'Hojas coriáceas lobuladas con dientes agudos ligeramente punzantes y envés suavemente pubescente.',
  ], ['Quercus × cerrioides']),
  plant('Árboles', 'Quercus faginea', 'Quejigo / Roble valenciano', [
    'Roble marcescente (mantiene hojas secas en invierno) con hojas coriáceas de margen regularmente dentado-lobulado y envés grisáceo tomentoso.',
    'Frecuentemente portador de características agallas esféricas leñosas («gallaritas»).',
  ]),
  plant('Árboles', 'Quercus humilis', 'Roble pubescente', [
    'Roble marcescente submediterráneo con brotes jóvenes y envés foliar suavemente aterciopelados.',
    'Hojas sinuado-lobuladas con pecíolo bien desarrollado y bellotas casi sentadas.',
  ], ['Quercus pubescens']),
  plant('Árboles', 'Quercus petraea', 'Roble albar', [
    'Roble caducifolio de hojas lobuladas regularmente con pecíolo largo (1–2,5 cm) y base cuneada (SIN aurículas basales).',
    'Bellotas sentadas o sobre pedúnculo muy corto (opuesto a Q. robur).',
  ]),
  plant('Árboles', 'Schinus molle', 'Falso pimentero', [
    'Árbol ornamental perennifolio de copa llorona con hojas compuestas pinnadas de numerosos foliolos estrechos aromáticos a pimienta.',
    'Racimos colgantes de drupas globosas de color rosa coral brillante.',
  ]),
  plant('Árboles', 'Sorbus domestica', 'Serbal común', [
    'Árbol caducifolio de hojas compuestas imparipinnadas con 11–21 foliolos aserrados en sus dos tercios superiores.',
    'Frutos carnosos piriformes (serbas) de 2–3 cm pardo-rojizos, mucho mayores que los del serbal de cazadores.',
  ]),
  plant('Árboles', 'Tipuana tipu', 'Tipuana / Palo rosa', [
    'Árbol urbano de copa amplia con hojas compuestas imparipinnadas de foliolos oblongos verde claro.',
    'Floración estival amarillo-anaranjada muy vistosa y frutos en sámara alada leñosa de una sola semilla.',
  ]),

  // =========================================================================
  // ARBUSTOS Y MATORRAL MEDITERRÁNEO NUEVOS
  // =========================================================================
  plant('Arbustos', 'Amelanchier ovalis', 'Guillomo / Carrasquilla', [
    'Arbusto caducifolio de roquedos calizos con hojas ovaladas finamente aserradas y envés blanco algodonoso de jóvenes.',
    'Flores blancas primaverales de 5 pétalos largos y estrechos, y frutos globosos negro azulados.',
  ]),
  plant('Arbustos', 'Anthyllis cytisoides', 'Albaida', [
    'Mata blanquecino-plateada muy característica de matorrales secos mediterráneos y valencianos.',
    'Hojas trifoliadas (o simples) sedosas y espigas terminales de flores amarillas papilionáceas.',
  ]),
  plant('Arbustos', 'Anthyllis onobrychioides', 'Albaida fina / Vulneraria fina', [
    'Pequeña mata mediterránea de tallos delgados y hojas imparipinnadas con foliolos estrechos lineares.',
    'Cabezuelas de flores rosadas o purpúreas.',
  ]),
  plant('Arbustos', 'Anthyllis terniflora', 'Albaida fina / Boja blanca', [
    'Arbusto termófilo del SE ibérico de tallos blanquecinos muy ramificados y hojas trifoliadas.',
    'Flores amarillas dispuestas en glomérulos de 2–4 flores a lo largo de largas espigas terminales.',
  ]),
  plant('Arbustos', 'Arctostaphylos uva-ursi', 'Gayuba / Uva de oso', [
    'Arbusto rastrero siempreverde tapizante de hojas coriáceas obovadas, enteras y muy brillantes con nervadura reticulada.',
    'Flores urceoladas blanco-rosadas en racimos colgantes y drupas esféricas rojo brillante.',
  ]),
  plant('Arbustos', 'Asparagus acutifolius', 'Esparraguera triguera', [
    'Mata perenne leñosa con hojas reducidas a escamas y falsas hojas (cladodios) cortas, rígidas y punzantes agrupadas en fascículos estrellados.',
    'Bayas esféricas verdes que maduran a negro brillante.',
  ]),
  plant('Arbustos', 'Asparagus albus', 'Esparraguera blanca', [
    'Arbusto espinoso muy ramificado de tallos blancos flexuosos en zigzag provistos de fuertes espinas blanquecinas.',
    'Cladodios filiformes blandos verde glauco (no punzantes) y florecillas blancas muy fragantes.',
  ]),
  plant('Arbustos', 'Asparagus horridus', 'Esparraguera borde / Espino cambrón', [
    'Mata intrincada y muy espinosa de matorrales secos costeros, con cladodios gruesos, solitarios, rígidos y largamente punzantes (2–5 cm).',
    'Carece de follaje blando; bayas negruzcas.',
  ], ['Asparagus stipularis']),
  plant('Arbustos', 'Atriplex glauca', 'Salado blanco / Orgaza', [
    'Mata halófila y nitrófila de tallos blanquecinos y pequeñas hojas carnosas gris plateadas cubiertas de escamitas harinosas.',
    'Característica de yesos, saladares y matorrales áridos del SE ibérico.',
  ]),
  plant('Arbustos', 'Bupleurum fruticosum', 'Adelfilla / Matabuey', [
    'Arbusto umbelífero perennifolio de hojas coriáceas oblongo-lanceoladas verde azuladas, enteras y con margen translúcido.',
    'Umbelas compuestas hemisféricas de flores amarillo verdosas.',
  ]),
  plant('Arbustos', 'Bupleurum rigidum', 'Oreja de liebre rígida', [
    'Planta perenne rígida de encinares con hojas basales coriáceas estrechas recorridas por nervios paralelos muy marcados.',
    'Tallos florales muy ramificados con pequeñas umbelas amarillentas.',
  ]),
  plant('Arbustos', 'Calicotome intermedia', 'Aliaga intermedia', [
    'Arbusto espinoso termófilo del SE ibérico con ramas estriadas terminadas en fuertes espinas y hojas trifoliadas.',
    'Flores amarillas papilionáceas y legumbres cubiertas de pelos sedosos plateados.',
  ]),
  plant('Arbustos', 'Calicotome spinosa', 'Ergüén / Aliaga espinosa', [
    'Arbusto densamente espinoso mediterráneo con hojas trifoliadas caducas en verano y abundantes flores amarillo oro en primavera.',
    'Legumbres glabras (lisas y oscuras al madurar), diferencia clave frente a C. intermedia.',
  ]),
  plant('Arbustos', 'Cistus monspeliensis', 'Jaguarzo negro / Estepa negra', [
    'Jara aromática muy pegajosa de hojas estrechas, lineares, rugosas, verde oscuro y con margen fuertemente revoluto.',
    'Flores blancas relativamente pequeñas (2–3 cm) dispuestas en cimas unilaterales.',
  ]),
  plant('Arbustos', 'Cistus salviifolius', 'Jaguarzo morisco / Estepa borrera', [
    'Jara de hojas ovadas pecioladas, rugosas y reticuladas parecidas a las de la salvia.',
    'Flores blancas grandes con mancha amarilla en la base de los pétalos y sépalos externos acorazonados.',
  ]),
  plant('Arbustos', 'Clematis flammula', 'Clemátide olorosa / Muermera', [
    'Liana leñosa mediterránea de hojas compuestas bipinnadas con foliolos pequeños enteros y brillantes.',
    'Masas de flores blancas estrelladas muy olorosas y aquenios con largos estilos plumosos plateados.',
  ]),
  plant('Arbustos', 'Clematis vitalba', 'Clemátide / Hierba de los pordioseros', [
    'Gran liana caducifolia de bosques húmedos con hojas opuestas pinnadas de 5 foliolos ovados dentados (pecíolos zarcillosos).',
    'Flores blanco verdosas y vistosas infrutescencias algodonosas de estilos plumosos persistentes en invierno.',
  ]),
  plant('Arbustos', 'Coriaria myrtifolia', 'Roldón / Emborrachacabras', [
    'Arbusto de ramas tetrágonas arqueadas con hojas opuestas ovado-lanceoladas recorridas por 3 nervios longitudinales muy marcados.',
    'Frutos negros brillantes rodeados por los 5 pétalos engrosados y carnosos; planta muy tóxica.',
  ]),
  plant('Arbustos', 'Cornus sanguinea', 'Cornejo común', [
    'Arbusto caducifolio de riberas con ramas jóvenes de llamativo color rojo sangre en invierno.',
    'Hojas opuestas ovaladas con nervios secundarios fuertemente arqueados hacia el ápice y drupas globosas negras.',
  ]),
  plant('Arbustos', 'Coronilla emerus', 'Coletuy / Coronilla de monte', [
    'Arbusto caducifolio de hojas imparipinnadas de 5–9 foliolos obovados verde glauco.',
    'Flores papilionáceas amarillas con uñas de los pétalos muy largas y legumbres muy finas articuladas.',
  ], ['Hippocrepis emerus']),
  plant('Arbustos', 'Coronilla juncea', 'Coronilla de junco', [
    'Arbusto retamoide mediterráneo de tallos verdes junciformes, huecos y casi áfilos (hojas escasas pinnadas de 3–7 foliolos lineares).',
    'Umbelas de flores amarillas y legumbres colgantes estrechadas entre semillas.',
  ]),
  plant('Arbustos', 'Cotoneaster sp.', 'Cotoneáster / Griñolera', [
    'Arbusto de hojas simples alternas y enteras (envés frecuentemente blanquecino tomentoso).',
    'Pequeñas flores blanco-rosadas y abundantes pomos globosos rojo vivo o anaranjados en otoño.',
  ]),
  plant('Arbustos', 'Cytisophyllum sessilifolium', 'Escobón de hojas sentadas', [
    'Arbusto leguminoso de ramillas verdes y hojas trifoliadas superiores sésiles (sentadas directamente sobre el tallo sin pecíolo).',
    'Racimos cortos terminales de flores amarillas y legumbres planas glabras.',
  ]),
  plant('Arbustos', 'Daphne gnidium', 'Torvisco', [
    'Arbusto mediterráneo de tallos erectos densamente cubiertos por hojas estrechas lanceoladas verde oscuro dispuestas en espiral.',
    'Panículas terminales de florecillas blancas aromáticas y drupas rojo anaranjado intenso; tóxica.',
  ]),
  plant('Arbustos', 'Daphne laureola', 'Laureola / Adelfilla', [
    'Pequeño arbusto siempreverde de sotobosque con hojas coriáceas lustrosas agrupadas en rosetas terminales.',
    'Flores tubulares amarillo verdosas en las axilas foliares a finales de invierno y drupas ovoides negras.',
  ]),
  plant('Arbustos', 'Dorycnium hirsutum', 'Bocha peluda / Hierba del pastor', [
    'Mata densamente cubierta de pelos largos blanquecinos y suaves en tallos y hojas pentafoliadas.',
    'Cabezuelas de flores blancas con quilla púrpura oscuro y legumbres cortas pardo rojizas.',
  ]),
  plant('Arbustos', 'Dorycnium pentaphyllum', 'Escobizo / Bocha blanca', [
    'Mata leñosa mediterránea muy común de hojas sésiles divididas en 5 foliolos estrechos lineares sedosos.',
    'Pequeños glomérulos globosos de florecillas blancas con punta oscura.',
  ]),
  plant('Arbustos', 'Erica multiflora', 'Brezo mediterráneo / Bruc', [
    'Brezo típico de suelos calizos mediterráneos y valencianos, con hojas aciculares en verticilos de 4–5.',
    'Floración otoñal-invernal espectacular en racimos terminales cilíndricos rosados con anteras pardas sobresalientes.',
  ]),
  plant('Arbustos', 'Erica terminalis', 'Brezo de arroyo / Brezo de Córcega', [
    'Brezo alto de ramblas y manantiales calizos con hojas aciculares en verticilos de 4.',
    'Flores rosadas en umbelas terminales que persisten secas mucho tiempo; anteras inclusas.',
  ]),
  plant('Arbustos', 'Erinacea anthyllis', 'Erizo / Cojín de monja', [
    'Arbusto pulvinular en almohadilla hemisférica extremadamente espinosa, típico de alta montaña mediterránea caliza.',
    'Espinas verdes rígidas y espectaculares flores papilionáceas de color azul violáceo.',
  ]),
  plant('Arbustos', 'Fumana ericoides', 'Siete en rama / Hierba sillera', [
    'Pequeña mata leñosa de matorrales calizos con hojas lineares aciculares alternas sin estípulas (parecidas a las del brezo).',
    'Flores solitarias amarillo vivo de 5 pétalos fugaces sobre pedicelos largos.',
  ]),
  plant('Arbustos', 'Genista scorpius', 'Aliaga / Aulaga', [
    'Arbusto mediterráneo intrincado y muy espinoso con espinas laterales alternas rígidas y estriadas.',
    'Floración invernal-primaveral explosiva en racimos de flores amarillo intenso cubriendo las espinas.',
  ]),
  plant('Arbustos', 'Globularia alypum', 'Coronilla de fraile / Cebollada', [
    'Arbusto mediterráneo de hojas coriáceas espatuladas verde azuladas (a menudo con 3 dientecillos en el ápice).',
    'Capítulos florales globosos de color azul celeste intenso desde otoño hasta primavera.',
  ]),
  plant('Arbustos', 'Gypsophila struthium', 'Jaboncillo / Algepsó', [
    'Mata estrictamente gipsófila (indicadora de suelos de yeso) con hojas carnosas lineares en fascículos.',
    'Tallos altos rematados en cabezuelas globosas muy densas de florecillas blancas.',
  ]),
  plant('Arbustos', 'Hedera helix', 'Hiedra común', [
    'Liana leñosa siempreverde trepadora mediante raíces adventicias aéreas.',
    'Heterofilia marcada: hojas lobuladas (3–5 lóbulos) en ramas vegetativas y ovado-romboidales enteras en ramas fértiles; umbelas globosas de bayas negras.',
  ]),
  plant('Arbustos', 'Helianthemum cinereum', 'Perdiguera cenicienta', [
    'Pequeña mata mediterránea de hojas opuestas blanquecino-cenicientas densamente tomentosas.',
    'Racimos de pequeñas flores amarillo oro de 5 pétalos.',
  ]),
  plant('Arbustos', 'Helianthemum squamatum', 'Jarilla de escamas', [
    'Mata gipsófila inconfundible de suelos yesíferos ibéricos, con hojas opuestas carnositas cubiertas de escamas plateadas brillantes.',
    'Flores amarillas con mancha oscura basal agrupadas en cimas escorpioides.',
  ]),
  plant('Arbustos', 'Helianthemum syriacum', 'Romero macho / Jarilla blanca', [
    'Mata blanquecina calcícola y gipsófila con hojas estrechas opuestas de bordes revolutos y aspecto plateado.',
    'Cimas ramificadas de florecillas amarillas con cáliz cubierto de pelos estrellados.',
  ]),
  plant('Arbustos', 'Hibiscus rosa-sinensis', 'Hibisco / Rosa de China', [
    'Arbusto ornamental perennifolio de hojas ovadas dentadas verde oscuro lustroso.',
    'Flores grandes en trompeta abierta (rojas, rosas o amarillas) con larga columna estaminal sobresaliente coronada de anteras amarillas.',
  ]),
  plant('Arbustos', 'Jasminum fruticans', 'Jazmín silvestre / Jazmín amarillo', [
    'Arbusto mediterráneo de ramas verdes angulosas flexibles y hojas alternas trifoliadas verde oscuro.',
    'Flores tubulares amarillo vivo con 5 lóbulos abiertos y bayas globosas negro brillante.',
  ]),
  plant('Arbustos', 'Lavandula angustifolia', 'Espliego / Lavanda fina', [
    'Mata aromática de hojas lineares enteras grisáceas y espigas florales sin penacho terminal llamativo.',
    'Brácteas parduzcas romboidales y flores azul violáceo de intenso aroma fino.',
  ]),
  plant('Arbustos', 'Lavandula lanata', 'Alhucema lanuda', [
    'Lavanda endémica bética inconfundible por estar completamente cubierta de un denso tomento blanco lanoso.',
    'Largas espigas de flores violeta oscuro sobresaliendo sobre el follaje nevado.',
  ]),
  plant('Arbustos', 'Lavandula stoechas', 'Cantueso / Tomillo borriquero', [
    'Lavanda típica de suelos silíceos con espigas densas cuadrangulares coronadas por un penacho de grandes brácteas estériles púrpura-violáceas.',
    'Hojas lineares enteras grisáceas muy aromáticas.',
  ]),
  plant('Arbustos', 'Ligustrum japonicum', 'Aligustre del Japón', [
    'Arbusto o arbolillo ornamental siempreverde de hojas opuestas ovadas, gruesas, coriáceas y verde oscuro brillante.',
    'Panículas piramidales de flores blancas aromáticas y drupas ovoides azul negruzco.',
  ]),
  plant('Arbustos', 'Ligustrum vulgare', 'Aligustre común', [
    'Arbusto semicaducifolio de hojas opuestas lanceoladas y enteras (más finas y estrechas que L. japonicum).',
    'Panículas terminales de flores blancas tubulares y racimos de bayas negro brillante muy tóxicas.',
  ]),
  plant('Arbustos', 'Lonicera implexa', 'Madreselva mediterránea', [
    'Liana siempreverde muy común en encinares y coscojares; hojas opuestas coriáceas glaucas, las superiores soldadas por la base formando una copa alrededor del tallo.',
    'Flores tubulares largas bilabiadas crema-rosadas muy olorosas y bayas rojo anaranjado.',
  ]),
  plant('Arbustos', 'Lycium intricatum', 'Cambrón / Espino africano', [
    'Arbusto muy intrincado y espinoso de zonas costeras áridas del SE ibérico.',
    'Hojas pequeñas suculentas en fascículos, flores tubulares violáceas y bayas ovoides rojo anaranjado.',
  ]),
  plant('Arbustos', 'Ononis tridentata', 'Arnacho / Garbancillo de yeso', [
    'Arbusto gipsófilo ibérico muy característico de hojas carnosas trifoliadas glaucas con foliolos estrechos terminados en 3 dientecitos.',
    'Flores rosadas papilionáceas llamativas en verano.',
  ]),
  plant('Flora invasora', 'Opuntia ficus-indica', 'Chumbera / Nopal', [
    'Cactácea invasora arborescente formada por palas (cladodios) carnosas ovales verdes con areolas portadoras de gloquidios y espinas.',
    'Flores amarillas grandes en el borde superior de las palas y frutos (higos chumbos) espinosos anaranjados o rojizos.',
  ], ['Opuntia maxima']),
  plant('Arbustos', 'Osyris quadripartita', 'Bayón / Guardalobo', [
    'Arbusto hemiparásito mediterráneo siempreverde de ramas verdes estriadas y hojas alternas coriáceas lanceoladas.',
    'Flores diminutas amarillo verdosas y drupas globosas de color rojo anaranjado brillante.',
  ]),
  plant('Arbustos', 'Periploca angustifolia', 'Cornical / Cornicabra africana', [
    'Arbusto iberoafricano termófilo (costas áridas del SE) de ramas volubles y látex blanco.',
    'Hojas estrechas opuestas, flores estrelladas pardo-violáceas y frutos dobles en folículos divergentes en forma de «cuernos».',
  ], ['Periploca laevigata']),
  plant('Arbustos', 'Phillyrea angustifolia', 'Labiérnago de hoja estrecha', [
    'Arbusto esclerófilo mediterráneo de hojas opuestas muy estrechas (lineares-lanceoladas), coriáceas y generalmente enteras.',
    'Pequeñas drupas esféricas negro azuladas en las axilas foliares.',
  ]),
  plant('Arbustos', 'Phillyrea latifolia', 'Labiérnago negro / Aladierno falso', [
    'Arbusto o arbolillo mediterráneo de hojas OPuestas (diferencia clave frente a Rhamnus alaternus, alternas), ovado-lanceoladas y finamente aserradas.',
    'Drupas negras brillantes del tamaño de un guisante.',
  ]),
  plant('Arbustos', 'Prunus spinosa', 'Endrino / Arañón', [
    'Arbusto caducifolio muy espinoso de corteza negruzca y hojas pequeñas ovaladas aserradas.',
    'Floración blanca explosiva antes de la brotación y drupas globosas azul negruzco cubiertas de pruina cérea (endrinas).',
  ]),
  plant('Arbustos', 'Retama sphaerocarpa', 'Retama común / Retama amarilla', [
    'Arbusto retamoide de ramas largas flexibles, estriadas y verde grisáceas casi sin hojas.',
    'Racimos de diminutas flores amarillo oro y características legumbres esféricas indehiscentes del tamaño de un guisante.',
  ]),
  plant('Arbustos', 'Rhamnus lycioides', 'Espino negro / Escambrón', [
    'Arbusto mediterráneo intrincado y muy espinoso con hojas muy estrechas lineares-espatuladas en fascículos.',
    'Drupas pequeñas negras (o rojizas antes de madurar) muy comunes en coscojares valencianos.',
  ]),
  plant('Arbustos', 'Rhamnus oleoides', 'Espino prieto', [
    'Arbusto espinoso termófilo muy cercano a R. lycioides, con hojas ligeramente más anchas obovadas y nervación reticulada marcada en el envés.',
    'Pequeñas drupas ovoides oscuras.',
  ]),
  plant('Arbustos', 'Rhododendron ferrugineum', 'Rododendro alpino / Rosa de los Alpes', [
    'Arbusto siempreverde de alta montaña pirenaica con hojas coriáceas verde oscuro en el haz y envés cubierto de escamas pardo-herrumbre inconfundibles.',
    'Racimos terminales de vistosas flores acampanadas rosa fucsia intenso.',
  ]),
  plant('Flora invasora', 'Ricinus communis', 'Ricino / Higuera infernal', [
    'Arbusto invasor de zonas cálidas con grandes hojas palmeado-lobuladas peltadas (7–11 lóbulos dentados) a menudo rojizas.',
    'Cápsulas globosas cubiertas de púas blandas que contienen semillas jaspeadas muy tóxicas (ricina).',
  ]),
  plant('Arbustos', 'Rubia peregrina', 'Rubia silvestre / Raspalenguas', [
    'Planta trepadora siempreverde de tallos cuadrangulares muy ásperos y adherentes por aguijones retrorsos.',
    'Hojas coriáceas dispuestas en verticilos de 4–6 y bayas esféricas negro brillante.',
  ]),
  plant('Arbustos', 'Salvia lavandulifolia', 'Salvia de Aragón / Salvia fina', [
    'Mata aromática calcícola de hojas opuestas estrechas, gris plateadas, rugosas y de borde finamente crenado.',
    'Espigas de flores bilabiadas azul violáceo muy olorosas a alcanfor/salvia.',
  ]),
  plant('Arbustos', 'Salsola genistoides', 'Escobilla / Barrilla fina', [
    'Arbusto retamoide del SE semiárido de ramas finas verdes y hojas diminutas casi ausentes.',
    'Frutos rodeados de 5 alas membranosas rosadas o blanquecinas muy vistosas en otoño.',
  ]),
  plant('Arbustos', 'Salsola oppositifolia', 'Sosa fina / Sisallo', [
    'Arbusto halonitrófilo mediterráneo de hojas carnosas semicilíndricas estrictamente opuestas.',
    'Frutos con 5 grandes alas papiráceas translúcidas rosadas o amarillentas.',
  ]),
  plant('Arbustos', 'Salsola vermiculata', 'Sisallo / Caramillo', [
    'Mata grisácea muy ramificada de suelos salinos o nitrificados con hojas alternas muy pequeñas y pubescentes.',
    'Espigas densas con frutos provistos de 5 alas membranosas rosadas o pajizas.',
  ]),
  plant('Arbustos', 'Sambucus ebulus', 'Yezgo / Saúco menor', [
    'Planta herbácea alta (1–2 m) no leñosa muy parecida al saúco, con hojas pinnadas provistas de estípulas foliáceas.',
    'Corimbos planos de flores blancas con anteras rojizas y bayas negras erectas; olor fétido.',
  ]),
  plant('Arbustos', 'Sambucus nigra', 'Saúco común', [
    'Arbusto o arbolillo caducifolio de médula blanca esponjosa y hojas opuestas imparipinnadas de 5–7 foliolos aserrados.',
    'Grandes corimbos planos blanco crema muy fragantes y racimos colgantes de bayas negro brillante.',
  ]),
  plant('Arbustos', 'Sideritis incana', 'Rabo de gato / Zahareña blanca', [
    'Mata labiada calcícola blanquecino-plateada de hojas opuestas lineares tomentosas.',
    'Espigas interrumpidas de flores blanco-amarillentas o rosadas con brácteas dentadas.',
  ]),
  plant('Arbustos', 'Sideritis leucantha', 'Rabo de gato valenciano', [
    'Endemismo del SE ibérico y Comunitat Valenciana, mata aromática de hojas estrechas dentadas.',
    'Verticilastros densos de pequeñas flores blancas con cáliz campanulado y brácteas espinulosas.',
  ]),
  plant('Arbustos', 'Sideritis murgetana', 'Rabo de gato murciano', [
    'Mata labiada endémica del SE ibérico de tallos blanquecinos y hojas estrechas.',
    'Espigas de flores amarillo pálido con brácteas foliáceas espinulosas.',
  ]),
  plant('Arbustos', 'Spartium junceum', 'Retama de olor / Gayomba', [
    'Arbusto mediterráneo de tallos cilíndricos lisos, verdes y junciformes casi desprovistos de hojas.',
    'Racimos terminales de grandes flores amarillo vivo muy fragantes y legumbres planas alargadas negras al madurar.',
  ]),
  plant('Arbustos', 'Tamarix anglica', 'Taray inglés', [
    'Arbusto o arbolillo ribereño de hojas diminutas escuamiformes glaucas.',
    'Racimos primaverales de flores rosado pálido pentámeras (5 pétalos y 5 estambres).',
  ]),
  plant('Arbustos', 'Teucrium aureum', 'Zamarrilla amarilla', [
    'Pequeña mata aromática de montaña caliza con hojas opuestas crenadas de bordes revolutos.',
    'Cabezuelas globosas densamente cubiertas de pelos dorado-amarillentos y flores amarillas.',
  ]),
  plant('Arbustos', 'Teucrium polium', 'Zamarrilla blanca / Poleo de monte', [
    'Mata blanquecino-tomentosa muy común en romerales con hojas opuestas estrechas de margen crenado y revoluto.',
    'Glomérulos terminales compactos de flores blancas (o rosadas) con corola unilabiada.',
  ]),
  plant('Arbustos', 'Thymelaea hirsuta', 'Bolaga / Bufalaga marina', [
    'Arbusto litoral mediterráneo de ramas colgantes cubiertas por diminutas hojas escuamiformes imbricadas (verdes por fuera y blanco lanosas por dentro).',
    'Diminutas flores amarillo verdosas agrupadas en el ápice de las ramillas.',
  ]),
  plant('Arbustos', 'Thymus hyemalis', 'Tomillo de invierno', [
    'Tomillo termófilo del SE ibérico de floración invernal temprana.',
    'Hojas lineares muy revolutas y cabezuelas compactas de flores rosa púrpura con brácteas teñidas de morado.',
  ]),
  plant('Arbustos', 'Thymus membranaceus', 'Cantueso blanco / Mejorana silvestre', [
    'Tomillo endémico del SE ibérico inconfundible por sus grandes cabezuelas envueltas en anchas brácteas membranosas blanco crema.',
    'Flores blancas tubulares largas sobresaliendo entre las brácteas papiráceas.',
  ]),
  plant('Arbustos', 'Thymus moroderi', 'Cantueso alicantino', [
    'Tomillo endémico de Alicante y Murcia con espectaculares cabezuelas globosas de brácteas grandes morado-purpúreas.',
    'Aroma intenso y característico usado tradicionalmente en la elaboración del licor cantueso.',
  ]),
  plant('Arbustos', 'Thymus piperella', 'Pebrella', [
    'Tomillo endémico valenciano inconfundible por sus hojas opuestas PLANAS, ovaladas y brillantes (no enrolladas) con intenso aroma picante a pimienta.',
    'Flores rosado-purpúreas en inflorescencias laxas de verano-otoño.',
  ]),
  plant('Arbustos', 'Thymus richardii', 'Tomillo de Mallorca / de Valencia', [
    'Tomillo endémico de roquedos calizos (Mallorca, sierras valencianas y Bosnia) de porte postrado.',
    'Hojas planas ovadas pecioladas y cabezuelas de flores rosadas grandes.',
  ], ['Thymus richardii subsp. vigoi']),
  plant('Arbustos', 'Thymus serpylloides', 'Samarilla / Tomillo de Sierra Nevada', [
    'Tomillo rastrero de alta montaña bética formando céspedes aromáticos densos.',
    'Hojas estrechas ciliadas en la base y glomérulos compactos de flores rosadas o blanquecinas.',
  ], ['Thymus serpylloides subsp. gadorensis']),
  plant('Arbustos', 'Ulex parviflorus', 'Aulaga morisca / Argilaga', [
    'Arbusto mediterráneo sumamente espinoso con espinas ramificadas verde intenso que realizan la fotosíntesis.',
    'Floración invernal abundante con pequeñas flores amarillas de cáliz bilabiado peloso; omnipresente en matorrales valencianos.',
  ]),
  plant('Arbustos', 'Vella spinosa', 'Piorno de cruces', [
    'Arbusto pulvinular en almohadilla espinosa endémico de altas montañas calizas béticas.',
    'Espinas bifurcadas y flores crucíferas amarillas de 4 pétalos en cruz con nervios oscuros.',
  ]),
  plant('Arbustos', 'Viburnum lantana', 'Morrionera / Barbadejo', [
    'Arbusto caducifolio de hojas opuestas ovadas, rugosas, finamente dentadas y densamente tomentoso-blanquecinas por el envés.',
    'Corimbos de flores blancas y drupas aplanadas que pasan de rojo vivo a negro brillante.',
  ]),
  plant('Arbustos', 'Viburnum tinus', 'Durillo / Marfull', [
    'Arbusto siempreverde típico de encinares húmedos con hojas opuestas ovadas, coriáceas, enteras y verde oscuro.',
    'Corimbos invernales de capullos rosados y flores blancas seguidos de drupas ovoides azul metálico oscuro.',
  ]),
  plant('Flora invasora', 'Agave americana', 'Pita / Ágave', [
    'Gran roseta basal suculenta invasora de hojas enormes carnosas gris azuladas con gruesas espinas marginales y fuerte espina apical.',
    'Produce un único escapo floral gigantesco (hasta 8–10 m) en forma de candelabro antes de morir la roseta.',
  ]),
  plant('Flora invasora', 'Nicotiana glauca', 'Tabaco moruno / Gandul', [
    'Arbusto invasor de solares y ramblas con hojas alternas ovadas, lisas, glaucas (azuladas) y pecioladas.',
    'Racimos colgantes de flores tubulares estrechas de color amarillo limón.',
  ]),

  // =========================================================================
  // HERBÁCEAS, GRAMÍNEAS Y ORQUÍDEAS NUEVAS
  // =========================================================================
  plant('Herbáceas y trepadoras', 'Aegilops geniculata', 'Trigo silvestre / Rompesacos', [
    'Gramínea anual mediterránea de espiga corta ovoide y gruesa con glumas ventrudas rematadas en 3–4 aristas largas y rígidas abiertas en abanico.',
    'Al madurar la espiga entera se desprende de golpe como unidad dispersora.',
  ]),
  plant('Herbáceas y trepadoras', 'Ampelodesmos mauritanica', 'Carrizo / Càrritx', [
    'Gramínea perenne gigantesca en grandes macollas de hojas acintadas largas, rígidas, arqueadas y de bordes cortantes.',
    'Tallos florales altos (hasta 2–3 m) con grandes panículas plumosas colgantes pajizas; típica de sierras litorales valencianas y baleares.',
  ]),
  plant('Herbáceas y trepadoras', 'Anagallis arvensis', 'Murajes / Pimpinela escarlata', [
    'Pequeña hierba rastrera de tallo cuadrangular y hojas opuestas ovadas sentadas.',
    'Flores solitarias estrelladas de 5 pétalos de color rojo anaranjado intenso o azul cobalto que solo se abren con sol.',
  ]),
  plant('Herbáceas y trepadoras', 'Arenaria tetraquetra', 'Arenaria de montaña', [
    'Pequeña planta alpina pulvinular que forma cojines muy compactos sobre crestas calizas.',
    'Hojas diminutas rígidas imbricadas en 4 filas muy regulares (aspecto cuadrangular) y florecillas blancas.',
  ]),
  plant('Herbáceas y trepadoras', 'Astragalus hispanicus', 'Astrágalo hispánico', [
    'Pequeña leguminosa perenne endémica del SE ibérico de hojas imparipinnadas plateadas.',
    'Racimos densos de flores papilionáceas rosado-purpúreas.',
  ]),
  plant('Herbáceas y trepadoras', 'Avena fatua', 'Avena loca', [
    'Gramínea anual alta con panícula laxa piramidal de espiguillas grandes colgantes.',
    'Lemmas pilosas provistas de una larga arista dorsal geniculada (acodada) y retorcida en espiral.',
  ]),
  plant('Herbáceas y trepadoras', 'Brachypodium phoenicoides', 'Fenazo / Lastón', [
    'Gramínea perenne rizomatosa de hojas largas planas o enrolladas verde intenso formando céspedes densos.',
    'Espigas largas con espiguillas cilíndricas aplicadas al raquis provistas de aristas muy cortas.',
  ]),
  plant('Herbáceas y trepadoras', 'Brachypodium retusum', 'Lastón mediterráneo / Fenàs', [
    'Gramínea perenne fundamental de matorrales mediterráneos, con tallos finos ramificados y hojas cortas, rígidas, estrechas y algo punzantes dispuestas en dos filas.',
    'Pocas espiguillas (2–5) por inflorescencia formando una espiga corta.',
  ]),
  plant('Herbáceas y trepadoras', 'Caralluma europaea', 'Chumberillo de lobo', [
    'Planta suculenta cactiforme iberoafricana (costas áridas del SE) de tallos tetrágonos carnosos sin hojas.',
    'Flores estrelladas de 5 lóbulos bandeados transversalmente en púrpura y crema con olor fétido.',
  ], ['Apteranthes europaea']),
  plant('Herbáceas y trepadoras', 'Lepidium draba', 'Capellanes / Mastuerzo bárbaro', [
    'Crucífera perenne de hojas grisáceas abrazadoras al tallo.',
    'Corimbos muy densos y anchos de diminutas flores blancas que cubren cunetas en primavera y frutos acorazonados.',
  ], ['Cardaria draba']),
  plant('Herbáceas y trepadoras', 'Carrichtera annua', 'Cucharilla', [
    'Pequeña crucífera anual de zonas áridas mediterráneas con hojas profundamente pinnatisectas.',
    'Frutos inconfundibles formados por una parte inferior globosa erizada de pelos y un pico ancho aplanado en forma de cuchara.',
  ]),
  plant('Herbáceas y trepadoras', 'Centaurea aspera', 'Bracera / Escobilla áspera', [
    'Compuesta muy ramificada y áspera al tacto frecuente en cunetas y campos mediterráneos.',
    'Capítulos de flores rosado-purpúreas con brácteas involucrales terminadas en 3–5 espinitas cortas abiertas en palma.',
  ]),
  plant('Herbáceas y trepadoras', 'Cephalanthera rubra', 'Orquídea roja de bosque', [
    'Elegante orquídea silvestre de sotobosque con tallo esbelto y hojas lanceoladas acanaladas.',
    'Espiga laxa de grandes flores rosa fucsia intenso con labelo puntiagudo blanco-rosado recorrido por crestas amarillas.',
  ]),
  plant('Herbáceas y trepadoras', 'Convolvulus arvensis', 'Correhuela menor', [
    'Hierba rastrera o trepadora voluble con hojas alternas sagitadas (en punta de flecha).',
    'Flores acampanadas en embudo blancas o rosadas con cinco bandas longitudinales más oscuras.',
  ]),
  plant('Herbáceas y trepadoras', 'Diplotaxis erucoides', 'Rabaniza blanca / Oruga silvestre', [
    'Crucífera ruderal omnipresente en huertas y campos mediterráneos con floración casi todo el año.',
    'Flores blancas de 4 pétalos en cruz (a menudo teñidas de violeta al marchitarse) y silicuas lineares ascendentes.',
  ]),
  plant('Herbáceas y trepadoras', 'Elaeoselinum asclepium', 'Cañaheja / Zumillo', [
    'Umbelífera perenne mediterránea de hojas basales muy finamente divididas en segmentos filiformes.',
    'Grandes umbelas de flores amarillo vivo y frutos con 4 anchas alas laterales membranosas.',
  ]),
  plant('Herbáceas y trepadoras', 'Foeniculum vulgare', 'Hinojo', [
    'Umbelífera perenne alta (1–2 m) de tallos glaucos y hojas plumosas divididas en lacinias capilares con inconfundible olor dulce a anís.',
    'Grandes umbelas compuestas de flores amarillas sin brácteas involucrales.',
  ]),
  plant('Herbáceas y trepadoras', 'Herniaria fruticosa', 'Hierba turmera / Quebrantapiedras', [
    'Pequeña mata postrada leñosa en la base típica de yesos y suelos secos, con diminutas hojas opuestas carnosas.',
    'Glomérulos densos de florecillas verdosas minúsculas en las axilas.',
  ]),
  plant('Herbáceas y trepadoras', 'Hordeum murinum', 'Espiguilla / Cebadilla ratonera', [
    'Gramínea ruderal anual muy común de espigas densas cilíndricas verde claro cargadas de largas aristas ásperas.',
    'Al madurar la espiga se desarticula en tríos de espiguillas que se adhieren fácilmente a la ropa y pelaje.',
  ]),
  plant('Herbáceas y trepadoras', 'Inula viscosa', 'Olivarda', [
    'Mata robusta muy pegajosa y fuertemente olorosa, omnipresente en cunetas, ramblas y baldíos mediterráneos.',
    'Largas panículas piramidales de capítulos amarillo intenso en otoño; hojas lanceoladas glandulosas.',
  ], ['Dittrichia viscosa']),
  plant('Herbáceas y trepadoras', 'Limonium insigne', 'Siempreviva morada', [
    'Plumbaginácea endémica del SE ibérico de roseta basal de hojas espatuladas y tallos florales muy ramificados.',
    'Panículas densas de florecillas con cáliz papiráceo rosa-violáceo persistente.',
  ]),
  plant('Herbáceas y trepadoras', 'Lobularia maritima', 'Aliso de mar / Mastuerzo marítimo', [
    'Pequeña crucífera perenne tapizante de hojas estrechas grisáceas.',
    'Abundantes racimos compactos de diminutas flores blancas muy olorosas a miel durante casi todo el año.',
  ]),
  plant('Herbáceas y trepadoras', 'Malva parviflora', 'Malva de flor pequeña', [
    'Malvácea ruderal de hojas redondeadas lobuladas con margen crenado.',
    'Flores muy pequeñas blanco-rosadas (pétalos apenas más largos que el cáliz) y frutos en disco de mericarpos reticulados.',
  ]),
  plant('Herbáceas y trepadoras', 'Medicago sativa', 'Alfalfa', [
    'Leguminosa forrajera perenne de hojas trifoliadas con foliolos dentados en el ápice y mucrón central.',
    'Racimos densos de flores violeta-azulado y característica legumbre enrollada en espiral de 2–3 vueltas.',
  ]),
  plant('Herbáceas y trepadoras', 'Moricandia arvensis', 'Collejón / Berza arvense', [
    'Crucífera glauca de suelos margosos y taludes secos con hojas carnosas verde azuladas abrazadoras al tallo.',
    'Flores grandes de 4 pétalos en cruz de llamativo color lila-violáceo con venas oscuras.',
  ]),
  plant('Herbáceas y trepadoras', 'Moricandia foetida', 'Collejón fétido', [
    'Crucífera endémica de margas yesíferas áridas del SE ibérico (Almería-Murcia) con hojas enteras carnosas verde azulado.',
    'Flores violáceas pálidas venadas y olor penetrante al frotarla.',
  ]),
  plant('Herbáceas y trepadoras', 'Onobrychis stenorrhiza', 'Pipirigallo fino', [
    'Pequeña leguminosa perenne de matorrales secos del SE ibérico con hojas imparipinnadas plateadas.',
    'Racimos de flores rosadas estriadas de púrpura y legumbres cortas espinulosas.',
  ]),
  plant('Flora invasora', 'Oxalis pes-caprae', 'Vinagreta / Agrios', [
    'Hierba bulbosa invasora de huertos y cunetas mediterráneas con hojas trifoliadas acorazonadas («tréboles») a menudo moteadas de oscuro.',
    'Umbelas de flores amarillo limón brillante acampanadas que florecen masivamente en invierno-primavera.',
  ]),
  plant('Herbáceas y trepadoras', 'Pallenis spinosa', 'Ojo de buey espinoso / Estrellada', [
    'Compuesta mediterránea con capítulos amarillos rodeados por una estrella inconfundible de largas brácteas foliáceas terminadas en espina rígida.',
    'Tallos pubescentes ramificados dicotómicamente.',
  ]),
  plant('Herbáceas y trepadoras', 'Bituminaria bituminosa', 'Trébol hediondo / Higueruela', [
    'Leguminosa mediterránea de hojas trifoliadas con foliolos grandes enteros que desprenden fuerte olor a betún o asfalto al frotarlas.',
    'Cabezuelas globosas pedunculadas de flores azul violáceo.',
  ], ['Psoralea bituminosa']),
  plant('Herbáceas y trepadoras', 'Sisymbrium irio', 'Matacandil / Rabanillo', [
    'Crucífera anual ruderal de hojas profundamente pinnatífidas con lóbulo terminal grande.',
    'Pequeñas flores amarillo pálido y silicuas muy finas y largas cuyas frutas jóvenes sobrepasan las flores abiertas del ápice.',
  ]),
  plant('Herbáceas y trepadoras', 'Solanum nigrum', 'Hierba mora / Tomatillo del diablo', [
    'Solanácea ruderal de hojas ovadas ligeramente dentadas y pequeñas flores blancas estrelladas con cono amarillo de anteras.',
    'Racimos de bayas globosas verdes que maduran a negro brillante; tóxica.',
  ]),
  plant('Herbáceas y trepadoras', 'Sonchus tenerrimus', 'Cerraja fina / Lletsó', [
    'Compuesta ruderal mediterránea con látex blanco y hojas muy delicadas profundamente divididas en lóbulos estrechos con base estrangulada.',
    'Capítulos enteramente de lígulas amarillo vivo con base del involucro algodonosa blanca.',
  ], ['Sonchus terrenimus']),
];
