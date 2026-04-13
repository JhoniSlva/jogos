module.exports = function(io){

  const WORLD = { width: 2000, height:2000 };

  const players = {};
  const bullets = [];
  const grenades = [];
const items = [];
const lobby = {
 players: {},
  host: null,
  inGame: false,
  killLimit: 15,
  gameEnded: false,
  winner: null,
  restartVotes: {}
};
const weaponPool = {
  common: ["pistol", "smg"],
  rare: ["shotgun", "rifle"],
  epic: ["sniper", "burst"],
  legendary: ["minigun", "railgun"]
};
  // ===== MAPA =====
  const obstacles = [];
function respawnItem(type){
  setTimeout(()=>{
    spawnItem(
      Math.random()*WORLD.width,
      Math.random()*WORLD.height,
      type
    );
  }, 5000); // respawn em 5 segundos
}
function getRandomWeaponByRarity(){
  const r = Math.random();

  let rarity;

  if(r < 0.5) rarity = "common";       // 50%
  else if(r < 0.8) rarity = "rare";    // 30%
  else if(r < 0.95) rarity = "epic";   // 15%
  else rarity = "legendary";           // 5%

  const pool = weaponPool[rarity];
  const weapon = pool[Math.floor(Math.random()*pool.length)];

  return { weapon, rarity };
}
  function createHouse(x, y){
    // paredes externas
    obstacles.push({x, y, w:200, h:20});
    obstacles.push({x, y: y+180, w:200, h:20});
    obstacles.push({x, y, w:20, h:200});
    obstacles.push({x: x+180, y, w:20, h:200});

    // divisões internas (cômodos)
    obstacles.push({x:60, y:20, w:20, h:100});
    obstacles.push({x:120, y:80, w:20, h:100});
  }

 function createHouse(x, y){

  const wall = 12;

  // paredes externas (com espaço pra porta)
  obstacles.push({x, y, w:200, h:wall});
  obstacles.push({x, y: y+200-wall, w:80, h:wall});
  obstacles.push({x: x+120, y: y+200-wall, w:80, h:wall});

  obstacles.push({x, y, w:wall, h:200});
  obstacles.push({x: x+200-wall, y, w:wall, h:200});

  // porta (ESPAÇO LIVRE)
  // 👉 NÃO colocar parede no meio (isso cria entrada)

  // paredes internas (cômodos)
  obstacles.push({x:60, y:20, w:wall, h:100});
  obstacles.push({x:120, y:80, w:wall, h:100});
}
function explode(x,y){

  // dano players
  for(const id in players){
    const p = players[id];
    const dist = Math.hypot(p.x-x, p.y-y);

if(dist < 100){

  let damage = 60 * (1 - dist/100);

  if(damage <= 0) continue; // 👈 evita lixo visual

  const hitArmor = p.armor > 0;

  if(p.armor > 0){
    const absorb = Math.min(p.armor, damage);
    p.armor -= absorb;
    damage -= absorb;
  }

  if(damage > 0){
    p.hp -= damage;
  }

  // 👇 SEMPRE envia visual (mesmo se só armor)
  io.emit("damage", {
    x: p.x,
    y: p.y,
    value: Math.floor(damage),
    armor: hitArmor
  });

  if(p.hp <= 0 && p.alive){
    p.alive = false;
  }
}
  }

  // destruir paredes
  for(let i=obstacles.length-1;i>=0;i--){
    const o = obstacles[i];

    const cx = o.x + o.w/2;
    const cy = o.y + o.h/2;

    if(Math.hypot(cx-x, cy-y) < 80){
      // quebra parcial da parede
if(o.w > 20){
  o.w *= 0.5;
} else if(o.h > 20){
  o.h *= 0.5;
} else {
  obstacles.splice(i,1);
}
    }
  }
}
function spawnItem(x, y, type){
  items.push({
    id: Math.random(),
    x, y,
    type
  });
}

// spawn inicial
for(let i=0;i<50;i++){
  const x = Math.random()*WORLD.width;
  const y = Math.random()*WORLD.height;

  const rand = Math.random();
const weapons = ["pistol","shotgun","sniper"];
 if(rand < 0.45) {
  const w = getRandomWeaponByRarity();
  spawnItem(x,y, w.weapon);
}
else if(rand < 0.65) {
  spawnItem(x,y,"grenade");
}
else if(rand < 0.8) {
  spawnItem(x,y,"armor");
}
else if(rand < 0.9) {
  spawnItem(x,y,"medkit_half"); // cura 50
}
else {
  spawnItem(x,y,"medkit_full"); // cura 100
}
}

  // árvores
  for(let i=0;i<20;i++){
    obstacles.push({
      x: Math.random()*WORLD.width,
      y: Math.random()*WORLD.height,
      w:40,
      h:40,
      type:"tree"
    });
  }

 const houseSpawns = [];

for(let i=0;i<8;i++){

  let valid = false;
  let x,y;

  while(!valid){
    x = 300 + Math.random()*2000;
    y = 300 + Math.random()*2000;

    valid = true;

    for(const h of houseSpawns){
      const dx = h.x - x;
      const dy = h.y - y;

      if(Math.hypot(dx,dy) < 300){
        valid = false;
        break;
      }
    }
  }

  houseSpawns.push({x,y});
  createHouse(x,y);
}

  function collide(p){
    for(const o of obstacles){
      if(
        p.x > o.x &&
        p.x < o.x+o.w &&
        p.y > o.y &&
        p.y < o.y+o.h
      ){
        return true;
      }
    }
    return false;
  }

  function addPlayer(socket){
    lobby.players[socket.id] = {
  id: socket.id,
  name: "Player",
  ready: false,
  color: "#00ff88"
};
 players[socket.id] = {
  id: socket.id,
  x: Math.random()*WORLD.width,
  y: Math.random()*WORLD.height,
  angle:0,
  hp:100,
  input:{},
  alive:true,
  lastShot: 0,
minigunSpin: 0,
reloading: false,
reloadEnd: 0,
kills: 0,
color: lobby.players[socket.id] ? lobby.players[socket.id].color : "#00ff88",

 weapons: [],
currentWeapon: 0,
ammo: {
  pistol: 20,
  smg: 45,
  shotgun: 10,
  rifle: 31,
  sniper: 5,
  burst: 15,
  minigun: 100,
  railgun: 2
},
grenades: 0,
armor: 0
};


if(!lobby.host){
  lobby.host = socket.id;
}
socket.on("voteRestart", ()=>{
  lobby.restartVotes[socket.id] = true;

  const total = Object.keys(lobby.players).length;
  const votes = Object.keys(lobby.restartVotes).length;

  if(votes === total){
    // reset jogo
    lobby.gameEnded = false;
    lobby.inGame = false;
    lobby.restartVotes = {};
    lobby.winner = null;

    for(const id in players){
     players[id].kills = 0;
players[id].hp = 100;
players[id].alive = true;
players[id].x = Math.random()*WORLD.width;
players[id].y = Math.random()*WORLD.height;
players[id].weapons = [];
players[id].grenades = 0;
players[id].armor = 0;
    }
  }
});
socket.on("setKillLimit", value=>{
  if(socket.id !== lobby.host) return;

  const allowed = [10,15,20,30,40];
  if(allowed.includes(value)){
    lobby.killLimit = value;
  }
});
socket.on("setName", name=>{
  if(lobby.players[socket.id]){
    lobby.players[socket.id].name = name;
  }
});

socket.on("setColor", color=>{
  if(lobby.players[socket.id]){
    lobby.players[socket.id].color = color;
  }
});

socket.on("toggleReady", ()=>{
  const p = lobby.players[socket.id];
  if(p){
    p.ready = !p.ready;
  }
});

socket.on("becomeHost", ()=>{
  lobby.host = socket.id;
});

socket.on("startGame", ()=>{
  if(socket.id !== lobby.host) return;

  const allReady = Object.values(lobby.players).every(p=>p.ready);
  if(!allReady) return;

  lobby.inGame = true;
});
socket.on("reload", ()=>{
  const p = players[socket.id];
  if(!p) return;

  const weapon = p.weapons[p.currentWeapon];
  if(!weapon) return;

  if(p.reloading) return;

  const reloadTime = {
    pistol: 1000,
    smg: 1200,
    shotgun: 2200,
    rifle: 2000,
    sniper: 2500,
    burst: 1600,
    minigun: 3500,
    railgun: 3500
  };

  p.reloading = true;
  p.reloadEnd = Date.now() + reloadTime[weapon];

  setTimeout(()=>{
    const maxAmmo = {
      pistol: 20,
      smg: 45,
      shotgun: 10,
      rifle: 31,
      sniper: 5,
      burst: 15,
      minigun: 100,
      railgun: 2
    };

    p.ammo[weapon] = maxAmmo[weapon];
    p.reloading = false;

  }, reloadTime[weapon]);
});
    socket.on("input", data=>{
      if(players[socket.id]){
        players[socket.id].input = data;
      }
    });

socket.on("switchWeapon", index=>{
  const p = players[socket.id];
  if(!p) return;

  if(p.weapons[index]){
    p.currentWeapon = index;
  }
});
socket.on("throwGrenade", data=>{
  const p = players[socket.id];
  if(!p || p.grenades <= 0) return;

  p.grenades--;

  const dx = data.targetX - p.x;
  const dy = data.targetY - p.y;

  const dist = Math.hypot(dx, dy);

  const speed = 6;

  const vx = (dx / dist) * speed;
  const vy = (dy / dist) * speed;

  grenades.push({
    x: p.x,
    y: p.y,
    vx,
    vy,
    timer: Math.floor(dist / speed) // 👈 tempo baseado na distância real
  });
});
socket.on("respawn", ()=>{
  const p = players[socket.id];
  if(!p) return;

  p.x = Math.random()*WORLD.width;
  p.y = Math.random()*WORLD.height;
  p.hp = 100;
  p.alive = true;

  p.weapons = [];
  p.grenades = 0;
  p.armor = 0;
});


    socket.on("disconnect", ()=>{
      delete players[socket.id];
    });
  }
  function getRanking(){
  return Object.values(players)
    .map(p => ({
      id: p.id,
      name: lobby.players[p.id] ? lobby.players[p.id].name : "Player",
      kills: p.kills || 0
    }))
    .sort((a,b)=>b.kills - a.kills);
}

  setInterval(()=>{
   if(lobby.gameEnded){
const ranking = getRanking();

  emitToGame("battle","state",{
    players,
    bullets,
    obstacles,
    world:WORLD,
    items,grenades,
    lobby,
    ranking
  });

  return;
}
    if(!lobby.inGame){

  emitToGame("battle","state",{
  players,
  bullets,
  obstacles,
  world:WORLD,
  items,grenades,
  lobby,
  ranking: getRanking()
});

  return;
}

// movimento
    for(const id in players){
      const p = players[id];
     p.color = lobby.players[id] ? lobby.players[id].color : p.color;
      const i = p.input;
      

      if(!p.alive) continue;
      // ===== SISTEMA DE TIRO NOVO =====
if(p.input.shooting && !p.reloading){

  const weapon = p.weapons[p.currentWeapon];
  if(!weapon) continue;

  const now = Date.now();

  const configs = {
    pistol: {rate:400, auto:false},
    smg: {rate:80, auto:true},
    shotgun: {rate:700, auto:false},
    rifle: {rate:120, auto:true},
    sniper: {rate:900, auto:false},
    burst: {rate:300, auto:false, burst:3},
    minigun: {rate:50, auto:true, spin:true},
    railgun: {rate:1200, auto:false}
  };

  const cfg = configs[weapon];

  // ===== MINIGUN SPIN =====
  if(cfg.spin){
    p.minigunSpin += 0.1;

    if(p.minigunSpin < 1) continue;
  } else {
    p.minigunSpin = 0;
  }

  if(now - p.lastShot < cfg.rate) continue;

  p.lastShot = now;

  if(p.ammo[weapon] <= 0) continue;
  p.ammo[weapon]--;

  const base = {
    pistol: {damage:30, speed:15, spread:0.05},
    smg: {damage:17, speed:18, spread:0.2},
    shotgun: {damage:25, speed:14, spread:0.4, pellets:5},
    rifle: {damage:25, speed:17, spread:0.08},
    sniper: {damage:75, speed:25, spread:0},
    burst: {damage:30, speed:16, spread:0.1, pellets:3},
    minigun: {damage:8, speed:20, spread:0.3},
    railgun: {damage:150, speed:30, spread:0}
  };

  const bcfg = base[weapon];
  const shots = bcfg.pellets || 1;

  for(let i=0;i<shots;i++){
    bullets.push({
      x:p.x,
      y:p.y,
      angle: p.input.angle + (Math.random()-0.5)*bcfg.spread,
      owner:p.id,
      speed:bcfg.speed,
      damage:bcfg.damage
    });
  }
}
// ===== PEGAR ITENS =====
for(let j=items.length-1;j>=0;j--){
  const it = items[j];

  if(Math.hypot(p.x-it.x, p.y-it.y) < 25){

const allWeapons = [
  "pistol","smg","shotgun","rifle",
  "sniper","burst","minigun","railgun"
];

if(allWeapons.includes(it.type)){
  if(p.weapons.length < 2){
    p.weapons.push(it.type);
  } else {
    p.weapons[p.currentWeapon] = it.type;
  }
}
    if(it.type === "grenade") p.grenades += 1;
    if(it.type === "armor") p.armor = 50;
    if(it.type === "medkit_half"){
  p.hp = Math.min(100, p.hp + 50);
}

if(it.type === "medkit_full"){
  p.hp = 100;
}

    respawnItem(it.type);
    items.splice(j,1);
  }
}
      const speed = 4;

      let oldX = p.x;
      let oldY = p.y;

      if(i.w) p.y -= speed;
      if(i.s) p.y += speed;
      if(i.a) p.x -= speed;
      if(i.d) p.x += speed;

      if(collide(p)){
        p.x = oldX;
        p.y = oldY;
      }

      p.x = Math.max(0, Math.min(WORLD.width, p.x));
      p.y = Math.max(0, Math.min(WORLD.height, p.y));

      p.angle = i.angle;
    }
// GRANADAS
for(let i=grenades.length-1;i>=0;i--){
  const g = grenades[i];

  g.x += g.vx;
  g.y += g.vy;
  g.timer--;

  if(g.timer <= 0){
    explode(g.x,g.y);
    grenades.splice(i,1);
  }
}
    for(let i=bullets.length-1;i>=0;i--){
      const b = bullets[i];

      let newX = b.x + Math.cos(b.angle)*b.speed;
let newY = b.y + Math.sin(b.angle)*b.speed;

// colisão com parede
let hitWall = false;

for(const o of obstacles){
  if(
    newX > o.x &&
    newX < o.x+o.w &&
    newY > o.y &&
    newY < o.y+o.h
  ){
    hitWall = true;
    break;
  }
}

if(hitWall){
  bullets.splice(i,1);
  continue;
}

b.x = newX;
b.y = newY;

      for(const id in players){
        const p = players[id];
        if(p.id===b.owner || !p.alive) continue;

        if(Math.hypot(p.x-b.x,p.y-b.y)<15){
     let damage = b.damage || 20;

// verifica antes
const hitArmor = p.armor > 0;

if(p.armor > 0){
  const absorb = Math.min(p.armor, damage);
  p.armor -= absorb;
  damage -= absorb;
}

p.hp -= damage;

if(p.hp <= 0 && p.alive){
  p.alive = false;

  const killer = players[b.owner];
  if(killer){
    killer.kills++;

    if(killer.kills >= lobby.killLimit){
      lobby.gameEnded = true;
      lobby.winner = killer.id;
    }
  }
}

io.emit("damage", {
  x: p.x,
  y: p.y,
  value: Math.floor(damage),
  armor: hitArmor
});
          bullets.splice(i,1);
          break;
        }
      }
    }

    function emitToGame(game,event,data){
      for(const id in io.sockets.sockets){
        const s = io.sockets.sockets[id];
        if(s.game===game){
          s.emit(event,data);
        }
      }
    }
emitToGame("battle","state",{
  players,
  bullets,
  obstacles,
  world:WORLD,
  items,grenades,
  lobby,
  ranking: getRanking()
});

  },1000/60);

  return { addPlayer };
};