import * as jose from "jose";
import { ENV } from "./env";

const secretKey = new TextEncoder().encode(ENV.jwtSecret);

export const sdk = {
  async createSessionToken(openId: string, options?: { name?: string; expiresInMs?: number }) {
    const expiration = options?.expiresInMs ? `${Math.floor(options.expiresInMs / 1000)}s` : "365d";
    const jwt = await new jose.SignJWT({ openId, name: options?.name })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(expiration)
      .sign(secretKey);
    return jwt;
  },

  async verifySessionToken(token: string) {
    try {
      const { payload } = await jose.jwtVerify(token, secretKey);
      return payload as { openId: string; name?: string };
    } catch {
      return null;
    }
  },
};
