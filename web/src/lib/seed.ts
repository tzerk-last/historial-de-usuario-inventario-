// Datos de demostración. Se cargan la primera vez que se abre el mock
// o al pulsar "Reiniciar datos de demostración" en Configuración.

import type { BaseDatos, Caja, ItemCaja, LineaFactura, Movimiento } from "./types";
import { hashPassword, pad } from "./util";

export function crearSemilla(): BaseDatos {
  const base = Date.now();
  const hace = (horas: number) => new Date(base - horas * 3600_000).toISOString();

  const usuarios = [
    { id: "u-admin", nombre: "Administrador", usuario: "admin", passwordHash: hashPassword("admin123"), rol: "admin" as const, activo: true, creadoEn: hace(720) },
    { id: "u-op1", nombre: "Laura Gómez", usuario: "laura", passwordHash: hashPassword("operador123"), rol: "operador" as const, activo: true, creadoEn: hace(700) },
    { id: "u-op2", nombre: "Andrés Ruiz", usuario: "andres", passwordHash: hashPassword("operador123"), rol: "operador" as const, activo: true, creadoEn: hace(700) },
  ];

  const colores = [
    { id: "c-negro", nombre: "Negro", hex: "#111827" },
    { id: "c-blanco", nombre: "Blanco", hex: "#f9fafb" },
    { id: "c-azul", nombre: "Azul marino", hex: "#1e3a5f" },
    { id: "c-rojo", nombre: "Rojo vino", hex: "#7f1d1d" },
    { id: "c-gris", nombre: "Gris jaspe", hex: "#9ca3af" },
  ];
  const tallas = ["XS", "S", "M", "L", "XL"].map((n, i) => ({ id: `t-${n.toLowerCase()}`, nombre: n, orden: i + 1 }));

  const referencias = [
    { id: "r-1001", codigo: "REF-1001", nombre: "Camiseta básica algodón", precio: 18000, activo: true },
    { id: "r-1002", codigo: "REF-1002", nombre: "Polo piqué manga corta", precio: 32000, activo: true },
    { id: "r-2001", codigo: "REF-2001", nombre: "Jogger perchado", precio: 45000, activo: true },
    { id: "r-3001", codigo: "REF-3001", nombre: "Buzo capota", precio: 68000, activo: true },
  ];

  const mezcla = (colorId: string, tallasIds: string[], cant: number): ItemCaja[] =>
    tallasIds.map((t) => ({ colorId, tallaId: t, cantidad: cant }));

  const plan: { ref: string; color: string; tallas: string[]; cant: number; cajas: number; estados: Caja["estado"][]; horas: number }[] = [
    { ref: "r-1001", color: "c-negro", tallas: ["t-s", "t-m", "t-l", "t-xl"], cant: 6, cajas: 4, estados: ["en_bodega", "en_bodega", "en_bodega", "vendida"], horas: 96 },
    { ref: "r-1001", color: "c-blanco", tallas: ["t-s", "t-m", "t-l"], cant: 8, cajas: 3, estados: ["en_bodega", "en_bodega", "vendida"], horas: 90 },
    { ref: "r-1002", color: "c-azul", tallas: ["t-m", "t-l", "t-xl"], cant: 5, cajas: 3, estados: ["en_bodega", "en_bodega", "empacada"], horas: 50 },
    { ref: "r-2001", color: "c-gris", tallas: ["t-s", "t-m", "t-l"], cant: 4, cajas: 2, estados: ["en_bodega", "despachada"], horas: 30 },
    { ref: "r-3001", color: "c-rojo", tallas: ["t-m", "t-l"], cant: 5, cajas: 3, estados: ["empacada", "empacada", "en_bodega"], horas: 6 },
  ];

  const lotes: BaseDatos["lotes"] = [];
  const cajas: Caja[] = [];
  const movimientos: Movimiento[] = [];
  let nCaja = 0;
  let nMov = 0;
  const mov = (m: Omit<Movimiento, "id">) => movimientos.push({ id: `m-${++nMov}`, ...m });

  plan.forEach((p, i) => {
    const loteId = `l-${i + 1}`;
    const ref = referencias.find((r) => r.id === p.ref)!;
    lotes.push({ id: loteId, codigo: `LP-${pad(i + 1)}`, referenciaId: p.ref, cajas: p.cajas, creadoPor: "u-admin", creadoEn: hace(p.horas) });
    const items = mezcla(p.color, p.tallas, p.cant);
    const u = items.reduce((s, x) => s + x.cantidad, 0);
    mov({ tipo: "produccion", descripcion: `LP-${pad(i + 1)}: ${p.cajas} cajas de ${ref.codigo} empacadas (${u * p.cajas} u.)`, usuarioId: "u-admin", fecha: hace(p.horas), unidades: u * p.cajas });
    p.estados.forEach((estado, j) => {
      nCaja++;
      const caja: Caja = {
        id: `cj-${nCaja}`,
        codigo: `CJ-${pad(nCaja, 6)}`,
        referenciaId: p.ref,
        items: items.map((x) => ({ ...x })),
        estado,
        loteId,
        creadaPor: "u-admin",
        creadaEn: hace(p.horas),
        actualizadaEn: hace(p.horas - 2 - j),
      };
      cajas.push(caja);
      const quien = j % 2 ? "u-op2" : "u-op1";
      if (estado !== "empacada")
        mov({ tipo: "entrada", descripcion: `Entrada de ${caja.codigo} a bodega (${u} u.)`, cajaId: caja.id, unidades: u, usuarioId: quien, fecha: hace(p.horas - 2 - j) });
      if (estado === "despachada")
        mov({ tipo: "salida", descripcion: `Salida de ${caja.codigo}: Muestra para cliente (${u} u.)`, cajaId: caja.id, unidades: u, usuarioId: "u-op2", fecha: hace(p.horas - 10) });
    });
  });

  // Una factura de ejemplo con las dos cajas "vendidas".
  const vendidas = cajas.filter((c) => c.estado === "vendida");
  const lineas: LineaFactura[] = [];
  for (const c of vendidas) {
    const ref = referencias.find((r) => r.id === c.referenciaId)!;
    for (const it of c.items) {
      lineas.push({
        referenciaCodigo: ref.codigo,
        referenciaNombre: ref.nombre,
        color: colores.find((x) => x.id === it.colorId)!.nombre,
        talla: tallas.find((x) => x.id === it.tallaId)!.nombre,
        cantidad: it.cantidad,
        precioUnitario: ref.precio,
      });
    }
  }
  const subtotal = lineas.reduce((s, l) => s + l.cantidad * l.precioUnitario, 0);
  const descuento = 20000;
  const iva = Math.round(((subtotal - descuento) * 19) / 100);
  const factura = {
    id: "f-1",
    numero: "FV-0001",
    fecha: hace(20),
    cliente: { nombre: "Almacenes El Trébol", documento: "900.456.789-1", telefono: "310 555 0182", direccion: "Cra. 52 #45-10, Local 3", ciudad: "Medellín", email: "compras@eltrebol.co" },
    cajaIds: vendidas.map((c) => c.id),
    cajaCodigos: vendidas.map((c) => c.codigo),
    lineas,
    subtotal,
    descuento,
    ivaPorcentaje: 19,
    iva,
    total: subtotal - descuento + iva,
    formaPago: "Transferencia",
    observaciones: "Entregar en horario de 8:00 a 12:00.",
    estado: "emitida" as const,
    codigoVerificacion: "DEMO7K2Q9XWA",
    usuarioId: "u-op1",
  };
  vendidas.forEach((c) => (c.facturaId = factura.id));
  mov({ tipo: "venta", descripcion: `Factura FV-0001 a Almacenes El Trébol: ${vendidas.length} cajas (${lineas.reduce((s, l) => s + l.cantidad, 0)} u.)`, facturaId: "f-1", unidades: lineas.reduce((s, l) => s + l.cantidad, 0), usuarioId: "u-op1", fecha: hace(20) });

  movimientos.sort((a, b) => b.fecha.localeCompare(a.fecha));
  cajas.reverse();

  return {
    version: 1,
    usuarios,
    referencias,
    colores,
    tallas,
    lotes: lotes.reverse(),
    cajas,
    facturas: [factura],
    movimientos,
    config: {
      empresa: "Confecciones Demo S.A.S.",
      nit: "901.234.567-8",
      direccion: "Calle 30 #65-20, Bodega 4",
      ciudad: "Medellín, Antioquia",
      telefono: "604 444 1234",
      email: "ventas@confeccionesdemo.co",
      ivaPorcentaje: 19,
      prefijoFactura: "FV",
      notaFactura: "Gracias por su compra. Cambios dentro de los 30 días siguientes presentando esta factura y la mercancía en buen estado.",
    },
    contadores: { caja: nCaja, lote: plan.length, factura: 1 },
  };
}
