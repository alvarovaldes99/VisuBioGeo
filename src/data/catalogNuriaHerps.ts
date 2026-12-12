import { Specimen } from '../types/visu';

const N = ['nuria'];

function herp(
  subcategoria: 'Anfibios' | 'Reptiles',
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

export const NURIA_AMPHIBIANS: Specimen[] = [
  // Anura (27 nuevos; ya existen: Epidalea calamita, Pelophylax perezi)
  herp('Anfibios', 'Alytes cisternasii', 'Sapo partero ibérico', [
    'Anuro pequeño y rechoncho con pupila vertical y glándulas parotoideas poco marcadas.',
    'Presenta solo dos tubérculos metacarpianos en la palma de la mano y verrugas dorsales anaranjadas.',
    'El macho transporta la puesta de huevos enrollada en sus patas traseras; endémico ibérico.',
  ]),
  herp('Anfibios', 'Alytes dickhilleni', 'Sapo partero bético', [
    'Endemismo de las sierras béticas (SE peninsular) de coloración gris blanquecina con moteado oscuro y sin tonos anaranjados.',
    'Pupila vertical, tres tubérculos metacarpianos y glándula blanca alargada en el tobillo.',
  ]),
  herp('Anfibios', 'Alytes muletensis', 'Ferreret / Sapillo balear', [
    'Pequeño sapillo endémico de los torrentes kársticos de la Serra de Tramuntana (Mallorca).',
    'Extremidades largas y esbeltas para trepar por rocas, cabeza grande, pupila vertical y dorso ocre verdoso con manchas oscuras.',
  ]),
  herp('Anfibios', 'Alytes obstetricans', 'Sapo partero común', [
    'Sapo pequeño de pupila vertical, piel verrugosa grisácea o parduzca y tres tubérculos metacarpianos.',
    'Tímpano bien visible y fila de verrugas rojizas o pálidas en los costados; el macho incuba los huevos en las patas traseras.',
  ]),
  herp('Anfibios', 'Bufo bufo', 'Sapo común europeo', [
    'Anuro grande y robusto de piel muy verrugosa, pupila horizontal e iris cobrizo anaranjado.',
    'Glándulas parotoideas grandes, gruesas y ligeramente divergentes hacia atrás.',
    'Tímpano poco visible y desplazamiento predominantemente marchador.',
  ]),
  herp('Anfibios', 'Bufo spinosus', 'Sapo común ibérico / espinoso', [
    'Especie ibérica segregada de B. bufo, de mayor tamaño y verrugas dorsales más cónicas y espinosas.',
    'Glándulas parotoideas muy voluminosas y fuertemente divergentes; iris rojo cobrizo y pupila horizontal.',
  ]),
  herp('Anfibios', 'Bufotes balearicus', 'Sapo balear', [
    'Sapo de tamaño mediano con llamativo diseño dorsal de manchas verde brillante bien delimitadas sobre fondo blanquecino o gris claro.',
    'Pupila horizontal con iris verdoso-amarillento y glándulas parotoideas paralelas.',
  ]),
  herp('Anfibios', 'Bufotes boulengeri', 'Sapo verde norteafricano', [
    'Sapo del grupo de los sapos verdes presente en el norte de África (y sur de Italia/Sicilia), de dorso claro con manchas verdosas redondeadas.',
    'Pupila horizontal, iris verdoso y glándulas parotoideas subparalelas.',
  ]),
  herp('Anfibios', 'Bufotes viridis', 'Sapo verde europeo', [
    'Inconfundible diseño de camuflaje con grandes manchas verde esmeralda sobre fondo crema o grisáceo y verrugas rojizas en los flancos.',
    'Pupila horizontal, iris amarillo verdoso y canto vibrante parecido al de un grillo.',
  ]),
  herp('Anfibios', 'Discoglossus galganoi', 'Sapillo pintojo ibérico', [
    'Anuro de aspecto raniforme con hocico puntiagudo, pupila en forma de corazón o gota invertida y tímpano poco visible.',
    'Dorso con tres patrones frecuentes: liso, manchado o con bandas longitudinales claras; endémico ibérico.',
  ]),
  herp('Anfibios', 'Discoglossus pictus', 'Sapillo pintado mediterráneo', [
    'Aspecto de rana estilizada con cabeza plana y triangular, pupila triangular/acorazonada y pliegues dorsolaterales discretos.',
    'Manchas oscuras bordeadas de claro o bandas longitudinales; introducido en el NE ibérico.',
  ]),
  herp('Anfibios', 'Discoglossus scovazzi', 'Sapillo pintojo meridional', [
    'Sapillo pintojo norteafricano (y Ceuta/Melilla) de morfología muy similar a D. pictus.',
    'Pupila en gota invertida, hocico agudo y dorso con manchas oceladas o bandas longitudinales.',
  ]),
  herp('Anfibios', 'Hyla arborea', 'Ranita de San Antón europea', [
    'Pequeña rana arborícola de piel lisa verde brillante con discos adhesivos redondeados en la punta de los dedos.',
    'Banda lateral oscura continua desde el orificio nasal hasta la ingle, donde forma un característico bucle ascendente.',
  ]),
  herp('Anfibios', 'Hyla meridionalis', 'Ranita meridional', [
    'Ranita arborícola verde lisa con ventosas digitales, de tamaño ligeramente mayor que H. arborea.',
    'Diagnóstico clave: la banda lateral oscura termina detrás del hombro/axila y NO llega hasta la ingle.',
  ]),
  herp('Anfibios', 'Hyla molleri', 'Ranita de San Antón ibérica', [
    'Especie ibérica muy próxima a H. arborea, verde lisa y con ventosas digitales para trepar por juncos y arbustos.',
    'Presenta banda lateral oscura completa desde el ojo hasta la ingle con bucle inguinal marcado.',
  ]),
  herp('Anfibios', 'Pelobates cultripes', 'Sapo de espuelas', [
    'Sapo rechoncho de piel casi lisa manchada de pardo/oliva y pupila vertical de gato con iris verdoso-plateado.',
    'Rasgo diagnóstico inconfundible: gran espuela córnea negra y cortante en la planta de las patas traseras para excavar en suelos arenosos.',
  ]),
  herp('Anfibios', 'Pelodytes ibericus', 'Sapillo moteado ibérico', [
    'Pequeño anuro esbelto del sur y sureste ibérico con pupila vertical y largas patas traseras.',
    'Dorso pardo grisáceo salpicado de manchas verde brillante (como perejil) y aspecto más corto y compacto que P. punctatus.',
  ]),
  herp('Anfibios', 'Pelodytes punctatus', 'Sapillo moteado común', [
    'Pequeño anuro grácil de pupila vertical, tímpano poco evidente y dorso grisáceo con característico moteado verde vivo.',
    'Dos pliegues claros en forma de «X» en la espalda y patas posteriores largas.',
  ]),
  herp('Anfibios', 'Pelophylax esculentus', 'Rana verde comestible', [
    'Complejo hibridogenético europeo entre P. lessonae y P. ridibundus, verde brillante con línea vertebral clara y pliegues dorsolaterales.',
    'Sacos vocales laterales externos blanquecinos o grisáceos en el macho.',
  ]),
  herp('Anfibios', 'Pelophylax grafi', 'Rana híbrida de Graf', [
    'Rana verde hibridogenética del NE ibérico y sur de Francia (híbrido entre P. perezi y P. ridibundus).',
    'Gran tamaño, patas posteriores largas, coloración verde-parduzca y línea vertebral pálida frecuente.',
  ]),
  herp('Anfibios', 'Pelophylax lessonae', 'Rana de Lessona', [
    'La más pequeña de las ranas verdes europeas, con coloración verde hierba muy viva y tubérculo metatarsiano grande y redondeado.',
    'Sacos vocales externos blancos en el macho.',
  ]),
  herp('Anfibios', 'Pelophylax ridibundus', 'Rana ridibunda', [
    'La mayor rana verde europea (hasta 12–15 cm), de tonos verde oliva o parduzcos con manchas oscuras y sacos vocales gris oscuro.',
    'Largas patas posteriores y canto en carcajada característica.',
  ]),
  herp('Anfibios', 'Pelophylax saharicus', 'Rana verde norteafricana', [
    'Rana verde del norte de África (Ceuta y Melilla), de porte robusto, pliegues dorsolaterales marcados y manchas oscuras sobre fondo verde o pardo.',
  ]),
  herp('Anfibios', 'Rana dalmatina', 'Rana ágil', [
    'Rana parda esbelta con antifaz temporal oscuro bien definido y tímpano grande casi igual al diámetro del ojo.',
    'Patas traseras extraordinariamente largas (al estirarlas hacia delante el talón supera ampliamente el hocico).',
  ]),
  herp('Anfibios', 'Rana iberica', 'Rana patilarga', [
    'Pequeña rana parda endémica ibérica ligada a arroyos de montaña, de tonos pardo rojizos o grisáceos y antifaz temporal oscuro.',
    'Garganta oscura recorrida por una fina línea media blanca y patas traseras largas.',
  ]),
  herp('Anfibios', 'Rana pyrenaica', 'Rana pirenaica', [
    'Rana parda endémica de arroyos fríos de montaña del Pirineo occidental y central.',
    'Antifaz temporal poco contrastado, tímpano pequeño poco visible y vientre liso amarillento o grisáceo sin manchas.',
  ]),
  herp('Anfibios', 'Rana temporaria', 'Rana bermeja', [
    'Rana parda robusta de hocico romo, antifaz temporal oscuro nítido y mancha en «V» invertida tras la cabeza.',
    'Patas traseras relativamente cortas (el talón no supera el hocico) y gran variabilidad cromática (pardo, rojizo, ocre).',
  ]),
  herp('Anfibios', 'Sclerophrys mauritanica', 'Sapo moruno', [
    'Gran sapo norteafricano (Ceuta y Melilla) de piel verrugosa con grandes manchas pardas o rojizas bordeadas de oscuro sobre fondo ocre.',
    'Pupila horizontal y glándulas parotoideas grandes y alargadas.',
  ]),
  // Caudata / Urodela (10 nuevos; ya existen: Pleurodeles waltl, Salamandra salamandra, Triturus marmoratus)
  herp('Anfibios', 'Calotriton arnoldi', 'Tritón del Montseny', [
    'Urodelo endémico exclusivo de torrentes del macizo del Montseny (Cataluña), en peligro crítico.',
    'Piel dorsal pardo chocolate con tubérculos pequeños y vientre blanquecino o grisáceo translúcido sin manchas amarillas.',
  ]),
  herp('Anfibios', 'Calotriton asper', 'Tritón pirenaico', [
    'Tritón endémico de arroyos fríos del Pirineo de piel muy áspera y granulosa (aspecto de lija).',
    'Dorso pardo oscuro o grisáceo con línea vertebral amarilla frecuente y vientre amarillo-anaranjado vivo.',
  ]),
  herp('Anfibios', 'Chioglossa lusitanica', 'Salamandra rabilarga', [
    'Urodelo esbelto endémico del NO ibérico con una cola extraordinariamente larga (hasta dos tercios de su longitud total).',
    'Dorso negro brillante recorrido por dos bandas longitudinales doradas o cobrizas que se funden en la cola.',
  ]),
  herp('Anfibios', 'Ichthyosaura alpestris', 'Tritón alpino', [
    'Tritón de montaña con vientre uniformemente naranja vivo sin manchas negras.',
    'En celo el macho luce dorso azul pizarra, flancos moteados de negro sobre banda blanca y cresta baja blanca y negra alternada.',
  ], ['Triturus alpestris']),
  herp('Anfibios', 'Lissotriton boscai', 'Tritón ibérico', [
    'Pequeño tritón endémico de la mitad occidental ibérica, de dorso pardo oliváceo y vientre naranja brillante con manchas negras en los flancos.',
    'Macho en celo sin cresta dorsal pero con un corto filamento caudal.',
  ]),
  herp('Anfibios', 'Lissotriton helveticus', 'Tritón palmeado', [
    'Pequeño tritón norteño; en fase acuática el macho presenta membranas interdigitales negras muy llamativas en las patas traseras y un largo filamento fino al final de la cola truncada.',
    'Vientre pálido amarillento con pocas o ninguna mancha oscura.',
  ]),
  herp('Anfibios', 'Lissotriton vulgaris', 'Tritón común europeo', [
    'Tritón pequeño con cabeza estrecha con bandas oscuras longitudinales; macho en celo con cresta dorsal continua y festoneada.',
    'Vientre anaranjado en el centro con abundantes manchas negras redondeadas (también en la garganta).',
  ]),
  herp('Anfibios', 'Salamandra algira', 'Salamandra magrebí', [
    'Salamandra norteafricana (y Ceuta) muy próxima a S. salamandra, más grácil y de cola larga.',
    'Cuerpo negro brillante con manchas amarillo intenso y frecuentes manchas rojizas en cabeza y garganta.',
  ]),
  herp('Anfibios', 'Triturus cristatus', 'Tritón crestado', [
    'Gran tritón europeo de piel negra verrugosa finamente punteada de blanco en los flancos.',
    'Vientre amarillo-naranja con grandes manchas negras irregulares; macho en celo con alta cresta dorsal dentada interrumpida en la base de la cola.',
  ]),
  herp('Anfibios', 'Triturus pygmaeus', 'Tritón pigmeo', [
    'Especie endémica del centro y sur ibérico, gemela de menor tamaño de T. marmoratus.',
    'Dorso verde brillante con reticulado negro (hembra con línea vertebral naranja) y vientre claro amarillento con abundante moteado oscuro.',
  ]),
];

export const NURIA_REPTILES: Specimen[] = [
  // Crocodilia (4)
  herp('Reptiles', 'Alligator mississippiensis', 'Aligátor americano', [
    'Cocodriliano de hocico muy ancho y redondeado en «U» y coloración oscura negruzca.',
    'Con la boca cerrada NO se ve el cuarto diente mandibular (queda oculto en una foseta del maxilar superior).',
  ]),
  herp('Reptiles', 'Caiman crocodilus', 'Caimán de anteojos', [
    'Caimán americano de tamaño medio con una marcada cresta ósea transversal entre los ojos que recuerda a unas gafas.',
    'Hocico medianamente ancho y cuarto diente inferior oculto al cerrar la mandíbula.',
  ]),
  herp('Reptiles', 'Crocodylus niloticus', 'Cocodrilo del Nilo', [
    'Gran cocodrilo africano de hocico triangular en «V» y coloración pardo olivácea.',
    'Diagnóstico clave de Crocodylidae: el gran cuarto diente mandibular encaja en una muesca lateral y sobresale claramente con la boca cerrada.',
  ]),
  herp('Reptiles', 'Gavialis gangeticus', 'Gavial del Ganges', [
    'Cocodriliano inconfundible por su hocico extremadamente largo, fino y estrecho adaptado a la captura de peces.',
    'Numerosos dientes afilados entrelazados y protuberancia bulbosa (ghara) en la punta del hocico de los machos adultos.',
  ]),
  // Testudines (10 nuevos; ya existe Mauremys leprosa)
  herp('Reptiles', 'Caretta caretta', 'Tortuga boba', [
    'Tortuga marina común en el Mediterráneo con cabeza muy grande y robusta y caparazón pardo rojizo.',
    'Presenta 5 pares de escudos costales (el primero toca el escudo nucal) y dos uñas en cada aleta anterior.',
  ]),
  herp('Reptiles', 'Chelonia mydas', 'Tortuga verde', [
    'Gran tortuga marina de cabeza pequeña redondeada y caparazón liso ovalado pardo oliváceo.',
    'Solo 4 pares de escudos costales y un único par de escamas prefrontales alargadas entre los ojos.',
  ]),
  herp('Reptiles', 'Dermochelys coriacea', 'Tortuga laúd', [
    'La mayor tortuga marina del mundo; carece de escudos córneos óseos y posee un caparazón coriáceo negro azulado con motas blancas.',
    'Recorrido dorsalmente por 7 quillas longitudinales muy prominentes y aletas enormes sin uñas.',
  ]),
  herp('Reptiles', 'Emys orbicularis', 'Galápago europeo', [
    'Galápago autóctono de caparazón oscuro negruzco o pardo finamente salpicado de puntos o rayitas amarillas radiales.',
    'Cabeza y patas oscuras con punteado amarillo y cola relativamente larga; plastrón con bisagra ligeramente móvil.',
  ]),
  herp('Reptiles', 'Eretmochelys imbricata', 'Tortuga carey', [
    'Tortuga marina de pico estrecho y ganchudo parecido al de un halcón.',
    'Escudos del caparazón claramente imbricados (superpuestos como tejas) con vistoso jaspeado ámbar y pardo, y margen posterior aserrado.',
  ]),
  herp('Reptiles', 'Lepidochelys kempii', 'Tortuga lora', [
    'La tortuga marina más pequeña y amenazada, de caparazón casi circular y gris verdoso.',
    'Presenta 5 pares de escudos costales y 4 escudos inframarginales con poro en el puente.',
  ]),
  herp('Reptiles', 'Lepidochelys olivacea', 'Tortuga golfina', [
    'Tortuga marina pequeña de caparazón gris oliva acorazonado o redondeado.',
    'Única tortuga marina con 6 o más pares de escudos costales (con frecuencia asimétricos).',
  ]),
  herp('Reptiles', 'Mauremys caspica', 'Galápago del Caspio', [
    'Galápago del Mediterráneo oriental pariente cercano de M. leprosa, con finas líneas amarillas continuas a lo largo del cuello y extremidades.',
    'Caparazón pardo oliváceo con líneas claras vermiculadas y sin los ocelos naranjas típicos de M. leprosa.',
  ]),
  herp('Reptiles', 'Testudo graeca', 'Tortuga mora', [
    'Tortuga terrestre de caparazón abombado amarillento con placas bordeadas de negro y escudo supracaudal entero (sin dividir).',
    'Rasgo diagnóstico clave: un espolón o tubérculo cónico grande en la parte posterior de cada muslo y cola sin uña córnea apical.',
  ]),
  herp('Reptiles', 'Testudo hermanni', 'Tortuga mediterránea', [
    'Tortuga terrestre de colores amarillo y negro muy contrastados y escudo supracaudal normalmente dividido en dos.',
    'Diagnóstico clave frente a T. graeca: carece de espolones en los muslos y termina la cola en una clara uña córnea.',
  ]),
  // Squamata — Lacertilia / Sauria (64 nuevos; ya existen Timon lepidus y Tarentola mauritanica)
  herp('Reptiles', 'Acanthodactylus erythrurus', 'Lagartija colirroja', [
    'Lacértido típico de dunas, ramblas y arenales mediterráneos con escamas dorsales aquilladas y dedos con flecos laterales para correr sobre arena.',
    'Juveniles con vistosas bandas longitudinales blancas y negras y cola rojo vivo.',
  ]),
  herp('Reptiles', 'Agama impalearis', 'Agama común norteafricana', [
    'Agámido robusto del norte de África con cabeza triangular ancha, escamas quilladas y cola larga.',
    'Machos en celo con espectacular coloración azul cobalto intensa en cabeza y cuerpo.',
  ]),
  herp('Reptiles', 'Algyroides marchi', 'Lagartija de Valverde', [
    'Pequeña lagartija endémica de las sierras de Cazorla, Segura y Alcaraz.',
    'Escamas dorsales muy grandes, romboidales y fuertemente aquilladas; dorso pardo cobrizo y vientre amarillento.',
  ]),
  herp('Reptiles', 'Anguis fragilis', 'Lución / Culebra de cristal', [
    'Saurio ápodo (lagarto sin patas, NO es serpiente): posee párpados móviles, abertura auditiva y cola frágil con autotomía.',
    'Escamas muy lisas y brillantes de color bronceado, cobrizo o grisáceo.',
  ]),
  herp('Reptiles', 'Chamaeleo chamaeleon', 'Camaleón común', [
    'Saurio arborícola inconfundible con ojos cónicos de movimiento independiente, pies zigodáctilos en pinza y cola prensil.',
    'Casco occipital elevado, cuerpo comprimido lateralmente y notable capacidad de cambio de color.',
  ]),
  herp('Reptiles', 'Chalcides bedriagai', 'Eslizón ibérico', [
    'Escíncido endémico ibérico de cuerpo cilíndrico brillante y patas cortas con cinco dedos bien desarrollados (pentadáctilo).',
    'Dorso pardo grisáceo o bronceado con pequeños ocelos y bandas laterales oscuras.',
  ]),
  herp('Reptiles', 'Chalcides chalcides', 'Eslizón tridáctilo italiano', [
    'Eslizón muy alargado y serpentiforme con cuatro patas diminutas provistas de solo tres dedos.',
    'Escamas muy lisas y brillantes, normalmente con bandas longitudinales oscuras sobre fondo bronceado o oliváceo.',
  ]),
  herp('Reptiles', 'Chalcides coeruleopunctatus', 'Lisneja de La Gomera', [
    'Eslizón endémico de La Gomera y El Hierro (Canarias), de cuerpo brillante pardo oscuro.',
    'Llamativos ocelos azulados en los flancos y cola azul intensa en juveniles y muchos adultos.',
  ]),
  herp('Reptiles', 'Chalcides colosii', 'Eslizón de Colosi', [
    'Eslizón norteafricano (Ceuta y Melilla) de cuerpo alargado, escamas lisas brillantes y patas pentadáctilas.',
    'Dorso bronceado claro flanqueado por bandas dorsolaterales oscuras nítidas.',
  ]),
  herp('Reptiles', 'Chalcides mauritanicus', 'Eslizón moruno', [
    'Pequeño eslizón muy elongado del norte de África (Melilla) de hábitos fosoriales en suelos arenosos.',
    'Patas muy reducidas con número de dedos reducido (2–3 dedos) y cuerpo claro bandeado.',
  ]),
  herp('Reptiles', 'Chalcides minutus', 'Eslizón diminuto', [
    'Eslizón esbelto de pequeño tamaño del norte de África con patas diminutas tridáctilas.',
    'Dorso pardo cobrizo con líneas longitudinales finas.',
  ]),
  herp('Reptiles', 'Chalcides ocellatus', 'Eslizón ocelado', [
    'Eslizón robusto y relativamente grueso con patas pentadáctilas bien desarrolladas.',
    'Dorso pardo arenoso densamente salpicado de ocelos negros con centro blanco dispuestos en bandas transversales.',
  ]),
  herp('Reptiles', 'Chalcides parallelus', 'Eslizón paralelo', [
    'Eslizón norteafricano (y entorno de Melilla) de cuerpo estilizado y dorso recorrido por bandas longitudinales paralelas oscuras y claras.',
    'Extremidades cortas pentadáctilas y escamas lisas brillantes.',
  ]),
  herp('Reptiles', 'Chalcides pseudostriatus', 'Eslizón pseudoestriado', [
    'Eslizón tridáctilo norteafricano muy similar a C. striatus pero de mayor porte.',
    'Cuerpo cilíndrico serpentiforme con bandas longitudinales oscuras muy regulares y patas diminutas de tres dedos.',
  ]),
  herp('Reptiles', 'Chalcides sexlineatus', 'Lisneja grancanaria', [
    'Eslizón endémico de Gran Canaria, muy ágil y de escamas brillantes.',
    'Presenta bandas claras longitudinales en el dorso y una cola frecuentemente azul metálico o verdoso brillante.',
  ]),
  herp('Reptiles', 'Chalcides simonyi', 'Lisneja gigante (Fuerteventura)', [
    'El mayor eslizón de Canarias (Fuerteventura y Lanzarote), de cuerpo muy grueso y pesado.',
    'Coloración oscura pardo negruzca o grisácea con dos hileras de manchas claras en los costados.',
  ]),
  herp('Reptiles', 'Chalcides striatus', 'Eslizón tridáctilo ibérico', [
    'Eslizón ibérico serpentiforme muy estilizado con cuatro patitas minúsculas de tres dedos iguales.',
    'Cuerpo brillante bronceado recorrido de cabeza a cola por 9–13 líneas longitudinales oscuras paralelas.',
  ]),
  herp('Reptiles', 'Chalcides viridanus', 'Lisneja de Tenerife', [
    'Eslizón endémico de Tenerife con dorso pardo cobrizo o verdoso brillante y flancos oscuros.',
    'Cola frecuentemente de tono azulado o verdoso metálico y patas pentadáctilas bien formadas.',
  ]),
  herp('Reptiles', 'Mediodactylus kotschyi', 'Salamanquesa de Kotschy', [
    'Pequeño gecónido del Mediterráneo oriental de dedos finos y acodados sin laminillas ensanchadas en paleta.',
    'Dorso grisáceo con bandas transversales en «W» y tubérculos dorsales aquillados.',
  ], ['Cyrtopodion kotschyi', 'Cyrtodactylus kotschyi']),
  herp('Reptiles', 'Eumeces algeriensis', 'Eslizón argelino', [
    'Gran escíncido robusto norteafricano con cabeza ancha, escamas brillantes y extremidades fuertes de cinco dedos.',
    'Dorso pardo oliváceo adornado con llamativas manchas transversales rojo anaranjado intenso.',
  ]),
  herp('Reptiles', 'Gallotia atlantica', 'Lagarto atlántico', [
    'Pequeño lagarto endémico de Lanzarote y Fuerteventura con escamas dorsales aquilladas.',
    'Machos con brillantes ocelos azul eléctrico alineados a lo largo de los costados.',
  ]),
  herp('Reptiles', 'Gallotia auaritae', 'Lagarto gigante de La Palma', [
    'Lagarto gigante endémico de la isla de La Palma (históricamente considerado extinto y redescubierto).',
    'Gran porte robusto, coloración oscura pardo-negruzca y manchas azuladas laterales.',
  ]),
  herp('Reptiles', 'Gallotia bravoana', 'Lagarto gigante de La Gomera', [
    'Lagarto gigante endémico de los riscos de La Gomera en peligro crítico.',
    'Rasgo diagnóstico muy llamativo: garganta, pecho y bordes de la boca de color blanco marfil puro contrastando con el dorso pardo oscuro.',
  ]),
  herp('Reptiles', 'Gallotia caesaris', 'Lagarto tizón de El Hierro y La Gomera', [
    'Lagarto pequeño-mediano endémico de El Hierro y La Gomera.',
    'Machos adultos con cabeza completamente negra, dorso oscuro y pequeños ocelos azules laterales.',
  ]),
  herp('Reptiles', 'Gallotia galloti', 'Lagarto tizón de Tenerife', [
    'Lagarto endémico de Tenerife y La Palma de tamaño mediano-grande.',
    'Machos inconfundibles con cabeza negra, garganta azulada y grandes manchas azul cobalto brillante en mejillas y flancos.',
  ]),
  herp('Reptiles', 'Gallotia intermedia', 'Lagarto gigante de Tenerife', [
    'Lagarto gigante endémico de acantilados costeros de Tenerife.',
    'Dorso pardo oscuro moteado con manchas amarillentas y grandes ocelos azul pálido en los costados.',
  ]),
  herp('Reptiles', 'Gallotia simonyi', 'Lagarto gigante de El Hierro', [
    'Emblemático lagarto gigante endémico de El Hierro (hasta 60 cm).',
    'Cuerpo robusto gris negruzco con dos filas de grandes manchas amarillo-anaranjadas en los flancos.',
  ]),
  herp('Reptiles', 'Gallotia stehlini', 'Lagarto gigante de Gran Canaria', [
    'El mayor lagarto vivo de Canarias (hasta 80 cm), endémico de Gran Canaria.',
    'Cabeza enorme y muy ancha, dorso pardo grisáceo oscuro y papada/garganta frecuentemente de color naranja rojizo.',
  ]),
  herp('Reptiles', 'Hemidactylus turcicus', 'Salamanquesa rosada', [
    'Gecónido nocturno de piel translúcida rosada o crema salpicada de pequeños tubérculos blanquecinos y manchas pardas.',
    'Dedos con uñas visibles en todos ellos y laminillas adhesivas divididas en dos filas; cola anillada de blanco y oscuro.',
  ]),
  herp('Reptiles', 'Iberolacerta aranica', 'Lagartija aranesa', [
    'Lagartija de alta montaña endémica del Valle de Arán (Pirineos).',
    'Dorso pardo grisáceo con banda vertebral oscura, vientre blanquecino sin manchas y escama rostral en contacto con la internasal.',
  ]),
  herp('Reptiles', 'Iberolacerta aurelioi', 'Lagartija pallaresa', [
    'Endemismo pirenaico de alta montaña (Pallars, Andorra y Ariège).',
    'Vientre de tono amarillo vivo característico (frente al vientre blanco de I. bonnali) y dorso pardo con retículo oscuro.',
  ]),
  herp('Reptiles', 'Iberolacerta bonnali', 'Lagartija pirenaica', [
    'Lagartija endémica de roquedos alpinos del Pirineo central y occidental.',
    'Dorso gris parduzco con bandas laterales oscuras bien definidas y vientre blanco azulado o grisáceo sin manchas negras.',
  ]),
  herp('Reptiles', 'Iberolacerta cyreni', 'Lagartija carpetana', [
    'Lagartija endémica de las cumbres del Sistema Central (Guadarrama, Gredos, Béjar).',
    'Machos en celo con vivo dorso verde brillante reticulado de negro y ocelos azules en las axilas.',
  ]),
  herp('Reptiles', 'Iberolacerta galani', 'Lagartija leonesa / de Galán', [
    'Lagartija de montaña endémica de los Montes de León (Segundera, Teleno, Trevinca).',
    'Mayor tamaño dentro del género y llamativa serie de ocelos azules brillantes en los hombros y costados.',
  ]),
  herp('Reptiles', 'Iberolacerta martinezricai', 'Lagartija batueca', [
    'Endemismo muy localizado de la Peña de Francia y sierra de las Batuecas (Salamanca).',
    'Dorso pardo con tonos verdosos en el macho, reticulado oscuro y ocelos axilares azules.',
  ]),
  herp('Reptiles', 'Iberolacerta monticola', 'Lagartija serrana', [
    'Lagartija de montaña endémica del NO ibérico (Cordillera Cantábrica, Galicia y Serra da Estrela).',
    'Machos con dorso verde esmeralda intensamente moteado de negro y vientre azulado o amarillento con puntos negros.',
  ]),
  herp('Reptiles', 'Iguana iguana', 'Iguana verde', [
    'Gran saurio americano arborícola de color verde intenso con cola muy larga anillada de negro.',
    'Inconfundible cresta dorsal de espinas blandas, gran papada gular y una enorme escama circular bajo el tímpano.',
  ]),
  herp('Reptiles', 'Lacerta agilis', 'Lagarto ágil', [
    'Lagarto robusto de cabeza corta y alta, presente en España solo en prados subalpinos del Pirineo (Valle de Arán y Cerdaña).',
    'Machos en celo con flancos verde brillante y banda dorsal parda con ocelos claros.',
  ]),
  herp('Reptiles', 'Lacerta bilineata', 'Lagarto verde occidental', [
    'Gran lagarto de vibrante color verde esmeralda presente en el tercio norte peninsular.',
    'Machos en época reproductora con garganta azul celeste intensa; juveniles pardos con líneas claras.',
  ]),
  herp('Reptiles', 'Lacerta schreiberi', 'Lagarto verdinegro', [
    'Lagarto endémico del cuadrante NO y sierras húmedas ibéricas.',
    'Macho en celo inconfundible: cuerpo verde brillante finamente moteado de negro con la cabeza y garganta completamente azul cobalto.',
  ]),
  herp('Reptiles', 'Lacerta viridis', 'Lagarto verde oriental', [
    'Gran lagarto europeo de brillante coloración verde uniforme finamente punteada de negro y cola muy larga.',
    'Machos en primavera con garganta azul intensa.',
  ]),
  herp('Reptiles', 'Podarcis bocagei', 'Lagartija de Bocage', [
    'Lagartija endémica del NO ibérico, de porte relativamente robusto y cabeza alta (no aplanada).',
    'Machos con dorso verde vivo y costados pardos; hembras pardas con bandas dorsolaterales claras bien definidas.',
  ]),
  herp('Reptiles', 'Podarcis carbonelli', 'Lagartija de Carbonell', [
    'Endemismo ibérico occidental (Sistema Central occidental y dunas atlánticas).',
    'Rasgo diagnóstico de los machos: costados de color verde brillante mientras el dorso permanece pardo (inverso a P. bocagei).',
  ]),
  herp('Reptiles', 'Podarcis guadarramae', 'Lagartija de Guadarrama', [
    'Lagartija rupícola muy aplanada del complejo P. hispanica, propia del Sistema Central y mitad norte.',
    'Coloración gris parduzca críptica con reticulado oscuro y garganta blanquecina punteada.',
  ]),
  herp('Reptiles', 'Podarcis hispanica', 'Lagartija ibérica', [
    'Lagartija ágil y esbelta de cuerpo y cabeza aplanados típica de muros y roquedos mediterráneos (SE ibérico y Comunitat Valenciana).',
    'Dorso pardo grisáceo con bandas o reticulado oscuro, sin colores verdes intensos.',
  ]),
  herp('Reptiles', 'Podarcis lilfordi', 'Lagartija balear', [
    'Lagartija endémica de islotes costeros de Mallorca, Menorca y Cabrera.',
    'Gran diversidad cromática entre islotes, con frecuentes poblaciones melánicas casi negras y vientre azulado.',
  ]),
  herp('Reptiles', 'Podarcis liolepis', 'Lagartija parda / catalana', [
    'Lagartija del complejo P. hispanica distribuida por el cuadrante NE y Comunitat Valenciana.',
    'Cabeza medianamente aplanada, dorso pardo reticulado y vientre frecuentemente blanquecino o anaranjado en machos.',
  ]),
  herp('Reptiles', 'Podarcis muralis', 'Lagartija roquera', [
    'Lagartija de muros y rocas del tercio norte y montañas ibéricas.',
    'Dorso pardo grisáceo con marcado reticulado negro y vientre blanco, rojizo o anaranjado con abundantes manchas negras en la garganta.',
  ]),
  herp('Reptiles', 'Podarcis pityusensis', 'Lagartija de las Pitiusas', [
    'Lagartija endémica de Ibiza, Formentera y sus islotes.',
    'Porte robusto con dorso frecuentemente verde vivo o azulado, bandas oscuras y vientre anaranjado o azulado.',
  ]),
  herp('Reptiles', 'Podarcis siculus', 'Lagartija italiana', [
    'Lagartija grande, esbelta y de cabeza alta, originaria de Italia e introducida en puntos de España (Menorca, costas).',
    'Dorso verde hierba brillante con banda vertebral reticulada de negro y vientre blanco inmaculado.',
  ], ['Podarcis sicula']),
  herp('Reptiles', 'Podarcis tauricus', 'Lagartija táurica / de los Balcanes', [
    'Lagartija del sureste europeo de hábitos más terrestres y cabeza alta.',
    'Dorso verde brillante flanqueado por bandas dorsolaterales claras y costados pardos manchados de negro.',
  ]),
  herp('Reptiles', 'Podarcis vaucheri', 'Lagartija andaluza', [
    'Lagartija del sur ibérico y norte de África segregada de P. hispanica.',
    'Cabeza menos aplanada, frecuentes tonos verdosos en el dorso de los machos y moteado negro en garganta.',
  ]),
  herp('Reptiles', 'Psammodromus algirus', 'Lagartija colilarga', [
    'Lacértido muy abundante en matorrales mediterráneos con cola extraordinariamente larga (más del doble del cuerpo) y escamas dorsales grandes, imbricadas y fuertemente aquilladas.',
    'Dos líneas dorsolaterales amarillo-crema muy nítidas; machos en celo con lados de la cabeza rojo anaranjado.',
  ]),
  herp('Reptiles', 'Psammodromus hispanicus', 'Lagartija cenicienta', [
    'Pequeña lagartija terrestre del este y sureste ibérico con escamas dorsales grandes y fuertemente aquilladas.',
    'Coloración críptica pardo cenicienta con cuatro líneas claras longitudinales interrumpidas por manchitas oscuras.',
  ]),
  herp('Reptiles', 'Psammodromus occidentalis', 'Lagartija cenicienta occidental', [
    'Especie endémica de la mitad occidental ibérica segregada de P. hispanicus.',
    'Escamas dorsales fuertemente aquilladas, cuerpo grácil pardo arenoso y carece habitualmente de la escama supralabial subocular típica de P. hispanicus.',
  ]),
  herp('Reptiles', 'Saurodactylus mauritanicus', 'Salamanquesa magrebí', [
    'Pequeñísimo gecónido norteafricano (y Melilla) de dedos rectos sin almohadillas adhesivas ensanchadas.',
    'Coloración pardo rosada o arenosa salpicada de puntitos blancos y línea oscura desde el hocico al ojo.',
  ]),
  herp('Reptiles', 'Scelarcis perspicillata', 'Lagartija de Marruecos', [
    'Pequeña lagartija rupícola norteafricana introducida en Menorca.',
    'Rasgo diagnóstico único: párpado inferior con una ventana transparente («gafas») que le permite ver con el ojo cerrado; dorso gris azulado o verdoso.',
  ]),
  herp('Reptiles', 'Tarentola angustimentalis', 'Perinquén majorero', [
    'Salamanquesa endémica de Fuerteventura y Lanzarote de color gris claro arenoso.',
    'Iris dorado amarillento y banda vertebral clara bordeada de manchas oscuras.',
  ]),
  herp('Reptiles', 'Tarentola boettgeri', 'Perinquén de Boettger', [
    'Salamanquesa endémica de Gran Canaria y El Hierro de tono pardo oscuro.',
    'Banda dorsal clara más o menos continua y tubérculos dorsales relativamente suaves.',
  ]),
  herp('Reptiles', 'Tarentola delalandii', 'Perinquén común (Tenerife y La Palma)', [
    'Salamanquesa endémica de Tenerife y La Palma de color grisáceo con bandas transversales oscuras.',
    'Iris anaranjado o cobrizo y tubérculos dorsales cónicos bien marcados.',
  ]),
  herp('Reptiles', 'Tarentola gomerensis', 'Perinquén gomero', [
    'Salamanquesa endémica de La Gomera de dorso gris oscuro casi uniforme con motitas blancas.',
    'Iris cobrizo rojizo y bandas transversales oscuras en la espalda.',
  ]),
  herp('Reptiles', 'Timon nevadensis', 'Lagarto bético / de Sierra Nevada', [
    'Gran lagarto endémico del sureste semiárido ibérico (Almería, Murcia, Alicante, Granada), segregado de T. lepidus.',
    'Tonalidad más grisácea o pardo olivácea (menos verde brillante) y ocelos azules laterales más pequeños.',
  ]),
  herp('Reptiles', 'Timon tangitanus', 'Lagarto ocelado norteafricano', [
    'Gran lagarto norteafricano pariente del lagarto ocelado ibérico.',
    'Dorso verdoso reticulado de negro y filas de vistosos ocelos azul turquesa en los flancos.',
  ]),
  herp('Reptiles', 'Zootoca vivipara', 'Lagartija de turbera', [
    'Lacértido de prados húmedos y turberas del norte peninsular y Pirineos (vivípara en la mayoría de Europa, ovípara en la población cantábrico-pirenaica).',
    'Cuerpo robusto pardo con banda vertebral oscura, cuello grueso y vientre anaranjado punteado de negro en el macho.',
  ]),
  // Squamata — Serpentes y Amphisbaenia (24 nuevos; ya existe Malpolon monspessulanus)
  herp('Reptiles', 'Psammophis schokari', 'Culebra de arena / de Schokar', [
    'Ofidio norteafricano muy estilizado y veloz, de cabeza estrecha con banda oscura a través del ojo.',
    'Dorso arenoso claro frecuentemente con rayas longitudinales pardas y escamas lisas.',
  ]),
  herp('Reptiles', 'Blanus cinereus', 'Culebrilla ciega', [
    'Anfisbénido endémico ibérico de hábitos estrictamente subterráneos y aspecto de lombriz rosada o violácea.',
    'Cuerpo cilíndrico sin patas rodeado de anillos transversales regulares, ojos diminutos bajo la piel y cola roma que imita la cabeza.',
  ]),
  herp('Reptiles', 'Blanus mariae', 'Culebrilla ciega de María', [
    'Anfisbénido endémico del suroeste ibérico segregado de B. cinereus.',
    'Cuerpo cilíndrico anillado de color rosado-violáceo, hocico excavador reforzado y ojos vestigiales.',
  ]),
  herp('Reptiles', 'Blanus tingitanus', 'Culebrilla ciega norteafricana', [
    'Anfisbénido del norte de Marruecos y Ceuta, de cuerpo cilíndrico anillado pardo-violáceo y hábitos fosoriales.',
    'Cabeza redondeada excavadora sin diferenciación de cuello y cola corta obtusa.',
  ]),
  herp('Reptiles', 'Coronella austriaca', 'Culebra lisa europea', [
    'Colúbrido pequeño y esbelto de escamas totalmente lisas y pupila redonda.',
    'Antifaz oscuro desde el hocico pasando por el ojo hasta el cuello y dos hileras de manchas oscuras alternas en el dorso gris-parduzco.',
  ]),
  herp('Reptiles', 'Coronella girondica', 'Culebra lisa meridional', [
    'Culebra mediterránea de hábitos crepusculares, escamas lisas y pupila redonda.',
    'Característica banda oscura en «U» sobre el hocico uniendo ambos ojos, barras transversales oscuras en el dorso y vientre ajedrezado en blanco/amarillo y negro.',
  ]),
  herp('Reptiles', 'Dolichophis jugularis', 'Culebra negra oriental', [
    'Gran culebra ágil del Mediterráneo oriental de escamas lisas y pupila redonda.',
    'Adultos de color negro brillante uniforme por el dorso con garganta y vientre rojizos.',
  ]),
  herp('Reptiles', 'Hemorrhois hippocrepis', 'Culebra de herradura', [
    'Culebra mediterránea esbelta y rápida con inconfundible marca oscura en forma de herradura en la nuca.',
    'Dorso amarillento o grisáceo con una gran fila central de manchas redondeadas negras/castañas en cadena; pupila redonda.',
  ], ['Coluber hippocrepis']),
  herp('Reptiles', 'Hierophis viridiflavus', 'Culebra verdiamarilla', [
    'Culebra grande y muy ágil presente en el Pirineo y norte peninsular, de pupila redonda y escamas lisas.',
    'Diseño llamativo verde amarillento densamente manchado y barrado de negro.',
  ]),
  herp('Reptiles', 'Macroprotodon brevis', 'Culebra de cogulla occidental', [
    'Pequeña culebra nocturna ibérica de cabeza aplanada y collar negro incompleto («cogulla») en la nuca.',
    'Línea oscura desde el ojo a la comisura bucal, dorso gris-parduzco finamente moteado y vientre ajedrezado.',
  ]),
  herp('Reptiles', 'Macroprotodon cucullatus', 'Culebra de cogulla', [
    'Culebra pequeña norteafricana e introducida en Baleares (Mallorca y Menorca), con banda nucal oscura en capucha.',
    'Escamas lisas, dorso pardo arenoso y ojos con pupila redonda ligeramente oval.',
  ]),
  herp('Reptiles', 'Naja naja', 'Cobra de anteojos', [
    'Elápido venenoso asiático inconfundible por desplegar una amplia capucha cervical al sentirse amenazada.',
    'Cara dorsal de la capucha marcada por un característico dibujo binocular en forma de «anteojos».',
  ]),
  herp('Reptiles', 'Natrix astreptophora', 'Culebra de collar mediterránea', [
    'Especie ibérica segregada de N. natrix, de escamas fuertemente aquilladas y ojos con iris intensamente rojo.',
    'Juveniles con nítido collar blanco/amarillo y negro en la nuca que suele difuminarse en adultos gris oliváceos.',
  ]),
  herp('Reptiles', 'Natrix maura', 'Culebra viperina', [
    'Culebra semiacuática muy común en ríos y acequias, de escamas muy aquilladas y pupila redonda.',
    'Imita a las víboras con un diseño dorsal en zigzag oscuro y ocelos laterales claros, y aplana la cabeza al sentirse amenazada (inofensiva).',
  ]),
  herp('Reptiles', 'Natrix natrix', 'Culebra de collar europea', [
    'Culebra acuática europea de escamas aquilladas, pupila redonda y llamativo collar amarillo o blanco bordeado de negro tras la cabeza.',
    'Dorso gris verdoso con barras negras verticales en los costados.',
  ]),
  herp('Reptiles', 'Zamenis scalaris', 'Culebra de escalera', [
    'Culebra mediterránea robusta de hocico puntiagudo y pupila redonda.',
    'Juveniles con diseño dorsal negro en «escalera de mano» que en adultos se transforma en dos nítidas líneas longitudinales negras paralelas.',
  ], ['Rhinechis scalaris']),
  herp('Reptiles', 'Trogonophis wiegmanni', 'Culebrilla mora', [
    'Anfisbénido norteafricano (Ceuta, Melilla e islas Chafarinas) de cuerpo grueso anillado.',
    'Inconfundible diseño ajedrezado de manchas cuadradas negras sobre fondo amarillo vivo o blanquecino.',
  ]),
  herp('Reptiles', 'Vipera ammodytes', 'Víbora cornuda europea', [
    'Víbora del sureste europeo con un prominente cuerno blando cubierto de escamas en la punta del hocico.',
    'Cabeza triangular cubierta de pequeñas escamas, pupila vertical y marcada banda dorsal en zigzag oscuro.',
  ]),
  herp('Reptiles', 'Vipera aspis', 'Víbora áspid', [
    'Víbora del Pirineo y tercio noreste ibérico de hocico ligeramente respingón, cabeza triangular y pupila vertical.',
    'Diseño dorsal formado habitualmente por barras transversales oscuras (no zigzag continuo tan marcado como en V. latastei).',
  ]),
  herp('Reptiles', 'Vipera latastei', 'Víbora hocicuda', [
    'La víbora más extendida de la península Ibérica y Comunitat Valenciana, con característico apéndice nasal respingón muy evidente.',
    'Pupila vertical, cabeza triangular cubierta de escamitas pequeñas, cola corta y nítido zigzag pardo-negro a lo largo del dorso grisáceo.',
  ], ['Vipera latasti']),
  herp('Reptiles', 'Vipera seoanei', 'Víbora de Seoane', [
    'Víbora endémica de la España húmeda atlántica (Galicia, Cornisa Cantábrica y norte de Portugal).',
    'Hocico plano (sin respingo), pupila vertical, cabeza triangular y enorme polimorfismo (zigzag, bilineada, uniforme o melánica).',
  ]),
  herp('Reptiles', 'Xerotyphlops vermicularis', 'Culebra ciega europea', [
    'Pequeña serpiente excavadora del Mediterráneo oriental de aspecto vermiforme y escamas lisas muy brillantes.',
    'Color rosado-parduzco uniforme, ojos reducidos a dos puntitos oscuros y cola muy corta terminada en pequeña espina.',
  ], ['Typhlops vermicularis']),
  herp('Reptiles', 'Zamenis longissimus', 'Culebra de Esculapio', [
    'Gran colúbrido esbelto y trepador (presente en el Pirineo y norte peninsular) de escamas lisas y pupila redonda.',
    'Coloración pardo olivácea uniforme con finas rayitas blancas en los bordes de algunas escamas y vientre amarillo pálido.',
  ]),
  herp('Reptiles', 'Zamenis situla', 'Culebra leopardo / de Situla', [
    'Espectacular colúbrido del Mediterráneo oriental de escamas lisas y pupila redonda.',
    'Dorso gris claro adornado con grandes manchas o bandas rojo ladrillo intensamente bordeadas de negro.',
  ], ['Elaphe situla']),
];
