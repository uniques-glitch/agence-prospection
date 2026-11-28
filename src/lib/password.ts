import bcrypt from "bcryptjs";

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export const MIN_PASSWORD_LENGTH = 10;

// Règle simple : 10 caractères au moins, et différent de l'adresse email.
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Le mot de passe doit avoir au moins ${MIN_PASSWORD_LENGTH} caractères.`;
  if (password.toLowerCase() === email.toLowerCase()) return "Le mot de passe ne doit pas être votre adresse email.";
  return null;
}
