# Cómo juntar a los asistentes con un formulario

Guía para armar el Google Forms, validar quién asistió de verdad y sacar el
archivo que el generador de constancias necesita.

---

## 1. Por qué el formulario no basta por sí solo

Un formulario de Google es un enlace: quien lo tenga lo puede llenar, esté en la
sala o en su casa. Conviene tener claras tres cosas distintas:

| | Qué resuelve | ¿Lo resuelve el formulario? |
|---|---|---|
| **Identidad** | Quién es esa persona | Sí, y muy bien |
| **Presencia** | Que de verdad estuvo | **No** |
| **Responsabilidad** | Quién da fe de ello | No |

La presencia tiene que venir de algo que **solo ocurre durante el evento**, y de
**alguien que la confirme**. Las secciones 4 y 5 son justo eso.

Aun así el formulario vale la pena por una razón aparte: **cada persona escribe su
propio nombre**. Hoy alguien transcribe una hoja de firmas a mano, y de ahí salen
los acentos mal y los apellidos incompletos en un documento oficial que ya está
firmado y hay que volver a imprimir.

---

## 2. Las preguntas del formulario

En este orden, y nada más. Cada pregunta extra es una fila más que revisar.

| Pregunta | Tipo | Obligatoria |
|---|---|---|
| Nombre completo | Respuesta corta | Sí |
| Correo electrónico | Respuesta corta | Sí |
| Rol | Lista desplegable | Sí |
| Código de asistencia | Respuesta corta | Sí (solo presencial) |

En **Rol**, las opciones tienen que escribirse exactamente así, porque son las que
el generador convierte en la frase larga de la constancia:

- `Asistente`
- `Ponente`
- `Organizador`
- `Moderador`

> Si llega cualquier otra palabra, el generador la respeta tal cual y la imprime
> sin convertir. Útil si algún día hace falta un rol nuevo, pero conviene no
> depender de eso.

**Pregunta del nombre:** poner como texto de ayuda "Como quieres que aparezca en
tu constancia". Evita que escriban todo en mayúsculas o solo el primer nombre.

---

## 3. Ajustes que hay que activar en el formulario

En la pestaña **Configuración**:

- **Recopilar direcciones de correo** → activado.
- **Limitar a 1 respuesta** → activado. Esto obliga a iniciar sesión y evita que
  una misma persona se registre tres veces.
- Si la cuenta es institucional (Workspace), además **restringir a los usuarios de
  la organización**. Con una cuenta de Gmail normal esta opción no existe.

---

## 4. Comprobar que de verdad asistieron

Hay tres niveles, de menos a más trabajo. El tercero es el más fuerte y el que
tiene herramienta propia.

### Nivel 1: validar después del evento

Quien dio la charla revisa las respuestas del formulario y llena la columna
`asistio` de la hoja. El humano verifica, pero de memoria y al final del día.
No hace falta nada más que lo que ya existe.

### Nivel 2: pase de lista en papel

Alguien en la puerta tacha nombres de una lista impresa. Mejor que la hoja de
firmas —no hay letra manuscrita que descifrar—, pero alguien tiene que capturarla
después, y ahí es donde se cuelan los errores.

### Nivel 3: pase de lista digital

La página **`generador-constancias.vercel.app/asistencia.html`**. Se abre en el
celular de quien
recibe, se carga la lista de preregistrados, y se va tocando a cada persona que
llega. Al terminar, el botón de descarga da **el mismo archivo con la columna
`asistio` llena**, listo para subir al generador.

El humano verifica y el dato queda capturado en el mismo gesto: cero
transcripción, cero errores de dedo.

Lo que conviene saber antes de usarla:

- **Ábrela antes de entrar al lugar.** No depende de ninguna librería externa, así
  que una vez cargada sigue funcionando sin señal. Lo que no puede hacer es volver
  a abrirse si no hay internet.
- **La lista y lo marcado se guardan en el teléfono**, para que una pestaña cerrada
  por accidente no te cueste la mañana. Al recargar vuelve sola, sin pedir el
  archivo otra vez.
- **No pide contraseña, a propósito**, para que quien recibe en la puerta no tenga
  acceso al generador de constancias. El enlace se reparte solo a quien lo va a
  usar.
- Como en el teléfono quedan guardados nombres y correos de personas, cuando ya
  descargaste el CSV conviene usar **Borrar todo de este teléfono**.
- Si llega alguien que no estaba en la lista, se puede agregar en el momento y sale
  en el CSV como una fila más.

### Otra opción para lo presencial: un código

Si no quieres a nadie en la puerta con el celular, o el evento es muy grande para
ir tachando uno por uno:

**Un código que se anuncia al cerrar la sesión.** Una palabra cualquiera
(`colibrí`, `arrayán`, lo que sea), dicha en voz alta en los últimos minutos y
pedida como pregunta obligatoria del formulario. Quien no estuvo no la tiene.

Tres reglas para que sirva:

1. Se dice **al final**, no al principio. Así no basta con asomarse.
2. El formulario se **cierra** poco después de terminar.
3. Se **cambia en cada sesión**. Nunca se reusa.

Se puede compartir por WhatsApp, por supuesto. No es a prueba de todo: es un filtro
razonable y casi gratis. Si hace falta más, se piden **dos códigos**, uno de
apertura y uno de cierre, y así queda constancia de que se quedaron toda la sesión
—importante si la constancia menciona horas.

Alternativa equivalente: un **QR proyectado en la pantalla** que lleve al
formulario. Más cómodo de teclear. Proyectado, nunca impreso y repartido.

### Si el evento es en línea

**El reporte de asistencia de Google Meet** (requiere cuenta Workspace) o el de
Zoom. Llega por correo al terminar la reunión, con la hora de entrada y de salida
de cada persona.

Esta es la única prueba verdaderamente automática que existe aquí. **Cuando esté
disponible, manda sobre todo lo demás**: con ella no hace falta código ni pase de
lista, basta cruzar el reporte con las respuestas del formulario.

---

## 5. La hoja de cálculo

Las respuestas caen solas en un Google Sheets (en el formulario:
**Respuestas → Ver en Hojas de cálculo**).

### 5.1 La columna de validación

Al final de la hoja de respuestas se agrega a mano una columna llamada
**`asistio`**. La llena **quien dio la charla**, después del evento, con `Sí` o
`No`.

Ese es el paso que cierra el círculo: pone a una persona responsable entre el
formulario y la constancia. Sin él, el código y la restricción de cuenta son solo
trámites.

> Si usas el **pase de lista digital** (nivel 3 de la sección 4), esta columna ya
> viene llena en el CSV que descargas, y te puedes saltar todo lo que sigue de esta
> sección.

Para llenarla rápido, en lugar de ir fila por fila se puede comparar contra el
código esperado:

```
=SI(E2="colibri", "Sí", "No")
```

O, si el evento fue en línea, pegar la lista de correos del reporte de Meet en otra
pestaña y usar:

```
=SI(CONTAR.SI(Meet!A:A, B2) > 0, "Sí", "No")
```

### 5.2 La pestaña que se exporta

Los encabezados que pone el formulario son preguntas largas
(`¿Cuál es tu nombre completo?`). Conviene crear una **segunda pestaña** llamada
por ejemplo `Para constancias`, y renombrarlos ahí una sola vez.

En la **fila 1** se escriben a mano los nombres que espera el generador:

| A | B | C |
|---|---|---|
| nombre | email | rol |

Y en la celda **A2**:

```
=FILTER({Respuestas!C2:C, Respuestas!B2:B, Respuestas!D2:D},
        Respuestas!F2:F="Sí")
```

> **Dos cosas que hacen perder una tarde.** Si la hoja está en español, la función
> puede llamarse `FILTRAR` en lugar de `FILTER` —las dos suelen funcionar— y el
> separador de argumentos puede ser `;` en vez de `,`. Si la fórmula da error,
> prueba cambiando esos dos y nada más.

Las letras hay que ajustarlas a la hoja real: `C` es el nombre, `B` el correo, `D`
el rol y `F` la columna `asistio`. Se ven en la fila 1 de la hoja de respuestas.

Luego: **Archivo → Descargar → CSV**, estando en esa pestaña. Ese archivo es el que
se sube al generador.

### 5.3 El generador también filtra, por si acaso

No es obligatorio hacer la segunda pestaña. Si se exporta la hoja de respuestas
tal cual, **con su columna `asistio`**, el generador entiende los encabezados del
formulario y hace el filtro él mismo: solo produce constancias de las filas
confirmadas, y avisa en pantalla cuántas saltó.

Es la red de seguridad: si algún día alguien exporta la pestaña equivocada, el
generador se niega en vez de sacar doscientas constancias de gente que no fue.

**Una celda vacía cuenta como "no confirmada".** Si nadie la ha revisado todavía,
no se genera la constancia.

---

## 6. Cuenta institucional o Gmail

| | Workspace institucional | Gmail normal |
|---|---|---|
| Restringir el formulario al dominio | Sí | No |
| Reporte de asistencia de Meet | Sí | No |
| Correos que se pueden enviar al día | 1,500 | 100 |

Conviene la institucional. Con Gmail todo funciona, pero se pierde la restricción
por dominio y el reporte de Meet, que es justo la prueba más fuerte.

---

## 7. Qué conservar como evidencia

Si alguien pregunta algún día por qué se emitió una constancia, la respuesta tiene
que estar guardada. Por cada evento:

- La **hoja de firmas escaneada** (presencial) o el **reporte de Meet** (en línea).
- La **hoja de cálculo** con su columna `asistio` llena.
- El **`_manifiesto.csv`** que viene dentro del ZIP, que lista qué constancia se
  generó para quién y con qué correo.

Ese conjunto es el rastro auditable. El manifiesto sale solo; los otros dos hay que
guardarlos a propósito.

---

## 8. Columnas que entiende el generador

Solo **`nombre`** es obligatoria. Lo que no venga en el archivo se toma de los
campos del panel, incluidas las imágenes de las firmas.

| Columna | Para qué sirve | También acepta |
|---|---|---|
| `nombre` | El nombre de la constancia | `nombre completo`, `nombre(s)`, `participante` |
| `rol` | Asistente, Ponente, Organizador, Moderador | `tipo`, `participacion` |
| `email` | Solo para el manifiesto; no se imprime | `correo`, `dirección de correo electrónico` |
| `asistio` | **Filtra**: solo pasan las filas confirmadas | `asistencia`, `validado`, `confirmado`, `presente` |
| `evento` | Nombre del evento | `curso`, `taller` |
| `actividad` | La palabra antes del nombre: `ponencia`, `capacitacion`... | `tipo de actividad` |
| `detalles` | Fecha y lugar | `fecha`, `lugar`, `sede` |
| `firmante` | Quién firma | `firma` |
| `cargo` | Cargo de quien firma | `puesto` |
| `firmante2` | La segunda firma, si la hay | `firma 2`, `segundo firmante` |
| `cargo2` | Cargo del segundo firmante | `puesto 2`, `cargo 2` |

Notas:

- **No importan los acentos, las mayúsculas ni los signos**: `¿Asistió?`, `ASISTIO`
  y `asistio` son lo mismo.
- En `asistio` se aceptan como sí: `Sí`, `si`, `x`, `1`, `verdadero`, `TRUE`.
  Cualquier otra cosa, **incluido el vacío**, se toma como no confirmada.
- El filtro de asistencia **solo se activa si la columna está presente**. Los
  archivos hechos a mano, sin esa columna, siguen funcionando igual que siempre.
- Lo mismo con `firmante2`: si el archivo la trae, esas constancias salen con dos
  firmas aunque el panel diga una, y el generador lo avisa en pantalla. Ver la
  sección 9.
- `actividad` cambia la frase: con `ponencia` dice "como ASISTENTE **en la
  ponencia:**". Se aceptan `evento` (el de siempre), `ponencia`, `capacitacion`,
  `curso`, `taller`, `conferencia`, `sesion`, `jornada`, `seminario`, `congreso`,
  `simposio`, `diplomado`, `programa`, y `ninguno` para que diga solo
  "**en:**". Vacía, dice "en el evento", como siempre.
- Columnas como `Marca temporal` o `Código de asistencia` se ignoran sin avisar:
  el código se valida en la hoja de cálculo, no en el generador.

---

## 9. Constancias con dos firmas

Una constancia puede llevar **una firma o dos**. Se elige arriba del panel, en
**Firmas: 1 / 2**. Al poner 2 aparecen los campos de la segunda (nombre, cargo e
imagen) y la constancia las imprime lado a lado, con las dos rayas a la misma
altura.

Las **imágenes** de las firmas siempre salen del panel, nunca del archivo: un CSV
no puede llevar una imagen dentro.

Para un lote hay dos caminos:

- **Las mismas dos firmas para todos**: se eligen 2 en el panel, se llenan los
  campos, y ya. El archivo no necesita nada.
- **Que cambie según la fila**: se agrega al archivo una columna `firmante2` (y si
  hace falta `cargo2`). Las filas que la traigan salen con dos firmas aunque
  arriba diga 1, y el generador lo avisa al cargar el archivo.

> **Con el panel en 1**, una fila que deja `firmante2` vacía sale con una sola
> firma. Así se manda un solo archivo con constancias de los dos tipos.
>
> **Con el panel en 2** es al revés: la celda vacía toma la firma del panel, y
> todas salen con dos. El panel es el valor por omisión; el archivo lo pisa.

**Un detalle de diseño:** si el nombre o el cargo del segundo firmante son muy
largos, se parten en dos renglones para no empujar la otra firma fuera de la
hoja. Se ve bien, pero un cargo corto se lee mejor.

---

## 10. El ZIP y el correo

El generador descarga un `.zip` con todos los PDF y el manifiesto. Cada constancia
pesa unos 155 KB.

Para enviarlos hay dos caminos, y conviene saber el límite: **Gmail no deja
adjuntar más de 25 MB**, o sea unas 160 constancias por ZIP. Para un lote grande,
lo que sirve es una **combinación de correspondencia** que mande un correo por
persona con su propia constancia adjunta, usando la columna `email` del manifiesto.

Eso todavía no está hecho. Está pendiente de decidir.
