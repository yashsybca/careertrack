const JWT_ISSUER = "careertrack-api";
const JWT_AUDIENCE = "careertrack-client";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (
    !secret ||
    secret.startsWith("replace-") ||
    Buffer.byteLength(secret, "utf8") < 32
  ) {
    throw new Error(
      "Set JWT_SECRET in backend/.env to a random value of at least 32 characters.",
    );
  }

  return secret;
}

export const jwtOptions = {
  issuer: JWT_ISSUER,
  audience: JWT_AUDIENCE,
};
