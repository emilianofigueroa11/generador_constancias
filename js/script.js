// ============================================
// GENERADOR DE CONSTANCIAS
// ============================================

/*
   Dos modos de trabajo:

   - Manual: una constancia a la vez, como siempre.

   - Masivo: un .csv o .xlsx produce un .zip con
     todas las constancias en PDF.

   Los datos comunes (evento, detalles, firmante,
   cargo y la imagen de la firma) salen del panel.

   El archivo solo necesita traer lo que cambia
   de una persona a otra.
*/


// ============================================
// MEDIDAS DE LA HOJA
// ============================================

/*
   A4 horizontal a 96 DPI.

   Debe coincidir con el style del
   #constancia-container en el HTML.
*/

const ANCHO_PX = 1123;
const ALTO_PX = 794;


// ============================================
// ROLES
// ============================================

/*
   El <select> del panel guarda la frase completa,
   pero en el Excel la gente escribe solo la palabra.

   Aqui traducimos de una a otra.
*/

const FRASES_ROL = {
    'asistente': 'su valiosa participación como ASISTENTE',
    'ponente': 'su destacada participación como PONENTE',
    'organizador': 'su colaboración como ORGANIZADOR',
    'moderador': 'su participación como MODERADOR'
};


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
// COLUMNAS QUE SE IGNORAN EN SILENCIO
// ============================================

/*
   Google Forms agrega columnas de servicio que no
   son campos de la constancia, pero tampoco son un
   error de quien armo el archivo.

   Sin esta lista el resumen se llena de avisos
   inutiles.

   El codigo de asistencia se valida en la hoja de
   calculo, no aqui.
*/

const IGNORAR_SILENCIO = [
    'marca temporal',
    'timestamp',
    'hora de inicio',
    'hora de finalizacion',
    'puntuacion',
    'score',
    'id de respuesta',
    'codigo',
    'codigo de asistencia',
    'clave de asistencia'
];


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
// ESTADO DEL MODO MASIVO
// ============================================

let filasCargadas = [];
let columnasIgnoradas = [];
let cancelarLote = false;
let loteEnCurso = false;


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
// EL ARCHIVO TRAE COLUMNA DE ASISTENCIA?
// ============================================

/*
   Esto se mira en los encabezados crudos, no en la
   fila ya mapeada.

   mapearFila() descarta los valores vacios, asi que
   una fila con la asistencia en blanco no genera la
   llave 'asistio' y seria imposible distinguirla de
   un archivo que no trae la columna.
*/

function hayColumnaAsistencia(crudas) {

    return crudas.some(cruda =>
        Object.keys(cruda).some(encabezado =>
            COLUMNAS.asistio.indexOf(normalizarEncabezado(encabezado)) !== -1));

}


// ============================================
// OBTENER jsPDF
// ============================================

/*
   Antes esto se desestructuraba en la primera linea
   del archivo.

   Si el CDN fallaba, el script entero se rompia y
   ni la vista previa funcionaba.

   Ahora se pide solo cuando hace falta.
*/

function obtenerJsPDF() {

    if (!window.jspdf || !window.jspdf.jsPDF) {

        throw new Error(
            'No se pudo cargar jsPDF. Revisa tu conexión a internet.'
        );

    }

    return window.jspdf.jsPDF;

}


function verificarLibreria(objeto, nombre) {

    if (!objeto) {

        throw new Error(
            'No se pudo cargar ' + nombre +
            '. Revisa tu conexión a internet.'
        );

    }

}


// ============================================
// CARGAR FIRMA
// ============================================

function cargarFirma(event) {

    const input = event.target;

    if (input.files && input.files[0]) {

        const reader = new FileReader();

        reader.onload = function (e) {

            document.getElementById('displayImgFirma').src = e.target.result;

        };

        reader.readAsDataURL(input.files[0]);

    }

}


// ============================================
// DATOS DEL PANEL
// ============================================

/*
   Lee los seis campos del panel y los devuelve
   como objeto. Son los valores comunes del lote.
*/

function obtenerDatosPanel() {

    return {
        nombre: document.getElementById('inputNombre').value,
        rol: document.getElementById('inputRol').value,
        evento: document.getElementById('inputEvento').value,
        detalles: document.getElementById('inputDetalles').value,
        firmante: document.getElementById('inputFirmaNombre').value,
        cargo: document.getElementById('inputFirmaCargo').value
    };

}


// ============================================
// PINTAR LA CONSTANCIA
// ============================================

/*
   Escribe un objeto de datos en la hoja.

   La usan los dos modos: el manual con lo que hay
   en el panel, y el masivo con cada fila.
*/

function pintarConstancia(datos) {

    const displayNombre = document.getElementById('displayNombre');

    const nombre = datos.nombre || '';


    // ========================================
    // TEXTOS
    // ========================================

    displayNombre.textContent = nombre || 'Nombre del Participante';

    document.getElementById('displayRol').textContent =
        frasePorRol(datos.rol);

    document.getElementById('displayEvento').textContent =
        datos.evento || '';

    document.getElementById('displayDetalles').textContent =
        datos.detalles || '';

    document.getElementById('displayFirmaNombre').textContent =
        datos.firmante || '';

    document.getElementById('displayFirmaCargo').textContent =
        datos.cargo || '';


    // ========================================
    // AJUSTE DEL NOMBRE
    // ========================================

    displayNombre.classList.remove(
        'nombre-largo',
        'nombre-muy-largo',
        'nombre-extremo'
    );

    if (nombre.length > 50) {

        displayNombre.classList.add('nombre-extremo');

    }

    else if (nombre.length > 40) {

        displayNombre.classList.add('nombre-muy-largo');

    }

    else if (nombre.length > 30) {

        displayNombre.classList.add('nombre-largo');

    }

}


// ============================================
// FRASE DEL ROL
// ============================================

/*
   "PONENTE" se convierte en la frase larga.

   Si escribieron otra cosa, se respeta tal cual,
   para que puedan poner una frase propia.
*/

function frasePorRol(valor) {

    if (!valor) {
        return '';
    }

    const clave = normalizar(valor);

    return FRASES_ROL[clave] || valor;

}


// ============================================
// ACTUALIZAR CONSTANCIA (MODO MANUAL)
// ============================================

function actualizarConstancia() {

    pintarConstancia(obtenerDatosPanel());

}


// ============================================
// ESPERAR A QUE EL NAVEGADOR TERMINE DE
// RENDERIZAR
// ============================================

function esperarRenderizado() {

    return new Promise(resolve => {

        requestAnimationFrame(() => {

            requestAnimationFrame(() => {

                resolve();

            });

        });

    });

}


// ============================================
// NOMBRE DEL ARCHIVO PDF
// ============================================

function nombreArchivoPdf(nombre) {

    let base = String(nombre || 'participante')

        .normalize('NFD')

        .replace(/[\u0300-\u036f]/g, '')

        .replace(/[^a-z0-9]/gi, '_')

        .replace(/_+/g, '_')

        .replace(/^_+|_+$/g, '')

        .toLowerCase();


    if (!base) {
        base = 'participante';
    }

    return 'Constancia_GCTC_' + base + '.pdf';

}


// ============================================
// GENERAR EL PDF DE LA HOJA ACTUAL
// ============================================

/*
   Devuelve un Blob, no lo descarga.

   Asi el mismo codigo sirve para la descarga
   individual y para meterlo en el ZIP.
*/

async function generarPdfBlob() {

    const JsPDFCtor = obtenerJsPDF();

    verificarLibreria(window.html2canvas, 'html2canvas');

    const elemento = document.getElementById('constancia-container');


    // ========================================
    // ESPERAR FUENTES Y RENDERIZADO
    // ========================================

    if (document.fonts && document.fonts.ready) {

        await document.fonts.ready;

    }

    await esperarRenderizado();


    // ========================================
    // RASTERIZAR
    // ========================================

    const canvas = await html2canvas(elemento, {

        scale: 2,

        useCORS: true,

        allowTaint: true,

        backgroundColor: '#ffffff',

        logging: false,

        width: ANCHO_PX,

        height: ALTO_PX,

        windowWidth: ANCHO_PX,

        windowHeight: ALTO_PX

    });


    const imgData = canvas.toDataURL('image/png');


    /*
       Liberamos el canvas de inmediato.

       En un lote de cientos de constancias esto
       es la diferencia entre que termine y que
       la pestaña se quede sin memoria.
    */

    canvas.width = 0;
    canvas.height = 0;


    // ========================================
    // ARMAR EL PDF
    // ========================================

    const pdf = new JsPDFCtor({

        orientation: 'landscape',

        unit: 'mm',

        format: 'a4',

        /*
           Sin esto jsPDF guarda la imagen SIN comprimir
           y cada constancia pesa casi 14 MB.

           Con compresion pesa unos 150 KB, y como es
           Flate (sin perdida) no se pierde nada de
           calidad: es la misma imagen.
        */

        compress: true

    });

    pdf.addImage(
        imgData,
        'PNG',
        0,
        0,
        pdf.internal.pageSize.getWidth(),
        pdf.internal.pageSize.getHeight()
    );

    return pdf.output('blob');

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


// ============================================
// DESCARGAR PDF INDIVIDUAL
// ============================================

async function descargarPDF() {

    const btn = document.getElementById('btnDownload');

    const textoOriginal = btn.innerHTML;

    btn.disabled = true;
    btn.innerHTML = 'Generando...';

    btn.classList.add('opacity-75', 'cursor-not-allowed');


    try {

        const datos = obtenerDatosPanel();

        pintarConstancia(datos);

        const blob = await generarPdfBlob();

        descargarBlob(blob, nombreArchivoPdf(datos.nombre));

    }

    catch (err) {

        console.error('Error:', err);

        alert(
            err && err.message
                ? err.message
                : 'Hubo un error al generar el PDF.'
        );

    }

    restaurarBoton(btn, textoOriginal);

}


// ============================================
// RESTAURAR BOTÓN
// ============================================

function restaurarBoton(btn, textoOriginal) {

    btn.disabled = false;
    btn.innerHTML = textoOriginal;

    btn.classList.remove('opacity-75', 'cursor-not-allowed');

}


// ============================================
// ============================================
// MODO MASIVO
// ============================================
// ============================================


// ============================================
// LEER EL ARCHIVO (.csv o .xlsx)
// ============================================

function cargarArchivoMasivo(event) {

    const archivo = event.target.files && event.target.files[0];

    if (!archivo) {
        return;
    }

    const reader = new FileReader();

    reader.onload = function (e) {

        try {

            verificarLibreria(window.XLSX, 'SheetJS');

            /*
               SheetJS lee .csv y .xlsx con la misma
               llamada, asi que no hay que distinguir
               entre los dos formatos.
            */

            const libro = XLSX.read(
                new Uint8Array(e.target.result),
                { type: 'array' }
            );

            const hoja = libro.Sheets[libro.SheetNames[0]];

            if (!hoja) {
                throw new Error('El archivo no tiene ninguna hoja con datos.');
            }

            const crudas = XLSX.utils.sheet_to_json(
                hoja,
                { defval: '', raw: false }
            );

            procesarFilas(crudas);

        }

        catch (err) {

            console.error('Error al leer el archivo:', err);

            filasCargadas = [];

            mostrarResumen(
                '<span class="text-red-700 font-bold">No se pudo leer el archivo.</span> ' +
                (err && err.message ? err.message : ''),
                false
            );

        }

    };

    reader.onerror = function () {

        mostrarResumen(
            '<span class="text-red-700 font-bold">No se pudo abrir el archivo.</span>',
            false
        );

    };

    reader.readAsArrayBuffer(archivo);

}


// ============================================
// MAPEAR UNA FILA DEL ARCHIVO
// ============================================

/*
   Convierte los encabezados que escribieron en
   los campos que entiende la constancia.
*/

function mapearFila(cruda, ignoradas) {

    const salida = {};

    Object.keys(cruda).forEach(encabezado => {

        const clave = normalizarEncabezado(encabezado);

        let reconocido = false;

        Object.keys(COLUMNAS).forEach(campo => {

            if (COLUMNAS[campo].indexOf(clave) !== -1) {

                const valor = String(cruda[encabezado]).trim();

                if (valor) {
                    salida[campo] = valor;
                }

                reconocido = true;

            }

        });

        if (!reconocido && clave &&
            IGNORAR_SILENCIO.indexOf(clave) === -1 &&
            ignoradas.indexOf(encabezado) === -1) {

            ignoradas.push(encabezado);

        }

    });

    return salida;

}


// ============================================
// PROCESAR LAS FILAS LEÍDAS
// ============================================

function procesarFilas(crudas) {

    columnasIgnoradas = [];

    const validas = [];

    let sinNombre = 0;
    let sinConfirmar = 0;


    /*
       El filtro de asistencia SOLO se activa si el
       archivo trae esa columna.

       De otro modo los archivos que ya se usaban,
       hechos a mano y sin columna de asistencia,
       dejarian de producir constancias.
    */

    const filtraAsistencia = hayColumnaAsistencia(crudas);


    crudas.forEach(cruda => {

        const fila = mapearFila(cruda, columnasIgnoradas);

        if (!fila.nombre) {
            sinNombre++;
            return;
        }

        if (filtraAsistencia && !esAfirmativo(fila.asistio)) {
            sinConfirmar++;
            return;
        }

        /*
           Ya cumplio su trabajo. No es un campo de la
           constancia, asi que no debe aparecer en el
           resumen como si lo fuera.
        */

        delete fila.asistio;

        validas.push(fila);

    });


    filasCargadas = validas;


    // ========================================
    // RESUMEN PARA EL USUARIO
    // ========================================

    if (!validas.length) {

        /*
           Culpar a la columna 'nombre' cuando lo que
           pasa es que nadie esta confirmado manda a
           la persona a buscar el problema donde no
           esta.
        */

        if (sinConfirmar) {

            mostrarResumen(
                '<span class="text-red-700 font-bold">Ninguna fila tiene la asistencia ' +
                'confirmada.</span> En esa columna se aceptan <code>sí</code>, ' +
                '<code>x</code>, <code>1</code> o <code>verdadero</code>. ' +
                'Las celdas vacías cuentan como no confirmada.',
                false
            );

            return;

        }

        mostrarResumen(
            '<span class="text-red-700 font-bold">No se encontró ninguna fila con nombre.</span> ' +
            'Revisa que el archivo tenga una columna llamada <code>nombre</code>.',
            false
        );

        return;

    }


    let html = '<span class="font-bold text-teal-800">' +
        validas.length + ' constancia' + (validas.length === 1 ? '' : 's') +
        ' listas para generar.</span>';


    /*
       Un filtro que descarta filas en silencio es
       peor que no tener filtro: hay que decirlo.
    */

    if (filtraAsistencia) {

        html += '<br><span class="text-teal-700">Filtrando por la columna ' +
            'de asistencia.</span>';

    }


    const camposDetectados = {};

    validas.forEach(f => {
        Object.keys(f).forEach(k => { camposDetectados[k] = true; });
    });

    html += '<br>Columnas usadas: <code>' +
        Object.keys(camposDetectados).join('</code>, <code>') + '</code>.';


    if (sinNombre) {

        html += '<br><span class="text-amber-700">' +
            sinNombre + ' fila' + (sinNombre === 1 ? '' : 's') +
            ' sin nombre: se omitirá' + (sinNombre === 1 ? '' : 'n') +
            '.</span>';

    }


    if (sinConfirmar) {

        html += '<br><span class="text-amber-700">' +
            sinConfirmar + ' fila' + (sinConfirmar === 1 ? '' : 's') +
            ' sin asistencia confirmada: no se ' +
            (sinConfirmar === 1 ? 'genera' : 'generan') + '.</span>';

    }


    if (columnasIgnoradas.length) {

        html += '<br><span class="text-gray-500">Columnas ignoradas: ' +
            columnasIgnoradas.join(', ') + '.</span>';

    }


    /*
       Los campos que el archivo no trae se toman
       del panel. Conviene decirlo explicitamente.
    */

    const delPanel = ['evento', 'detalles', 'firmante', 'cargo', 'rol']
        .filter(c => !camposDetectados[c]);

    if (delPanel.length) {

        html += '<br><span class="text-gray-500">Del panel se tomará: ' +
            delPanel.join(', ') + '.</span>';

    }


    if (validas.length > 300) {

        html += '<br><span class="text-amber-700 font-bold">Son muchas. ' +
            'Si la pestaña se queda sin memoria, divide el archivo en partes ' +
            'de 300.</span>';

    }


    mostrarResumen(html, true);

}


// ============================================
// RESUMEN EN PANTALLA
// ============================================

function mostrarResumen(html, habilitarBoton) {

    const resumen = document.getElementById('masivoResumen');

    resumen.innerHTML = html;
    resumen.classList.remove('hidden');

    const btn = document.getElementById('btnGenerarZip');

    btn.disabled = !habilitarBoton;

    if (habilitarBoton) {

        btn.classList.remove('opacity-50', 'cursor-not-allowed');

        btn.textContent = 'Generar ZIP (' + filasCargadas.length + ')';

    }

    else {

        btn.classList.add('opacity-50', 'cursor-not-allowed');

        btn.textContent = 'Generar ZIP';

    }

}


// ============================================
// PROGRESO
// ============================================

function mostrarProgreso(hecho, total, texto) {

    const caja = document.getElementById('masivoProgreso');

    caja.classList.remove('hidden');

    const porcentaje = total ? Math.round((hecho / total) * 100) : 0;

    document.getElementById('barraProgreso').style.width = porcentaje + '%';

    document.getElementById('textoProgreso').textContent =
        texto || (hecho + ' de ' + total + ' (' + porcentaje + '%)');

}


function ocultarProgreso() {

    document.getElementById('masivoProgreso').classList.add('hidden');

    document.getElementById('barraProgreso').style.width = '0%';

}


// ============================================
// CANCELAR EL LOTE
// ============================================

function cancelarGeneracion() {

    if (loteEnCurso) {

        cancelarLote = true;

        document.getElementById('textoProgreso').textContent =
            'Cancelando...';

    }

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
// MANIFIESTO
// ============================================

/*
   Un CSV dentro del ZIP que dice a quien pertenece
   cada PDF y a que correo va.

   Sirve para hacer el envio con un mail merge de
   Outlook o Gmail sin tener que adivinar nada.
*/

function construirManifiesto(registros) {

    const lineas = ['archivo,nombre,email,rol'];

    registros.forEach(r => {

        lineas.push([
            csvCampo(r.archivo),
            csvCampo(r.nombre),
            csvCampo(r.email),
            csvCampo(r.rol)
        ].join(','));

    });

    // BOM para que Excel respete los acentos
    return '\ufeff' + lineas.join('\r\n');

}


// ============================================
// GENERAR EL ZIP
// ============================================

async function generarZip() {

    if (loteEnCurso || !filasCargadas.length) {
        return;
    }

    const btnZip = document.getElementById('btnGenerarZip');
    const btnManual = document.getElementById('btnDownload');
    const btnCancelar = document.getElementById('btnCancelar');

    const datosPanel = obtenerDatosPanel();

    loteEnCurso = true;
    cancelarLote = false;

    btnZip.disabled = true;
    btnManual.disabled = true;

    btnZip.classList.add('opacity-50', 'cursor-not-allowed');
    btnCancelar.classList.remove('hidden');

    const total = filasCargadas.length;

    const usados = {};
    const registros = [];
    const fallidas = [];


    try {

        verificarLibreria(window.JSZip, 'JSZip');

        const zip = new JSZip();

        mostrarProgreso(0, total, 'Preparando...');


        for (let i = 0; i < total; i++) {

            if (cancelarLote) {
                break;
            }

            const fila = filasCargadas[i];

            /*
               El panel pone los valores comunes y la
               fila solo pisa lo que trae con contenido.
            */

            const datos = Object.assign({}, datosPanel);

            Object.keys(fila).forEach(k => {
                if (fila[k]) {
                    datos[k] = fila[k];
                }
            });


            try {

                pintarConstancia(datos);

                const blob = await generarPdfBlob();


                // Evitar que dos tocayos se sobreescriban

                let archivo = nombreArchivoPdf(datos.nombre);

                if (usados[archivo]) {

                    usados[archivo]++;

                    archivo = archivo.replace(
                        /\.pdf$/,
                        '_' + usados[archivo] + '.pdf'
                    );

                }

                else {
                    usados[archivo] = 1;
                }


                zip.file(archivo, blob);

                registros.push({
                    archivo: archivo,
                    nombre: datos.nombre,
                    email: fila.email || '',
                    rol: datos.rol || ''
                });

            }

            catch (err) {

                console.error('Falló la constancia de ' + datos.nombre, err);

                fallidas.push(datos.nombre);

            }


            mostrarProgreso(
                i + 1,
                total,
                'Generando ' + (i + 1) + ' de ' + total +
                ' — ' + datos.nombre
            );

        }


        // ====================================
        // EMPAQUETAR
        // ====================================

        if (!registros.length) {

            throw new Error('No se pudo generar ninguna constancia.');

        }

        zip.file('_manifiesto.csv', construirManifiesto(registros));

        mostrarProgreso(total, total, 'Comprimiendo el ZIP...');

        const contenido = await zip.generateAsync(
            {
                type: 'blob',

                /*
                   Los PDF ya vienen comprimidos, asi que
                   volver a comprimirlos solo tarda mas
                   sin ganar espacio.
                */
                compression: 'STORE'
            },
            metadatos => {

                mostrarProgreso(
                    Math.round(metadatos.percent),
                    100,
                    'Comprimiendo ' + Math.round(metadatos.percent) + '%'
                );

            }
        );


        const sello = new Date().toISOString().slice(0, 10);

        descargarBlob(contenido, 'Constancias_' + sello + '.zip');


        // ====================================
        // AVISO FINAL
        // ====================================

        let aviso = registros.length + ' constancia' +
            (registros.length === 1 ? '' : 's') + ' en el ZIP.';

        if (cancelarLote) {
            aviso += ' Se canceló antes de terminar.';
        }

        if (fallidas.length) {
            aviso += '\n\nNo se pudieron generar: ' + fallidas.join(', ');
        }

        alert(aviso);

    }

    catch (err) {

        console.error('Error en el lote:', err);

        alert(
            err && err.message
                ? err.message
                : 'Hubo un error al generar el lote.'
        );

    }


    // ========================================
    // RESTAURAR
    // ========================================

    loteEnCurso = false;
    cancelarLote = false;

    btnManual.disabled = false;

    btnZip.disabled = false;
    btnZip.classList.remove('opacity-50', 'cursor-not-allowed');

    btnCancelar.classList.add('hidden');

    ocultarProgreso();

    // Devolver la vista previa a los datos del panel
    pintarConstancia(datosPanel);

}


// ============================================
// AL CARGAR LA PÁGINA
// ============================================

window.onload = function () {

    actualizarConstancia();

};
