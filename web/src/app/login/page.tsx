"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogIn } from "lucide-react";
import { iniciarSesion } from "@/lib/db";
import { useSesion } from "@/lib/hooks";
import { Aviso } from "@/components/ui";

export default function Login() {
  const router = useRouter();
  const { usuario, db } = useSesion();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (usuario) router.replace("/");
  }, [usuario, router]);

  const entrar = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      iniciarSesion(u, p);
      router.replace("/");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const rapido = (usuario: string, clave: string) => {
    setU(usuario);
    setP(clave);
    setError("");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-marca">
      <div className="flex flex-1 flex-col justify-end px-6 pb-10 pt-16 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icono.svg" alt="" className="mb-6 size-16 rounded-2xl ring-2 ring-white/20" />
        <h1 className="text-3xl font-bold tracking-tight">{db?.config.empresa ?? "Inventario"}</h1>
        <p className="mt-1 text-white/70">Inventario, producción y facturación</p>
      </div>
      <form
        onSubmit={entrar}
        className="space-y-4 rounded-t-[28px] bg-papel px-6 pb-10 pt-8"
        style={{ paddingBottom: "calc(2.5rem + env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto max-w-sm space-y-4">
          <div>
            <label className="etiqueta" htmlFor="u">Usuario</label>
            <input id="u" className="campo" value={u} onChange={(e) => setU(e.target.value)} autoCapitalize="none" autoComplete="username" />
          </div>
          <div>
            <label className="etiqueta" htmlFor="p">Contraseña</label>
            <input id="p" type="password" className="campo" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" />
          </div>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <button className="btn-primario w-full text-base">
            <LogIn className="size-5" /> Entrar
          </button>
          <div className="rounded-2xl border border-dashed border-linea p-3 text-sm">
            <p className="mb-2 font-semibold text-tinta/70">Usuarios de demostración</p>
            <div className="grid gap-2">
              <button type="button" onClick={() => rapido("admin", "admin123")} className="flex justify-between rounded-lg bg-white px-3 py-2 text-left ring-1 ring-linea">
                <span><b>admin</b> · administrador</span><span className="font-mono text-tinta/50">admin123</span>
              </button>
              <button type="button" onClick={() => rapido("laura", "operador123")} className="flex justify-between rounded-lg bg-white px-3 py-2 text-left ring-1 ring-linea">
                <span><b>laura</b> · operadora</span><span className="font-mono text-tinta/50">operador123</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
