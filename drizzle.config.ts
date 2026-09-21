import { defineConfig } from "drizzle-kit";

function getSqliteUrl(url?: string): string {
  if (!url) return "file:sqlite.db";
  if (
    url.startsWith("file:") ||
    url.startsWith("libsql:") ||
    url.startsWith("http:") ||
    url.startsWith("https:") ||
    url.startsWith("ws:") ||
    url.startsWith("wss:")
  ) {
    return url;
  }
  return "file:sqlite.db";
}

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: getSqliteUrl(process.env.DATABASE_URL),
  },
});


