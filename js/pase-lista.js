// ============================================
// PASE DE LISTA
// ============================================

/*
   Para usarse de pie, en un celular, en la puerta
   de un evento.

   Carga la lista de preregistrados, se toca a quien
   va llegando, y al final exporta el mismo archivo
   con la columna de asistencia llena.

   Esta pagina NO usa librerias externas a proposito.

   En un auditorio con mal wifi, una dependencia de
   CDN rompe la herramienta justo cuando se necesita.
   Por eso el lector de CSV esta escrito a mano y el
   diseno no usa Tailwind.
*/


// ============================================
// SEPARADORES QUE SE PRUEBAN
// ============================================

/*
   Google Sheets exporta con punto y coma en algunos
   idiomas. Si se diera por hecho que es una coma,
   el archivo entero se leeria como una sola columna.
*/

const SEPARADORES = [',', ';', '\t'];


// ============================================
// ESTADO
// ============================================

const estado = {

    // Encabezados del archivo, en su orden original
    encabezados: [],

    // Las filas tal como venian, sin remapear nada
    filas: [],

    // Que encabezado es el nombre, el correo y la asistencia
    colNombre: null,
    colEmail: null,
    colAsistio: null,

    // Claves de quienes ya se marcaron como presentes
    presentes: new Set(),

    // Quienes llegaron sin estar en la lista
    extra: [],

    // Para saber si lo guardado pertenece a esta lista
    huella: '',

    filtro: 'todos',
    busqueda: ''

};


// ============================================
// LEER UN CSV
// ============================================

/*
   Un split por comas no sirve: hay nombres con coma
   dentro ("Gonzalez, Maria") y Sheets los exporta
   entre comillas.
*/

function partirCsv(texto, separador) {

    const filas = [];

    let fila = [];
    let campo = '';
    let enComillas = false;
    let campoVacio = true;

    for (let i = 0; i < texto.length; i++) {

        const c = texto[i];

        if (enComillas) {

            if (c === '"') {

                /*
                   Dos comillas seguidas dentro del campo
                   son una comilla literal.
                */

                if (texto[i + 1] === '"') {
                    campo += '"';
                    i++;
                }

                else {
                    enComillas = false;
                }

            }

            else {
                campo += c;
            }

            continue;

        }

        if (c === '"' && campoVacio) {
            enComillas = true;
            campoVacio = false;
            continue;
        }

        if (c === separador) {
            fila.push(campo);
            campo = '';
            campoVacio = true;
            continue;
        }

        if (c === '\n') {
            fila.push(campo);
            filas.push(fila);
            fila = [];
            campo = '';
            campoVacio = true;
            continue;
        }

        // El \r de un salto CRLF se ignora
        if (c === '\r') {
            continue;
        }

        campo += c;
        campoVacio = false;

    }

    // Lo que quedo sin cerrar al final del archivo
    if (campo !== '' || fila.length) {
        fila.push(campo);
        filas.push(fila);
    }

    // Fuera las lineas totalmente vacias
    return filas.filter(f => f.some(v => String(v).trim() !== ''));

}


/*
   Se prueba cada separador y gana el que produzca
   mas columnas en la fila de encabezados.
*/

function detectarSeparador(texto) {

    let mejor = SEPARADORES[0];
    let mas = 0;

    SEPARADORES.forEach(sep => {

        const filas = partirCsv(texto, sep);

        const cuantas = filas.length ? filas[0].length : 0;

        if (cuantas > mas) {
            mas = cuantas;
            mejor = sep;
        }

    });

    return mejor;

}


function leerCsv(texto) {

    // Quitar el BOM que pone Excel al inicio
    if (texto.charCodeAt(0) === 0xFEFF) {
        texto = texto.slice(1);
    }

    const filas = partirCsv(texto, detectarSeparador(texto));

    if (!filas.length) {
        throw new Error('El archivo está vacío.');
    }

    const encabezados = filas[0].map(h => String(h).trim());

    const objetos = [];

    for (let i = 1; i < filas.length; i++) {

        const cruda = filas[i];
        const obj = {};

        /*
           Si la fila trae menos campos que encabezados,
           se rellena en vez de tronar.
        */

        encabezados.forEach((h, j) => {
            obj[h] = j < cruda.length ? String(cruda[j]).trim() : '';
        });

        objetos.push(obj);

    }

    return { encabezados: encabezados, filas: objetos };

}


// ============================================
// QUE COLUMNA ES CUAL
// ============================================

/*
   Reutiliza la tabla de sinonimos de comun.js, la
   misma que usa el generador.
*/

function columnaDe(campo, encabezados) {

    const sinonimos = COLUMNAS[campo] || [];

    for (let i = 0; i < encabezados.length; i++) {

        if (sinonimos.indexOf(normalizarEncabezado(encabezados[i])) !== -1) {
            return encabezados[i];
        }

    }

    return null;

}


// ============================================
// CLAVE DE UNA PERSONA
// ============================================

/*
   El numero de fila no sirve como identificador: si
   se vuelve a exportar la hoja, el orden puede
   cambiar y lo marcado se iria a la persona
   equivocada.

   El nombre con el correo si aguanta eso.
*/

function claveDe(fila) {

    const nombre = estado.colNombre ? fila[estado.colNombre] : '';
    const email = estado.colEmail ? fila[estado.colEmail] : '';

    return normalizar(nombre) + '|' + normalizar(email);

}


// ============================================
// GUARDAR LO MARCADO EN EL TELEFONO
// ============================================

/*
   Si la pestana se cierra sin querer a media mañana,
   lo marcado tiene que seguir ahi.

   Se guarda tambien la lista completa, no solo lo
   marcado: de otro modo, al recargar habria que
   volver a buscar el archivo en el telefono, que es
   justo lo que no se quiere estar haciendo en la
   puerta de un evento.

   El precio es que los nombres y correos quedan
   guardados en el telefono. Por eso el boton de
   borrar los borra de verdad, y el pie de la pagina
   lo dice.
*/

const LLAVE = 'paseLista';


function guardar() {

    try {

        localStorage.setItem(LLAVE, JSON.stringify({
            huella: estado.huella,
            encabezados: estado.encabezados,
            filas: estado.filas,
            colNombre: estado.colNombre,
            colEmail: estado.colEmail,
            colAsistio: estado.colAsistio,
            presentes: Array.from(estado.presentes),
            extra: estado.extra
        }));

    }

    catch (err) {

        /*
           El modo privado de Safari no deja escribir.
           No es motivo para tirar la herramienta: lo
           marcado sigue en memoria mientras la pestana
           este abierta.
        */

        console.warn('No se pudo guardar:', err);

    }

}


function leerGuardado() {

    try {
        return JSON.parse(localStorage.getItem(LLAVE));
    }

    catch (err) {
        return null;
    }

}


/*
   Al cargar la pagina: si hay una lista guardada, se
   vuelve a abrir sola, sin pedir el archivo otra vez.
*/

function restaurarTodo() {

    const g = leerGuardado();

    if (!g || !g.encabezados || !g.filas || !g.colNombre) {
        return;
    }

    estado.huella = g.huella || '';
    estado.encabezados = g.encabezados;
    estado.filas = g.filas;
    estado.colNombre = g.colNombre;
    estado.colEmail = g.colEmail || null;
    estado.colAsistio = g.colAsistio || null;
    estado.presentes = new Set(g.presentes || []);
    estado.extra = g.extra || [];

    mostrarLista(true);

}


/*
   Al cargar un archivo: solo se recupera lo marcado
   si es la misma lista de antes.
*/

function recuperarMarcas() {

    const g = leerGuardado();

    if (!g || g.huella !== estado.huella) {
        return false;
    }

    estado.presentes = new Set(g.presentes || []);
    estado.extra = g.extra || [];

    return true;

}


// ============================================
// CARGAR EL ARCHIVO
// ============================================

function cargarLista(event) {

    const archivo = event.target.files && event.target.files[0];

    if (!archivo) {
        return;
    }

    const reader = new FileReader();

    reader.onload = function (e) {

        try {

            const leido = leerCsv(String(e.target.result));

            estado.encabezados = leido.encabezados;
            estado.filas = leido.filas;

            estado.colNombre = columnaDe('nombre', leido.encabezados);
            estado.colEmail = columnaDe('email', leido.encabezados);
            estado.colAsistio = columnaDe('asistio', leido.encabezados);

            if (!estado.colNombre) {
                throw new Error(
                    'No encontré una columna con los nombres. ' +
                    'El archivo necesita una columna llamada "nombre".');
            }

            estado.huella = archivo.name + ':' + estado.filas.length;

            estado.presentes = new Set();
            estado.extra = [];

            const recuperado = recuperarMarcas();

            /*
               Si el archivo ya traia la columna llena, se
               respeta: sirve para corregir un pase de lista
               a medias.
            */

            if (!recuperado && estado.colAsistio) {

                estado.filas.forEach(fila => {

                    if (esAfirmativo(fila[estado.colAsistio])) {
                        estado.presentes.add(claveDe(fila));
                    }

                });

            }

            guardar();
            mostrarLista(recuperado);

        }

        catch (err) {

            console.error('Error al leer la lista:', err);

            avisar(err && err.message
                ? err.message
                : 'No se pudo leer el archivo.');

        }

    };

    reader.onerror = function () {
        avisar('No se pudo abrir el archivo.');
    };

    /*
       Se lee como texto en UTF-8, que es lo que
       exporta Google Sheets.
    */

    reader.readAsText(archivo, 'UTF-8');

}


function avisar(mensaje) {

    const caja = document.getElementById('aviso');

    caja.textContent = mensaje;
    caja.hidden = false;

}


// ============================================
// PINTAR LA LISTA
// ============================================

function mostrarLista(recuperado) {

    document.getElementById('aviso').hidden = true;
    document.getElementById('zonaCarga').hidden = true;
    document.getElementById('zonaLista').hidden = false;
    document.getElementById('barra').hidden = false;

    if (recuperado) {
        avisar('Se recuperó lo que ya tenías marcado de esta lista.');
    }

    pintar();

}


/*
   Las personas se muestran en orden alfabetico para
   poder encontrarlas de un vistazo, pero se guarda
   el orden original del archivo para la exportacion.
*/

function personasOrdenadas() {

    const todas = [];

    estado.filas.forEach((fila, i) => {
        todas.push({
            fila: fila,
            indice: i,
            nombre: fila[estado.colNombre] || '',
            email: estado.colEmail ? (fila[estado.colEmail] || '') : '',
            nueva: false
        });
    });

    estado.extra.forEach((p, i) => {
        todas.push({
            fila: null,
            indice: estado.filas.length + i,
            nombre: p.nombre,
            email: p.email,
            nueva: true
        });
    });

    todas.sort((a, b) => normalizar(a.nombre).localeCompare(normalizar(b.nombre)));

    return todas;

}


function claveDePersona(p) {

    return normalizar(p.nombre) + '|' + normalizar(p.email);

}


function pintar() {

    const lista = document.getElementById('lista');

    const todas = personasOrdenadas();

    const buscado = normalizar(estado.busqueda);

    lista.textContent = '';

    let mostradas = 0;

    todas.forEach(p => {

        const clave = claveDePersona(p);
        const presente = estado.presentes.has(clave);

        if (estado.filtro === 'presentes' && !presente) {
            return;
        }

        if (estado.filtro === 'faltan' && presente) {
            return;
        }

        if (buscado &&
            normalizar(p.nombre).indexOf(buscado) === -1 &&
            normalizar(p.email).indexOf(buscado) === -1) {
            return;
        }

        lista.appendChild(filaDom(p, clave, presente));

        mostradas++;

    });

    if (!mostradas) {

        const vacio = document.createElement('p');

        vacio.className = 'vacio';

        vacio.textContent = estado.busqueda
            ? 'Nadie coincide con "' + estado.busqueda + '".'
            : 'No hay nadie en este filtro.';

        lista.appendChild(vacio);

    }

    actualizarContador();

}


function filaDom(p, clave, presente) {

    const boton = document.createElement('button');

    boton.type = 'button';
    boton.className = 'persona' + (presente ? ' presente' : '');

    // Lo correcto para algo que se enciende y se apaga
    boton.setAttribute('aria-pressed', presente ? 'true' : 'false');

    boton.addEventListener('click', () => alternar(clave));

    const marca = document.createElement('span');
    marca.className = 'marca';
    marca.setAttribute('aria-hidden', 'true');
    marca.textContent = presente ? '✓' : '';
    boton.appendChild(marca);

    const datos = document.createElement('span');
    datos.className = 'datos';

    const nombre = document.createElement('span');
    nombre.className = 'nombre';
    nombre.textContent = p.nombre || '(sin nombre)';
    datos.appendChild(nombre);

    /*
       El correo es lo unico que distingue a dos
       personas con el mismo nombre.
    */

    if (p.email || p.nueva) {

        const detalle = document.createElement('span');
        detalle.className = 'detalle';

        detalle.textContent = p.nueva
            ? (p.email ? p.email + ' · agregada en la puerta' : 'agregada en la puerta')
            : p.email;

        datos.appendChild(detalle);

    }

    boton.appendChild(datos);

    return boton;

}


function alternar(clave) {

    if (estado.presentes.has(clave)) {
        estado.presentes.delete(clave);
    }

    else {
        estado.presentes.add(clave);
    }

    guardar();
    pintar();

}


function actualizarContador() {

    const total = estado.filas.length + estado.extra.length;

    document.getElementById('contador').textContent =
        estado.presentes.size + ' de ' + total + ' presentes';

}


// ============================================
// BUSCAR Y FILTRAR
// ============================================

function buscar(valor) {

    estado.busqueda = valor;
    pintar();

}


function filtrar(cual) {

    estado.filtro = cual;

    document.querySelectorAll('.filtro').forEach(b => {
        const activo = b.dataset.filtro === cual;
        b.classList.toggle('activo', activo);
        b.setAttribute('aria-pressed', activo ? 'true' : 'false');
    });

    pintar();

}


// ============================================
// AGREGAR A ALGUIEN QUE NO ESTABA EN LA LISTA
// ============================================

/*
   No es el flujo normal, pero una herramienta de
   puerta que no puede registrar a quien llego sin
   avisar obliga a volver al papel en el peor
   momento.
*/

function agregarPersona() {

    const campoNombre = document.getElementById('nuevoNombre');
    const campoEmail = document.getElementById('nuevoEmail');

    const nombre = campoNombre.value.trim();
    const email = campoEmail.value.trim();

    if (!nombre) {
        campoNombre.focus();
        return;
    }

    const persona = { nombre: nombre, email: email };

    estado.extra.push(persona);

    // Se agrega ya marcada: esta aqui, enfrente
    estado.presentes.add(normalizar(nombre) + '|' + normalizar(email));

    campoNombre.value = '';
    campoEmail.value = '';

    guardar();
    pintar();

    campoNombre.focus();

}


// ============================================
// BORRAR TODO DE ESTE TELEFONO
// ============================================

/*
   Borra de verdad: la lista y lo marcado.

   Son nombres y correos de personas guardados en un
   telefono, asi que tiene que haber una forma clara
   de quitarlos cuando el evento ya paso.
*/

function limpiar() {

    if (!confirm(
        'Se borra la lista y lo marcado de este teléfono. ' +
        '¿Ya descargaste el CSV?')) {
        return;
    }

    try {
        localStorage.removeItem(LLAVE);
    }

    catch (err) {
        console.warn('No se pudo borrar lo guardado:', err);
    }

    estado.encabezados = [];
    estado.filas = [];
    estado.colNombre = null;
    estado.colEmail = null;
    estado.colAsistio = null;
    estado.presentes = new Set();
    estado.extra = [];
    estado.huella = '';
    estado.busqueda = '';

    document.getElementById('aviso').hidden = true;
    document.getElementById('zonaLista').hidden = true;
    document.getElementById('barra').hidden = true;
    document.getElementById('zonaCarga').hidden = false;

    document.getElementById('inputLista').value = '';
    document.getElementById('buscador').value = '';

    document.getElementById('contador').textContent = 'Sin lista cargada';

}


// ============================================
// EXPORTAR EL CSV
// ============================================

/*
   Sale el archivo original con la columna de
   asistencia llena.

   No se remapean las columnas: se conservan todas
   tal como venian y en su orden, para no perder nada
   que el generador pueda necesitar despues.
*/

function construirCsv() {

    const columnaAsistio = estado.colAsistio || 'asistio';

    const salida = estado.encabezados.slice();

    // Si el archivo no la traia, se agrega al final
    if (!estado.colAsistio) {
        salida.push(columnaAsistio);
    }

    const lineas = [salida.map(csvCampo).join(',')];

    estado.filas.forEach(fila => {

        const presente = estado.presentes.has(claveDe(fila));

        const valores = salida.map(col => {

            if (col === columnaAsistio) {
                return csvCampo(presente ? 'Sí' : 'No');
            }

            return csvCampo(fila[col] === undefined ? '' : fila[col]);

        });

        lineas.push(valores.join(','));

    });

    // Los que se agregaron en la puerta van al final
    estado.extra.forEach(p => {

        const clave = normalizar(p.nombre) + '|' + normalizar(p.email);
        const presente = estado.presentes.has(clave);

        const valores = salida.map(col => {

            if (col === columnaAsistio) {
                return csvCampo(presente ? 'Sí' : 'No');
            }

            if (col === estado.colNombre) {
                return csvCampo(p.nombre);
            }

            if (col === estado.colEmail) {
                return csvCampo(p.email);
            }

            return '';

        });

        lineas.push(valores.join(','));

    });

    /*
       El BOM hace que Excel abra bien los acentos,
       igual que en el manifiesto del ZIP.
    */

    return '﻿' + lineas.join('\r\n') + '\r\n';

}


function descargarCsv() {

    const hoy = new Date();

    const fecha = hoy.getFullYear() + '-' +
        String(hoy.getMonth() + 1).padStart(2, '0') + '-' +
        String(hoy.getDate()).padStart(2, '0');

    descargarBlob(
        new Blob([construirCsv()], { type: 'text/csv;charset=utf-8' }),
        'Asistencia_' + fecha + '.csv');

}


// ============================================
// ARRANQUE
// ============================================

window.addEventListener('DOMContentLoaded', restaurarTodo);
