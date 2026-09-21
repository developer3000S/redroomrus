import { router, publicProcedure } from "./trpc";

export const systemRouter = router({
  health: publicProcedure.query(() => ({ status: "ok", timestamp: new Date().toISOString() })),
  info: publicProcedure.query(() => ({
    name: "Redroom",
    version: "1.0.0",
    description: "Open-Source Geopolitical Intelligence Platform",
  })),
});
