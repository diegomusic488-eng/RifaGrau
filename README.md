# RifasGrau

Base inicial de la plataforma web RifasGrau construida con Next.js, TypeScript, Tailwind y Supabase.

## Requisitos
- Node.js 20.9+
- Proyecto Supabase propio

## Ejecutar
1. Descomprime el proyecto.
2. En la carpeta del proyecto ejecuta `npm install`.
3. Copia `.env.example` a `.env.local`.
4. Completa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` con los datos de Project Settings > API en Supabase.
5. En Supabase > SQL Editor, ejecuta `supabase/schema.sql`.
6. Ejecuta `npm run dev` y abre `http://localhost:3000`.

## Estado de esta entrega
Incluye una página inicial responsive, búsqueda de rifas, conexión de lectura a Supabase y suscripción Realtime a cambios en `raffles`, junto con un esquema SQL inicial y políticas RLS.

La página usa tarjetas de ejemplo únicamente cuando Supabase no está configurado o no devuelve rifas. Se muestra un aviso para no confundirlas con operaciones reales.

## Pendiente antes de operar
Esta entrega es una base inicial, no una plataforma de rifas lista para recibir dinero. Faltan los flujos de Auth y perfil, reservas transaccionales mediante RPC, checkout, revisión de comprobantes, Storage privado, panel admin, notificaciones, resultados, pruebas automatizadas, integraciones de pago y revisión legal por jurisdicción. No habilites cobros ni rifas reales hasta completar esas partes y obtener las autorizaciones necesarias.

## Seguridad
No coloques claves `service_role` en el navegador ni en variables `NEXT_PUBLIC_*`. Las operaciones de reserva, liberación y aprobación deben implementarse en funciones PostgreSQL transaccionales y protegidas; nunca confíes en el estado enviado por el cliente.
