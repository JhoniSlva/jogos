module.exports = function(io){

  const players = {};

  // ===== CONFIG =====
  const TICK = 1000/60;
  const SPEED = 0.15;
  const MAP_SIZE = 40;

  function emitAll(event,data){
    for(const id in io.sockets.sockets){
      const s = io.sockets.sockets[id];
      if(s.game==="fps") s.emit(event,data);
    }
  }

  // ===== PLAYER CREATE =====
function createPlayer(id){

     let x, z;

  if(Math.random() < 0.5){
    // CT
    x = -25;
    z = (Math.random()*20)-10;
  }else{
    // TR
    x = 25;
    z = (Math.random()*20)-10;
  }

  return {
    id,
    x,
    y: 2,
    z,
    rotY:0,
    rotX:0,
    hp:100,
    input:{w:0,s:0,a:0,d:0},
    ammo:30,
    maxAmmo:30,
    cooldown:0,
    reload:0,
    vy:0,
    grounded:true,

    // ADICIONE ISSO
    vx:0,
    vz:0
  };
}

  // ===== RAYCAST (SIMPLES) =====
  function shoot(shooter){

    const range = 50;

    const dir = {
      x: Math.sin(shooter.rotY) * Math.cos(shooter.rotX),
      y: Math.sin(shooter.rotX),
      z: Math.cos(shooter.rotY) * Math.cos(shooter.rotX)
    };

    for(const id in players){
      if(id === shooter.id) continue;

      const target = players[id];

      const dx = target.x - shooter.x;
      const dy = target.y - shooter.y;
      const dz = target.z - shooter.z;

      const proj = dx*dir.x + dy*dir.y + dz*dir.z;

      if(proj < 0 || proj > range) continue;

      const closestX = shooter.x + dir.x * proj;
      const closestY = shooter.y + dir.y * proj;
      const closestZ = shooter.z + dir.z * proj;

      const dist = Math.sqrt(
        (target.x - closestX)**2 +
        (target.y - closestY)**2 +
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

  const steps = 10;

  for(let i=0;i<=steps;i++){
    const t = i/steps;

    const x = x1 + (x2-x1)*t;
    const z = z1 + (z2-z1)*t;

    // mesma lógica de colisão
    if(
      Math.abs(x) > 38 ||
      Math.abs(z) > 38 ||
      (x > -10 && x < 10 && z > -16 && z < -14) ||
      (x > -10 && x < 10 && z > 14 && z < 16)
    ){
      return true;
    }
  }

  return false;
}
if(dist < 1 && !blocked(shooter.x, shooter.z, target.x, target.z)){
  target.hp -= 25;
  shooter.hit = true;

  if(target.hp <= 0){
    target.hp = 100;
    target.x = (Math.random()*20)-10;
    target.z = (Math.random()*20)-10;
  }
}
    }
  }

  // ===== LOOP PRINCIPAL =====
  setInterval(()=>{

    for(const id in players){
      const p = players[id];
        players[id].hit = false;
        const forwardX = -Math.sin(p.rotY);
        const forwardZ = -Math.cos(p.rotY);

        const rightX = Math.sin(p.rotY + Math.PI/2);
        const rightZ = Math.cos(p.rotY + Math.PI/2);

let moveX = 0;
let moveZ = 0;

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

if(p.reload > 0){
  p.reload--;

  if(p.reload === 0){
    p.ammo = p.maxAmmo;
  }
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
// ===== NOVO SISTEMA DE MOVIMENTO =====
const SPEED = 0.25;

let len = Math.sqrt(moveX*moveX + moveZ*moveZ);
if(len > 0){
  moveX /= len;
  moveZ /= len;
}
let newX = p.x + moveX * SPEED;
let newZ = p.z + moveZ * SPEED;

// ===== COLISÃO GLOBAL =====
function collide(x,z){

  // borda externa
  if(Math.abs(x) > 38 || Math.abs(z) > 38) return true;

  // paredes internas
  if(
    (x > -10 && x < 10 && z > -16 && z < -14) ||
    (x > -10 && x < 10 && z > 14 && z < 16)
  ) return true;

  // paredes spawn
  if(
    (x > -26 && x < -24 && z > -10 && z < 10) ||
    (x > 24 && x < 26 && z > -10 && z < 10)
  ) return true;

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

  return {

    addPlayer(socket){

      players[socket.id] = createPlayer(socket.id);

      socket.emit("init", players[socket.id]);

      socket.on("input",(data)=>{
        const p = players[socket.id];
        if(!p) return;

        p.input = data.input;
        p.rotY = data.rotY;
        p.rotX = data.rotX;
      });
      socket.on("crouch",(state)=>{
  const p = players[socket.id];
  if(p){
    p.y = state ? 1.2 : 2;
  }
});
      socket.on("jump",()=>{
  const p = players[socket.id];
  if(p && p.grounded){
    p.vy = 0.2;
    p.grounded = false;
  }
});
socket.on("shoot",()=>{
  const p = players[socket.id];
  if(!p) return;

  if(p.cooldown > 0) return;
  if(p.reload > 0) return;
  if(p.ammo <= 0) return;

  p.ammo--;
  p.cooldown = 10; // cadência

  shoot(p);
});
socket.on("reload",()=>{
  const p = players[socket.id];
  if(!p) return;

  if(p.reload > 0) return;
  if(p.ammo === p.maxAmmo) return;

  p.reload = 60; // tempo reload
});

      socket.on("disconnect",()=>{
        delete players[socket.id];
      });
    }
  };
};