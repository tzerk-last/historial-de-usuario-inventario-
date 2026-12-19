"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Dibuja un código QR como SVG en línea (se imprime nítido a cualquier tamaño). */
export function QR({ valor, tam = 120, className = "" }: { valor: string; tam?: number; className?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let vivo = true;
    QRCode.toString(valor, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#14201d", light: "#ffffff" } }).then(
      (s) => vivo && setSvg(s),
    );
    return () => {
      vivo = false;
    };
  }, [valor]);
  return (
    <div className={className} style={{ width: tam, height: tam }}>
      {svg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)} alt={`Código QR: ${valor}`} width={tam} height={tam} />
      )}
    </div>
  );
}
