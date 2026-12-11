/* MUSICÓLOGOS RD — capa de datos.
 *
 * Versión 1 (100% gratuita, sin backend): todo se guarda en localStorage
 * del teléfono/navegador. La interfaz de este módulo (window.MusicologosDatos)
 * está pensada para sustituir la implementación por Supabase Free después
 * sin tocar el resto de la app: mismas funciones, misma forma de datos.
 * Ver supabase/esquema.sql y el README para la conexión.
 */
(function () {
  'use strict';

  var CLAVE = 'musicologos_rd_v1';

  var PROVINCIAS = [
    'Azua', 'Bahoruco', 'Barahona', 'Dajabón', 'Distrito Nacional', 'Duarte',
    'El Seibo', 'Elías Piña', 'Espaillat', 'Hato Mayor', 'Hermanas Mirabal',
    'Independencia', 'La Altagracia', 'La Romana', 'La Vega',
    'María Trinidad Sánchez', 'Monseñor Nouel', 'Monte Cristi', 'Monte Plata',
    'Pedernales', 'Peravia', 'Puerto Plata', 'Samaná', 'San Cristóbal',
    'San José de Ocoa', 'San Juan', 'San Pedro de Macorís', 'Sánchez Ramírez',
    'Santiago', 'Santiago Rodríguez', 'Santo Domingo', 'Valverde'
  ];

  var CATEGORIAS_PRODUCTO = {
    bajos: 'Bajos / Subwoofers',
    bocinas: 'Bocinas y tweeters',
    plantas: 'Plantas / Amplificadores',
    radios: 'Radios y DSP',
    accesorios: 'Cables y accesorios'
  };

  var CATEGORIAS_RANKING = {
    general: 'General',
    bajo: 'Rey del Bajo',
    chuchero: 'Mejor Chuchero',
    instalacion: 'Mejor Instalación'
  };

  var LIMITES = {
    textoPublicacion: 2000,
    textoComentario: 500,
    publicacionesPorDia: 10,
    productosActivos: 10
  };

  function estadoInicial() {
    return {
      perfil: null,          // {nombre, provincia, ciudad, bio}
      garaje: null,          // {vehiculo, ano, bajos, bocinas, planta, dsp, cajon}
      publicaciones: [],     // {id, autor, provincia, texto, fecha, estado, meGusta:[], comentarios:[{autor,texto,fecha}]}
      productos: [],         // {id, titulo, categoria, precio, provincia, whatsapp, descripcion, fecha, estado}
      miembros: [],          // {id, nombre, provincia, sistema, fecha}
      votos: {},             // {categoria: miembroId} — un voto por categoría
      negocios: [],          // {id, nombre, tipo, provincia, telefono, direccion, fecha}
      interesesPro: []       // {id, plan, nombre, whatsapp, fecha}
    };
  }

  function cargar() {
    try {
      var crudo = localStorage.getItem(CLAVE);
      if (!crudo) return estadoInicial();
      var datos = JSON.parse(crudo);
      var base = estadoInicial();
      Object.keys(base).forEach(function (k) {
        if (datos[k] === undefined) datos[k] = base[k];
      });
      return datos;
    } catch (e) {
      return estadoInicial();
    }
  }

  var estado = cargar();

  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
      return true;
    } catch (e) {
      return false;
    }
  }

  function id() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  }

  function hoy() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function esMismoDia(fechaISO) {
    var d = new Date(fechaISO);
    return (d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()) === hoy();
  }

  function normalizarTelefono(tel) {
    var digitos = String(tel || '').replace(/\D/g, '');
    if (digitos.length === 10) digitos = '1' + digitos; // RD: +1
    return digitos;
  }

  window.MusicologosDatos = {
    PROVINCIAS: PROVINCIAS,
    CATEGORIAS_PRODUCTO: CATEGORIAS_PRODUCTO,
    CATEGORIAS_RANKING: CATEGORIAS_RANKING,
    LIMITES: LIMITES,
    normalizarTelefono: normalizarTelefono,

    obtener: function () { return estado; },

    /* ---------- Perfil y garaje ---------- */
    guardarPerfil: function (perfil) {
      estado.perfil = perfil;
      return guardar();
    },
    guardarGaraje: function (garaje) {
      estado.garaje = garaje;
      return guardar();
    },
    nombreUsuario: function () {
      return (estado.perfil && estado.perfil.nombre) || 'Musicólogo RD';
    },

    /* ---------- Publicaciones ---------- */
    publicacionesVisibles: function () {
      return estado.publicaciones
        .filter(function (p) { return p.estado === 'publicada'; })
        .slice()
        .sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
    },
    publicacionesReportadas: function () {
      return estado.publicaciones
        .filter(function (p) { return p.estado === 'pendiente'; })
        .slice()
        .sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
    },
    publicacionesDeHoy: function () {
      return estado.publicaciones.filter(function (p) { return esMismoDia(p.fecha); }).length;
    },
    crearPublicacion: function (autor, provincia, texto) {
      var pub = {
        id: id(), autor: autor, provincia: provincia, texto: texto,
        fecha: new Date().toISOString(), estado: 'publicada',
        meGusta: [], comentarios: []
      };
      estado.publicaciones.push(pub);
      return guardar() ? pub : null;
    },
    alternarMeGusta: function (pubId) {
      var pub = estado.publicaciones.find(function (p) { return p.id === pubId; });
      if (!pub) return null;
      var yo = this.nombreUsuario();
      var i = pub.meGusta.indexOf(yo);
      if (i >= 0) pub.meGusta.splice(i, 1); else pub.meGusta.push(yo);
      guardar();
      return pub;
    },
    comentar: function (pubId, texto) {
      var pub = estado.publicaciones.find(function (p) { return p.id === pubId; });
      if (!pub) return null;
      pub.comentarios.push({
        autor: this.nombreUsuario(), texto: texto, fecha: new Date().toISOString()
      });
      guardar();
      return pub;
    },
    reportarPublicacion: function (pubId) {
      var pub = estado.publicaciones.find(function (p) { return p.id === pubId; });
      if (!pub) return false;
      pub.estado = 'pendiente'; // se oculta hasta moderación
      return guardar();
    },
    moderarPublicacion: function (pubId, aprobar) {
      var i = estado.publicaciones.findIndex(function (p) { return p.id === pubId; });
      if (i < 0) return false;
      if (aprobar) estado.publicaciones[i].estado = 'publicada';
      else estado.publicaciones.splice(i, 1);
      return guardar();
    },

    /* ---------- Mercado ---------- */
    productos: function (categoria, provincia) {
      return estado.productos
        .filter(function (p) { return p.estado === 'activo'; })
        .filter(function (p) { return !categoria || p.categoria === categoria; })
        .filter(function (p) { return !provincia || p.provincia === provincia; })
        .slice()
        .sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
    },
    productosActivos: function () {
      return estado.productos.filter(function (p) { return p.estado === 'activo'; }).length;
    },
    crearProducto: function (datos) {
      var prod = {
        id: id(), titulo: datos.titulo, categoria: datos.categoria,
        precio: datos.precio, provincia: datos.provincia,
        whatsapp: normalizarTelefono(datos.whatsapp),
        descripcion: datos.descripcion || '',
        fecha: new Date().toISOString(), estado: 'activo'
      };
      estado.productos.push(prod);
      return guardar() ? prod : null;
    },
    marcarProductoVendido: function (prodId) {
      var prod = estado.productos.find(function (p) { return p.id === prodId; });
      if (!prod) return false;
      prod.estado = 'vendido';
      return guardar();
    },

    /* ---------- Ranking ---------- */
    miembros: function () { return estado.miembros.slice(); },
    crearMiembro: function (nombre, provincia, sistema) {
      var miembro = {
        id: id(), nombre: nombre, provincia: provincia,
        sistema: sistema || '', fecha: new Date().toISOString()
      };
      estado.miembros.push(miembro);
      return guardar() ? miembro : null;
    },
    miVoto: function (categoria) { return estado.votos[categoria] || null; },
    votar: function (categoria, miembroId) {
      // Un voto por categoría; votar de nuevo por otro cambia el voto.
      estado.votos[categoria] = miembroId;
      return guardar();
    },
    conteoVotos: function (categoria) {
      // En v1 local el conteo refleja tu voto; con Supabase será el total real.
      var conteo = {};
      var elegido = estado.votos[categoria];
      if (elegido) conteo[elegido] = 1;
      return conteo;
    },

    /* ---------- Directorio ---------- */
    negocios: function (provincia) {
      return estado.negocios
        .filter(function (n) { return !provincia || n.provincia === provincia; })
        .slice()
        .sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
    },
    crearNegocio: function (datos) {
      var negocio = {
        id: id(), nombre: datos.nombre, tipo: datos.tipo,
        provincia: datos.provincia, telefono: normalizarTelefono(datos.telefono),
        direccion: datos.direccion || '', fecha: new Date().toISOString()
      };
      estado.negocios.push(negocio);
      return guardar() ? negocio : null;
    },

    /* ---------- MUSICÓLOGOS PRO ---------- */
    registrarInteresPro: function (plan, nombre, whatsapp) {
      var interes = {
        id: id(), plan: plan, nombre: nombre,
        whatsapp: normalizarTelefono(whatsapp), fecha: new Date().toISOString()
      };
      estado.interesesPro.push(interes);
      return guardar() ? interes : null;
    },
    interesesPro: function () { return estado.interesesPro.slice().reverse(); }
  };
})();
