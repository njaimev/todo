# PLAN.md — Todo App (CRUD multiusuario con Capacitor Preferences)

Plan de implementación para una app de lista de tareas (to-do) con **Ionic CLI +
Angular + Capacitor**, donde cada usuario tiene sus propias tareas persistidas
localmente con el plugin `@capacitor/preferences`, y el Home muestra una pantalla
de bienvenida personalizada.

## 1. Alcance

- CRUD completo de tareas (crear, listar, editar/completar, eliminar).
- Múltiples usuarios en el mismo dispositivo, cada uno con sus propias tareas.
- Login/registro **simulado** (sin backend): se valida contra una lista de
  usuarios guardada también con Capacitor Preferences. No es un mecanismo de
  seguridad real, es solo para separar los datos por usuario en el dispositivo.
- Persistencia 100% local con `@capacitor/preferences` (clave-valor async,
  nativo en iOS/Android, con fallback a `localStorage` en web).
- Pantalla Home con mensaje de bienvenida (`Hola, <nombre>`) + lista de tareas.

Fuera de alcance (no implementar salvo que se apruebe explícitamente):
- Backend / API real, autenticación real, sincronización en la nube.
- Recuperación de contraseña, roles/permisos, notificaciones push.

## 2. Stack técnico

- **Ionic CLI** (`ionic start`, `ionic serve`, `ionic build`, `ionic cap sync`)
- **Angular** (standalone components, plantilla `ionic start todo blank --type=angular`)
- **Node.js** como runtime del CLI y del dev server
- **HTML + CSS** — componentes Ionic (`ion-list`, `ion-item`, `ion-modal`,
  `ion-checkbox`, `ion-fab`, `ion-toast`) con estilos propios en `.scss`
- **Capacitor** como puente nativo, con los plugins:
  - `@capacitor/preferences` (persistencia clave-valor)
  - `@capacitor/camera` (foto de referencia adjunta a una tarea)
  - `@capacitor/geolocation` (ubicación GPS adjunta a una tarea)
- **Zod** (`zod`) para definir y validar los esquemas de datos (usuarios, tareas
  y formularios), tanto al leer/escribir de Preferences como al procesar
  entradas de los formularios de la UI.

## 3. Modelo de datos (esquemas Zod)

Los tipos (`User`, `Todo`) se **infieren** de los esquemas Zod con `z.infer`,
así el tipo y la validación en runtime nunca se desincronizan.

```ts
// src/app/schemas/user.schema.ts
import { z } from 'zod';

export const userSchema = z.object({
  id: z.string(),
  username: z.string().trim().min(3, 'Mínimo 3 caracteres').max(20),
  password: z.string().min(4, 'Mínimo 4 caracteres'), // texto plano — solo separa datos localmente, NO es seguro
  createdAt: z.string(),
});
export type User = z.infer<typeof userSchema>;

// esquema usado por el formulario de login/registro (sin id/createdAt)
export const authFormSchema = userSchema.pick({ username: true, password: true });
export type AuthFormValues = z.infer<typeof authFormSchema>;

// src/app/schemas/todo.schema.ts
import { z } from 'zod';

export const todoSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string().trim().min(1, 'El título es obligatorio').max(80),
  description: z.string().max(300).optional(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Todo = z.infer<typeof todoSchema>;

// esquema usado por el formulario de crear/editar tarea
export const todoFormSchema = todoSchema.pick({ title: true, description: true });
export type TodoFormValues = z.infer<typeof todoFormSchema>;
```

## 4. Claves de Capacitor Preferences (namespacing por usuario)

Preferences solo guarda strings, así que cada valor se serializa con
`JSON.stringify` / `JSON.parse`.

| Clave                        | Contenido                                  |
|-------------------------------|---------------------------------------------|
| `todoapp_users`                | `User[]` — lista de todos los usuarios registrados |
| `todoapp_session`              | `string` — `id` del usuario con sesión activa |
| `todoapp_todos_<userId>`       | `Todo[]` — tareas de ese usuario únicamente |

Aislar los datos por clave (`todos_<userId>`) en vez de guardar un único array
mezclado evita tener que filtrar por `userId` en cada lectura y hace imposible
que un usuario vea accidentalmente tareas de otro.

## 5. Estructura de carpetas

```
todo/
├── angular.json
├── capacitor.config.ts
├── ionic.config.json
├── package.json
├── PLAN.md
└── src/
    └── app/
        ├── app.component.ts
        ├── app.routes.ts              # rutas standalone: '', 'login', 'home'
        ├── guards/
        │   └── auth.guard.ts          # CanActivate — redirige a /login si no hay sesión
        ├── schemas/
        │   ├── user.schema.ts         # userSchema, authFormSchema (Zod) + tipos inferidos
        │   └── todo.schema.ts         # todoSchema, todoFormSchema (Zod) + tipos inferidos
        ├── services/
        │   ├── preferences.service.ts # wrapper delgado sobre @capacitor/preferences (get/set/remove JSON)
        │   ├── auth.service.ts        # register, login, logout, getSession
        │   └── todo.service.ts        # getTodos, createTodo, updateTodo, toggleTodo, deleteTodo
        └── pages/
            ├── login/
            │   ├── login.page.ts      # formulario login + registro (toggle)
            │   ├── login.page.html
            │   └── login.page.scss
            └── home/
                ├── home.page.ts       # bienvenida + lista de tareas (CRUD)
                ├── home.page.html
                └── home.page.scss
```

## 6. Servicios (capa de datos)

**`preferences.service.ts`**
- `getItem<T>(key, schema: z.ZodType<T>): Promise<T | null>` — lee, hace
  `JSON.parse` y valida el resultado con `schema.parse(...)` antes de
  devolverlo. Si el dato guardado no matchea el esquema (versión vieja,
  corrupción, etc.), se trata como `null` en vez de romper la app.
- `getItemList<T>(key, schema: z.ZodType<T>): Promise<T[]>` — igual que arriba
  pero valida con `z.array(schema)`, devuelve `[]` si no hay datos.
- `setItem<T>(key, value: T, schema: z.ZodType<T>): Promise<void>` — valida
  `value` con `schema.parse(...)` **antes** de serializar y guardar (así nunca
  se persiste un dato inválido).
- `removeItem(key): Promise<void>`

**`auth.service.ts`**
- `register(values: AuthFormValues): Promise<User>` — valida `values` con
  `authFormSchema.parse(...)`, chequea que el username no exista, agrega a `todoapp_users`.
- `login(values: AuthFormValues): Promise<User>` — valida `values`, busca match,
  guarda `id` en `todoapp_session`.
- `logout(): Promise<void>` — remueve `todoapp_session`.
- `getSession(): Promise<User | null>` — restaura sesión al abrir la app (usado por `auth.guard.ts`).

**`todo.service.ts`** (todos los métodos reciben `userId` y operan solo sobre `todoapp_todos_<userId>`)
- `getTodos(userId): Promise<Todo[]>`
- `createTodo(userId, values: TodoFormValues): Promise<Todo>` — valida `values` con `todoFormSchema.parse(...)`.
- `updateTodo(userId, todoId, changes: Partial<TodoFormValues>): Promise<Todo>` — valida con `todoFormSchema.partial().parse(...)`.
- `toggleTodo(userId, todoId): Promise<Todo>`
- `deleteTodo(userId, todoId): Promise<void>`

Los errores de validación de Zod (`ZodError`) se capturan en las páginas y se
traducen a mensajes de campo (`error.flatten().fieldErrors`) para mostrarlos
bajo cada `ion-input`, en vez de mostrar el error crudo al usuario.

## 7. Rutas y flujo

1. Ruta `''` resuelve un `resolver`/chequeo rápido de sesión (`getSession()`) y
   redirige a `/home` o `/login` según corresponda.
2. `/home` está protegida por `auth.guard.ts` (`CanActivate`).
3. `HomePage` tiene botón de logout que limpia la sesión y navega a `/login`.

## 8. Pantalla Home (bienvenida + CRUD)

- Header (`ion-header` / `ion-toolbar`) con saludo personalizado:
  `Hola, {{ username }} 👋`.
- Lista de tareas del usuario activo (`ion-list` + `*ngFor`), cada `ion-item` con:
  - `ion-checkbox` para marcar completada (toggle),
  - título de la tarea (con clase CSS tachada si `completed`),
  - `ion-item-sliding` con botones de editar y eliminar (con `ion-alert` de confirmación al eliminar).
- `ion-fab` + `ion-modal` (o formulario inline) para crear/editar tarea.
- Estado vacío (mensaje + ilustración simple) cuando el usuario no tiene tareas todavía.
- `ion-toast` para feedback inmediato en cada acción (crear, completar, editar, eliminar).

## 9. Etapas de implementación (commits sugeridos)

- [ ] **Etapa 0 — Setup:** `ionic start todo blank --type=angular`, instalar `@capacitor/preferences` y `zod`, crear `schemas/` y `preferences.service.ts`.
- [ ] **Etapa 1 — Auth local:** `auth.service.ts` + `LoginPage` (login/registro simulado, validado con `authFormSchema`).
- [ ] **Etapa 2 — Rutas y guard:** `app.routes.ts` + `auth.guard.ts`, restauración de sesión al abrir la app.
- [ ] **Etapa 3 — Home + bienvenida:** `HomePage` con header de bienvenida y estado vacío.
- [ ] **Etapa 4 — CRUD de tareas:** `todo.service.ts` + crear/listar/editar/completar/eliminar, validado con `todoFormSchema` y aislado por `userId`.
- [ ] **Etapa 5 — Pulido:** validaciones de formulario, confirmaciones de borrado (`ion-alert`), logout, `ionic cap sync` y prueba en Android/iOS.
- [x] **Etapa 6 — Foto y GPS:** `camera.service.ts` + `geolocation.service.ts`, campos opcionales `photoDataUrl`/`location` en `todoSchema`, UI de captura en `HomePage`.

## 10. Permisos nativos (cámara y GPS)

Este proyecto todavía no tiene las carpetas `android`/`ios` (no se corrió
`npx cap add`). En web, `@capacitor/camera` y `@capacitor/geolocation` no
piden permiso explícito: la cámara usa el selector de archivos nativo del
navegador y el GPS usa el prompt propio de `navigator.geolocation`. Al
agregar las plataformas nativas hay que declarar estos permisos (los
plugins de Capacitor suelen fusionar los suyos automáticamente al correr
`npx cap sync`, pero conviene verificarlos):

**Android** (`android/app/src/main/AndroidManifest.xml`):
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

**iOS** (`ios/App/App/Info.plist`):
```xml
<key>NSCameraUsageDescription</key>
<string>Se usa la cámara para agregar una foto de referencia a una tarea.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>Se usa tu ubicación para agregarla a una tarea.</string>
```

El flujo de permisos en código (`camera.service.ts`, `geolocation.service.ts`)
solo llama a `checkPermissions()`/`requestPermissions()` en plataforma nativa
(`Capacitor.isNativePlatform()`), porque `requestPermissions()` no está
implementado en web y lanzaría un error si se invocara ahí.

## 11. Verificación

- Ejecutar `ng build` (o `ionic build`) después de cada etapa que toque tipos o rutas.
- Probar en navegador con `ionic serve` y, si aplica, en dispositivo/emulador con `npx cap sync && npx cap run android`.
- Probar con **al menos 2 usuarios distintos**: crear tareas en cada sesión y
  confirmar que no se mezclan entre sí.
- Cerrar y reabrir la app (o recargar) para confirmar que las tareas y la sesión
  persisten correctamente desde Capacitor Preferences.
- Revisar warnings de Angular/TypeScript antes de dar una etapa por terminada.
- Probar casos inválidos a propósito (username corto, password vacía, tarea sin
  título) y confirmar que `zod` bloquea la operación y muestra el mensaje de
  error correcto en vez de guardar datos inconsistentes.
