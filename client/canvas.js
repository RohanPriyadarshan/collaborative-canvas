class DrawingCanvas {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.isDrawing = false;
    this.currentStroke = null;
    this.strokes = [];
    
    // Drawing settings
    this.tool = 'brush';
    this.color = '#000000';
    this.strokeWidth = 5;
    
    // Performance optimization
    this.lastPoint = null;
    this.strokeBuffer = [];
    
    this.setupCanvas();
    this.bindEvents();
  }

  setupCanvas() {
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());
    
    // Set canvas drawing properties
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
  }

  resizeCanvas() {
    const container = this.canvas.parentElement;
    const rect = container.getBoundingClientRect();
    
    // Store current canvas state
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
    
    // Restore canvas state
    this.ctx.putImageData(imageData, 0, 0);
    this.redrawCanvas();
  }

  bindEvents() {
    // Mouse events
    this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
    this.canvas.addEventListener('mousemove', (e) => this.draw(e));
    this.canvas.addEventListener('mouseup', () => this.stopDrawing());
    this.canvas.addEventListener('mouseout', () => this.stopDrawing());
    
    // Touch events for mobile
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
      });
      this.canvas.dispatchEvent(mouseEvent);
    });
    
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
      });
      this.canvas.dispatchEvent(mouseEvent);
    });
    
    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      const mouseEvent = new MouseEvent('mouseup', {});
      this.canvas.dispatchEvent(mouseEvent);
    });
  }

  getMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  startDrawing(e) {
    this.isDrawing = true;
    const pos = this.getMousePos(e);
    
    this.currentStroke = {
      tool: this.tool,
      color: this.color,
      strokeWidth: this.strokeWidth,
      points: [pos]
    };
    
    this.lastPoint = pos;
    this.strokeBuffer = [pos];
    
    // Notify socket about drawing state
    if (window.socketManager) {
      window.socketManager.emitDrawingState(true);
      window.socketManager.emitCursorMove(pos);
    }
  }

  draw(e) {
    const pos = this.getMousePos(e);
    
    // Always emit cursor position
    if (window.socketManager) {
      window.socketManager.emitCursorMove(pos);
    }
    
    if (!this.isDrawing || !this.currentStroke) return;
    
    // Add point to current stroke
    this.currentStroke.points.push(pos);
    this.strokeBuffer.push(pos);
    
    // Draw line segment for immediate feedback
    this.drawLineSegment(this.lastPoint, pos, this.currentStroke);
    this.lastPoint = pos;
  }

  stopDrawing() {
    if (!this.isDrawing || !this.currentStroke) return;
    
    this.isDrawing = false;
    
    // Emit the complete stroke
    if (window.socketManager && this.currentStroke.points.length > 0) {
      window.socketManager.emitStroke(this.currentStroke);
      window.socketManager.emitDrawingState(false);
    }
    
    this.currentStroke = null;
    this.lastPoint = null;
    this.strokeBuffer = [];
  }

  drawLineSegment(from, to, stroke) {
    this.ctx.save();
    
    if (stroke.tool === 'eraser') {
      this.ctx.globalCompositeOperation = 'destination-out';
    } else {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = stroke.color;
    }
    
    this.ctx.lineWidth = stroke.strokeWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(from.x, from.y);
    this.ctx.lineTo(to.x, to.y);
    this.ctx.stroke();
    
    this.ctx.restore();
  }

  drawStroke(stroke) {
    if (!stroke.points || stroke.points.length === 0) return;
    
    this.ctx.save();
    
    if (stroke.tool === 'eraser') {
      this.ctx.globalCompositeOperation = 'destination-out';
    } else {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = stroke.color;
    }
    
    this.ctx.lineWidth = stroke.strokeWidth;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    
    if (stroke.points.length === 1) {
      // Single point - draw a dot
      const point = stroke.points[0];
      this.ctx.beginPath();
      this.ctx.arc(point.x, point.y, stroke.strokeWidth / 2, 0, Math.PI * 2);
      this.ctx.fill();
    } else {
      // Multiple points - draw smooth path
      this.ctx.beginPath();
      this.ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      
      for (let i = 1; i < stroke.points.length; i++) {
        this.ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      
      this.ctx.stroke();
    }
    
    this.ctx.restore();
  }

  addStroke(stroke) {
    this.strokes.push(stroke);
    this.drawStroke(stroke);
  }

  removeStroke(strokeId) {
    this.strokes = this.strokes.filter(s => s.id !== strokeId);
    this.redrawCanvas();
  }

  redrawCanvas() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    for (const stroke of this.strokes) {
      this.drawStroke(stroke);
    }
  }

  setTool(tool) {
    this.tool = tool;
    this.canvas.style.cursor = tool === 'eraser' ? 'grab' : 'crosshair';
  }

  setColor(color) {
    this.color = color;
  }

  setStrokeWidth(width) {
    this.strokeWidth = width;
  }

  clear() {
    this.strokes = [];
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  loadStrokes(strokes) {
    this.strokes = strokes || [];
    this.redrawCanvas();
  }
}