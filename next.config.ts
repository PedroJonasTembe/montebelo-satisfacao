import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit lê os seus ficheiros de fontes do disco: não pode ser empacotado
  serverExternalPackages: ["pdfkit"],
  // fontes e logótipo usados no PDF do relatório
  outputFileTracingIncludes: {
    "/api/**": ["./assets/**"],
  },
};

export default nextConfig;
