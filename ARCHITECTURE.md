# Architecture Documentation

## System Overview

The collaborative drawing canvas is built with a client-server architecture using WebSockets for real-time communication.

## Data Flow Diagram

```
┌─────────────────┐    WebSocket     ┌─────────────────┐
│   Client A      │◄────────────────►│   Server        │
│                 │                  │                 │
│ ┌─────────────┐ │                  │ ┌─────────────┐ │
│ │   Canvas    │ │                  │ │ Room Manager│ │
│ │   Drawing   │ │                  │ │             │ │
│ │   Engine    │ │                  │ │ Drawing     │ │
│ └─────────────┘ │                  │ │ State       │ │
│                 │                  │ └─────────────┘ │
│ ┌─────────────┐ │                  └─────────────────┘
│ │  Socket     │ │                           │
│ │  Manager    │ │                           │
│ └─────────────┘ │                           │
└─────────────────┘                           │
                                              │
┌─────────────────┐    WebSocket              │
│   Client B      │◄─────────────────────────┘
│                 │
│ ┌─────────────┐ │
│ │   Canvas    │ │
│ │   Drawing   │ │
│ │   Engine    │ │
│ └─────────────┘ │
│                 │
│ ┌─────────────┐ │
│ │  Socket     │ │
│ │  Manager    │ │
│ └─────────────┘ │
└─────────────────┘
```

## WebSocket Protocol

### Client → Server Events

| Event | Data | Description |
|-------|------|-------------|
| `join-room` | `roomId: string` | Join a drawing room |
| `draw-stroke` | `{roomId, stroke}` | Send completed stroke data |
| `cursor-move` | `{roomId, cursor}` | Send cursor position |
| `drawing-state` | `{roomId, isDrawing}` | Indicate drawing start/stop |
| `undo` | `{roomId}` | Request global undo |
| `redo` | `{roomId}` | Request global redo |

### Server → Client Events

| Event | Data | Description |
|-------|------|-------------|
| `room-joined` | `{user, drawingState, users}` | Confirmation of room join |
| `user-joined` | `user` | New user joined room |
| `user-left` | `{userId, users}` | User left room |
| `stroke-added` | `{stroke, canUndo, canRedo}` | New stroke from any user |
| `user-cursor` | `{userId, cursor}` | Other user's cursor position |
| `user-drawing-state` | `{userId, isDrawing}` | Other user's drawing state |
| `undo-performed` | `{type, action, canUndo, canRedo}` | Global undo result |
| `redo-performed` | `{type, action, canUndo, canRedo}` | Global redo result |

## Stroke Data Structure

```javascript
{
  id: number,           // Unique stroke identifier
  tool: 'brush'|'eraser', // Drawing tool used
  color: string,        // Hex color code
  strokeWidth: number,  // Stroke width in pixels
  points: [{x, y}],     // Array of coordinate points
  timestamp: number     // Creation timestamp
}
```

## Undo/Redo Strategy

### Global State Management
- **Shared History**: All users share the same undo/redo stack
- **Action-Based**: Each action (add stroke) is stored with full context
- **Deterministic**: Operations are applied in the same order across all clients

### Implementation Details
1. **Add Stroke**: Push to undo stack, clear redo stack
2. **Undo**: Pop from undo stack, push to redo stack, remove stroke from canvas
3. **Redo**: Pop from redo stack, push to undo stack, re-add stroke to canvas

### Conflict Resolution
- **Server Authority**: Server maintains the authoritative state
- **Immediate Feedback**: Client draws locally for responsiveness
- **Server Reconciliation**: Server broadcasts final state to all clients
- **No Rollback**: Once server confirms, client state is synchronized

## Performance Optimizations

### Canvas Rendering
- **Incremental Drawing**: Only redraw when necessary
- **Path Optimization**: Use efficient line drawing algorithms
- **Layer Management**: Separate stroke rendering from UI elements

### Network Efficiency
- **Cursor Throttling**: Limit cursor updates to ~60fps (16ms intervals)
- **Stroke Batching**: Send complete strokes, not individual points
- **Selective Updates**: Only send changes, not full state

### Memory Management
- **Stroke Cleanup**: Remove old strokes in large sessions (not implemented)
- **Event Debouncing**: Prevent excessive event firing
- **Canvas Reuse**: Reuse canvas context and avoid recreation

## Conflict Resolution Strategy

### Overlapping Strokes
- **Temporal Ordering**: Strokes are ordered by server timestamp
- **Composite Operations**: Use canvas composite modes for eraser tool
- **No Locking**: Allow simultaneous drawing without blocking

### Network Issues
- **Graceful Degradation**: Continue local drawing during disconnection
- **Reconnection Sync**: Resync state when connection is restored
- **Error Handling**: Display connection status and handle failures

### Race Conditions
- **Server Sequencing**: Server determines final order of operations
- **Client Prediction**: Immediate local feedback with server confirmation
- **State Reconciliation**: Clients accept server state as authoritative

## Component Architecture

### Client-Side Components

#### DrawingCanvas
- **Responsibility**: Canvas drawing operations and user input
- **Key Methods**: `startDrawing()`, `draw()`, `stopDrawing()`, `drawStroke()`
- **Performance**: Optimized mouse/touch event handling

#### SocketManager  
- **Responsibility**: WebSocket communication and state synchronization
- **Key Methods**: `emitStroke()`, `emitUndo()`, `updateUsers()`
- **Features**: Connection management, event throttling

#### CollaborativeDrawingApp
- **Responsibility**: Application initialization and UI coordination
- **Key Methods**: `setupSocketEvents()`, `setupUIEvents()`
- **Integration**: Connects canvas and socket components

### Server-Side Components

#### DrawingState
- **Responsibility**: Manage stroke history and undo/redo operations
- **Key Methods**: `addStroke()`, `undo()`, `redo()`
- **Data**: Maintains strokes array and action stacks

#### RoomManager
- **Responsibility**: Multi-room support and user management
- **Key Methods**: `joinRoom()`, `leaveRoom()`, `updateUserCursor()`
- **Features**: User color assignment, room cleanup

#### Server (Express + Socket.io)
- **Responsibility**: HTTP server and WebSocket event handling
- **Key Features**: Room-based broadcasting, error handling
- **Scalability**: Stateless design for horizontal scaling

## Security Considerations

### Input Validation
- Stroke data validation on server
- Room ID sanitization
- Rate limiting for drawing events

### Resource Protection
- Memory limits for stroke storage
- Connection limits per room
- Automatic cleanup of empty rooms

## Scalability Notes

### Current Limitations
- In-memory storage (not persistent)
- Single server instance
- No user authentication

### Future Improvements
- Redis for shared state across server instances
- Database persistence for drawing history
- User authentication and room permissions
- Horizontal scaling with load balancing