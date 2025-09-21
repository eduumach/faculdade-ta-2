const socket = io();
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let players = {};
let gameItems = [];
let gameStarted = false;
let selectedColor = '#FF6B6B';

let keys = { left: false, right: false, up: false, down: false };
let animationFrame;

const setupScreen = document.getElementById('setupScreen');
const gameContainer = document.getElementById('gameContainer');
const playerNameInput = document.getElementById('playerName');
const joinGameBtn = document.getElementById('joinGame');
const scoreList = document.getElementById('scoreList');
const notificationList = document.getElementById('notificationList');
document.querySelectorAll('.color-option').forEach(option => {
    option.addEventListener('click', () => {
        document.querySelector('.color-option.selected').classList.remove('selected');
        option.classList.add('selected');
        selectedColor = option.dataset.color;
    });
});

joinGameBtn.addEventListener('click', () => {
    const playerName = playerNameInput.value.trim();
    if (playerName) {
        socket.emit('setPlayerName', playerName);
        socket.emit('setPlayerColor', selectedColor);
        setupScreen.style.display = 'none';
        gameContainer.style.display = 'flex';
        gameStarted = true;
        startGameLoop();
    } else {
        alert('Por favor, digite seu nome!');
    }
});

playerNameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        joinGameBtn.click();
    }
});
socket.on('currentPlayers', (serverPlayers) => {
    players = serverPlayers;
    if (gameStarted) {
        render();
        updateScoreboard();
    }
});

socket.on('currentItems', (items) => {
    gameItems = items;
    if (gameStarted) render();
});

socket.on('newPlayer', (player) => {
    players[player.id] = player;
    if (gameStarted) {
        render();
        updateScoreboard();
        addNotification(`${player.name} entrou no jogo!`, 'join');
    }
});

socket.on('playerMoved', (data) => {
    if(players[data.id]){
        players[data.id].x = data.x;
        players[data.id].y = data.y;
        if (gameStarted) render();
    }
});

socket.on('playersUpdate', (playerPositions) => {
    for (let playerId in playerPositions) {
        if (players[playerId]) {
            players[playerId].x = playerPositions[playerId].x;
            players[playerId].y = playerPositions[playerId].y;
        }
    }
    if (gameStarted) render();
});

socket.on('playerDisconnected', (data) => {
    if (players[data.id]) {
        addNotification(`${data.name} saiu do jogo!`, 'leave');
        delete players[data.id];
        if (gameStarted) {
            render();
            updateScoreboard();
        }
    }
});

socket.on('playerNameChanged', (data) => {
    if (players[data.id]) {
        players[data.id].name = data.name;
        if (gameStarted) {
            render();
            updateScoreboard();
        }
    }
});

socket.on('playerColorChanged', (data) => {
    if (players[data.id]) {
        players[data.id].color = data.color;
        if (gameStarted) render();
    }
});

socket.on('newItem', (item) => {
    gameItems.push(item);
    if (gameStarted) render();
});

socket.on('itemCollected', (data) => {
    gameItems = gameItems.filter(item => item.id !== data.itemId);
    if (players[data.playerId]) {
        players[data.playerId].score = data.score;
        addNotification(`${data.playerName} coletou um item! (+10 pontos)`, 'score');
        if (gameStarted) {
            render();
            updateScoreboard();
        }
    }
});

document.addEventListener('keydown', (event) => {
    if (!gameStarted) return;

    let keyChanged = false;
    if (event.key === 'ArrowLeft' && !keys.left) {
        keys.left = true;
        keyChanged = true;
    }
    if (event.key === 'ArrowRight' && !keys.right) {
        keys.right = true;
        keyChanged = true;
    }
    if (event.key === 'ArrowUp' && !keys.up) {
        keys.up = true;
        keyChanged = true;
    }
    if (event.key === 'ArrowDown' && !keys.down) {
        keys.down = true;
        keyChanged = true;
    }

    if (event.key === 'ArrowLeft') socket.emit('move', 'left');
    if (event.key === 'ArrowRight') socket.emit('move', 'right');
    if (event.key === 'ArrowUp') socket.emit('move', 'up');
    if (event.key === 'ArrowDown') socket.emit('move', 'down');

    if (keyChanged) {
        socket.emit('keyUpdate', keys);
    }
});

document.addEventListener('keyup', (event) => {
    if (!gameStarted) return;

    let keyChanged = false;
    if (event.key === 'ArrowLeft' && keys.left) {
        keys.left = false;
        keyChanged = true;
    }
    if (event.key === 'ArrowRight' && keys.right) {
        keys.right = false;
        keyChanged = true;
    }
    if (event.key === 'ArrowUp' && keys.up) {
        keys.up = false;
        keyChanged = true;
    }
    if (event.key === 'ArrowDown' && keys.down) {
        keys.down = false;
        keyChanged = true;
    }

    if (keyChanged) {
        socket.emit('keyUpdate', keys);
    }
});

function render(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#f5f5f5';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 40) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }

    gameItems.forEach(item => {
        ctx.shadowColor = item.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.x + 7.5, item.y + 7.5, 7.5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;
    });

    Object.values(players).forEach((player) => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(player.x + 2, player.y + 2, 30, 30);

        ctx.fillStyle = player.color;
        ctx.fillRect(player.x, player.y, 30, 30);

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(player.x, player.y, 30, 30);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(player.x - 10, player.y - 20, 50, 15);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(player.name, player.x + 15, player.y - 9);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(player.x - 5, player.y + 35, 40, 12);

        ctx.fillStyle = '#FFD700';
        ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(`${player.score}pts`, player.x + 15, player.y + 44);
    });
}

function startGameLoop() {
    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
    }

    function gameLoop() {
        render();
        animationFrame = requestAnimationFrame(gameLoop);
    }

    gameLoop();
}

function updateScoreboard() {
    const sortedPlayers = Object.values(players)
        .sort((a, b) => b.score - a.score);

    scoreList.innerHTML = sortedPlayers
        .map((player, index) =>
            `<div class="score-item">
                <span class="score-rank">${index + 1}</span>
                <span class="score-name">${player.name}</span>
                <span class="score-points">${player.score}pts</span>
            </div>`
        ).join('');
}

function addNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.style.borderLeft = type === 'join' ? '3px solid #4CAF50' :
                                   type === 'leave' ? '3px solid #f44336' :
                                   type === 'score' ? '3px solid #FFD700' :
                                   '3px solid #2196F3';

    const timestamp = new Date().toLocaleTimeString();
    notification.innerHTML = `<small>${timestamp}</small><br>${message}`;

    notificationList.insertBefore(notification, notificationList.firstChild);

    // Keep only last 20 notifications
    while (notificationList.children.length > 20) {
        notificationList.removeChild(notificationList.lastChild);
    }
}