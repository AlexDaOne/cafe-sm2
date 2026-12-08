import os
from datetime import datetime, timezone
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError
from werkzeug.security import generate_password_hash, check_password_hash

load_dotenv()

app = Flask(__name__)

MONGODB_URI = os.getenv("MONGODB_URI")
DB_NAME = os.getenv("DB_NAME", "starbucks_zona_plateada")

_client = None


def get_db():
    global _client
    if not MONGODB_URI:
        raise RuntimeError("Falta configurar la variable de entorno MONGODB_URI.")
    if _client is None:
        _client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
    return _client[DB_NAME]


@app.route("/api/health", methods=["GET"])
def health():
    try:
        db = get_db()
        db.command("ping")
        return jsonify({"ok": True, "db": DB_NAME})
    except Exception as exc:
        return jsonify({"ok": False, "error": str(exc)}), 500


@app.route("/api/productos", methods=["GET"])
def listar_productos():
    db = get_db()
    categoria = request.args.get("categoria")
    filtro = {"disponible": True}
    if categoria and categoria != "Todos":
        filtro["categoria"] = categoria
    docs = list(db["productos"].find(filtro, {"_id": 0}))
    return jsonify(docs)


@app.route("/api/registro", methods=["POST"])
def registrar_usuario():
    data = request.get_json(silent=True) or {}
    nombre = (data.get("nombre") or "").strip()
    correo = (data.get("correo") or "").strip().lower()
    password = data.get("password") or ""

    if not nombre or not correo or len(password) < 4:
        return jsonify({"ok": False, "error": "Completa nombre, correo y contraseña (mínimo 4 caracteres)."}), 400

    db = get_db()
    db["usuarios"].create_index("correo", unique=True)

    nuevo = {
        "nombre": nombre,
        "correo": correo,
        "password_hash": generate_password_hash(password),
        "rol": "cliente",
        "fecha_registro": datetime.now(timezone.utc).isoformat()
    }
    try:
        db["usuarios"].insert_one(nuevo)
        return jsonify({"ok": True, "usuario": {"nombre": nombre, "correo": correo}}), 201
    except DuplicateKeyError:
        return jsonify({"ok": False, "error": "Ese correo ya está registrado."}), 409


@app.route("/api/login", methods=["POST"])
def login_usuario():
    data = request.get_json(silent=True) or {}
    correo = (data.get("correo") or "").strip().lower()
    password = data.get("password") or ""

    db = get_db()
    user = db["usuarios"].find_one({"correo": correo})
    if not user or not check_password_hash(user.get("password_hash", ""), password):
        return jsonify({"ok": False, "error": "Correo o contraseña incorrectos."}), 401

    return jsonify({
        "ok": True,
        "usuario": {
            "nombre": user["nombre"],
            "correo": user["correo"]
        }
    })


@app.route("/api/pedidos", methods=["GET", "POST"])
def manejar_pedidos():
    db = get_db()
    if request.method == "GET":
        correo = (request.args.get("correo") or "").strip().lower()
        filtro = {"cliente_correo": correo} if correo else {}
        docs = list(db["pedidos"].find(filtro, {"_id": 0}).sort("fecha", -1))
        return jsonify(docs)

    data = request.get_json(silent=True) or {}
    items = data.get("items") or []
    cliente_correo = (data.get("cliente_correo") or "").strip().lower()
    cliente_nombre = (data.get("cliente_nombre") or "").strip()
    modalidad = data.get("modalidad") or "Pickup"
    direccion = (data.get("direccion") or "").strip()

    if not items or not cliente_correo:
        return jsonify({"ok": False, "error": "Faltan productos o sesión de cliente."}), 400
    if modalidad == "Domicilio" and not direccion:
        return jsonify({"ok": False, "error": "Ingresa una dirección de entrega."}), 400

    total = sum(float(i.get("precio", 0)) * int(i.get("cantidad", 1)) for i in items)
    folio = f"SB-{int(datetime.now(timezone.utc).timestamp()) % 100000}"

    pedido = {
        "folio": folio,
        "cliente_correo": cliente_correo,
        "cliente_nombre": cliente_nombre or cliente_correo,
        "items": items,
        "modalidad": modalidad,
        "direccion": direccion,
        "total": round(total, 2),
        "estado": "Confirmado",
        "fecha": datetime.now(timezone.utc).isoformat()
    }
    db["pedidos"].insert_one(pedido)
    pedido.pop("_id", None)
    return jsonify({"ok": True, "pedido": pedido}), 201


@app.route("/api/reservaciones", methods=["GET", "POST"])
def manejar_reservaciones():
    db = get_db()
    if request.method == "GET":
        docs = list(db["reservaciones"].find({}, {"_id": 0}).sort("fecha", 1))
        return jsonify(docs)

    data = request.get_json(silent=True) or {}
    nombre = (data.get("nombre") or "").strip()
    fecha = (data.get("fecha") or "").strip()
    personas = int(data.get("personas") or 1)

    if not nombre or not fecha:
        return jsonify({"ok": False, "error": "Nombre y fecha son obligatorios."}), 400

    reserva = {
        "nombre": nombre,
        "fecha": fecha,
        "personas": personas,
        "sucursal": "Starbucks Zona Plateada",
        "estado": "Confirmada",
        "creado_en": datetime.now(timezone.utc).isoformat()
    }
    db["reservaciones"].insert_one(reserva)
    reserva.pop("_id", None)
    return jsonify({"ok": True, "reservacion": reserva}), 201


@app.route("/api/mensajes", methods=["POST"])
def guardar_mensaje():
    data = request.get_json(silent=True) or {}
    nombre = (data.get("nombre") or "").strip()
    correo = (data.get("correo") or "").strip().lower()
    mensaje = (data.get("mensaje") or "").strip()

    if not nombre or not correo or not mensaje:
        return jsonify({"ok": False, "error": "Completa todos los campos del mensaje."}), 400

    db = get_db()
    doc = {
        "nombre": nombre,
        "correo": correo,
        "mensaje": mensaje,
        "fecha": datetime.now(timezone.utc).isoformat()
    }
    db["mensajes"].insert_one(doc)
    return jsonify({"ok": True}), 201


if __name__ == "__main__":
    app.run(debug=True, port=5000)