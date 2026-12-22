"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createSignedState,
  readCookie,
  verifySignedState,
} = require("../oauth-state");

test("signed OAuth state validates only for its matching cookie", () => {
  const secret = "a sufficiently long test secret for oauth state";
  const state = createSignedState(secret);

  assert.equal(verifySignedState(state, state, secret), true);
  assert.equal(verifySignedState(state, `${state}x`, secret), false);
  assert.equal(verifySignedState(state, state, "a different state secret"), false);
  assert.equal(verifySignedState(`${state}x`, state, secret), false);
});

test("cookie parser returns the named cookie without confusing prefixes", () => {
  assert.equal(
    readCookie("other=value; tiktok_oauth_state=state-value; tiktok=wrong", "tiktok_oauth_state"),
    "state-value",
  );
  assert.equal(readCookie("tiktok=wrong", "tiktok_oauth_state"), "");
  assert.equal(readCookie(undefined, "tiktok_oauth_state"), "");
});
