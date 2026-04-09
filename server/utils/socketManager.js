/**
 * In-memory socket registry.
 * Maps userId (string) → socketId (string).
 * This is sufficient for a single-server deployment.
 * For multi-instance, replace with Redis Adapter.
 */
const socketMap = new Map();

/**
 * Register a user's socket ID when they connect and authenticate.
 */
const registerSocket = (userId, socketId) => {
  socketMap.set(String(userId), socketId);
};

/**
 * Get the socket ID for a given user.
 */
const getSocketId = (userId) => {
  return socketMap.get(String(userId));
};

/**
 * Remove a user's socket entry on disconnect.
 */
const removeSocket = (userId) => {
  socketMap.delete(String(userId));
};

/**
 * Emit an event to a specific user by userId.
 * @param {import('socket.io').Server} io
 * @param {string} userId
 * @param {string} event
 * @param {object} payload
 */
const emitToUser = (io, userId, event, payload) => {
  const socketId = getSocketId(userId);
  if (socketId) {
    io.to(socketId).emit(event, payload);
    return true;
  }
  return false; // User offline
};

/**
 * Emit an event to multiple users.
 * @param {import('socket.io').Server} io
 * @param {string[]} userIds
 * @param {string} event
 * @param {object} payload
 */
const emitToMany = (io, userIds, event, payload) => {
  userIds.forEach((userId) => emitToUser(io, userId, event, payload));
};

module.exports = { registerSocket, getSocketId, removeSocket, emitToUser, emitToMany };
