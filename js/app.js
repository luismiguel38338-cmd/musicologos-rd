/* MUSICÓLOGOS RD — lógica de la aplicación (v1 local, lista para Supabase) */
(function () {
  'use strict';
  var D = window.MusicologosDatos;

  /* ---------- Utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(texto) {
    return String(texto == null ? '' : texto)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fechaCorta(iso) {
    try {
      return new Date(iso).toLocaleString('es-DO', {
        day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
      });
    } catch (e) { return ''; }
  }
  function dinero(n) {
    return 'RD$' + Number(n).toLocaleString('es-DO');
  }
  var avisoTimer = null;
  function avisar(mensaje, esError) {
    var aviso = $('aviso');
    aviso.textContent = mensaje;
    aviso.className = 'aviso' + (esError ? ' error-aviso' : '');
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(function () { aviso.classList.add('oculto'); }, 3400);
  }
  function mostrarError(id, mensaje) {
    var el = $(id);
    if (!mensaje) { el.classList.add('oculto'); el.textContent = ''; return; }
    el.textContent = mensaje;
    el.classList.remove('oculto');
  }
  function telefonoValido(tel) {
    var d = D.normalizarTelefono(tel);
    return d.length === 11 && d.charAt(0) === '1';
  }

  /* ---------- Navegación ---------- */
  var VISTAS = ['inicio', 'mercado', 'publicar', 'ranking', 'perfil', 'directorio', 'calculadora', 'pro'];
  function irA(vista) {
    if (VISTAS.indexOf(vista) < 0) vista = 'inicio';
    VISTAS.forEach(function (v) {
      $('vista-' + v).classList.toggle('activa', v === vista);
    });
    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      btn.classList.toggle('activa', btn.getAttribute('data-ir') === vista);
    });
    window.scrollTo({ top: 0 });
    if (vista === 'inicio') pintarFeed();
    if (vista === 'mercado') pintarMercado();
    if (vista === 'ranking') pintarRanking();
    if (vista === 'perfil') { pintarFicha(); pintarModeracion(); }
    if (vista === 'directorio') pintarDirectorio();
    if (vista === 'pro') pintarInteresesPro();
  }
  document.querySelectorAll('[data-ir]').forEach(function (btn) {
    btn.addEventListener('click', function () { irA(btn.getAttribute('data-ir')); });
  });

  /* ---------- Selectores de provincia ---------- */
  function llenarProvincias(select, conTodas) {
    var html = conTodas ? '<option value="">Todas las provincias</option>' : '';
    html += D.PROVINCIAS.map(function (p) {
      return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
    }).join('');
    select.innerHTML = html;
  }
  ['pubProvincia', 'prodProvincia', 'miembroProvincia', 'perfilProvincia', 'negocioProvincia']
    .forEach(function (id) { llenarProvincias($(id), false); });
  ['filtroProvincia', 'filtroNegocioProvincia']
    .forEach(function (id) { llenarProvincias($(id), true); });
  // Provincia por defecto razonable
  ['pubProvincia', 'prodProvincia', 'miembroProvincia', 'perfilProvincia', 'negocioProvincia']
    .forEach(function (id) { $(id).value = 'Santo Domingo'; });

  /* ================= INICIO / FEED ================= */
  function pintarFeed() {
    var estado = $('estadoFeed');
    var feed = $('feed');
    var pubs = D.publicacionesVisibles();
    if (!pubs.length) {
      estado.className = 'estado vacio';
      estado.innerHTML = 'Todavía no hay publicaciones.<br>¡Sé el primero en mostrar tu sistema! 🔊';
      feed.innerHTML = '';
      return;
    }
    estado.className = 'estado oculto';
    var yo = D.nombreUsuario();
    feed.innerHTML = pubs.map(function (p) {
      var meGusta = p.meGusta.indexOf(yo) >= 0;
      var comentarios = p.comentarios.map(function (c) {
        return '<div class="comentario"><div class="meta"><strong>' + esc(c.autor) +
          '</strong> · ' + esc(fechaCorta(c.fecha)) + '</div>' + esc(c.texto) + '</div>';
      }).join('');
      return '<article class="tarjeta publicacion" data-id="' + p.id + '">' +
        '<div class="autor">' + esc(p.autor) + '</div>' +
        '<div class="meta">📍 ' + esc(p.provincia) + ' · ' + esc(fechaCorta(p.fecha)) + '</div>' +
        '<p class="texto">' + esc(p.texto) + '</p>' +
        '<div class="botones-fila">' +
          '<button type="button" class="btn ' + (meGusta ? 'btn-rojo' : 'btn-oscuro') + '" data-accion="megusta">' +
            (meGusta ? '❤️' : '🤍') + ' Me gusta (' + p.meGusta.length + ')</button>' +
          '<button type="button" class="btn btn-oscuro" data-accion="comentar">💬 Comentar (' + p.comentarios.length + ')</button>' +
          '<button type="button" class="btn btn-oscuro" data-accion="reportar">🚩 Reportar</button>' +
        '</div>' +
        '<div class="comentarios">' + comentarios +
          '<form class="form-comentario" data-form-comentario>' +
            '<input type="text" maxlength="' + D.LIMITES.textoComentario + '" placeholder="Escribe un comentario…" aria-label="Escribe un comentario">' +
            '<button type="submit" class="btn btn-rojo btn-pequeno">Enviar</button>' +
          '</form>' +
        '</div></article>';
    }).join('');
  }

  $('feed').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-accion]');
    if (!btn) return;
    var tarjeta = btn.closest('.publicacion');
    var id = tarjeta.getAttribute('data-id');
    var accion = btn.getAttribute('data-accion');
    if (accion === 'megusta') { D.alternarMeGusta(id); pintarFeed(); }
    if (accion === 'comentar') {
      var input = tarjeta.querySelector('[data-form-comentario] input');
      if (input) input.focus();
    }
    if (accion === 'reportar') {
      if (window.confirm('¿Reportar esta publicación? Se ocultará hasta que moderación la revise.')) {
        D.reportarPublicacion(id);
        pintarFeed();
        avisar('Publicación reportada. Quedó pendiente de moderación.');
      }
    }
  });
  $('feed').addEventListener('submit', function (ev) {
    var form = ev.target.closest('[data-form-comentario]');
    if (!form) return;
    ev.preventDefault();
    var tarjeta = form.closest('.publicacion');
    var input = form.querySelector('input');
    var texto = input.value.trim();
    if (!texto) { avisar('Escribe algo antes de comentar.', true); return; }
    if (texto.length > D.LIMITES.textoComentario) {
      avisar('El comentario no puede pasar de ' + D.LIMITES.textoComentario + ' caracteres.', true);
      return;
    }
    D.comentar(tarjeta.getAttribute('data-id'), texto);
    pintarFeed();
    avisar('Comentario publicado 💬');
  });

  /* ================= PUBLICAR ================= */
  function mostrarTab(producto) {
    $('tabPublicacion').classList.toggle('activa', !producto);
    $('tabProducto').classList.toggle('activa', producto);
    $('formPublicacion').classList.toggle('oculto', producto);
    $('formProducto').classList.toggle('oculto', !producto);
  }
  $('tabPublicacion').addEventListener('click', function () { mostrarTab(false); });
  $('tabProducto').addEventListener('click', function () { mostrarTab(true); });

  $('pubTexto').addEventListener('input', function () {
    $('contadorPub').textContent = String(this.value.length);
  });

  $('formPublicacion').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorPublicacion', '');
    var autor = $('pubAutor').value.trim() || D.nombreUsuario();
    var provincia = $('pubProvincia').value;
    var texto = $('pubTexto').value.trim();
    if (!texto) return mostrarError('errorPublicacion', 'Escribe tu publicación antes de enviarla.');
    if (texto.length > D.LIMITES.textoPublicacion) {
      return mostrarError('errorPublicacion', 'La publicación no puede pasar de ' + D.LIMITES.textoPublicacion + ' caracteres.');
    }
    if (D.PROVINCIAS.indexOf(provincia) < 0) {
      return mostrarError('errorPublicacion', 'Elige una provincia válida.');
    }
    if (D.publicacionesDeHoy() >= D.LIMITES.publicacionesPorDia) {
      return mostrarError('errorPublicacion',
        'Llegaste al límite de ' + D.LIMITES.publicacionesPorDia + ' publicaciones por hoy. Vuelve mañana 🔥');
    }
    var pub = D.crearPublicacion(autor, provincia, texto);
    if (!pub) return mostrarError('errorPublicacion', 'No se pudo guardar. Revisa el espacio del navegador e inténtalo otra vez.');
    $('pubTexto').value = '';
    $('contadorPub').textContent = '0';
    avisar('¡Publicado en la comunidad! 🔊');
    irA('inicio');
  });

  $('formProducto').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorProducto', '');
    var titulo = $('prodTitulo').value.trim();
    var categoria = $('prodCategoria').value;
    var precio = Number($('prodPrecio').value);
    var provincia = $('prodProvincia').value;
    var whatsapp = $('prodWhatsapp').value.trim();
    var descripcion = $('prodDescripcion').value.trim();
    if (!titulo) return mostrarError('errorProducto', 'Ponle un título al producto.');
    if (!D.CATEGORIAS_PRODUCTO[categoria]) return mostrarError('errorProducto', 'Elige una categoría válida.');
    if (!isFinite(precio) || precio <= 0) return mostrarError('errorProducto', 'El precio debe ser mayor que RD$0.');
    if (D.PROVINCIAS.indexOf(provincia) < 0) return mostrarError('errorProducto', 'Elige una provincia válida.');
    if (!telefonoValido(whatsapp)) {
      return mostrarError('errorProducto', 'Escribe un WhatsApp dominicano válido de 10 dígitos (ej.: 8095551234).');
    }
    if (D.productosActivos() >= D.LIMITES.productosActivos) {
      return mostrarError('errorProducto',
        'Ya tienes ' + D.LIMITES.productosActivos + ' productos activos. Marca alguno como vendido en el Mercado para publicar otro.');
    }
    var prod = D.crearProducto({
      titulo: titulo, categoria: categoria, precio: Math.round(precio),
      provincia: provincia, whatsapp: whatsapp, descripcion: descripcion
    });
    if (!prod) return mostrarError('errorProducto', 'No se pudo guardar. Inténtalo otra vez.');
    this.reset();
    $('prodProvincia').value = provincia;
    avisar('Producto publicado en el Mercado 🛒');
    irA('mercado');
  });

  /* ================= MERCADO ================= */
  function pintarMercado() {
    var categoria = $('filtroCategoria').value;
    var provincia = $('filtroProvincia').value;
    var estado = $('estadoMercado');
    var lista = $('listaProductos');
    var productos = D.productos(categoria, provincia);
    if (!productos.length) {
      estado.className = 'estado vacio';
      estado.innerHTML = 'No hay productos con esos filtros todavía.<br>Publica el tuyo desde la pestaña ＋ Publicar.';
      lista.innerHTML = '';
      return;
    }
    estado.className = 'estado oculto';
    lista.innerHTML = productos.map(function (p) {
      var enlaceWa = 'https://wa.me/' + p.whatsapp + '?text=' +
        encodeURIComponent('Hola, vi tu producto «' + p.titulo + '» en MUSICÓLOGOS RD (' + dinero(p.precio) + '). ¿Sigue disponible?');
      return '<article class="tarjeta producto" data-id="' + p.id + '">' +
        '<h3>' + esc(p.titulo) + '<span class="insignia">' + esc(D.CATEGORIAS_PRODUCTO[p.categoria] || p.categoria) + '</span></h3>' +
        '<p class="precio">' + dinero(p.precio) + '</p>' +
        '<p class="ayuda">📍 ' + esc(p.provincia) + ' · ' + esc(fechaCorta(p.fecha)) + '</p>' +
        (p.descripcion ? '<p>' + esc(p.descripcion) + '</p>' : '') +
        '<div class="botones-fila">' +
          '<a class="btn btn-rojo" href="' + enlaceWa + '" target="_blank" rel="noopener">💬 WhatsApp</a>' +
          '<button type="button" class="btn btn-oscuro" data-vendido>Marcar vendido</button>' +
        '</div></article>';
    }).join('');
  }
  $('filtroCategoria').addEventListener('change', pintarMercado);
  $('filtroProvincia').addEventListener('change', pintarMercado);
  $('listaProductos').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-vendido]');
    if (!btn) return;
    var id = btn.closest('.producto').getAttribute('data-id');
    if (window.confirm('¿Marcar este producto como vendido? Dejará de mostrarse en el Mercado.')) {
      D.marcarProductoVendido(id);
      pintarMercado();
      avisar('Producto marcado como vendido ✅');
    }
  });

  /* ================= RANKING ================= */
  function pintarRanking() {
    var categoria = $('rankingCategoria').value;
    var estado = $('estadoRanking');
    var lista = $('listaRanking');
    var miembros = D.miembros();
    if (!miembros.length) {
      estado.className = 'estado vacio';
      estado.innerHTML = 'El ranking está vacío.<br>Añade al primer musicólogo con el formulario de abajo 🏆';
      lista.innerHTML = '';
      return;
    }
    estado.className = 'estado oculto';
    var conteo = D.conteoVotos(categoria);
    var miVoto = D.miVoto(categoria);
    var yo = D.nombreUsuario().trim().toLowerCase();
    var ordenados = miembros.slice().sort(function (a, b) {
      return (conteo[b.id] || 0) - (conteo[a.id] || 0) || a.nombre.localeCompare(b.nombre);
    });
    lista.innerHTML = ordenados.map(function (m, i) {
      var esYo = m.nombre.trim().toLowerCase() === yo;
      var votado = miVoto === m.id;
      return '<article class="tarjeta miembro' + (i === 0 && (conteo[m.id] || 0) > 0 ? ' primero' : '') + '" data-id="' + m.id + '">' +
        '<div class="posicion">' + (i + 1) + '</div>' +
        '<div class="datos"><strong>' + esc(m.nombre) + '</strong>' +
          (esYo ? '<span class="insignia gris">Tú</span>' : '') +
          '<p>📍 ' + esc(m.provincia) + (m.sistema ? ' · ' + esc(m.sistema) : '') + '</p>' +
          '<p class="votos">' + (conteo[m.id] || 0) + ' voto(s) en ' + esc(D.CATEGORIAS_RANKING[categoria]) + '</p></div>' +
        '<button type="button" class="btn ' + (votado ? 'btn-rojo' : 'btn-oscuro') + '" data-votar' +
          (esYo ? ' disabled title="No puedes votar por ti mismo"' : '') + '>' +
          (votado ? '✔ Tu voto' : 'Votar') + '</button>' +
      '</article>';
    }).join('');
  }
  $('rankingCategoria').addEventListener('change', pintarRanking);
  $('listaRanking').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-votar]');
    if (!btn || btn.disabled) return;
    var id = btn.closest('.miembro').getAttribute('data-id');
    var categoria = $('rankingCategoria').value;
    D.votar(categoria, id);
    pintarRanking();
    avisar('Voto registrado en ' + D.CATEGORIAS_RANKING[categoria] + ' 🏆');
  });
  $('formMiembro').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorMiembro', '');
    var nombre = $('miembroNombre').value.trim();
    var provincia = $('miembroProvincia').value;
    var sistema = $('miembroSistema').value.trim();
    if (nombre.length < 2) return mostrarError('errorMiembro', 'Escribe el nombre del musicólogo.');
    if (D.PROVINCIAS.indexOf(provincia) < 0) return mostrarError('errorMiembro', 'Elige una provincia válida.');
    var existe = D.miembros().some(function (m) {
      return m.nombre.trim().toLowerCase() === nombre.toLowerCase();
    });
    if (existe) return mostrarError('errorMiembro', 'Ese musicólogo ya está en el ranking.');
    if (!D.crearMiembro(nombre, provincia, sistema)) {
      return mostrarError('errorMiembro', 'No se pudo guardar. Inténtalo otra vez.');
    }
    this.reset();
    $('miembroProvincia').value = provincia;
    pintarRanking();
    avisar(nombre + ' entró al ranking 🏆');
  });

  /* ================= PERFIL, GARAJE Y MODERACIÓN ================= */
  function precargarPerfil() {
    var datos = D.obtener();
    if (datos.perfil) {
      $('perfilNombre').value = datos.perfil.nombre || '';
      $('perfilProvincia').value = datos.perfil.provincia || 'Santo Domingo';
      $('perfilCiudad').value = datos.perfil.ciudad || '';
      $('perfilBio').value = datos.perfil.bio || '';
      $('pubAutor').value = datos.perfil.nombre || '';
      if (datos.perfil.provincia) $('pubProvincia').value = datos.perfil.provincia;
    }
    if (datos.garaje) {
      $('garajeVehiculo').value = datos.garaje.vehiculo || '';
      $('garajeAno').value = datos.garaje.ano || '';
      $('garajeBajos').value = datos.garaje.bajos || '';
      $('garajeBocinas').value = datos.garaje.bocinas || '';
      $('garajePlanta').value = datos.garaje.planta || '';
      $('garajeDsp').value = datos.garaje.dsp || '';
      $('garajeCajon').value = datos.garaje.cajon || '';
    }
  }

  $('formPerfil').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorPerfil', '');
    var nombre = $('perfilNombre').value.trim();
    var provincia = $('perfilProvincia').value;
    if (nombre.length < 2) return mostrarError('errorPerfil', 'Escribe tu nombre o apodo de musicólogo.');
    if (D.PROVINCIAS.indexOf(provincia) < 0) return mostrarError('errorPerfil', 'Elige una provincia válida.');
    var ok = D.guardarPerfil({
      nombre: nombre, provincia: provincia,
      ciudad: $('perfilCiudad').value.trim(), bio: $('perfilBio').value.trim()
    });
    if (!ok) return mostrarError('errorPerfil', 'No se pudo guardar el perfil. Inténtalo otra vez.');
    $('pubAutor').value = nombre;
    $('pubProvincia').value = provincia;
    pintarFicha();
    avisar('Perfil guardado 👤');
  });

  $('formGaraje').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorGaraje', '');
    var vehiculo = $('garajeVehiculo').value.trim();
    var ano = $('garajeAno').value.trim();
    if (!vehiculo) return mostrarError('errorGaraje', 'Escribe tu vehículo (ej.: Toyota Corolla).');
    if (ano && (Number(ano) < 1950 || Number(ano) > 2100)) {
      return mostrarError('errorGaraje', 'El año del vehículo no parece válido.');
    }
    var ok = D.guardarGaraje({
      vehiculo: vehiculo, ano: ano,
      bajos: $('garajeBajos').value.trim(), bocinas: $('garajeBocinas').value.trim(),
      planta: $('garajePlanta').value.trim(), dsp: $('garajeDsp').value.trim(),
      cajon: $('garajeCajon').value.trim()
    });
    if (!ok) return mostrarError('errorGaraje', 'No se pudo guardar el garaje. Inténtalo otra vez.');
    pintarFicha();
    avisar('Garaje guardado 🚗');
  });

  function pintarFicha() {
    var datos = D.obtener();
    var caja = $('contenidoFicha');
    if (!datos.perfil && !datos.garaje) {
      caja.innerHTML = '<p class="ayuda">Guarda tu perfil y tu garaje para ver tu ficha técnica aquí.</p>';
      return;
    }
    var filas = [];
    function fila(etiqueta, valor) {
      if (valor) filas.push('<dt>' + etiqueta + '</dt><dd>' + esc(valor) + '</dd>');
    }
    if (datos.perfil) {
      fila('Musicólogo', datos.perfil.nombre);
      fila('Provincia', datos.perfil.provincia);
      fila('Ciudad / sector', datos.perfil.ciudad);
      fila('Descripción', datos.perfil.bio);
    }
    if (datos.garaje) {
      fila('Vehículo', datos.garaje.vehiculo + (datos.garaje.ano ? ' (' + datos.garaje.ano + ')' : ''));
      fila('Bajos', datos.garaje.bajos);
      fila('Bocinas', datos.garaje.bocinas);
      fila('Planta', datos.garaje.planta);
      fila('DSP', datos.garaje.dsp);
      fila('Cajón', datos.garaje.cajon);
    }
    caja.innerHTML = '<dl class="ficha">' + filas.join('') + '</dl>';
  }

  function pintarModeracion() {
    var lista = $('listaModeracion');
    var reportadas = D.publicacionesReportadas();
    if (!reportadas.length) {
      lista.innerHTML = '<p class="ayuda">No hay publicaciones pendientes de moderación. ✅</p>';
      return;
    }
    lista.innerHTML = reportadas.map(function (p) {
      return '<article class="tarjeta publicacion" data-id="' + p.id + '" style="background:var(--panel2)">' +
        '<div class="autor">' + esc(p.autor) + '<span class="insignia">Pendiente</span></div>' +
        '<div class="meta">📍 ' + esc(p.provincia) + ' · ' + esc(fechaCorta(p.fecha)) + '</div>' +
        '<p class="texto">' + esc(p.texto) + '</p>' +
        '<div class="botones-fila">' +
          '<button type="button" class="btn btn-rojo" data-moderar="aprobar">✅ Aprobar</button>' +
          '<button type="button" class="btn btn-oscuro" data-moderar="rechazar">🗑️ Rechazar</button>' +
        '</div></article>';
    }).join('');
  }
  $('listaModeracion').addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-moderar]');
    if (!btn) return;
    var id = btn.closest('.publicacion').getAttribute('data-id');
    var aprobar = btn.getAttribute('data-moderar') === 'aprobar';
    if (!aprobar && !window.confirm('¿Rechazar y eliminar esta publicación?')) return;
    D.moderarPublicacion(id, aprobar);
    pintarModeracion();
    avisar(aprobar ? 'Publicación aprobada y visible ✅' : 'Publicación eliminada 🗑️');
  });

  /* ================= DIRECTORIO ================= */
  function pintarDirectorio() {
    var provincia = $('filtroNegocioProvincia').value;
    var estado = $('estadoDirectorio');
    var lista = $('listaNegocios');
    var negocios = D.negocios(provincia);
    if (!negocios.length) {
      estado.className = 'estado vacio';
      estado.innerHTML = 'Todavía no hay negocios en el directorio' +
        (provincia ? ' para ' + esc(provincia) : '') + '.<br>Añade el primero con el formulario de abajo 🏪';
      lista.innerHTML = '';
      return;
    }
    estado.className = 'estado oculto';
    lista.innerHTML = negocios.map(function (n) {
      var enlaceWa = 'https://wa.me/' + n.telefono + '?text=' +
        encodeURIComponent('Hola ' + n.nombre + ', te encontré en el directorio de MUSICÓLOGOS RD.');
      return '<article class="tarjeta">' +
        '<h3>' + esc(n.nombre) + '<span class="insignia">' + esc(n.tipo) + '</span></h3>' +
        '<p class="ayuda">📍 ' + esc(n.provincia) + (n.direccion ? ' · ' + esc(n.direccion) : '') + '</p>' +
        '<div class="botones-fila">' +
          '<a class="btn btn-oscuro" href="tel:+' + n.telefono + '">📞 Llamar</a>' +
          '<a class="btn btn-rojo" href="' + enlaceWa + '" target="_blank" rel="noopener">💬 WhatsApp</a>' +
        '</div></article>';
    }).join('');
  }
  $('filtroNegocioProvincia').addEventListener('change', pintarDirectorio);
  $('formNegocio').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorNegocio', '');
    var nombre = $('negocioNombre').value.trim();
    var provincia = $('negocioProvincia').value;
    var telefono = $('negocioTelefono').value.trim();
    if (nombre.length < 2) return mostrarError('errorNegocio', 'Escribe el nombre del negocio o instalador.');
    if (D.PROVINCIAS.indexOf(provincia) < 0) return mostrarError('errorNegocio', 'Elige una provincia válida.');
    if (!telefonoValido(telefono)) {
      return mostrarError('errorNegocio', 'Escribe un teléfono dominicano válido de 10 dígitos (ej.: 8095551234).');
    }
    var negocio = D.crearNegocio({
      nombre: nombre, tipo: $('negocioTipo').value, provincia: provincia,
      telefono: telefono, direccion: $('negocioDireccion').value.trim()
    });
    if (!negocio) return mostrarError('errorNegocio', 'No se pudo guardar. Inténtalo otra vez.');
    this.reset();
    $('negocioProvincia').value = provincia;
    $('filtroNegocioProvincia').value = '';
    pintarDirectorio();
    avisar('Negocio añadido al directorio 🏪');
  });

  /* ================= CALCULADORA ================= */
  function numeroPositivo(id) {
    var v = Number($(id).value);
    return isFinite(v) && v > 0 ? v : null;
  }
  $('formCajon').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorCajon', '');
    $('resultadoCajon').classList.add('oculto');
    var ancho = numeroPositivo('cajonAncho');
    var alto = numeroPositivo('cajonAlto');
    var fondo = numeroPositivo('cajonFondo');
    if (!ancho || !alto || !fondo) {
      return mostrarError('errorCajon', 'Escribe las tres medidas internas en centímetros, mayores que cero.');
    }
    var litros = (ancho * alto * fondo) / 1000;
    var pies = litros / 28.316846592;
    var r = $('resultadoCajon');
    r.textContent = 'Volumen interno: ' + litros.toFixed(1) + ' litros (' + pies.toFixed(2) + ' ft³). ' +
      'Recuerda restar el desplazamiento del bajo y del puerto.';
    r.classList.remove('oculto');
  });

  $('formConversion').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorConversion', '');
    $('resultadoConversion').classList.add('oculto');
    var valor = Number($('convValor').value);
    if (!isFinite(valor) || $('convValor').value.trim() === '') {
      return mostrarError('errorConversion', 'Escribe un número para convertir.');
    }
    var direccion = $('convDireccion').value;
    var r = $('resultadoConversion');
    if (direccion === 'in-cm') {
      r.textContent = valor + ' pulgadas = ' + (valor * 2.54).toFixed(2) + ' cm';
    } else {
      r.textContent = valor + ' cm = ' + (valor / 2.54).toFixed(2) + ' pulgadas';
    }
    r.classList.remove('oculto');
  });

  $('formImpedancia').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorImpedancia', '');
    $('resultadoImpedancia').classList.add('oculto');
    var cantidad = Number($('impCantidad').value);
    var ohms = numeroPositivo('impOhms');
    var conexion = $('impConexion').value;
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 16) {
      return mostrarError('errorImpedancia', 'La cantidad debe ser un número entero entre 1 y 16.');
    }
    if (!ohms) return mostrarError('errorImpedancia', 'Escribe la impedancia de cada bobina o bajo en ohmios (Ω).');
    var total = conexion === 'serie' ? ohms * cantidad : ohms / cantidad;
    var r = $('resultadoImpedancia');
    r.textContent = cantidad + ' × ' + ohms + ' Ω en ' + conexion + ' = ' + total.toFixed(2) + ' Ω. ' +
      (total < 1
        ? '⚠️ Impedancia muy baja: verifica que tu planta la soporte antes de conectar.'
        : 'Verifica que tu planta soporte esta carga antes de conectar.');
    r.classList.remove('oculto');
  });

  /* ================= MUSICÓLOGOS PRO ================= */
  document.querySelectorAll('[data-plan]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $('planElegido').textContent = btn.getAttribute('data-plan');
      $('formPro').classList.remove('oculto');
      $('formPro').scrollIntoView({ behavior: 'smooth', block: 'center' });
      $('proNombre').focus();
    });
  });
  $('formPro').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mostrarError('errorPro', '');
    var plan = $('planElegido').textContent;
    var nombre = $('proNombre').value.trim();
    var whatsapp = $('proWhatsapp').value.trim();
    if (!plan) return mostrarError('errorPro', 'Elige primero un plan con el botón «Me interesa».');
    if (nombre.length < 2) return mostrarError('errorPro', 'Escribe tu nombre o el de tu negocio.');
    if (!telefonoValido(whatsapp)) {
      return mostrarError('errorPro', 'Escribe un WhatsApp dominicano válido de 10 dígitos (ej.: 8095551234).');
    }
    if (!D.registrarInteresPro(plan, nombre, whatsapp)) {
      return mostrarError('errorPro', 'No se pudo registrar. Inténtalo otra vez.');
    }
    this.reset();
    this.classList.add('oculto');
    pintarInteresesPro();
    avisar('Interés registrado ⭐ Te contactaremos por WhatsApp. Sin cobro por ahora.');
  });
  function pintarInteresesPro() {
    var lista = $('listaInteresesPro');
    var intereses = D.interesesPro();
    if (!intereses.length) { lista.innerHTML = ''; return; }
    lista.innerHTML = '<div class="tarjeta"><h3>Tus intereses registrados</h3>' +
      intereses.map(function (i) {
        return '<p>⭐ <strong>' + esc(i.plan) + '</strong><br>' +
          '<span class="ayuda">' + esc(i.nombre) + ' · ' + esc(fechaCorta(i.fecha)) + '</span></p>';
      }).join('') + '</div>';
  }

  /* ================= PWA: instalar + service worker ================= */
  var eventoInstalar = null;
  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault();
    eventoInstalar = ev;
    $('btnInstalar').classList.remove('oculto');
  });
  $('btnInstalar').addEventListener('click', function () {
    if (!eventoInstalar) return;
    eventoInstalar.prompt();
    eventoInstalar.userChoice.then(function (eleccion) {
      if (eleccion.outcome === 'accepted') avisar('¡MUSICÓLOGOS RD instalada! 🔊');
      eventoInstalar = null;
      $('btnInstalar').classList.add('oculto');
    });
  });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('service-worker.js').catch(function () {
        /* Sin service worker la app igual funciona en el navegador. */
      });
    });
  }

  /* ================= Arranque ================= */
  precargarPerfil();
  pintarFeed();
})();
