import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT } from "jose";
import { verifyIdentity } from "../controllers/social.js";

const {privateKey, publicKey} = await generateKeyPair("RS256");
const sign = (claims = {}) => new SignJWT({
  sub: "sample", email: "Test@example.invalid", email_verified: true,
  nonce: "challenge", iss: "https://accounts.google.com", aud: "test", ...claims,
}).setProtectedHeader({alg:"RS256"}).setIssuedAt().setExpirationTime("5m").sign(privateKey);
const verify = (token, provider = "google") => verifyIdentity(token, provider, "test", "challenge", publicKey);

test("Google and Apple identities stay separate for the same subject", async () => {
  assert.equal((await verify(await sign())).subject, "google:sample");
  const apple = await sign({iss:"https://appleid.apple.com",email_verified:"true"});
  assert.equal((await verify(apple, "apple")).subject, "apple:sample");
  await assert.rejects(verify(apple));
});
test("Reject unverified, unbound or misdirected provider claims", async () => {
  for (const claims of [{email_verified:false},{email_verified:"false"},{nonce:"other"},{aud:"other"},{iss:"other"},{sub:""}]) {
    await assert.rejects(verify(await sign(claims)));
  }
  const wrong = await generateKeyPair("RS256");
  await assert.rejects(verifyIdentity(await sign(), "google", "test", "challenge", wrong.publicKey));
});

test("Sign-up availability never exposes the sender or API key", async () => {
  const {beginSocial} = await import("../controllers/social.js");
  const env = process.env;
  try {
    process.env = {...env, GOOGLE_CLIENT_ID:"", APPLE_CLIENT_ID:"", BREVO_API_KEY:"fixture", EMAIL:""};
    const res = { set() {}, json(data) { return data; } };
    assert.deepEqual(await beginSocial({},res), {clients:{}, emailSignup:false});
    process.env.EMAIL = "sender@example.invalid";
    assert.deepEqual(await beginSocial({},res), {clients:{}, emailSignup:true});
  } finally {
    process.env = env;
  }
});
