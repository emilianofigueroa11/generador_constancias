// ============================================
// CANDADO DEL SITIO (Basic Auth)
// ============================================

/*
   Pide usuario y contraseña antes de dejar ver
   nada del sitio.

   La comprobación ocurre en el servidor de Vercel,
   ANTES de mandar la página al navegador.

   Por eso sirve de algo: si la contraseña estuviera
   en el JavaScript, cualquiera la leería con el
   inspector del navegador.

   El usuario y la contraseña se configuran en
   Vercel como variables de entorno:

       SITIO_USUARIO
       SITIO_CLAVE

   Nunca se escriben en este archivo.
*/


// ============================================
// COMPARACIÓN EN TIEMPO CONSTANTE
// ============================================

/*
   Comparar cadenas con === se detiene en la primera
   letra distinta, y ese tiempo es medible.

   Aquí siempre recorremos todo, para no dar pistas
   sobre cuánto de la clave se acertó.
*/

export function sonIguales(a, b) {

    const ba = String(a == null ? '' : a);
    const bb = String(b == null ? '' : b);

    if (ba.length !== bb.length) {
        return false;
    }

    let diferencia = 0;

    for (let i = 0; i < ba.length; i++) {
        diferencia |= ba.charCodeAt(i) ^ bb.charCodeAt(i);
    }

    return diferencia === 0;

}


// ============================================
// LEER LA CABECERA Authorization
// ============================================

/*
   Devuelve { usuario, clave } o null si la cabecera
   no viene o no se entiende.
*/

export function leerCredenciales(cabecera) {

    if (!cabecera || typeof cabecera !== 'string') {
        return null;
    }

    const partes = cabecera.split(' ');

    if (partes.length !== 2) {
        return null;
    }

    if (partes[0].toLowerCase() !== 'basic') {
        return null;
    }

    let plano;

    try {

        /*
           atob devuelve bytes sueltos, no texto.

           Los navegadores mandan las credenciales en
           UTF-8, asi que hay que decodificarlas como
           tal o una clave con tilde o con n-tilde
           nunca coincidiria.
        */

        const binario = atob(partes[1]);

        const bytes = new Uint8Array(binario.length);

        for (let i = 0; i < binario.length; i++) {
            bytes[i] = binario.charCodeAt(i);
        }

        plano = new TextDecoder('utf-8').decode(bytes);

    }
    catch (e) {
        return null;
    }

    /*
       La contraseña puede llevar ':', así que solo
       partimos en el primero.
    */

    const corte = plano.indexOf(':');

    if (corte === -1) {
        return null;
    }

    return {
        usuario: plano.slice(0, corte),
        clave: plano.slice(corte + 1)
    };

}


// ============================================
// ¿SE PERMITE EL PASO?
// ============================================

/*
   Separado de todo lo de Vercel para poder probarlo
   sin desplegar nada.

   Devuelve 'ok', 'pide-clave' o 'sin-configurar'.
*/

export function decidir(cabecera, usuarioEsperado, claveEsperada) {

    /*
       Si faltan las variables de entorno cerramos el
       paso en vez de abrirlo.

       Un despiste de configuración debe dejar el sitio
       cerrado, nunca abierto de par en par.
    */

    if (!usuarioEsperado || !claveEsperada) {
        return 'sin-configurar';
    }

    const credenciales = leerCredenciales(cabecera);

    if (!credenciales) {
        return 'pide-clave';
    }

    const usuarioOk = sonIguales(credenciales.usuario, usuarioEsperado);
    const claveOk = sonIguales(credenciales.clave, claveEsperada);

    // Las dos comparaciones siempre, para no filtrar cuál falló
    return (usuarioOk && claveOk) ? 'ok' : 'pide-clave';

}


// ============================================
// PUNTO DE ENTRADA DE VERCEL
// ============================================

export default function middleware(request) {

    const resultado = decidir(
        request.headers.get('authorization'),
        process.env.SITIO_USUARIO,
        process.env.SITIO_CLAVE
    );


    if (resultado === 'ok') {

        // Dejar pasar la petición al archivo estático
        return undefined;

    }


    if (resultado === 'sin-configurar') {

        return new Response(
            'Faltan las variables de entorno SITIO_USUARIO y SITIO_CLAVE ' +
            'en la configuración del proyecto en Vercel.',
            {
                status: 503,
                headers: { 'content-type': 'text/plain; charset=utf-8' }
            }
        );

    }


    return new Response('Acceso restringido.', {

        status: 401,

        headers: {

            'WWW-Authenticate':
                'Basic realm="Generador de Constancias", charset="UTF-8"',

            'content-type': 'text/plain; charset=utf-8',

            // Que ningún intermediario guarde una copia
            'cache-control': 'no-store'

        }

    });

}


// ============================================
// RUTAS PROTEGIDAS
// ============================================

/*
   Sin matcher, el candado se aplicaría también a cada
   archivo estático, lo que multiplica las ejecuciones
   sin necesidad.

   Protegemos todo menos los recursos que por sí solos
   no sirven de nada (hoja de estilos, script y logo).
*/

export const config = {

    /*
       Sin runtime explicito, Vercel usa el de 'edge',
       que esta descontinuado y avisa en cada despliegue.
    */

    runtime: 'nodejs',

    /*
       El pase de lista queda fuera del candado a
       proposito: quien recibe en la puerta no debe
       tener acceso al generador de constancias.

       Se excluye 'asistencia' sin la extension y no
       'asistencia.html'. Hoy el sitio solo sirve
       /asistencia.html, pero si algun dia se activaran
       las URL limpias, la version corta tambien tiene
       que quedar fuera; de otro modo una pediria
       contraseña y la otra no.

       Contrapartida: cualquier ruta futura que empiece
       con 'asistencia' queda fuera del candado.
    */

    matcher: ['/((?!css/|js/|img/|favicon.ico|asistencia).*)']

};
