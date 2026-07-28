import { Request, Response } from "express";
import { registerSchema, loginSchema } from "./auth.schema";
import {
  registerUser,
  loginUser,
  refreshAccessToken,
  revokeRefreshToken,
} from "./auth.service";
import { REFRESH_TOKEN_COOKIE_MAX_AGE_MS } from "../../utils/jwt";

const REFRESH_COOKIE_NAME = "refreshToken";
const isProduction = process.env.NODE_ENV === "production";

function setRefreshCookie(res: Response, refreshToken: string) {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: REFRESH_TOKEN_COOKIE_MAX_AGE_MS,
    path: "/api/auth",
  });
}

export async function register(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const result = await registerUser(parsed.data);
    setRefreshCookie(res, result.refreshToken);
    return res.status(201).json({ user: result.user, accessToken: result.accessToken });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_ALREADY_EXISTS") {
      return res.status(409).json({ error: "Ese email ya está registrado" });
    }
    throw err;
  }
}

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const result = await loginUser(parsed.data);
    setRefreshCookie(res, result.refreshToken);
    return res.status(200).json({ user: result.user, accessToken: result.accessToken });
  } catch (err) {
    if (err instanceof Error && err.message === "INVALID_CREDENTIALS") {
      return res.status(401).json({ error: "Email o contraseña incorrectos" });
    }
    throw err;
  }
}

export async function refresh(req: Request, res: Response) {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (!refreshToken) {
    return res.status(401).json({ error: "No hay sesión activa" });
  }

  try {
    const result = await refreshAccessToken(refreshToken);
    return res.status(200).json({ user: result.user, accessToken: result.accessToken });
  } catch {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
    return res.status(401).json({ error: "Sesión expirada, iniciá sesión de nuevo" });
  }
}

export async function logout(req: Request, res: Response) {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }

  res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
  return res.status(204).send();
}