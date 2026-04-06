module.exports = function(io){



function emitToGame(game, event, data){
  for (const id in io.sockets.sockets) {
    const s = io.sockets.sockets[id];

    if (s.game === game) {
      s.emit(event, data);
    }
  }
}
const PLAYER_RADIUS = 2.2;

const MAX_LAPS = 7;
const trackZones = [];
const CONFIG = {
  TICK: 1000 / 60,
  TRACK_RADIUS: 520,
  TRACK_WIDTH: 34,
  MAX_SPEED:80,
  ACCEL: 120,
  BRAKE: 160,
  TURN_RATE: 2.6,
  FRICTION: 4
};

const players = {};
const lobby = {
  host: null,
  players: []
};

const shells = [];
const oilSpills = [];
const bananas = [];



let stormTriggered = false;

const startGrid = [
  {x:500,z:-24},
  {x:510,z:-32},
  {x:510,z:-16},
  {x:500,z:-40},
  {x:500,z:-8},
  {x:490,z:-48},
  {x:490,z:0},
  {x:480,z:-56}
];

let nextGridSlot = 0;

const boostPads = [];
const puddles = [];
const tornadoes = [];
const lightningZones = [];

let stormState = "idle";
let stormTimer = 20000;
let windGustTimer = 0;
let windGustActive = false;
let windGustForce = 0;

const WAYPOINTS = [];
const waypointCount = 40;

for(let i=0;i<waypointCount;i++){

  const angle = (i/waypointCount) * Math.PI * 2;

  WAYPOINTS.push({
    x: Math.cos(angle) * CONFIG.TRACK_RADIUS,
    z: Math.sin(angle) * CONFIG.TRACK_RADIUS
  });

}
function getBalancedItem(position, totalPlayers){

const roll = Math.random();

// ===== PRIMEIRO LUGAR =====
if(position===1){

if(roll<0.05) return "lightning";
if(roll<0.20) return "banana";
if(roll<0.40) return "greenShell";
if(roll<0.55) return "oil";
if(roll<0.70) return "shield";
if(roll<0.82) return "boost";
if(roll<0.92) return "redShell";
if(roll<0.97) return "tripleShell";

return "swapFirst";

}

// ===== ÚLTIMO LUGAR =====
if(position===totalPlayers){

if(roll<0.10) return "banana";
if(roll<0.25) return "greenShell";
if(roll<0.40) return "redShell";
if(roll<0.55) return "shield";
if(roll<0.70) return "boost";
if(roll<0.85) return "superBoost";
if(roll<0.93) return "tripleShell";
if(roll<0.97) return "lightning";

return "swapFirst";

}

// ===== MEIO DA CORRIDA =====
if(roll<0.15) return "banana";
if(roll<0.30) return "greenShell";
if(roll<0.45) return "redShell";
if(roll<0.60) return "shield";
if(roll<0.75) return "boost";
if(roll<0.88) return "superBoost";
if(roll<0.94) return "tripleShell";
if(roll<0.97) return "lightning";

return "swapFirst";

}
const startAngle = Math.PI * 0.25;
const endAngle   = Math.PI * 0.55;

const padCount = 10;
const offset = CONFIG.TRACK_RADIUS + CONFIG.TRACK_WIDTH - 6;

for(let i=0;i<padCount;i++){

  const t = i/(padCount-1);
  const angle = startAngle + (endAngle - startAngle)*t;

  boostPads.push({
    x: Math.cos(angle) * offset,
    z: Math.sin(angle) * offset,
    radius: 16
  });

}

// ===== RACE STATE =====

let raceStarted = false;
let raceCountdown = -1;
let raceStartTime = 0;

/* ================= ITEMS ================= */
const items = {};
let itemIdCounter = 0;

function spawnItem(x, z) {
  const id = "item_" + (++itemIdCounter);
const types = [
  "greenShell",
  "redShell",
  "oil",
  "boost",
  "banana",
  "superBoost",
  "swapFirst",
  "shield",
  "tripleShell",
  "lightning"
];
  items[id] = {
    id,
    x,
    z,
    active: true,
    type: types[Math.floor(Math.random()*types.length)]
  };
}
function useBotItem(p){

if(!p.items || p.items.length === 0) return;

const item = p.items[0];

if(item === "boost"){
p.boostTime = 1200;
}

if(item === "superBoost"){
p.boostTime = 3000;
p.speed = CONFIG.MAX_SPEED * 2;
}

if(item === "banana"){
bananas.push({
id: Date.now()+Math.random(),
x: p.x - Math.sin(p.dir)*6,
z: p.z - Math.cos(p.dir)*6,
owner: p.id,
time: 15000
});
}

if(item === "oil"){
oilSpills.push({
id: Date.now()+Math.random(),
x: p.x - Math.sin(p.dir)*6,
z: p.z - Math.cos(p.dir)*6,
owner: p.id,
safeTime:1000,
time:10000
});
}

if(item === "greenShell" || item === "redShell"){
shells.push({
id: Date.now()+Math.random(),
x: p.x + Math.sin(p.dir)*6,
z: p.z + Math.cos(p.dir)*6,
dir: p.dir,
speed: item==="greenShell"?170:140,
owner:p.id,
type:item,
life:6000
});
}

if(item === "swapFirst"){
// (mantém seu código atual)
}

if(item === "shield"){
p.shieldTime = 5000;
}

// remove item corretamente
p.items.shift();

}
/* ================= PLAYER ================= */
function createPlayer(id) {

  return {
    id,
    x: CONFIG.TRACK_RADIUS,
    z: 0,
    dir: Math.PI / 2,
    speed: 0,

    input: { w: 0, s: 0, a: 0, d: 0 },

    waypoint:0,
    smallTime:0,
    items: [],

    tripleShells:0,

    spinTime:0,
    boostTime:0,
    driftTime:0,
    drifting:false,
    shieldTime:0,

    targetBoost:false,
    boostDecisionCooldown:0,

    lap:0,
    lastLapTrigger:false,

    wrongWay:false,
    checkpoint:0
  };

}


/* ================= ITEM SPAWNS ================= */
/* ================= ITEM ROWS ================= */

function spawnItemRow(cx, cz, angle) {

  const spacing = 8;

  for (let i = -2; i <= 2; i++) {

    const offsetX = Math.cos(angle + Math.PI/2) * spacing * i;
    const offsetZ = Math.sin(angle + Math.PI/2) * spacing * i;

    spawnItem(
      cx + offsetX,
      cz + offsetZ
    );

  }

}
function spawnStorm(){

  // ===== TORNADOS =====
  for(let i=0;i<2;i++){

    const angle = Math.random()*Math.PI*2;

    tornadoes.push({
      x: Math.cos(angle)*CONFIG.TRACK_RADIUS,
      z: Math.sin(angle)*CONFIG.TRACK_RADIUS,
      dir: angle + Math.PI/2,
      speed: 4 + Math.random()*2
    });

  }
  // ===== POÇAS =====
for(let i=0;i<8;i++){

  const angle = Math.random()*Math.PI*2;

  puddles.push({
    x: Math.cos(angle)*CONFIG.TRACK_RADIUS,
    z: Math.sin(angle)*CONFIG.TRACK_RADIUS,
    radius: 10,
    time: 20000
  });

}

  // ===== RAIOS =====
  for(let i=0;i<25;i++){

const angle = Math.random()*Math.PI*2;
const radius = CONFIG.TRACK_RADIUS + (Math.random()-0.5)*CONFIG.TRACK_WIDTH;

  lightningZones.push({
  id: Date.now()+Math.random(),

  // MAIS ALEATÓRIO NA PISTA


x: Math.cos(angle)*radius,
z: Math.sin(angle)*radius,

timer: 2500 + Math.random()*2000,
  active:false
});

  }

}

spawnItemRow(0,520,0);
spawnItemRow(-520,0,-Math.PI/2);
spawnItemRow(0,-520,Math.PI);
spawnItemRow(360,360,Math.PI/4);
spawnItemRow(-360,-360,-Math.PI/4);
spawnItemRow(-360,360,-Math.PI/4);
spawnItemRow(360,-360,Math.PI/4);



/* ================= GAME LOOP ================= */
setInterval(() => {
  const dt = 1 / 60;
for(const l of lightningZones){

  l.timer -= dt * 1000;

  // ⚡ ATIVA (cai o raio)
  if(!l.active && l.timer <= 0){

    l.active = true;
    l.timer = 800; // ⏳ duração do raio (ANTES ERA 300)

emitToGame("kart", "lightningHit", {
  targets:[{x:l.x, z:l.z}]
});

  }

  // 🔄 RESET (volta pro modo aviso)
  else if(l.active && l.timer <= 0){

    l.active = false;

    // 🔥 NOVA POSIÇÃO ALEATÓRIA
    const angle = Math.random()*Math.PI*2;
    const radius = CONFIG.TRACK_RADIUS + (Math.random()-0.5)*CONFIG.TRACK_WIDTH;

    l.x = Math.cos(angle)*radius;
    l.z = Math.sin(angle)*radius;

    l.timer = 1500 + Math.random()*2000; // tempo até próximo raio

  }


  // 💥 COLISÃO
  if(l.active){

    for(const id in players){

      const p = players[id];

      const dx = p.x - l.x;
      const dz = p.z - l.z;

      if(Math.hypot(dx,dz) < 12){

        if(p.shieldTime > 0) continue;

        p.speed *= 0.4;
        p.spinTime = 1200;

        io.to(p.id).emit("lightning:hitFX");
      }

    }

  }

}
// ===== STORM LOOP MELHORADO =====

if(stormState === "idle" && stormTimer <= 0){

  stormState = "warning";
  stormTimer = 4000;

 emitToGame("kart","storm:warning");

}
stormTimer -= CONFIG.TICK;



 if(stormState === "warning" && stormTimer <= 0){

  stormState = "active";

  // 🔥 TEMPESTADE LONGA (2 MIN)
  stormTimer = 45000;

  spawnStorm();

  emitToGame("kart","storm:start");

}

else if(stormState === "active" && stormTimer <= 0){

  stormState = "idle";
  stormTriggered = false; // 🔥 ESSENCIAL

  // ⏳ intervalo aleatório (30s a 90s)
  stormTimer = 30000 + Math.random()*8000;

  tornadoes.length = 0;
  lightningZones.length = 0;

 emitToGame("kart","storm:end");

}
if(stormState !== "active"){
  tornadoes.length = 0;
  puddles.length = 0;
  // ❌ NÃO APAGA lightningZones aqui
}
  if (raceCountdown >= 0) {

  const elapsed = Math.floor((Date.now() - raceStartTime) / 1000);
  const remaining = 5 - elapsed;

  if (remaining !== raceCountdown) {

    raceCountdown = remaining;

    if (remaining >= 0)
     emitToGame("kart","race:countdown", remaining);

  }

  if (remaining < 0) {

    raceCountdown = -1;
    raceStarted = true;

   emitToGame("kart","race:start");

  }

}

  const innerR = CONFIG.TRACK_RADIUS - CONFIG.TRACK_WIDTH;
  const outerR = CONFIG.TRACK_RADIUS + CONFIG.TRACK_WIDTH;
  
windGustTimer -= CONFIG.TICK;

if(!windGustActive && windGustTimer <= 0){

  windGustActive = true;
  windGustTimer = 2000; // rajada dura 2s

  windGustForce = 0.6 + Math.random()*0.4;

  emitToGame("kart","wind:gustStart");

}
else if(windGustActive && windGustTimer <= 0){

  windGustActive = false;
  windGustTimer = 8000 + Math.random()*4000; // próxima em 8–12s

  emitToGame("kart","wind:gustEnd");

}
  /* ===== MOVIMENTO ===== */
  for (const id in players) {
    const p = players[id];
// ===== BOT AI =====
if(p.bot){


const target = WAYPOINTS[p.waypoint];

const dx = target.x - p.x;
const dz = target.z - p.z;

const dist = Math.hypot(dx,dz);

// chegou no waypoint
if(dist < 40){

p.waypoint++;

if(p.waypoint >= WAYPOINTS.length){
p.waypoint = 0;
}

}

// direção para waypoint
const targetDir = Math.atan2(dx,dz);

let diff = targetDir - p.dir;

while(diff > Math.PI) diff -= Math.PI*2;
while(diff < -Math.PI) diff += Math.PI*2;

p.input.a = 0;
p.input.d = 0;

if(diff > 0.1) p.input.a = 1;
else if(diff < -0.1) p.input.d = 1;

// acelerar sempre
p.input.w = 1;

// drift em curva
p.input.drift = Math.abs(diff) > 0.35;

// ===== BOT USO INTELIGENTE DE ITEM =====
if(p.items && p.items.length > 0){

 

// achar jogador na frente
let frontPlayer = null;
let bestDist = Infinity;

for(const id2 in players){

if(id2 === p.id) continue;

const other = players[id2];

const dx = other.x - p.x;
const dz = other.z - p.z;

const dist = Math.hypot(dx,dz);

if(dist < bestDist && other.position < p.position){

bestDist = dist;
frontPlayer = other;

}

}

// achar jogador atrás
let backPlayer = null;
bestDist = Infinity;

for(const id2 in players){

if(id2 === p.id) continue;

const other = players[id2];

const dx = other.x - p.x;
const dz = other.z - p.z;

const dist = Math.hypot(dx,dz);

if(dist < bestDist && other.position > p.position){

bestDist = dist;
backPlayer = other;

}

}

// ===== DECISÕES =====

// shell verde
const item = p.items[0];

if(item === "greenShell" && frontPlayer && bestDist < 60){
useBotItem(p);
}

if(item === "redShell" && frontPlayer){
useBotItem(p);
}

if(item === "banana" && backPlayer && bestDist < 40){
useBotItem(p);
}

if(item === "oil" && backPlayer && bestDist < 35){
useBotItem(p);
}

if(item === "boost" && Math.random() < 0.02){
useBotItem(p);
}

if(item === "superBoost" && Math.random() < 0.02){
useBotItem(p);
}

if(item === "swapFirst" && p.position > 1){
useBotItem(p);
}

if(item === "shield" && backPlayer && bestDist < 30){
useBotItem(p);
}

}

// desviar de banana
for(const b of bananas){

const dx = b.x - p.x;
const dz = b.z - p.z;

const dist = Math.hypot(dx,dz);

if(dist < 12){

p.input.a = Math.random() > 0.5 ? 1 : 0;
p.input.d = !p.input.a;

}

}
for(const id2 in players){

if(id2 === p.id) continue;

const other = players[id2];

const dx = other.x - p.x;
const dz = other.z - p.z;

const dist = Math.hypot(dx,dz);

if(dist < 10){

p.input.a = Math.random() > 0.5 ? 1 : 0;
p.input.d = !p.input.a;

}

}
}
    // BLOQUEAR MOVIMENTO ANTES DA LARGADA
if (!raceStarted) {
  p.speed = 0;
  continue;
}
    // aceleração / freio
    if (p.input.w) {
      p.speed += CONFIG.ACCEL * dt;
    } else if (p.input.s) {
      p.speed -= CONFIG.BRAKE * dt;
    } else {
      // fricção só quando não acelera
      p.speed *= 1 - (CONFIG.FRICTION * dt / 80);
    }

    // limites
 let maxSpeed = p.boostTime > 0
? CONFIG.MAX_SPEED * 1.5
: CONFIG.MAX_SPEED;

// efeito do lightning
if(p.smallTime > 0){
maxSpeed *= 0.7;
}

p.speed = Math.max(-30, Math.min(maxSpeed, p.speed));

// ===== DRIFT =====

if (p.input.drift && p.speed > 20) {

  p.drifting = true;
  p.driftTime += CONFIG.TICK;

  const driftTurn = CONFIG.TURN_RATE * 1.8;

  if (p.input.a) p.dir += driftTurn * dt;
  if (p.input.d) p.dir -= driftTurn * dt;

} else {

  if (p.drifting) {

    // ===== TRAÇÃO EM CURVA =====

const turning = (p.input.a || p.input.d);

if(turning && p.speed > 25){

if(!p.input.drift){

// perda de velocidade se virar seco
p.speed *= 0.985;

}

}
    p.drifting = false;
    p.driftTime = 0;

  }

  if (p.input.a) p.dir += CONFIG.TURN_RATE * dt;
  if (p.input.d) p.dir -= CONFIG.TURN_RATE * dt;

}

    // movimento
   p.x += Math.sin(p.dir) * p.speed * dt;
  p.z += Math.cos(p.dir) * p.speed * dt;
// ===== SISTEMA DE RAJADA DE VENTO =====



  // ===== SUCÇÃO DO TORNADO =====
for(const t of tornadoes){

  const dx = t.x - p.x;
  const dz = t.z - p.z;

  const dist = Math.hypot(dx,dz);
if(dist < 60){

  const force = (60 - dist) / 60;

p.x += dx * 0.002 * force;
p.z += dz * 0.002 * force;

}

 if(dist < 18){
  if(p.shieldTime <= 0){
    p.spinTime = 1500;
  }
}

}
// ===== VENTO LATERAL =====
if(stormState === "active"){
let windForce = Math.sin(Date.now()*0.0005) * 0.03;

// rajada forte
if(windGustActive){
  windForce += windGustForce;
}

  // só aplica se estiver em movimento
  if(Math.abs(p.speed) > 10){

 p.x += Math.cos(p.dir + Math.PI/2) * windForce * dt * 40;
p.z += Math.sin(p.dir + Math.PI/2) * windForce * dt * 40;

  }
 // 🔥 penalizar controle
 if(p.bot){
   p.dir += (Math.random()-0.5)*0.05;
 }

}
for(const t of tornadoes){

  // movimento livre
  t.x += Math.cos(t.dir) * t.speed * dt;
  t.z += Math.sin(t.dir) * t.speed * dt;

  const dist = Math.hypot(t.x, t.z);

  const innerR = CONFIG.TRACK_RADIUS - CONFIG.TRACK_WIDTH;
  const outerR = CONFIG.TRACK_RADIUS + CONFIG.TRACK_WIDTH;

  // bate na parede externa
  if(dist > outerR){
    const nx = t.x / dist;
    const nz = t.z / dist;

    // empurra pra dentro
    t.x = nx * outerR;
    t.z = nz * outerR;

    // rebate (tipo física)
    t.dir += Math.PI + (Math.random()-0.5)*0.8;
  }

  // bate na parede interna
  if(dist < innerR){
    const nx = t.x / dist;
    const nz = t.z / dist;

    t.x = nx * innerR;
    t.z = nz * innerR;

    t.dir += Math.PI + (Math.random()-0.5)*0.8;
  }

}
// ===== POÇAS (ESCORREGAR) =====
if(stormState === "active"){
for(const puddle of puddles){

  const dx = p.x - puddle.x;
  const dz = p.z - puddle.z;

  if(Math.hypot(dx,dz) < puddle.radius){

    p.speed *= 0.992;
p.dir += (Math.random()-0.5)*0.015;

  }

}
}
// ===== BOOST PAD DETECT =====


for(const pad of boostPads){

  const dxBoost = p.x - pad.x;
  const dzBoost = p.z - pad.z;

  const distBoost = Math.hypot(dxBoost,dzBoost);

  if(distBoost < pad.radius){

    if(p.boostTime <= 0){

      p.boostTime = 1200; // 🔥 MAIS FORTE
      p.speed += 40;      // 🔥 impulso extra

    }

  }

}

// ===== CONTRA MÃO =====

// vetor tangente da pista
const tx = -p.z;
const tz = p.x;

// vetor frente do kart
const fx = Math.sin(p.dir);
const fz = Math.cos(p.dir);

// produto escalar
const dot = tx * fx + tz * fz;

p.wrongWay = dot < 0;
// ===== CHECKPOINT SYSTEM =====

const angle = Math.atan2(p.z, p.x);

let normalizedAngle = angle;
if (normalizedAngle < 0) normalizedAngle += Math.PI * 2;

// dividir pista em 4 setores
const sector = Math.floor(normalizedAngle / (Math.PI / 2));

// atualizar checkpoint
if (sector === p.checkpoint + 1) {
  p.checkpoint = sector;
}

// permitir loop do ultimo setor para o inicio
if (p.checkpoint === 3 && sector === 0) {

  if (!p.lastLapTrigger && !p.wrongWay) {

    p.lap++;
    p.checkpoint = 0;
    // 🌩️ ativa tempestade após primeira volta

    // 🌩️ DISPARO AUTOMÁTICO DE TEMPESTADE


  if (p.lap >= MAX_LAPS && !p.finished) {

  p.finished = true;

  p.finishTime = Date.now() - raceStartTime;

  const ranking = Object.values(players)
  .sort((a,b)=>(a.finishTime||999999)-(b.finishTime||999999))
  .map(p=>({
    id:p.id,
    name:p.name,
    time:p.finishTime || 0
  }));

  emitToGame("kart","race:results", ranking);

}

  }

  p.lastLapTrigger = true;

} else {

  p.lastLapTrigger = false;

}
    // ===== SPIN =====
if (p.spinTime > 0) {
  p.dir += 10 * dt;
  p.spinTime -= CONFIG.TICK;
}

// ===== BOOST =====
if (p.boostTime > 0) {

  p.speed += CONFIG.ACCEL * 2 * dt;

  p.boostTime -= CONFIG.TICK;

}

// ===== SHIELD =====
if (p.shieldTime > 0) {
  p.shieldTime -= CONFIG.TICK;
}
// ===== LIGHTNING SMALL =====
if (p.smallTime > 0) {
p.smallTime -= CONFIG.TICK;
}
    // ===== ITEM PICKUP =====
for (const itemId in items) {
  const it = items[itemId];
  if (!it.active || p.items.length >= 2) continue;

  const dx = p.x - it.x;
  const dz = p.z - it.z;

if (Math.hypot(dx, dz) < 8) {

  it.active = false;

  const slot = p.items.length;

  if(slot >= 2) break;

  p.items.push("rolling");

  setTimeout(() => {

    const totalPlayers = Object.keys(players).length;

    const newItem = getBalancedItem(
      p.position || totalPlayers,
      totalPlayers
    );

    p.items[slot] = newItem;

    io.to(p.id).emit("item:collected",{
      item:newItem,
      slot:slot
    });

  },900);

  setTimeout(()=>{ it.active=true },4000);

  break; // ⭐ ESSENCIAL

}
}
    /* ===== COLISÃO COM PISTA ===== */
    const dist = Math.hypot(p.x, p.z);

    if (dist < innerR || dist > outerR) {
      p.speed *= -0.4;

      const nx = p.x / dist;
      const nz = p.z / dist;

      const targetR = dist < innerR
        ? innerR + 0.5
        : outerR - 0.5;

      p.x = nx * targetR;
      p.z = nz * targetR;
    }
    // ===== COLISÃO COM OBSTÁCULOS =====



  }
  

  /* ===== COLISÃO ENTRE PLAYERS ===== */
  const ids = Object.keys(players);

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {

      const a = players[ids[i]];
      const b = players[ids[j]];

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);

      const minDist = PLAYER_RADIUS * 2;

      if (dist < minDist && dist > 0.0001) {
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = minDist - dist;

        a.x -= nx * overlap * 0.5;
        a.z -= nz * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.z += nz * overlap * 0.5;
// empurrão suave
const push = 8;

a.x -= nx * push;
a.z -= nz * push;

b.x += nx * push;
b.z += nz * push;

a.speed *= 0.85;
b.speed *= 0.85;
      }
    }
  }
for (let i = shells.length - 1; i >= 0; i--) {

const s = shells[i];

s.life -= CONFIG.TICK;

if (s.life <= 0) {
  shells.splice(i,1);
  continue;
}
let target = null;

if (s.type === "redShell") {

  const owner = players[s.owner];

  if (owner) {

    // ===== procurar 1º lugar =====
    let first = null;

 for (const id in players) {

  const p = players[id];

  const posP = (p.position !== undefined ? p.position : 99);
  const posF = (first && first.position !== undefined ? first.position : 99);

  if (!first || posP < posF) {
    first = p;
  }

}

    // ===== se quem lançou NÃO for o 1º =====
    if (first && first.id !== s.owner) {

      target = first;

    } else {

      // ===== se quem lançou for o 1º =====
      let bestDist = Infinity;

      for (const id in players) {

        if (id === s.owner) continue;

        const p = players[id];

        const dx = p.x - s.x;
        const dz = p.z - s.z;

        const dist = Math.hypot(dx, dz);

        if (dist < bestDist) {
          bestDist = dist;
          target = p;
        }

      }

    }

  }

}
for (let i = bananas.length - 1; i >= 0; i--) {

  const b = bananas[i];

  b.time -= CONFIG.TICK;

  for (const id in players) {

    const p = players[id];

 if (Math.hypot(p.x - b.x, p.z - b.z) < 7){

  if(p.shieldTime > 0){
    p.shieldTime = 0;
    bananas.splice(i,1);
    break;
  }

  if (p.spinTime <= 0) {
    p.spinTime = 1200;
  }

  bananas.splice(i,1);
  break;

}

  }

  if (b.time <= 0) bananas.splice(i,1);

}

if (s.type === "redShell") {

  if (target) {

    const angle = Math.atan2(target.x - s.x, target.z - s.z);

    const turnRate = 5 * dt;

    let diff = angle - s.dir;

    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    s.dir += diff * turnRate;

  } else {

const angleCenter = Math.atan2(s.z, s.x);

// tangente da pista
const trackDir = angleCenter + Math.PI / 2;

    let diff = trackDir - s.dir;

    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    s.dir += diff * 0.1;

  }

}
  // ===== mover =====
  s.x += Math.sin(s.dir) * s.speed * dt;
  s.z += Math.cos(s.dir) * s.speed * dt;



  // ===== COLISÃO COM PAREDE =====
const dist = Math.hypot(s.x, s.z);

if (dist < innerR || dist > outerR) {

if (s.type === "greenShell") {

const nx = s.x / dist;
const nz = s.z / dist;

const vx = Math.sin(s.dir);
const vz = Math.cos(s.dir);

const dot = vx * nx + vz * nz;

// reflexão perfeita
const rx = vx - 2 * dot * nx;
const rz = vz - 2 * dot * nz;

s.dir = Math.atan2(rx, rz);

// empurra shell para fora da parede
const push = 4;

if(dist < innerR){

s.x = nx * (innerR + push);
s.z = nz * (innerR + push);

}else{

s.x = nx * (outerR - push);
s.z = nz * (outerR - push);

}

}

}
// ===== ALERTA DE SHELL =====
for (const id in players) {

const p = players[id];

const dx = p.x - s.x;
const dz = p.z - s.z;

const dist = Math.hypot(dx,dz);

if(dist < 80){

// direção do shell
const vx = Math.sin(s.dir);
const vz = Math.cos(s.dir);

// direção para player
const tx = dx/dist;
const tz = dz/dist;

const dot = vx*tx + vz*tz;

// se shell está vindo
if(dot > 0.8){

io.to(id).emit("shell:warning",{
type:s.type
});

}

}

}
  // colisão com players
  for (const id in players) {
    if (id === s.owner) continue;
    const p = players[id];

  if (Math.hypot(p.x - s.x, p.z - s.z) < PLAYER_RADIUS + 1) {

  if(p.shieldTime > 0){
    p.shieldTime = 0;
    shells.splice(i,1);
    break;
  }

  p.spinTime = 1200;
  shells.splice(i, 1);
  break;

}
  }
}
// ===== REMOVER POÇAS =====
for(let i = puddles.length - 1; i >= 0; i--){

  puddles[i].time -= CONFIG.TICK;

  if(puddles[i].time <= 0){
    puddles.splice(i,1);
  }

}
for (let i = oilSpills.length - 1; i >= 0; i--) {

  const o = oilSpills[i];
    o.safeTime -= CONFIG.TICK;
  o.time -= CONFIG.TICK;

  for (const id in players) {

    const p = players[id];

if (Math.hypot(p.x - o.x, p.z - o.z) < 6) {

  if (o.safeTime > 0 && p.id === o.owner) {
    continue;
  }

  if (p.shieldTime <= 0 && p.spinTime <= 0) {
    p.spinTime = 1200;
  }

}

  }

  if (o.time <= 0) {
    oilSpills.splice(i, 1);
  }

}
// ===== REMOVER POÇAS =====
for(let i = puddles.length - 1; i >= 0; i--){

  puddles[i].time -= CONFIG.TICK;

  if(puddles[i].time <= 0){
    puddles.splice(i,1);
  }

}
const ranking = Object.values(players)
.sort((a,b)=>{

  let angleA = Math.atan2(a.z, a.x);
  let angleB = Math.atan2(b.z, b.x);

  if (angleA < 0) angleA += Math.PI * 2;
  if (angleB < 0) angleB += Math.PI * 2;

  const progressA = a.lap * (Math.PI*2) + angleA;
  const progressB = b.lap * (Math.PI*2) + angleB;

  if(progressA === progressB){

    const distA = Math.hypot(a.x,a.z);
    const distB = Math.hypot(b.x,b.z);

    return distA - distB;

  }

  return progressB - progressA;

});
ranking.forEach((p,i)=>{
  p.position = i+1;
});
// enviar tempestade pro client
const stormData = {
  tornadoes,
  lightningZones
};
  /* ===== STATE ===== */
const data = {
  players,
  items,
  shells,
  oilSpills,
  trackZones,
  raceStarted,
  bananas,
  lobby,
  lightningZones,
  storm: {
    tornadoes,
    lightningZones,
    puddles
  }
};
for (const id in io.sockets.sockets) {
  const s = io.sockets.sockets[id];

  if (s.game === "kart") {
    s.emit("state", data);
  }
}
}, CONFIG.TICK);

function addPlayer(socket){
/* ================= SOCKET ================= */
lobby.players.push({
  id: socket.id,
  name: "Jogador",
  icon: "cone"
});

// ===== HOST SYSTEM =====
socket.on("becomeHost", () => {

lobby.host = socket.id;

emitToGame("kart","lobby:update", lobby);

});
socket.on("race:restart",()=>{

if(socket.id !== lobby.host) return;

resetRace();

});
socket.on("leaveRace",()=>{

if(socket.id === lobby.host){

emitToGame("kart","forceLobby");

}else{

delete players[socket.id];

}

});
socket.on("item:swap",()=>{

const p = players[socket.id];

if(!p || p.items.length < 2) return;

// NÃO PERMITIR TROCAR SE TIVER PORTAL
if(p.items.includes("swapFirst")) return;

const temp = p.items[0];

p.items[0] = p.items[1];
p.items[1] = temp;

io.to(p.id).emit("item:swapHUD");

});



socket.on("setName", data => {

const player = lobby.players.find(p => p.id === socket.id);

if(player){

player.name = data.name.slice(0,16);
player.icon = data.icon;

}

emitToGame("kart","lobby:update", lobby);

});

  socket.emit("you", socket.id);

  emitToGame("kart","lobby:update", lobby);
  emitToGame("kart", "boostPads", boostPads);
const slot = startGrid[nextGridSlot % startGrid.length];

const p = createPlayer(socket.id);

p.x = slot.x;
p.z = slot.z;

// direção tangente correta da pista
p.dir = Math.atan2(-slot.z, slot.x);

players[socket.id] = p;

socket.on("startRace", data => {

if(socket.id !== lobby.host) return;

const botCount = parseInt(data.bots || 0);

for(let i=0;i<botCount;i++){

const id = "bot_"+i;

const p = createPlayer(id);

const slot = startGrid[nextGridSlot % startGrid.length];

p.x = slot.x;
p.z = slot.z;

// direção tangente correta
p.dir = Math.atan2(-slot.z, slot.x);

nextGridSlot++;

p.bot = true;
p.name = "Bot "+(i+1);

players[id] = p;

lobby.players.push({
id,
name:p.name,
icon:"cone"
});

}

raceCountdown = 5;
raceStartTime = Date.now();

emitToGame("kart","race:countdown",5);

});


nextGridSlot++;

  socket.on("input", data => {
    const p = players[socket.id];
    if (!p) return;

    p.input.w = data.w ? 1 : 0;
    p.input.s = data.s ? 1 : 0;
    p.input.a = data.a ? 1 : 0;
    p.input.d = data.d ? 1 : 0;
    p.input.drift = data.drift ? 1 : 0;
    p.input.back = data.back ? 1 : 0;
  });
socket.on("item:use", data => {

const p = players[socket.id];
const backwards = p.input.back === 1;
if (!p || p.items.length === 0) return;

let index = data && data.slot === 1 ? 1 : 0;

if(!p.items[index]) return;

const item = p.items[index];

// ===== GREEN / RED SHELL =====
if (item === "greenShell" || item === "redShell") {

const dir = backwards ? p.dir + Math.PI : p.dir;

shells.push({
id: Date.now()+Math.random(),
x: p.x + Math.sin(dir)*6,
z: p.z + Math.cos(dir)*6,
dir: dir,
speed: item==="greenShell"?170:140,
owner:p.id,
type:item,
life:6000
});

}

// ===== TRIPLE SHELL =====
// ===== TRIPLE SHELL =====
if(item==="tripleShell"){

// se ainda não ativou
if(p.tripleShells<=0){

p.tripleShells=3;

}else{

// dispara uma
const dir = backwards ? p.dir + Math.PI : p.dir;

shells.push({
id: Date.now()+Math.random(),
x: p.x + Math.sin(dir)*6,
z: p.z + Math.cos(dir)*6,
dir: dir,
speed:170,
owner:p.id,
type:"greenShell",
life:6000
});

p.tripleShells--;

}

// remover item quando acabar
if(p.tripleShells<=0){

p.items.splice(index,1);

}

io.to(p.id).emit("item:updateHUD",{
items:p.items,
triple:p.tripleShells
});

return;

}
// ===== LIGHTNING =====
if(item==="lightning"){

// efeito global no mapa
emitToGame("kart","lightningStrike");

// atingir todos jogadores
const targets = [];

for(const id in players){

  const other = players[id];

  if(other.id === p.id) continue;

  other.smallTime = 3500;

  targets.push({
    id: other.id,
    x: other.x,
    z: other.z
  });
}

emitToGame("kart","lightningHit",{ targets });

}
// ===== BANANA =====
if(item==="banana"){

for(let i=-1;i<=1;i++){

const angle = p.dir + i*0.25;

bananas.push({
id:Date.now()+Math.random(),
x:p.x-Math.sin(angle)*6,
z:p.z-Math.cos(angle)*6,
owner:p.id,
time:15000
});

}

}
// ===== OIL =====
if(item==="oil"){

oilSpills.push({
id:Date.now()+Math.random(),
x:p.x - Math.sin(p.dir)*6,
z:p.z - Math.cos(p.dir)*6,
owner:p.id,
safeTime:800,
time:12000
});

}

// ===== BOOST =====
if(item==="boost"){
p.boostTime = 1200;
}

if(item==="superBoost"){
p.boostTime = 3000;
p.speed = CONFIG.MAX_SPEED*2;
}

// ===== SHIELD =====
if(item==="shield"){
p.shieldTime = 5000;
}

// ===== PORTAL =====
if(item==="swapFirst"){

let first=null;

for(const id in players){

const pl=players[id];

if(!first || pl.position < first.position){
first=pl;
}

}

if(first && first.id!==p.id){

const tx=p.x;
const tz=p.z;

p.x=first.x;
p.z=first.z;

first.x=tx;
first.z=tz;

}

}

// remover item usado
p.items.splice(index,1);

// reorganizar slots
if(p.items.length===1){
p.items=[p.items[0]];
}

io.to(p.id).emit("item:updateHUD",{
items:p.items,
triple:p.tripleShells
});

});

socket.on("disconnect", () => {

  delete players[socket.id];


  lobby.players = lobby.players.filter(p => p.id !== socket.id);


 

  // ===== SE O HOST SAIU =====
  if(socket.id === lobby.host){

    lobby.host = null;

    // cancelar corrida
    raceStarted = false;
    raceCountdown = -1;

    // resetar corrida
    resetRace();

    // avisar todos voltarem pro lobby
    emitToGame("kart", "lobby:update", lobby);

  }

  emitToGame("kart","lobby:update", lobby);

});

  console.log("Player entrou no KART:", socket.id);
}

function resetRace(){
  stormTriggered = false;
  raceStarted = false;
  raceCountdown = 5;
  raceStartTime = Date.now();

// ===== RESET CLIMA =====
stormState = "idle";
stormTimer = 20000;

tornadoes.length = 0;
lightningZones.length = 0;
puddles.length = 0;

windGustActive = false;
windGustTimer = 5000;
windGustForce = 0;

// avisar clientes limpar tudo
emitToGame("kart","storm:end");
  let i = 0;

  for(const id in players){

    const p = players[id]; // ✅ AQUI define p

    const slot = startGrid[i % startGrid.length];

    p.x = slot.x;
    p.z = slot.z;
    p.dir = Math.atan2(-slot.z, slot.x);

    p.speed = 0;

    p.lap = 0;
    p.checkpoint = 0;
    p.lastLapTrigger = false;
    p.wrongWay = false;

    p.items = [];
    p.spinTime = 0;
    p.boostTime = 0;
    p.smallTime = 0;
    p.shieldTime = 0;
  // ===== RESET BOT AI =====
p.waypoint = 0;
p.targetBoost = false;
p.boostDecisionCooldown = 0;

// limpar input
p.input = { w:0, s:0, a:0, d:0, drift:0, back:0 };
    // ✅ AGORA SIM correto
    p.finished = false;
    p.finishTime = 0;

    i++;
  }

  shells.length = 0;
  bananas.length = 0;
  oilSpills.length = 0;

  emitToGame("kart","race:reset");
  emitToGame("kart","race:countdown", 5);
 
}
 
return {
  addPlayer
};
}