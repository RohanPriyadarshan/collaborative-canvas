class SocketManager {
  constructor() {
    this.socket = null;
    this.roomId = null;
    this.currentUser = null;
    this.users = new Map();
    this.cursors = new Map();
    this.isConnected = false;
    
    this.onStrokeAdded = null;
    this.onUndoPerformed = null;
    this.onRedoPerformed = null;
    this.onUsersUpdated = null;
    this.onConnectionStatusChanged = null;
  }

  connect() {
    this.socket = io();
    
    this.socket.on('connect', () => {
      this.isConnected = true;
      this.updateConnectionStatus('connected');
      console.log('Connected to server');
      
      // Auto-join a default room or get room from URL
      this.roomId = this.getRoomFromURL() || 'default-room';
      this.joinRoom(this.roomId);
    });

    this.socket.on('disconnect', () => {
      this.isConnected = false;
      this.updateConnectionStatus('disconnected');
      console.log('Disconnected from server');
    });

    this.socket.on('room-joined', (data) => {
      this.currentUser = data.user;
      this.users.clear();
      
      data.users.forEach(user => {
        this.users.set(user.id, user);
      });
      
      // Load initial drawing state
      if (this.onStrokeAdded && data.drawingState.strokes) {
        window.drawingCanvas.loadStrokes(data.drawingState.strokes);
      }
      
      this.updateUndoRedoButtons(data.drawingState.canUndo, data.drawingState.canRedo);
      this.updateUsers();
      
      console.log('Joined room:', this.roomId);
    });

    this.socket.on('user-joined', (user) => {
      this.users.set(user.id, user);
      this.updateUsers();
      console.log('User joined:', user.id);
    });

    this.socket.on('user-left', (data) => {
      this.users.delete(data.userId);
      this.removeCursor(data.userId);
      this.updateUsers();
      console.log('User left:', data.userId);
    });

    this.socket.on('stroke-added', (data) => {
      if (this.onStrokeAdded) {
        this.onStrokeAdded(data.stroke);
      }
      this.updateUndoRedoButtons(data.canUndo, data.canRedo);
    });

    this.socket.on('undo-performed', (data) => {
      if (this.onUndoPerformed) {
        this.onUndoPerformed(data);
      }
      this.updateUndoRedoButtons(data.canUndo, data.canRedo);
    });

    this.socket.on('redo-performed', (data) => {
      if (this.onRedoPerformed) {
        this.onRedoPerformed(data);
      }
      this.updateUndoRedoButtons(data.canUndo, data.canRedo);
    });

    this.socket.on('user-cursor', (data) => {
      this.updateUserCursor(data.userId, data.cursor);
    });

    this.socket.on('user-drawing-state', (data) => {
      this.updateUserDrawingState(data.userId, data.isDrawing);
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
      this.updateConnectionStatus('error');
    });
  }

  getRoomFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('room');
  }

  joinRoom(roomId) {
    if (this.socket && this.isConnected) {
      this.roomId = roomId;
      this.socket.emit('join-room', roomId);
      
      // Update URL without reload
      const url = new URL(window.location);
      url.searchParams.set('room', roomId);
      window.history.replaceState({}, '', url);
      
      // Update UI
      document.getElementById('room-id').textContent = roomId;
    }
  }

  emitStroke(stroke) {
    if (this.socket && this.isConnected && this.roomId) {
      this.socket.emit('draw-stroke', {
        roomId: this.roomId,
        stroke: stroke
      });
    }
  }

  emitCursorMove(cursor) {
    if (this.socket && this.isConnected && this.roomId) {
      // Throttle cursor updates to avoid overwhelming the server
      if (!this.cursorThrottle) {
        this.cursorThrottle = true;
        setTimeout(() => {
          this.socket.emit('cursor-move', {
            roomId: this.roomId,
            cursor: cursor
          });
          this.cursorThrottle = false;
        }, 16); // ~60fps
      }
    }
  }

  emitDrawingState(isDrawing) {
    if (this.socket && this.isConnected && this.roomId) {
      this.socket.emit('drawing-state', {
        roomId: this.roomId,
        isDrawing: isDrawing
      });
    }
  }

  emitUndo() {
    if (this.socket && this.isConnected && this.roomId) {
      this.socket.emit('undo', { roomId: this.roomId });
    }
  }

  emitRedo() {
    if (this.socket && this.isConnected && this.roomId) {
      this.socket.emit('redo', { roomId: this.roomId });
    }
  }

  updateUserCursor(userId, cursor) {
    if (userId === this.socket.id) return; // Don't show own cursor
    
    this.cursors.set(userId, cursor);
    this.renderCursor(userId, cursor);
  }

  updateUserDrawingState(userId, isDrawing) {
    const user = this.users.get(userId);
    if (user) {
      user.isDrawing = isDrawing;
      this.updateCursorAppearance(userId, isDrawing);
    }
  }

  renderCursor(userId, cursor) {
    const overlay = document.getElementById('cursors-overlay');
    let cursorElement = document.getElementById(`cursor-${userId}`);
    
    if (!cursorElement) {
      cursorElement = document.createElement('div');
      cursorElement.id = `cursor-${userId}`;
      cursorElement.className = 'user-cursor';
      overlay.appendChild(cursorElement);
    }
    
    const user = this.users.get(userId);
    if (user) {
      cursorElement.style.backgroundColor = user.color;
      cursorElement.style.left = cursor.x + 'px';
      cursorElement.style.top = cursor.y + 'px';
      cursorElement.setAttribute('data-user', `User ${userId.slice(-4)}`);
    }
  }

  updateCursorAppearance(userId, isDrawing) {
    const cursorElement = document.getElementById(`cursor-${userId}`);
    if (cursorElement) {
      cursorElement.classList.toggle('drawing', isDrawing);
    }
  }

  removeCursor(userId) {
    const cursorElement = document.getElementById(`cursor-${userId}`);
    if (cursorElement) {
      cursorElement.remove();
    }
    this.cursors.delete(userId);
  }

  updateUsers() {
    const usersList = document.getElementById('users-list');
    usersList.innerHTML = '';
    
    this.users.forEach(user => {
      const userItem = document.createElement('div');
      userItem.className = 'user-item';
      
      const colorIndicator = document.createElement('div');
      colorIndicator.className = 'user-color';
      colorIndicator.style.backgroundColor = user.color;
      
      const userName = document.createElement('span');
      userName.textContent = user.id === this.socket.id ? 'You' : `User ${user.id.slice(-4)}`;
      
      userItem.appendChild(colorIndicator);
      userItem.appendChild(userName);
      usersList.appendChild(userItem);
    });
    
    if (this.onUsersUpdated) {
      this.onUsersUpdated(Array.from(this.users.values()));
    }
  }

  updateConnectionStatus(status) {
    const statusElement = document.getElementById('connection-status');
    statusElement.className = `status-indicator ${status}`;
    
    switch (status) {
      case 'connected':
        statusElement.textContent = 'Connected';
        break;
      case 'disconnected':
        statusElement.textContent = 'Disconnected';
        break;
      case 'connecting':
        statusElement.textContent = 'Connecting...';
        break;
      case 'error':
        statusElement.textContent = 'Connection Error';
        break;
    }
    
    if (this.onConnectionStatusChanged) {
      this.onConnectionStatusChanged(status);
    }
  }

  updateUndoRedoButtons(canUndo, canRedo) {
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');
    
    if (undoBtn) undoBtn.disabled = !canUndo;
    if (redoBtn) redoBtn.disabled = !canRedo;
  }
}