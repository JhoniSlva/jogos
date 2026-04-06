 let stormActive = false;
const thunderSound = new Audio("https://assets.mixkit.co/sfx/preview/mixkit-thunder-strike-1293.mp3");
      // ===== MULTIPLAYER =====
const socket = io("/", {
  path: "/socket.io"
});
socket.emit("joinGame", "kart");
const sparkPool = [];
function showShellWarning(type){

const el = document.getElementById("shellAlert");

el.textContent =
type==="redShell"
? "🚨 RED SHELL!"
: "⚠ GREEN SHELL!";

el.style.display="block";

setTimeout(()=>{
el.style.display="none";
},800);

}
function showBigText(text){

const el = document.getElementById("countdown");

el.style.display = "block";
el.textContent = text;

setTimeout(()=>{
  el.style.display = "none";
},2000);

}


// ===== MINIMAPA =====

const speedCanvas = document.getElementById("speedometer");
const speedCtx = speedCanvas.getContext("2d");

function drawSpeedometer(speed){

speedCtx.clearRect(0,0,220,220);

speedCtx.beginPath();
speedCtx.arc(110,110,90,Math.PI,0);
speedCtx.strokeStyle="#333";
speedCtx.lineWidth=12;
speedCtx.stroke();

const maxSpeed=200;
const angle=Math.PI+(speed/maxSpeed)*Math.PI;

speedCtx.beginPath();
speedCtx.arc(110,110,90,Math.PI,angle);
speedCtx.strokeStyle="#00e5ff";
speedCtx.shadowColor="#00e5ff";
speedCtx.shadowBlur=15;
speedCtx.lineWidth=12;
speedCtx.stroke();

speedCtx.font="28px Arial";
speedCtx.fillStyle="white";
speedCtx.textAlign="center";
speedCtx.fillText(Math.round(speed)+" km/h",110,120);

}
let boostPads = [];

socket.on("boostPads", data=>{
  boostPads = data;
});
socket.on("race:results", ranking=>{

const screen = document.getElementById("resultsScreen");
const list = document.getElementById("resultsList");

screen.style.display = "block";
list.innerHTML = "";

ranking.forEach((p,i)=>{

const div = document.createElement("div");

div.textContent =
(i+1)+"º - "+p.name+" ("+(p.time/1000).toFixed(2)+"s)";

list.appendChild(div);

});

});

socket.on("forceLobby", () => {


// esconder tela de resultado
const screen = document.getElementById("resultsScreen");

if(screen){
screen.style.display = "none";
}

document.getElementById("lobbyScreen").style.display = "flex";

document.getElementById("countdown").style.display = "none";

});

document
.getElementById("becomeHostBtn")
.onclick = () => {

socket.emit("becomeHost");

};
document
.getElementById("nameInput")
.addEventListener("change", e => {

socket.emit("setName", {
name: e.target.value,
icon: document.getElementById("iconSelect").value
});

});
document.getElementById("leaveBtn").onclick = ()=>{

socket.emit("leaveRace");

};
document.getElementById("restartBtn").onclick = ()=>{

socket.emit("race:restart");

};
document
.getElementById("startRaceBtn")
.onclick = () => {

socket.emit("startRace",{
bots: document.getElementById("botSelect").value
});

};
let isHost = false;

socket.on("lobby:host",()=>{

isHost = true;

document.getElementById("startRaceBtn").style.display="block";

});
socket.on("item:swapHUD",()=>{

const s1=document.getElementById("itemSlot1");
const s2=document.getElementById("itemSlot2");

const t=s1.textContent;

s1.textContent=s2.textContent;
s2.textContent=t;

});
socket.on("item:updateHUD",data=>{
const items = data.items;
const triple = data.triple || 0;
const icons={
greenShell:"🟢🐢",
redShell:"🔴🐢",
banana:"🍌",
lightning:"🌩️",
oil:"🛢️",
boost:"⚡",
tripleShell:"🐢",
superBoost:"🔥",
shield:"🛡️",
swapFirst:"🌀"
};

const s1=document.getElementById("itemSlot1");
const s2=document.getElementById("itemSlot2");

if(items[0]==="tripleShell"){

s1.textContent = "🐢".repeat(triple);

}else{

s1.textContent = items[0] ? icons[items[0]] : "?";

}


s2.textContent = items[1] ? icons[items[1]] : "?";

});

socket.on("lightningStrike",()=>{

// ⚡ NÃO muda o estado do céu real!

// flash rápido
lightningFlash.material.opacity = 1;

setTimeout(()=>{
lightningFlash.material.opacity = 0;
},120);

// som
thunderSound.currentTime = 0;
thunderSound.play().catch(()=>{});

// tremor de câmera
let shake = 6;

const shakeAnim = ()=>{
if(shake <= 0) return;

camera.position.x += (Math.random()-0.5)*2;
camera.position.y += (Math.random()-0.5)*2;

shake--;

requestAnimationFrame(shakeAnim);
};

shakeAnim();

});
const flashHit = document.createElement("div");

flashHit.style.position="fixed";
flashHit.style.top=0;
flashHit.style.left=0;
flashHit.style.width="100%";
flashHit.style.height="100%";
flashHit.style.background="white";
flashHit.style.opacity=0;
flashHit.style.pointerEvents="none";

document.body.appendChild(flashHit);
socket.on("lightning:hitFX",()=>{

flashHit.style.opacity = 1;

setTimeout(()=>{
flashHit.style.opacity = 0;
},300);

});
socket.on("lightningHit", data => {
  // Som do trovão (mantendo sua variável original)
  if(thunderSound) {
    thunderSound.currentTime = 0;
    thunderSound.play().catch(e => console.log(e));
  }

  // Pisca o fundo do céu e "estoura" a luz
  scene.background = new THREE.Color(0xccccff); 
  lightningFlash.intensity = 20; 

  // Efeito Fade Out (Faz a luz apagar suavemente como um trovão real)
  let flashPower = 20;
  const fade = setInterval(() => {
    flashPower -= 1.5;
    lightningFlash.intensity = flashPower;
    
    // O céu volta para o escuro rapidamente, mas a luz demora mais a apagar
    if (flashPower <= 8 && stormActive) scene.background = new THREE.Color(0x050510); 
    
    if (flashPower <= 0) {
      lightningFlash.intensity = 0;
      clearInterval(fade);
    }
  }, 40);
  
  // EFEITO NOS ALVOS (Desenha cilindros caindo do céu nos Karts atingidos)
  data.targets.forEach(t => {
    const raioMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(2, 6, 400, 8),
      new THREE.MeshBasicMaterial({ color: 0xccffff, transparent: true, opacity: 0.9 })
    );
    raioMesh.position.set(t.x, 200, t.z);
    scene.add(raioMesh);
    
    // Remove o modelo 3D do raio após 150 milissegundos
    setTimeout(() => {
      scene.remove(raioMesh);
      raioMesh.geometry.dispose();
      raioMesh.material.dispose();
    }, 150);
  });
});

socket.on("lobby:join",()=>{

document.getElementById("startRaceBtn").style.display="none";

});
socket.on("lobby:update", lobby => {
const hostBtn = document.getElementById("becomeHostBtn");

if(!lobby.host || socket.id !== lobby.host){
hostBtn.style.display = "block";
}else{
hostBtn.style.display = "none";
}
const list = document.getElementById("playerList");

list.innerHTML = "";

lobby.players.forEach(p=>{

const div = document.createElement("div");

div.style.padding = "6px";
div.style.margin = "4px";
div.style.background = "#2a2a2a";
div.style.borderRadius = "6px";

const icons = {
cone:"🔺",
cube:"🟥",
sphere:"⚪",
star:"⭐",
diamond:"💎"
};

div.textContent =
(p.id === lobby.host ? "👑 " : "🎮 ")
+ icons[p.icon]
+ " "
+ p.name;

list.appendChild(div);

});

if(socket.id === lobby.host){

document.getElementById("startRaceBtn").style.display="block";

}else{

document.getElementById("startRaceBtn").style.display="none";

}

});



const remoteKarts = {};
const remoteShields = {};
let myId = null;
const itemMeshes = {};
    let nitroFire = null;
  let itemTimer = 0;
  let spinTime = 0;
const shellMeshes = {};
const orbitShells = {};
const oilMeshes = {};
const obstacleMeshes = {};
const bananaMeshes = {};
const tornadoMeshes = {};
// ================= CONFIG =================
const CONFIG = {
TRACK_RADIUS: 520,
TRACK_WIDTH: 34,
  WALL_HEIGHT: 4,
  MAX_SPEED: 140,
  ACCEL: 130,
  BRAKE: 180,
  TURN_RATE: 2.6,
  FRICTION: 35
};

socket.on("connect", () => {
  myId = socket.id;
});
socket.on("race:finish", data => {

  const w = document.getElementById("winner");

  if (data.winner === myId) {
    w.textContent = "VOCÊ VENCEU!";
  } else {
    w.textContent = "JOGADOR VENCEU";
  }

  w.style.display = "block";

});

socket.on("race:reset", () => {

  const w = document.getElementById("winner");
  document.getElementById("resultsScreen").style.display = "none";
  w.style.display = "none";

});
socket.on("item:collected", data => {

const icons = {
greenShell:"🟢🐢",
redShell:"🔴🐢",
banana:"🍌",
oil:"🛢️",
boost:"⚡",
lightning:"⚡",
tripleShell:"🐢",
superBoost:"🔥",
shield:"🛡️",
swapFirst:"🌀"
};

const slot =
data.slot === 1
? document.getElementById("itemSlot2")
: document.getElementById("itemSlot1");

const roulette=["🟢🐢","🔴🐢","🍌","⚡","❓"];

let spins=0;

const roll=setInterval(()=>{

slot.textContent=
roulette[Math.floor(Math.random()*roulette.length)];

spins++;

if(spins>12){

clearInterval(roll);

slot.textContent=icons[data.item]||"?";

}

},70);

});
socket.on("race:countdown", n => {

document.getElementById("lobbyScreen").style.display="none";

const c = document.getElementById("countdown");

c.style.display = "block";
c.textContent = n;

finishMaterial.color.set(0xff0000);

});

socket.on("shell:warning", data => {
showShellWarning(data.type);
});


socket.on("race:start", () => {

document.getElementById("lobbyScreen").style.display="none";

const c = document.getElementById("countdown");

c.textContent = "GO!";

finishMaterial.color.set(0x00ff00);

setTimeout(()=>{

c.style.display = "none";
finishMaterial.color.set(0xffffff);

},3000);

});
// ===== STORM VISUAL =====
socket.on("storm:warning",()=>{
  showBigText("⛈ TEMPESTADE EM 3s");
});

socket.on("storm:start",()=>{

  stormActive = true;
rainOverlay.style.opacity = 0.4;
  // céu escuro
  scene.background = new THREE.Color(0x000011);

  // 🌫️ ATIVA NEBLINA AQUI
 scene.fog = new THREE.Fog(0x000011, 60, 350);

  // luz mais fraca
  scene.children.forEach(obj=>{
    if(obj.isLight){
      obj.intensity = 0.4;
    }
  });

  startRain();
});

socket.on("storm:end",()=>{

  stormActive = false;

rainOverlay.style.opacity = 0;

  // desligar todos raios visuais
lightningPool.forEach(b=>{
  b.visible = false;
});
  // ❌ REMOVE NEBLINA COMPLETAMENTE
  scene.fog = null;

  // luz normal
  scene.children.forEach(obj=>{
    if(obj.isLight){
      obj.intensity = 1.2;
    }
  });
  // céu normal
  scene.background = new THREE.Color(0x87ceeb);
  stopRain();
});
socket.on("state", data => {
  const me = data.players[myId];

  if(!me) return;
  if(data.storm && data.storm.tornadoes){

const alive = {};

data.storm.tornadoes.forEach((t,i)=>{

alive[i] = true;

let mesh = tornadoMeshes[i];

if(!mesh){

const group = new THREE.Group();

for(let i=0;i<5;i++){

const part = new THREE.Mesh(
new THREE.CylinderGeometry(2+i*2,6+i*3,8,12),
new THREE.MeshStandardMaterial({
color:0xaaaaaa,
transparent:true,
opacity:0.25 + i*0.1,
emissive:0x00ffff,
emissiveIntensity:0.2
})
);

part.position.y = i*6;

group.add(part);

}

scene.add(group);
tornadoMeshes[i] = group;
mesh = group;

}

// posição
mesh.position.set(t.x,20,t.z);

// rotação INSANA
mesh.rotation.y += 0.4;
if(me){

const dx = t.x - me.x;
const dz = t.z - me.z;

const dist = Math.hypot(dx,dz);

if(dist < 60){

camera.position.x += (Math.random()-0.5)*2;
camera.position.y += (Math.random()-0.5)*2;

}

}

});

// limpar
for(const id in tornadoMeshes){
if(!alive[id]){
scene.remove(tornadoMeshes[id]);
delete tornadoMeshes[id];
}
}

}

// ===== POÇAS VISUAL =====
if(stormActive && data.storm && data.storm.puddles){

const alive = {};

data.storm.puddles.forEach((p,i)=>{

alive[i] = true;

let mesh = obstacleMeshes[i];

if(!mesh){

mesh = new THREE.Mesh(
new THREE.CircleGeometry(p.radius,32),
new THREE.MeshStandardMaterial({
color:0x222244,
transparent:true,
opacity:0.7
})
);

mesh.rotation.x = -Math.PI/2;

scene.add(mesh);
obstacleMeshes[i] = mesh;

}

mesh.position.set(p.x,0.05,p.z);

});

for(const id in obstacleMeshes){
if(!alive[id]){
scene.remove(obstacleMeshes[id]);
delete obstacleMeshes[id];
}
}

}
 
const board = document.getElementById("leaderboard");

board.innerHTML="";

const arr = Object.values(data.players)
.sort((a,b)=>(a.position||99)-(b.position||99))

arr.forEach(p=>{

const playerInfo =
data.lobby.players.find(pl=>pl.id===p.id);

const icons = {
cone:"🔺",
cube:"🟥",
sphere:"⚪",
star:"⭐",
diamond:"💎"
};

const name = playerInfo
? icons[playerInfo.icon] + " " + playerInfo.name
: "Player";

const div=document.createElement("div");

div.textContent = p.position + " " + name;

board.appendChild(div);

});
// ===== KART LOCAL PELO SERVER =====

if(me && kart){

const scale = me.smallTime > 0 ? 0.45 : 1;

kart.scale.set(scale,scale,scale);

}

if(me && kart){shieldMesh.visible = me.shieldTime > 0;
  shieldMesh.material.opacity =
0.25 + Math.sin(performance.now()*0.01)*0.15;
}
let targetFov = 75;
let speedFactor = 0;
// ===== SPEED TRAIL =====
if(me && kart && Math.abs(me.speed) > 70){

if(Math.random() < 0.2){

const trail = new THREE.Mesh(
new THREE.PlaneGeometry(0.6,2),
new THREE.MeshBasicMaterial({
color:0x00e5ff,
transparent:true,
opacity:0.5
})
);

trail.rotation.x = -Math.PI/2;

trail.position.set(
kart.position.x + (Math.random()-0.5)*2,
0.3,
kart.position.z + (Math.random()-0.5)*2
);

scene.add(trail);

setTimeout(()=>{
scene.remove(trail);
trail.geometry.dispose();
trail.material.dispose();
},150);

}

}
if(me && kart){

if(me.teleportFx){

for(let i=0;i<3;i++){

const p = new THREE.Mesh(
new THREE.SphereGeometry(0.4,6,6),
new THREE.MeshBasicMaterial({color:0x00ffff})
);

p.position.copy(kart.position);

scene.add(p);

const dir = new THREE.Vector3(
(Math.random()-0.5)*3,
Math.random()*3,
(Math.random()-0.5)*3
);

let life = 300;

const anim = ()=>{

p.position.addScaledVector(dir,0.4);
life -= 16;

if(life<=0){
scene.remove(p);
p.geometry.dispose();
p.material.dispose();
return;
}

requestAnimationFrame(anim);

};

anim();

}

}

}

// ===== SPEED LINES UPDATE =====
window.playerSpeed = me ? Math.abs(me.speed || 0) : 0;
if (me) {

  speedFactor = Math.min(Math.abs(me.speed) / 60, 1);

}

  targetFov += speedFactor * 15;
if(me && me.boostTime > 0){

const pct = me.boostTime / 3000;

document.getElementById("nitroFill").style.width =
(pct*100)+"%";

}else{

document.getElementById("nitroFill").style.width="0%";

}
if (me) {
document.getElementById("posBig").textContent = me.position;

const suffix = ["th","st","nd","rd"];
let v = me.position % 100;
let s = suffix[(v-20)%10] || suffix[v] || suffix[0];

document.getElementById("posSuffix").textContent = s;
}
if (me && me.wrongWay) {

  document.getElementById("wrongWay").style.display = "block";

} else {

  document.getElementById("wrongWay").style.display = "none";

}
if (me) {

  document.getElementById("lapHUD").textContent = me.lap;

}
if (me && me.drifting) {

  body.material.emissive.setHex(0xffaa00);

} else {

  body.material.emissive.setHex(0x000000);

}
if (me && kart) {
  drawSpeedometer(Math.abs(me.speed) * 3);
}

if (me && me.boostTime > 0) {
  targetFov = 105;
}

camera.fov += (targetFov - camera.fov) * 0.08;
camera.updateProjectionMatrix();
if (me && kart) {

kart.position.lerp(
  new THREE.Vector3(me.x,0,me.z),
  0.35
);


kart.rotation.y += (me.dir - kart.rotation.y) * 0.35;

}
if (data.bananas) {

const alive = {};

data.bananas.forEach(b => {

alive[b.id] = true;

let mesh = bananaMeshes[b.id];

if (!mesh) {

const group = new THREE.Group();

const glow = new THREE.Mesh(
new THREE.SphereGeometry(2.5,16,16),
new THREE.MeshBasicMaterial({
color:0x00ffff,
transparent:true,
opacity:0.15
})
);

group.add(glow);

const banana = new THREE.Mesh(
new THREE.TorusGeometry(1.4,0.5,8,16,Math.PI),
new THREE.MeshStandardMaterial({
color:0xffff00,
emissive:0xffcc00,
emissiveIntensity:0.6
})
);

banana.rotation.z = Math.PI/2;
group.add(banana);

scene.add(group);

bananaMeshes[b.id] = group;
mesh = group; // ⭐ ESSENCIAL
}

if(mesh){
mesh.position.set(b.x,1.5,b.z);
}


});

// remover bananas antigas
for(const id in bananaMeshes){

if(!alive[id]){

const obj = bananaMeshes[id];

obj.traverse(child=>{
if(child.geometry) child.geometry.dispose();
if(child.material) child.material.dispose();
});

scene.remove(obj);
delete bananaMeshes[id];
}

}

}
// ===== BOOST VISUAL =====
if (me && kart && nitroFire) {
  nitroFire.visible = me.boostTime > 0;
}
if(me && kart && me.boostTime > 0){

let spark = sparkPool.pop();

if(!spark){

spark = new THREE.Mesh(
new THREE.SphereGeometry(0.2,6,6),
new THREE.MeshBasicMaterial({color:0xff6600})
);

}else{
spark.visible = true;
}

spark.position.copy(kart.position);

scene.add(spark);

setTimeout(()=>{
scene.remove(spark);
spark.visible = false;
sparkPool.push(spark);
},150);

}


// ===== BOOST HUD =====
if (me && me.boost) {
  document.getElementById("boostFill").style.width =
    (me.boost.energy * 100) + "%";
}
// ---- players ----
for (const id in data.players) {

  const p = data.players[id];
  // ===== TRIPLE SHELL ORBIT =====
if(p.tripleShells>0){

if(!orbitShells[id]) orbitShells[id]=[];

while(orbitShells[id].length < p.tripleShells){

const shell = new THREE.Mesh(
new THREE.SphereGeometry(1.2,16,16),
new THREE.MeshStandardMaterial({
color:0x00ff55,
emissive:0x00ff00,
emissiveIntensity:2
})
);

scene.add(shell);
orbitShells[id].push(shell);

}

orbitShells[id].forEach((s,i)=>{

const angle =
performance.now()*0.002 +
i*(Math.PI*2/orbitShells[id].length);

s.position.set(
p.x + Math.cos(angle)*5,
1.2,
p.z + Math.sin(angle)*5
);

});
while(orbitShells[id].length > p.tripleShells){

const s = orbitShells[id].pop();
scene.remove(s);
s.geometry.dispose();
s.material.dispose();

}
}else{

if(orbitShells[id]){

orbitShells[id].forEach(s=>{
scene.remove(s);
s.geometry.dispose();
s.material.dispose();
});
delete orbitShells[id];

}

}

// ===== ATUALIZAR ICONES NO MINIMAPA =====

let icon = mapIcons[id];

if(!icon){

const playerInfo =
data.lobby.players.find(pl=>pl.id===id);

const iconType = playerInfo ? playerInfo.icon : "cone";

icon = createMapIcon(iconType);

scene.add(icon);
mapIcons[id] = icon;

}

icon.position.set(p.x,20,p.z);
icon.rotation.x = Math.PI;
icon.rotation.y = p.dir;
// ===== SHIELD REMOTO =====
let rs = remoteShields[id];

if(p.shieldTime > 0){

if(!rs){

rs = new THREE.Mesh(
new THREE.SphereGeometry(4,32,32),
new THREE.MeshStandardMaterial({
color:0x00aaff,
transparent:true,
opacity:0.35,
emissive:0x0077ff,
emissiveIntensity:1
})
);

scene.add(rs);
remoteShields[id] = rs;

}

rs.position.set(p.x,2,p.z);

}else{
if(rs){

scene.remove(rs);

rs.geometry.dispose();
rs.material.dispose();

delete remoteShields[id];

}

}

  // ===== KARTS REMOTOS =====
  if (id === myId) continue;

  let rk = remoteKarts[id];

  if (!rk) {
    rk = createRemoteKart();
    remoteKarts[id] = rk;
  }

  rk.position.set(p.x, 0, p.z);
  const scale = p.smallTime > 0 ? 0.45 : 1;
rk.scale.set(scale,scale,scale);
  rk.rotation.y = p.dir;

  if(rk.userData.boost){
rk.userData.boost.visible = p.boostTime > 0;
}
}

// ===== DESTACAR LIDER =====
const leader = Object.values(data.players)
.sort((a,b)=>a.position-b.position)[0];

if(leader){

if(mapIcons[leader.id]){

mapIcons[leader.id].material.color.set(0xffff00);

}

}
  // remover players desconectados
  for (const id in remoteKarts) {
    if (!data.players[id]) {
     const rk = remoteKarts[id];

rk.traverse(child=>{
if(child.geometry) child.geometry.dispose();
if(child.material) child.material.dispose();
});

scene.remove(rk);
delete remoteKarts[id];

    }
  }
  // ===== DEBUG VISUAL DE ITENS =====
// if (data.shells) {
//   data.shells.forEach(s => {
//     let m = shells[s.id];
//     if (!m) {
//       m = new THREE.Mesh(
//         new THREE.SphereGeometry(1.2, 12, 12),
//         new THREE.MeshStandardMaterial({
//           color: s.type === "red" ? 0xff0000 : 0x00ff00
//         })
//       );
//       scene.add(m);
//       shells[s.id] = m;
//     }
//     m.position.set(s.x, 0.8, s.z);
//   });
// }


if (data.items) {

  for (const id in data.items) {

    const it = data.items[id];

    if (!it.active) {
      if (itemMeshes[id]) {
       const obj = itemMeshes[id];

obj.traverse(child=>{
if(child.geometry) child.geometry.dispose();
if(child.material) child.material.dispose();
});

scene.remove(obj);
delete itemMeshes[id];
      
      }
      continue;
    }

    if (!itemMeshes[id]) {

      const group = new THREE.Group();
      group.userData.spin = Math.random()*Math.PI;

      const outer = new THREE.Mesh(
        new THREE.BoxGeometry(3,3,3),
        new THREE.MeshStandardMaterial({
         color:0x00e5ff,
          transparent:true,
          opacity:0.35,
          emissive:0x00ffff,
          emissiveIntensity:1,
          metalness:0.4,
          roughness:0.2
        })
      );

      const inner = new THREE.Mesh(
        new THREE.BoxGeometry(1.6,1.6,1.6),
        new THREE.MeshStandardMaterial({
          color:0xffffff,
          emissive:0x44ffff,
          emissiveIntensity:2
        })
      );

      group.add(outer);
      group.add(inner);

      scene.add(group);

      itemMeshes[id] = group;
    }

    itemMeshes[id].position.set(it.x,2.2,it.z);

  }

}
if (data.shells) {

  const alive = {};

  data.shells.forEach(s => {
    alive[s.id] = true;

    let mesh = shellMeshes[s.id];

if (!mesh) {

const group = new THREE.Group();

// casco
const shell = new THREE.Mesh(
new THREE.SphereGeometry(1.5,20,20),
new THREE.MeshStandardMaterial({
color: s.type === "redShell" ? 0xff2222 : 0x00ff55,
emissive: s.type === "redShell" ? 0xff0000 : 0x00ff00,
emissiveIntensity:2,
metalness:0.6,
roughness:0.2
})
);

// trilha
const trail = new THREE.Mesh(
new THREE.CylinderGeometry(0.2,0.6,6,8,1,true),
new THREE.MeshBasicMaterial({
color: s.type === "redShell" ? 0xff0000 : 0x00ff00,
transparent:true,
opacity:0.6
})
);

trail.rotation.x = Math.PI/2;
trail.position.z = -4;
trail.scale.set(1,1.4,1);

group.add(shell);
group.add(trail);

scene.add(group);

shellMeshes[s.id] = group;
mesh = group;
}
    if(mesh){
mesh.position.set(s.x, 0.8, s.z);
}
  });

for (const id in shellMeshes) {

const shell = shellMeshes[id];

if (!alive[id] && shell) {

if(shell){

const pos = shell.position.clone();

shell.traverse(child=>{
if(child.geometry) child.geometry.dispose();
if(child.material) child.material.dispose();
});

scene.remove(shell);

delete shellMeshes[id];

// explosão
for(let i=0;i<12;i++){

const particle = new THREE.Mesh(
new THREE.SphereGeometry(0.35,6,6),
new THREE.MeshBasicMaterial({
color:0xffaa00,
transparent:true,
opacity:0.9
})
);

particle.position.copy(pos);

scene.add(particle);

const dir = new THREE.Vector3(
(Math.random()-0.5)*2,
Math.random()*2,
(Math.random()-0.5)*2
);

let life = 350;

const anim = ()=>{

particle.position.addScaledVector(dir,0.45);

life -= 16;

particle.material.opacity = life/350;

if(life<=0){

scene.remove(particle);
particle.geometry.dispose();
particle.material.dispose();
return;

}

requestAnimationFrame(anim);

};

anim();

}

}

}

}
}
if (data.oilSpills) {

  const alive = {};

  data.oilSpills.forEach(o => {

    alive[o.id] = true;

    let mesh = oilMeshes[o.id];

    if (!mesh) {

const group = new THREE.Group();

// mancha principal
const oil = new THREE.Mesh(
new THREE.CircleGeometry(5,32),
new THREE.MeshStandardMaterial({
color:0x050505,
metalness:0.8,
roughness:0.1,
transparent:true,
opacity:0.9
})
);

oil.rotation.x = -Math.PI/2;
group.add(oil);

// brilho
const shine = new THREE.Mesh(
new THREE.CircleGeometry(3.5,32),
new THREE.MeshBasicMaterial({
color:0x00ffff,
transparent:true,
opacity:0.15
})
);

shine.rotation.x = -Math.PI/2;
shine.position.y = 0.02;

group.add(shine);

scene.add(group);
oilMeshes[o.id] = group;

    }
oilMeshes[o.id].position.set(o.x, 0.05, o.z);

  });

  for (const id in oilMeshes) {

    if (!alive[id]) {
    const obj = oilMeshes[id];

obj.traverse(child=>{
if(child.geometry) child.geometry.dispose();
if(child.material) child.material.dispose();
});

scene.remove(obj);
delete oilMeshes[id];
    }

  }

}
if(data.lightningZones){

const alive = {};

data.lightningZones.forEach(l=>{

alive[l.id] = true;

let m = lightningMarkers[l.id];

// ===== CRIA MARCADOR =====
if(!m){

m = new THREE.Mesh(
new THREE.RingGeometry(6,10,32),
new THREE.MeshBasicMaterial({
color: l.active ? 0xff0000 : 0x00ffff,
transparent:true,
opacity:0.4
})
);

m.userData.pulse = Math.random()*Math.PI;

m.rotation.x = -Math.PI/2;

scene.add(m);

lightningMarkers[l.id] = m;

}

// ===== VISUAL =====
m.userData.pulse += 0.1;

m.scale.setScalar(1 + Math.sin(m.userData.pulse)*0.3);

// muda cor quando vai cair
m.material.color.set(l.active ? 0xff0000 : 0x00aaff);

m.scale.setScalar(
l.active
? 1.5 + Math.sin(m.userData.pulse)*0.5
: 1 + Math.sin(m.userData.pulse)*0.3
);

// posição
m.position.set(l.x,0.2,l.z);

});

// cleanup
for(const id in lightningMarkers){
if(!alive[id]){
scene.remove(lightningMarkers[id]);
delete lightningMarkers[id];
}
}

}


});
// ================= THREE =================
const scene = new THREE.Scene();

scene.fog = null;
// ===== RAIN SYSTEM =====
let rain = null;

// SUBSTITUA SUAS FUNÇÕES startRain E stopRain POR ESTAS:

let rainGeo; // Vamos guardar a geometria globalmente para animar

function startRain(){
  if(rain) return; // evita duplicar chuva
  
  rainGeo = new THREE.BufferGeometry();
  const count = 10000; // Mais gotas
  const pos = new Float32Array(count * 3);
  const velocities = new Float32Array(count); // Velocidade individual de cada gota

  for(let i=0;i<count;i++){
    pos[i*3] = (Math.random()-0.5)*1500;   // X
    pos[i*3+1] = Math.random()*500;        // Y (Altura)
    pos[i*3+2] = (Math.random()-0.5)*1500; // Z
    velocities[i] = 1.5 + Math.random() * 2.0; // Rapidez da gota variada
  }
  
  rainGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  rainGeo.setAttribute("velocity", new THREE.BufferAttribute(velocities, 1));

  // Material com mistura aditiva para brilhar contra o escuro
  const mat = new THREE.PointsMaterial({
    color: 0x88ccff, 
    size: 2.0, 
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending 
  });

  rain = new THREE.Points(rainGeo, mat);
  scene.add(rain);
  
  // EFEITO DE CLIMA: Escurece a cena e adiciona névoa para a tempestade!
  scene.background = new THREE.Color(0x050510);
  scene.fog = new THREE.FogExp2(0x050510, 0.0025);
}

function stopRain(){
  if(!rain) return;
  scene.remove(rain);
  rainGeo.dispose();
  rain.material.dispose();
  rain = null;
  
  // Limpa o clima e a névoa quando a tempestade acaba
  scene.background = new THREE.Color(0x000000);
  scene.fog = null;
}
const lightningFlash = new THREE.PointLight(0xccddff, 0, 2000); 
// Cria uma luz azulada intensa (começa com intensidade 0)
lightningFlash.position.set(0, 300, 0); // Fica bem no alto do mapa
scene.add(lightningFlash);





const lightningPool = [];
const lightningMarkers = {};

for(let i=0;i<10;i++){

const bolt = new THREE.Mesh(
  new THREE.CylinderGeometry(0.1,2,140,6),
  new THREE.MeshBasicMaterial({
    color:0xffffff,
    transparent:true,
    opacity:0.9
  })
);

bolt.userData.jitter = Math.random()*10;

const glow = new THREE.Mesh(
new THREE.CylinderGeometry(0.6,0.6,60,8),
new THREE.MeshBasicMaterial({
color:0x00ffff,
transparent:true,
opacity:0.25
})
);

bolt.add(glow);

bolt.visible = false;
scene.add(bolt);

lightningPool.push(bolt);

}
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, 0.1, 3000);
let cameraYaw = 0;
scene.add(camera);
const renderer = new THREE.WebGLRenderer({ antialias:true });
const rainOverlay = document.createElement("div");

rainOverlay.style.position = "fixed";
rainOverlay.style.top = 0;
rainOverlay.style.left = 0;
rainOverlay.style.width = "100%";
rainOverlay.style.height = "100%";
rainOverlay.style.pointerEvents = "none";
rainOverlay.style.background = "linear-gradient(rgba(255,255,255,0.05), rgba(255,255,255,0.02))";
rainOverlay.style.opacity = 0;
rainOverlay.style.transition = "opacity 0.3s";

document.body.appendChild(rainOverlay);
// ===== MINIMAPA 3D =====

const minimapRenderer = new THREE.WebGLRenderer({alpha:true});
minimapRenderer.setSize(260,260);
minimapRenderer.setClearColor(0x000000,0);

document
.getElementById("minimap3d")
.appendChild(minimapRenderer.domElement);

const minimapCamera = new THREE.OrthographicCamera(
-700,700,700,-700,1,2000
);
minimapCamera.position.set(0,1200,0);
minimapCamera.lookAt(0,0,0);
minimapCamera.rotation.z = Math.PI;
renderer.shadowMap.enabled = true;
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);


// Luz
scene.add(new THREE.HemisphereLight(0xffffff,0x444444,1.2));
const sun = new THREE.DirectionalLight(0xffffff,1);
sun.castShadow = true;
sun.position.set(300,400,200);
scene.add(sun);

// ================= CENÁRIO =================
// chão
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(6000,6000),
  new THREE.MeshStandardMaterial({ color:0x4caf50 })
);
ground.rotation.x = -Math.PI/2;
scene.add(ground);

// nuvens
const clouds=[];
for(let i=0;i<10;i++){
  const c = new THREE.Mesh(
    new THREE.SphereGeometry(30,8,8),
    new THREE.MeshStandardMaterial({ color:0xffffff })
  );
  c.position.set(Math.random()*800-400,120+Math.random()*50,Math.random()*800-400);
  scene.add(c);
  clouds.push(c);
}

// árvores
for(let i=0;i<300;i++){
  const a=Math.random()*Math.PI*2;
 const d = CONFIG.TRACK_RADIUS + CONFIG.TRACK_WIDTH + 80 + Math.random()*60;
  const trunk=new THREE.Mesh(
    new THREE.CylinderGeometry(2,2,12),
    new THREE.MeshStandardMaterial({color:0x8d6e63})
  );
  const top=new THREE.Mesh(
    new THREE.SphereGeometry(6,8,8),
    new THREE.MeshStandardMaterial({color:0x2e7d32})
  );
  trunk.position.set(Math.cos(a)*d,6,Math.sin(a)*d);
  top.position.set(trunk.position.x,14,trunk.position.z);
  scene.add(trunk,top);
}
for(let i=0;i<20;i++){

  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(6 + Math.random()*8),
    new THREE.MeshStandardMaterial({color:0x777777})
  );

  rock.position.set(
    (Math.random()-0.5)*400,
    4,
    (Math.random()-0.5)*400
  );

  scene.add(rock);

}
// ================= PISTA =================
const innerR=CONFIG.TRACK_RADIUS-CONFIG.TRACK_WIDTH;
const outerR=CONFIG.TRACK_RADIUS+CONFIG.TRACK_WIDTH;
const midR = CONFIG.TRACK_RADIUS;
const trackTexture = new THREE.TextureLoader().load(
"https://threejs.org/examples/textures/terrain/grasslight-big.jpg"
);

trackTexture.wrapS = THREE.RepeatWrapping;
trackTexture.wrapT = THREE.RepeatWrapping;
trackTexture.repeat.set(40,40);

const trackMaterial = new THREE.MeshStandardMaterial({
  map: trackTexture,
  color:0x555555,
  roughness:0.9,
  metalness:0
});

let track;


track = new THREE.Mesh(
  new THREE.RingGeometry(innerR,outerR,128),
  trackMaterial
);

for (let i = 0; i < 120; i++) {

  const line = new THREE.Mesh(
    new THREE.BoxGeometry(1,0.1,6),
    new THREE.MeshBasicMaterial({color:0xffffff})
  );

  const angle = (i / 120) * Math.PI * 2;

  const r = CONFIG.TRACK_RADIUS - CONFIG.TRACK_WIDTH + 3;

  line.position.set(
    Math.cos(angle) * r,
    0.05,
    Math.sin(angle) * r
  );

  line.rotation.y = -angle;

  scene.add(line);
}
for (let i = 0; i < 60; i++) {

  const line = new THREE.Mesh(
    new THREE.BoxGeometry(2,0.1,10),
    new THREE.MeshBasicMaterial({color:0xffffff})
  );

  const angle = (i / 60) * Math.PI * 2;

  const r = CONFIG.TRACK_RADIUS;

  line.position.set(
    Math.cos(angle) * r,
    0.05,
    Math.sin(angle) * r
  );

  line.rotation.y = -angle;

  scene.add(line);

}
track.rotation.x=-Math.PI/2;
track.position.y=0.02;
scene.add(track);
// ===== BOOST PAD VISUAL =====
const boostMeshes = [];

boostPads.forEach(p=>{

  const group = new THREE.Group();

  // base glow
  const base = new THREE.Mesh(
    new THREE.CircleGeometry(12,32),
    new THREE.MeshBasicMaterial({
      color:0x00ffff,
      transparent:true,
      opacity:0.25
    })
  );

  base.rotation.x = -Math.PI/2;

  // seta direcional
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(4,10,16),
    new THREE.MeshBasicMaterial({
      color:0x00e5ff
    })
  );

  arrow.position.y = 3;
  arrow.rotation.x = Math.PI;

  group.add(base);
  group.add(arrow);

  group.position.set(p.x,0.2,p.z);

  scene.add(group);
  boostMeshes.push(group);

});
function animateBoostPads(){

  boostMeshes.forEach(m=>{

    m.rotation.y += 0.1;

    const pulse = 1 + Math.sin(Date.now()*0.005)*0.2;

    m.scale.set(pulse,1,pulse);

  });

}
const boostTexture = new THREE.TextureLoader().load(
"https://threejs.org/examples/textures/terrain/grasslight-big.jpg"
);

boostTexture.wrapS = THREE.RepeatWrapping;
boostTexture.wrapT = THREE.RepeatWrapping;
boostTexture.repeat.set(1,4);

const boostMaterial = new THREE.MeshStandardMaterial({
map: boostTexture,
emissive:0x00ff88,
emissiveIntensity:1.5,
metalness:0.3,
roughness:0.4
});

const boostPadMesh = new THREE.Mesh(

new THREE.PlaneGeometry(28,14),

boostMaterial

);

boostPadMesh.rotation.x = -Math.PI/2;

boostPadMesh.position.set(150,1.0,520);

scene.add(boostPadMesh);


const finishLine = new THREE.Mesh(
  new THREE.PlaneGeometry( CONFIG.TRACK_WIDTH*2, 12),
  new THREE.MeshStandardMaterial({
    color:0xffffff,
    side:THREE.DoubleSide
  })
);

finishLine.rotation.x = -Math.PI/2;
finishLine.position.set(520,0.05,0);

scene.add(finishLine);

const finishMaterial = finishLine.material;

function wall(r){
  const w=new THREE.Mesh(
    new THREE.CylinderGeometry(r,r,CONFIG.WALL_HEIGHT,128,1,true),
    new THREE.MeshStandardMaterial({color:0x555555,side:THREE.DoubleSide})
  );
  w.position.y=CONFIG.WALL_HEIGHT/2;
  scene.add(w);
}
wall(innerR); wall(outerR);



// ================= KART =================
const kart=new THREE.Group();

const shieldMesh = new THREE.Mesh(
new THREE.SphereGeometry(4,32,32),
new THREE.MeshStandardMaterial({
color:0x00aaff,
transparent:true,
opacity:0.35,
emissive:0x0077ff,
emissiveIntensity:1
})
);

shieldMesh.visible=false;
kart.add(shieldMesh);


// ===== ÍCONES DOS OUTROS PLAYERS =====
const mapIcons = {};
function createMapIcon(type){

switch(type){

case "cube":
return new THREE.Mesh(
new THREE.BoxGeometry(60,60,60),
new THREE.MeshBasicMaterial({color:0xff4444})
);

case "sphere":
return new THREE.Mesh(
new THREE.SphereGeometry(35,16,16),
new THREE.MeshBasicMaterial({color:0xff4444})
);

case "star":
return new THREE.Mesh(
new THREE.OctahedronGeometry(40),
new THREE.MeshBasicMaterial({color:0xffcc00})
);

case "diamond":
return new THREE.Mesh(
new THREE.TetrahedronGeometry(45),
new THREE.MeshBasicMaterial({color:0x00ffff})
);

default:
return new THREE.Mesh(
new THREE.ConeGeometry(50,120,8),
new THREE.MeshBasicMaterial({color:0xff4444})
);

}
}

function createRemoteKart() {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3, 1, 5),
    new THREE.MeshStandardMaterial({ color: 0x3333ff })
  );
  body.position.y = 1;
  g.add(body);

  const boost = new THREE.Mesh(
new THREE.ConeGeometry(0.8,3,10),
new THREE.MeshStandardMaterial({
color:0xffaa00,
emissive:0xff3300,
emissiveIntensity:3
})
);

boost.rotation.x = Math.PI;
boost.position.set(0,0.6,-3.5);
boost.visible = false;

g.add(boost);

g.userData.boost = boost;
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x111111 })
    );
    w.rotation.z = Math.PI / 2;
    w.position.set(i < 2 ? -1.3 : 1.3, 0.5, i % 2 ? -2 : 2);
    g.add(w);
  }

  scene.add(g);
  return g;
}
// corpo
const body=new THREE.Mesh(
  
  new THREE.BoxGeometry(3,1,5),
  new THREE.MeshStandardMaterial({color:0xff3333})
);

body.receiveShadow = true;
body.position.y=1;
kart.add(body);
body.castShadow = true;
// rodas
for(let i=0;i<4;i++){
  const wheel=new THREE.Mesh(
    new THREE.CylinderGeometry(0.6,0.6,0.6,12),
    new THREE.MeshStandardMaterial({color:0x111111})
  );
  wheel.rotation.z=Math.PI/2;
  wheel.position.set(i<2?-1.3:1.3,0.5,i%2?-2:2);
  kart.add(wheel);
  wheel.castShadow = true;
}

kart.position.set(CONFIG.TRACK_RADIUS,0,0);
scene.add(kart);

const boostParticles = [];


// ===== NITRO FIRE =====
nitroFire = new THREE.Mesh(
  new THREE.ConeGeometry(0.8,3,10),
new THREE.MeshStandardMaterial({
  color:0xffaa00,
  emissive:0xff3300,
  emissiveIntensity:3
})
);

nitroFire.rotation.x = Math.PI;
nitroFire.position.set(0,0.6,-3.5);
nitroFire.visible = false;

kart.add(nitroFire);
// ================= INPUT =================
const input={w:0,s:0,a:0,d:0,drift:0,back:0,use:0,swap:0};
onkeydown=e=>{
  if(e.key==='w')input.w=1;
  if(e.key==='s')input.s=1;
  if(e.key==='a')input.a=1;
  if(e.key==='d')input.d=1;
  if(e.key===' ')input.drift=1;
  if(e.key==='r')input.back=1;
 if(e.key.toLowerCase()==='q')input.swap=1;
  if(e.key==='Enter')input.use=1;
};
onkeyup=e=>{
  if(e.key==='w')input.w=0;
  if(e.key==='s')input.s=0;
  if(e.key==='a')input.a=0;
  if(e.key==='d')input.d=0;
  if(e.key===' ')input.drift=0;
  if(e.key==='r')input.back=0;
if(e.key.toLowerCase()==='q')input.swap=0;
  if(e.key==='Enter')input.use=0;
};

let windParticles = [];

function spawnWindFX(){

for(let i=0;i<20;i++){

const line = new THREE.Mesh(
new THREE.PlaneGeometry(0.3,6),
new THREE.MeshBasicMaterial({
color:0xffffff,
transparent:true,
opacity:0.3
})
);

line.rotation.x = -Math.PI/2;

scene.add(line);

windParticles.push({
mesh:line,
life:300
});

}

}
// ================= ITENS =================





let usePressed = false;

// ================= LOOP =================
let last=performance.now();
// ===== WIND FX =====
if(stormActive && Math.random() < 0.05){
  spawnWindFX();
}

for(let i=windParticles.length-1;i>=0;i--){

const p = windParticles[i];

p.life -= 16;

p.mesh.position.x += 8;
p.mesh.position.z += 8;

p.mesh.material.opacity = p.life / 300;

if(p.life <= 0){
scene.remove(p.mesh);
p.mesh.geometry.dispose();
p.mesh.material.dispose();
windParticles.splice(i,1);
}

}
function loop(t){
  const dt=Math.min((t-last)/1000,0.05); last=t;
  const speeds = window.playerSpeed || 0;


  // nuvens
  clouds.forEach(c=>{ c.position.x+=dt*10; if(c.position.x>600)c.position.x=-600; });


  // ===== ENVIO DE INPUT PARA O SERVER =====
socket.emit("input", {
  w: input.w,
  s: input.s,
  a: input.a,
  d: input.d,
  drift: input.drift,

  back: input.back,
  use: input.use
});
if(input.swap){

socket.emit("item:swap");

input.swap=0;

}
if (input.use && !usePressed) {
socket.emit("item:use",{
slot:0
});

  usePressed = true;
}

if (!input.use) {
  usePressed = false;
}


 // ===== CÂMERA SEGUE O KART =====
// offset fixo atrás do kart
let cameraDistance = 9;
let lookingBack = input.back === 1;
let cameraRoll = 0;
let speed = window.playerSpeed || 0;

cameraDistance = 7 + speed * 0.18;
cameraYaw += (kart.rotation.y - cameraYaw) * 0.08;

const offset = new THREE.Vector3(
0,
3.2,
lookingBack ? cameraDistance : -cameraDistance
)
.applyAxisAngle(new THREE.Vector3(0,1,0), cameraYaw);

camera.position.copy(kart.position).add(offset);
camera.lookAt(
  kart.position.x,
  kart.position.y + 0.8,
  kart.position.z
);
cameraRoll += ((input.d - input.a) * 0.04 - cameraRoll) * 0.1;
camera.rotateZ(cameraRoll);


 for(const id in itemMeshes){

  const box = itemMeshes[id];

  box.rotation.y += dt * 4;
  box.rotation.x += dt * 1.5;

box.position.y =
2.2 + Math.sin(performance.now()*0.004)*0.6;

  box.children[0].material.emissiveIntensity =
    1.2 + Math.sin(performance.now()*0.006)*0.7;
}
boostTexture.offset.y -= 0.08;
if(Math.random() < 0.05){

const p = new THREE.Mesh(
new THREE.SphereGeometry(0.3,6,6),
new THREE.MeshBasicMaterial({color:0x00ff88})
);

p.position.set(
boostPadMesh.position.x + (Math.random()-0.5)*10,
1,
boostPadMesh.position.z + (Math.random()-0.5)*5
);

scene.add(p);

setTimeout(()=>{
scene.remove(p);
p.geometry.dispose();
p.material.dispose();
},300);

}
boostMaterial.emissiveIntensity =
1.5 + Math.sin(performance.now()*0.01)*0.5;
if(rain !== null){

const pos = rain.geometry.attributes.position.array;

for(let i=0;i<pos.length;i+=3){

  pos[i+1] -= 35;

  if(pos[i+1] < 0){
    pos[i+1] = 400;
  }

}

rain.geometry.attributes.position.needsUpdate = true;

}

renderer.render(scene,camera);

// ===== RENDER MINIMAPA =====




for(const id in mapIcons){
mapIcons[id].visible = true;
}
// ===== ANIMAÇÃO DA CHUVA (ADICIONE ANTES DO RENDER) =====
  if (stormActive && rain && rainGeo) {
    const posAttr = rainGeo.attributes.position;
    const velAttr = rainGeo.attributes.velocity;
    const positions = posAttr.array;
    const velocities = velAttr.array;

    for(let i=0; i < velocities.length; i++) {
      // Faz a gota cair (Eixo Y diminui)
      positions[i*3 + 1] -= velocities[i];
      
      // Vento empurrando a chuva para o lado (Eixo X)
      positions[i*3] -= 1.2;

      // Se a gota passou do chão (Y < 0), joga ela de volta para as nuvens
      if(positions[i*3 + 1] < 0) {
        positions[i*3 + 1] = 400 + Math.random() * 100; // Nasce em cima
        positions[i*3] = (Math.random()-0.5) * 1500;    // Posição X nova
      }
    }
    // Essa linha avisa o Three.js para mandar os novos pontos pra GPU!
    posAttr.needsUpdate = true; 
  }
  // =========================================================
// renderizar mapa inteiro
minimapRenderer.render(scene,minimapCamera);
  requestAnimationFrame(loop);
  

for(const id in mapIcons){
mapIcons[id].visible = false;
}

}
requestAnimationFrame(loop);