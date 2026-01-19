# Collaborative Drawing Canvas

A real-time collaborative drawing application where multiple users can draw simultaneously on the same canvas with live synchronization.

## Features

- **Real-time drawing**: See other users drawing as they draw, not after they finish
- **Drawing tools**: Brush and eraser with customizable colors and stroke widths
- **Live cursors**: See other users' cursor positions in real-time
- **Global undo/redo**: Undo and redo operations affect the shared canvas state
- **User management**: See who's online with color-coded indicators
- **Conflict resolution**: Handles multiple users drawing in overlapping areas without flickering

## Setup Instructions

### Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the server**:
   ```bash
   npm start
   ```

3. **Open the application**:
   - Navigate to `http://localhost:3000` in your browser
   - The app will automatically connect and join a default room

### Deployment to Vercel

See deployment instructions below.

## Testing with Multiple Users

1. **Same computer**: Open multiple browser tabs/windows to `http://localhost:3000`
2. **Different computers**: Access `http://[your-ip]:3000` from other devices on the same network
3. **Specific rooms**: Add `?room=roomname` to the URL to join specific rooms
   - Example: `http://localhost:3000?room=team-meeting`

## Controls

- **Drawing**: Click and drag to draw
- **Tools**: Click Brush or Eraser buttons, or use keyboard shortcuts:
  - `B` - Brush tool
  - `E` - Eraser tool
- **Undo/Redo**: 
  - Click buttons or use keyboard shortcuts:
  - `Ctrl+Z` (or `Cmd+Z`) - Undo
  - `Ctrl+Shift+Z` or `Ctrl+Y` (or `Cmd+Shift+Z`) - Redo
- **Color**: Click the color picker to change brush color
- **Stroke Width**: Use the slider to adjust brush/eraser size

## Technical Features

- **Smooth drawing**: Uses HTML5 Canvas with optimized drawing operations
- **Real-time sync**: WebSocket-based communication with Socket.io
- **Performance**: Throttled cursor updates and efficient canvas rendering
- **Mobile support**: Touch events for mobile devices
- **Responsive**: Adapts to different screen sizes

## Known Limitations

- Canvas size is fixed to the viewport size
- No persistence - drawings are lost when all users leave the room
- No authentication - users are identified by session ID only
- Limited to 10 predefined user colors (cycles after 10 users)
- No drawing layers or advanced tools

## Time Spent

Approximately 4-5 hours of development time:
- Backend architecture and WebSocket handling: 1.5 hours
- Canvas drawing implementation: 1.5 hours  
- Real-time synchronization and conflict resolution: 1 hour
- UI/UX and responsive design: 1 hour
- Testing and bug fixes: 30 minutes

## Browser Compatibility

Tested and working on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for detailed technical documentation.