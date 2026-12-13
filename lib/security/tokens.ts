import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export const AUTH_ROLES = [
  "super_admin",
  "admin",
  "hub_manager",
  "hub_operator",
] as const;

export type AuthRole = (typeof AUTH_ROLES)[number];

export function isAuthRole(value: unknown): value is AuthRole {
  return (
    typeof value === "string" &&
    (AUTH_ROLES as readonly string[]).includes(value)
  );
}

export function mapUserRoleToAuthRole(
  role: string
): "hub_manager" | "hub_operator" {
  return role === "Hub Manager" ? "hub_manager" : "hub_operator";
}

export const AUTH_ROLE_LABELS: Record<AuthRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  hub_manager: "Hub Manager",
  hub_operator: "Hub Operator",
};

export interface AccessTokenPayload extends JWTPayload {
  sub: string;
  role: AuthRole;
  name: string;
  email: string;
}

export interface RefreshTokenPayload extends JWTPayload {
  sub: string;
  jti: string;
}

const ISSUER = "hubflow";
const AUDIENCE = "hubflow-app";

function getSecretKey(
  envName: "ACCESS_TOKEN_SECRET" | "REFRESH_TOKEN_SECRET"
): Uint8Array {
  const secret = process.env[envName];
  if (!secret || secret.length < 16) {
    throw new Error(`${envName} is missing or too short.`);
  }
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(
  payload: Omit<AccessTokenPayload, "iss" | "aud" | "iat" | "exp">
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setExpirationTime("15m")
    .sign(getSecretKey("ACCESS_TOKEN_SECRET"));
}

export async function verifyAccessToken(
  token: string
): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(
      token,
      getSecretKey("ACCESS_TOKEN_SECRET"),
      {
        issuer: ISSUER,
        audience: AUDIENCE,
      }
    );
    if (!payload.sub || !payload.role) return null;
    return payload as AccessTokenPayload;
  } catch {
    return null;
  }
}

export async function signRefreshToken(
  payload: Omit<RefreshTokenPayload, "iss" | "aud" | "iat" | "exp">
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setExpirationTime("7d")
    .sign(getSecretKey("REFRESH_TOKEN_SECRET"));
}

export async function verifyRefreshToken(
  token: string
): Promise<RefreshTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(
      token,
      getSecretKey("REFRESH_TOKEN_SECRET"),
      {
        issuer: ISSUER,
        audience: AUDIENCE,
      }
    );
    if (!payload.sub || !payload.jti) return null;
    return payload as RefreshTokenPayload;
  } catch {
    return null;
  }
}
