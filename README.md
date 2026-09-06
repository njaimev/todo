# Todo App

Lista de tareas (to-do) **multiusuario y 100 % local**, construida con **Ionic +
Angular 20 (standalone) + Capacitor**. Cada usuario tiene sus propias tareas
persistidas en el dispositivo con `@capacitor/preferences`; una tarea puede
llevar adjunta una **foto** (cámara) y una **ubicación** (GPS).

> El login/registro es **simulado** (sin backend): solo sirve para separar los
> datos por usuario en el mismo dispositivo. No es un mecanismo de seguridad.

## Stack

| Área | Tecnología |
|---|---|
| UI | Ionic 8, Angular 20 standalone, signals |
| Puente nativo | Capacitor 8 (`preferences`, `camera`, `geolocation`, `haptics`, `keyboard`, `status-bar`, `app`) |
| Validación | Zod (esquemas de `User`, `Todo` y formularios) |
| Tests | Jasmine + Karma + ts-mockito |

## Requisitos

- **Node.js 20+** y npm
- Para compilar la app nativa: **Android Studio** (Android) y/o **Xcode** (iOS, solo macOS)

## Instalación

```bash
npm install
```

## Ejecutar en el navegador (desarrollo)

```bash
npm start
```

Abre `http://localhost:4200`. En web, Capacitor Preferences usa `localStorage`, la
cámara abre el selector de archivos y la geolocalización la pide el navegador.

Para probar desde el móvil en la misma red WiFi:

```bash
npx ionic serve --external
```

## Ejecutar como app nativa (Capacitor)

```bash
npm run build          # compila la web a www/
npx cap sync           # copia www/ y plugins a los proyectos nativos
npx cap run android    # o: npx cap run ios
```

Si Gradle falla con `JAVA_HOME is not set`, apunta esa variable al JDK que trae
Android Studio (una sola vez):

```powershell
[Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Android\Android Studio\jbr", "User")
```

Alternativa: `npx cap open android` y ejecutar desde Android Studio.

## Depurar la WebView en el emulador (Chrome DevTools)

La app es una WebView, así que se inspecciona con las DevTools de Chrome igual que
una página web. Con el build de **debug** (`assembleDebug` / `npx cap run android`)
la depuración de WebView ya viene activada.

1. Ten el emulador corriendo y la app abierta.
2. En Chrome (o Edge) del PC abre `chrome://inspect/#devices`.
3. Marca **Discover USB devices**. Aparece `WebView in io.ionic.todo`; pulsa
   **inspect**.
4. Se abre una ventana de DevTools completa (Console, Network, Elements,
   Application → aquí ves las claves de Capacitor Preferences en `localStorage`).
   La primera vez descarga el frontend de DevTools, así que necesita internet.

Si no aparece el dispositivo:

```bash
adb devices                 # confirma que el emulador está conectado
adb kill-server && adb start-server
```

Solo para ver los `console.log` sin abrir DevTools:

```bash
adb logcat -s chromium Capacitor
```

## Tests

```bash
npm test         # modo watch, navegador Chrome (desarrollo)
npm run test:ci  # una pasada, headless, con cobertura y umbrales
```

`npm run test:ci` genera el reporte de cobertura en `coverage/app/` y falla si
baja de los umbrales definidos en `karma.conf.js` (80 % líneas / 75 % ramas).

Estrategia de pruebas:

- **Esquemas y servicios de datos** (`auth`, `todo`): `FakePreferencesService`
  en memoria (`src/testing/`).
- **`PreferencesService`**: test de integración real contra `localStorage`.
- **Cámara, geolocalización, guard y páginas**: dobles con **ts-mockito**; los
  plugins de Capacitor se inyectan vía tokens (`capacitor-plugins.ts`) para
  poder sustituirlos.

## Tests E2E en Android (Appium + WebdriverIO)

3 pruebas end-to-end sobre el APK real, encadenadas en una sesión: **registro →
crear tarea → completar tarea** ([e2e/specs/todo.e2e.ts](e2e/specs/todo.e2e.ts)).

Requisitos:

- Un **emulador Android arrancado** (o dispositivo con depuración USB).
- El **driver UiAutomator2** de Appium (ya viene como dependencia; si hiciera
  falta: `npx appium driver install uiautomator2`).

Preparar el APK y lanzar:

```bash
npm run e2e:sync                       # ng build + cap sync android

# compilar el APK de debug:
cd android && ./gradlew assembleDebug && cd ..    # Windows: .\gradlew.bat assembleDebug

npm run e2e:appium                      # arranca Appium y corre las 3 pruebas
```

Por defecto busca el APK en
`android/app/build/outputs/apk/debug/app-debug.apk`; se puede apuntar a otro con
`APP_APK=/ruta/al.apk npm run e2e:appium`. Config en [e2e/wdio.conf.ts](e2e/wdio.conf.ts).

**chromedriver**: la app es una WebView, así que Appium necesita un `chromedriver`
compatible con la versión de *Android System WebView* del dispositivo. El config
usa, por orden: `CHROMEDRIVER_PATH` → `e2e/drivers/chromedriver.exe` (si existe) →
autodescarga de Appium. Si la sesión falla con *"No Chromedriver found that can
automate Chrome X"*, mira la versión de WebView del emulador con
`adb shell dumpsys webviewupdate | grep "Current WebView package"`, baja el
binario que toque de <https://googlechromelabs.github.io/chrome-for-testing/>
(basta con que coincidan los 3 primeros números de versión) y déjalo en
`e2e/drivers/chromedriver.exe`.

### Ejecución verificada

Probado en el emulador `Medium_Phone` (Android System WebView 151.0.7922.83, con
`chromedriver 151.0.7922.138` en `e2e/drivers/`):

```
Todo App - flujo principal (Android)
   ✓ 1) registra un usuario nuevo y entra al Home
   ✓ 2) crea una tarea y la muestra en la lista
   ✓ 3) completa la tarea y la marca como hecha

3 passing (12.1s)
```

## Otros scripts

```bash
npm run build    # build de producción
npm run watch    # build incremental en modo desarrollo
npm run lint     # ESLint
```

## Estructura

```
src/app/
  schemas/     Esquemas Zod (user, todo) — fuente de los tipos
  services/    auth, todo, preferences, camera, geolocation
  guards/      auth.guard (protege /home)
  pages/       login, home
src/testing/   Dobles reutilizables para tests
```
