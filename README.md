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

## Deploy to Railway

Railway is the recommended platform for this WebSocket application.

1. **Go to [railway.app](https://railway.app)**
2. **Sign up/Login** (free account)
3. **Click "Start a New Project"**
4. **Select "Deploy from GitHub repo"**
5. **Connect your GitHub** and select your repository
6. **Railway auto-detects Node.js** and deploys automatically

Your app will be live at `https://yourapp.up.railway.app`

## Testing with Multiple Users

1. **Same computer**: Open multiple browser tabs to the same URL
2. **Different computers**: Share the Railway URL with others
3. **Private rooms**: Add `?room=roomname` to the URL for specific rooms
   - Example: `https://yourapp.up.railway.app?room=team-meeting`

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

## Browser Compatibility

Tested and working on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+