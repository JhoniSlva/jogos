module.exports = function(io){

  const players = {};
let hostId = null;
let started = false;
let gameMode = "team";
const weapons = {
  pistol1: {type:"secondary", ammo:12},
  pistol2: {type:"secondary", ammo:15},

  smg1: {type:"primary", ammo:30},
  smg2: {type:"primary", ammo:25},

  rifle1: {type:"primary", ammo:30},
  rifle2: {type:"primary", ammo:30},

  sniper: {type:"primary", ammo:5},
  marshal: {type:"primary", ammo:8},

  shotgun1: {type:"primary", ammo:6},
  shotgun2: {type:"primary", ammo:8},

  shield: {type:"armor", ammo:0}
};
const weaponDamage = {
  pistol1: 10,
  pistol2: 60,

  smg1: 15 ,
  smg2: 17,

  rifle1: 20,
  rifle2: 17,

  sniper: 150,
  marshal: 101,

  shotgun1: 70,
  shotgun2: 60,

  shield: 5,
  knife: 25
};
  // ===== CONFIG =====
  const TICK = 1000/60;
  const SPEED = 0.15;
  const MAP_SIZE = 40;
  const PLAYER_RADIUS = 0.6;
const obstacles = [];
  function emitAll(event,data){
    for(const id in io.sockets.sockets){
      const s = io.sockets.sockets[id];
      if(s.game==="fps") s.emit(event,data);
    }
  }
  function sendLobby(){
  emitAll("lobbyUpdate",{
    players:Object.values(players),
    hostId,
    started,
    gameMode
  });
}
function addObstacle(x,z,w,d){
  obstacles.push({
    x,
    z,
    w: w/2,
    d: d/2
  });
}
// ===== BORDAS =====
addObstacle(0,-40,80,2);
addObstacle(0,40,80,2);
addObstacle(-40,0,2,80);
addObstacle(40,0,2,80);

// ===== SPAWN =====
addObstacle(-25,0,2,20);
addObstacle(25,0,2,20);

// ===== LADOS =====
addObstacle(-10,-15,20,2);
addObstacle(-10,15,20,2);
addObstacle(10,-15,20,2);
addObstacle(10,15,20,2);

// ===== CAIXAS =====
addObstacle(-10,0,4,4);
addObstacle(10,0,4,4);

// ===== LOCKERS =====
addObstacle(-18,-10,6,2);
addObstacle(-18,10,6,2);

// ===== COVERS EM L (CORRIGIDOS) =====

// norte
addObstacle(-18,-28,6,2);
addObstacle(-18,-28,2,6);

addObstacle(18,-28,6,2);
addObstacle(18,-28,2,6);

// sul
addObstacle(-18,28,6,2);
addObstacle(-18,28,2,6);

addObstacle(18,28,6,2);
addObstacle(18,28,2,6);

// oeste
addObstacle(-28,-18,2,6);
addObstacle(-28,-18,6,2);

addObstacle(-28,18,2,6);
addObstacle(-28,18,6,2);

// leste
addObstacle(28,-18,2,6);
addObstacle(28,-18,6,2);

addObstacle(28,18,2,6);
addObstacle(28,18,6,2);
function validSpawn(x,z){

  const r = 1.2;

  // evita piscina
  if(
    x > -8 && x < 8 &&
    z > -6 && z < 6
  ){
    return false;
  }

  // evita obstáculos
  for(const o of obstacles){

    const dx = Math.abs(x - o.x);
    const dz = Math.abs(z - o.z);

    if(dx < o.w + r && dz < o.d + r){
      return false;
    }
  }

  // evita nascer em cima de player
  for(const pid in players){

    const p = players[pid];

    const dist = Math.hypot(
      x - p.x,
      z - p.z
    );

    if(dist < 3){
      return false;
    }
  }

  return true;
}
function respawnPlayer(p){

let x = 0;
let z = 0;

for(let i=0;i<80;i++){

 if(gameMode === "dm"){

 x = -30 + Math.random()*60;

}else if(p.team === "ct"){

 x = -34 + Math.random()*10;

}else{

 x = 24 + Math.random()*10;

}

  z = -30 + Math.random()*60;

  if(validSpawn(x,z)){
    p.x = x;
    p.z = z;
    p.y = 2;
    p.vy = 0;
    p.grounded = true;
   p.primary = null;
p.secondary = null;
p.equipped = "knife";
p.ammo = 0;
p.maxAmmo = 0;
p.reload = 0;
p.cooldown = 0;
p.shield = 0;
    p.hp = 100;
    p.spawnProt = 300;
p.shield = 100;
p.abilityShield = 0;
p.fireAmmo = 0;
p.burning = 0;
p.speedBoost = 0;
p.slow = 0;
p.jumpBoost = 0;
p.regen = 0;
p.reveal = 0;
    return;
  }
}

/* fallback */
p.x = p.team === "ct" ? -30 : 30;
p.z = 0;
p.y = 2;
p.hp = 100;
p.vy = 0;
p.grounded = true;
}
  // ===== PLAYER CREATE =====
function createPlayer(id){

let x = 0;
let z = 0;

for(let i=0;i<50;i++){

  if(Math.random() < 0.5){
    x = -30 + Math.random()*10; // CT lado esquerdo
  }else{
    x = 20 + Math.random()*10;  // TR lado direito
  }

  z = -30 + Math.random()*60;

  if(validSpawn(x,z)){
    break;
  }
}

  return {
    id,
    x,
    y: 2,
    z,
    rotY:0,
    rotX:0,
    hp:100,
    healDelay:0,
    shield:100,
    abilityShield:0,
abilityShieldMax:100,
    input:{w:0,s:0,a:0,d:0},
    ammo:30,
    maxAmmo:30,
    cooldown:0,
    reload:0,
    reveal:0,
    vy:0,
    shotsFired:0,
    grounded:true,
    primary: null,
    secondary: null,
    equipped: "knife",
    money: 1000,
    name:"PLAYER",
kills:0,
deaths:0,
  killStreak:0,
  powers:[ "💉"],
coolE:0,
coolC:0,
ult:0,
    crouching: false,
    team:null,
ready:false,
host:false,
spawnProt:0,
    // ADICIONE ISSO
    vx:0,
    
fireAmmo:0,
fireActive:false,
burning:0,
burnTick:60,
speedBoost:0,
slow:0,
jumpBoost:0,
regen:0,
healActive:0,
healTick:0,
healResist:0,
    vz:0
  };
}

  // ===== RAYCAST (SIMPLES) =====
function shoot(shooter,data){

    const range = 50;

const useRotY =
  (data && data.rotY !== undefined)
    ? data.rotY
    : shooter.rotY;

const useRotX =
  (data && data.rotX !== undefined)
    ? data.rotX
    : shooter.rotX;

let dir = {
  x: -Math.sin(useRotY) * Math.cos(useRotX),
  y: -Math.sin(useRotX),
  z: -Math.cos(useRotY) * Math.cos(useRotX)
};

let gunName = "knife";

if(shooter.equipped === "primary" && shooter.primary){
  gunName = shooter.primary.name;
}
if(shooter.equipped === "secondary" && shooter.secondary){
  gunName = shooter.secondary.name;
}

const moving =
  shooter.input.w ||
  shooter.input.a ||
  shooter.input.s ||
  shooter.input.d;

const aiming =
  data && data.aiming === true;

let precise = false;

if(gunName === "sniper"){
   precise = aiming;
}
else if(gunName === "marshal"){
   precise = aiming;
}
if(!precise){

let spread = 0.0035;
spread += (shooter.shotsFired || 0) * 0.0018;
// andando
if(moving) spread = 0.016;

// crouch melhora
if(shooter.crouching) spread *= 0.65;

// rifles
if(gunName.includes("rifle")){
    spread *= 0.85;
}

// smg
if(gunName.includes("smg")){
    spread *= 1.25;
}

// pistola
if(gunName.includes("pistol")){
    spread *= 0.9;
}

// shotgun
if(gunName.includes("shotgun")){
    spread *= 4.0;
}

// sniper no-scope
if(gunName === "sniper" && !aiming){
    spread = 0.085;
}

// marshal no-scope
if(gunName === "marshal" && !aiming){
    spread = 0.045;
}

// scoped sniper laser
if(gunName === "sniper" && aiming){
    spread = 0.0002;
}

// scoped marshal
if(gunName === "marshal" && aiming){
    spread = 0.0008;
}
  dir.x += (Math.random()-0.5) * spread;
  dir.y += (Math.random()-0.5) * spread;
  dir.z += (Math.random()-0.5) * spread;

  const len = Math.sqrt(
    dir.x*dir.x +
    dir.y*dir.y +
    dir.z*dir.z
  );

  dir.x /= len;
  dir.y /= len;
  dir.z /= len;
}

    for(const id in players){
      if(id === shooter.id) continue;

      const target = players[id];
      if(
 gameMode === "team" &&
 shooter.team &&
 target.team &&
 shooter.team === target.team
){
 continue;
}
        if(target.spawnProt > 0) continue;
     const dx = target.x - shooter.x;

// centro real do corpo
const shooterCenterY = shooter.crouching ? 1.6 : 2.0;
const targetCenterY  = target.crouching ? 1.6 : 2.0;

const dy = targetCenterY - shooterCenterY;

const dz = target.z - shooter.z;

      const proj = dx*dir.x + dy*dir.y + dz*dir.z;

      if(proj < 0 || proj > range) continue;

      const closestX = shooter.x + dir.x * proj;
      const closestY = shooter.y + dir.y * proj;
      const closestZ = shooter.z + dir.z * proj;

      const hitY = target.crouching ? 1.6 : 2.0;

const dist = Math.sqrt(
(target.x - closestX)**2 +
(hitY - closestY)**2 +
(target.z - closestZ)**2
);
      // colisão simples com paredes
if(
  Math.abs(target.x) > 38 ||
  Math.abs(target.z) > 38
){
  continue;
}
function blocked(x1,z1,x2,z2){

  const steps = 20;

  for(let i=0;i<=steps;i++){
    const t = i/steps;

    const x = x1 + (x2-x1)*t;
    const z = z1 + (z2-z1)*t;

    // colisão com TODOS obstáculos
    for(const o of obstacles){

      const dx = Math.abs(x - o.x);
      const dz = Math.abs(z - o.z);

      if(dx < o.w && dz < o.d){
        return {hit:true,x,z};
      }
    }
  }

  return {hit:false};
}
const block = blocked(shooter.x, shooter.z, target.x, target.z);

const hitRadius =
target.crouching ? 0.55 : 0.75;

if(dist < hitRadius && !block.hit){
  let gunName = null;

if(shooter.equipped === "primary" && shooter.primary){
  gunName = shooter.primary.name;
}
else if(shooter.equipped === "secondary" && shooter.secondary){
  gunName = shooter.secondary.name;
}

// dano da arma
let damage = weaponDamage[gunName] || 25;

// altura relativa ao chão do player
const groundY = target.y - (target.crouching ? 1.2 : 2.0);
const hitHeight = closestY - groundY;

/*
ALTURAS REAIS:

Perna = 0.0 até 0.9
Corpo = 0.9 até 1.65
Cabeça = 1.65+
*/

// HEADSHOT
if(hitHeight >= 1.65){
  damage *= 1.8;
}

// PERNA
else if(hitHeight <= 0.9){
  damage *= 0.75;
}

// CORPO = normal

// CORPO = normal

// CORPO = normal

damage = Math.round(damage);
if(target.healResist > 0){
   damage *= 0.5;
}
damage = Math.round(damage);
// ===== SHIELD PRIMEIRO =====
let remaining = damage;
if(target.abilityShield > 0){

 const absorbed = Math.min(target.abilityShield, remaining);

 target.abilityShield -= absorbed;
 remaining -= absorbed;

 if(target.abilityShield <= 0){

   target.abilityShield = 0;
   target.coolE = 900;

   io.to(target.id).emit("shieldBubble",{
     active:false
   });

 }

}

if(target.shield > 0){

  const absorbed = Math.min(target.shield, remaining);

  target.shield -= absorbed;
  remaining -= absorbed;
}

// ===== VIDA DEPOIS =====
if(remaining > 0){
  target.hp -= remaining;
if(shooter.fireActive && shooter.fireAmmo > 0){

 target.burning = 420;
 target.burnTick = 60;

 shooter.fireAmmo--;

 io.to(target.id).emit("burnVictim");

 io.to(shooter.id).emit("fireState",{
   active:true,
   ammo:shooter.fireAmmo
 });

 if(shooter.fireAmmo <= 0){
   shooter.fireActive = false;
   shooter.coolE = 700;

   io.to(shooter.id).emit("fireState",{
     active:false,
     ammo:0
   });
 }

}
  target.healDelay = 360;
}

io.to(shooter.id).emit("damageHit", {
  damage: damage,
  x: target.x,
  y: target.y + 3.4,
  z: target.z
});

io.to(target.id).emit("gotHit",{
  fromX: shooter.x,
  fromZ: shooter.z
});
  target.hit = true;

if(target.hp <= 0){
shooter.kills++;
shooter.ult += 10;
if(shooter.ult > 100) shooter.ult = 100;
shooter.killStreak++;

target.deaths++;
target.killStreak = 0;

emitAll("multiKill",{
  name: shooter.name || "PLAYER",
  streak: shooter.killStreak
});

emitAll("killFeed",{
  killer: shooter.name || "PLAYER",
  victim: target.name || "PLAYER",
  weapon: gunName || "rifle"
});

updateScore();
respawnPlayer(target);
}

}
    }
  }
function useCommonPower(p,power){

// se já estiver ativo não usa de novo
if(
p.fireAmmo > 0 ||
p.speedBoost > 0 ||
p.jumpBoost > 0 ||
p.regen > 0
){
 if(power==="🔥"||power==="⚡"||power==="👟"||power==="🩹") return;
}

// 🔥 balas incendiárias
if(power === "🔥"){

 let magSize = 12;

 if(p.equipped === "primary" && p.primary){
   magSize = p.primary.ammo;
}
 else if(p.equipped === "secondary" && p.secondary){
   magSize = p.secondary.ammo;
}

 p.fireAmmo = magSize;
 p.fireActive = true;

 io.to(p.id).emit("fireState",{
   active:true,
   ammo:p.fireAmmo
 });

}

// ⚡ speed boost
else if(power === "⚡"){

 p.speedBoost = 300; // 5 segundos (60 ticks)
 p.coolE = 0;       // cooldown só depois

 io.to(p.id).emit("speedState",{
   active:true,
   time:300
 });

}

// 💉 cura instantânea
else if(power === "💉"){

 if(p.hp >= 100 && p.shield >= 100) return;

 p.healActive = 300;   // 5 segundos
 p.healTick = 0;
 p.healResist = 300;

 p.coolE = 0; // cooldown só no final

}

// 🛡️ shield
else if(power === "🛡️"){

 if(p.abilityShield > 0) return;

 p.abilityShield = 100;
 p.coolE = 0; // cooldown só ao quebrar

 io.to(p.id).emit("shieldBubble",{
   active:true,
   hp:100
 });

}

// ❄️ slow inimigo
else if(power === "❄️"){

 let near=null,best=9999;

 for(const id in players){
   const e = players[id];
   if(e.id===p.id) continue;
   if(gameMode==="team" && e.team===p.team) continue;

   const dist=Math.hypot(e.x-p.x,e.z-p.z);

   if(dist<best){
     best=dist;
     near=e;
   }
 }

 if(near) near.slow = 180;

 p.coolE = 900;
}

// 👟 super pulo
else if(power === "👟"){
 p.jumpBoost = 240;
 p.coolE = 850;
}

// 🔋 reload instantâneo
else if(power === "🔋"){

 if(p.primary) p.primary.ammo = p.primary.maxAmmo;
 if(p.secondary) p.secondary.ammo = p.secondary.maxAmmo;

 p.coolE = 500;
}

// 👁️ reveal mapa
else if(power === "👁️"){
 p.reveal = 180;
 p.coolE = 850;
}

// 🩹 regen rápida
else if(power === "🩹"){
 p.regen = 300;
 p.coolE = 900;
}

// 💨 dash
else if(power === "💨"){

 const nx = p.x + -Math.sin(p.rotY) * 5;
 const nz = p.z + -Math.cos(p.rotY) * 5;

 if(validSpawn(nx,nz)){
   p.x = nx;
   p.z = nz;
 }

 p.coolE = 500;
}


io.to(p.id).emit("powerUsedFX",{power});
}
  // 🔪 👉 COLOCA AQUI EMBAIXO
function knifeAttack(player){

  const range = 2.5;

const dir = {
  x: -Math.sin(player.rotY),
  z: -Math.cos(player.rotY)
};

  for(const id in players){
    if(id === player.id) continue;

    const target = players[id];
    if(
 gameMode === "team" &&
 player.team &&
 target.team &&
 player.team === target.team
){
 continue;
}
    if(target.spawnProt > 0) continue;
    const dx = target.x - player.x;
    const dz = target.z - player.z;
    const dy = Math.abs(target.y - player.y);
if(dy > 1.4) continue;

    const dist = Math.sqrt(dx*dx + dz*dz);

    if(dist > range) continue;

    const dot = dx*dir.x + dz*dir.z;
    if(dot < 0) continue;

  const damage = weaponDamage.knife || 25;

let left = damage;

if(target.abilityShield > 0){

 const abs = Math.min(target.abilityShield,left);

 target.abilityShield -= abs;
 left -= abs;

 if(target.abilityShield <= 0){
   target.abilityShield = 0;
   target.coolE = 900;
 }

}

if(left > 0){
 target.hp -= left;
}
target.healDelay = 360;

io.to(player.id).emit("damageHit", {
  damage: damage,
  x: target.x,
  y: target.y + 2,
  z: target.z,
  melee: true
});

if(target.hp <= 0){

player.kills++;
player.ult += 10;
if(player.ult > 100) player.ult = 100;
player.killStreak++;

target.deaths++;
target.killStreak = 0;

 emitAll("killFeed",{
   killer: player.name || "PLAYER",
   victim: target.name || "PLAYER",
   weapon: "knife"
 });
emitAll("multiKill",{
 name: player.name || "PLAYER",
 streak: player.killStreak
});
 updateScore();

 respawnPlayer(target);
}
  }
}

  // ===== LOOP PRINCIPAL =====
  setInterval(()=>{

    for(const id in players){
      const p = players[id];
      // queimando
      if(p.burning > 0){

   p.burning--;

   p.burnTick--;

   if(p.burnTick <= 0){

     p.burnTick = 60;
     p.hp -= 1;

     io.to(p.id).emit("burnTick");

     if(p.hp <= 0){
       p.deaths++;
       respawnPlayer(p);
     }

   }

 }
if(p.burning > 0){

  p.burning--;
  p.burnTick--;

  if(p.burnTick <= 0){

    p.hp -= 1;
    p.burnTick = 60;

    io.to(p.id).emit("powerUsedFX",{power:"🔥"});
  }

if(p.hp <= 0){
 p.deaths++;
 p.killStreak = 0;
 p.hp = 0;
 updateScore();
 respawnPlayer(p);
}
}
      if(p.reveal > 0) p.reveal--;
      if(p.coolE > 0) p.coolE--;
      if(p.healResist > 0) p.healResist--;
if(p.coolC > 0) p.coolC--;
      // regen de vida após 10 segundos sem dano
if(p.healDelay > 0){

  p.healDelay--;

}else{

  if(p.hp > 0 && p.hp < 100){

    p.hp += 0.45;

    if(p.hp > 100){
      p.hp = 100;
    }

  }

}
        players[id].hit = false;
        const forwardX = -Math.sin(p.rotY);
        const forwardZ = -Math.cos(p.rotY);

        const rightX = Math.sin(p.rotY + Math.PI/2);
        const rightZ = Math.cos(p.rotY + Math.PI/2);

let moveX = 0;
let moveZ = 0;
p.shotsFired *= 0.82;
if(p.healActive > 0){

 p.healActive--;
 p.healTick++;

 // cura a cada 6 ticks
 if(p.healTick >= 6){

   p.healTick = 0;

   if(p.hp < 100){
     p.hp += 3;
     if(p.hp > 100) p.hp = 100;
   }

   if(p.shield < 100){
     p.shield += 3;
     if(p.shield > 100) p.shield = 100;
   }

 }

 // terminou
 if(
   p.healActive <= 0 ||
   (p.hp >= 100 && p.shield >= 100)
 ){

   p.healActive = 0;
   p.healResist = 0;
   p.coolE = 850;

 }

}
if(p.regen > 0){
 p.regen--;

 if(p.hp < 100 && p.regen % 20 === 0){
   p.hp += 2;
   if(p.hp > 100) p.hp = 100;
 }
}
if(p.shotsFired < 0.05) p.shotsFired = 0;
if(p.input.w){
  moveX += forwardX;
  moveZ += forwardZ;
}
if(p.input.s){
  moveX -= forwardX;
  moveZ -= forwardZ;
}
if(p.input.a){
  moveX -= rightX;
  moveZ -= rightZ;
}
if(p.input.d){
  moveX += rightX;
  moveZ += rightZ;
}
if(p.cooldown > 0) p.cooldown--;
if(p.spawnProt > 0) p.spawnProt--;
if(p.reload > 0){
  p.reload--;

if(p.reload === 0){

  // 🔥 RECARREGA SÓ A PRIMÁRIA POR ENQUANTO
  if(p.primary && p.primary.ammo < p.primary.maxAmmo){
    p.primary.ammo = p.primary.maxAmmo;
  }
  else if(p.secondary && p.secondary.ammo < p.secondary.maxAmmo){
    p.secondary.ammo = p.secondary.maxAmmo;
  }

}
}
// ===== PISCINA =====
const inPool = (
  p.x > -7 && p.x < 7 &&
  p.z > -5 && p.z < 5
);

if(inPool){
  moveX *= 0.2;
  moveZ *= 0.2;
}
if(!p.grounded){
  p.vy -= 0.01;
  p.y += p.vy;

  if(p.y <= 2){
    p.y = 2;
    p.vy = 0;
    p.grounded = true;
  }
}
// 🔥 ALTURA FINAL (ÚNICA FONTE DE VERDADE)
if(p.grounded){

  const inPool = (
    p.x > -7 && p.x < 7 &&
    p.z > -5 && p.z < 5
  );

  if(inPool){
    p.y = 1.0;
  }else if(p.crouching){
    p.y = 1.2;
  }else{
    p.y = 2;
  }

}

let len = Math.sqrt(moveX*moveX + moveZ*moveZ);
if(len > 0){
  moveX /= len;
  moveZ /= len;
}
let moveSpeed = SPEED;

if(p.speedBoost > 0){
   moveSpeed *= 1.85;
}

if(p.slow > 0){
   moveSpeed *= 0.55;
}

if(p.speedBoost > 0){

 p.speedBoost--;

 if(p.speedBoost <= 0){

   p.coolE = 800;

   io.to(p.id).emit("speedState",{
     active:false
   });

 }

}
if(p.slow > 0){
 p.slow--;
}

let newX = p.x + moveX * moveSpeed;
let newZ = p.z + moveZ * moveSpeed;
// ===== COLISÃO GLOBAL =====
function collide(x,z){

  const r = PLAYER_RADIUS;

  for(const o of obstacles){

    const dx = Math.abs(x - o.x);
    const dz = Math.abs(z - o.z);

    if(dx < o.w + r && dz < o.d + r){
      return true;
    }
  }

  return false;
}
// só aplica se NÃO colidir
if(!collide(newX, p.z)){
  p.x = newX;
}
if(!collide(p.x, newZ)){
  p.z = newZ;
}     // limite mapa
      p.x = Math.max(-MAP_SIZE,Math.min(MAP_SIZE,p.x));
      p.z = Math.max(-MAP_SIZE,Math.min(MAP_SIZE,p.z));
    }

    emitAll("state",{players});

  },TICK);
  
function updateScore(){

let ct = 0;
let tr = 0;

for(const id in players){

 const p = players[id];

 if(p.team === "ct") ct += p.kills;
 if(p.team === "tr") tr += p.kills;
}

if(gameMode === "team"){

 emitAll("scoreUpdate",{
   mode:"team",
   ct,
   tr
 });

 if(ct >= 40) endMatch("CT WINS");
 if(tr >= 40) endMatch("TR WINS");

}else{

 let best = null;

 for(const id in players){
   const p = players[id];

   if(!best || p.kills > best.kills){
     best = p;
   }
 }

emitAll("scoreUpdate",{
  mode:"dm",
  leader: best ? best.name : "PLAYER",
  kills: best ? best.kills : 0
});

 if(best && best.kills >= 20){
   endMatch(best.name + " WINS");
 }

}

}

function endMatch(winner){

started = false;

const ranking =
Object.values(players)
.sort((a,b)=>b.kills-a.kills)
.map(p=>({
 name:p.name,
 kills:p.kills
}));

emitAll("matchEnded",{
 winner,
 ranking
});

}
  return {

    addPlayer(socket){

      players[socket.id] = createPlayer(socket.id);

      socket.emit("init", players[socket.id]);
      if(started){
  socket.emit("matchStarted");
}

      socket.on("input",(data)=>{
        const p = players[socket.id];
        if(!p) return;

        p.input = data.input;
        p.rotY = data.rotY;
        p.rotX = data.rotX;
        if(data.weapon){
         p.equipped = data.weapon;
  }
      });
socket.on("usePower",(slot)=>{

const p = players[socket.id];
if(!p) return;

// COMMON (E)
if(slot === 1){

 if(p.coolE > 0) return;

 const power = p.powers[0];

 useCommonPower(p,power);
}

// RARE (C)
if(slot === 2){

 if(p.coolC > 0) return;

 p.coolC = 1200;

}

// ULTIMATE (X)
if(slot === 3){

 if(p.ult < 100) return;

 p.ult = 0;

}

});
socket.on("requestScoreboard",()=>{

function sortList(arr){
return arr.sort((a,b)=>{
if(b.kills !== a.kills) return b.kills-a.kills;
return a.deaths-b.deaths;
});
}

if(gameMode === "team"){

const ct = [];
const tr = [];

for(const id in players){

const p = players[id];

const obj = {
name:p.name || "PLAYER",
kills:p.kills || 0,
deaths:p.deaths || 0
};

if(p.team === "ct") ct.push(obj);
if(p.team === "tr") tr.push(obj);

}

socket.emit("scoreboardData",{
mode:"team",
ct: sortList(ct),
tr: sortList(tr)
});

}else{

const list = [];

for(const id in players){

const p = players[id];

list.push({
name:p.name || "PLAYER",
kills:p.kills || 0,
deaths:p.deaths || 0
});

}

socket.emit("scoreboardData",{
mode:"dm",
list: sortList(list)
});

}

});
socket.on("crouch",(state)=>{
  const p = players[socket.id];
  if(p){
    p.crouching = state;
  }
});
socket.on("setMode",(mode)=>{

  if(socket.id !== hostId) return;
  if(started) return;

  if(mode !== "team" && mode !== "dm") return;

  gameMode = mode;

  for(const id in players){
    players[id].ready = false;
    players[id].team = null;
  }

  sendLobby();
});
socket.on("beHost",()=>{
 const p = players[socket.id];
 if(!p) return;

 if(!hostId){
   hostId = socket.id;
   p.host = true;
   sendLobby();
 }
});
socket.on("setName",(name)=>{
 const p = players[socket.id];
 if(!p) return;

 p.name = String(name).slice(0,14);
 sendLobby();
});

socket.on("backLobby",()=>{

 started = false;

 for(const id in players){
   players[id].ready = false;
   players[id].kills = 0;
   players[id].deaths = 0;
 }

 emitAll("backLobby");
 sendLobby();

});
socket.on("chooseTeam",(team)=>{
 const p = players[socket.id];
 if(!p) return;

 if(started) return;

if(
 team !== "ct" &&
 team !== "tr" &&
 team !== "dm"
) return;

 if(p.ready) return;

 p.team = team;

 sendLobby();
});
socket.on("toggleReady",()=>{
 const p = players[socket.id];
 if(!p) return;

 p.ready = !p.ready;
 sendLobby();
});
socket.on("startRoulette",()=>{

if(socket.id !== hostId) return;

for(const id in players){

  if(!players[id].ready) return;

  if(gameMode === "team"){
    if(!players[id].team) return;
  }

}

emitAll("startRoulette");

setTimeout(()=>{
//PODERES
const commonPowers = [

//  "🔥", // balas incendiárias
//  "⚡", // speed boost
 "💉", // cura instantânea
// "🛡️", // shield

];

const rarePowers = [

"💣", // granada forte
"🚀", // rocket dash
"🎯", // precisão perfeita
"☠️", // poison bullets
"🌀", // teleport curto
"🧲", // puxar inimigo
"🕶️", // invisível curto
"📡", // radar total
"⚔️", // faca forte
"🪓"  // dano melee++

];

const epicPowers = [

"🌩️", // tempestade elétrica
"☄️", // meteor strike
"👑", // god mode 5s
"🐉", // dragon fire
"💀", // one shot curto
"🛸", // gravidade zero
"🔥🔥", // inferno area
"⏳", // slow motion global
"🧬", // revive instantâneo
"⚛️"  // explosão nuclear

];

const result = {};

for(const id in players){

result[id] = [];

const common =
commonPowers[
Math.floor(Math.random()*commonPowers.length)
];

const rare =
rarePowers[
Math.floor(Math.random()*rarePowers.length)
];

const epic =
epicPowers[
Math.floor(Math.random()*epicPowers.length)
];

result[id].push(common); // slot 1
result[id].push(rare);   // slot 2
result[id].push(epic);   // slot 3

players[id].powers = result[id];

}

emitAll("rouletteResult",result);

setTimeout(()=>{

started = true;

for(const id in players){
 players[id].kills = 0;
 players[id].deaths = 0;
}

emitAll("matchStarted");
sendLobby();

},2200);

},3500);

});
socket.on("buyWeapon",(name)=>{

  const p = players[socket.id];
  if(!p) return;

  const w = weapons[name];
  if(!w) return;
if(w.type === "armor"){
  p.shield = 100;
  return;
}
  if(w.type === "primary"){
    if(p.primary) return; // já tem
    p.primary = {name, ammo:w.ammo, maxAmmo:w.ammo};
  }

  if(w.type === "secondary"){
    if(p.secondary) return;
    p.secondary = {name, ammo:w.ammo, maxAmmo:w.ammo};
  }
});
socket.on("sellWeapon",(type)=>{

  const p = players[socket.id];
  if(!p) return;

  if(type === "primary"){
    p.primary = null;
  }

  if(type === "secondary"){
    p.secondary = null;
  }
});
      socket.on("jump",()=>{
  const p = players[socket.id];
  if(p && p.grounded){
    p.vy = p.jumpBoost > 0 ? 0.50 : 0.2;
    p.grounded = false;
  }
});

socket.on("shoot",(data)=>{
  const p = players[socket.id];
  if(!p) return;

 const weaponType = data && data.weapon ? data.weapon : null;

  let weapon = null;

  if(weaponType === "primary") weapon = p.primary;
  if(weaponType === "secondary") weapon = p.secondary;

  if(!weapon) return;

  if(p.cooldown > 0) return;
  if(p.reload > 0) return;
  if(weapon.ammo <= 0) return;

  // 🔥 CONSOME MUNIÇÃO CORRETA
weapon.ammo--;
p.shotsFired = (p.shotsFired || 0) + 1;

// cooldown da arma
let fireDelay = 8;

if(weaponType === "primary") fireDelay = 5;
if(weaponType === "secondary") fireDelay = 10;

// speed power
if(p.speedBoost > 0){
   fireDelay *= 0.35;
}

p.cooldown = Math.max(2, fireDelay|0);

shoot(p,data);

  emitAll("shootFX",{
    id: p.id,
    x: p.x,
    y: p.y,
    z: p.z,
    rotY: p.rotY,
    rotX: p.rotX
  });

});

// 🔪 👉 COLOCA EXATAMENTE AQUI
socket.on("knife",()=>{

  const p = players[socket.id];
  if(!p) return;

  if(p.cooldown > 0) return;

  p.cooldown = 20;

  knifeAttack(p);

});
socket.on("reload",()=>{
  const p = players[socket.id];
  if(!p) return;

  if(p.reload > 0) return;
if(p.fireActive){
   p.fireActive = false;
   p.fireAmmo = 0;
   p.coolE = 700;

   io.to(p.id).emit("fireState",{
      active:false,
      ammo:0
   });
}
  // 🔥 VERIFICA ARMA ATUAL
  let needsReload = false;

  if(p.primary && p.primary.ammo < p.primary.maxAmmo){
    needsReload = true;
  }

  if(p.secondary && p.secondary.ammo < p.secondary.maxAmmo){
    needsReload = true;
  }

  if(!needsReload) return;

  p.reload = 60;
});

 socket.on("disconnect",()=>{

 delete players[socket.id];

if(socket.id === hostId){

  hostId = null;

  for(const pid in players){
    players[pid].host = false;
  }

  for(const pid in players){
    hostId = pid;
    players[pid].host = true;
    break;
  }
}

 sendLobby();
});
sendLobby();
    }
    
  };
};