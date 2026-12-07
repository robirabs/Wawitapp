# Wawitapp Web (Online)

Versión web oficial de **Wawitapp**, conectada directamente al mismo backend en Supabase que la app Android (`https://jcvmwgremnieurtohrew.supabase.co`), diseñada para funcionar sin paso de compilación y publicarse directamente en **GitHub Pages**.

## Características incluidas
- **Inicio y Autenticación real**: Inicio de sesión, registro con selector de **1 a 5 bebés**, aceptación de normativas de la comunidad, verificación OTP, recuperación de contraseña, acceso con Google y unión mediante código compartido de pareja.
- **Comunidad Wawitapp**: Muro con filtros (*Toda la comunidad / Solo amistades*), reacciones, edición/eliminación y comentarios con ordenamiento tipo Facebook (*Más relevantes / Más recientes / Todos*).
- **Donaciones Solidarias**: Publicación con compresión de foto, categorías (`Pañales`, `Ropa`, `Juguetes`, `Cuna/Carritos`, `Otros`), solicitudes, aceptación directa, republicación y validación automática de **Modo Activo (< 36 meses)** vs **Modo Histórico (≥ 36 meses)**.
- **Foros de Apoyo**: Cuadrícula de 2 columnas con **Recetas y Alimentación**, **Rutinas de Sueño**, **Estimulación Temprana** y **Salud y Primeros Auxilios**, con *"Ver más"*, hilos fijados en perfil y respuestas ordenables.
- **Mensajes y Amistades**: Chat en tiempo real por entrega o amistad, directorio familiar y notificaciones.

## Probar en local (con Google / Gmail incluido)
Ejecuta [Abrir Wawitapp Web local.bat](./Abrir%20Wawitapp%20Web%20local.bat) (inicia en **`http://localhost:3000/`**, puerto ya autorizado por defecto en Supabase para volver tras iniciar sesión con Google).

## Publicar en GitHub Pages
1. Sube los cambios del repositorio a GitHub (`git push origin master`).
2. En tu repositorio de GitHub ve a **Settings → Pages → Source** y elige **GitHub Actions**.
3. El flujo [.github/workflows/deploy-pages.yml](../.github/workflows/deploy-pages.yml) publicará automáticamente la carpeta `Página web/`.
4. **Obligatorio para iniciar sesión con Google en GitHub Pages**: En tu panel de **Supabase → Authentication → URL Configuration → Redirect URLs**, agrega:
   - `https://robirabs.github.io/Wawitapp/**`
   - `http://localhost:3000/**` (necesario tanto para probar en local como para el login con Google en Android)
   - `http://127.0.0.1:*/**` (opcional si usas otro puerto en local).
   Si cambias **Site URL** a `https://robirabs.github.io/Wawitapp/`, agrega primero `http://localhost:3000/**` arriba para no romper el login con Google de Android.

## Verificación en Google Cloud Console (Branding / Pantalla de consentimiento)
- **Página principal de la aplicación**: `https://robirabs.github.io/Wawitapp/`
- **Política de Privacidad**: `https://robirabs.github.io/Wawitapp/privacidad.html`
- **Condiciones del Servicio**: `https://robirabs.github.io/Wawitapp/condiciones.html`
- **Dominio autorizado**: `robirabs.github.io`
