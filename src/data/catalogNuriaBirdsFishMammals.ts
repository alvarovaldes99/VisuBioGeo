import { Specimen } from '../types/visu';

const N = ['nuria'];

function vert(
  subcategoria: 'Aves' | 'Peces' | 'Mamíferos',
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

export const NURIA_BIRDS: Specimen[] = [
  // 106 aves nuevas (ya existen: Alcedo atthis, Aquila adalberti, Ardea purpurea, Bubo bubo,
  // Gypaetus barbatus, Gyps fulvus, Himantopus himantopus, Merops apiaster, Netta rufina,
  // Phoenicopterus roseus/ruber, Pica pica, Porphyrio porphyrio, Upupa epops)
  vert('Aves', 'Accipiter gentilis', 'Azor común', [
    'Rapaz forestal robusta de alas anchas redondeadas y cola larga barrada para maniobrar entre árboles.',
    'Adulto con dorso gris pizarra, ceja blanca muy marcada y partes inferiores densamente barradas horizontalmente.',
  ]),
  vert('Aves', 'Accipiter nisus', 'Gavilán común', [
    'Rapaz forestal pequeña y ágil, réplica en miniatura del azor pero mucho más esbelta y de tarsos finísimos.',
    'Macho con dorso azulado y pecho barrado de naranja herrumbre; hembra parda con barrado gris.',
  ]),
  vert('Aves', 'Aegypius monachus', 'Buitre negro', [
    'La mayor rapaz europea (~2,8 m de envergadura) con silueta rectangular de alas muy anchas y plumaje uniformemente pardo negruzco.',
    'Cabeza cubierta de plumón oscuro con piel gris azulada en la cara y pico negruzco enorme.',
  ]),
  vert('Aves', 'Alauda arvensis', 'Alondra común', [
    'Paseriforme estepario pardo estriado con pequeña cresta eréctil en la cabeza y uña posterior muy larga.',
    'Borde posterior blanco en las alas y rectrices externas blancas muy visibles al volar cantando.',
  ]),
  vert('Aves', 'Alectoris rufa', 'Perdiz roja', [
    'Galliforme rechoncha con pico y patas rojo vivo, garganta blanca enmarcada por un collar negro que se deshace en motas sobre el pecho.',
    'Flancos llamativamente barrados en negro, castaño y blanco.',
  ]),
  vert('Aves', 'Anas acuta', 'Ánade rabudo', [
    'Anátida estilizada de cuello muy largo y cola estrecha sumamente apuntada.',
    'Macho con cabeza marrón chocolate recorrida lateralmente por una nítida banda blanca que baja por el cuello.',
  ]),
  vert('Aves', 'Spatula clypeata', 'Pato cuchara', [
    'Anátida inconfundible por su enorme pico negro ancho y plano en forma de espátula o cuchara.',
    'Macho con cabeza verde brillante, pecho blanco puro y flancos castaño rojizos.',
  ], ['Anas clypeata']),
  vert('Aves', 'Anas crecca', 'Cerceta común', [
    'La anátida nadadora europea más pequeña y compacta.',
    'Macho con cabeza castaña atravesada por una amplia banda verde botella bordeada de crema y espejuelo alar verde.',
  ]),
  vert('Aves', 'Anas platyrhynchos', 'Ánade azulón / Ánade real', [
    'El pato más común de humedales y parques; espejuelo alar azul violáceo bordeado de blanco en ambos sexos.',
    'Macho inconfundible de cabeza verde esmeralda metálico, fino collar blanco, pico amarillo y rizos negros en la cola.',
  ]),
  vert('Aves', 'Anser anser', 'Ánsar común', [
    'Gran ganso gris parduzco robusto de cuello grueso y barriga clara salpicada de manchas negras.',
    'Pico grande, grueso y anaranjado uniforme (sin negro) y patas rosadas.',
  ]),
  vert('Aves', 'Apus apus', 'Vencejo común', [
    'Ave estrictamente aérea de silueta inconfundible en ballesta o guadaña con largas alas muy estrechas y falcadas.',
    'Plumaje enteramente pardo negruzco salvo pequeña mancha clara en la garganta; cola corta ahorquillada.',
  ]),
  vert('Aves', 'Aquila chrysaetos', 'Águila real', [
    'Gran águila de montaña (~2,2 m de envergadura) pardo oscura con características plumas dorado-leonadas en la nuca.',
    'Tarsos emplumados hasta los dedos; jóvenes con grandes paneles blancos en las alas y cola blanca con banda terminal negra.',
  ]),
  vert('Aves', 'Ardea cinerea', 'Garza real', [
    'Gran garza gris ceniza con cuello blanco largo estriado de negro y penacho nucal negro colgante sobre cabeza blanca.',
    'Pico largo recto amarillento en puñal; vuela con el cuello recogido en «S».',
  ]),
  vert('Aves', 'Asio flammeus', 'Búho campestre / Lechuza campestre', [
    'Rapaz nocturna de espacios abiertos y marismas con hábitos parcialmente diurnos y penachos auriculares diminutos apenas visibles.',
    'Ojos amarillo limón rodeados de un llamativo antifaz negro; vuelo ágil con largas alas claras.',
  ]),
  vert('Aves', 'Asio otus', 'Búho chico', [
    'Búho forestal estilizado de tamaño medio con «orejas» (penachos) muy largas y erguidas.',
    'Iris naranja intenso, disco facial ocre bien definido y pecho estriado verticalmente.',
  ]),
  vert('Aves', 'Athene noctua', 'Mochuelo europeo', [
    'Pequeña rapaz nocturna rechoncha sin penachos auriculares y cabeza plana.',
    'Ojos amarillo intenso bajo marcadas cejas blancas que le dan expresión severa; plumaje pardo moteado de blanco.',
  ]),
  vert('Aves', 'Aythya ferina', 'Porrón europeo', [
    'Pato buceador de cabeza triangular con frente inclinada.',
    'Macho con cabeza castaño rojiza, pecho negro y dorso gris plateado muy claro; pico oscuro con banda gris azulada.',
  ]),
  vert('Aves', 'Aythya nyroca', 'Porrón pardo', [
    'Pequeño pato buceador de plumaje uniformemente castaño caoba oscuro.',
    'Rasgos diagnósticos: infracoberteras caudales (popa) de color blanco puro muy contrastado y ojo blanco brillante en el macho.',
  ]),
  vert('Aves', 'Bubulcus ibis', 'Garcilla bueyera', [
    'Pequeña garza blanca rechoncha de cuello corto y pico amarillo-anaranjado grueso, frecuentemente asociada al ganado y campos de cultivo.',
    'En época nupcial desarrolla plumas ocre-anaranjadas en píleo, pecho y dorso.',
  ]),
  vert('Aves', 'Buteo buteo', 'Busardo ratonero', [
    'Rapaz mediana de silueta compacta, alas anchas redondeadas y cola corta en abanico finamente barrada.',
    'Plumaje sumamente variable (de pardo oscuro a casi blanco) casi siempre con collar pectoral claro en «U» y puntas alares negras.',
  ]),
  vert('Aves', 'Caprimulgus europaeus', 'Chotacabras europeo / gris', [
    'Ave nocturna de extraordinario plumaje críptico gris-parduzco imitando corteza de árbol.',
    'Ojos muy grandes, boca enorme rodeada de cerdas sensoriales y alas largas y puntiagudas.',
  ]),
  vert('Aves', 'Carduelis carduelis', 'Jilguero europeo', [
    'Fringílido inconfundible con máscara facial rojo carmesí enmarcada en blanco y negro.',
    'Alas negras atravesadas por una ancha franja amarillo oro brillante y pico fino puntiagudo.',
  ]),
  vert('Aves', 'Chloris chloris', 'Verderón común', [
    'Fringílido robusto de pico cónico grueso y pálido y plumaje verde oliva amarillento.',
    'Llamativos paneles amarillo limón en el borde de las alas y base de la cola.',
  ], ['Carduelis chloris']),
  vert('Aves', 'Stercorarius skua', 'Págalo grande', [
    'Gran ave marina robusta y agresiva de aspecto similar a una gaviota parda oscura.',
    'Anchos paneles blancos en la base de las primarias muy visibles en vuelo y pico ganchudo oscuro.',
  ], ['Catharacta skua']),
  vert('Aves', 'Certhia brachydactyla', 'Agateador europeo', [
    'Pequeño paseriforme trepador de dorso pardo moteado como corteza y vientre blanco, que sube en espiral por troncos.',
    'Pico fino, largo y claramente decurvado hacia abajo y cola rígida de apoyo.',
  ]),
  vert('Aves', 'Charadrius alexandrinus', 'Chorlitejo patinegro', [
    'Pequeño limícola de playas y salinas con dorso pardo arenoso claro, vientre blanco y patas oscuras.',
    'Collar pectoral negro INCOMPLETO (reducido a dos manchas oscuras a los lados del pecho).',
  ]),
  vert('Aves', 'Ciconia ciconia', 'Cigüeña blanca', [
    'Gran zancuda blanca con rémiges negras, pico largo recto y patas largas de color rojo vivo.',
    'Vuela planeando con el cuello totalmente estirado hacia delante (a diferencia de las garzas).',
  ]),
  vert('Aves', 'Ciconia nigra', 'Cigüeña negra', [
    'Gran cigüeña forestal de plumaje negro brillante con reflejos metálicos verdosos y purpúreos.',
    'Vientre y axilas blanco puro contrastando con pico, piel periocular y patas rojo carmesí.',
  ]),
  vert('Aves', 'Cinclus cinclus', 'Mirlo acuático europeo', [
    'Paseriforme rechoncho ligado a ríos rápidos de montaña, capaz de bucear y caminar bajo el agua.',
    'Plumaje pardo oscuro con un enorme babero blanco nieve en garganta y pecho y cola corta erguida.',
  ]),
  vert('Aves', 'Circaetus gallicus', 'Águila culebrera europea', [
    'Rapaz grande de cabeza ancha «abuhada» con ojos grandes amarillos muy frontales.',
    'Partes inferiores muy blancas con capuchón oscuro en cabeza y pecho y filas de motas pardas bajo las alas.',
  ]),
  vert('Aves', 'Circus aeruginosus', 'Aguilucho lagunero occidental', [
    'Rapaz esbelta de humedales y carrizales que planea bajo con las alas levantadas en «V» abierta.',
    'Macho tricolor (dorso pardo, alas gris plateado con puntas negras); hembra pardo chocolate con píleo y hombros crema amarillentos.',
  ]),
  vert('Aves', 'Columba livia', 'Paloma bravía', [
    'Paloma gris azulada con obispillo blanco, cuello con irisaciones verdes y púrpuras y dos nítidas barras negras transversales en el ala.',
    'Ancestro silvestre de las palomas domésticas y urbanas.',
  ]),
  vert('Aves', 'Columba palumbus', 'Paloma torcaz', [
    'La mayor paloma europea, robusta y gris azulada con pecho rosado vinoso.',
    'Rasgos inconfundibles: manchas blancas brillantes a ambos lados del cuello y anchas franjas alares blancas visibles en vuelo.',
  ]),
  vert('Aves', 'Corvus corax', 'Cuervo grande', [
    'El mayor córvido europeo (~1,3 m de envergadura), completamente negro brillante con pico enorme, grueso y ligeramente curvo.',
    'Plumas erizadas en la garganta y cola claramente cuneiforme (en forma de rombo) en vuelo.',
  ]),
  vert('Aves', 'Corvus corone', 'Corneja negra', [
    'Córvido mediano-grande enteramente negro con pico fuerte negro y cola recta o ligeramente redondeada.',
    'Más pequeña y estilizada que el cuervo, sin garganta peluda ni base del pico desnuda.',
  ]),
  vert('Aves', 'Corvus frugilegus', 'Graja', [
    'Córvido gregario completamente negro con irisaciones violáceas.',
    'Adulto inconfundible por la base del pico y rostro desnudos de piel blanquecina grisácea y plumas sueltas («calzones») en los muslos.',
  ]),
  vert('Aves', 'Coloeus monedula', 'Grajilla occidental', [
    'Pequeño córvido compacto de plumaje negro pizarra con nuca y lados del cuello gris plateado pálido.',
    'Ojos inconfundibles de iris blanco celeste brillante y pico relativamente corto.',
  ], ['Corvus monedula']),
  vert('Aves', 'Coturnix coturnix', 'Codorniz común', [
    'Pequeña galliforme migratoria muy redondeada y críptica de tonos pajizos estriados de pardo y crema.',
    'Lista pileal central pálida y largas listas superciliares claras; macho con ancla oscura en la garganta.',
  ]),
  vert('Aves', 'Cuculus canorus', 'Cuco común', [
    'Ave esbelta de aspecto de halcón o gavilán pequeño en vuelo, con alas puntiagudas y cola larga graduada con motitas blancas.',
    'Adulto gris pizarra con vientre blanco densamente barrado horizontalmente de negro (parásito de puesta).',
  ]),
  vert('Aves', 'Cyanistes caeruleus', 'Herrerillo común', [
    'Pequeño párido forestal inconfundible por su píleo azul cobalto brillante rodeado de halo blanco y antifaz negro.',
    'Alas y cola azules, dorso verdoso y partes inferiores amarillo limón.',
  ]),
  vert('Aves', 'Cyanopica cooki', 'Rabilargo ibérico', [
    'Córvido estilizado de capirote negro azabache, dorso pardo rosado y llamativas alas y larguísima cola de color azul celeste.',
    'Muy gregario en dehesas y pinares ibéricos.',
  ], ['Cyanopica cyanus']),
  vert('Aves', 'Cygnus olor', 'Cisne vulgar', [
    'Enorme anátida completamente blanca de cuello muy largo graciosamente curvado en «S».',
    'Pico naranja vivo con una prominente protuberancia negra carnosa en la base.',
  ]),
  vert('Aves', 'Delichon urbicum', 'Avión común', [
    'Pequeño hirundínido de dorso negro azulado brillante y partes inferiores blanco puro.',
    'Diagnóstico clave frente a la golondrina: gran obispillo blanco nieve muy visible, cola corta poco ahorquillada y patas emplumadas de blanco.',
  ]),
  vert('Aves', 'Dendrocopos major', 'Pico picapinos', [
    'Pájaro carpintero de tamaño medio con vistoso diseño en blanco y negro, dos grandes óvalos blancos en los hombros y zona infracaudal rojo intenso.',
    'Macho con mancha roja en la nuca; pica cortezas y piñas con su fuerte pico en cincel.',
  ]),
  vert('Aves', 'Dryocopus martius', 'Pito negro', [
    'El mayor pájaro carpintero de Europa (tamaño de corneja), completamente negro mate salvo un llamativo píleo rojo brillante.',
    'Pico largo marfileño muy potente y ojos amarillo pálido.',
  ]),
  vert('Aves', 'Ardea alba', 'Garceta grande', [
    'Garza tan grande como la garza real pero de plumaje enteramente blanco puro.',
    'Cuello larguísimo en ángulo, patas negras y pico amarillo (negro en época nupcial) cuya comisura sobrepasa por detrás el nivel del ojo.',
  ], ['Egretta alba']),
  vert('Aves', 'Egretta garzetta', 'Garceta común', [
    'Garza mediana estilizada enteramente blanca con pico fino y negro.',
    'Rasgo diagnóstico inconfundible: patas largas negras rematadas en dedos de color amarillo brillante («calcetines amarillos»).',
  ]),
  vert('Aves', 'Erithacus rubecula', 'Petirrojo europeo', [
    'Pequeño túrdido redondeado y confiado de ojos grandes negros y dorso pardo oliváceo.',
    'Inconfundible mancha naranja rojiza brillante cubriendo frente, cara, garganta y pecho bordeada de gris.',
  ]),
  vert('Aves', 'Falco eleonorae', 'Halcón de Eleonora', [
    'Halcón marino estilizado de alas muy largas y estrechas y cola larga, reproductor colonial en islotes mediterráneos (Columbretes, Baleares) al final del verano.',
    'Dos morfos: fase clara con pecho estriado y fase oscura enteramente pardo negruzca.',
  ]),
  vert('Aves', 'Falco peregrinus', 'Halcón peregrino', [
    'Halcón grande y musculoso de alas puntiagudas en ancla y dorso gris pizarra azulado.',
    'Cabeza negra con ancha bigotera negra muy contrastada sobre mejillas blancas y pecho crema barrado.',
  ]),
  vert('Aves', 'Falco tinnunculus', 'Cernícalo vulgar', [
    'Pequeño halcón de alas estrechas famoso por cernirse inmóvil aleteando contra el viento.',
    'Dorso castaño rojizo moteado de negro; macho con cabeza gris azulada y cola gris con ancha banda terminal negra.',
  ]),
  vert('Aves', 'Fulica atra', 'Focha común', [
    'Rálido acuático buceador de plumaje negro pizarra uniforme.',
    'Pico y escudete frontal de color blanco puro contrastado; dedos lobulados verdosos.',
  ]),
  vert('Aves', 'Fulica cristata', 'Focha moruna / cornuda', [
    'Muy similar a la focha común pero con dos llamativos bultitos o protuberancias rojo intenso en lo alto del escudete frontal blanco.',
    'Especie amenazada propia de marjales y lagunas valencianas y andaluzas.',
  ]),
  vert('Aves', 'Gallinago gallinago', 'Agachadiza común', [
    'Limícola críptico de marismas y prados encharcados con pico recto extraordinariamente largo y fino.',
    'Dorso pardo negruzco con llamativas franjas longitudinales doradas y listas oscuras en el píleo.',
  ]),
  vert('Aves', 'Gallinago media', 'Agachadiza real', [
    'Más grande, pesada y robusta que la agachadiza común, con pico proporcionalmente más corto y grueso.',
    'Flancos y vientre fuertemente barrados de oscuro y llamativos paneles blancos en las esquinas de la cola.',
  ]),
  vert('Aves', 'Gallinula chloropus', 'Gallineta común / Polla de agua', [
    'Rálido acuático negro grisáceo con línea blanca discontinua en los flancos y dos grandes manchas blancas bajo la cola.',
    'Pico rojo vivo con la punta amarilla, escudete frontal rojo y patas verde amarillento con liga roja.',
  ]),
  vert('Aves', 'Gallus gallus', 'Gallo / Gallina doméstica', [
    'Galliforme doméstica con cresta carnosa roja eréctil y barbillones bajo el pico.',
    'Fuerte dimorfismo sexual: el gallo presenta cola arqueada de plumas largas falcadas y espolones tarsales.',
  ], ['Gallus domesticus']),
  vert('Aves', 'Garrulus glandarius', 'Arrendajo euroasiático', [
    'Córvido forestal pardo rosado con obispillo blanco nieve, bigotera negra y cresta eréctil listada.',
    'Espejuelo alar inconfundible de plumas azul eléctrico finamente barradas de negro.',
  ]),
  vert('Aves', 'Glareola pratincola', 'Canastera común', [
    'Limícola aéreo de silueta parecida a una golondrina gigante de marismas, con alas muy largas puntiagudas y cola profundamente ahorquillada.',
    'Garganta ocre crema nítidamente enmarcada por un fino collar negro y axilas castaño rojizo en vuelo.',
  ]),
  vert('Aves', 'Hirundo rustica', 'Golondrina común', [
    'Hirundínido estilizado de dorso azul metálico oscuro uniforme (SIN obispillo blanco) y larga cola con profundos rectrices en tijera.',
    'Frente y garganta de color rojo castaño intenso separadas del pecho blanco por una banda azul negruzca.',
  ]),
  vert('Aves', 'Ichthyaetus audouinii', 'Gaviota de Audouin', [
    'Elegante gaviota endémica del Mediterráneo de manto gris perla pálido y patas gris verdosas.',
    'Rasgo diagnóstico inconfundible: pico rojo coral oscuro con banda subterminal negra y punta amarillenta.',
  ]),
  vert('Aves', 'Lanius excubitor', 'Alcaudón norteño / real', [
    'Alcaudón grande de dorso gris perla, partes inferiores blancas y ancho antifaz negro desde el pico ganchudo hasta la nuca.',
    'Alas negras con espejuelo blanco y cola larga negra bordeada de blanco.',
  ]),
  vert('Aves', 'Lanius senator', 'Alcaudón común', [
    'Alcaudón mediterráneo inconfundible por su capirote y nuca de color castaño rojizo brillante.',
    'Antifaz negro, grandes paneles blancos en hombros y obispillo y pico fuerte ligeramente ganchudo.',
  ]),
  vert('Aves', 'Larus argentatus', 'Gaviota argéntea europea', [
    'Gran gaviota costera de manto gris claro plateado, puntas alares negras con espejos blancos y pico amarillo con mancha roja.',
    'Patas de color rosa carne (diferencia clave frente a la gaviota patiamarilla mediterránea).',
  ]),
  vert('Aves', 'Limosa limosa', 'Aguja colinegra', [
    'Gran limícola estilizado de patas largas y pico muy largo, recto y bicolor (rosado en la base, negro en la punta).',
    'En vuelo muestra una ancha banda alar blanca y una cola blanca con nítida franja terminal negra; plumaje nupcial anaranjado.',
  ]),
  vert('Aves', 'Marmaronetta angustirostris', 'Cerceta pardilla', [
    'Anátida mediterránea gravemente amenazada (emblemática del Hondo y humedales valencianos).',
    'Plumaje pardo arenoso claro salpicado de motas redondeadas crema («marmolado») y llamativo antifaz pardo oscuro alrededor del ojo.',
  ]),
  vert('Aves', 'Meleagris gallopavo', 'Pavo común', [
    'Gran galliforme de origen norteamericano con cabeza y cuello desnudos rugosos de color azulado y rojo con carúnculas colgantes.',
    'Macho con plumaje oscuro iridiscente y cola desplegable en gran abanico.',
  ]),
  vert('Aves', 'Monticola solitarius', 'Roquero solitario', [
    'Túrdido rupícola mediterráneo ligado a cortados y sierras calizas.',
    'Macho de inconfundible coloración azul pizarra uniforme con alas y cola más oscuras; hembra pardo grisácea escamada.',
  ]),
  vert('Aves', 'Morus bassanus', 'Alcatraz atlántico', [
    'Gran ave marina planeadora (~1,8 m) de silueta en cruz con alas estrechas muy largas.',
    'Adulto blanco puro con puntas alares negras, cabeza teñida de amarillo dorado y pico cónico azulado en puñal.',
  ]),
  vert('Aves', 'Motacilla alba', 'Lavandera blanca', [
    'Paseriforme muy esbelto de cola larguísima en continuo balanceo vertical.',
    'Plumaje estrictamente blanco, gris y negro con babero negro y frente/mejillas blancas.',
  ]),
  vert('Aves', 'Neophron percnopterus', 'Alimoche común', [
    'El buitre europeo más pequeño, con inconfundible cola blanca en forma de cuña y contraste blanco y negro en las alas.',
    'Rostro desnudo amarillo vivo con pico fino ganchudo de punta oscura y plumas nucales erizadas.',
  ]),
  vert('Aves', 'Numenius arquata', 'Zarapito real', [
    'El mayor limícola europeo, de plumaje pardo listado muy críptico y patas largas gris azuladas.',
    'Inconfundible por su larguísimo pico finamente curvado hacia abajo (de hasta 15 cm).',
  ]),
  vert('Aves', 'Nycticorax nycticorax', 'Martinete común', [
    'Garza mediana rechoncha de hábitos crepusculares y ojos rojo rubí.',
    'Adulto tricolor con píleo y dorso negro verdoso, alas grises, vientre blanco y largas plumas nucales filamentosas blancas.',
  ]),
  vert('Aves', 'Oenanthe oenanthe', 'Collalba gris', [
    'Paseriforme terrestre erguido con característico dibujo blanco y negro en «T» invertida en la cola.',
    'Macho nupcial con dorso gris ceniza, alas negras, antifaz negro bajo ceja blanca y pecho crema.',
  ]),
  vert('Aves', 'Oriolus oriolus', 'Oropéndola europea', [
    'Ave arborícola de riberas y choperas con macho espectacularmente amarillo oro brillante y alas y cola negras.',
    'Pico fuerte rosado rojizo y ojo rojo; hembra verde amarillenta.',
  ]),
  vert('Aves', 'Otis tarda', 'Avutarda común', [
    'Una de las aves voladoras más pesadas del mundo, propia de estepas cerealistas.',
    'Cuello largo, dorso ocre barrado de negro y grandes paneles blancos en las alas; macho grande con «bigotes» blancos filamentosos y pecho castaño.',
  ]),
  vert('Aves', 'Otus scops', 'Autillo europeo', [
    'Pequeñísima rapaz nocturna migratoria (tamaño de mirlo) con penachos auriculares bien visibles y ojos amarillos.',
    'Plumaje críptico gris o pardo finamente vermiculado como corteza; canto monótono metálico nocturno.',
  ]),
  vert('Aves', 'Oxyura leucocephala', 'Malvasía cabeciblanca', [
    'Pato buceador rechoncho de cola rígida frecuentemente levantada en vertical sobre el agua.',
    'Macho nupcial inconfundible con cabeza blanca, píleo negro y pico abultado en la base de color azul celeste eléctrico.',
  ]),
  vert('Aves', 'Pandion haliaetus', 'Águila pescadora', [
    'Gran rapaz ictiófaga de alas largas y anguladas en vuelo con nítida mancha negra en la flexura carpal.',
    'Dorso pardo oscuro, partes inferiores blanco puro y cabeza blanca atravesada por un ancho antifaz negro hasta el cuello.',
  ]),
  vert('Aves', 'Parus major', 'Carbonero común', [
    'El mayor párido europeo, con cabeza negro brillante, grandes mejillas blancas y pecho amarillo vivo.',
    'Inconfundible «corbata» negra vertical que recorre todo el centro del pecho y vientre amarillo.',
  ]),
  vert('Aves', 'Passer domesticus', 'Gorrión común', [
    'Paseriforme urbano robusto de pico cónico granívoro.',
    'Macho con píleo gris rodeado de castaño, babero negro y mejillas gris blanquecino; hembra pardo ocrácea lisa con ceja clara.',
  ]),
  vert('Aves', 'Pavo cristatus', 'Pavo real común', [
    'Gran faisánido ornamental con cresta de plumas en abanico sobre la cabeza.',
    'Macho de cuello azul iridiscente y gigantesca cola (supracaudales) desplegable adornada con ocelos metálicos verde-azulados.',
  ]),
  vert('Aves', 'Periparus ater', 'Carbonero garrapinos', [
    'Pequeño párido ligado a pinares y bosques de coníferas con cabeza negra, mejillas blancas y babero negro.',
    'Rasgo diagnóstico clave frente a P. major: mancha blanca vertical muy visible en el centro de la nuca y vientre crema (no amarillo con corbata).',
  ]),
  vert('Aves', 'Phasianus colchicus', 'Faisán vulgar', [
    'Gran galliforme de cola extremadamente larga, estrecha y puntiaguda.',
    'Macho muy vistoso de cabeza verde metálico, carúnculas faciales rojas, collar blanco frecuente y cuerpo cobrizo dorado.',
  ]),
  vert('Aves', 'Calidris pugnax', 'Combatiente', [
    'Limícola de tamaño medio, cabeza pequeña, espalda escamada y patas largas de color variable.',
    'En época nupcial los machos desarrollan espectaculares golas y penachos multicolores irrepetibles; óvalos blancos a los lados del obispillo en vuelo.',
  ], ['Philomachus pugnax']),
  vert('Aves', 'Phoenicurus ochruros', 'Colirrojo tizón', [
    'Pequeño túrdido nervioso de muros y roquedos que vibra constantemente su cola rojo herrumbre.',
    'Macho gris negruzco ahumado con mancha blanca en el ala; hembra gris parduzca siempre con cola rojiza.',
  ]),
  vert('Aves', 'Picus sharpei', 'Pito ibérico / Pito real', [
    'Pájaro carpintero verde oliváceo con obispillo amarillo limón y píleo rojo carmesí.',
    'Vuelo fuertemente ondulado y costumbre de buscar hormigas en el suelo; cara grisácea con bigotera negra (con centro rojo en macho).',
  ], ['Picus viridis']),
  vert('Aves', 'Platalea leucorodia', 'Espátula común', [
    'Gran zancuda completamente blanca de patas negras y largo pico negro aplanado y ensanchado en espátula en la punta (con extremo amarillo).',
    'Vuela con el cuello estirado hacia delante y presenta pequeño penacho nucal amarillento en época nupcial.',
  ]),
  vert('Aves', 'Plegadis falcinellus', 'Morito común', [
    'Ibis esbelto de patas largas y largo pico fuertemente curvado hacia abajo.',
    'Plumaje oscuro pardo cobrizo con intensos brillos metálicos verdes y purpúreos (de lejos parece negro); común en arrozales y marjales.',
  ]),
  vert('Aves', 'Podiceps cristatus', 'Somormujo lavanco', [
    'Ave buceadora estilizada de cuello largo y fino blanco con pico rosado en puñal.',
    'En plumaje nupcial luce dos penachos oscuros erectos en el píleo y espectaculares golas castaño-negras a los lados de la cara.',
  ]),
  vert('Aves', 'Prunella modularis', 'Acentor común', [
    'Pequeño paseriforme discreto parecido a un gorrión pero de pico fino insectívoro.',
    'Cabeza y pecho gris plomo azulado y dorso pardo castaño estriado de negro.',
  ]),
  vert('Aves', 'Pterocles orientalis', 'Ortega / Ganga ortega', [
    'Ave esteparia compacta de aspecto entre paloma y perdiz, con patas cortas emplumadas.',
    'Inconfundible vientre negro azabache muy visible en vuelo y garganta castaña bordeada de banda pectoral negra en el macho.',
  ]),
  vert('Aves', 'Recurvirostra avosetta', 'Avoceta común', [
    'Elegante limícola blanco y negro de lagunas salobres y salinas, con patas largas gris azuladas.',
    'Rasgo único e inconfundible: pico negro larguísimo, muy fino y marcadamente curvado hacia ARRIBA.',
  ]),
  vert('Aves', 'Regulus regulus', 'Reyezuelo sencillo', [
    'Una de las aves más diminutas de Europa (~5 g), rechoncha y verde olivácea.',
    'Franja central amarillo-anaranjada brillante en el píleo bordeada de negro, sin ceja blanca marcada (diferencia clave frente a R. ignicapilla).',
  ]),
  vert('Aves', 'Scolopax rusticola', 'Becada / Chocha perdiz', [
    'Limícola forestal rechoncho y críptico de plumaje pardo rojizo y negro (hojarasca) con ojos situados muy atrás en la cabeza.',
    'Pico largo y recto y anchas barras transversales negras en la nuca.',
  ]),
  vert('Aves', 'Streptopelia turtur', 'Tórtola europea', [
    'Pequeña paloma migratoria estilizada con escamado negro y naranja vivo en las alas.',
    'Parche listado en blanco y negro a los lados del cuello y cola negra en cuña con ancha orla blanca.',
  ]),
  vert('Aves', 'Strix aluco', 'Cárabo común', [
    'Rapaz nocturna forestal rechoncha de cabeza grande redondeada SIN penachos auriculares.',
    'Ojos grandes completamente negros (iris oscuro, frente al amarillo/naranja de búhos) y plumaje variable gris o pardo rojizo.',
  ]),
  vert('Aves', 'Sturnus unicolor', 'Estornino negro', [
    'Estornino residente ibérico de silueta triangular en vuelo, cola corta y pico fino amarillo en primavera.',
    'Plumaje enteramente negro lustroso con reflejos purpúreos (sin apenas motas claras en época nupcial).',
  ]),
  vert('Aves', 'Tadorna tadorna', 'Tarro blanco', [
    'Anátida grande con aspecto de pequeño ganso tricolor: cuerpo blanco, cabeza verde botella oscuro y ancha banda pectoral castaño rojiza.',
    'Pico rojo brillante (con protuberancia frontal en el macho) y patas rosadas.',
  ]),
  vert('Aves', 'Tetrao urogallus', 'Urogallo común', [
    'Enorme galliforme forestal de alta montaña (Pirineos y Cantábrica).',
    'Macho negruzco con reflejos verde metálico en el pecho, ceja roja carnosa, pico marfileño y gran cola en abanico; hembra parda barrada con pecho anaranjado.',
  ]),
  vert('Aves', 'Tichodroma muraria', 'Treparriscos', [
    'Paseriforme alpino de cortados rocosos de pico fino largo y ligeramente curvo.',
    'Cuerpo gris ceniza con espectacular contraste al abrir sus anchas alas redondeadas de color rojo carmesí intenso y negro moteado de blanco.',
  ]),
  vert('Aves', 'Tringa totanus', 'Archibebe común', [
    'Limícola mediano pardo grisáceo moteado con largas patas rojo anaranjado intenso y base del pico rojiza.',
    'En vuelo muestra una ancha banda blanca en el borde posterior de las alas y cuña blanca subiendo por el dorso.',
  ]),
  vert('Aves', 'Troglodytes troglodytes', 'Chochín paleártico', [
    'Diminuto paseriforme rechoncho de color pardo rojizo finamente barrado con ceja pálida.',
    'Inconfundible cola muy corta llevada casi siempre erguida hacia arriba.',
  ]),
  vert('Aves', 'Turdus merula', 'Mirlo común', [
    'Túrdido muy común de parques y bosques con cola larga.',
    'Macho enteramente negro azabache con pico y anillo ocular de color amarillo-anaranjado vivo; hembra pardo oscura con garganta jaspeada.',
  ]),
  vert('Aves', 'Turdus philomelos', 'Zorzal común', [
    'Túrdido de dorso pardo oliváceo uniforme y partes inferiores crema intensamente salpicadas de motas oscuras en forma de punta de flecha invertida.',
    'Infracoberteras alares de tono ocre anaranjado cálido visibles en vuelo.',
  ]),
  vert('Aves', 'Tyto alba', 'Lechuza común', [
    'Rapaz nocturna inconfundible por su disco facial blanco puro en forma de corazón con ojos oscuros.',
    'Dorso dorado ocráceo finamente moteado de gris y partes inferiores blanco sedoso.',
  ]),
  vert('Aves', 'Vanellus vanellus', 'Avefría europea', [
    'Limícola invernante de prados y arrozales con larga cresta fina negra curvada hacia arriba en la nuca.',
    'Dorso negro con reflejos verdes y púrpura, pecho negro, vientre blanco y anchas alas muy redondeadas.',
  ]),
  vert('Aves', 'Vultur gryphus', 'Cóndor andino', [
    'Una de las mayores aves voladoras del planeta (~3 m de envergadura), carroñera andina.',
    'Plumaje negro con grandes paneles alares blancos, collar blanco esponjoso en la base del cuello desnudo y cresta carnosa en el macho.',
  ]),
];

export const NURIA_FISH: Specimen[] = [
  // 83 peces nuevos (ya existe Anguilla anguilla)
  vert('Peces', 'Acipenser sturio', 'Esturión común', [
    'Actinopterigio primitivo (condrósteo) con 5 filas longitudinales de grandes escudos óseos (escutos) a lo largo del cuerpo.',
    'Hocico prolongado cónico con 4 barbillones sensoriales delante de la boca ínfera protáctil y aleta caudal heterocerca.',
  ]),
  vert('Peces', 'Alopias vulpinus', 'Tiburón zorro', [
    'Condrictio pelágico inconfundible por su aleta caudal heterocerca con el lóbulo superior extremadamente largo (casi igual a todo el resto del cuerpo).',
    'Ojos grandes oscuros y aletas pectorales largas y falcadas.',
  ]),
  vert('Peces', 'Ameiurus nebulosus', 'Pez gato americano', [
    'Siluriforme introducido de agua dulce sin escamas, piel lisa pardo oscura y cabeza ancha aplanada.',
    'Ocho largos barbillones sensoriales alrededor de la boca y presencia de aleta adiposa dorsal.',
  ]),
  vert('Peces', 'Aphanius iberus', 'Fartet', [
    'Pequeño pez endémico de humedales litorales mediterráneos y valencianos (en peligro de extinción).',
    'Fuerte dimorfismo sexual: macho con bandas verticales azul metálico y plateado y cola barrada; hembra verdosa moteada de oscuro.',
  ], ['Lebias ibera']),
  vert('Peces', 'Barbus barbus', 'Barbo común europeo', [
    'Ciprínido fluvial de cuerpo fusiforme, escamas medianas y boca ínfera provista de 4 barbillones gruesos carnosos.',
    'Aleta dorsal alta con primer radio fuerte y aserrado.',
  ]),
  vert('Peces', 'Belone belone', 'Aguja', [
    'Pez pelágico muy alargado y estrecho con ambas mandíbulas prolongadas en un finísimo pico provisto de pequeños dientes.',
    'Aletas dorsal y anal situadas muy atrás y espinas características de color verde azulado (por biliverdina).',
  ]),
  vert('Peces', 'Boops boops', 'Boga', [
    'Espárido mediterráneo fusiforme de ojos muy grandes y cuerpo alargado plateado verdoso.',
    'Tres a cinco finas líneas longitudinales doradas tenues y línea lateral oscura bien marcada.',
  ]),
  vert('Peces', 'Callionymus lyra', 'Dragón lira / Primita', [
    'Pez bentónico de cabeza triangular ancha y aplanada con ojos grandes muy juntos en la parte superior.',
    'Macho adulto espectacularmente coloreado en azul y amarillo con la primera aleta dorsal extraordinariamente alta y filamentosa.',
  ]),
  vert('Peces', 'Carassius auratus', 'Carpín dorado', [
    'Ciprínido robusto de dorso elevado sin barbillones bucales (diferencia clave frente a la carpa).',
    'Coloración muy variable desde verde bronceado silvestre hasta naranja rojizo brillante.',
  ]),
  vert('Peces', 'Chelon labrosus', 'Lisa / Mújol de labios gruesos', [
    'Mugílido fusiforme plateado de dorso gris azulado y dos aletas dorsales bien separadas.',
    'Labio superior muy grueso provisto de varias filas de papilas córneas; ojos sin párpado adiposo desarrollado.',
  ]),
  vert('Peces', 'Chromis chromis', 'Castañuela', [
    'Pequeño pez costero mediterráneo muy abundante en bancos, de cuerpo ovalado pardo oscuro/negruzco y cola profundamente ahorquillada.',
    'Juveniles de llamativo color azul eléctrico fluorescente.',
  ]),
  vert('Peces', 'Clupea harengus', 'Arenque atlántico', [
    'Clupeido pelágico plateado de dorso azul verdoso sin manchas oscuras en los flancos y sin línea lateral visible.',
    'Mandíbula inferior sobresaliente y quilla ventral de escamas poco pronunciada.',
  ]),
  vert('Peces', 'Conger conger', 'Congrio', [
    'Gran anguiliforme marino de piel lisa grisácea sin escamas y sin aletas pélvicas.',
    'Aletas dorsal, caudal y anal fusionadas en una aleta continua bordeada de negro; mandíbula superior ligeramente más larga que la inferior.',
  ]),
  vert('Peces', 'Coris julis', 'Doncella / Julia', [
    'Lábrido mediterráneo muy estilizado y llamativo, hermafrodita protogínico.',
    'Macho con banda lateral en zigzag naranja brillante y mancha azul negra tras la pectoral; hembra parda con flanco blanco.',
  ]),
  vert('Peces', 'Cyprinus carpio', 'Carpa común', [
    'Gran ciprínido de cuerpo alto y robusto con grandes escamas cicloides (o escamas dispersas en la carpa espejo) y aleta dorsal muy larga.',
    'Boca protáctil con cuatro barbillones (dos cortos y dos largos en las comisuras).',
  ]),
  vert('Peces', 'Dasyatis pastinaca', 'Pastinaca / Raya látigo común', [
    'Condrictio batoideo de disco romboidal liso pardo grisáceo con hocico puntiagudo.',
    'Cola larga y fina en forma de látigo armada con un peligroso aguijón dorsal aserrado venenoso (sin aleta caudal).',
  ]),
  vert('Peces', 'Dentex dentex', 'Dentón', [
    'Gran espárido depredador de perfil cefálico convexo y grandes dientes caninos cónicos visibles al frente de ambas mandíbulas.',
    'Coloración gris azulada o rosada con puntos azul brillante en el dorso.',
  ]),
  vert('Peces', 'Dicentrarchus labrax', 'Lubina / Róbalo', [
    'Pez estilizado plateado con dorso gris plomo y dos aletas dorsales separadas (la primera espinosa).',
    'Mancha negra difusa en el borde superior del opérculo (con dos espinas) y ausencia de puntos negros en adultos.',
  ]),
  vert('Peces', 'Echiichthys vipera', 'Pez araña menor / Escorpión', [
    'Pequeño pez bentónico que se entierra en la arena de playas dejando visibles solo los ojos y su primera aleta dorsal.',
    'Primera aleta dorsal completamente negra azabache con radios venenosos y espina venenosa en el opérculo.',
  ]),
  vert('Peces', 'Engraulis encrasicolus', 'Boquerón / Anchoa', [
    'Pequeño pez pelágico fusiforme con hocico cónico prominente y boca ínfera enorme que se extiende muy por detrás del ojo.',
    'Dorso azul verdoso separado del vientre plateado por una banda longitudinal brillante.',
  ]),
  vert('Peces', 'Epinephelus marginatus', 'Mero mediterráneo', [
    'Gran serránido robusto de boca enorme con mandíbula inferior prominente y aleta caudal redondeada con fino ribete blanco.',
    'Coloración pardo oscura jaspeada con grandes manchas irregularmente redondeadas verde amarillentas.',
  ]),
  vert('Peces', 'Esox lucius', 'Lucio', [
    'Gran depredador dulceacuícola de cuerpo alargado en torpedo con camuflaje verde oliva moteado de amarillo.',
    'Hocico largo y aplanado en pico de pato armado de numerosos dientes afilados; aletas dorsal y anal desplazadas muy atrás.',
  ]),
  vert('Peces', 'Eutrigla gurnardus', 'Rubio / Arete gris', [
    'Tríglido bentónico de cabeza acorazada ósea y tres radios inferiores libres en cada aleta pectoral que usa como «patas» para caminar por el fondo.',
    'Coloración gris parduzca a rojiza con mancha negra en la primera dorsal y escudos óseos a lo largo de la línea lateral.',
  ]),
  vert('Peces', 'Gadus morhua', 'Bacalao atlántico', [
    'Gádido inconfundible con TRES aletas dorsales y DOS aletas anales separadas.',
    'Largo barbillón carnoso en el mentón, línea lateral clara arqueada sobre las pectorales y cuerpo moteado de verde oliva/pardo.',
  ]),
  vert('Peces', 'Galeus melastomus', 'Bocanegra / Pintarroja bocanegra', [
    'Pequeño tiburón de profundidad (esciliorrínido) de hocico alargado e interior de la boca de color negro característico.',
    'Dos filas de manchas pardo oscuras bordeadas de claro a lo largo del dorso y cresta de dentículos en el borde superior de la caudal.',
  ]),
  vert('Peces', 'Hippocampus hippocampus', 'Caballito de mar de hocico corto', [
    'Singnátido inconfundible de postura vertical, cabeza equina en ángulo recto con el cuerpo acorazado en anillos óseos y cola prensil sin aleta caudal.',
    'Hocico relativamente corto y corona cefálica lisa sin filamentos dérmicos ramificados.',
  ]),
  vert('Peces', 'Hippocampus guttulatus', 'Caballito de mar de hocico largo', [
    'Caballito de mar mediterráneo de hocico notablemente más largo y esbelto que H. hippocampus.',
    'Frecuentes filamentos dérmicos carnosos en forma de melena en la cabeza y nuca.',
  ], ['Hippocampus ramulosus']),
  vert('Peces', 'Isurus oxyrinchus', 'Marrajo común / Tiburón mako', [
    'Tiburón pelágico hidrodinámico (lámnido) de hocico cónico muy puntiagudo y llamativo dorso azul metálico intenso con vientre blanco.',
    'Aleta caudal en media luna casi simétrica con quillas laterales en el pedúnculo y dientes largos sin cúspides laterales.',
  ]),
  vert('Peces', 'Labrus bergylta', 'Maragota / Pinto', [
    'Lábrido grande y robusto de labios muy gruesos carnosos y una sola aleta dorsal larga.',
    'Coloración muy variable (verdosa, parda o rojiza) generalmente con un característico reticulado claro moteado en las escamas.',
  ]),
  vert('Peces', 'Lampris guttatus', 'Pez luna real / Opa', [
    'Gran pez pelágico ovalado y muy comprimido lateralmente de espectacular coloración azul plateado salpicado de manchas blancas redondas.',
    'Aletas largas falcadas (pectorales, dorsal, pélvicas) de intenso color rojo bermellón.',
  ]),
  vert('Peces', 'Latimeria chalumnae', 'Celacanto', [
    'Sarcopterigio «fósil vivo» único por sus aletas pares e impares lobuladas y carnosas sostenidas por un eje óseo articulado.',
    'Aleta caudal dificerca trilobulada inconfundible y gruesas escamas cosmoideas azul oscuro moteadas de blanco.',
  ]),
  vert('Peces', 'Lepadogaster lepadogaster', 'Chafarrocas', [
    'Pequeño pez costero de cuerpo deprimido y hocico ancho en pico de pato que vive pegado bajo piedras.',
    'Aletas pélvicas modificadas en una potente ventosa ventral y dos llamativos ocelos azules detrás de los ojos.',
  ]),
  vert('Peces', 'Lepidorhombus boscii', 'Gallo de cuatro manchas', [
    'Pez plano pleuronectiforme sinistral (ambos ojos en el lado izquierdo) de cuerpo traslúcido pardo amarillento y boca grande.',
    'Cuatro manchas negras redondeadas muy diagnósticas: dos en la aleta dorsal y dos en la aleta anal.',
  ]),
  vert('Peces', 'Lophius piscatorius', 'Rape común', [
    'Pez bentónico de cabeza descomunalmente grande, ancha y aplanada con boca gigantesca armada de dientes agudos.',
    'Primer radio dorsal transformado en un señuelo móvil («ilicio» con esca) sobre la boca y piel desnuda con flecos dérmicos.',
  ]),
  vert('Peces', 'Luvarus imperialis', 'Emperador / Pez emperador', [
    'Gran pez pelágico de perfil frontal muy alto y convexo con boca pequeña muy baja.',
    'Cuerpo plateado rosado con aletas dorsal, anal y caudal rojo carmesí.',
  ]),
  vert('Peces', 'Merluccius merluccius', 'Merluza europea', [
    'Pez fusiforme gris plateado con boca grande de interior negruzco y dientes muy afilados (sin barbillón en el mentón).',
    'Dos aletas dorsales (la primera corta triangular y la segunda muy larga escotada) y una anal larga.',
  ]),
  vert('Peces', 'Mobula mobular', 'Manta mediterránea / Diabla', [
    'Gran batoideo pelágico de enormes aletas pectorales triangulares en forma de alas y dos aletas cefálicas en «cuernos» flanqueando la boca.',
    'Cola muy larga en látigo con pequeña espina basal.',
  ]),
  vert('Peces', 'Molva molva', 'Maruca', [
    'Gádido atlántico muy alargado y cilíndrico con barbillón largo en el mentón.',
    'Dos aletas dorsales (la primera corta y la segunda extremadamente larga casi hasta la caudal redondeada) y una anal larga.',
  ]),
  vert('Peces', 'Mullus surmuletus', 'Salmonete de roca', [
    'Pez costero rojizo-rosado inconfundible por dos largos barbillones táctiles bajo el mentón.',
    'Bandas longitudinales amarillas en los flancos y primera aleta dorsal rayada de oscuro (diferencia frente al salmonete de fango).',
  ]),
  vert('Peces', 'Muraena helena', 'Morena mediterránea', [
    'Anguiliforme robusto sin escamas ni aletas pectorales ni pélvicas, de boca grande con dientes largos y afilados.',
    'Piel gruesa pardo negruzca espectacularmente jaspeada de amarillo oro y crema.',
  ]),
  vert('Peces', 'Myliobatis aquila', 'Águila marina', [
    'Batoideo con cabeza claramente diferenciada del disco (ojos laterales y hocico prominente) y pectorales puntiagudas como alas.',
    'Larga cola en látigo con pequeña aleta dorsal y aguijón aserrado venenoso.',
  ]),
  vert('Peces', 'Myxine glutinosa', 'Mixino / Pez bruja', [
    'Agnato (sin mandíbulas) marino anguiliforme sin ojos funcionales ni aletas pares, con una sola abertura branquial a cada lado.',
    'Boca rodeada de barbillones sensoriales y glándulas laterales productoras de abundante mucosidad.',
  ]),
  vert('Peces', 'Pagellus bogaraveo', 'Besugo', [
    'Espárido ovalado rosado plateado de ojos extraordinariamente grandes (diámetro mayor que el hocico).',
    'Inconfundible mancha negra redondeada al inicio de la línea lateral justo detrás del opérculo.',
  ]),
  vert('Peces', 'Pegusa lascaris', 'Lenguado de arena', [
    'Pez plano dextral (ojos en el lado derecho) ovalado pardo arenoso densamente moteado de oscuro.',
    'Rasgo diagnóstico: orificio nasal anterior del lado ciego muy dilatado en roseta y mancha negra bordeada de amarillo en la pectoral.',
  ], ['Solea lascaris']),
  vert('Peces', 'Perca fluviatilis', 'Perca europea / de río', [
    'Pez dulceacuícola de dorso verde oliváceo atravesado por 5–8 bandas verticales oscuras.',
    'Dos aletas dorsales (la primera espinosa con mancha negra posterior) y aletas pélvicas, anal y caudal de vivo color rojo anaranjado.',
  ]),
  vert('Peces', 'Petromyzon marinus', 'Lamprea marina', [
    'Agnato anádromo anguiliforme sin mandíbulas ni aletas pares, con 7 orificios branquiales redondeados alineados tras el ojo.',
    'Inconfundible boca circular en ventosa tapizada de numerosos dientes córneos concéntricos y piel jaspeada.',
  ]),
  vert('Peces', 'Platichthys flesus', 'Platija europea', [
    'Pez plano de estuarios y costas (generalmente dextral) de cuerpo romboidal pardo verdoso a menudo con manchas anaranjadas.',
    'Fila característica de tubérculos óseos ásperos a lo largo de la base de las aletas dorsal y anal y línea lateral casi recta.',
  ]),
  vert('Peces', 'Pollachius pollachius', 'Abadejo', [
    'Gádido atlántico con tres aletas dorsales y dos anales, mandíbula inferior claramente prominente y SIN barbillón en el mentón.',
    'Línea lateral oscura que forma una brusca curva descendente sobre la aleta pectoral.',
  ]),
  vert('Peces', 'Pomatoschistus minutus', 'Gobio de arena', [
    'Pequeño góbido bentónico translúcido arenoso con ojos grandes dorsales y dos aletas dorsales.',
    'Aletas pélvicas fusionadas en una ventosa ventral y mancha azul negra bordeada de blanco en la primera dorsal del macho.',
  ]),
  vert('Peces', 'Prionace glauca', 'Tintorera / Tiburón azul', [
    'Tiburón pelágico muy estilizado de inconfundible color azul índigo brillante en el dorso y vientre blanco.',
    'Aletas pectorales extraordinariamente largas, estrechas y ligeramente curvadas en guadaña.',
  ]),
  vert('Peces', 'Raja clavata', 'Raya clavada', [
    'Batoideo romboidal pardo jaspeado con cola provista de dos pequeñas dorsales cerca del extremo (sin aguijón venenoso).',
    'Dorso y cola erizados de grandes espinas óseas de base abotonada en forma de clavos («boucles»).',
  ]),
  vert('Peces', 'Remora remora', 'Rémora común', [
    'Pez fusiforme gris oscuro inconfundible por su primera aleta dorsal transformada en un disco ovalado con láminas transversales que actúa como ventosa sobre la cabeza.',
    'Se fija a tiburones, tortugas y cetáceos para desplazarse.',
  ]),
  vert('Peces', 'Salmo salar', 'Salmón atlántico', [
    'Salmónido anádromo fusiforme plateado con aleta adiposa dorsal y cola moderadamente ahorquillada.',
    'Boca cuya comisura NO supera el borde posterior del ojo y puntos negros en forma de «X» mayoritariamente por encima de la línea lateral.',
  ]),
  vert('Peces', 'Salmo trutta', 'Trucha común', [
    'Salmónido fluvial con aleta adiposa, comisura bucal que alcanza o supera el borde posterior del ojo y cola casi recta.',
    'Flancos moteados con manchas negras y característicos puntos rojo vivo rodeados de un halo claro.',
  ]),
  vert('Peces', 'Sarda sarda', 'Bonito del Atlántico / Bonito común', [
    'Escómbrido pelágico fusiforme con pínnulas detrás de la segunda dorsal y anal y cola en media luna.',
    'Rasgo diagnóstico inconfundible: 5 a 11 bandas oscuras oblicuas descendentes en el dorso azulado.',
  ]),
  vert('Peces', 'Sardina pilchardus', 'Sardina europea', [
    'Clupeido plateado de dorso azul verdoso con escamas grandes fácilmente desprendibles.',
    'Opérculo recorrido por marcadas estrías radiales en abanico y serie de puntos negros detrás de las branquias.',
  ]),
  vert('Peces', 'Sarpa salpa', 'Salpa / Salema', [
    'Espárido herbívoro costero ovalado inconfundible por sus 10–12 brillantes franjas longitudinales amarillo oro sobre fondo plateado.',
    'Boca pequeña con dientes incisivos cortantes y ojo dorado.',
  ]),
  vert('Peces', 'Scomber scombrus', 'Caballa del Atlántico', [
    'Escómbrido fusiforme con 5 pínnulas dorsales y anales, aletas dorsales muy separadas y vientre blanco plateado liso sin motas.',
    'Dorso azul verdoso metálico recorrido por llamativas bandas sinuosas negras atigradas.',
  ]),
  vert('Peces', 'Scomberesox saurus', 'Paparda / Agujón', [
    'Pez pelágico estilizado parecido a la aguja (Belone) pero con mandíbulas ligeramente más cortas y finas.',
    'Diagnóstico clave: serie de 5–7 pínnulas pequeñas entre las aletas dorsal/anal y la cola.',
  ]),
  vert('Peces', 'Scophthalmus maximus', 'Rodaballo', [
    'Gran pez plano sinistral (ojos en el lado izquierdo) de contorno casi circular (romboidal ancho) y piel sin escamas.',
    'Lado ocular salpicado de tubérculos óseos duros y gran capacidad de camuflaje.',
  ], ['Psetta maxima']),
  vert('Peces', 'Scorpaena scrofa', 'Cabracho / Escórpora roja', [
    'Escorpénido bentónico robusto de color rojo anaranjado intenso con cabeza grande llena de espinas y numerosos apéndices dérmicos bajo la mandíbula.',
    'Radios espinosos dorsales venenosos y mancha negra frecuente en la mitad de la aleta dorsal.',
  ]),
  vert('Peces', 'Scyliorhinus canicula', 'Pintarroja', [
    'Pequeño tiburón bentónico alargado con dos aletas dorsales desplazadas muy atrás y piel pardo arenosa cubierta de multitud de puntitos oscuros pequeños.',
    'Solapas nasales anteriores muy anchas llegando hasta el borde de la boca.',
  ]),
  vert('Peces', 'Scyliorhinus stellaris', 'Alitán / Gata', [
    'Pariente mayor y más robusto de la pintarroja, con manchas oscuras notablemente más grandes y redondeadas (a menudo oceladas) sobre fondo pardo.',
    'Solapas nasales separadas que NO alcanzan el borde bucal.',
  ]),
  vert('Peces', 'Serranus cabrilla', 'Cabrilla', [
    'Pequeño serránido costero muy común, pardo anaranjado con 7–9 bandas verticales oscuras cruzadas por una banda longitudinal clara.',
    'Boca grande con franjas oblicuas amarillas y azules en las mejillas.',
  ]),
  vert('Peces', 'Silurus glanis', 'Siluro', [
    'Gigantesco siluriforme invasor de ríos y embalses (hasta >2 m), sin escamas, cabeza ancha aplastada y cola muy larga con anal enorme.',
    'Dos larguísimos barbillones en la mandíbula superior y cuatro cortos en la inferior; aleta dorsal minúscula.',
  ]),
  vert('Peces', 'Solea solea', 'Lenguado común', [
    'Pez plano dextral (ojos en el lado derecho) alargado-ovalado de color pardo grisáceo con boca pequeña arqueada.',
    'Rasgo diagnóstico clásico: nítida mancha negra en el extremo distal de la aleta pectoral del lado ocular.',
  ], ['Solea vulgaris']),
  vert('Peces', 'Sparus aurata', 'Dorada', [
    'Espárido ovalado plateado de frente alta muy reconocible por su banda dorada brillante entre ambos ojos («ceja de oro»).',
    'Mancha negra sobre el borde superior del opérculo y borde rojizo; fuertes muelas trituradoras.',
  ]),
  vert('Peces', 'Sphyraena sphyraena', 'Espetón / Barracuda mediterránea', [
    'Pez pelágico muy alargado y cilíndrico de cabeza puntiaguda, mandíbula inferior sobresaliente y enormes dientes caninos.',
    'Dos aletas dorsales muy separadas y numerosas barras transversales oscuras en el dorso gris azulado.',
  ]),
  vert('Peces', 'Sphyrna zygaena', 'Pez martillo común / Cornuda', [
    'Tiburón pelágico absolutamente inconfundible por su cabeza expandida lateralmente en forma de «T» o martillo con los ojos en los extremos.',
    'Borde anterior de la cabeza liso y arqueado sin muesca central.',
  ]),
  vert('Peces', 'Sprattus sprattus', 'Espadín', [
    'Pequeño clupeido plateado parecido a la sardina pero con opérculo liso sin estrías y borde ventral fuertemente aserrado («sierra» al pasar el dedo hacia delante).',
    'Aletas pélvicas insertadas al nivel o delante del origen de la aleta dorsal.',
  ]),
  vert('Peces', 'Squalus acanthias', 'Mielga / Galludo', [
    'Tiburón pequeño gris pizarra con características manchas blancas redondeadas en los flancos y SIN aleta anal.',
    'Una fuerte espina afilada delante de cada una de sus dos aletas dorsales.',
  ]),
  vert('Peces', 'Squatina squatina', 'Angelote', [
    'Tiburón bentónico de cuerpo fuertemente aplanado parecido a una raya pero con boca terminal y hendiduras branquiales laterales.',
    'Grandes aletas pectorales anchas separadas de la cabeza (aspecto de alas de ángel) y dos aletas dorsales sobre la cola.',
  ]),
  vert('Peces', 'Symphodus mediterraneus', 'Porredana / Tordo mediterráneo', [
    'Lábrido costero de cuerpo alto y tonos pardos, verdosos o rosados con labios gruesos.',
    'Nítida mancha negra en la base de la aleta pectoral y otra en el pedúnculo caudal.',
  ]),
  vert('Peces', 'Symphodus tinca', 'Tordo / Peto / Vaqueta', [
    'Lábrido mediterráneo común de hocico alargado puntiagudo y labios gruesos.',
    'Coloración verdosa o amarillenta recorrida por hileras de puntos rojos/azules y mancha oscura pequeña en la base caudal.',
  ]),
  vert('Peces', 'Syngnathus acus', 'Aguja de mar / Mula', [
    'Singnátido muy alargado y rígido cubierto de anillos óseos poligonales, con largo hocico tubular y pequeña aleta caudal en abanico.',
    'Prominente cresta occipital detrás de los ojos; el macho incuba los huevos en una bolsa ventral.',
  ]),
  vert('Peces', 'Syngnathus typhle', 'Aguja mula / Pez pipa de nariz ancha', [
    'Pez pipa muy mimético de praderas de Posidonia, de color verde o pardo.',
    'Inconfundible por su hocico tubular tan alto y comprimido lateralmente como la cabeza (aspecto de hoja).',
  ]),
  vert('Peces', 'Thalassoma pavo', 'Fredi / Pez verde', [
    'Lábrido mediterráneo de colorido tropical espectacular: cuerpo verde esmeralda finamente reticulado de rojo y cabeza azul turquesa con líneas rojas.',
    'Machos con brillante banda vertical azul celeste tras las pectorales y cola lunada con puntas filamentosas.',
  ]),
  vert('Peces', 'Thunnus thynnus', 'Atún rojo', [
    'Enorme escómbrido pelágico fusiforme de dorso azul acero oscuro y vientre blanco plateado con pínnulas amarillas bordeadas de negro.',
    'Aletas pectorales relativamente cortas (no alcanzan la segunda dorsal) y pedúnculo caudal con fuerte quilla lateral.',
  ]),
  vert('Peces', 'Torpedo marmorata', 'Tembladera / Raya eléctrica jaspeada', [
    'Batoideo eléctrico de disco casi perfectamente circular y borde anterior romo.',
    'Dorso pardo jaspeado (marmolado), cola gruesa con dos dorsales y caudal bien desarrollada y órganos eléctricos capaces de dar descargas.',
  ]),
  vert('Peces', 'Trachurus trachurus', 'Jurel / Chicharro', [
    'Carángido fusiforme azul verdoso plateado con mancha negra en el borde opercular.',
    'Rasgo diagnóstico inconfundible: línea lateral cubierta de principio a fin por grandes escudos óseos punzantes que forman una brusca curva.',
  ]),
  vert('Peces', 'Trisopterus luscus', 'Faneca', [
    'Gádido compacto de cuerpo relativamente alto, tres aletas dorsales, dos anales y largo barbillón mentoniano.',
    'Flancos pardo cobrizos con 4–5 bandas verticales oscuras difusas y mancha negra en la base pectoral.',
  ]),
  vert('Peces', 'Trisopterus minutus', 'Capellán / Mollera', [
    'Gádido más pequeño y estilizado que la faneca, con tres dorsales, dos anales y barbillón bien visible.',
    'Coloración rosado-cobriza uniforme sin bandas verticales y ojo grande.',
  ]),
  vert('Peces', 'Valencia hispanica', 'Samarugo / Samaruc', [
    'Pequeño ciprinodóntido endémico de los humedales y ullals de la Comunitat Valenciana (emblema de conservación).',
    'Aleta dorsal retrasada casi opuesta a la anal; macho con aletas ribeteadas de amarillo-naranja vivo y hembra pardo olivácea.',
  ]),
  vert('Peces', 'Xiphias gladius', 'Pez espada', [
    'Gran depredador pelágico inconfundible por su mandíbula superior prolongada en una larguísima espada aplanada horizontalmente.',
    'Primera aleta dorsal alta y falcada, piel sin escamas en adultos, ausencia de aletas pélvicas y única gran quilla caudal.',
  ]),
  vert('Peces', 'Zeus faber', 'Pez de San Pedro', [
    'Pez de cuerpo ovalado sumamente comprimido lateralmente y boca muy grande y protáctil.',
    'Dos rasgos inconfundibles: gran ocelo negro bordeado de amarillo en el centro de cada flanco y larguísimos filamentos en los radios de la aleta dorsal.',
  ]),
];

export const NURIA_MAMMALS: Specimen[] = [
  // 11 mamíferos nuevos (los otros 30 del PDF ya existen en el catálogo y se etiquetan con 'nuria')
  vert('Mamíferos', 'Arvicola sapidus', 'Rata de agua ibérica', [
    'Roedor semiacuático robusto endémico de la península Ibérica y Francia, mayor que los topillos y de pelaje pardo oscuro denso.',
    'Orejas muy pequeñas ocultas en el pelo, hocico romo y cola larga peluda (diferencia frente a la cola escamosa de Rattus).',
  ]),
  vert('Mamíferos', 'Atelerix algirus', 'Erizo moruno', [
    'Erizo mediterráneo de la franja litoral levantina y Baleares, ligeramente más pequeño y claro que E. europaeus.',
    'Inconfundible raya sin púas en el centro de la frente, cara y vientre muy blancos y orejas claramente más grandes y visibles.',
  ]),
  vert('Mamíferos', 'Balaenoptera acutorostrata', 'Rorcual aliblanco', [
    'El menor de los rorcuales (ballenas con pliegues gulares y aleta dorsal falcada), de hocico muy puntiagudo y triangular.',
    'Rasgo diagnóstico inconfundible: ancha banda transversal blanco puro sobre las aletas pectorales oscuras.',
  ]),
  vert('Mamíferos', 'Eubalaena glacialis', 'Ballena franca glacial', [
    'Gran misticeto robusto de cuerpo negro sin aleta dorsal y sin pliegues gulares.',
    'Inconfundible cabeza enorme con boca fuertemente arqueada y grandes callosidades blanquecinas sobre el rostro y mandíbula.',
  ]),
  vert('Mamíferos', 'Lepus capensis', 'Liebre del Cabo', [
    'Lagomorfo corredor de patas posteriores muy largas y orejas largas con las puntas negras.',
    'Pelaje pardo grisáceo jaspeado con vientre blanco y cola corta negra por encima y blanca por debajo.',
  ]),
  vert('Mamíferos', 'Phocoena phocoena', 'Marsopa común', [
    'Pequeño cetáceo odontoceto costero de cabeza redondeada SIN hocico o pico prominente (diferencia clave frente a los delfines).',
    'Aleta dorsal pequeña triangular ancha (no falcada) y dorso gris oscuro.',
  ]),
  vert('Mamíferos', 'Rattus norvegicus', 'Rata parda / Rata de alcantarilla', [
    'Gran múrido urbano robusto de pelaje pardo grisáceo y vientre más claro.',
    'Diferencias clave frente a R. rattus: orejas más cortas y gruesas, hocico más romo y cola escamosa MÁS CORTA que la cabeza y el cuerpo juntos.',
  ]),
  vert('Mamíferos', 'Rhinolophus ferrumequinum', 'Murciélago grande de herradura', [
    'El mayor rinolófido europeo, inconfundible por su compleja excrecencia nasal en forma de herradura.',
    'Al posarse colgado se envuelve completamente en sus alas formando un capullo oscuro y carece de trago en las orejas.',
  ]),
  vert('Mamíferos', 'Rupicapra pyrenaica', 'Rebeco pirenaico / Sarrio', [
    'Bóvido de alta montaña ibérico (Pirineos y Cantábrica) con pequeños cuernos negros verticales terminados en gancho hacia atrás en ambos sexos.',
    'Antifaz negro muy contrastado sobre la cara clara y pelaje rojizo en verano que vira a pardo negruzco en invierno.',
  ]),
  vert('Mamíferos', 'Sorex minutus', 'Musaraña enana', [
    'Diminuto sorícido de dientes con puntas rojas y hocico muy largo y afilado en trompita.',
    'Cola proporcionalmente muy larga (casi tanto como el cuerpo) y gruesa con mechón terminal.',
  ]),
  vert('Mamíferos', 'Tursiops truncatus', 'Delfín mular', [
    'Cetáceo odontoceto robusto de color gris uniforme más claro en el vientre.',
    'Hocico corto, grueso y bien diferenciado («pico de botella») con marcada curva bucal y aleta dorsal alta y falcada.',
  ]),
];
