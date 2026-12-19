"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Keyboard, SwitchCamera } from "lucide-react";

/**
 * Escáner de QR con la cámara del celular (qr-scanner) y entrada manual de respaldo.
 * Nota: los navegadores solo permiten la cámara en HTTPS o en localhost.
 */
export function Escaner({ onCodigo, pausado = false }: { onCodigo: (codigo: string) => void; pausado?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const escaner = useRef<import("qr-scanner").default | null>(null);
  const ultimo = useRef<{ c: string; t: number }>({ c: "", t: 0 });
  const cb = useRef(onCodigo);
  cb.current = onCodigo;
  const [activa, setActiva] = useState(false);
  const [error, setError] = useState("");
  const [manual, setManual] = useState("");
  const [trasera, setTrasera] = useState(true);

  useEffect(() => {
    if (!activa || pausado) return;
    let cancelado = false;
    (async () => {
      try {
        if (!window.isSecureContext) throw new Error("inseguro");
        const QrScanner = (await import("qr-scanner")).default;
        if (cancelado || !video.current) return;
        const s = new QrScanner(
          video.current,
          (r) => {
            const ahora = Date.now();
            // Evita leer la misma caja varias veces seguidas.
            if (r.data === ultimo.current.c && ahora - ultimo.current.t < 3000) return;
            ultimo.current = { c: r.data, t: ahora };
            navigator.vibrate?.(60);
            cb.current(r.data);
          },
          { preferredCamera: trasera ? "environment" : "user", highlightScanRegion: true, highlightCodeOutline: true, maxScansPerSecond: 8 },
        );
        escaner.current = s;
        await s.start();
        setError("");
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(
          msg === "inseguro"
            ? "La cámara solo funciona con HTTPS (o en localhost). Despliega con un dominio o escribe el código abajo."
            : "No se pudo abrir la cámara. Revisa el permiso del navegador o escribe el código abajo.",
        );
        setActiva(false);
      }
    })();
    return () => {
      cancelado = true;
      escaner.current?.destroy();
      escaner.current = null;
    };
  }, [activa, pausado, trasera]);

  const enviarManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manual.trim()) return;
    cb.current(manual.trim());
    setManual("");
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-tinta">
        <video ref={video} className={`size-full object-cover ${activa && !pausado ? "" : "hidden"}`} playsInline muted />
        {(!activa || pausado) && (
          <button
            type="button"
            onClick={() => setActiva(true)}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
          >
            <span className="grid size-20 place-items-center rounded-full bg-acento text-tinta shadow-lg">
              <Camera className="size-9" />
            </span>
            <span className="text-lg font-semibold">{pausado ? "Toca para seguir escaneando" : "Toca para abrir la cámara"}</span>
            <span className="px-8 text-center text-sm text-white/60">Apunta al código QR de la etiqueta de la caja</span>
          </button>
        )}
        {activa && !pausado && (
          <button
            type="button"
            onClick={() => setTrasera((t) => !t)}
            className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-black/50 text-white"
            aria-label="Cambiar cámara"
          >
            <SwitchCamera className="size-5" />
          </button>
        )}
      </div>
      {error && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{error}</p>}
      <form onSubmit={enviarManual} className="flex gap-2">
        <div className="relative flex-1">
          <Keyboard className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-tinta/40" />
          <input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="O escribe el código: CJ-000001"
            className="campo pl-10 font-mono uppercase placeholder:font-sans placeholder:normal-case"
            autoCapitalize="characters"
            autoComplete="off"
          />
        </div>
        <button className="btn-secundario px-5">Buscar</button>
      </form>
    </div>
  );
}
