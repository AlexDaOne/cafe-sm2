const API = {
  async obtenerProductos(categoria = "Todos") {
    const query = categoria && categoria !== "Todos" ? `?categoria=${encodeURIComponent(categoria)}` : "";
    const res = await fetch(`/api/productos${query}`);
    if (!res.ok) throw new Error("No se pudo cargar el menú");
    return res.json();
  },

  async registrarUsuario({ nombre, correo, password }) {
    const res = await fetch("/api/registro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, correo, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Error al registrar usuario");
    sessionStorage.setItem("sb_usuario", JSON.stringify(data.usuario));
    return data.usuario;
  },

  async iniciarSesion({ correo, password }) {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Credenciales inválidas");
    sessionStorage.setItem("sb_usuario", JSON.stringify(data.usuario));
    return data.usuario;
  },

  obtenerSesion() {
    const raw = sessionStorage.getItem("sb_usuario");
    return raw ? JSON.parse(raw) : null;
  },

  cerrarSesion() {
    sessionStorage.removeItem("sb_usuario");
  },

  async crearPedido({ items, modalidad, direccion = "" }) {
    const usuario = this.obtenerSesion();
    if (!usuario) throw new Error("Debes iniciar sesión antes de confirmar tu pedido.");

    const res = await fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cliente_correo: usuario.correo,
        cliente_nombre: usuario.nombre,
        items,
        modalidad,
        direccion
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "No se pudo registrar el pedido");
    return data.pedido;
  },

  async obtenerPedidosCliente() {
    const usuario = this.obtenerSesion();
    if (!usuario) return [];
    const res = await fetch(`/api/pedidos?correo=${encodeURIComponent(usuario.correo)}`);
    if (!res.ok) return [];
    return res.json();
  },

  async crearReservacion({ nombre, fecha, personas }) {
    const res = await fetch("/api/reservaciones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, fecha, personas })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "No se pudo guardar la reservación");
    return data.reservacion;
  },

  async enviarMensaje({ nombre, correo, mensaje }) {
    const res = await fetch("/api/mensajes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, correo, mensaje })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "No se pudo enviar el mensaje");
    return true;
  }
};