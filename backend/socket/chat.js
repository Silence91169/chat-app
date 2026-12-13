import Room from "../model/rooms.model.js";
import Message from "../model/messages.model.js";
import Friendship from "../model/friend.model.js";
import {
  acceptedFriendshipQuery,
  getOtherParticipantId,
  isRoomParticipant,
  normalizeId,
} from "../utils/authorization.js";

const noOp = () => {};
const MAX_MESSAGE_LENGTH = 5_000;

export default function registerChatHandlers(
  io,
  socket,
  { RoomModel = Room, MessageModel = Message, FriendshipModel = Friendship } = {}
) {
  const userId = normalizeId(socket.userId);

  socket.on("join-room", async ({ roomId } = {}, acknowledge = noOp) => {
    try {
      const room = roomId ? await RoomModel.findById(roomId) : null;
      if (!isRoomParticipant(room, userId)) {
        return acknowledge({ ok: false, error: "Room not found or access denied" });
      }

      await socket.join(roomId);
      return acknowledge({ ok: true });
    } catch (error) {
      console.error("Socket join room error:", error);
      return acknowledge({ ok: false, error: "Unable to join room" });
    }
  });

  socket.on("send-message", async ({ roomId, text } = {}, acknowledge = noOp) => {
    try {
      const normalizedText = typeof text === "string" ? text.trim() : "";
      if (!roomId || !normalizedText || normalizedText.length > MAX_MESSAGE_LENGTH) {
        return acknowledge({ ok: false, error: "Invalid message" });
      }

      const room = await RoomModel.findById(roomId);
      const receiverId = getOtherParticipantId(room, userId);
      if (!receiverId) {
        return acknowledge({ ok: false, error: "Room not found or access denied" });
      }

      const friendship = await FriendshipModel.findOne(
        acceptedFriendshipQuery(userId, receiverId)
      );
      if (!friendship) {
        return acknowledge({ ok: false, error: "Messaging is not allowed" });
      }

      const message = await MessageModel.create({
        roomId,
        text: normalizedText,
        sender: userId,
        readBy: [userId],
      });

      const unreadCountUpdate = {};
      room.participants.forEach((participantId) => {
        const participantIdString = normalizeId(participantId);
        if (participantIdString !== userId) {
          const currentCount = room.unreadCount?.get?.(participantIdString) || 0;
          unreadCountUpdate[`unreadCount.${participantIdString}`] = currentCount + 1;
        }
      });

      await RoomModel.findByIdAndUpdate(roomId, {
        lastMessage: {
          text: normalizedText,
          sender: userId,
          createdAt: message.createdAt,
        },
        ...unreadCountUpdate,
      });

      io.to(roomId).emit("receive-message", message);
      return acknowledge({ ok: true, messageId: message._id });
    } catch (error) {
      console.error("Socket send message error:", error);
      return acknowledge({ ok: false, error: "Unable to send message" });
    }
  });

}
