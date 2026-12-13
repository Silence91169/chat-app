import test from "node:test";
import assert from "node:assert/strict";

import registerFriendHandlers from "../socket/friend.js";

function createHarness(overrides = {}) {
  const handlers = new Map();
  const socketEvents = [];
  const broadcasts = [];
  const socket = {
    userId: "user-1",
    on: (event, handler) => handlers.set(event, handler),
    emit: (event, payload) => socketEvents.push({ event, payload }),
  };
  const io = {
    to: (socketId) => ({
      emit: (event, payload) => broadcasts.push({ socketId, event, payload }),
    }),
  };
  const models = {
    FriendshipModel: {
      findOne: async () => null,
      create: async (data) => ({ _id: "request-1", ...data }),
      findOneAndUpdate: async () => null,
    },
    UserModel: {
      findById: () => ({ select: async () => ({ _id: "user-2" }) }),
    },
    ...overrides,
  };

  registerFriendHandlers(io, socket, new Map([["user-2", "socket-2"]]), models);
  return { handlers, socketEvents, broadcasts };
}

async function invoke(handler, payload) {
  let result;
  await handler(payload, (response) => {
    result = response;
  });
  return result;
}

test("send-friend-request rejects self requests", async () => {
  const harness = createHarness();

  const response = await invoke(harness.handlers.get("send-friend-request"), {
    recipientId: "user-1",
  });

  assert.equal(response.ok, false);
  assert.deepEqual(harness.broadcasts, []);
});

test("accept-friend-request scopes the update to the authenticated recipient", async () => {
  let query;
  const harness = createHarness({
    FriendshipModel: {
      findOneAndUpdate: async (filter) => {
        query = filter;
        return null;
      },
    },
  });

  const response = await invoke(harness.handlers.get("accept-friend-request"), {
    requestId: "request-1",
  });

  assert.deepEqual(query, {
    _id: "request-1",
    recipient: "user-1",
    status: "pending",
  });
  assert.equal(response.ok, false);
  assert.deepEqual(harness.socketEvents, []);
  assert.deepEqual(harness.broadcasts, []);
});
