import mongoose from "mongoose";
import cloudinary from "../config/cloudinary.js";
import User from "../model/user.model.js";
import Room from "../model/rooms.model.js";
import Message from "../model/messages.model.js";
import Friendship from "../model/friend.model.js";

// One-time removal of the two synthetic users from the December deployment test.
export async function removeSmokeFixtures() {
  const a = "6b2f78aaf8aebc90675d47e1";
  const b = "6b2f78aaf8aebc90675d47e2";
  const roomId = [a,b].join("_");
  const asset = "chatapp_avatars/ya7tsxbrbplg3nxbmrho";
  const users = [a,b].map((_id, i) => {
    const name = "qafec828041dcd" + (i ? "b" : "a");
    return { _id, name, email: name + "@example.invalid" };
  });
  if (mongoose.connection.name !== "chatapp") return;
  const owner = await User.findOne(users[0]).select("avatar");
  if (!owner?.avatar?.endsWith("/" + asset + ".png") || !await User.exists(users[1])) return;
  const result = await cloudinary.uploader.destroy(asset, { invalidate: true });
  console.log("Smoke fixture avatar removal", result.result);
  if (!["ok", "not found"].includes(result.result)) return;
  await mongoose.connection.transaction(async session => {
    const actions = [
      [Message, { _id: "6b2f78c4be8bb9f56ed8c267", roomId, sender: a, isUnsent: true }],
      [Room, { _id: roomId, participants: { $all: [a,b], $size: 2 } }],
      [Friendship, { requester: a, recipient: b, status: "accepted" }],
      [User, users[0]], [User, users[1]],
    ];
    for (const [Model, query] of actions) {
      const {deletedCount} = await Model.deleteOne(query, {session});
      if (deletedCount !== 1) throw Error("Fixture mismatch");
    }
  });
  console.log("Smoke fixture removal committed");
}
