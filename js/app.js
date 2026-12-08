const CATALOGO_RESPALDO = [
  { codigo: "beb-1", nombre: "Caramel Macchiato", categoria: "Bebidas", precio: 78, img: "img/caramelomachiato.png", descripcion: "Espresso recién extraído con leche vaporizada, vainilla y salsa de caramelo." },
  { codigo: "beb-2", nombre: "Caffè Americano", categoria: "Bebidas", precio: 54, img: "img/CaffeAmericano.png", descripcion: "Shots de espresso intenso combinados con agua caliente en taza de barra." },
  { codigo: "beb-3", nombre: "Frappuccino Mocha Blanco", categoria: "Bebidas", precio: 84, img: "img/frappuccinomochablanco.png", descripcion: "Bebida fría mezclada con café, chocolate blanco, hielo y crema batida." },
  { codigo: "beb-4", nombre: "Cold Brew con Vainilla", categoria: "Bebidas", precio: 72, img: "img/coldbrewconvainilla.png", descripcion: "Café de extracción en frío de lenta infusión con toque suave de vainilla." },
  { codigo: "ali-1", nombre: "Panini Tres Quesos", categoria: "Alimentos", precio: 96, img: "img/paninitresquesos.png", descripcion: "Pan artesanal tostado en barra con mezcla de tres quesos fundidos." },
  { codigo: "ali-2", nombre: "Croissant de Mantequilla", categoria: "Alimentos", precio: 52, img: "img/CroissantdeMantequilla.png", descripcion: "Hojaldre dorado con mantequilla, crujiente por fuera y suave por dentro." },
  { codigo: "pos-1", nombre: "Pastel de Zanahoria", categoria: "Postres", precio: 89, img: "img/pasteldezanahoria.png", descripcion: "Rebanada especiada con zanahoria, nuez y betún cremoso de queso." },
  { codigo: "pos-2", nombre: "Muffin de Doble Chocolate", categoria: "Postres", precio: 58, img: "img/MuffindeDobleChocolate.png", descripcion: "Panqué esponjoso de cacao oscuro con chispas de chocolate semiamargo." }
];

let productosCache = [];

function obtenerCarrito() {
  try {
    return JSON.parse(sessionStorage.getItem("sb_carrito") || "[]");
  } catch {
    return [];
  }
}

function guardarCarrito(carrito) {
  sessionStorage.setItem("sb_carrito", JSON.stringify(carrito));
  actualizarContadorCarrito();
}

function vaciarCarrito() {
  guardarCarrito([]);
  renderizarCarritoPagina();
}

function actualizarContadorCarrito() {
  const totalItems = obtenerCarrito().reduce((acc, item) => acc + item.cantidad, 0);
  document.querySelectorAll(".js-cart-count, [data-cart-count], #cart-count, .cart-count").forEach((el) => {
    el.textContent = totalItems;
  });
}

function cerrarSesionUsuario(e) {
  if (e) e.preventDefault();
  if (typeof API !== "undefined") API.cerrarSesion();
  actualizarInterfazSesion();
  window.location.href = "index.html";
}

function actualizarInterfazSesion() {
  const usuario = typeof API !== "undefined" ? API.obtenerSesion() : null;

  document.querySelectorAll("#menu a[href='login.html'], #menu a[href='registro.html'], #categorias a[href='login.html'], #categorias a[href='registro.html']").forEach((link) => {
    const li = link.closest("li");
    if (li) li.style.display = usuario ? "none" : "";
  });

  document.querySelectorAll("a.btn-dorado[href='login.html'], a.btn-dorado[href='registro.html']").forEach((btn) => {
    btn.style.display = usuario ? "none" : "";
  });

  const menuUl = document.querySelector("#menu ul");
  if (menuUl) {
    let liSalir = document.getElementById("menu-item-salir");
    if (usuario) {
      if (!liSalir) {
        liSalir = document.createElement("li");
        liSalir.id = "menu-item-salir";
        liSalir.innerHTML = `<a href="#" id="menuBtnSalir">Salir (${usuario.nombre.split(" ")[0]})</a>`;
        menuUl.appendChild(liSalir);
        document.getElementById("menuBtnSalir").addEventListener("click", cerrarSesionUsuario);
      }
    } else if (liSalir) {
      liSalir.remove();
    }
  }

  const sidebarCuenta = document.getElementById("estadoCuentaSidebar");
  if (sidebarCuenta) {
    if (usuario) {
      sidebarCuenta.innerHTML = `
        <p style="padding: 8px 12px; margin: 0;">
          Sesion activa:<br />
          <strong>${usuario.nombre}</strong><br />
          <small>${usuario.correo}</small><br /><br />
          <button type="button" id="sidebarBtnSalir" class="btn-dorado">Salir</button>
        </p>
      `;
      document.getElementById("sidebarBtnSalir").addEventListener("click", cerrarSesionUsuario);
    } else {
      sidebarCuenta.innerHTML = `
        <p style="padding: 8px 12px; margin: 0;">
          No has iniciado sesion.<br />
          <a href="login.html">Iniciar sesion</a> o <a href="registro.html">Crear cuenta</a>
        </p>
      `;
    }
  }
}

async function cargarProductosDesdeBD() {
  try {
    productosCache = await API.obtenerProductos("Todos");
    if (!Array.isArray(productosCache) || productosCache.length === 0) {
      productosCache = CATALOGO_RESPALDO;
    }
  } catch {
    productosCache = CATALOGO_RESPALDO;
  }
}

function agregarAlCarrito(codigo) {
  const producto = productosCache.find((p) => p.codigo === codigo) || CATALOGO_RESPALDO.find((p) => p.codigo === codigo);
  if (!producto) return;

  const carrito = obtenerCarrito();
  const existente = carrito.find((item) => item.codigo === codigo);
  if (existente) {
    existente.cantidad += 1;
    existente.subtotal = existente.cantidad * existente.precio;
  } else {
    carrito.push({
      codigo: producto.codigo,
      nombre: producto.nombre,
      precio: producto.precio,
      img: producto.img,
      cantidad: 1,
      subtotal: producto.precio
    });
  }
  guardarCarrito(carrito);
  alert(`Se agregó "${producto.nombre}" al carrito.`);
}

function renderizarCarritoPagina() {
  const lista = document.getElementById("areaCarrito") || document.querySelector("#lista-carrito, [data-cart-items]");
  const totalEl = document.getElementById("totalCarrito") || document.querySelector("#total-carrito, [data-cart-total]");
  if (!lista) return;

  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    lista.innerHTML = "<p>Tu carrito está vacío. Agrega productos desde Bebidas, Alimentos o Postres.</p>";
    if (totalEl) totalEl.textContent = "$0.00 MXN";
    return;
  }

  let total = 0;
  lista.innerHTML = carrito.map((item, idx) => {
    const sub = item.precio * item.cantidad;
    total += sub;
    return `
      <div class="carrito-item" style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #d8e2dc;">
        <span><strong>${item.nombre}</strong> x${item.cantidad}</span>
        <span>$${sub.toFixed(2)} MXN</span>
        <button type="button" class="btn-dorado" data-remove-idx="${idx}">Quitar</button>
      </div>
    `;
  }).join("");

  if (totalEl) totalEl.textContent = `$${total.toFixed(2)} MXN`;

  lista.querySelectorAll("[data-remove-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-remove-idx"));
      const actual = obtenerCarrito();
      actual.splice(idx, 1);
      guardarCarrito(actual);
      renderizarCarritoPagina();
    });
  });
}

function configurarFormularios() {
  const formRegistro = document.getElementById("formCrearCuenta");
  if (formRegistro) {
    formRegistro.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombre = document.getElementById("regNombre")?.value.trim() || "";
      const correo = document.getElementById("regCorreo")?.value.trim() || "";
      const password = document.getElementById("regPass")?.value || "";
      const password2 = document.getElementById("regPass2")?.value || "";
      const msg = document.getElementById("msgCuenta");

      if (password !== password2) {
        if (msg) msg.innerHTML = `<p style="color:#b00020;">Las contraseñas no coinciden.</p>`;
        return;
      }

      try {
        await API.registrarUsuario({ nombre, correo, password });
        if (msg) msg.innerHTML = `<p style="color:#006241;">Cuenta creada correctamente. Redirigiendo...</p>`;
        actualizarInterfazSesion();
        setTimeout(() => { window.location.href = "index.html"; }, 800);
      } catch (err) {
        if (msg) msg.innerHTML = `<p style="color:#b00020;">${err.message}</p>`;
        else alert(err.message);
      }
    });
  }

  const formLogin = document.getElementById("formIniciarSesion");
  if (formLogin) {
    formLogin.addEventListener("submit", async (e) => {
      e.preventDefault();
      const correo = document.getElementById("logCorreo")?.value.trim() || "";
      const password = document.getElementById("logPass")?.value || "";
      const msg = document.getElementById("msgLogin");

      try {
        await API.iniciarSesion({ correo, password });
        if (msg) msg.innerHTML = `<p style="color:#006241;">Sesión iniciada. Redirigiendo...</p>`;
        actualizarInterfazSesion();
        setTimeout(() => { window.location.href = "index.html"; }, 800);
      } catch (err) {
        if (msg) msg.innerHTML = `<p style="color:#b00020;">${err.message}</p>`;
        else alert(err.message);
      }
    });
  }

  const selectModalidad = document.getElementById("pedidoModalidad");
  const filaDireccion = document.getElementById("filaDireccion");
  if (selectModalidad && filaDireccion) {
    selectModalidad.addEventListener("change", () => {
      filaDireccion.style.display = selectModalidad.value === "Domicilio" ? "block" : "none";
    });
  }

  const formPedido = document.getElementById("formConfirmarPedido");
  if (formPedido) {
    formPedido.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("msgPedido");
      const carrito = obtenerCarrito();
      if (carrito.length === 0) {
        if (msg) msg.innerHTML = `<p style="color:#b00020;">Tu carrito está vacío.</p>`;
        return;
      }
      const modalidad = document.getElementById("pedidoModalidad")?.value || "Pickup";
      const direccion = document.getElementById("pedidoDireccion")?.value.trim() || "";

      try {
        const pedido = await API.crearPedido({ items: carrito, modalidad, direccion });
        guardarCarrito([]);
        renderizarCarritoPagina();
        if (msg) msg.innerHTML = `<p style="color:#006241;">Pedido confirmado con folio <strong>${pedido.folio}</strong>.</p>`;
      } catch (err) {
        if (msg) msg.innerHTML = `<p style="color:#b00020;">${err.message}</p>`;
        else alert(err.message);
      }
    });
  }

  const formReserva = document.getElementById("formReservacion");
  if (formReserva) {
    formReserva.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombre = document.getElementById("resNombre")?.value.trim() || "";
      const fecha = document.getElementById("resFecha")?.value || "";
      const personas = document.getElementById("resPersonas")?.value || 2;
      const msg = document.getElementById("msgReservacion");

      try {
        const reserva = await API.crearReservacion({ nombre, fecha, personas });
        if (msg) msg.innerHTML = `<p style="color:#006241;">Reservación confirmada para <strong>${reserva.nombre}</strong> el ${reserva.fecha}.</p>`;
        formReserva.reset();
      } catch (err) {
        if (msg) msg.innerHTML = `<p style="color:#b00020;">${err.message}</p>`;
        else alert(err.message);
      }
    });
  }

  const formContacto = document.getElementById("formContacto");
  if (formContacto) {
    formContacto.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombre = (document.getElementById("conNombre") || formContacto.querySelector("input[type='text']"))?.value.trim() || "";
      const correo = (document.getElementById("conCorreo") || formContacto.querySelector("input[type='email']"))?.value.trim() || "";
      const mensaje = (document.getElementById("conMensaje") || formContacto.querySelector("textarea"))?.value.trim() || "";
      const msg = document.getElementById("msgContacto");

      try {
        await API.enviarMensaje({ nombre, correo, mensaje });
        if (msg) msg.innerHTML = `<p style="color:#006241;">Mensaje enviado correctamente.</p>`;
        formContacto.reset();
      } catch (err) {
        if (msg) msg.innerHTML = `<p style="color:#b00020;">${err.message}</p>`;
        else alert(err.message);
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  actualizarContadorCarrito();
  actualizarInterfazSesion();
  await cargarProductosDesdeBD();
  renderizarCarritoPagina();
  configurarFormularios();
});