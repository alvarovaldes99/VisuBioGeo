import { Specimen } from '../types/visu';

const N = ['nuria'];

function inv(
  subcategoria: string,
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
    id: `n-ani-${slug}`,
    bloque: 'animal',
    nombreCientifico,
    nombreComun,
    subcategoria,
    rasgosClave,
    ...(sinonimos ? { sinonimos } : {}),
    apuntesIds: N,
  };
}

export const NURIA_MOLLUSCS: Specimen[] = [
  // 59 moluscos nuevos (ya existen: Mytilus galloprovincialis y Octopus vulgaris)
  inv('Moluscos', 'Acanthocardia aculeata', 'Berberecho espinoso', [
    'Bivalvo grande y muy abombado con ~20 costillas radiales prominentes erizadas de hileras de espinas agudas curvadas.',
    'Valvas gruesas pardo-cremosas de margen fuertemente festoneado.',
  ], ['Acanthocardium aculeata', 'Cardium aculeata']),
  inv('Moluscos', 'Alloteuthis subulata', 'Calamarín / Puntilla', [
    'Pequeño cefalópodo decápodo translúcido de cuerpo muy fino y estilizado.',
    'Aletas romboidales posteriores prolongadas en una larga cola afilada en punta.',
  ]),
  inv('Moluscos', 'Aporrhais pespelecani', 'Pie de pelícano', [
    'Gasterópodo marino inconfundible por su labio externo ampliamente expandido en 3–4 fuertes digitaciones palmeadas (pata de ave).',
    'Espira alta turriculada ornamentada con filas de tubérculos.',
  ]),
  inv('Moluscos', 'Aporrhais serresianus', 'Pie de pelícano fino', [
    'Pariente más delicado y profundo de A. pespelecani con digitaciones del labio externo mucho más largas, estrechas y espinosas (hasta 5 puntas).',
    'Concha más ligera y espira finamente nodulosa.',
  ]),
  inv('Moluscos', 'Arca noae', 'Arca de Noé', [
    'Bivalvo mediterráneo de concha alargada trapezoidal con charnela recta taxodonta (numerosos dientecillos iguales) y amplia área ligamentaria plana.',
    'Bandas pardas en zigzag y profunda abertura ventral para el biso.',
  ]),
  inv('Moluscos', 'Arca tetragona', 'Arca tetragonal', [
    'Bivalvo parecido a A. noae pero más corto, anguloso y con fuerte quilla posterior muy marcada.',
    'Charnela recta taxodonta y escultura reticulada de costillas finas.',
  ]),
  inv('Moluscos', 'Architectonica perspectiva', 'Caracol escalera', [
    'Gasterópodo marino de concha discoidal-cónica baja extraordinariamente geométrica con cordones espirales jaspeados de blanco y marrón.',
    'Amplio ombligo ventral profundo con borde finamente dentado en «escalera de caracol».',
  ]),
  inv('Moluscos', 'Bolma rugosa', 'Peonza rugosa / Ojo de Santa Lucía', [
    'Gasterópodo marino sólido y turbinado de vueltas rugosas con pliegues oblicuos y espinas en los ejemplares jóvenes.',
    'Famoso por su grueso opérculo calcáreo ovalado de brillante color naranja por fuera y blanco nacarado en espiral por dentro («ojo de Santa Lucía»).',
  ], ['Astraea rugosa']),
  inv('Moluscos', 'Bithynia tentaculata', 'Bitinia (caracol dulceacuícola)', [
    'Pequeño gasterópodo prosobranquio de aguas dulces de concha cónica ovalada lisa pardo-córnea.',
    'Provisto de opérculo calcáreo concéntrico que cierra completamente la abertura oval.',
  ]),
  inv('Moluscos', 'Bittium reticulatum', 'Bitio reticulado', [
    'Pequeñísimo gasterópodo marino (1–1,5 cm) muy abundante en praderas de algas y Posidonia.',
    'Concha muy alargada en torre estrecha de color pardo con escultura finamente reticulada en gránulos.',
  ]),
  inv('Moluscos', 'Bulla striata', 'Bulla estriada / Burbuja', [
    'Gasterópodo opistobranquio de concha ovalada enrollada y lisa sin espira saliente (espira hundida en el ápice).',
    'Abertura alargada a todo lo largo de la concha y coloración marmolada pardo-grisácea.',
  ]),
  inv('Moluscos', 'Callista chione', 'Almejón brillante / Chirla fina', [
    'Bivalvo grande y sólido de valvas ovaladas extraordinariamente lisas y brillantes como porcelana barnizada.',
    'Color castaño rosado con bandas radiales más oscuras y líneas concéntricas finas.',
  ]),
  inv('Moluscos', 'Calliostoma zizyphinum', 'Peonza pintada', [
    'Gasterópodo troquido de concha cónica perfecta de perfil recto y base plana.',
    'Color crema rosado con llamativas manchas rojizas en la periferia de cada vuelta y brillo nacarado interior.',
  ]),
  inv('Moluscos', 'Capulus ungaricus', 'Gorro frigio', [
    'Gasterópodo marino en forma de gorro cónico hueco con el ápice fuertemente curvado y enrollado hacia atrás.',
    'Interior liso rosado-blanquecino y exterior cubierto de finas estrías radiales y periostraco peloso.',
  ]),
  inv('Moluscos', 'Cerastoderma edule', 'Berberecho común', [
    'Bivalvo globoso redondeado y acorazonado de perfil lateral, con 22–28 costillas radiales escamosas.',
    'Color crema blanquecino con bordes internos fuertemente dentados.',
  ]),
  inv('Moluscos', 'Cerithium vulgatum', 'Ceritio común / Caracola de fango', [
    'Gasterópodo marino muy común de concha alta cónico-turriculada pardo grisácea moteada.',
    'Vueltas recorridas por una hilera central de tubérculos puntiagudos y canal sifonal anterior corto y curvado.',
  ]),
  inv('Moluscos', 'Charonia lampas', 'Caracola tritón / Bucio', [
    'Uno de los mayores gasterópodos del Mediterráneo (hasta 30–40 cm), de concha fusiforme pesada con vueltas nodulosas.',
    'Abertura amplia blanca con labio externo dentado de manchas pardas y diseño jaspeado crema y castaño.',
  ], ['Charonia nodifera']),
  inv('Moluscos', 'Aequipecten opercularis', 'Zamburiña / Volandeira', [
    'Bivalvo pectínido de valvas casi circulares, ambas ligeramente convexas, con ~20 costillas radiales y orejetas casi iguales.',
    'Gran variedad cromática (amarillo, naranja, rojizo, jaspeado).',
  ], ['Chlamys opercularis']),
  inv('Moluscos', 'Epitonium clathrus', 'Escalaria común', [
    'Gasterópodo inconfundible de concha turriculada blanca-crema recorrida axialmente por láminas salientes en espiral (varices) continuas de vuelta a vuelta.',
    'Abertura perfectamente circular con labio grueso reflejado.',
  ], ['Clathrus clathrus']),
  inv('Moluscos', 'Conus ventricosus', 'Cono mediterráneo', [
    'Único representante mediterráneo de los conos; concha bicónica sólida con espira corta y última vuelta muy larga.',
    'Abertura estrecha lineal de bordes paralelos y coloración pardo olivácea jaspeada de blanco.',
  ], ['Conus mediterraneus']),
  inv('Moluscos', 'Antalis vulgaris', 'Colmillo de mar', [
    'Escafópodo inconfundible de concha tubular calcárea ligeramente curvada en forma de pequeño colmillo de elefante.',
    'Abierta por ambos extremos, blanco crema con finísimas estrías longitudinales cerca del ápice.',
  ], ['Dentalium vulgare']),
  inv('Moluscos', 'Diodora italica', 'Lapa de agujero / Fisurélido', [
    'Gasterópodo en forma de gorro cónico parecido a una lapa pero inconfundible por presentar un orificio ovalado en el ápice (para la salida de agua).',
    'Superficie reticulada por costillas radiales y concéntricas.',
  ]),
  inv('Moluscos', 'Tonna galea', 'Tonel / Caracola tonel', [
    'Enorme gasterópodo globoso mediterráneo de concha sorprendentemente fina y ligera para su gran tamaño.',
    'Última vuelta inflada recorrida por anchas costillas espirales redondeadas planas de color ocre crema.',
  ], ['Dolium galea']),
  inv('Moluscos', 'Donax trunculus', 'Coquina / Tellina', [
    'Pequeño bivalvo litoral de playas arenosas de forma cuneiforme (en cuña muy asimétrica), truncada bruscamente por detrás.',
    'Superficie lisa brillante crema-olivácea e interior teñido de violeta.',
  ]),
  inv('Moluscos', 'Donax vittatus', 'Coquina rayada', [
    'Bivalvo cuneiforme ligeramente más simétrico y alargado que D. trunculus.',
    'Concha brillante con finas estrías radiales y frecuentes bandas radiales blanquecinas o violáceas.',
  ]),
  inv('Moluscos', 'Ensis ensis', 'Navaja curva', [
    'Bivalvo excavador extraordinariamente alargado y estrecho con bordes paralelos claramente ARQUEADOS en forma de sable.',
    'Abierto por ambos extremos, frágil y de color crema verdoso.',
  ]),
  inv('Moluscos', 'Ensis siliqua', 'Navaja recta / Longueirón', [
    'Gran navaja atlántica de valvas muy largas con márgenes dorsal y ventral completamente RECTOS y paralelos.',
    'Bandas parduzcas y violáceas bajo un periostraco brillante oliváceo.',
  ]),
  inv('Moluscos', 'Fusinus rostratus', 'Huso rostrado', [
    'Gasterópodo fusiforme de espira alta y un canal sifonal anterior extraordinariamente largo, recto y estrecho.',
    'Costillas axiales gruesas cruzadas por cordones espirales de tono ocre anaranjado.',
  ], ['Fusus rostratus']),
  inv('Moluscos', 'Steromphala cineraria', 'Gíbula cenicienta / Peonza gris', [
    'Pequeño troquido cónico-globoso gris claro finamente rayado en oblicuo de gris oscuro.',
    'Ombligo estrecho y profundo e interior nacarado.',
  ], ['Gibbula cineraria']),
  inv('Moluscos', 'Steromphala divaricata', 'Gíbula punteada', [
    'Troquido mediterráneo verdoso o amarillento con hileras espirales de puntitos rojo púrpura.',
    'Carece de ombligo abierto en los adultos y tiene espira cónica algo escalonada.',
  ], ['Gibbula divaricata']),
  inv('Moluscos', 'Steromphala umbilicalis', 'Gíbula de ombligo ancho', [
    'Troquido litoral de concha cónica deprimida verde grisácea con anchas bandas oblicuas púrpuras o rojizas.',
    'Inconfundible ombligo ventral amplio, profundo y perfectamente circular.',
  ], ['Gibbula umbilicalis']),
  inv('Moluscos', 'Glossus humanus', 'Corazón de buey', [
    'Bivalvo grande muy globoso con un perfil lateral inconfundible en forma de corazón.',
    'Umbos fuertemente enrollados hacia delante en espiral divergente y periostraco aterciopelado pardo oscuro.',
  ]),
  inv('Moluscos', 'Glycymeris glycymeris', 'Almendra de mar', [
    'Bivalvo pesado, grueso y de contorno casi circular simétrico.',
    'Charnela arqueada taxodonta de numerosos dientes iguales y manchas en zigzag castaño rojizo.',
  ]),
  inv('Moluscos', 'Haliotis tuberculata', 'Oreja de mar', [
    'Gasterópodo muy aplanado en forma de oreja con una fila curva de 5–7 orificios respiratorios abiertos junto al margen.',
    'Cara interna completamente tapizada de nácar irisado brillante.',
  ], ['Haliotis lamellosa']),
  inv('Moluscos', 'Janthina exigua', 'Caracol violeta', [
    'Gasterópodo pelágico oceánico que flota invertido suspendido de una balsa de burbujas mucosas.',
    'Concha extraordinariamente fina, frágil y de inconfundible color violeta intenso.',
  ]),
  inv('Moluscos', 'Lambis sp.', 'Caracola araña (Lambis)', [
    'Gran gasterópodo estrombido tropical de concha pesada y labio externo expandido en 6–7 largas espinas curvas en forma de dedos de araña.',
    'Abertura alargada brillante de tonos rosados, anaranjados o púrpura.',
  ]),
  inv('Moluscos', 'Lepidochitona cinerea', 'Quitón gris / Cucaracha de mar', [
    'Poliplacóforo ovalado aplanado inconfundible por su concha dorsal articulada en 8 placas calcáreas imbricadas rodeadas de un cinturón carnoso.',
    'Se adhiere fuertemente a rocas intermareales y se enrolla en bola al desprenderse.',
  ], ['Lepidochitona cinereus']),
  inv('Moluscos', 'Lithophaga lithophaga', 'Dátil de mar', [
    'Bivalvo mitílido perforador de rocas calizas marinas (especie estrictamente protegida).',
    'Concha perfectamente cilíndrica, alargada, lisa y de color pardo castaño brillante idéntica a un dátil.',
  ]),
  inv('Moluscos', 'Littorina littorea', 'Bígaro común', [
    'Gasterópodo litoral sólido de concha cónica redondeada gris oscura o negruzca con finas estrías espirales.',
    'Abertura redondeada con labio blanco interior y opérculo córneo pardo.',
  ]),
  inv('Moluscos', 'Luria lurida', 'Porcelana mediterránea / Cauri', [
    'Cipreido mediterráneo de concha ovoide extraordinariamente lisa y brillante como porcelana pardo grisácea.',
    'Abertura ventral estrecha lineal finamente dentada a ambos lados y manchas negras en ambos extremos.',
  ]),
  inv('Moluscos', 'Mactra stultorum', 'Almeja lisa / Mactra', [
    'Bivalvo frágil, ovalado-triangular y muy abombado de color crema o lila pálido con característicos radios blancos.',
    'Ligamento interno alojado en una foseta triangular (condróforo) bajo el umbo.',
  ], ['Mactra corallina']),
  inv('Moluscos', 'Bolinus brandaris', 'Cañadilla', [
    'Gasterópodo murícido mediterráneo inconfundible por sus largas espinas dispuestas en hileras sobre una vuelta globosa y su larguísimo canal sifonal recto.',
    'Abertura lisa de color amarillo anaranjado brillante; históricamente usado para obtener tinta púrpura.',
  ], ['Murex brandaris']),
  inv('Moluscos', 'Mytilus edulis', 'Mejillón atlántico', [
    'Bivalvo bisado negro azulado de forma triangular-alargada muy parecido a M. galloprovincialis.',
    'Perfil dorsal menos anguloso, umbo algo menos puntiagudo y borde del manto pardo amarillento (no violáceo).',
  ]),
  inv('Moluscos', 'Ocenebra erinaceus', 'Corneta / Busano de roca', [
    'Murícido sólido con gruesas costillas axiales frondosas (varices) cruzadas por cordones espirales escamosos.',
    'Canal sifonal anterior cerrado en tubo en los adultos.',
  ], ['Ocenebra erinacea']),
  inv('Moluscos', 'Phorcus lineatus', 'Caracolillo rayado / Peonza rayada', [
    'Troquido intermareal sólido de concha cónica gris verdosa densamente decorada con finas rayitas en zigzag púrpuras o negras.',
    'Diente característico en la base de la columela nacarada y sin ombligo abierto.',
  ], ['Osilinus lineatus']),
  inv('Moluscos', 'Ostrea edulis', 'Ostra plana europea', [
    'Bivalvo de valvas muy desiguales: la inferior cóncava cementada al sustrato y la superior plana y escamosa.',
    'Contorno irregular redondeado gris parduzco e interior blanco nacarado con una sola impresión muscular.',
  ]),
  inv('Moluscos', 'Patella caerulea', 'Lapa mediterránea', [
    'Gasterópodo intermareal de concha cónica baja y contorno poligonal irregular con costillas radiales finas.',
    'Interior inconfundible de brillo azulado iridiscente nacarado.',
  ]),
  inv('Moluscos', 'Pecten jacobaeus', 'Vieira mediterránea / Concha de peregrino', [
    'Gran pectínido emblemático fuertemente inequivalvo: valva inferior muy convexa blanca y valva superior plana pardo rojiza.',
    '14–16 costillas radiales muy marcadas de sección cuadrada y orejetas grandes simétricas.',
  ]),
  inv('Moluscos', 'Pholas dactylus', 'Dátil blanco / Barrena de mar', [
    'Bivalvo perforador de rocas blandas y madera de concha blanca alargada, fina y frágil abierta en los extremos.',
    'Extremo anterior cubierto de filas de dientecillos en forma de lima raspadora.',
  ]),
  inv('Moluscos', 'Atrina fragilis', 'Pinna frágil / Jamón de mar', [
    'Gran bivalvo triangular en abanico muy fino, translúcido y quebradizo de color pardo córneo.',
    'Sin las hileras densas de escamas tubulares de P. nobilis y con impresión muscular posterior única.',
  ], ['Pinna fragilis']),
  inv('Moluscos', 'Pinna nobilis', 'Nacra mediterránea', [
    'El mayor bivalvo endémico del Mediterráneo (hasta 1 m), en peligro crítico de extinción, que vive clavado verticalmente en praderas de Posidonia.',
    'Concha triangular en abanico con interior intensamente nacarado y exterior erizado de escamas tubulares en ejemplares jóvenes.',
  ]),
  inv('Moluscos', 'Sepiola atlantica', 'Sepiola / Choquito / Globito', [
    'Minúsculo cefalópodo decápodo (3–5 cm) de manto corto y redondeado con dos aletas laterales pequeñas en forma de «orejas» circulares.',
    'Se entierra en la arena durante el día y carece de hueso calcáreo grueso (concha interna reducida).',
  ]),
  inv('Moluscos', 'Solen marginatus', 'Muergo / Navaja de surco', [
    'Navaja recta fácilmente diferenciable de Ensis por un profundo surco vertical junto al borde anterior (como un ribete).',
    'Valvas rectas paralelas de color amarillento-anaranjado y un solo diente cardinal en cada valva.',
  ]),
  inv('Moluscos', 'Spondylus gaederopus', 'Ostra espinosa', [
    'Bivalvo mediterráneo cementado a rocas por su valva inferior blanca, con valva superior violeta-rojiza erizada de largas espinas aplanadas.',
    'Charnela isodonta robusta con dos fuertes dientes encajados en fosetas (no se separan sin romper).',
  ]),
  inv('Moluscos', 'Peronaea planata', 'Telina plana', [
    'Bivalvo muy comprimido y ovalado de valvas finas, lisas y brillantes de color crema rosado a melocotón.',
    'Extremo posterior ligeramente apuntado y torcido hacia un lado.',
  ], ['Tellina planata']),
  inv('Moluscos', 'Macomangulus tenuis', 'Telina fina', [
    'Pequeño bivalvo litoral muy delgado, plano y brillante de delicados tonos rosa, amarillo o blanco en bandas concéntricas.',
    'Contorno ovalado-triangular con extremo posterior estrechado.',
  ], ['Tellina tenuis']),
  inv('Moluscos', 'Stramonita haemastoma', 'Púrpura de boca roja', [
    'Murícido sólido ovalado de espira corta con filas de nódulos romos gris parduzcos.',
    'Rasgo diagnóstico inconfundible: abertura amplia de color naranja-salmón brillante con el labio interno finamente estriado.',
  ], ['Thais haemastoma']),
  inv('Moluscos', 'Hexaplex trunculus', 'Busano / Cañadilla truncada', [
    'Murícido mediterráneo robusto de concha bandeada en pardo y crema con varices frondosas y espinas cortas.',
    'Canal sifonal corto, ancho y curvado (diferencia clave frente al largo canal recto de Bolinus brandaris).',
  ], ['Trunculariopsis trunculus']),
  inv('Moluscos', 'Turritella communis', 'Turritela común / Tornillo de mar', [
    'Gasterópodo inconfundible de concha extremadamente alargada y cónica en forma de tornillo o aguja (15–20 vueltas).',
    'Cordones espirales finos en tonos pardos o rosados y pequeña abertura redondeada.',
  ]),
  inv('Moluscos', 'Venus verrucosa', 'Escupiña grabada', [
    'Bivalvo grueso, pesado y muy globoso de contorno redondeado.',
    'Escultura inconfundible de gruesas costillas concéntricas que se vuelven marcadamente verrugosas y nodulosas en los extremos.',
  ]),
];

export const NURIA_ECHINODERMS: Specimen[] = [
  // 19 equinodermos nuevos (ya existen: Paracentrotus lividus y Echinaster sepositus)
  inv('Equinodermos', 'Asterias rubens', 'Estrella de mar común atlántica', [
    'Asteroideo de 5 brazos robustos y apuntados de color naranja, amarillento o violáceo.',
    'Dorso cubierto de pequeñas espinas blanquecinas dispuestas en una línea central nítida a lo largo de cada brazo.',
  ]),
  inv('Equinodermos', 'Asterina gibbosa', 'Estrella de capitán', [
    'Pequeña estrella de mar pentagonal (4–6 cm) con 5 brazos muy cortos, anchos y redondeados en estrella rechoncha.',
    'Cuerpo abombado de tonos verde oliva, pardos o anaranjados frecuentes bajo piedras costeras.',
  ]),
  inv('Equinodermos', 'Astropecten aranciacus', 'Estrella peine naranja', [
    'Gran estrella mediterránea de fondos arenosos (hasta 50 cm) con 5 brazos largos y planos de color rojo anaranjado vivo.',
    'Bordes de los brazos flanqueados por grandes placas marginales con largas espinas en forma de peine.',
  ], ['Astropecten auranciacus']),
  inv('Equinodermos', 'Ceramaster placenta', 'Estrella galleta', [
    'Estrella de profundidad mediterránea de contorno marcadamente pentagonal casi plano (brazos apenas sobresalientes).',
    'Borde delineado por grandes placas marginales rectangulares lisas de color naranja rosado.',
  ]),
  inv('Equinodermos', 'Cidaris cidaris', 'Erizo lápiz / Tabaquera', [
    'Equinoideo regular de profundidad inconfundible por sus púas primarias extraordinariamente largas, gruesas y cilíndricas (como lápices) muy espaciadas.',
    'Caparazón grisáceo con grandes tubérculos primarios rodeados de púas secundarias cortas.',
  ]),
  inv('Equinodermos', 'Crossaster papposus', 'Estrella sol', [
    'Espectacular estrella de mar atlántica con 8 a 14 brazos (habitualmente 10–12) en forma de sol.',
    'Coloración concéntrica en anillos rojos, blancos y rosados cubierta de pequeños penachos de espinas (paxilas).',
  ]),
  inv('Equinodermos', 'Trachythyone elongata', 'Holoturia alargada', [
    'Pequeño pepino de mar bentónico de cuerpo curvado en «U» ahusado hacia la cola.',
    'Pies ambulacrales dispuestos en cinco filas claras y corona de 10 tentáculos ramificados anteriores.',
  ], ['Cucumaria elongata']),
  inv('Equinodermos', 'Echinocardium cordatum', 'Erizo irregular acorazonado / Patata de mar', [
    'Equinoideo irregular excavador de simetría bilateral y contorno acorazonado con profundo surco anterior.',
    'Caparazón frágil cubierto de finas púas sedosas amarillentas dirigidas hacia atrás.',
  ]),
  inv('Equinodermos', 'Echinus esculentus', 'Erizo atlántico comestible', [
    'Gran erizo regular globoso (hasta 15 cm) de color rosa rojizo o púrpura con púas cortas, densas y de punta violácea.',
    'Simetría pentarradial estricta y caparazón alto casi esférico.',
  ]),
  inv('Equinodermos', 'Holothuria forskali', 'Holoturia negra / Espardeña algodonosa', [
    'Pepino de mar cilíndrico pardo negruzco salpicado de papilas cónicas de punta blanca.',
    'Al sentirse amenazada expulsa largos filamentos blancos sumamente pegajosos (túbulos de Cuvier).',
  ]),
  inv('Equinodermos', 'Marthasterias glacialis', 'Estrella de mar espinosa', [
    'La mayor estrella de mar del Mediterráneo y Atlántico europeo (hasta 70 cm), con 5 brazos largos y robustos.',
    'Tres filas longitudinales de gruesas espinas cónicas rodeadas en su base por coronas acolchadas de pedicelarios.',
  ]),
  inv('Equinodermos', 'Ophiocomina nigra', 'Ofiura negra', [
    'Ofiuroideo de disco central pentagonal bien diferenciado (2,5 cm) y 5 brazos muy largos y flexibles.',
    'Color negro carbón o pardo oscuro con hileras de finas espinas laterales a lo largo de los brazos.',
  ]),
  inv('Equinodermos', 'Ophioderma longicauda', 'Ofiura lisa mediterránea', [
    'Gran ofiura mediterránea (hasta 25 cm) de disco pentagonal pardo oscuro o rojizo.',
    'Brazos largos de aspecto liso con espinas muy cortas y aplicadas al brazo (diferencia frente a Ophiothrix).',
  ]),
  inv('Equinodermos', 'Ophiothrix fragilis', 'Ofiura peluda / frágil', [
    'Ofiura sumamente variable en colorido con disco y 5 brazos densamente erizados de largas espinas vítreas translúcidas (aspecto plumoso o peludo).',
    'Brazos extremadamente quebradizos (autotomía fácil).',
  ]),
  inv('Equinodermos', 'Ophiura ophiura', 'Ofiura de arena', [
    'Ofiura de fondos arenosos de color pardo anaranjado o arenoso con disco plano escamoso y 5 brazos rígidos ahusados.',
    'Escamas en peine en la base de los brazos y espinas laterales muy cortas.',
  ], ['Ophiura texturata']),
  inv('Equinodermos', 'Porania pulvillus', 'Estrella almohadilla', [
    'Estrella de mar gruesa, carnosa y abombada con 5 brazos cortos y piel lisa brillante de color rojo vivo con manchas crema.',
    'Aspecto liso y resbaladizo desprovisto de espinas dorsales visibles.',
  ]),
  inv('Equinodermos', 'Solaster endeca', 'Estrella sol púrpura', [
    'Estrella de mar atlántica con 7 a 13 brazos (normalmente 9–10) relativamente gruesos.',
    'Dorso de tono púrpura rojizo a anaranjado de textura fina sin los anillos contrastados de Crossaster.',
  ]),
  inv('Equinodermos', 'Spatangus purpureus', 'Erizo irregular púrpura', [
    'Gran erizo irregular acorazonado de espectacular color violeta-púrpura intenso.',
    'Presenta púas finas cortas junto a largas púas dorsales curvadas hacia atrás.',
  ]),
  inv('Equinodermos', 'Thyone fusus', 'Holoturia fusiforme', [
    'Pequeño pepino de mar rechoncho de piel blanda blanca-rosada con pies ambulacrales repartidos por todo el cuerpo.',
    'Corona de 10 tentáculos muy ramificados (2 ventrales más pequeños).',
  ]),
];

export const NURIA_CRUSTACEANS: Specimen[] = [
  // 34 crustáceos nuevos (Glomeris marginata ya está en Miriápodos y Limulus polyphemus en Quelicerados)
  inv('Crustáceos', 'Acanthonyx lunulatus', 'Cangrejo de las algas', [
    'Pequeño cangrejo májido costero con caparazón cuadrangular liso provisto de tres dientes laterales y frente en «V».',
    'Color verde oliva o pardo perfectamente mimetizado entre algas pardas y verdes.',
  ]),
  inv('Crustáceos', 'Austropotamobius pallipes', 'Cangrejo de río autóctono', [
    'Cangrejo de río ibérico de color pardo verdoso (nunca rojo vivo), con pinzas robustas granuladas de cara inferior blanquecina.',
    'Caparazón liso con una fila de pequeñas espinas detrás del surco cervical y bordes del rostro convergentes.',
  ]),
  inv('Crustáceos', 'Semibalanus balanoides', 'Bellota de mar', [
    'Crustáceo cirrípedo sésil desprovisto de pedúnculo que forma costras blanquecinas sobre rocas intermareales.',
    'Caparazón cónico truncado de 6 placas calcáreas con abertura superior cerrada por placas móviles por donde asoman los cirros filtradores.',
  ], ['Balanus balanoides']),
  inv('Crustáceos', 'Calappa granulata', 'Cangrejo real / Castañeta', [
    'Cangrejo mediterráneo inconfundible por su caparazón muy abombado amarillo-rosado moteado de rojo carmín.',
    'Enormes pinzas aplanadas en forma de cresta que encajan herméticamente delante de la cara como un escudo.',
  ]),
  inv('Crustáceos', 'Cancer pagurus', 'Buey de mar', [
    'Gran cangrejo atlántico de caparazón ovalado muy ancho pardo rojizo con borde anterior festoneado («borde de empanada»).',
    'Pinzas sumamente macizas y pesadas con los dedos terminados en color negro azabache.',
  ]),
  inv('Crustáceos', 'Carcinus aestuarii', 'Cangrejo verde mediterráneo', [
    'Cangrejo muy común en lagunas y costas mediterráneas con caparazón hexagonal verde oscuro o pardo provisto de 5 dientes agudos a cada lado.',
    'Frente con 3 lóbulos redondeados y patas marchadoras puntiagudas (sin paleta natatoria ancha).',
  ], ['Carcinus mediterraneus']),
  inv('Crustáceos', 'Clibanarius erythropus', 'Cangrejo ermitaño de patas rojas', [
    'Pequeño ermitaño intermareal alojado en conchas vacías de gasterópodos, con ambas pinzas del mismo tamaño.',
    'Patas de color rojo oscuro o pardo rojizo con puntitos blancos y antenas rojo intenso.',
  ]),
  inv('Crustáceos', 'Crangon crangon', 'Quisquilla gris / Camarón de arena', [
    'Pequeño decápodo nadador de cuerpo ligeramente deprimido y color gris arenoso moteado muy críptico.',
    'Rostro muy corto y primer par de patas terminado en subquela (uña plegable).',
  ]),
  inv('Crustáceos', 'Eriphia verrucosa', 'Cangrejo moruno / Cangrejo peludo', [
    'Robusto cangrejo de rocas intermareales mediterráneas de color pardo verdoso jaspeado y ojos rojo intenso.',
    'Pinzas desiguales muy potentes cubiertas de tubérculos gruesos y patas provistas de pelos rígidos.',
  ]),
  inv('Crustáceos', 'Galathea squamifera', 'Galatea / Falso bogavante', [
    'Anomuro costero de aspecto intermedio entre cangrejo y cigala, con abdomen plegado parcialmente bajo el cuerpo y abanico caudal.',
    'Caparazón cubierto de estrías transversales escamosas, pinzas largas aplanadas y color pardo verdoso oscuro.',
  ]),
  inv('Crustáceos', 'Gnathophyllum elegans', 'Gamba arlequín mediterránea', [
    'Pequeña gamba costera inconfundible por su cuerpo rechoncho pardo oscuro densamente salpicado de puntitos amarillo oro.',
    'Rostro corto y patas y antenas de tonos azules y amarillos.',
  ]),
  inv('Crustáceos', 'Homarus gammarus', 'Bogavante europeo', [
    'Gran macruro reptante de intenso color azul oscuro violáceo moteado de amarillo claro.',
    'Enormes pinzas asimétricas: una maciza trituradora y otra más estrecha cortadora.',
  ], ['Homarus vulgaris']),
  inv('Crustáceos', 'Hyas araneus', 'Cangrejo araña atlántico', [
    'Cangrejo májido de caparazón piriforme (en forma de pera estrechado hacia delante) y rostro bífido.',
    'Patas largas y delgadas; suele camuflarse pegando algas e hidrozoos sobre su caparazón.',
  ]),
  inv('Crustáceos', 'Ilia nucleus', 'Cangrejo guisante / Cangrejo pelota', [
    'Pequeño cangrejo mediterráneo de caparazón perfectamente esférico (globoso) pardo grisáceo con 4 puntitas posteriores.',
    'Pinzas sorprendentemente largas, finas y delicadas.',
  ]),
  inv('Crustáceos', 'Lepas anatifera', 'Anatifa / Falso percebe', [
    'Cirrípedo pelágico que crece fijado a maderas y objetos flotantes mediante un pedúnculo carnoso largo y liso.',
    'Capítulo blanco azulado formado por 5 placas calcáreas lisas (diferencia clave frente al percebe, con numerosas escamas).',
  ]),
  inv('Crustáceos', 'Porcellio scaber', 'Cochinilla de la humedad', [
    'Crustáceo isópodo estrictamente terrestre de cuerpo ovalado aplanado gris pizarra con 7 pares de patas marchadoras iguales.',
    'A diferencia de Armadillidium o Glomeris, NO se enrolla completamente en bola y muestra urópodos puntiagudos traseros.',
  ], ['Ligia oceanica']),
  inv('Crustáceos', 'Maja crispata', 'Centolla pequeña / Cangrejo araña', [
    'Pequeño májido mediterráneo de caparazón triangular espinoso casi siempre densamente cubierto de algas que el animal planta para camuflarse.',
    'Rostro con dos cuernos divergentes y patas largas.',
  ]),
  inv('Crustáceos', 'Maja squinado', 'Centollo europeo', [
    'Gran cangrejo májido de caparazón ovalado abombado rojo anaranjado cubierto de fuertes espinas y tubérculos.',
    'Dos cuernos frontales prominentes y patas largas y peludas.',
  ]),
  inv('Crustáceos', 'Munida rugosa', 'Sastre / Galatea roja', [
    'Anomuro de profundidad pardo rojizo con estrías transversales en el caparazón y abdomen replegado.',
    'Inconfundible por su rostro formado por una larga espina central flanqueada por dos espinas supraoculares y pinzas larguísimas y finas.',
  ]),
  inv('Crustáceos', 'Nephrops norvegicus', 'Cigala', [
    'Decápodo macruro de cuerpo estilizado rosa anaranjado pálido y ojos grandes negros reniformes.',
    'Pinzas muy largas, estrechas, prismáticas y recorridas por crestas espinosas.',
  ]),
  inv('Crustáceos', 'Pachygrapsus marmoratus', 'Cangrejo corredor / Mulata', [
    'Cangrejo muy ágil y abundante en rocas intermareales mediterráneas, de caparazón cuadrangular plano con tres dientes laterales.',
    'Diseño marmolado en bandas sinuosas verde oscuro, negro y amarillo.',
  ]),
  inv('Crustáceos', 'Pagurus alatus', 'Ermitaño alado', [
    'Cangrejo ermitaño de fondos fangosos con pinza derecha mucho mayor que la izquierda.',
    'Pinza derecha ovalada con tres marcadas quillas longitudinales y superficie granulosa rojiza.',
  ]),
  inv('Crustáceos', 'Palaemon elegans', 'Camarón de roca / Quisquilla', [
    'Pequeña gamba translúcida muy común en charcas intermareales, recorrida por líneas oblicuas pardo oscuras.',
    'Patas anilladas en azul y amarillo brillante y rostro largo aserrado.',
  ]),
  inv('Crustáceos', 'Palaemon serratus', 'Quisquilla común / Camarón', [
    'Camarón más grande que P. elegans, translúcido gris rosado con finas rayas oscuras.',
    'Inconfundible rostro muy largo, curvado hacia arriba, con punta bífida y tramo anterior sin dientes dorsales.',
  ]),
  inv('Crustáceos', 'Palinurus elephas', 'Langosta europea', [
    'Gran crustáceo macruro pardo rojizo con dos antenas gruesas, espinosas y más largas que todo el cuerpo.',
    'CARECEN de pinzas grandes en el primer par de patas (diferencia clave frente al bogavante) y presentan manchas amarillas en el abdomen.',
  ], ['Palinurus vulgaris']),
  inv('Crustáceos', 'Parapenaeus longirostris', 'Gamba blanca', [
    'Decápodo peneido de cuerpo rosado-anaranjado pálido casi translúcido.',
    'Rostro largo, fino y ligeramente ondulado con dientes solo en el borde superior y sutura longitudinal nítida a lo largo del caparazón.',
  ]),
  inv('Crustáceos', 'Penaeus kerathurus', 'Langostino mediterráneo', [
    'Gran peneido de cuerpo robusto crema-rosado atravesado por inconfundibles bandas transversales pardo rojizas.',
    'Abanico caudal con los extremos teñidos de azul eléctrico y rojo.',
  ]),
  inv('Crustáceos', 'Inachus phalangium', 'Cangrejo araña de las anémonas', [
    'Pequeño májido mediterráneo de caparazón triangular tuberculado y patas extraordinariamente largas y finas.',
    'Frecuentemente asociado a la anémona Anemonia viridis.',
  ], ['Piromaia tuberculata']),
  inv('Crustáceos', 'Pisa armata', 'Cangrejo araña picudo', [
    'Májido de caparazón piriforme alargado cubierto de una corta pilosidad parda (a menudo recubierto de esponjas).',
    'Dos cuernos rostrales largos y fuerte tubérculo en la zona intestinal.',
  ]),
  inv('Crustáceos', 'Pollicipes pollicipes', 'Percebe', [
    'Cirrípedo pedunculado de rocas batidas por el oleaje atlántico, formando piñas compactas.',
    'Uña superior triangular compuesta por numerosas placas calcáreas grisáceas sobre un pedúnculo carnoso oscuro cubierto de pequeñas escamitas.',
  ], ['Pollicipes cornucopia']),
  inv('Crustáceos', 'Porcellana platycheles', 'Cangrejo de porcelana peludo', [
    'Pequeño anomuro muy aplanado (solo 3 pares de patas marchadoras visibles, el 5.º muy reducido) que vive bajo piedras intermareales.',
    'Enormes pinzas aplanadas y márgenes cubiertos de largos flecos de pelos que retienen sedimento.',
  ]),
  inv('Crustáceos', 'Scyllarus arctus', 'Santiaguiño / Cigarra de mar pequeña', [
    'Crustáceo reptante aplanado sin pinzas grandes, inconfundible por sus segundas antenas transformadas en anchas placas planas lobuladas como palas.',
    'Caparazón escamoso pardo oscuro con relieves rojizos en el abdomen.',
  ]),
  inv('Crustáceos', 'Scyllarides latus', 'Cigarra de mar grande / Langosta canaria', [
    'Gran escilárido mediterráneo y atlántico (hasta 40 cm) de cuerpo masivo pardo rojizo y sin pinzas.',
    'Antenas anteriores modificadas en enormes placas anchas ovaladas de bordes lisos (sin dientes profundos como el santiaguiño).',
  ]),
  inv('Crustáceos', 'Squilla mantis', 'Galera', [
    'Crustáceo estomatópodo alargado blanco-rosado inconfundible por su segundo par de apéndices torácicos enormes y plegables en forma de patas raptorias de mantis.',
    'Dos grandes ocelos pardo-negros rodeados de blanco en el telson (cola).',
  ]),
  inv('Crustáceos', 'Eualus cranchii', 'Camarón de Cranch', [
    'Pequeño camarón bentónico costero de coloración variable moteada de pardo y verde.',
    'Rostro corto con 3–4 dientes superiores y punta frecuentemente bífida.',
  ], ['Thoralus cranchii']),
  inv('Crustáceos', 'Xantho poressa', 'Cangrejo de roca / Cangrejo de pinzas negras', [
    'Pequeño cangrejo muy abundante bajo piedras del litoral mediterráneo, de caparazón ovalado ancho liso y tonos pardos o jaspeados.',
    'Pinzas desiguales gruesas con dedos de color negro o pardo oscuro y patas sin flecos densos.',
  ], ['Xantho pilipes']),
  inv('Crustáceos', 'Xantho hydrophilus', 'Cangrejo de pinzas negras', [
    'Cangrejo costero muy próximo a X. poressa, con superficie dorsal más rugosa y surcada anteriormente.',
    'Pinzas robustas terminadas en dedos negros y bordes superiores de las patas pelosos.',
  ], ['Xantho rivulosus']),
];

export const NURIA_INSECTS: Specimen[] = [
  // 19 insectos nuevos (los otros 44 del PDF ya existen en el catálogo y se etiquetan con 'nuria')
  inv('Insectos · Otros órdenes', 'Bacillus rossius', 'Insecto palo mediterráneo', [
    'Fásmido áptero extraordinariamente alargado y delgado con mimetismo perfecto de ramita verde o parda.',
    'Antenas muy cortas (diferencia clave frente a otros fásmidos) y patas finísimas que estira hacia delante al quedarse inmóvil.',
  ], ['Bacillus rossii']),
  inv('Insectos · Otros órdenes', 'Blattella germanica', 'Cucaracha rubia / alemana', [
    'Pequeña cucaracha doméstica (1–1,5 cm) de color pardo amarillento claro y alas completas.',
    'Rasgo diagnóstico inconfundible: dos nítidas franjas longitudinales negras paralelas sobre el pronoto.',
  ]),
  inv('Insectos · Coleópteros', 'Brachinus crepitans', 'Escarabajo escopetero / bombardero', [
    'Carábido con cabeza, pronoto y patas rojo anaranjado vivo contrastando con élitros azul metálico verdoso.',
    'Famoso por defenderse expulsando por el abdomen un chorro hirviente detonante de quinonas.',
  ], ['Brachynus crepitans']),
  inv('Insectos · Odonatos', 'Calopteryx splendens', 'Caballito del diablo bandeado', [
    'Zigóptero fluvial de cuerpo verde azulado metálico brillante.',
    'Macho inconfundible con una ancha banda transversal azul oscuro en el centro de cada ala transparente (con bases y puntas hialinas, a diferencia de C. virgo).',
  ], ['Agrion splendens']),
  inv('Insectos · Coleópteros', 'Carabus violaceus', 'Cárabo violáceo', [
    'Gran carábido depredador nocturno (2–3 cm) de cuerpo ovalado negro mate.',
    'Bordes del pronoto y de los élitros orlados por un llamativo brillo metálico violeta o púrpura.',
  ]),
  inv('Insectos · Coleópteros', 'Copris lunaris', 'Escarabajo copris lunar', [
    'Escarabeido coprófago negro brillante muy abombado con élitros profundamente estriados.',
    'Macho provisto de un largo cuerno cefálico erecto curvado hacia atrás y pronoto con salientes laterales.',
  ]),
  inv('Insectos · Hemípteros', 'Corixa punctata', 'Barquero común / Corixa', [
    'Chinche acuática heteróptera que nada boca abajo (posición normal, a diferencia de Notonecta) impulsada por largas patas posteriores en remo.',
    'Dorso pardo oscuro finamente rayado transversalmente en amarillo crema y cabeza ancha.',
  ]),
  inv('Insectos · Coleópteros', 'Ergates faber', 'Longicornio del pino', [
    'Uno de los mayores cerambícidos europeos (3–6 cm), de color pardo castaño a negruzco.',
    'Antenas extraordinariamente largas (en el macho superan la longitud del cuerpo) y pronoto ancho con bordes finamente dentados.',
  ]),
  inv('Insectos · Himenópteros', 'Formica rufa', 'Hormiga roja de los bosques', [
    'Gran hormiga forestal que construye enormes hormigueros en túmulo de acículas de pino.',
    'Tórax y parte de la cabeza de color pardo rojizo contrastando con el gáster (abdomen) negro brillante.',
  ]),
  inv('Insectos · Coleópteros', 'Geotrupes stercorarius', 'Escarabajo estercolero común', [
    'Escarabeido robusto y convexo de color negro azulado con vivos reflejos metálicos violetas o verdes en la cara ventral.',
    'Élitros recorridos por 7 estrías longitudinales netas entre la sutura y el hombro y patas excavadoras espinosas.',
  ]),
  inv('Insectos · Odonatos', 'Gomphus vulgatissimus', 'Libélula patinegra / Gomphus', [
    'Anisóptero fluvial de ojos claramente SEPARADOS entre sí sobre la cabeza (rasgo clave de la familia Gomphidae).',
    'Tórax amarillo verdoso rayado de negro, abdomen negro con banda dorsal amarilla y patas enteramente negras.',
  ]),
  inv('Insectos · Hemípteros', 'Ilyocoris cimicoides', 'Chinche acuática plana', [
    'Heteróptero acuático depredador de cuerpo ovalado muy ancho y aplanado, pardo verdoso.',
    'Primer par de patas fuertemente engrosado en pinzas raptorias (sin tubo respiratorio largo como Nepa).',
  ]),
  inv('Insectos · Odonatos', 'Ischnura elegans', 'Caballito del diablo cola azul', [
    'Pequeño zigóptero muy abundante en humedales de abdomen negro con un inconfundible segmento 8 completamente azul cielo («faro azul»).',
    'Pterostigma bicolor (blanco y negro) en las alas anteriores del macho.',
  ]),
  inv('Insectos · Ortópteros', 'Locusta migratoria', 'Langosta migratoria', [
    'Gran acrídido de pronoto aquillado sin surcos profundos (forma gregaria más oscura y de alas muy largas).',
    'Coloración verde o parda con mandíbulas azuladas y tibias posteriores rojizas.',
  ]),
  inv('Insectos · Hemípteros', 'Notonecta glauca', 'Notonecta / Garapito común', [
    'Chinche acuática depredadora inconfundible por nadar siempre BOCA ARRIBA (dorso hacia el fondo) con largas patas traseras en remo.',
    'Élitros crema-amarillentos con pequeñas motas oscuras en el borde y vientre plateado por burbuja de aire.',
  ]),
  inv('Insectos · Otros órdenes', 'Panorpa communis', 'Mosca escorpión común', [
    'Mecóptero inconfundible con cabeza prolongada en un rostro alargado hacia abajo y cuatro alas membranosas moteadas de negro.',
    'El macho lleva el extremo rojizo del abdomen curvado hacia arriba imitando el aguijón de un escorpión (totalmente inofensivo).',
  ]),
  inv('Insectos · Otros órdenes', 'Petrobius maritimus', 'Arqueognato litoral', [
    'Insecto primitivo áptero de rocas costeras de cuerpo arqueado cubierto de escamas grises brillantes.',
    'Grandes ojos compuestos contiguos y tres largos filamentos caudales (el central mucho más largo), capaz de dar pequeños saltos.',
  ]),
  inv('Insectos · Odonatos', 'Pyrrhosoma nymphula', 'Caballito del diablo rojo', [
    'Zigóptero inconfundible de abdomen rojo carmín vivo y patas completamente negras.',
    'Tórax negro brillante con dos franjas longitudinales rojas o amarillas.',
  ]),
  inv('Insectos · Coleópteros', 'Scarabaeus sacer', 'Escarabajo pelotero sagrado', [
    'Gran escarabeido coprófago negro mate famoso por moldear y rodar bolas de estiércol con sus largas patas traseras arqueadas.',
    'Cabeza plana semicircular provista de 6 dientes radiados en forma de corona o pala excavadora.',
  ]),
];
