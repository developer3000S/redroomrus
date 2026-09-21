export const ENV = {
  cookieSecret: process.env.JWT_SECRET || process.env.ADMIN_SECRET_KEY || "redroom-jwt-secret-key-default-32",
  jwtSecret: process.env.JWT_SECRET || process.env.ADMIN_SECRET_KEY || "redroom-jwt-secret-key-default-32",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL || process.env.VITE_FRONTEND_FORGE_API_URL || "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY || process.env.VITE_FRONTEND_FORGE_API_KEY || "",
  ownerOpenId: process.env.OWNER_OPEN_ID || "",
  isProduction: process.env.NODE_ENV === "production",
  adminSecretKey: process.env.ADMIN_SECRET_KEY || "redroom-admin-secret",
};
