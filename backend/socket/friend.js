import Friendship from "../model/friend.model.js";
import User from "../model/user.model.js";
import { normalizeId } from "../utils/authorization.js";

const noOp = () => {};

export default function registerFriendHandlers(
  io,
  socket,
  onlineUsers,
  { FriendshipModel = Friendship, UserModel = User } = {}
) {
  const userId = normalizeId(socket.userId);

  socket.on("send-friend-request", async ({ recipientId } = {}, acknowledge = noOp) => {
    try {
      const normalizedRecipientId = normalizeId(recipientId);
      if (!normalizedRecipientId || normalizedRecipientId === userId) {
        return acknowledge({ ok: false, error: "Invalid recipient" });
      }

      const [recipient, existing] = await Promise.all([
        UserModel.findById(normalizedRecipientId).select("_id"),
        FriendshipModel.findOne({
          $or: [
            { requester: userId, recipient: normalizedRecipientId },
            { requester: normalizedRecipientId, recipient: userId },
          ],
        }),
      ]);

      if (!recipient || existing) {
        return acknowledge({ ok: false, error: "Friend request is not allowed" });
      }

      const request = await FriendshipModel.create({
        requester: userId,
        recipient: normalizedRecipientId,
        status: "pending",
      });

      const recipientSocket = onlineUsers.get(normalizedRecipientId);
      if (recipientSocket) {
        io.to(recipientSocket).emit("friend-request-received", {
          requestId: request._id,
          requesterId: userId,
        });
      }

      return acknowledge({ ok: true, requestId: request._id });
    } catch (error) {
      console.error("Socket friend request error:", error);
      return acknowledge({ ok: false, error: "Unable to send friend request" });
    }
  });

  socket.on("accept-friend-request", async ({ requestId } = {}, acknowledge = noOp) => {
    try {
      const friendship = requestId
        ? await FriendshipModel.findOneAndUpdate(
            { _id: requestId, recipient: userId, status: "pending" },
            { status: "accepted" },
            { new: true, runValidators: true }
          )
        : null;

      if (!friendship) {
        return acknowledge({ ok: false, error: "Friend request not found or access denied" });
      }

      const requesterId = normalizeId(friendship.requester);
      const recipientId = normalizeId(friendship.recipient);

      const requesterSocket = onlineUsers.get(requesterId);
      if (requesterSocket) {
        io.to(requesterSocket).emit("friend-request-accepted", {
          friendId: recipientId,
        });
      }

      socket.emit("friend-added", { friendId: requesterId });
      return acknowledge({ ok: true });
    } catch (error) {
      console.error("Socket accept friend request error:", error);
      return acknowledge({ ok: false, error: "Unable to accept friend request" });
    }
  });
}
