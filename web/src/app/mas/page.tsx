"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Factory, History, LogOut, Settings, Shirt, Users } from "lucide-react";
import { AppShell, useApp } from "@/components/shell";
import { cerrarSesion } from "@/lib/db";

function Mas() {
  const { usuario, esAdmin } = useApp();
  const router = useRouter();

  const opciones = [
    { href: "/movimientos/", txt: esAdmin ? "Movimientos e historial" : "Mis operaciones", sub: "Quién hizo qué y cuándo", icono: History, admin: false },
    { href: "/produccion/", txt: "Producción y empaquetado", sub: "Crear cajas e imprimir etiquetas QR", icono: Factory, admin: true },
    { href: "/catalogo/", txt: "Referencias, colores y tallas", sub: "Catálogo de productos y precios", icono: Shirt, admin: true },
    { href: "/usuarios/", txt: "Usuarios", sub: "Crear, editar y desactivar cuentas", icono: Users, admin: true },
    { href: "/configuracion/", txt: "Configuración", sub: "Datos de la empresa, factura y respaldo", icono: Settings, admin: true },
  ].filter((o) => esAdmin || !o.admin);

  return (
    <div className="space-y-5">
      <div className="tarjeta flex items-center gap-4 p-4">
        <span className="grid size-14 place-items-center rounded-2xl bg-marca text-xl font-bold text-white">{usuario.nombre.slice(0, 1)}</span>
        <div>
          <p className="text-lg font-bold">{usuario.nombre}</p>
          <p className="text-sm text-tinta/60">
            @{usuario.usuario} · {esAdmin ? "Administrador" : "Operador"}
          </p>
        </div>
      </div>
      <ul className="tarjeta divide-y divide-linea overflow-hidden">
        {opciones.map((o) => (
          <li key={o.href}>
            <Link href={o.href} className="flex items-center gap-4 px-4 py-3.5 active:bg-papel">
              <span className="grid size-10 place-items-center rounded-xl bg-marca-claro text-marca">
                <o.icono className="size-5" />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{o.txt}</span>
                <span className="block text-xs text-tinta/55">{o.sub}</span>
              </span>
              <ChevronRight className="size-5 text-tinta/30" />
            </Link>
          </li>
        ))}
      </ul>
      <button
        className="btn-secundario w-full text-red-700"
        onClick={() => {
          cerrarSesion();
          router.replace("/login/");
        }}
      >
        <LogOut className="size-5" /> Cerrar sesión
      </button>
    </div>
  );
}

export default function Pagina() {
  return (
    <AppShell>
      <Mas />
    </AppShell>
  );
}
