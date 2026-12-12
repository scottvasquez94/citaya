import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Next.js deja el JSX sin transformar (tsconfig "jsx": "preserve"); para
  // las pruebas de pantallas, Vite lo transforma con el runtime de React.
  oxc: { jsx: { runtime: "automatic" } },
  // El alias "@/" de tsconfig (componentes de shadcn/ui).
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    environment: "node",
    // Las pruebas de base de datos comparten el Supabase local y usan datos
    // fijos (por ejemplo, el código K7MQ2XPA). Un archivo a la vez evita que
    // dos archivos choquen entre sí.
    fileParallelism: false,
  },
});
