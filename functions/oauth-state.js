"use strict";

const { createHmac, randomBytes, timingSafeEqual } = require("node:crypto");

function createSignedState(secret) {
  const nonce = randomBytes(32).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(nonce)
    .digest("base64url");
  return `${nonce}.${signature}`;
}

function verifySignedState(state, cookie, secret) {
  if (typeof state !== "string" || state !== cookie) return false;
  const parts = state.split(".");
  if (parts.length !== 2) return false;

  const [nonce, signature] = parts;
  const expected = createHmac("sha256", secret).update(nonce).digest();
  const supplied = Buffer.from(signature, "base64url");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function readCookie(header, name) {
  if (typeof header !== "string") return "";
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return "";
}

module.exports = { createSignedState, readCookie, verifySignedState };
