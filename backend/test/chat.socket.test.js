import test from "node:test";
import assert from "node:assert/strict";

import registerChatHandlers from "../socket/chat.js";

function createHarness(overrides = {}) {
  const handlers = new Map();
  const joinedRooms = [];
  const broadcasts = [];
  const socket = {
    userId: "user-1",
    on: (event, handler) => handlers.set(event, handler),
    join: async (roomId) => joinedRooms.push(roomId),
  };
  const io = {
    to: (roomId) => ({
      emit: (event, payload) => broadcasts.push({ roomId, event, payload }),
    }),
  };
  const room = {
    _id: "room-1",
    participants: ["user-1", "user-2"],
    unreadCount: new Map(),
  };
  const createdMessages = [];
  const updatedRooms = [];
  const models = {
    RoomModel: {
      findById: async () => room,
      findByIdAndUpdate: async (roomId, update) => updatedRooms.push({ roomId, update }),
    },
    MessageModel: {
      create: async (data) => {
        const message = { _id: "message-1", createdAt: new Date(), ...data };
        createdMessages.push(message);
        return message;
      },
    },
    FriendshipModel: { findOne: async () => ({ _id: "friendship-1" }) },
    ...overrides,
  };

  registerChatHandlers(io, socket, models);
  return { handlers, joinedRooms, broadcasts, createdMessages, updatedRooms };
}

async function invoke(handler, payload) {
  let result;
  await handler(payload, (response) => {
    result = response;
  });
  return result;
}

test("join-room rejects an authenticated non-participant", async () => {
  const harness = createHarness({
    RoomModel: {
      findById: async () => ({ participants: ["user-2", "user-3"] }),
    },
  });

  const response = await invoke(harness.handlers.get("join-room"), { roomId: "private-room" });

  assert.equal(response.ok, false);
  assert.deepEqual(harness.joinedRooms, []);
});

test("send-message rejects a non-participant before creating data", async () => {
  let createCalled = false;
  const harness = createHarness({
    RoomModel: {
      findById: async () => ({ participants: ["user-2", "user-3"] }),
    },
    MessageModel: {
      create: async () => {
        createCalled = true;
      },
    },
  });

  const response = await invoke(harness.handlers.get("send-message"), {
    roomId: "private-room",
    text: "unauthorized",
  });

  assert.equal(response.ok, false);
  assert.equal(createCalled, false);
  assert.deepEqual(harness.broadcasts, []);
});

test("send-message persists and broadcasts for an accepted friend", async () => {
  const harness = createHarness();

  const response = await invoke(harness.handlers.get("send-message"), {
    roomId: "room-1",
    text: "  hello  ",
  });

  assert.equal(response.ok, true);
  assert.equal(harness.createdMessages[0].text, "hello");
  assert.equal(harness.updatedRooms.length, 1);
  assert.equal(harness.broadcasts[0].roomId, "room-1");
  assert.equal(harness.broadcasts[0].event, "receive-message");
});

