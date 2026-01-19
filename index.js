const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');
const RoomManager = require('./server/rooms');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const roomManager = new RoomManager();

// Serve static files
app.use(express.static(path.join(__dirname, 'client')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/index.html'));
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', (roomId) => {
    try {
      const roomData = roomManager.joinRoom(roomId, socket);
      
      socket.emit('room-joined', {
        user: roomData.user,
        drawingState: roomData.drawingState,
        users: roomData.users
      });

      socket.to(roomId).emit('user-joined', roomData.user);
      
      console.log(`User ${socket.id} joined room ${roomId}`);
    } catch (error) {
      console.error('Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  socket.on('draw-stroke', (data) => {
    try {
      const { roomId, stroke } = data;
      const room = roomManager.getRoom(roomId);
      
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const strokeWithId = room.drawingState.addStroke(stroke);
      
      io.to(roomId).emit('stroke-added', {
        stroke: strokeWithId,
        canUndo: room.drawingState.undoStack.length > 0,
        canRedo: room.drawingState.redoStack.length > 0
      });
      
    } catch (error) {
      console.error('Error processing draw stroke:', error);
      socket.emit('error', { message: 'Failed to process stroke' });
    }
  });

  socket.on('cursor-move', (data) => {
    try {
      const { roomId, cursor } = data;
      const user = roomManager.updateUserCursor(roomId, socket.id, cursor);
      
      if (user) {
        socket.to(roomId).emit('user-cursor', {
          userId: socket.id,
          cursor: cursor
        });
      }
    } catch (error) {
      console.error('Error updating cursor:', error);
    }
  });

  socket.on('drawing-state', (data) => {
    try {
      const { roomId, isDrawing } = data;
      const user = roomManager.setUserDrawing(roomId, socket.id, isDrawing);
      
      if (user) {
        socket.to(roomId).emit('user-drawing-state', {
          userId: socket.id,
          isDrawing: isDrawing
        });
      }
    } catch (error) {
      console.error('Error updating drawing state:', error);
    }
  });

  socket.on('undo', (data) => {
    try {
      const { roomId } = data;
      const room = roomManager.getRoom(roomId);
      
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const undoResult = room.drawingState.undo();
      
      if (undoResult) {
        io.to(roomId).emit('undo-performed', undoResult);
      }
    } catch (error) {
      console.error('Error performing undo:', error);
      socket.emit('error', { message: 'Failed to undo' });
    }
  });

  socket.on('redo', (data) => {
    try {
      const { roomId } = data;
      const room = roomManager.getRoom(roomId);
      
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const redoResult = room.drawingState.redo();
      
      if (redoResult) {
        io.to(roomId).emit('redo-performed', redoResult);
      }
    } catch (error) {
      console.error('Error performing redo:', error);
      socket.emit('error', { message: 'Failed to redo' });
    }
  });

  socket.on('disconnect', () => {
    try {
      const rooms = Array.from(socket.rooms);
      
      rooms.forEach(roomId => {
        if (roomId !== socket.id) {
          const remainingUsers = roomManager.leaveRoom(roomId, socket.id);
          
          if (remainingUsers) {
            socket.to(roomId).emit('user-left', {
              userId: socket.id,
              users: remainingUsers
            });
          }
        }
      });
      
      console.log('User disconnected:', socket.id);
    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  if (process.env.NODE_ENV !== 'production') {
    console.log(`Open http://localhost:${PORT} to start drawing`);
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
  });
});

module.exports = server;