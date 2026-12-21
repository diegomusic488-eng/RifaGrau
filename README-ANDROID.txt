RIFASGRAU - ACTUALIZACIÓN PARA SUBIR DESDE ANDROID

IMPORTANTE:
- Esta carpeta contiene archivos de actualización, no las claves de tu proyecto.
- Haz primero una copia de seguridad del repositorio.
- No subas nunca una clave service_role o Secret key al navegador.
- La actualización no autoriza ni garantiza que una rifa con dinero real sea legal en tu país/estado. No recibas pagos hasta revisar licencias, edad mínima, geobloqueo, impuestos y proveedor de pagos con asesoría local.

PASOS:
1. Descomprime RifasGrau-actualizacion.zip en tu Android.
2. En GitHub abre el repositorio RifaGrau, rama main.
3. Para cada archivo de esta carpeta, abre la ruta equivalente en GitHub y reemplaza el contenido. Si la ruta no existe, usa Add file > Create new file y escribe la ruta completa.
4. Reemplaza:
   - app/page.tsx
   - lib/supabase/client.ts
5. Crea estos archivos:
   - app/login/page.tsx
   - app/account/page.tsx
   - app/admin/page.tsx
   - supabase/migration-rifasgrau-v2.sql
6. No elimines app/layout.tsx, app/globals.css, package.json ni supabase/schema.sql.
7. En Supabase > SQL Editor, ejecuta primero el schema.sql original solo si todavía no lo ejecutaste. Luego ejecuta migration-rifasgrau-v2.sql una sola vez.
8. En Authentication > URL Configuration, configura Site URL con tu dominio de Vercel y agrega ese dominio a Redirect URLs.
9. En Vercel revisa las variables:
   NEXT_PUBLIC_SUPABASE_URL = API URL
   NEXT_PUBLIC_SUPABASE_ANON_KEY = Publishable key (sb_publishable_...)
   Nunca uses Secret key ni service_role en NEXT_PUBLIC_*.
10. Espera el despliegue automático de Vercel.

ADMINISTRADOR:
1. Registra tu usuario desde /login.
2. En Supabase > SQL Editor, ejecuta esta consulta sustituyendo el correo:
   insert into public.user_roles(user_id, role)
   select id, 'admin' from auth.users where email='TU_CORREO';
3. Entra en /admin.
4. Configura métodos de pago desde Supabase > Table Editor > payment_methods. No marques un método como activo hasta verificar sus datos y requisitos legales.

ALCANCE Y PRUEBAS:
- La reserva se realiza mediante RPC transaccional y caduca según reservation_minutes.
- El usuario sube comprobante a Storage privado.
- El administrador revisa y aprueba/rechaza; el progreso de vendidos solo aumenta al aprobar.
- El listado público muestra rifas activas reales y no tarjetas de ejemplo.
- Debes probar con una rifa de prueba y pagos simulados antes de cualquier uso real.
- Esta entrega es una base funcional inicial; todavía requiere pruebas de seguridad, pruebas automatizadas, política de privacidad/términos, avisos legales, límites antiabuso y configuración de notificaciones y sorteos verificables.
