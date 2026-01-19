class DrawingState {
  constructor() {
    this.strokes = [];
    this.undoStack = [];
    this.redoStack = [];
    this.strokeIdCounter = 0;
  }

  addStroke(stroke) {
    const strokeWithId = {
      ...stroke,
      id: this.strokeIdCounter++,
      timestamp: Date.now()
    };
    
    this.strokes.push(strokeWithId);
    this.undoStack.push({
      type: 'add',
      stroke: strokeWithId
    });
    this.redoStack = []; // Clear redo stack when new action is performed
    
    return strokeWithId;
  }

  undo() {
    if (this.undoStack.length === 0) return null;
    
    const lastAction = this.undoStack.pop();
    this.redoStack.push(lastAction);
    
    if (lastAction.type === 'add') {
      // Remove the stroke from active strokes
      this.strokes = this.strokes.filter(s => s.id !== lastAction.stroke.id);
    }
    
    return {
      type: 'undo',
      action: lastAction,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0
    };
  }

  redo() {
    if (this.redoStack.length === 0) return null;
    
    const actionToRedo = this.redoStack.pop();
    this.undoStack.push(actionToRedo);
    
    if (actionToRedo.type === 'add') {
      // Re-add the stroke
      this.strokes.push(actionToRedo.stroke);
    }
    
    return {
      type: 'redo',
      action: actionToRedo,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0
    };
  }

  getFullState() {
    return {
      strokes: this.strokes,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0
    };
  }

  clear() {
    this.strokes = [];
    this.undoStack = [];
    this.redoStack = [];
    this.strokeIdCounter = 0;
  }
}

module.exports = DrawingState;