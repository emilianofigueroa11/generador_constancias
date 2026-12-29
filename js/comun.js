// ============================================
// CODIGO COMPARTIDO
// ============================================

/*
   Lo que usan las dos paginas: el generador de
   constancias (index.html) y el pase de lista
   (asistencia.html).

   Vive aparte por una razon concreta: el pase de
   lista escribe la columna de asistencia y el
   generador la lee.

   Si cada pagina tuviera su propia copia de estas
   listas, el dia que una cambiara el pase de lista
   escribiria un valor que el generador rechaza, y
   nadie se enteraria hasta que faltaran
   constancias.
*/

// ============================================
// COLUMNAS RECONOCIDAS DEL ARCHIVO
// ============================================

/*
   Cada campo acepta varios encabezados posibles,
   para no obligar a escribirlos de una forma exacta.

   La comparacion ignora acentos y mayusculas.
*/

const COLUMNAS = {
    nombre: [
        'nombre',
        'nombres',
        'nombre del participante',
        'nombre completo',
        'nombre(s)',
        'nombre y apellidos',
        'nombre completo del participante',
        'participante'
    ],
    rol: [
        'rol',
        'tipo',
        'participacion',
        'tipo de participacion',
        'tipo de participante'
    ],
    evento: [
        'evento',
        'nombre del evento',
        'curso',
        'taller'
    ],

    /*
       Que palabra usar en 'como ASISTENTE en el
       evento': evento, ponencia, capacitacion...

       No se llama 'tipo' porque esa palabra ya es
       sinonimo de 'rol', y dos campos no pueden
       responder al mismo encabezado.
    */

    actividad: [
        'actividad',
        'tipo de actividad',
        'tipo de evento'
    ],
    detalles: [
        'detalles',
        'detalle',
        'fecha y lugar',
        'fecha',
        'lugar',
        'sede'
    ],
    firmante: [
        'firmante',
        'firma',
        'nombre firmante',
        'nombre del firmante'
    ],
    cargo: [
        'cargo',
        'puesto',
        'cargo firmante'
    ],

    /*
       La segunda firma.

       normalizarEncabezado() no toca los numeros, asi
       que 'firmante2' nunca se confunde con 'firmante'.

       'firma 2' y 'firmante 2' con espacio tambien
       entran, porque los espacios repetidos ya se
       colapsaron antes de comparar.
    */

    firmante2: [
        'firmante2',
        'firmante 2',
        'firma2',
        'firma 2',
        'segundo firmante',
        'nombre firmante 2',
        'nombre del segundo firmante'
    ],
    cargo2: [
        'cargo2',
        'cargo 2',
        'puesto2',
        'puesto 2',
        'cargo firmante 2',
        'segundo cargo',
        'cargo del segundo firmante'
    ],
    email: [
        'email',
        'e-mail',
        'mail',
        'correo',
        'correo electronico',
        'direccion de correo electronico',
        'correo institucional'
    ],
    asistio: [
        'asistio',
        'asistencia',
        'confirmado',
        'confirmada',
        'confirmacion',
        'validado',
        'validada',
        'valido',
        'presente'
    ]
};


// ============================================
// VALORES QUE CUENTAN COMO "SI ASISTIO"
// ============================================

/*
   Cada quien marca la asistencia a su manera, y
   SheetJS entrega lo que encuentra: una casilla de
   Sheets llega como el booleano true, y un 1 llega
   como numero.

   normalizar() los convierte a texto, asi que
   todos caben en la misma lista.
*/

const RESPUESTAS_SI = [
    'si',
    's',
    'x',
    '1',
    'true',
    'verdadero',
    'v',
    'ok',
    'yes',
    'y',
    'asistio',
    'si asistio',
    'presente',
    'confirmado'
];


// ============================================
// NORMALIZAR TEXTO
// ============================================

/*
   Quita acentos y mayusculas para poder comparar
   encabezados y roles sin importar como los
   hayan escrito.
*/

function normalizar(texto) {

    return String(texto === null || texto === undefined ? '' : texto)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();

}


// ============================================
// NORMALIZAR UN ENCABEZADO
// ============================================

/*
   normalizar() quita acentos, pero no los signos.

   Un encabezado de Google Forms casi siempre viene
   como pregunta ("Asistio?" con sus signos), asi que
   sin esto nunca coincidiria con la lista.

   Tambien colapsa los espacios repetidos, que
   aparecen solos al copiar y pegar.

   Es solo para encabezados: los roles se siguen
   comparando con normalizar() a secas, porque ahi
   los signos pueden ser parte de la frase.
*/

function normalizarEncabezado(texto) {

    return normalizar(texto)
        .replace(/[¿?¡!:.]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

}


// ============================================
// MARCARON LA ASISTENCIA?
// ============================================

/*
   Cualquier otro valor, incluido el vacio, cuenta
   como NO confirmada.

   Una celda en blanco significa que nadie lo ha
   validado todavia, y lo seguro es no generar la
   constancia.
*/

function esAfirmativo(valor) {

    return RESPUESTAS_SI.indexOf(normalizar(valor)) !== -1;

}


// ============================================
// CAMPO CSV
// ============================================

function csvCampo(valor) {

    const texto = String(valor === null || valor === undefined ? '' : valor);

    return /[",\r\n]/.test(texto)
        ? '"' + texto.replace(/"/g, '""') + '"'
        : texto;

}


// ============================================
// DESCARGAR UN BLOB
// ============================================

function descargarBlob(blob, nombreArchivo) {

    const url = URL.createObjectURL(blob);

    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download = nombreArchivo;

    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);

    setTimeout(() => URL.revokeObjectURL(url), 1500);

}
