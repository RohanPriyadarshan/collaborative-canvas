class CollaborativeDrawingApp {
  constructor() {
    this.drawingCanvas = null;
    this.socketManager = null;
    
    this.initializeApp();
  }

  initializeApp() {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setup());
    } else {
      this.setup();
    }
  }

  setup() {
    // Initialize canvas
    const canvasElement = document.getElementById('drawing-canvas');
    this.drawingCanvas = new DrawingCanvas(canvasElement);
    
    // Make canvas globally accessible for socket manager
    window.drawingCanvas = this.drawingCanvas;
    
    // Initialize socket manager
    this.socketManager = new SocketManager();
    window.socketManager = this.socketManager;
    
    // Set up event handlers
    this.setupSocketEvents();
    this.setupUIEvents();
    
    // Connect to server
    this.socketManager.connect();
  }

  setupSocketEvents() {
    this.socketManager.onStrokeAdded = (stroke) => {
      this.drawingCanvas.addStroke(stroke);
    };

    this.socketManager.onUndoPerformed = (undoData) => {
      if (undoData.action.type === 'add') {
        this.drawingCanvas.removeStroke(undoData.action.stroke.id);
      }
    };

    this.socketManager.onRedoPerformed = (redoData) => {
      if (redoData.action.type === 'add') {
        this.drawingCanvas.addStroke(redoData.action.stroke);
      }
    };

    this.socketManager.onConnectionStatusChanged = (status) => {
      console.log('Connection status changed:', status);
    };
  }

  setupUIEvents() {
    // Tool selection
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        // Remove active class from all tool buttons
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        
        // Add active class to clicked button
        e.target.classList.add('active');
        
        // Set tool
        const tool = e.target.dataset.tool;
        this.drawingCanvas.setTool(tool);
      });
    });

    // Color picker
    const colorPicker = document.getElementById('color-picker');
    colorPicker.addEventListener('change', (e) => {
      this.drawingCanvas.setColor(e.target.value);
    });

    // Stroke width
    const strokeWidth = document.getElementById('stroke-width');
    const widthDisplay = document.getElementById('width-display');
    
    strokeWidth.addEventListener('input', (e) => {
      const width = parseInt(e.target.value);
      this.drawingCanvas.setStrokeWidth(width);
      widthDisplay.textContent = width;
    });

    // Undo/Redo buttons
    document.getElementById('undo-btn').addEventListener('click', () => {
      this.socketManager.emitUndo();
    });

    document.getElementById('redo-btn').addEventListener('click', () => {
      this.socketManager.emitRedo();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'z':
            e.preventDefault();
            if (e.shiftKey) {
              this.socketManager.emitRedo();
            } else {
              this.socketManager.emitUndo();
            }
            break;
          case 'y':
            e.preventDefault();
            this.socketManager.emitRedo();
            break;
        }
      }
      
      // Tool shortcuts
      switch (e.key) {
        case 'b':
          this.selectTool('brush');
          break;
        case 'e':
          this.selectTool('eraser');
          break;
      }
    });

    // Prevent context menu on canvas
    document.getElementById('drawing-canvas').addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    // Handle window beforeunload
    window.addEventListener('beforeunload', () => {
      if (this.socketManager.socket) {
        this.socketManager.socket.disconnect();
      }
    });
  }

  selectTool(toolName) {
    // Update UI
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === toolName);
    });
    
    // Update canvas
    this.drawingCanvas.setTool(toolName);
  }
}

// Initialize the application
new CollaborativeDrawingApp();