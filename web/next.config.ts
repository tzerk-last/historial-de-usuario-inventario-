import type { NextConfig } from "next";

// Exportación estática: el mock no tiene backend, todo vive en el navegador (localStorage).
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
