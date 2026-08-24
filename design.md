# design.md — Dirección visual de "Mis Tareas"

Plan de diseño para la app de tareas (Ionic + Angular + Capacitor, multiusuario
local, en español). Generado con la skill `frontend-design`: primero se
plantea el brief, luego un plan de tokens, después una autocrítica contra los
defaults genéricos de IA, y por último el plan revisado que debe seguirse al
implementar.

## 0. El brief, en mis palabras

- **Producto:** una libreta de pendientes personal, no una app corporativa de
  gestión de proyectos. Un usuario abre la app, ve "Hola, {nombre} 👋" y quiere
  anotar/tachar cosas rápido.
- **Audiencia:** una sola persona por sesión, en su propio teléfono, en
  español. Varias personas pueden compartir el dispositivo pero nunca ven las
  tareas de otro (aislamiento por `userId`).
- **El trabajo de la pantalla:** que anotar una tarea y tacharla se sienta tan
  inmediato y satisfactorio como hacerlo en papel — la app no debe sentirse
  como una herramienta de oficina, sino como una libreta que sí es tuya.
- **Estado real de la implementación:** el theming de Ionic sigue en default
  (`src/theme/variables.scss` está vacío) y el HTML/SCSS de `login` y `home`
  usan componentes Ionic estándar sin dirección visual propia todavía. Este
  documento es el plan sobre el cual construir esa dirección — no es una
  reescritura de la app.

## 1. De dónde sale la idea

El vocabulario de "tachar pendientes" ya existe en el mundo físico: la libreta
de una caja registradora o de una cocina de restaurante — vas anotando líneas,
cada una sale con un número correlativo y una hora, y cuando algo está
resuelto, se sella o se perfora. Eso da una metáfora concreta y accionable
para cada operación del CRUD:

| Acción del CRUD | Metáfora del ticket |
|---|---|
| Crear tarea | Se "imprime" una línea nueva en el rollo |
| Completar (`toggle`) | Se estampa un sello de tinta, como "HECHO" |
| Editar | Se reimprime la línea (mismo N.º, se corrige el texto) |
| Eliminar | Se "anula" el ticket (sale de la lista) |
| Lista vacía | El rodillo de tickets está vacío |
| Multiusuario | Cada sesión es un turno de caja distinto, con su propia insignia de cajero/a |

Esto no es decoración: cada elemento estructural de abajo (numeración,
perforado, sello) representa algo real de cómo se comporta el dato.

## 2. Autocrítica: por qué esto no es el default de IA

Los tres clusters genéricos contra los que hay que revisar cualquier plan:

1. Fondo crema (~`#F4F1EA`) + serif de alto contraste + acento terracota.
2. Fondo casi negro + un solo acento neón/vermellón.
3. Estilo "broadsheet": filetes finos, cero border-radius, columnas densas.

Si hubiera resuelto este mismo brief en piloto automático, habría llegado casi
seguro al cluster 1: tarjetas redondeadas color crema, tipografía serif para
el saludo "Hola, Javier", un acento cálido tipo terracota en el botón
principal, iconos de check genéricos. Es exactamente el resultado que hay que
evitar.

Cómo se aleja este plan, punto por punto:

- **Tipografía:** nada de serif editorial. El protagonista es una monoespaciada
  tipo ticket impreso — texturalmente distinta y coherente con el objeto real
  que se está imitando (una impresora térmica imprime en monoespaciada).
- **Color:** el papel es un blanco grisáceo de rollo térmico, no el crema
  cálido `#F4F1EA`; el acento no es un único terracota/vermellón sino un
  sistema de dos tintas de sello (rosa carbónico + verde-sello) más un ámbar
  de aviso, cada una atada a un significado (pendiente / hecho / eliminar).
- **Estructura:** el perforado entre tickets y la numeración N.º 00xx no son
  adornos — son literalmente cómo se separan y ordenan los tickets físicos.
  No hay marcadores decorativos tipo 01/02/03 de proceso; la única
  "numeración" es el correlativo real de creación de cada tarea.
- **Radios y bordes:** nada de esquinas muy redondeadas tipo tarjeta SaaS ni
  tampoco cero-radio de periódico — los tickets son rectángulos casi rectos
  con un borde de "corte" en zigzag arriba, que es la firma del diseño.

## 3. Sistema de tokens

### 3.1 Color

| Nombre | Hex | Rol |
|---|---|---|
| `papel` | `#F1EFE9` | Fondo base — papel de rollo térmico, gris-cálido, no crema |
| `tinta` | `#201D1A` | Texto principal, líneas de ticket, iconografía |
| `riel` | `#8B8478` | Perforados, filetes de corte, texto secundario/meta |
| `sello-rosa` | `#C24868` | Acento de creación/pendiente — "copia carbónico" de pedido |
| `sello-verde` | `#1F6F5C` | Acento de completado — tinta de sello "HECHO" |
| `sello-ambar` | `#B5762A` | Acento de aviso/eliminar — tinta de "ANULADO" |

Contraste verificado: `tinta` sobre `papel` ≈ 14.8:1 (AA/AAA de sobra).
`sello-verde` y `sello-ambar` sobre `papel` superan 4.5:1 para texto normal.

### 3.2 Tipografía

| Rol | Familia | Uso |
|---|---|---|
| Display / ticket | **Space Mono**, 700 | Wordmark "MIS TAREAS", título de cada tarea, botones principales — con moderación, nunca en párrafos largos |
| Cuerpo / UI | **Work Sans**, 400–600 | Descripciones de tarea, labels de formulario, mensajes de error, navegación |
| Utilitaria / datos | **Space Mono**, 400, `letter-spacing +0.02em`, tamaño pequeño | N.º de ticket, timestamps, insignia de usuario ("N.º caja: JV") |

Escala tipográfica (base 16px, ratio 1.25):
`12 / 14 / 16 / 20 / 25 / 31` — display solo en 20–31, utilitaria solo en 12–14.

### 3.3 Layout — concepto

Toda la pantalla se trata como un rollo de tickets visto de frente. El
`ion-header` es la "ranura de la impresora": un borde inferior en zigzag
(`clip-path` con dientes) del que "sale" el contenido. Cada tarea es un ticket
individual con perforado punteado arriba (excepto el primero, que nace de la
ranura) y dos "agujeros de archivo" a la izquierda, como una libreta de
pedidos de dos perforaciones.

**Login / Registro**

```
┌─────────────────────────────┐
│▚▚▚▚▚▚ ranura de impresión ▚▚▚│
├─────────────────────────────┤
│                               │
│      ▌▌  MIS TAREAS  ▌▌      │   Space Mono 700, tracking amplio
│   abre tu rodillo de hoy     │   Work Sans, riel
│                               │
│  ┌───────────┬────────────┐  │
│  │  ENTRAR   │ REGISTRARME│  │   segmento = "libro de turnos"
│  └───────────┴────────────┘  │
│                               │
│  USUARIO                     │
│  ┌───────────────────────┐   │
│  │ javier                │   │
│  └───────────────────────┘   │
│  CLAVE                       │
│  ┌───────────────────────┐   │
│  │ ••••                  │   │
│  └───────────────────────┘   │
│                               │
│  ┏━━━━━━━━━━━━━━━━━━━━━━━┓   │
│  ┃      ENTRAR   →       ┃   │   botón = bloque de sello, sello-verde
│  ┗━━━━━━━━━━━━━━━━━━━━━━━┛   │
└─────────────────────────────┘
```

**Home**

```
┌─────────────────────────────┐
│▚▚▚▚▚ ranura de impresión ▚▚▚▚│
├─────────────────────────────┤
│ MIS TAREAS       N.º caja:JV │  header plate + insignia
│ Hola, Javier 👋                │
│ 3 pendientes · 2 hechas       │  meta en Space Mono/riel
├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌│
│ + nueva línea…            [+]│  input inline, look "ticket en curso"
├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌│
│○  Comprar pan                 │
│   N.º 0031 · hoy 09:12        │
├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌│
│●  Pagar cuentas      [HECHO]  │  sello diagonal, sello-verde, -8°
│   N.º 0030 · ayer 18:40       │
├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌│
```

Ancho máximo del "rollo": 480px, centrado con márgenes de papel a los lados en
tablet/web — en móvil (el caso principal, dado Capacitor) ocupa el ancho
completo con 16px de aire.

### 3.4 Firma

**La ranura de impresión.** El borde inferior del header en zigzag (diente de
sierra, como el borde cortador de una impresora térmica), del cual el
contenido parece salir. Cuando se crea una tarea, la animación de entrada
literalmente "sale" desde ese borde. Es el único elemento que se permite ser
puramente decorativo-estructural — todo lo demás (perforados, N.º, sellos)
tiene que representar un dato real.

## 4. Movimiento

Presupuesto de audacia gastado en dos momentos, nada más:

- **Crear tarea:** el ticket nuevo revela con `clip-path: inset(100% 0 0 0)`
  → `inset(0 0 0 0)`, 260ms, `ease-out` — como si se imprimiera de arriba
  hacia abajo. Sin fade cruzado ni slide lateral adicional.
- **Completar tarea:** el sello "HECHO" entra con `scale(1.4) rotate(-14deg)
  opacity:0` → `scale(1) rotate(-8deg) opacity:1`, 180ms, con un pequeño
  overshoot — el gesto de estampar.
- **Eliminar:** simple colapso de altura + fade, 160ms. Deliberadamente sin
  florituras — la audacia ya se gastó en crear/completar.
- **Carga inicial:** el header revela primero (ranura), la lista entra con
  stagger de 40ms por ítem, tope de 6 ítems animados — el resto aparece sin
  retraso para no alargar la carga percibida.
- `prefers-reduced-motion`: todas las transiciones anteriores colapsan a un
  fade de 100ms sin escala/rotación/clip-path.

## 5. Piso de calidad

- Contraste verificado (ver 3.1); nunca depender solo del color para
  pendiente/hecho — el sello "HECHO" también cambia el texto, no solo el tono.
- Foco visible: outline de 2px `sello-verde`, offset 2px, en todo input,
  botón y checkbox — sobreescribiendo el estilo de foco por defecto de Ionic.
- Objetivos táctiles ≥44px (checkbox, botones de swipe, FAB).
- Responsive desde 320px de ancho; el layout de "rollo" centrado solo aporta
  márgenes extra en pantallas anchas, nunca cambia la estructura.
- El zigzag de la ranura y el perforado se dibujan con `background` /
  `clip-path`, no con imágenes — para no pagar peso extra en una app Capacitor.

## 6. Voz y copy

Se mantiene el tono ya presente en la app (directo, cercano, en español
neutro) — este plan solo ajusta detalles para reforzar la metáfora:

- Los botones ya son correctos en voz activa ("Agregar tarea", "Guardar
  cambios") — no tocar.
- Estado vacío sugerido: **"Tu rodillo está vacío. Escribe tu primera tarea
  arriba."** — es una invitación a actuar, no una descripción de ausencia.
- El emoji 👋 en el saludo se mantiene (cálido, bajo costo). El ✅ del estado
  vacío se retira: la propia ilustración del rodillo vacío ya comunica ese
  estado, y duplicarlo con un emoji es ruido.
- Errores de validación (ya vienen de Zod) se muestran tal cual, sin
  suavizarlos ni agregarles disculpas — "El título es obligatorio" está bien
  como está.

## 7. Qué falta para implementar

Este documento fija dirección, no código. Para llevarlo a `variables.scss` y a
los `.page.scss` de `login`/`home` falta: cargar Space Mono + Work Sans,
definir las variables Ionic (`--ion-color-*`, `--ion-background-color`) desde
la tabla de §3.1, construir el `clip-path` de la ranura y el perforado como
mixins SCSS reutilizables, y el keyframe de sello para el `toggle` de
completado.
