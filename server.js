const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const GAME_CONFIG = {
    CANVAS_WIDTH: 600,
    CANVAS_HEIGHT: 400,
    PLAYER_SIZE: 30,
    SPEED: 3,
    ITEM_SIZE: 15,
    UPDATE_RATE: 1000 / 60
};

let players = {};
let gameItems = [];
let gameStats = {
    totalItemsCollected: 0
};

io.on('connection', (socket) => {
    console.log(`New player connected: ${socket.id}`);

    players[socket.id] = {
        x: 50,
        y: 50,
        color: getRandomColor(),
        name: `Player${Object.keys(players).length + 1}`,
        score: 0,
        keys: { left: false, right: false, up: false, down: false },
        lastUpdate: Date.now()
    };

    socket.emit('currentPlayers', players);
    socket.emit('currentItems', gameItems);

    socket.broadcast.emit('newPlayer', { id: socket.id, ...players[socket.id]});

    socket.on('keyUpdate', (keys) => {
        const player = players[socket.id];
        if(!player) return;

        player.keys = keys;
    });

    socket.on('move', (direction) => {
        const player = players[socket.id];
        if(!player) return;

        const oldX = player.x;
        const oldY = player.y;

        let newX = player.x;
        let newY = player.y;

        if (direction === 'left') newX -= GAME_CONFIG.SPEED;
        if (direction === 'right') newX += GAME_CONFIG.SPEED;
        if (direction === 'up') newY -= GAME_CONFIG.SPEED;
        if (direction === 'down') newY += GAME_CONFIG.SPEED;

        newX = Math.max(0, Math.min(newX, GAME_CONFIG.CANVAS_WIDTH - GAME_CONFIG.PLAYER_SIZE));
        newY = Math.max(0, Math.min(newY, GAME_CONFIG.CANVAS_HEIGHT - GAME_CONFIG.PLAYER_SIZE));

        let collision = false;
        for (let otherPlayerId in players) {
            if (otherPlayerId === socket.id) continue;
            const otherPlayer = players[otherPlayerId];

            if (checkPlayerCollision(newX, newY, otherPlayer.x, otherPlayer.y)) {
                collision = true;
                break;
            }
        }

        if (!collision && (newX !== oldX || newY !== oldY)) {
            player.x = newX;
            player.y = newY;

            checkItemCollision(socket.id, player);

            io.emit('playerMoved', { id: socket.id, x: player.x, y: player.y });
        }
    });

    socket.on('setPlayerName', (name) => {
        if (players[socket.id] && name && name.trim()) {
            players[socket.id].name = name.trim();
            io.emit('playerNameChanged', { id: socket.id, name: players[socket.id].name });
        }
    });

    socket.on('setPlayerColor', (color) => {
        if (players[socket.id] && color) {
            players[socket.id].color = color;
            io.emit('playerColorChanged', { id: socket.id, color: color });
        }
    });

    socket.on('disconnect', () => {
        const player = players[socket.id];
        if (player) {
            console.log(`Player left: ${player.name} (${socket.id})`);
            io.emit('playerDisconnected', { id: socket.id, name: player.name });
            delete players[socket.id];
        }
    });

});

function gameLoop() {
    const now = Date.now();
    let hasUpdates = false;

    for (let playerId in players) {
        const player = players[playerId];
        const keys = player.keys;

        if (!keys || (!keys.left && !keys.right && !keys.up && !keys.down)) {
            continue;
        }

        const oldX = player.x;
        const oldY = player.y;
        let newX = player.x;
        let newY = player.y;

        if (keys.left) newX -= GAME_CONFIG.SPEED;
        if (keys.right) newX += GAME_CONFIG.SPEED;
        if (keys.up) newY -= GAME_CONFIG.SPEED;
        if (keys.down) newY += GAME_CONFIG.SPEED;

        newX = Math.max(0, Math.min(newX, GAME_CONFIG.CANVAS_WIDTH - GAME_CONFIG.PLAYER_SIZE));
        newY = Math.max(0, Math.min(newY, GAME_CONFIG.CANVAS_HEIGHT - GAME_CONFIG.PLAYER_SIZE));

        let collision = false;
        for (let otherPlayerId in players) {
            if (otherPlayerId === playerId) continue;
            const otherPlayer = players[otherPlayerId];

            if (checkPlayerCollision(newX, newY, otherPlayer.x, otherPlayer.y)) {
                collision = true;
                break;
            }
        }

        if (!collision && (newX !== oldX || newY !== oldY)) {
            player.x = newX;
            player.y = newY;
            player.lastUpdate = now;

            checkItemCollision(playerId, player);

            hasUpdates = true;
        }
    }

    if (hasUpdates) {
        const playerPositions = {};
        for (let playerId in players) {
            playerPositions[playerId] = {
                x: players[playerId].x,
                y: players[playerId].y
            };
        }
        io.emit('playersUpdate', playerPositions);
    }
}

setInterval(gameLoop, GAME_CONFIG.UPDATE_RATE);

function getRandomColor(){
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++){
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
}

function checkPlayerCollision(x1, y1, x2, y2) {
    const size = GAME_CONFIG.PLAYER_SIZE;
    return x1 < x2 + size &&
           x1 + size > x2 &&
           y1 < y2 + size &&
           y1 + size > y2;
}

function checkItemCollision(playerId, player) {
    for (let i = gameItems.length - 1; i >= 0; i--) {
        const item = gameItems[i];
        const distance = Math.sqrt(
            Math.pow(player.x + GAME_CONFIG.PLAYER_SIZE/2 - item.x, 2) +
            Math.pow(player.y + GAME_CONFIG.PLAYER_SIZE/2 - item.y, 2)
        );

        if (distance < GAME_CONFIG.PLAYER_SIZE/2 + GAME_CONFIG.ITEM_SIZE/2) {
            gameItems.splice(i, 1);
            players[playerId].score += 10;
            gameStats.totalItemsCollected++;

            io.emit('itemCollected', {
                playerId: playerId,
                itemId: item.id,
                score: players[playerId].score,
                playerName: players[playerId].name
            });

            setTimeout(spawnRandomItem, 2000);
        }
    }
}

function spawnRandomItem() {
    const item = {
        id: Date.now() + Math.random(),
        x: Math.random() * (GAME_CONFIG.CANVAS_WIDTH - GAME_CONFIG.ITEM_SIZE),
        y: Math.random() * (GAME_CONFIG.CANVAS_HEIGHT - GAME_CONFIG.ITEM_SIZE),
        color: '#FFD700'
    };

    gameItems.push(item);
    io.emit('newItem', item);
}

function getLeaderboard() {
    return Object.values(players)
        .sort((a, b) => b.score - a.score)
        .slice(0, 10)
        .map(player => ({ name: player.name, score: player.score }));
}

function initializeGame() {
    for (let i = 0; i < 3; i++) {
        setTimeout(() => spawnRandomItem(), i * 1000);
    }
}

server.listen(3000, () => {
    console.log(`Server running on http://localhost:3000`);
    initializeGame();
});