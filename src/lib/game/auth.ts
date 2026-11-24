import "server-only";
import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { PASSWORD_MAX_LEN } from "./limits";

const SCRYPT_PREFIX = "scrypt";
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const TOKEN_BYTES = 32;
const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
// Bytes at or above this would map onto the first characters more often than the rest.
const UNBIASED_BYTE_LIMIT = 256 - (256 % ID_ALPHABET.length);

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_BYTES, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

function passwordKey(password: string): string {
  return password.trim().toLowerCase();
}

function decodeBase64(text: string): Buffer | null {
  const bytes = Buffer.from(text, "base64");
  return bytes.toString("base64") === text ? bytes : null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(passwordKey(password), salt);
  return [SCRYPT_PREFIX, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const trimmed = password.trim();
  if (trimmed.length === 0 || trimmed.length > PASSWORD_MAX_LEN) return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== SCRYPT_PREFIX) return false;
  const salt = decodeBase64(parts[1]);
  const expected = decodeBase64(parts[2]);
  if (salt === null) return false;
  if (expected === null || expected.length !== KEY_BYTES) return false;
  const key = await deriveKey(passwordKey(password), salt);
  return timingSafeEqual(key, expected);
}

function newId(length: number): string {
  let id = "";
  const bytes = new Uint8Array(length * 2);
  while (id.length < length) {
    globalThis.crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte >= UNBIASED_BYTE_LIMIT) continue;
      id += ID_ALPHABET[byte % ID_ALPHABET.length];
      if (id.length === length) break;
    }
  }
  return id;
}

export function newRoomId(): string {
  return newId(10);
}

export function newPlayerId(): string {
  return newId(12);
}

export function newToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

function sha256(token: string): Buffer {
  return createHash("sha256").update(token).digest();
}

export function hashToken(token: string): string {
  return sha256(token).toString("hex");
}

export function verifyToken(token: string, tokenHash: string): boolean {
  const digest = sha256(token);
  const expected = Buffer.from(tokenHash, "hex");
  if (expected.length !== digest.length) return false;
  if (expected.toString("hex") !== tokenHash) return false;
  return timingSafeEqual(digest, expected);
}
