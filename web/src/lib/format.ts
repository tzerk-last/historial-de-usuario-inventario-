const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("es-CO");

export const dinero = (n: number) => cop.format(n);
export const numero = (n: number) => num.format(n);

export function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
}

export function fechaHora(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function haceCuanto(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "hace un momento";
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} d`;
}

/** Convierte un valor entero en pesos a letras (para la factura). */
export function enLetras(valor: number): string {
  const u = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
  const d = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
  const c = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
  const menorMil = (n: number): string => {
    if (n === 0) return "";
    if (n === 100) return "cien";
    const cen = Math.floor(n / 100);
    const r = n % 100;
    let s = c[cen];
    if (r) {
      const t = r < 30 ? u[r] : d[Math.floor(r / 10)] + (r % 10 ? " y " + u[r % 10] : "");
      s = (s ? s + " " : "") + t;
    }
    return s;
  };
  const n = Math.floor(Math.abs(valor));
  if (n === 0) return "cero pesos";
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (millones) partes.push(millones === 1 ? "un millón" : menorMil(millones).replace(/uno$/, "un") + " millones");
  if (miles) partes.push(miles === 1 ? "mil" : menorMil(miles).replace(/uno$/, "un") + " mil");
  if (resto) partes.push(menorMil(resto));
  let s = partes.join(" ");
  if (millones && !miles && !resto) s += " de";
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return `${s} pesos m/cte.`;
}
