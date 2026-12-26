import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Vers√£o do app, gravada no cliente e em /api/version durante o build (aviso de atualiza√ß√£o).
  // Vazia fora da Vercel: o aviso fica desligado.
  env: {
    APP_VERSION: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "",
  },
  cacheComponents: true,
  images: {
    remotePatterns: [new URL("https://image.tmdb.org/t/p/**")],
  },
  experimental: {
    // Fotos das visitas v„o atÈ 5 MB.
    serverActions: { bodySizeLimit: "6mb" },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
