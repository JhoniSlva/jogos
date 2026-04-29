// wormsGame.js
// GERADOR DE MAPA AVANÇADO (ESTILO WORMS REVOLUTION)
const W = 5000; // Mapa massivo para exploração
const H = 1500; // Mapa mais alto para cavernas profundas

module.exports = function(io) {
    function emitToGame(game, event, data){
  for (const id in io.sockets.sockets) {
    const s = io.sockets.sockets[id];
    if (s.game === game) {
      s.emit(event, data);
    }
  }
}

    // --- NOVO: Configurações de Armas e Inventário ---
const WEAPONS = {
    grenade: { id: 'grenade', damage: 35, explosionRadius: 150, fuseTime: 5000 },
    cluster: { id: 'cluster', damage: 25, explosionRadius: 150, fuseTime: 3000 },
    shrapnel_grenade: { id: 'shrapnel_grenade', damage: 35, explosionRadius: 150, fuseTime: 3000 },
    mini_shrapnel: { id: 'mini_shrapnel', damage: 20, explosionRadius: 100, fuseTime: 1500 },
    missile: { id: 'missile', damage: 45, explosionRadius: 180, speed: 10 },
    guided_missile: { 
    id: 'guided_missile',
    damage: 45,
    explosionRadius: 110,
    speed: 8,
    fuseTime: 7000
},
    airstrike: { id: 'airstrike', damage: 60, explosionRadius: 350 },
    dynamite: { 
    id: 'dynamite', 
    damage: 35, 
    explosionRadius: 150, 
    fuseTime: 5000 
},
mini_dynamite: {
    id: 'mini_dynamite',
    damage: 10,
    explosionRadius: 80,
    fuseTime: 800
},
water_bomb: {
    id: 'water_bomb',
    damage: 0,
    explosionRadius: 120,
    fuseTime: 2000
},
};
let waterZones = [];
let turnUsedWeapon = {}; // controla uso por turno
 const players = {};
    let hostId = null;
   let gameSettings = { turnTime: 30, wormsPerPlayer: 3 };
let currentTurnIndex = 0; // Índice do jogador atual no array de IDs
let turnTimer = null;
let gameActive = false;
let globalWormsMap = [];
let activeProjectiles = [];

clearInterval(turnTimer);
turnTimer = null;
turnUsedWeapon = {};
activeProjectiles = [];


function handleProjectile(data, playerId) {
    const playerIds = Object.keys(players);
    const currentPlayer = players[playerIds[currentTurnIndex]];

    if (!gameActive || !currentPlayer || playerId !== currentPlayer.id) return;


    // ❌ sem munição
    if (!players[playerId] || !players[playerId].inventory || players[playerId].inventory[data.weaponId] <= 0) {
        return;
    }

    // ✅ marca uso
const key = playerId + "_" + currentPlayer.activeWormIdx;

// ❌ já usou?
if (turnUsedWeapon[key]) return;

// ✅ marca uso
turnUsedWeapon[key] = true;

    // ✅ consome munição
    players[playerId].inventory[data.weaponId]--;
io.to(playerId).emit("inventoryUpdate", players[playerId].inventory);
let projectile;

if (data.weaponId === 'dynamite') {
    // 💣 spawn parado no chão
    projectile = {
        id: data.id,
        weaponId: 'dynamite',
        x: data.x,
        y: data.y,
        vx: 0,
        vy: 0,
        startTime: Date.now(),
        fuseTime: WEAPONS.dynamite.fuseTime,
        playerId: playerId,
        isStatic: true
    };
} else {
    projectile = {
        ...data,
        startTime: Date.now(),
        fuseTime: (WEAPONS[data.weaponId] || WEAPONS.grenade).fuseTime,
        playerId: playerId
    };
}

activeProjectiles.push(projectile);

emitToGame("worms","projectileThrown", projectile);

   if (data.weaponId !== 'missile' && data.weaponId !== 'guided_missile') {
      setTimeout(() => {
    processExplosion(projectile);

    activeProjectiles = activeProjectiles.filter(p => p.id !== projectile.id);

}, projectile.fuseTime);
    }
}
function processExplosion(projectile) {
    if (!gameActive || !projectile) return;

    // 🚫 EVITA EXPLOSÃO DUPLICADA
    if (projectile.exploded) return;
    projectile.exploded = true;
   const weapon = WEAPONS[projectile.weaponId] || WEAPONS.grenade;
    const { x, y } = projectile;
    const r = weapon.explosionRadius;

    // 1. Destruição lógica no mapa do servidor
    for (let iy = Math.floor(y-r); iy < y+r; iy++) {
        for (let ix = Math.floor(x-r); ix < x+r; ix++) {
            if (ix>=0 && ix<W && iy>=0 && iy<H && Math.sqrt((ix-x)**2+(iy-y)**2) < r)
                globalWormsMap[iy*W + ix] = 0;
        }
    }
// 💥 CALCULAR DANO NO SERVER (FIX PRINCIPAL)
for (const p of Object.values(players)) {
    if (!p.worms) continue;

    for (const w of p.worms) {
        if (!w.alive) continue;

        const dx = w.x - x;
        const dy = w.y - y;
        const dist = Math.sqrt(dx*dx + dy*dy);

        if (dist < r * 2) {

            const damageTaken = Math.round(weapon.damage * (1 - dist / (r * 2)));

            if (damageTaken > 0) {
                w.hp = (w.hp || 100) - damageTaken;

                if (w.hp <= 0) {
                    w.hp = 0;
                    w.alive = false;
                }
            }
        }
    }
}
// 💀 verifica players mortos
for (const [id, p] of Object.entries(players)) {
    if (!p.worms) continue;

    const alive = p.worms.some(w => w.alive);

    if (!alive && !p.eliminated) {
        p.eliminated = true;

        emitToGame("worms", "playerEliminated", {
            id: p.id,
            name: p.name
        });
    }
}
// 🏆 verifica vencedor
const alivePlayers = Object.values(players).filter(p =>
    p.worms && p.worms.some(w => w.alive)
);

if (alivePlayers.length === 1) {
    const winner = alivePlayers[0];

    emitToGame("worms", "gameOver", {
        winnerName: winner.name
    });

    gameActive = false;
}

    // 2. Cálculo de Dano Sincronizado
    // Enviamos o evento de explosão com os dados de dano para os clientes processarem
    emitToGame("worms","mapExploded", { 
        id: projectile.id, 
        x, y, 
        radius: r,
        damage: weapon.damage // 45 de dano base
    });
    emitToGame("worms", "wormsUpdated", players);
    // 💥 SE FOR GRANADA DE ESTILHAÇO → GERAR MINI GRANADAS
if (projectile.weaponId === 'shrapnel_grenade') {

    const miniCount = 3;

    for (let i = 0; i < miniCount; i++) {

        const mini = {
            id: `mini_${projectile.id}_${i}`,
            weaponId: 'mini_shrapnel',
            x: projectile.x,
            y: projectile.y - 5,
            vx: (Math.random() - 0.5) * 10,
            vy: -(Math.random() * 6 + 4),
            startTime: Date.now(),
           fuseTime: WEAPONS.mini_shrapnel.fuseTime,
            playerId: projectile.playerId
        };

        // manda pros clientes renderizar
        activeProjectiles.push(mini);
emitToGame("worms","projectileThrown", mini);

        // agenda explosão da mini
     
    }
}

// 💣 DINAMITE → 4 MINI EXPLOSÕES
if (projectile.weaponId === 'dynamite') {

    const miniCount = 4;

    for (let i = 0; i < miniCount; i++) {

        const angle = (Math.PI * 2 / miniCount) * i;

        const mini = {
            id: `mini_dyn_${projectile.id}_${i}`,
            weaponId: 'mini_dynamite',
            x: projectile.x,
            y: projectile.y - 5,

            // espalhamento leve
            vx: Math.cos(angle) * (2 + Math.random() * 2),
            vy: Math.sin(angle) * (2 + Math.random() * 2) - 3,

            startTime: Date.now(),
            fuseTime: WEAPONS.mini_dynamite.fuseTime,
            playerId: projectile.playerId
        };

        activeProjectiles.push(mini);

        emitToGame("worms", "projectileThrown", mini);

        // ⏱️ agenda explosão
        setTimeout(() => {
            processExplosion(mini);
            activeProjectiles = activeProjectiles.filter(p => p.id !== mini.id);
        }, mini.fuseTime);
    }
}
}
    function generateUltraMap() {
        const map = new Uint8Array(W * H);

        // 1. Gerar Massa de Terra Base (Ondas Perlin simplificadas e irregulares)
        for (let x = 0; x < W; x++) {
            // Cria relevo complexo com múltiplas frequências
            const groundLevel = 700 
                + Math.sin(x * 0.01) * 100 
                + Math.cos(x * 0.003) * 150 
                + (Math.random() * 10); // Rugosidade

            for (let y = Math.floor(groundLevel); y < H; y++) {
                if (y >= 0 && y < H) map[y * W + x] = 1;
            }
        }

        // 2. Escavar Cavernas e Túneis (Caminhada aleatória de 'bolas' destrutivas)
        for (let i = 0; i < 20; i++) {
            let cx = 300 + Math.random() * (W - 600);
            let cy = 300 + Math.random() * (H - 600);
            let radius = 60 + Math.random() * 90;

            for (let y = -radius; y < radius; y++) {
                for (let x = -radius; x < radius; x++) {
                    const dx = Math.floor(cx + x);
                    const dy = Math.floor(cy + y);
                    if (dx > 0 && dx < W && dy > 0 && dy < H) {
                        // Ruído na borda da caverna
                        let noise = Math.sin(x * 0.1) * 8 + Math.cos(y * 0.1) * 8;
                        if (x * x + y * y < (radius + noise) ** 2) {
                            map[dy * W + dx] = 0; // Apaga a terra
                        }
                    }
                }
            }
        }

        // 3. Adicionar Ilhas Flutuantes
        for (let i = 0; i < 10; i++) {
            const ix = Math.floor(Math.random() * W);
            const iy = 150 + Math.random() * 250;
            const iW = 100 + Math.random() * 150;
            const iH = 40 + Math.random() * 60;
            for (let y = 0; y < iH; y++) {
                for (let x = 0; x < iW; x++) {
                    const dx = Math.floor(ix + x), dy = Math.floor(iy + y);
                    if (dx > 0 && dx < W && dy > 0 && dy < H) {
                        // Cria forma orgânica para a ilha
                        if (Math.sin(x*0.05)*10 + y > 10 && Math.sin(x*0.05)*10 + y < iH - 10) map[dy * W + dx] = 1;
                    }
                }
            }
        }

        return Array.from(map); // Converte Uint8Array para Array normal para o socket
    }
    function checkGameStateAfterLeave() {

    if (!gameActive) return;

    const alivePlayers = Object.values(players).filter(p =>
        p.worms && p.worms.some(w => w.alive)
    );

    // 💥 se sobrou 1 ou menos → acaba jogo
    if (alivePlayers.length <= 0) {

        if (alivePlayers.length === 1) {
            emitToGame("worms", "gameOver", {
                winnerName: alivePlayers[0].name
            });
        }

        gameActive = false;
    }
}
function updateLobby() {
    emitToGame("worms", "lobbyUpdate", {
        players: Object.values(players),
        hostId,
        settings: gameSettings,
        gameActive
    });
}
setInterval(() => {

    activeProjectiles.forEach(p => {

        if (p.weaponId === 'guided_missile') {

            p.x += p.vx;
            p.y += p.vy;

            emitToGame("worms", "projectileSync", {
                id: p.id,
                x: p.x,
                y: p.y,
                vx: p.vx,
                vy: p.vy
            });
        }

    });

}, 30);
    return {
        addPlayer: (socket) => {
          
            players[socket.id] = { id: socket.id, name: "Equipe " + socket.id.substr(0, 3), isHost: socket.id === hostId, ready: false, wormNames: [],// Adiciona inventário ao jogador (começa com 1 granada)
    inventory: { 
    grenade: 15,
    shrapnel_grenade: 8,
    missile: 5,
      jetpack: 3,
      airstrike: 1,
      guided_missile: 5,
      dynamite: 3,

     
},color: "#00ff88",
 eliminated: false
 };
 emitToGame("worms", "playerJoined", {
    name: players[socket.id].name
});
 updateLobby();
 socket.on("becomeHost", () => {
   hostId = socket.id;
    
    const update = () => {
        Object.values(players).forEach(p => p.isHost = (p.id === hostId));
        emitToGame("worms", "lobbyUpdate", {
            players: Object.values(players),
            hostId,
            settings: gameSettings,
            gameActive
        });
    };

    update();
});
socket.on("requestJoinMatch", () => {

    if (!gameActive) return;

    socket.emit("gameStarted", {
        map: globalWormsMap,
        w: W,
        h: H,
        players: players,
        spawnedWorms: Object.values(players).flatMap(p => p.worms || []),
        activePlayerId: Object.keys(players)[currentTurnIndex],
        settings: gameSettings
    });

});
 if (gameActive && players[socket.id]) {

    // manda estado atual do jogo
    socket.emit("gameStarted", {
        map: globalWormsMap,
        w: W,
        h: H,
        players: players,
        spawnedWorms: Object.values(players).flatMap(p => p.worms || []),
        activePlayerId: Object.keys(players)[currentTurnIndex],
        settings: gameSettings
    });

}
   if (gameActive) {
    emitToGame("worms", "playerJoined", {
        name: players[socket.id].name
    });
    emitToGame("worms", "wormsUpdated", players);
}
if (players[socket.id] && players[socket.id].disconnected) {
    players[socket.id].disconnected = false;

    emitToGame("worms", "playerJoined", {
        name: players[socket.id].name
    });

    return;
}
            const update = () => {
               if (hostId && !players[hostId]) {
    hostId = null;
}
                Object.values(players).forEach(p => p.isHost = (p.id === hostId));
               emitToGame("worms", "lobbyUpdate", { players: Object.values(players), hostId, settings: gameSettings, gameActive });
            };
socket.on("leaveGame", () => {
    const player = players[socket.id];
    if (!player) return;

    const name = player.name;

    // ❌ REMOVE COMPLETAMENTE
    players[socket.id].disconnected = true;

    // 🔥 REMOVE HOST se necessário
    if (hostId === socket.id) {
        hostId = null;
    }

    emitToGame("worms", "playerLeft", { name });

    checkGameStateAfterLeave();
    updateLobby();
    emitToGame("worms", "wormsUpdated", players);
});
socket.on("syncMovement", (data) => {
    const playerIds = Object.keys(players);
    if (!gameActive) return;

    // só aceita do player da vez
    if (playerIds[currentTurnIndex] !== socket.id) return;

    const player = players[socket.id];
    if (!player || !player.worms) return;

    const worm = player.worms.find(w => w.id === data.wormId);
    if (!worm) return;

    // ✅ SALVA NO SERVER (AQUI ESTAVA O BUG)
   worm.x = Math.round(data.x);
worm.y = Math.round(data.y);
worm.vx = Math.round(data.vx * 100) / 100;
worm.vy = Math.round(data.vy * 100) / 100;

    // envia pros outros players
    emitToGame("worms", "wormMoved", {
        wormId: worm.id,
        x: worm.x,
        y: worm.y,
        vx: worm.vx,
        vy: worm.vy
    });
});
socket.on("wormDied", (data) => {
    for (const p of Object.values(players)) {
        if (!p.worms) continue;

        const w = p.worms.find(w => w.id === data.id);
        if (w) {
            w.alive = false;
        }
    }
});
socket.on("callAirstrike", (data) => {
    const playerIds = Object.keys(players);
    const currentPlayer = players[playerIds[currentTurnIndex]];

    if (!gameActive || !currentPlayer || socket.id !== currentPlayer.id) return;

 

    if (!players[socket.id].inventory.airstrike || players[socket.id].inventory.airstrike <= 0) return;

    // consome
    players[socket.id].inventory.airstrike--;
   const key = socket.id + "_" + currentPlayer.activeWormIdx;

if (turnUsedWeapon[key]) return;

turnUsedWeapon[key] = true;

    io.to(socket.id).emit("inventoryUpdate", players[socket.id].inventory);

    const startX = -200;
    const endX = W + 200;
    const y = data.y;

    const bombCount = 8;
    const spacing = (endX - startX) / bombCount;

   for (let i = 0; i < bombCount; i++) {

    setTimeout(() => {

        // 🔥 posição aleatória ao longo do trajeto
        const bombX = startX + Math.random() * (endX - startX);

        const bomb = {
            id: "air_" + Date.now() + "_" + i,
            weaponId: "airstrike",
            x: bombX,
            y: y - 300,
            vx: 3,
            vy: 0,
            startTime: Date.now(),
            fuseTime: 0,
            playerId: socket.id
        };

        activeProjectiles.push(bomb);
        emitToGame("worms","projectileThrown", bomb);

    }, i * 300);

}
});
            socket.on("useUtility", (data) => {
                const playerIds = Object.keys(players);
                const currentPlayer = players[playerIds[currentTurnIndex]];

                if (!gameActive || !currentPlayer || socket.id !== currentPlayer.id) return;

                if (turnUsedWeapon[socket.id]) return;

                if (!players[socket.id].inventory[data.weaponId] || players[socket.id].inventory[data.weaponId] <= 0) return;

                // consome
                players[socket.id].inventory[data.weaponId]--;

                // marca uso no turno
               const key = socket.id + "_" + currentPlayer.activeWormIdx;

if (turnUsedWeapon[key]) return;

turnUsedWeapon[key] = true;
                // avisa cliente ativar
                io.to(socket.id).emit("jetpackActivated");
                io.to(socket.id).emit("inventoryUpdate", players[socket.id].inventory);
            });
                socket.on("updateColor", (color) => {
                    // CORREÇÃO: Verifica se o objeto players[socket.id] existe antes de atribuir
                    if (players && players[socket.id]) {
                        players[socket.id].color = color;
                        // Função updateLobby envia as mudanças para todos
                        const updateLobby = () => {
                            
                            emitToGame("worms","lobbyUpdate", { players: Object.values(players), hostId, settings: gameSettings });
                        };
                        updateLobby();
                    }
                });
                // Dentro de addPlayer
              socket.on("missileExplode", (data) => {

    const proj = activeProjectiles.find(p => p.id === data.id);
    if (!proj) return;

    processExplosion({
        ...proj,
        x: data.x,
        y: data.y,
        weaponId: 'missile'
    });

    activeProjectiles = activeProjectiles.filter(p => p.id !== proj.id);
});
                socket.on("throwWeapon", (data) => {
                    handleProjectile(data, socket.id);
                
                });
// --- CORREÇÃO: Sincroniza a posição da granada enquanto ela cai ---
// Dentro do wormsGame.js -> handleProjectile
// DENTRO DE handleProjectile no wormsGame.js
// LOCAL: wormsGame.js (Dentro da função handleProjectile)
socket.on("controlMissile", (data) => {

    const proj = activeProjectiles.find(p => p.id === data.id);
    if (!proj) return;

    if (proj.weaponId !== 'guided_missile') return;

    const dx = data.targetX - proj.x;
    const dy = data.targetY - proj.y;

    const angle = Math.atan2(dy, dx);

    const turnSpeed = 0.4;
    const speed = 8;

    proj.vx += Math.cos(angle) * turnSpeed;
    proj.vy += Math.sin(angle) * turnSpeed;

    const mag = Math.sqrt(proj.vx*proj.vx + proj.vy*proj.vy);
    if (mag > speed) {
        proj.vx = (proj.vx / mag) * speed;
        proj.vy = (proj.vy / mag) * speed;
    }
});
socket.on("syncProjectile", (data) => {

    const proj = activeProjectiles.find(p => p.id === data.id);
    if (!proj) return;

    proj.x = data.x;
    proj.y = data.y;

    let ix = Math.floor(proj.x);
    let iy = Math.floor(proj.y);

    // 🔥 colisão com mapa OU worm
    let hit = false;

    if (iy >= 0 && iy < H && ix >= 0 && ix < W) {
        if (globalWormsMap[iy * W + ix] === 1) {
            hit = true;
        }
    }

    // colisão com worms
    for (const p of Object.values(players)) {
        if (!p.worms) continue;

        for (const w of p.worms) {
            const dx = w.x - proj.x;
            const dy = w.y - proj.y;
            const dist = Math.sqrt(dx*dx + dy*dy);

            if (dist < 10) {
                hit = true;
                break;
            }
        }
        if (hit) break;
    }

    if (hit && !proj.isStatic) {
        processExplosion(proj);
        activeProjectiles = activeProjectiles.filter(p => p.id !== proj.id);
    }
});
            socket.on("updateSettings", (s) => { if(socket.id === hostId) { gameSettings = {...gameSettings, ...s}; update(); } });
            socket.on("setReady", (d) => { if(players[socket.id]) { players[socket.id].ready = d.ready; players[socket.id].wormNames = d.names; update(); } });
            socket.on("setName", (n) => { if(players[socket.id]) { players[socket.id].name = n; update(); } });
socket.on("requestStart", () => {
    const playerIds = Object.keys(players);
    const allReady = playerIds.every(id => players[id].ready);
        
    if (socket.id === hostId && allReady) {
        // RESET TOTAL DOS PLAYERS
Object.values(players).forEach(p => {

    p.eliminated = false;

    p.inventory = {
        grenade: 15,
        shrapnel_grenade: 8,
        missile: 5,
        jetpack: 3,
        airstrike: 1,
        guided_missile: 5,
        dynamite: 3
    };

    p.activeWormIdx = 0;
    p.ready = false;
});
        globalWormsMap = generateUltraMap(); // Garante que o mapa existe no server
        gameActive = true;
        currentTurnIndex = 0;

        // --- CORREÇÃO: Gerar posições de spawn fixas no servidor ---
const spawnedWorms = [];

playerIds.forEach((pId) => {

    // cria lista de worms do player
    players[pId].worms = [];

    players[pId].wormNames.forEach((name, idx) => {

       const x = 200 + Math.random() * (W - 400);

// 🔥 encontra o chão real
let spawnY = 0;

for (let y = 0; y < H; y++) {
    if (globalWormsMap[Math.floor(y) * W + Math.floor(x)] === 1) {
        spawnY = y - 5;
        break;
    }
}

const worm = { 
    id: pId + "_" + idx, 
    owner: pId, 
    localIdx: idx, 
    name, 
    x: x, 
    y: spawnY,
      hp: 100,
    color: players[pId].color || "#00ff88",
    alive: true
};

        // salva no server
        players[pId].worms.push(worm);

        // envia pro client
        spawnedWorms.push(worm);
    });

});

       emitToGame("worms","gameStarted", { 
    map: globalWormsMap, 
    w: W, h: H, 
    players: players,
    spawnedWorms: spawnedWorms,
    activePlayerId: playerIds[currentTurnIndex],
    settings: gameSettings // 🔥 ESSENCIAL
});
        turnUsedWeapon = {};
        Object.keys(players).forEach(id => {
    
});
        startTurnTimer(playerIds);
    }
});
// Adicione esta função auxiliar dentro do module.exports, mas fora do addPlayer
function startTurnTimer(playerIds) {
    if (turnTimer) clearInterval(turnTimer);
    
    // Inicializa o índice da minhoca para cada jogador se não existir
    playerIds.forEach(id => {
        if (players[id].activeWormIdx === undefined)
    players[id].activeWormIdx = 0;
    });

    let timeLeft = parseInt(gameSettings.turnTime); // Usa o tempo definido no Lobby

   turnTimer = setInterval(() => {
    timeLeft--;

    const playerIds = Object.keys(players);

    if (playerIds.length === 0) return;

    if (currentTurnIndex >= playerIds.length) {
        currentTurnIndex = 0;
    }

    const currentPlayerId = playerIds[currentTurnIndex];
    const currentPlayer = players[currentPlayerId];

            emitToGame("worms","turnTick", { 
                timeLeft, 
                activePlayerId: currentPlayerId,
                activeWormIdx: currentPlayer ? currentPlayer.activeWormIdx : 0
            });
           if (timeLeft <= 0) {

    const playerIds = Object.keys(players);

    if (playerIds.length === 0) {
        clearInterval(turnTimer);
        return;
    }
  

    // 👉 AVANÇA PLAYER
    currentTurnIndex = (currentTurnIndex + 1) % playerIds.length;

    let nextPlayer = players[playerIds[currentTurnIndex]];

    let attemptsPlayers = 0;

    // 🔥 PULA PLAYERS SEM WORMS VIVOS
    while (
        (!nextPlayer.worms || !nextPlayer.worms.some(w => w.alive)) &&
        attemptsPlayers < playerIds.length
    ) {
        currentTurnIndex = (currentTurnIndex + 1) % playerIds.length;
        nextPlayer = players[playerIds[currentTurnIndex]];
        attemptsPlayers++;
    }

    // 👉 segurança
    if (!nextPlayer || !nextPlayer.worms) return;

    let worms = nextPlayer.worms;

    // 🔥 TROCA PRA PRÓXIMA MINHOCA VIVA
    let attemptsWorms = 0;

    do {
        nextPlayer.activeWormIdx =
            (nextPlayer.activeWormIdx + 1) % worms.length;

        attemptsWorms++;

        if (attemptsWorms > worms.length) break;

    } while (
        !worms[nextPlayer.activeWormIdx] ||
        !worms[nextPlayer.activeWormIdx].alive
    );

    // 🔥 RESET TURNO
    turnUsedWeapon = {};

    timeLeft = parseInt(gameSettings.turnTime);

    // 🔥 AVISA CLIENTES
    emitToGame("worms", "turnChanged", {
        activePlayerId: playerIds[currentTurnIndex],
        activeWormIdx: nextPlayer.activeWormIdx
    });
}
                    }, 1000);
                }
            socket.on("disconnect", () => { delete players[socket.id]; update(); });
            update();
        }
    };
};