# MUSICÓLOGOS RD 🔊🇩🇴

**La cultura del bajo nunca se apaga.**

Comunidad dominicana del car audio: publicaciones, mercado de equipos, garaje
virtual, ranking de musicólogos, directorio de negocios e instaladores,
calculadora de cajones y planes MUSICÓLOGOS PRO.

Aplicación web instalable (PWA) pensada para teléfono Android, construida
**100% con herramientas gratuitas**: GitHub + Cloudflare Pages + Supabase Free.
Sin PC, sin dominio de pago, sin tarjeta.

## Qué trae la versión 1

- **Inicio**: feed de la comunidad, crear publicación (máx. 2,000 caracteres,
  10 por día), me gusta, comentarios (máx. 500) y reportar (la publicación se
  oculta y queda pendiente de moderación).
- **Mercado**: bajos, bocinas, plantas/amplificadores, radios/DSP y accesorios
  con precio en RD$, provincia y botón de WhatsApp; filtros por categoría y
  provincia; máximo 10 productos activos.
- **Publicar**: publicación o producto en venta.
- **Ranking**: musicólogos por categoría (General, Rey del Bajo, Mejor
  Chuchero, Mejor Instalación), un voto por categoría, sin votar por uno mismo.
- **Perfil**: datos del musicólogo, garaje virtual (vehículo, año, bajos,
  bocinas, planta, DSP, cajón), ficha técnica y moderación de reportados
  (aprobar/rechazar).
- **Directorio**: negocios e instaladores por provincia, con botones de
  llamar y WhatsApp.
- **Calculadora**: volumen de cajón (cm → litros y ft³), pulgadas ↔ cm e
  impedancia en serie/paralelo, con advertencias de seguridad.
- **MUSICÓLOGOS PRO**: planes y registro de interés (sin cobrar en la app).
- Instalable en Android como app (PWA) y abre sin conexión.

> **Datos en la v1:** se guardan en el `localStorage` del teléfono/navegador
> (cada quien ve lo suyo). La capa de datos (`js/datos.js`) está preparada
> para conectar Supabase y tener comunidad real compartida; ver abajo.

## Estructura

```
musicologos-rd/
├── index.html              Pantallas de la app
├── css/estilos.css         Diseño negro #080808 y rojo #D90018
├── js/datos.js             Capa de datos (localStorage hoy, Supabase mañana)
├── js/app.js               Lógica de pantallas y formularios
├── manifest.webmanifest    Datos de instalación PWA
├── service-worker.js       Apertura sin conexión
├── icons/                  icon-192.png, icon-512.png
├── supabase/esquema.sql    Tablas y políticas RLS para Supabase Free
└── README.md
```

## Probarla en local

Cualquier servidor estático sirve, por ejemplo:

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Publicarla gratis en Cloudflare Pages

1. Sube este código al repositorio de GitHub
   (`luismiguel38338-cmd/musicologos-rd`).
2. Crea una cuenta gratuita en [Cloudflare](https://dash.cloudflare.com)
   (sin tarjeta, plan Free).
3. Ve a **Workers & Pages → Create → Pages → Connect to Git** y elige el
   repositorio `musicologos-rd`.
4. Configuración de construcción:
   - **Framework preset:** None
   - **Build command:** *(déjalo vacío)*
   - **Build output directory:** `/` (la raíz del repo)
5. **Save and Deploy.** Quedará en una dirección gratuita tipo
   `https://musicologos-rd.pages.dev` con HTTPS incluido.
6. Cada cambio que subas a GitHub se publica solo.

### Instalarla en Android

1. Abre la dirección de Cloudflare en **Chrome**.
2. Menú ⋮ → **Instalar aplicación** (o «Añadir a pantalla de inicio»).
3. Confirma y ábrela desde su icono, como una app normal. Sin pagar Google Play.

## Conectar Supabase (comunidad real, gratis)

Cuando quieras que publicaciones, productos y votos se compartan entre todos:

1. Crea una cuenta gratuita en [Supabase](https://supabase.com) y un proyecto
   llamado `musicologos-rd` (plan **Free**, sin tarjeta).
2. En **SQL Editor**, pega y ejecuta todo `supabase/esquema.sql`
   (tablas + Row Level Security).
3. En **Authentication**, activa correo/contraseña (y Google si quieres).
4. En **Storage**, crea el bucket público `musicologos-media` para fotos
   (WebP comprimido, máx. recomendado 500 KB por foto, 5 por publicación;
   en la v1 no se suben videos porque consumen la cuota gratuita).
5. Copia la **Project URL** y la clave **anon/publishable** desde
   **Project Settings → API** y úsalas en el frontend. Con RLS activo esa
   clave es segura de publicar. **La clave `service_role` jamás va en la
   app ni en GitHub.**
6. Sustituye la implementación de `js/datos.js` por llamadas a Supabase
   manteniendo las mismas funciones; el resto de la app no cambia.

Límites del plan Free a cuidar: 500 MB de base de datos, 1 GB de archivos y
5 GB de transferencia al mes; el proyecto puede pausarse tras ~1 semana sin
uso (se reactiva entrando al panel). Exporta la base de datos de vez en cuando.

## Monetización (después, sin pagar herramientas)

Primero audiencia, luego espacios comerciales gestionados por WhatsApp:
negocio destacado RD$500/mes, instalador destacado RD$350/mes, publicación
patrocinada RD$200, patrocinador de competencia por acuerdo. No cobrar por
funciones que aún no existan; una captura no prueba un pago.

## Reglas de oro para no gastar

- No activar planes de pago ni servicios que pidan tarjeta.
- No comprar dominio: basta el subdominio gratuito de Cloudflare.
- Si una cuota gratuita se agota, se reduce el consumo o se aplaza la
  función; nunca se activan cargos sin autorización del dueño.

---
LM PRODUCE · MUSICÓLOGOS RD — La cultura del bajo nunca se apaga 🇩🇴
