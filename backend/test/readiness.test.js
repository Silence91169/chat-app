import assert from "node:assert/strict";
import test from "node:test";
import { readiness } from "../utils/readiness.js";

const keys = { ACCESS_TOKEN_SECRET: "access", REFRESH_TOKEN_SECRET: "refresh" };
test("chat requires the database and both signing keys", () => {
  assert.equal(readiness(keys, false).chat, false);
  assert.equal(readiness({ ...keys, ACCESS_TOKEN_SECRET: "" }, true).chat, false);
  assert.equal(readiness({ ...keys, REFRESH_TOKEN_SECRET: " " }, true).chat, false);
  assert.equal(readiness(keys, true).chat, true);
});
test("readiness exposes only flags and tracks optional integrations separately", () => {
  assert.deepEqual(readiness(keys, true), {chat:true, emailConfigured:false, avatarsConfigured:false});
  const env = { ...keys, EMAIL: "user@example.com", BREVO_API_KEY: "test",
    CLOUDINARY_CLOUD_NAME: "cloud", CLOUDINARY_API_KEY: "key", CLOUDINARY_API_SECRET: "secret" };
  assert.deepEqual(readiness(env, true), {chat:true, emailConfigured:true, avatarsConfigured:true});
});
