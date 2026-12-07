# Wawitapp Web (Online)

Versión web oficial de **Wawitapp**, conectada directamente al mismo backend en Supabase que la app Android (`https://jcvmwgremnieurtohrew.supabase.co`), diseñada para funcionar sin paso de compilación y publicarse directamente en **GitHub Pages**.

## Características incluidas
- **Inicio y Autenticación real**: Inicio de sesión, registro con selector de **1 a 5 bebés**, aceptación de normativas de la comunidad, verificación OTP, recuperación de contraseña, acceso con Google y unión mediante código compartido de pareja.
- **Comunidad Wawitapp**: Muro con filtros (*Toda la comunidad / Solo amistades*), reacciones, edición/eliminación y comentarios con ordenamiento tipo Facebook (*Más relevantes / Más recientes / Todos*).
- **Donaciones Solidarias**: Publicación con compresión de foto, categorías (`Pañales`, `Ropa`, `Juguetes`, `Cuna/Carritos`, `Otros`), solicitudes, aceptación directa, republicación y validación automática de **Modo Activo (< 36 meses)** vs **Modo Histórico (≥ 36 meses)**.
- **Foros de Apoyo**: Cuadrícula de 2 columnas con **Recetas y Alimentación**, **Rutinas de Sueño**, **Estimulación Temprana** y **Salud y Primeros Auxilios**, con *"Ver más"*, hilos fijados en perfil y respuestas ordenables.
- **Mensajes y Amistades**: Chat en tiempo real por entrega o amistad, directorio familiar y notificaciones.

## Publicar en GitHub Pages
1. Sube los cambios del repositorio a GitHub (`git push origin master`).
2. En tu repositorio de GitHub ve a **Settings → Pages → Source** y elige **GitHub Actions**.
3. El flujo [.github/workflows/deploy-pages.yml](../.github/workflows/deploy-pages.yml) publicará automáticamente la carpeta `Página web/`.
4. *(Opcional para inicio con Google en Web)*: En **Supabase → Authentication → URL Configuration → Redirect URLs**, añade `https://robirabs.github.io/Wawitapp/`.
