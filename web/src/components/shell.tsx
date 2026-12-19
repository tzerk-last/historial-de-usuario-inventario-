"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Boxes, Home, Menu, QrCode, Receipt } from "lucide-react";
import { useSesion } from "@/lib/hooks";
import { Cargando } from "./ui";
import type { BaseDatos, Usuario } from "@/lib/types";
import { createContext, useContext } from "react";

const Ctx = createContext<{ db: BaseDatos; usuario: Usuario } | null>(null);

/** Datos de la sesión actual para cualquier pantalla dentro de la app. */
export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp fuera de AppShell");
  return { ...v, esAdmin: v.usuario.rol === "admin" };
}

const pestañas = [
  { href: "/", txt: "Inicio", icono: Home },
  { href: "/inventario/", txt: "Inventario", icono: Boxes },
  { href: "/escanear/", txt: "Escanear", icono: QrCode, central: true },
  { href: "/ventas/", txt: "Ventas", icono: Receipt },
  { href: "/mas/", txt: "Más", icono: Menu },
];

export function AppShell({ children, soloAdmin = false }: { children: React.ReactNode; soloAdmin?: boolean }) {
  const { db, usuario, listo } = useSesion();
  const router = useRouter();
  const ruta = usePathname();

  useEffect(() => {
    if (listo && !usuario) router.replace("/login/");
    else if (listo && soloAdmin && usuario?.rol !== "admin") router.replace("/");
  }, [listo, usuario, soloAdmin, router]);

  if (!listo || !db || !usuario || (soloAdmin && usuario.rol !== "admin")) return <Cargando />;

  const activa = (href: string) => (href === "/" ? ruta === "/" : ruta.startsWith(href.replace(/\/$/, "")));

  return (
    <Ctx.Provider value={{ db, usuario }}>
      <header className="no-print sticky top-0 z-20 border-b border-linea/70 bg-papel/85 backdrop-blur-md" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icono.svg" alt="" className="size-8" />
            <span className="text-[15px] font-bold leading-tight">
              {db.config.empresa.split(" ").slice(0, 2).join(" ")}
              <span className="block text-[11px] font-medium text-tinta/50">Inventario</span>
            </span>
          </Link>
          <div className="flex-1" />
          <Link href="/mas/" className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 ring-1 ring-linea">
            <span className="grid size-7 place-items-center rounded-full bg-marca text-xs font-bold text-white">
              {usuario.nombre.slice(0, 1)}
            </span>
            <span className="text-sm font-medium">{usuario.nombre.split(" ")[0]}</span>
            {usuario.rol === "admin" && <span className="rounded bg-acento/25 px-1.5 text-[10px] font-bold uppercase text-amber-900">Admin</span>}
          </Link>
        </div>
      </header>

      <main className="pb-nav mx-auto max-w-3xl px-4 pt-4 print:m-0 print:max-w-none print:p-0">
        <Suspense fallback={<Cargando />}>{children}</Suspense>
      </main>

      <nav
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-white/95 backdrop-blur-md"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid h-[72px] max-w-3xl grid-cols-5 items-center">
          {pestañas.map((p) => {
            const Icono = p.icono;
            const on = activa(p.href);
            if (p.central)
              return (
                <Link key={p.href} href={p.href} className="flex flex-col items-center gap-0.5">
                  <span className={`-mt-7 grid size-16 place-items-center rounded-2xl shadow-lg ring-4 ring-white transition ${on ? "bg-tinta text-acento" : "bg-marca text-white"}`}>
                    <Icono className="size-8" />
                  </span>
                  <span className="text-[11px] font-semibold">{p.txt}</span>
                </Link>
              );
            return (
              <Link key={p.href} href={p.href} className={`flex flex-col items-center gap-1 ${on ? "text-marca" : "text-tinta/50"}`}>
                <Icono className="size-6" strokeWidth={on ? 2.4 : 1.8} />
                <span className="text-[11px] font-semibold">{p.txt}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </Ctx.Provider>
  );
}
