# ESPECIFICACIÓN TÉCNICA Y PRD: WAWITAPP (ANDROID NATIVO)

## 1. Visión General y Propósito del Proyecto
Actúa como un Arquitecto de Software Android Senior. Tu objetivo es desarrollar **Wawitapp**, una red social comunitaria y plataforma de economía circular (donación de artículos) orientada exclusivamente a padres primerizos y familias con niños de 0 a 3 años. 
- **Filosofía:** 100% gratuita, sin fines de lucro, enfocada en el apoyo mutuo local.
- **Privacidad por Diseño (Sin GPS):** La app NO solicita permisos de geolocalización (`ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION`). La ubicación se gestiona mediante texto manual introducido por el usuario (ej. "Centro, Madrid" o "Majadahonda, Madrid").
- **Regla de Negocio Crítica (Límite de 3 años):** En el registro se solicita la fecha de nacimiento del bebé (`baby_birth_date`). El sistema calcula la edad dinámicamente:
  - **Modo Activo (< 36 meses):** El usuario puede publicar donaciones, solicitar artículos, usar el chat, el muro social y los foros.
  - **Modo Histórico (≥ 36 meses):** El perfil pasa automáticamente a estado "Histórico". Se bloquea en la UI y en la lógica de negocio el botón/acción de *Solicitar Donaciones* (para evitar abusos), pero se mantiene activa la capacidad de *Ofrecer/Publicar Donaciones* y participar dando consejos en la comunidad.

---

## 2. Sistema de Diseño e Identidad Visual (UI/UX)
Implementa **Material Design 3** con Jetpack Compose respetando estrictamente la paleta e identidad del prototipo:
- **Color Primario (Lavanda Bebé):** `#B59AE1` (Botones principales, barras superiores `TopAppBar`, burbujas de chat enviadas, chips seleccionados e iconos activos).
- **Variante / Contenedor Primario (Lavanda Suave):** `#F2ECFA` (Fondos de tarjetas destacadas, cabeceras de esquema, contenedores secundarios).
- **Fondo Principal:** `#FFFFFF` (Blanco puro) y `#F8F9FA` (Gris ultra claro para fondos de listas y tarjetas de campos de texto).
- **Texto Principal:** `#1E1E1E` (Gris carbón para máxima legibilidad).
- **Texto Secundario / Placeholders:** `#757575`.
- **Acentos Semánticos:** `#FF5252` (Rojo coral para icono de "Me gusta" / Corazón activo).
- **Estética de Componentes:**
  - Botones principales tipo píldora (`RoundedCornerShape(50)`) con fondo `#B59AE1` y texto blanco en negrita.
  - Campos de texto (`OutlinedTextField` / `TextField`) con bordes redondeados (`12.dp`), fondo gris claro sin bordes agresivos.
  - Tarjetas (`ElevatedCard` / `Card`) con esquinas de `16.dp` y elevación suave (`2.dp`).

---

## 3. Stack Tecnológico Requerido
- **Lenguaje:** Kotlin 2.x.
- **UI Framework:** Jetpack Compose (Material 3) + Navigation Compose (Tipado seguro).
- **Arquitectura:** MVVM + Clean Architecture (Capas `data`, `domain`, `ui` con `StateFlow` y `ViewModel`).
- **Inyección de Dependencias:** Hilt o Koin.
- **Backend as a Service (BaaS):** Supabase Kotlin SDK (`io.github.jan-tennert.supabase`):
  - `auth-kt` (Autenticación por Email y Contraseña).
  - `postgrest-kt` (Base de datos PostgreSQL).
  - `realtime-kt` (Mensajería en vivo para el Chat y actualizaciones del feed).
  - `storage-kt` (Subida de fotos de artículos donados y avatares).
- **Carga de Imágenes:** Coil (`coil-compose`).

---

## 4. Estructura de Pantallas y Flujo de Navegación

### 4.1. Pantalla 1: Inicio / Bienvenida (`WelcomeScreen`)
- **Elementos:**
  - Imagotipo central de Wawitapp (icono de manos/corazón y bebé en tono lavanda).
  - Subtítulo: *"La red de apoyo para padres primerizos. Regístrate y accede a donaciones de la comunidad de forma 100% gratuita."*
  - Botón primario relleno (`#B59AE1`): **INGRESAR** -> Navega a `LoginScreen`.
  - Botón secundario con borde lavanda (`OutlinedButton`): **REGISTRARSE** -> Navega a `RegisterScreen`.
  - Enlace de texto inferior: **Sobre Wawitapp.** -> Navega a `AboutScreen`.

### 4.2. Pantalla: Sobre Wawitapp (`AboutScreen`)
- **Elementos:**
  - Barra superior con botón de retroceso y título *"Sobre Wawitapp"*.
  - Tres tarjetas informativas con fondo suave (`#F2ECFA`):
    1. **¿Qué es Wawitapp?**: *"Una red social y de donación exclusiva para familias con niños de 0 a 3 años, diseñada para el apoyo mutuo y estrictamente sin fines de lucro."*
    2. **Nuestra Regla Clave**: *"Al cumplir el niño los 3 años, el perfil pasa a modo 'Histórico': ya no se podrán solicitar donaciones para evitar posibles abusos, pero el usuario podrá seguir donando a otros."*
    3. **Donaciones en tu Zona**: *"Todo en la plataforma es gratuito. Ingresa tu ubicación manualmente (tu barrio o ciudad) para encontrar artículos y apoyo cerca de ti sin comprometer tu privacidad."*

### 4.3. Flujo de Autenticación (`LoginScreen` y `RegisterScreen`)
- **Login (`LoginScreen`):**
  - Título: *"¡Hola de nuevo!"*, subtítulo: *"Ingresa tus datos para continuar."*
  - Input `Correo Electrónico` (`ejemplo@correo.com`).
  - Input `Contraseña` con toggle de visibilidad (icono de ojo).
  - Texto clicable en lavanda: *"¿Olvidaste tu contraseña?"*.
  - Botón primario: **INGRESAR**.
- **Registro (`RegisterScreen`):**
  - Título: *"Crear Cuenta"*.
  - Inputs obligatorios:
    1. `Nombre Completo` (Ej. "Tu nombre").
    2. `Correo Electrónico` (`ejemplo@correo.com`).
    3. `Contraseña`.
    4. `Ubicación (Barrio / Ciudad)` (Ej. "Centro, Madrid").
    5. `Fecha de nacimiento de tu bebé` (Selector de fecha `DatePicker` con formato `DD / MM / YYYY`).
  - `Checkbox` obligatorio: *"Confirmo que soy padre/madre y acepto las normativas de la comunidad."*
  - Botón primario: **REGISTRARSE** (Valida campos, registra en Supabase Auth y crea registro en tabla `profiles`).

### 4.4. Contenedor Principal con Barra de Navegación Inferior (`MainScaffold`)
Tras autenticarse, el usuario accede a un `Scaffold` con `NavigationBar` inferior de 4 pestañas:
1. **Donaciones Cerca (`DonationsFeedScreen`) - Pantalla Principal:**
   - Cabecera lavanda con título *"Donaciones Cerca"*.
   - Barra de búsqueda: *"Buscar pañales..."*.
   - `FilterChips` horizontales: **Todo** (seleccionado en lavanda), **Pañales**, **Ropa**, **Juguetes**, **Cuna/Carritos**.
   - `LazyVerticalGrid` (2 columnas) mostrando tarjetas de artículos: Imagen cuadrada superior, título (ej. *"Paquetes pañales L2"*, *"Lote ropa 0-6 m"*, *"Juguetes est."*), y etiqueta de zona/cercanía.
   - `FloatingActionButton` (`+` en color `#B59AE1`) para publicar una nueva donación (abre pantalla de creación con foto, título, categoría y descripción).
   - Al pulsar un artículo: abre el detalle con botón **"Solicitar / Contactar"** (deshabilitado con aviso explicativo si el usuario está en *Modo Histórico ≥ 3 años*).
2. **Comunidad Wawitapp (`CommunityWallScreen`):**
   - Cabecera lavanda: *"Comunidad Wawitapp"*.
   - Barra superior de publicación rápida con avatar del usuario y campo *"Comparte un consejo..."*.
   - `LazyColumn` de publicaciones rápidas (Tarjetas con Avatar, Nombre, Tiempo relativo ej. *"Hace 2 horas"*, Texto del post, contador de Corazones ❤️ y contador de Comentarios 💬).
3. **Foros de Apoyo (`ForumsScreen`):**
   - Cabecera lavanda: *"Foros de Apoyo"*.
   - Buscador: *"🔍 Buscar en foros..."*.
   - Sección **"Categorías Destacadas"**:
     - 🍲 **Recetas y Alimentación:** *"Papillas, BLW y nutrición para bebés de 0 a 3 años."* (Contador de temas activos).
     - 🌙 **Rutinas de Sueño:** *"Consejos para mejorar el descanso y lidiar con regresiones."*
     - 🧸 **Estimulación Temprana:** *"Juegos para el desarrollo motriz y cognitivo."*
   - Dentro de cada categoría: listado de hilos donde los usuarios pueden **Crear Hilos**, **Votar (Upvote)** respuestas útiles y **Fijar Recetas** en su perfil personal.
4. **Chat Privado (`ChatListScreen` y `ChatDetailScreen`):**
   - Vista de conversación (`ChatDetailScreen`):
     - `TopAppBar` con flecha atrás, avatar y nombre del contacto (ej. *"Laura G."*).
     - Banner superior fijo bajo la cabecera: *"📦 Coordinando: [Nombre del Artículo]"* (ej. *"Coordinando: Pañales L2"*).
     - Lista de mensajes en tiempo real: Burbujas enviadas alineadas a la derecha en color lavanda (`#B59AE1`) con texto blanco; burbujas recibidas alineadas a la izquierda en gris claro (`#F1F1F1`) con texto oscuro.
     - Barra inferior con botón `+`, input redondeado *"Escribe un mensaje..."* y botón de envío en lavanda (`➤`).

---

## 5. Instrucciones de Generación para Antigravity
1. Genera la estructura completa de paquetes (`ui/theme`, `ui/screens`, `viewmodel`, `data/model`, `data/repository`, `di`).
2. Configura `Color.kt` y `Theme.kt` aplicando estrictamente el color `#B59AE1` como eje visual.
3. Crea la clase utilitaria `BabyAgeValidator` que reciba `babyBirthDate: LocalDate` y devuelva `isHistoricalMode: Boolean` (`ChronoUnit.MONTHS.between(birthDate, LocalDate.now()) >= 36`).
4. Implementa el cliente de Supabase (`SupabaseClientModule`) leyendo `SUPABASE_URL` y `SUPABASE_ANON_KEY` desde `BuildConfig` / `local.properties`.