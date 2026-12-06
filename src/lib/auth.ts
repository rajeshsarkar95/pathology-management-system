import jwt from "jsonwebtoken";
import { NextRequest, NextResponse } from "next/server";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-change-in-prod";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

export interface JWTPayload {
  userId: string;
  role: "patient" | "admin";
  patientId: string;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(
    payload,
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
  );
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, JWT_SECRET) as JWTPayload;
}

export function extractTokenFromHeader(
  authHeader: string | null
): string | null {
  if (!authHeader?.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim() || null;
}

export function getAuthFromRequest(req: NextRequest): JWTPayload | null {
  const headerToken = extractTokenFromHeader(req.headers.get("authorization"));
  const cookieToken = req.cookies.get("token")?.value ?? null;
  const token = headerToken || cookieToken;
  if (!token) return null;
  try {
    return verifyToken(token);
  } catch {
    return null;
  }
}

export function requireAuth(
  req: NextRequest,
  roles?: Array<JWTPayload["role"]>
): { payload: JWTPayload; error?: undefined } | { payload?: undefined; error: NextResponse } {
  const payload = getAuthFromRequest(req);
  if (!payload) {
    return {
      error: NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 }),
    };
  }
  if (roles && !roles.includes(payload.role)) {
    return {
      error: NextResponse.json({ success: false, message: "Forbidden: insufficient role" }, { status: 403 }),
    };
  }
  return { payload };
}