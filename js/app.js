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

function actualizarContadorCarrito() {
  const totalItems = obtenerCarrito().reduce((acc, item) => acc + item.cantidad, 0);
  document.querySelectorAll("[data-cart-count], #cart-count, .cart-count").forEach((el) => {
    el.textContent = totalItems;
  });
}

function actualizarBarraUsuario() {
  const usuario = typeof API !== "undefined" ? API.obtenerSesion() : null;
  const userSlots = document.querySelectorAll("[data-user-status], #user-status");
  userSlots.forEach((slot) => {
    if (usuario) {
      slot.innerHTML = `Hola, <strong>${usuario.nombre}</strong> (<a href="#" id="btn-cerrar-sesion">Salir</a>)`;
    } else {
      slot.innerHTML = `<a href="login.html">Iniciar sesión</a>`;
    }
  });

  const btnSalir = document.getElementById("btn-cerrar-sesion");
  if (btnSalir) {
    btnSalir.addEventListener("click", (e) => {
      e.preventDefault();
      API.cerrarSesion();
      actualizarBarraUsuario();
      window.location.href = "index.html";
    });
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
  alert(`Se agregó "${producto.nombre}" a tu pedido.`);
}

function renderizarCatalogoPagina() {
  const contenedor = document.querySelector("[data-productos-grid], #productos-grid, .productos-grid");
  if (!contenedor) return;

  const categoriaPagina = contenedor.getAttribute("data-categoria") || "Todos";
  const filtrados = categoriaPagina === "Todos"
    ? productosCache
    : productosCache.filter((p) => p.categoria.toLowerCase() === categoriaPagina.toLowerCase());

  contenedor.innerHTML = filtrados.map((p) => `
    <article class="producto-card">
      <img src="${p.img}" alt="${p.nombre}">
      <h3>${p.nombre}</h3>
      <p>${p.descripcion || ""}</p>
      <p class="precio">$${Number(p.precio).toFixed(2)} MXN</p>
      <button type="button" class="btn-agregar" data-codigo="${p.codigo}">Agregar al carrito</button>
    </article>
  `).join("");

  contenedor.querySelectorAll(".btn-agregar").forEach((btn) => {
    btn.addEventListener("click", () => agregarAlCarrito(btn.getAttribute("data-codigo")));
  });
}

function enlazarBotonesEstaticos() {
  document.querySelectorAll("[data-add-to-cart], [data-codigo]").forEach((btn) => {
    if (btn.classList.contains("btn-agregar")) return;
    btn.addEventListener("click", () => {
      const codigo = btn.getAttribute("data-add-to-cart") || btn.getAttribute("data-codigo");
      agregarAlCarrito(codigo);
    });
  });
}

function renderizarCarritoPagina() {
  const lista = document.querySelector("#lista-carrito, [data-cart-items]");
  const totalEl = document.querySelector("#total-carrito, [data-cart-total]");
  if (!lista) return;

  const carrito = obtenerCarrito();
  if (carrito.length === 0) {
    lista.innerHTML = "<p>Tu carrito está vacío. Agrega productos desde el menú.</p>";
    if (totalEl) totalEl.textContent = "$0.00 MXN";
    return;
  }

  let total = 0;
  lista.innerHTML = carrito.map((item, idx) => {
    const sub = item.precio * item.cantidad;
    total += sub;
    return `
      <div class="carrito-item">
        <span><strong>${item.nombre}</strong> x${item.cantidad}</span>
        <span>$${sub.toFixed(2)} MXN</span>
        <button type="button" data-remove-idx="${idx}">Quitar</button>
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
  const formRegistro = document.querySelector("#form-registro, form[data-form='registro']");
  if (formRegistro) {
    formRegistro.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombre = formRegistro.querySelector("[name='nombre']")?.value || "";
      const correo = formRegistro.querySelector("[name='correo']")?.value || "";
      const password = formRegistro.querySelector("[name='password']")?.value || "";
      try {
        await API.registrarUsuario({ nombre, correo, password });
        alert("Cuenta registrada en MongoDB Atlas correctamente.");
        window.location.href = "index.html";
      } catch (err) {
        alert(err.message);
      }
    });
  }

  const formLogin = document.querySelector("#form-login, form[data-form='login']");
  if (formLogin) {
    formLogin.addEventListener("submit", async (e) => {
      e.preventDefault();
      const correo = formLogin.querySelector("[name='correo']")?.value || "";
      const password = formLogin.querySelector("[name='password']")?.value || "";
      try {
        await API.iniciarSesion({ correo, password });
        alert("Sesión iniciada correctamente.");
        window.location.href = "index.html";
      } catch (err) {
        alert(err.message);
      }
    });
  }

  const formPedido = document.querySelector("#form-pedido, form[data-form='pedido'], #btn-confirmar-pedido");
  if (formPedido) {
    const ejecutarPedido = async (e) => {
      if (e) e.preventDefault();
      const carrito = obtenerCarrito();
      if (carrito.length === 0) {
        alert("Tu carrito está vacío.");
        return;
      }
      const modalidad = document.querySelector("[name='modalidad']:checked")?.value || document.querySelector("[name='modalidad']")?.value || "Pickup";
      const direccion = document.querySelector("[name='direccion']")?.value || "";
      try {
        const pedido = await API.crearPedido({ items: carrito, modalidad, direccion });
        guardarCarrito([]);
        renderizarCarritoPagina();
        alert(`Pedido confirmado con folio ${pedido.folio}.`);
      } catch (err) {
        alert(err.message);
      }
    };

    if (formPedido.tagName === "FORM") {
      formPedido.addEventListener("submit", ejecutarPedido);
    } else {
      formPedido.addEventListener("click", ejecutarPedido);
    }
  }

  const formReserva = document.querySelector("#form-reservacion, form[data-form='reservacion']");
  if (formReserva) {
    formReserva.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombre = formReserva.querySelector("[name='nombre']")?.value || "";
      const fecha = formReserva.querySelector("[name='fecha']")?.value || "";
      const personas = formReserva.querySelector("[name='personas']")?.value || 1;
      try {
        const reserva = await API.crearReservacion({ nombre, fecha, personas });
        alert(`Reservación confirmada para ${reserva.nombre} el ${reserva.fecha}.`);
        formReserva.reset();
      } catch (err) {
        alert(err.message);
      }
    });
  }

  const formContacto = document.querySelector("#form-contacto, form[data-form='contacto']");
  if (formContacto) {
    formContacto.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nombre = formContacto.querySelector("[name='nombre']")?.value || "";
      const correo = formContacto.querySelector("[name='correo']")?.value || "";
      const mensaje = formContacto.querySelector("[name='mensaje']")?.value || "";
      try {
        await API.enviarMensaje({ nombre, correo, mensaje });
        alert("Mensaje enviado correctamente.");
        formContacto.reset();
      } catch (err) {
        alert(err.message);
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  actualizarContadorCarrito();
  actualizarBarraUsuario();
  await cargarProductosDesdeBD();
  renderizarCatalogoPagina();
  enlazarBotonesEstaticos();
  renderizarCarritoPagina();
  configurarFormularios();
});