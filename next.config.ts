import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Comprime las respuestas automáticamente
  compress: true,

  // Optimiza imports de librerías grandes — solo el código que se usa
  experimental: {
    optimizePackageImports: [
      "recharts",
      "lucide-react",
      "@radix-ui/react-dialog",
      "@radix-ui/react-select",
      "@radix-ui/react-tabs",
      "@radix-ui/react-accordion",
      "date-fns",
    ],
  },

  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
