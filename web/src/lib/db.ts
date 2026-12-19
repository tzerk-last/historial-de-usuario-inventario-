"use client";

// "Base de datos" del mock: un único documento JSON en localStorage.
// Todas las operaciones leen el documento, validan, lo modifican y lo guardan
// de una sola vez (equivalente a una transacción). Cuando exista la API, cada
// función de este archivo se convierte en un endpoint.

import type {
  BaseDatos,
  Caja,
  Cliente,
  Color,
  Configuracion,
  Factura,
  ItemCaja,
  LineaFactura,
  Movimiento,
  Referencia,
  Rol,
  Talla,
  TipoMovimiento,
  Usuario,
} from "./types";
import { crearSemilla } from "./seed";
import { hashPassword, pad } from "./util";

export { hashPassword, pad };

const CLAVE = "inventario-mock-db-v1";
const CLAVE_SESION = "inventario-mock-sesion";
const EVENTO = "inventario-mock-cambio";

// ---------- utilidades ----------

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function ahora(): string {
  return new Date().toISOString();
}

// ---------- lectura / escritura ----------

let cache: BaseDatos | null = null;
let version = 0;

function leer(): BaseDatos {
  if (cache) return cache;
  if (typeof window === "undefined") return crearSemilla();
  const raw = window.localStorage.getItem(CLAVE);
  if (raw) {
    try {
      cache = JSON.parse(raw) as BaseDatos;
      return cache;
    } catch {
      /* datos corruptos: se reinicia abajo */
    }
  }
  cache = crearSemilla();
  window.localStorage.setItem(CLAVE, JSON.stringify(cache));
  return cache;
}

function guardar(db: BaseDatos) {
  cache = db;
  version++;
  window.localStorage.setItem(CLAVE, JSON.stringify(db));
  window.dispatchEvent(new Event(EVENTO));
}

/** Ejecuta una operación como transacción: o se guarda todo o nada. */
function transaccion<T>(fn: (db: BaseDatos) => T): T {
  // Se relee del almacenamiento para no pisar cambios hechos en otra pestaña.
  cache = null;
  const db = structuredClone(leer());
  const r = fn(db);
  guardar(db);
  return r;
}

export function obtenerDB(): BaseDatos {
  return leer();
}

export function suscribir(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === CLAVE || e.key === CLAVE_SESION) {
      cache = null;
      version++;
      cb();
    }
  };
  window.addEventListener(EVENTO, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENTO, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function versionActual() {
  return version;
}

function registrar(
  db: BaseDatos,
  tipo: TipoMovimiento,
  usuarioId: string,
  descripcion: string,
  extra: Partial<Movimiento> = {},
) {
  db.movimientos.unshift({ id: uid(), tipo, descripcion, usuarioId, fecha: ahora(), ...extra });
  if (db.movimientos.length > 2000) db.movimientos.length = 2000;
}

function exigirUsuario(db: BaseDatos, usuarioId: string, rol?: Rol): Usuario {
  const u = db.usuarios.find((x) => x.id === usuarioId && x.activo);
  if (!u) throw new Error("Sesión no válida. Vuelve a iniciar sesión.");
  if (rol === "admin" && u.rol !== "admin") throw new Error("Solo el administrador puede hacer esto.");
  return u;
}

export function unidadesCaja(c: Pick<Caja, "items">) {
  return c.items.reduce((s, i) => s + i.cantidad, 0);
}

// ---------- sesión ----------

export function iniciarSesion(usuario: string, password: string): Usuario {
  const db = leer();
  const u = db.usuarios.find((x) => x.usuario.toLowerCase() === usuario.trim().toLowerCase());
  if (!u || u.passwordHash !== hashPassword(password)) throw new Error("Usuario o contraseña incorrectos.");
  if (!u.activo) throw new Error("Este usuario está desactivado. Habla con el administrador.");
  window.localStorage.setItem(CLAVE_SESION, u.id);
  version++;
  window.dispatchEvent(new Event(EVENTO));
  return u;
}

export function cerrarSesion() {
  window.localStorage.removeItem(CLAVE_SESION);
  version++;
  window.dispatchEvent(new Event(EVENTO));
}

export function usuarioSesionId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CLAVE_SESION);
}

// ---------- búsquedas ----------

export function buscarCajaPorCodigo(codigo: string): Caja | undefined {
  const c = normalizarCodigo(codigo);
  return leer().cajas.find((x) => x.codigo === c);
}

/** Acepta el código suelto (CJ-000123) o una URL que lo contenga. */
export function normalizarCodigo(texto: string): string {
  const t = texto.trim().toUpperCase();
  const m = t.match(/CJ-\d{3,}/);
  return m ? m[0] : t;
}

export interface FilaStock {
  referencia: Referencia;
  color: Color;
  talla: Talla;
  unidades: number;
  cajas: number;
}

/** Inventario disponible = unidades dentro de cajas en bodega. */
export function calcularStock(db: BaseDatos): FilaStock[] {
  const mapa = new Map<string, FilaStock>();
  for (const caja of db.cajas) {
    if (caja.estado !== "en_bodega") continue;
    const ref = db.referencias.find((r) => r.id === caja.referenciaId);
    if (!ref) continue;
    for (const it of caja.items) {
      const color = db.colores.find((c) => c.id === it.colorId);
      const talla = db.tallas.find((t) => t.id === it.tallaId);
      if (!color || !talla) continue;
      const k = `${ref.id}|${color.id}|${talla.id}`;
      const fila = mapa.get(k) ?? { referencia: ref, color, talla, unidades: 0, cajas: 0 };
      fila.unidades += it.cantidad;
      fila.cajas += 1;
      mapa.set(k, fila);
    }
  }
  return [...mapa.values()].sort(
    (a, b) =>
      a.referencia.codigo.localeCompare(b.referencia.codigo) ||
      a.color.nombre.localeCompare(b.color.nombre) ||
      a.talla.orden - b.talla.orden,
  );
}

// ---------- producción y empaquetado ----------

export function crearLote(
  usuarioId: string,
  referenciaId: string,
  itemsPorCaja: ItemCaja[],
  numeroCajas: number,
  nota?: string,
): Caja[] {
  return transaccion((db) => {
    const u = exigirUsuario(db, usuarioId, "admin");
    const ref = db.referencias.find((r) => r.id === referenciaId && r.activo);
    if (!ref) throw new Error("Selecciona una referencia válida.");
    const items = itemsPorCaja.filter((i) => i.cantidad > 0);
    if (!items.length) throw new Error("La caja debe tener al menos una unidad.");
    if (!Number.isInteger(numeroCajas) || numeroCajas < 1 || numeroCajas > 200)
      throw new Error("El número de cajas debe estar entre 1 y 200.");
    if (items.some((i) => !Number.isInteger(i.cantidad) || i.cantidad < 0))
      throw new Error("Las cantidades deben ser números enteros positivos.");

    db.contadores.lote++;
    const lote = {
      id: uid(),
      codigo: `LP-${pad(db.contadores.lote)}`,
      referenciaId,
      cajas: numeroCajas,
      nota,
      creadoPor: u.id,
      creadoEn: ahora(),
    };
    db.lotes.unshift(lote);

    const nuevas: Caja[] = [];
    for (let i = 0; i < numeroCajas; i++) {
      db.contadores.caja++;
      const caja: Caja = {
        id: uid(),
        codigo: `CJ-${pad(db.contadores.caja, 6)}`,
        referenciaId,
        items: items.map((x) => ({ ...x })),
        estado: "empacada",
        loteId: lote.id,
        creadaPor: u.id,
        creadaEn: ahora(),
        actualizadaEn: ahora(),
      };
      db.cajas.unshift(caja);
      nuevas.push(caja);
    }
    const unidades = unidadesCaja({ items }) * numeroCajas;
    registrar(db, "produccion", u.id, `${lote.codigo}: ${numeroCajas} cajas de ${ref.codigo} empacadas (${unidades} u.)`, {
      unidades,
    });
    return nuevas;
  });
}

// ---------- entradas y salidas ----------

export function registrarEntrada(usuarioId: string, codigo: string): Caja {
  return transaccion((db) => {
    const u = exigirUsuario(db, usuarioId);
    const cod = normalizarCodigo(codigo);
    const caja = db.cajas.find((c) => c.codigo === cod);
    if (!caja) throw new Error(`No existe la caja ${cod}.`);
    if (caja.estado === "en_bodega") throw new Error(`La caja ${cod} ya está en bodega. No se registró dos veces.`);
    if (caja.estado !== "empacada") throw new Error(`La caja ${cod} ya salió (${caja.estado}). No puede volver a entrar.`);
    caja.estado = "en_bodega";
    caja.actualizadaEn = ahora();
    const n = unidadesCaja(caja);
    registrar(db, "entrada", u.id, `Entrada de ${cod} a bodega (${n} u.)`, { cajaId: caja.id, unidades: n });
    return caja;
  });
}

export function registrarSalida(usuarioId: string, codigo: string, motivo: string): Caja {
  return transaccion((db) => {
    const u = exigirUsuario(db, usuarioId);
    const cod = normalizarCodigo(codigo);
    const caja = db.cajas.find((c) => c.codigo === cod);
    if (!caja) throw new Error(`No existe la caja ${cod}.`);
    if (caja.estado !== "en_bodega")
      throw new Error(`La caja ${cod} no está en bodega (estado: ${caja.estado}). Salida bloqueada para evitar duplicados.`);
    if (!motivo.trim()) throw new Error("Escribe el motivo de la salida.");
    caja.estado = "despachada";
    caja.actualizadaEn = ahora();
    const n = unidadesCaja(caja);
    registrar(db, "salida", u.id, `Salida de ${cod}: ${motivo.trim()} (${n} u.)`, { cajaId: caja.id, unidades: n });
    return caja;
  });
}

// ---------- facturación ----------

export function lineasDeCajas(db: BaseDatos, cajas: Caja[]): LineaFactura[] {
  const mapa = new Map<string, LineaFactura>();
  for (const caja of cajas) {
    const ref = db.referencias.find((r) => r.id === caja.referenciaId)!;
    for (const it of caja.items) {
      const color = db.colores.find((c) => c.id === it.colorId)?.nombre ?? "—";
      const talla = db.tallas.find((t) => t.id === it.tallaId)?.nombre ?? "—";
      const k = `${ref.id}|${color}|${talla}`;
      const l = mapa.get(k) ?? {
        referenciaCodigo: ref.codigo,
        referenciaNombre: ref.nombre,
        color,
        talla,
        cantidad: 0,
        precioUnitario: ref.precio,
      };
      l.cantidad += it.cantidad;
      mapa.set(k, l);
    }
  }
  return [...mapa.values()];
}

export function calcularTotales(lineas: LineaFactura[], descuento: number, ivaPorcentaje: number) {
  const subtotal = lineas.reduce((s, l) => s + l.cantidad * l.precioUnitario, 0);
  const desc = Math.min(Math.max(0, Math.round(descuento)), subtotal);
  const base = subtotal - desc;
  const iva = Math.round((base * ivaPorcentaje) / 100);
  return { subtotal, descuento: desc, iva, total: base + iva };
}

export function crearFactura(
  usuarioId: string,
  datos: { cliente: Cliente; cajaIds: string[]; descuento: number; formaPago: string; observaciones?: string },
): Factura {
  return transaccion((db) => {
    const u = exigirUsuario(db, usuarioId);
    if (!datos.cliente.nombre.trim()) throw new Error("Escribe el nombre del cliente.");
    if (!datos.cliente.documento.trim()) throw new Error("Escribe la cédula o NIT del cliente.");
    const ids = [...new Set(datos.cajaIds)];
    if (!ids.length) throw new Error("Agrega al menos una caja a la venta.");
    const cajas = ids.map((id) => {
      const c = db.cajas.find((x) => x.id === id);
      if (!c) throw new Error("Una de las cajas ya no existe.");
      if (c.estado !== "en_bodega")
        throw new Error(`La caja ${c.codigo} ya no está disponible (${c.estado}). Venta bloqueada para evitar duplicados.`);
      return c;
    });
    const lineas = lineasDeCajas(db, cajas);
    const t = calcularTotales(lineas, datos.descuento, db.config.ivaPorcentaje);

    db.contadores.factura++;
    const factura: Factura = {
      id: uid(),
      numero: `${db.config.prefijoFactura}-${pad(db.contadores.factura)}`,
      fecha: ahora(),
      cliente: { ...datos.cliente, nombre: datos.cliente.nombre.trim(), documento: datos.cliente.documento.trim() },
      cajaIds: cajas.map((c) => c.id),
      cajaCodigos: cajas.map((c) => c.codigo),
      lineas,
      ...t,
      ivaPorcentaje: db.config.ivaPorcentaje,
      formaPago: datos.formaPago,
      observaciones: datos.observaciones?.trim() || undefined,
      estado: "emitida",
      codigoVerificacion: (uid() + uid()).toUpperCase().slice(0, 12),
      usuarioId: u.id,
    };
    for (const c of cajas) {
      c.estado = "vendida";
      c.facturaId = factura.id;
      c.actualizadaEn = ahora();
    }
    db.facturas.unshift(factura);
    const unidades = lineas.reduce((s, l) => s + l.cantidad, 0);
    registrar(db, "venta", u.id, `Factura ${factura.numero} a ${factura.cliente.nombre}: ${cajas.length} cajas (${unidades} u.)`, {
      facturaId: factura.id,
      unidades,
    });
    return factura;
  });
}

export function anularFactura(usuarioId: string, facturaId: string, motivo: string) {
  transaccion((db) => {
    const u = exigirUsuario(db, usuarioId, "admin");
    const f = db.facturas.find((x) => x.id === facturaId);
    if (!f) throw new Error("La factura no existe.");
    if (f.estado === "anulada") throw new Error("La factura ya estaba anulada.");
    f.estado = "anulada";
    f.anuladaPor = u.id;
    f.anuladaEn = ahora();
    f.observaciones = [f.observaciones, `ANULADA: ${motivo}`].filter(Boolean).join(" · ");
    for (const id of f.cajaIds) {
      const c = db.cajas.find((x) => x.id === id);
      if (c && c.estado === "vendida" && c.facturaId === f.id) {
        c.estado = "en_bodega";
        c.facturaId = undefined;
        c.actualizadaEn = ahora();
      }
    }
    registrar(db, "anulacion", u.id, `Factura ${f.numero} anulada (${motivo}). Cajas devueltas a bodega.`, { facturaId: f.id });
  });
}

// ---------- usuarios ----------

export function guardarUsuario(
  adminId: string,
  datos: { id?: string; nombre: string; usuario: string; rol: Rol; password?: string },
) {
  transaccion((db) => {
    const a = exigirUsuario(db, adminId, "admin");
    const nombre = datos.nombre.trim();
    const usuario = datos.usuario.trim().toLowerCase();
    if (!nombre || !usuario) throw new Error("Nombre y usuario son obligatorios.");
    if (!/^[a-z0-9._-]{3,20}$/.test(usuario)) throw new Error("El usuario debe tener 3-20 letras, números, punto o guion.");
    if (db.usuarios.some((u) => u.usuario === usuario && u.id !== datos.id)) throw new Error("Ese usuario ya existe.");
    if (datos.password !== undefined && datos.password.length > 0 && datos.password.length < 6)
      throw new Error("La contraseña debe tener al menos 6 caracteres.");
    if (datos.id) {
      const u = db.usuarios.find((x) => x.id === datos.id);
      if (!u) throw new Error("Usuario no encontrado.");
      if (u.id === a.id && datos.rol !== "admin") throw new Error("No puedes quitarte el rol de administrador.");
      u.nombre = nombre;
      u.usuario = usuario;
      u.rol = datos.rol;
      if (datos.password) u.passwordHash = hashPassword(datos.password);
      registrar(db, "usuario", a.id, `Usuario ${usuario} actualizado`);
    } else {
      if (!datos.password) throw new Error("Asigna una contraseña al nuevo usuario.");
      db.usuarios.push({
        id: uid(),
        nombre,
        usuario,
        rol: datos.rol,
        passwordHash: hashPassword(datos.password),
        activo: true,
        creadoEn: ahora(),
      });
      registrar(db, "usuario", a.id, `Usuario ${usuario} creado (${datos.rol})`);
    }
  });
}

export function cambiarEstadoUsuario(adminId: string, id: string, activo: boolean) {
  transaccion((db) => {
    const a = exigirUsuario(db, adminId, "admin");
    if (id === a.id) throw new Error("No puedes desactivar tu propio usuario.");
    const u = db.usuarios.find((x) => x.id === id);
    if (!u) throw new Error("Usuario no encontrado.");
    u.activo = activo;
    registrar(db, "usuario", a.id, `Usuario ${u.usuario} ${activo ? "activado" : "desactivado"}`);
  });
}

// ---------- catálogo ----------

export function guardarReferencia(adminId: string, r: Partial<Referencia> & { codigo: string; nombre: string; precio: number }) {
  transaccion((db) => {
    const a = exigirUsuario(db, adminId, "admin");
    const codigo = r.codigo.trim().toUpperCase();
    if (!codigo || !r.nombre.trim()) throw new Error("Código y nombre son obligatorios.");
    if (!(r.precio > 0)) throw new Error("El precio debe ser mayor que cero.");
    if (db.referencias.some((x) => x.codigo === codigo && x.id !== r.id)) throw new Error("Ya existe una referencia con ese código.");
    if (r.id) {
      const x = db.referencias.find((y) => y.id === r.id);
      if (!x) throw new Error("Referencia no encontrada.");
      Object.assign(x, { codigo, nombre: r.nombre.trim(), precio: Math.round(r.precio), activo: r.activo ?? x.activo });
    } else {
      db.referencias.push({ id: uid(), codigo, nombre: r.nombre.trim(), precio: Math.round(r.precio), activo: true });
    }
    registrar(db, "catalogo", a.id, `Referencia ${codigo} guardada`);
  });
}

export function guardarColor(adminId: string, nombre: string, hex: string) {
  transaccion((db) => {
    const a = exigirUsuario(db, adminId, "admin");
    const n = nombre.trim();
    if (!n) throw new Error("Escribe el nombre del color.");
    if (db.colores.some((c) => c.nombre.toLowerCase() === n.toLowerCase())) throw new Error("Ese color ya existe.");
    db.colores.push({ id: uid(), nombre: n, hex });
    registrar(db, "catalogo", a.id, `Color ${n} agregado`);
  });
}

export function guardarTalla(adminId: string, nombre: string) {
  transaccion((db) => {
    const a = exigirUsuario(db, adminId, "admin");
    const n = nombre.trim().toUpperCase();
    if (!n) throw new Error("Escribe la talla.");
    if (db.tallas.some((t) => t.nombre === n)) throw new Error("Esa talla ya existe.");
    db.tallas.push({ id: uid(), nombre: n, orden: db.tallas.length + 1 });
    registrar(db, "catalogo", a.id, `Talla ${n} agregada`);
  });
}

// ---------- configuración ----------

export function guardarConfig(adminId: string, cfg: Configuracion) {
  transaccion((db) => {
    exigirUsuario(db, adminId, "admin");
    if (!(cfg.ivaPorcentaje >= 0 && cfg.ivaPorcentaje <= 100)) throw new Error("IVA inválido.");
    db.config = { ...cfg, prefijoFactura: cfg.prefijoFactura.trim().toUpperCase() || "FV" };
  });
}

export function exportarRespaldo(): string {
  return JSON.stringify(leer(), null, 2);
}

export function importarRespaldo(adminId: string, json: string) {
  const datos = JSON.parse(json) as BaseDatos;
  if (datos?.version !== 1 || !Array.isArray(datos.cajas) || !Array.isArray(datos.usuarios))
    throw new Error("El archivo no es un respaldo válido de este sistema.");
  exigirUsuario(leer(), adminId, "admin");
  guardar(datos);
}

export function reiniciarDemo() {
  guardar(crearSemilla());
  window.localStorage.removeItem(CLAVE_SESION);
  window.dispatchEvent(new Event(EVENTO));
}
