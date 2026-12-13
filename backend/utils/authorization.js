export function normalizeId(value) {
  if (value === null || value === undefined) return "";
  return value.toString();
}

export function isRoomParticipant(room, userId) {
  if (!room || !Array.isArray(room.participants)) return false;

  const normalizedUserId = normalizeId(userId);
  return room.participants.some(
    (participantId) => normalizeId(participantId) === normalizedUserId
  );
}

export function getOtherParticipantId(room, userId) {
  if (!isRoomParticipant(room, userId)) return null;

  const normalizedUserId = normalizeId(userId);
  const participant = room.participants.find(
    (participantId) => normalizeId(participantId) !== normalizedUserId
  );

  return participant ? normalizeId(participant) : null;
}

export function acceptedFriendshipQuery(userId, friendId) {
  return {
    status: "accepted",
    $or: [
      { requester: userId, recipient: friendId },
      { requester: friendId, recipient: userId },
    ],
  };
}
