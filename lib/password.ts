import bcrypt from "bcryptjs";
import crypto from "crypto";

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

/**
 * Generates a temporary password like "A7B9K3P2" — 8 chars,
 * uppercase letters + digits, no ambiguous characters (0/O, 1/I).
 */
export function generateTempPassword(length = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

/**
 * Builds the student login email (surname.firstname@cvsu.edu.ph)
 * from a full name like "Juan Dela Cruz" -> "delacruz.juan@cvsu.edu.ph"
 * Assumes the LAST word in the name is the given/first name is NOT the case here —
 * see buildStudentEmail below for the actual "Firstname Middle Surname" convention.
 */
export function buildStudentEmail(fullName: string, domain = "cvsu.edu.ph") {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const firstName = parts[0];
  const surname = parts[parts.length - 1];
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
  return `${clean(surname)}.${clean(firstName)}@${domain}`;
}
