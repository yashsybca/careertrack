import jwt from "jsonwebtoken";
import { getJwtSecret, jwtOptions } from "../config/auth.js";

export function requireAuth(request, response, next) {
  const authorization = request.get("authorization") ?? "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return response.status(401).json({ error: "Authentication is required." });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), jwtOptions);

    if (typeof payload === "string" || typeof payload.sub !== "string") {
      return response.status(401).json({ error: "Invalid or expired token." });
    }

    request.user = { id: payload.sub };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return response.status(401).json({ error: "Invalid or expired token." });
    }

    return next(error);
  }
}
