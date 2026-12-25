import { registerHooks } from "node:module";

// Next.js fournit « server-only » à la compilation ; hors de Next, on prend sa version vide.
registerHooks({
  resolve: (specifier, context, nextResolve) =>
    nextResolve(specifier === "server-only" ? "next/dist/compiled/server-only/empty.js" : specifier, context),
});
