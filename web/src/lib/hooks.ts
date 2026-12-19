"use client";

import { useSyncExternalStore } from "react";
import { obtenerDB, suscribir, usuarioSesionId, versionActual } from "./db";
import type { BaseDatos, Usuario } from "./types";

/**
 * Devuelve la base de datos y se vuelve a renderizar en cuanto cambia
 * (en esta pestaña o en otra del mismo navegador). Devuelve null durante el
 * prerender estático, cuando aún no hay localStorage.
 */
export function useDB(): BaseDatos | null {
  const v = useSyncExternalStore(suscribir, versionActual, () => -1);
  return v === -1 ? null : obtenerDB();
}

export function useSesion(): { db: BaseDatos | null; usuario: Usuario | null; listo: boolean } {
  const db = useDB();
  if (!db) return { db: null, usuario: null, listo: false };
  const id = usuarioSesionId();
  const usuario = db.usuarios.find((u) => u.id === id && u.activo) ?? null;
  return { db, usuario, listo: true };
}
