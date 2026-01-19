const DrawingState = require('./drawing-state');

class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.userColors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
  }

  joinRoom(roomId, socket) {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, {
        drawingState: new DrawingState(),
        users: new Map(),
        colorIndex: 0
      });
    }

    const room = this.rooms.get(roomId);
    const userColor = this.userColors[room.colorIndex % this.userColors.length];
    room.colorIndex++;

    const user = {
      id: socket.id,
      color: userColor,
      cursor: { x: 0, y: 0 },
      isDrawing: false
    };

    room.users.set(socket.id, user);
    socket.join(roomId);

    return {
      user,
      drawingState: room.drawingState.getFullState(),
      users: Array.from(room.users.values())
    };
  }

  leaveRoom(roomId, socketId) {
    if (!this.rooms.has(roomId)) return null;

    const room = this.rooms.get(roomId);
    room.users.delete(socketId);

    // Clean up empty rooms
    if (room.users.size === 0) {
      this.rooms.delete(roomId);
      return null;
    }

    return Array.from(room.users.values());
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  updateUserCursor(roomId, socketId, cursor) {
    const room = this.rooms.get(roomId);
    if (!room || !room.users.has(socketId)) return null;

    const user = room.users.get(socketId);
    user.cursor = cursor;
    
    return user;
  }

  setUserDrawing(roomId, socketId, isDrawing) {
    const room = this.rooms.get(roomId);
    if (!room || !room.users.has(socketId)) return null;

    const user = room.users.get(socketId);
    user.isDrawing = isDrawing;
    
    return user;
  }
}

module.exports = RoomManager;