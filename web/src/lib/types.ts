// Modelo de datos del mock. Está pensado para pasar luego tal cual a la API
// (ASP.NET Core + EF Core + PostgreSQL): cada interfaz es una tabla.

export type Rol = "admin" | "operador";

export interface Usuario {
  id: string;
  nombre: string;
  usuario: string;
  passwordHash: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
}

export interface Referencia {
  id: string;
  codigo: string; // p. ej. REF-1001
  nombre: string; // p. ej. Camiseta básica
  precio: number; // precio unitario (COP)
  activo: boolean;
}

export interface Color {
  id: string;
  nombre: string;
  hex: string;
}

export interface Talla {
  id: string;
  nombre: string;
  orden: number;
}

export interface ItemCaja {
  colorId: string;
  tallaId: string;
  cantidad: number;
}

/**
 * Estados de una caja:
 *  - empacada: salió de producción, tiene etiqueta pero aún no ha entrado a bodega
 *  - en_bodega: cuenta para el inventario disponible
 *  - vendida: salió con una factura
 *  - despachada: salió sin factura (muestra, devolución a proveedor, ajuste…)
 */
export type EstadoCaja = "empacada" | "en_bodega" | "vendida" | "despachada";

export interface Caja {
  id: string;
  codigo: string; // contenido del QR, p. ej. CJ-000123
  referenciaId: string;
  items: ItemCaja[];
  estado: EstadoCaja;
  loteId: string;
  facturaId?: string;
  creadaPor: string;
  creadaEn: string;
  actualizadaEn: string;
}

export interface Lote {
  id: string;
  codigo: string; // LP-0001
  referenciaId: string;
  cajas: number;
  nota?: string;
  creadoPor: string;
  creadoEn: string;
}

export type TipoMovimiento =
  | "produccion"
  | "entrada"
  | "salida"
  | "venta"
  | "anulacion"
  | "usuario"
  | "catalogo";

export interface Movimiento {
  id: string;
  tipo: TipoMovimiento;
  descripcion: string;
  cajaId?: string;
  facturaId?: string;
  unidades?: number;
  usuarioId: string;
  fecha: string;
}

export interface Cliente {
  nombre: string;
  documento: string;
  telefono?: string;
  direccion?: string;
  ciudad?: string;
  email?: string;
}

export interface LineaFactura {
  referenciaCodigo: string;
  referenciaNombre: string;
  color: string;
  talla: string;
  cantidad: number;
  precioUnitario: number;
}

export type EstadoFactura = "emitida" | "anulada";

export interface Factura {
  id: string;
  numero: string; // FV-0001
  fecha: string;
  cliente: Cliente;
  cajaIds: string[];
  cajaCodigos: string[];
  lineas: LineaFactura[];
  subtotal: number;
  descuento: number;
  ivaPorcentaje: number;
  iva: number;
  total: number;
  formaPago: string;
  observaciones?: string;
  estado: EstadoFactura;
  codigoVerificacion: string;
  usuarioId: string;
  anuladaPor?: string;
  anuladaEn?: string;
}

export interface Configuracion {
  empresa: string;
  nit: string;
  direccion: string;
  ciudad: string;
  telefono: string;
  email: string;
  ivaPorcentaje: number;
  prefijoFactura: string;
  notaFactura: string;
}

export interface Contadores {
  caja: number;
  lote: number;
  factura: number;
}

export interface BaseDatos {
  version: 1;
  usuarios: Usuario[];
  referencias: Referencia[];
  colores: Color[];
  tallas: Talla[];
  lotes: Lote[];
  cajas: Caja[];
  facturas: Factura[];
  movimientos: Movimiento[];
  config: Configuracion;
  contadores: Contadores;
}
