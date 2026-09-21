import type { Request, Response } from "express";

export interface User {
  id: number;
  openId: string;
  name?: string | null;
  email?: string | null;
  role: "user" | "analyst" | "admin";
}

export interface TrpcContext {
  req: Request;
  res: Response;
  user: User | null;
}
