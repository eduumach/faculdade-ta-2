# Game Arena

A modern real-time multiplayer game built with Node.js, Socket.IO, and HTML5 Canvas.

## Features

- **Real-time multiplayer gameplay** - Up to multiple players simultaneously
- **Smooth 60 FPS movement** - Fluid character controls with collision detection
- **Collectible items system** - Score points by collecting golden items
- **Live leaderboard** - Real-time ranking system
- **Modern UI design** - Professional glassmorphism interface
- **Player customization** - Choose your name and color
- **Responsive design** - Works on desktop, tablet, and mobile

## Technology Stack

- **Backend**: Node.js with Express.js
- **Real-time Communication**: Socket.IO
- **Frontend**: Vanilla JavaScript with HTML5 Canvas
- **Styling**: Modern CSS with animations and transitions

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

## Installation

1. Clone the repository:
```bash
git clone https://github.com/eduumach/faculdade-ta-2.git
cd faculdade-ta-2
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
node server.js
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## How to Play

1. **Join the Game**: Enter your name and choose a color
2. **Movement**: Use arrow keys to move your character
3. **Collect Items**: Move over golden items to score points
4. **Compete**: Try to get the highest score on the leaderboard

### Controls

- ⬅️ **Left Arrow**: Move left
- ➡️ **Right Arrow**: Move right
- ⬆️ **Up Arrow**: Move up
- ⬇️ **Down Arrow**: Move down

## Game Mechanics

### Collision System
- Players cannot move outside the game boundaries
- Players cannot overlap with each other
- Smooth collision detection prevents getting stuck

### Scoring System
- Collect golden items to earn **10 points** each
- Items respawn automatically after being collected
- Real-time leaderboard updates instantly

### Networking
- Optimized network updates for smooth gameplay
- Delta compression for efficient data transmission
- Automatic reconnection handling

## Project Structure

```
faculdade-ta-2/
├── server.js              # Game server and Socket.IO logic
├── package.json           # Dependencies and scripts
├── public/
│   ├── index.html         # Main game interface
│   ├── client.js          # Client-side game logic
│   └── ...
└── README.md             # This file
```

## API Events

### Client to Server
- `setPlayerName` - Set player name
- `setPlayerColor` - Set player color
- `keyUpdate` - Send movement keys state
- `move` - Single movement command (fallback)

### Server to Client
- `currentPlayers` - Initial player state
- `currentItems` - Initial items state
- `newPlayer` - New player joined
- `playerMoved` - Player position update
- `playersUpdate` - Batch position updates
- `playerDisconnected` - Player left
- `newItem` - New item spawned
- `itemCollected` - Item was collected

## Configuration

Game settings can be modified in `server.js`:

```javascript
const GAME_CONFIG = {
    CANVAS_WIDTH: 600,
    CANVAS_HEIGHT: 400,
    PLAYER_SIZE: 30,
    SPEED: 3,
    ITEM_SIZE: 15,
    UPDATE_RATE: 1000 / 60
};
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Author

**Eduardo M. Rezende**
- GitHub: [@eduumach](https://github.com/eduumach)

## Acknowledgments

- Built as part of university coursework
- Inspired by modern web game development practices
- Uses contemporary UI design principles