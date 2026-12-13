import test from "node:test";
import assert from "node:assert/strict";

import {
  acceptedFriendshipQuery,
  getOtherParticipantId,
  isRoomParticipant,
} from "../utils/authorization.js";
import { hashRefreshToken } from "../controllers/auth.controller.js";

test("room membership compares database identifiers by value", () => {
  const room = { participants: [{ toString: () => "user-1" }, "user-2"] };

  assert.equal(isRoomParticipant(room, "user-1"), true);
  assert.equal(isRoomParticipant(room, "user-3"), false);
  assert.equal(getOtherParticipantId(room, "user-1"), "user-2");
  assert.equal(getOtherParticipantId(room, "user-3"), null);
});

test("accepted friendship query permits either request direction", () => {
  assert.deepEqual(acceptedFriendshipQuery("user-1", "user-2"), {
    status: "accepted",
    $or: [
      { requester: "user-1", recipient: "user-2" },
      { requester: "user-2", recipient: "user-1" },
    ],
  });
});

test("refresh tokens are stored as deterministic one-way digests", () => {
  const token = "example-refresh-token";
  const digest = hashRefreshToken(token);

  assert.notEqual(digest, token);
  assert.equal(digest.length, 64);
  assert.equal(hashRefreshToken(token), digest);
  assert.notEqual(hashRefreshToken("different-token"), digest);
});
