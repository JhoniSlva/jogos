const socket = io();

socket.emit("joinGame","fps");
// --- 1. ESTILIZAÇÃO ULTRA-FUTURISTA (HUD STYLE) ---
const style = document.createElement("style");
style.innerHTML = `
  @import url('https://fonts.googleapis.com/css2?family=Exo+2:wght@300;700&family=Orbitron:wght@400;900&display=swap');

  :root {
    --cyan: #00f2ff;
    --cyan-dim: rgba(0, 242, 255, 0.2);
    --danger: #ff0044;
    --bg-dark: rgba(2, 6, 10, 0.9);
    --panel-border: rgba(0, 242, 255, 0.3);
  }

  /* Painel Principal com bordas cortadas */
  .ultra-ui {
    font-family: 'Exo 2', sans-serif;
    background: var(--bg-dark);
    backdrop-filter: blur(15px);
    border: 1px solid var(--panel-border);
    clip-path: polygon(0 0, 95% 0, 100% 5%, 100% 100%, 5% 100%, 0 95%);
    box-shadow: inset 0 0 20px var(--cyan-dim), 0 0 40px rgba(0,0,0,0.8);
    position: absolute;
    color: white;
    overflow: hidden;
  }

  /* Efeito de Scanline (Linhas de TV antiga) */
  .ultra-ui::before {
    content: "";
    position: absolute;
    top: 0; left: 0; width: 100%; height: 100%;
    background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 242, 255, 0.05) 50%), 
                linear-gradient(90deg, rgba(255, 0, 0, 0.02), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.02));
    background-size: 100% 4px, 3px 100%;
    pointer-events: none;
    z-index: 10;
  }

  /* Categorias com visual de "Módulo" */
  .cat-module {
    background: rgba(0, 242, 255, 0.03);
    padding: 15px;
    border-left: 3px solid var(--cyan);
    margin-bottom: 5px;
    position: relative;
  }

  .cat-module h3 {
    font-family: 'Orbitron', sans-serif;
    font-size: 0.7rem;
    margin: 0 0 10px 0;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--cyan);
    text-shadow: 0 0 10px var(--cyan);
  }

  /* Botões estilo Tactical */
  .btn-tac {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #fff;
    padding: 12px;
    margin: 4px 0;
    cursor: pointer;
    font-family: 'Orbitron', sans-serif;
    font-size: 11px;
    text-transform: uppercase;
    transition: 0.3s;
    display: flex;
    justify-content: space-between;
    align-items: center;
    clip-path: polygon(0 0, 100% 0, 100% 70%, 95% 100%, 0 100%);
  }

  .btn-tac:hover {
    background: var(--cyan-dim);
    border-color: var(--cyan);
    color: var(--cyan);
    padding-left: 20px;
    box-shadow: -5px 0 0 var(--cyan);
  }

  .btn-tac span { color: var(--cyan); font-weight: bold; }

  .btn-exit {
    border-color: var(--danger);
    color: var(--danger);
    background: rgba(255, 0, 68, 0.05);
  }

  .btn-exit:hover {
    background: var(--danger);
    color: white;
    box-shadow: 0 0 20px var(--danger);
  }

  /* Scrollbar Customizada */
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--cyan); border-radius: 10px; }

  /* Animação de Inicialização */
  @keyframes bootUp {
    0% { transform: translate(-50%, -50%) scaleX(0); opacity: 0; }
    50% { transform: translate(-50%, -50%) scaleX(1) scaleY(0.01); opacity: 1; }
    100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
  }
`;
document.head.appendChild(style);

// --- 2. NOTIFICAÇÕES HUD ---
const msg = document.createElement("div");
msg.className = "ultra-ui";
msg.style.cssText = `
  top: 40px; left: 50%; transform: translateX(-50%);
  padding: 15px 40px; display: none; z-index: 1000;
  border-top: 2px solid var(--cyan); font-weight: bold;
  letter-spacing: 2px; text-shadow: 0 0 5px var(--cyan);
`;
document.body.appendChild(msg);

function showMessage(text) {
  msg.innerHTML = `<span style="opacity:0.5; font-size:10px;">SYSTEM ></span> ${text}`;
  msg.style.display = "block";
  setTimeout(() => msg.style.display = "none", 3000);
}

// --- 3. MENU DE PAUSA ---
const pauseMenu = document.createElement("div");
pauseMenu.className = "ultra-ui";
pauseMenu.style.cssText = `
  top: 50%; left: 50%; transform: translate(-50%,-50%);
  padding: 40px; display: none; width: 320px; z-index: 999;
  animation: bootUp 0.4s forwards;
`;

pauseMenu.innerHTML = `
  <div style="border-bottom: 1px solid var(--cyan-dim); margin-bottom: 20px;">
    <h1 style="font-size: 1.5rem; letter-spacing: 8px; margin: 0;">PAUSE</h1>
    <p style="font-size: 8px; color: var(--cyan); opacity: 0.6;">SISTEMA DE INTERRUPÇÃO TÁTICA</p>
  </div>
  <button class="btn-tac" onclick="resumeGame()" style="width:100%">CONTINUAR MISSÃO</button>
  <div style="margin: 20px 0;">
    <div style="display:flex; justify-content:space-between; font-size:9px; color:var(--cyan);">
      <span>SENSIBILIDADE</span>
      <span id="sensVal">0.003</span>
    </div>
    <input id="sens" type="range" min="0.001" max="0.01" step="0.001" value="0.003" 
           oninput="document.getElementById('sensVal').innerText = this.value">
  </div>
  <button class="btn-tac btn-exit" onclick="goHub()" style="width:100%">ABANDONAR</button>
`;
document.body.appendChild(pauseMenu);

// --- 4. ARSENAL (SHOP) ---
const shop = document.createElement("div");
shop.className = "ultra-ui";
shop.style.cssText = `
  top: 50%; left: 50%; transform: translate(-50%,-50%);
  padding: 30px; display: none; width: 600px; z-index: 998;
  animation: bootUp 0.5s forwards;
`;

shop.innerHTML = `
  <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20px; border-bottom: 1px solid var(--cyan);">
     <h2 style="font-size: 2rem; margin: 0; letter-spacing: 5px;">ARSENAL</h2>
     <span style="font-size: 10px; color: var(--cyan); margin-bottom: 5px;">MARKET_ENCRYPTED_v2.4</span>
  </div>
  
  <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 20px; max-height: 50vh; overflow-y: auto; padding: 10px;">
    
    <div class="cat-module">
      <h3>Pistols</h3>
      <button class="btn-tac" onclick="buy('pistol1')">GLOCK-18 <span>$200</span></button>
      <button class="btn-tac" onclick="buy('pistol2')">D. EAGLE <span>$700</span></button>
    </div>

    <div class="cat-module">
      <h3>Sub-Machine</h3>
      <button class="btn-tac" onclick="buy('smg1')">MP5-SD <span>$1500</span></button>
      <button class="btn-tac" onclick="buy('smg2')">UMP-45 <span>$1200</span></button>
    </div>

    <div class="cat-module">
      <h3>Assault Rifles</h3>
      <button class="btn-tac" onclick="buy('rifle1')">AK-47 <span>$2700</span></button>
      <button class="btn-tac" onclick="buy('rifle2')">M4A1-S <span>$3100</span></button>
    </div>

    <div class="cat-module">
      <h3>Precision</h3>
      <button class="btn-tac" onclick="buy('sniper')">AWP <span>$4750</span></button>
      <button class="btn-tac" onclick="buy('marshal')">MARSHAL <span>$950</span></button>
    </div>

    <div class="cat-module">
      <h3>Heavy / Tech</h3>
      <button class="btn-tac" onclick="buy('shotgun1')">M870 <span>$1100</span></button>
      <button class="btn-tac" onclick="buy('shield')">POLICE SHIELD <span>$500</span></button>
    </div>

    <div class="cat-module" style="border-left-color: var(--danger);">
      <h3>Management</h3>
      <button class="btn-tac btn-exit" onclick="sell('primary')">EJECT PRIMARY</button>
      <button class="btn-tac btn-exit" onclick="sell('secondary')">EJECT SECONDARY</button>
    </div>

  </div>

  <div style="margin-top: 25px;">
    <button class="btn-tac btn-exit" onclick="closeShop()" style="width: 100%; justify-content: center; font-weight: bold;">[ FECHAR INTERFACE ]</button>
  </div>
`;

document.body.appendChild(shop);
let hitTimer = 0;
let damageFlash = 22;
let cameraShake = 14;
let reloading = 0;
let shooting = false;
let shootDelay = 0;
let switchDelay = 0;
let switchingWeapon = false;
const bullets = [];
let aiming = false;
const normalFov = 75;
const sniperFov = 10;
const marshalFov = 18;
let shopOpen = false;
const walls = [];
let mag = null;
let sensitivity = 0.003;
let recoil = 0;
let currentWeapon = "primary";
const weaponDamage = {
  // Pistolas
  pistol1: 25,   // Glock
  pistol2: 55,   // Deagle

  // SMGs
  smg1: 18,      // MP5
  smg2: 22,      // UMP45

  // Rifles
  rifle1: 35,    // AK47
  rifle2: 32,    // M4A1

  // Snipers
  sniper: 100,   // AWP
  marshal: 80,   // Scout

  // Shotguns
  shotgun1: 70,  // M870
  shotgun2: 60,  // Auto Shotgun

  // Defesa
  shield: 5,     // Escudo batendo

  // Melee
  knife: 50
};
const weaponStats = {

  pistol1:  { recoil:0.00018, delay:8 },
  pistol2:  { recoil:0.00045, delay:16 },

  smg1:     { recoil:0.00014, delay:4 },
  smg2:     { recoil:0.00018, delay:5 },

  rifle1:   { recoil:0.00028, delay:5 },
  rifle2:   { recoil:0.00022, delay:5 },

  sniper:   { recoil:0.00150, delay:70 },
  marshal:  { recoil:0.00090, delay:30 },

  shotgun1: { recoil:0.00070, delay:28 },

  shield:   { recoil:0.00005, delay:15 },

  knife:    { recoil:0, delay:12 }
};
let recoilVel = 0;
let recoilOffset = 0;
let currentGunModel = null;
let fireMode = false;
let burnFx = 0;
const bulletMarks = [];
let noWeaponCooldown = 0;
const obstacles = [];
let recoilVelocity = 0;
const PLAYER_HEIGHT = 2;
let knifeAttack = 0;
let playerFX = {};
let knifeMax = 12; // duração total// 🔪 animação da faca
//TEXTURAS
const loader = new THREE.TextureLoader();

const crateTexture = loader.load("textures/crate.jpg");
const lockerTexture = loader.load("textures/locker.jpg");
const coverTexture = loader.load("textures/cover.jpg");
const waterTexture = loader.load("textures/water.jpg");
// ===== THREE =====
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0f14);
// CAMERA
const camera = new THREE.PerspectiveCamera(75,innerWidth/innerHeight,0.15,600);// ===== ARMA MELHOR (VIEWMODEL) =====
const gun = new THREE.Group();

// corpo arma
const gunBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.4,0.25,1.2),
  new THREE.MeshStandardMaterial({color:0x1a1a1a})
);

// cano
const gunBarrel = new THREE.Mesh(
  new THREE.CylinderGeometry(0.05,0.05,0.8,8),
  new THREE.MeshStandardMaterial({color:0x111111})
);
gunBarrel.rotation.x = Math.PI/2;
gunBarrel.position.z = -0.9;

// mãos (simples)
const handL = new THREE.Mesh(
  new THREE.BoxGeometry(0.2,0.3,0.2),
  new THREE.MeshStandardMaterial({color:0xffcc99})
);
handL.position.set(-0.3,-0.2,0);

const handR = new THREE.Mesh(
  new THREE.BoxGeometry(0.2,0.3,0.2),
  new THREE.MeshStandardMaterial({color:0xffcc99})
);
handR.position.set(0.2,-0.2,0.2);

gun.add(handL);
gun.add(handR);

scene.add(gun);
gun.renderOrder = 999;
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
document.body.appendChild(renderer.domElement);
let shootEffect = 0;
//FUNÇÕES~
const powerFx = document.getElementById("powerFx");
function screenFire(){

 const t = Date.now() * 0.008;

 const pulse = 88 + Math.sin(t)*4;
 const pulse2 = 72 + Math.cos(t*1.4)*3;

 powerFx.style.opacity = ".95";

 powerFx.style.background = `
radial-gradient(circle at center,
transparent 56%,
rgba(255,180,0,.05) ${pulse2}%,
rgba(255,120,0,.22) ${pulse}%,
rgba(255,60,0,.55) 92%,
rgba(120,0,0,.95) 100%)
`;

 powerFx.style.filter = "blur(4px)";
}
function shieldScreen(){

 const t = Date.now()*0.01;
 const pulse = 0.92 + Math.sin(t)*0.03;

 powerFx.style.opacity = "1";

 powerFx.style.background = `
radial-gradient(circle at center,
transparent 58%,
rgba(0,120,255,.10) 68%,
rgba(0,180,255,.38) 82%,
rgba(0,220,255,.95) 100%)
`;

 powerFx.style.boxShadow = `
inset 0 0 25px rgba(0,160,255,.7),
inset 0 0 80px rgba(0,220,255,.95)
`;

 powerFx.style.filter = "blur(1px)";
 powerFx.style.transform = `scale(${pulse})`;

}
function speedLines(){

 const t = Date.now()*0.02;

 const pulse = 65 + Math.sin(t)*8;

 powerFx.style.opacity=".35";

 powerFx.style.background = `
radial-gradient(circle at center,
transparent 35%,
rgba(0,180,255,.10) ${pulse}%,
rgba(0,180,255,.22) 100%)
`;

 powerFx.style.filter = "blur(3px)";

 camera.position.x += (Math.random()-0.5)*0.04;
 camera.position.y += (Math.random()-0.5)*0.02;
}
function greenPulse(){

 const t = Date.now()*0.01;
 const pulse = 60 + Math.sin(t)*8;

 powerFx.style.opacity=".38";

 powerFx.style.background = `
radial-gradient(circle at center,
rgba(0,255,120,.22) 0%,
transparent ${pulse}%,
rgba(0,255,120,.18) 100%)
`;

 powerFx.style.filter = "blur(4px)";

 camera.position.y += Math.sin(t)*0.004;

}

function blueShieldAura(){
 powerFx.style.opacity=".18";
 powerFx.style.background =
"radial-gradient(circle,rgba(0,150,255,.28),transparent 70%)";
}

function frostEdges(){
 powerFx.style.opacity=".22";
 powerFx.style.background =
"radial-gradient(circle,rgba(180,240,255,.22),transparent 70%)";
}
function safeWeaponGlow(color = 0xff6600){

if(!currentGunModel) return;

currentGunModel.traverse(obj=>{

 if(!obj.material) return;

 if(obj.material.emissive){
   obj.material.emissive.setHex(color);
   obj.material.emissiveIntensity = 1.2;
 }

});

}
function motionBlurDash(){
 powerFx.style.opacity=".35";
 powerFx.style.background =
"linear-gradient(90deg,rgba(255,255,255,.2),transparent,rgba(255,255,255,.2))";
}
let activeFX = {};

function enableFX(name,time){
 activeFX[name] = time;
}

function updatePowerFX(){

for(const k in activeFX){

 activeFX[k]--;

 if(activeFX[k] <= 0){
   delete activeFX[k];
 }

}

// 🔥 FIRE
if(activeFX["🔥"]){
 screenFire();
safeWeaponGlow(0xff3300);
}
else{

 powerFx.style.opacity = "0";

 if(currentGunModel){

   currentGunModel.traverse(obj=>{

     if(obj.material && obj.material.emissive){
       obj.material.emissive.setHex(0x000000);
       obj.material.emissiveIntensity = 0;
     }

   });

 }

}

// ⚡ SPEED
if(activeFX["⚡"]){

 speedLines();

 if(!aiming){
   camera.fov = 92;
   camera.updateProjectionMatrix();
 }

}else{

 if(!aiming){
   camera.fov = 75;
   camera.updateProjectionMatrix();
 }

}

// 💉 HEAL
if(activeFX["💉"]){
 greenPulse();
}

// 🛡️ SHIELD
if(activeFX["🛡️"]){
 shieldScreen();
}

// ❄️ ICE
if(activeFX["❄️"]){
 frostEdges();
}

// 👟 JUMP
if(activeFX["👟"] && typeof lowGravityFeel === "function"){
 lowGravityFeel();
}

if(activeFX["🔋"] && typeof magGlow === "function"){
 magGlow();
}

if(activeFX["👁️"] && typeof radarSweep === "function"){
 radarSweep();
}

if(activeFX["🩹"] && typeof healParticles === "function"){
 healParticles();
}

// 💨 DASH
if(activeFX["💨"]){
 motionBlurDash();
}

}
function playPowerFX(power){

const fx = document.getElementById("powerFx");
if(!fx) return;

fx.style.opacity = "1";
fx.style.transform = "scale(1)";

if(power==="🔥"){
fx.style.background = `
radial-gradient(circle,
rgba(255,120,0,.35),
rgba(255,0,0,.18),
transparent 70%)`;
cameraShake = 18;
}

else if(power==="⚡"){
fx.style.background = `
linear-gradient(90deg,
transparent,
rgba(0,180,255,.35),
transparent)`;

camera.fov = 95;
camera.updateProjectionMatrix();

setTimeout(()=>{
camera.fov = 75;
camera.updateProjectionMatrix();
},800);
}

else if(power==="💉" || power==="🩹"){
fx.style.background = `
radial-gradient(circle,
rgba(0,255,120,.28),
transparent 65%)`;
}

else if(power==="🛡️"){
fx.style.background = `
radial-gradient(circle,
rgba(0,180,255,.35),
transparent 65%)`;
}

else if(power==="❄️"){
fx.style.background = `
radial-gradient(circle,
rgba(120,220,255,.28),
transparent 70%)`;
}

else if(power==="👟"){
camera.position.y += .3;
fx.style.background = `
radial-gradient(circle,
rgba(255,255,255,.15),
transparent 70%)`;
}

else if(power==="🔋"){
fx.style.background = `
radial-gradient(circle,
rgba(255,255,0,.25),
transparent 70%)`;
}

else if(power==="👁️"){
fx.style.background = `
repeating-radial-gradient(circle,
rgba(0,255,180,.18) 0px,
transparent 20px,
rgba(0,255,180,.08) 40px)`;
}

else if(power==="💨"){
cameraShake = 25;
fx.style.background = `
linear-gradient(90deg,
rgba(255,255,255,.22),
transparent,
rgba(255,255,255,.22))`;
}

setTimeout(()=>{
fx.style.opacity="0";
},550);

}
function healFlash(){
 document.getElementById("healOverlay").style.opacity="1";
 setTimeout(()=>healOverlay.style.opacity="0",1000);
}

function speedFlash(){
 camera.fov=92;
 camera.updateProjectionMatrix();

 setTimeout(()=>{
   camera.fov=75;
   camera.updateProjectionMatrix();
 },1200);
}



function flashColor(c){

 const el=document.getElementById("damageOverlay");

 el.style.background=c;
 el.style.opacity="1";

 setTimeout(()=>{
   el.style.opacity="0";
 },300);
}
function flashHeal(){
 const el = document.getElementById("healOverlay");
 if(!el) return;
 el.style.opacity = "1";
 setTimeout(()=> el.style.opacity = "0",1000);
}

function speedFx(){
 camera.fov = 90;
 camera.updateProjectionMatrix();

 setTimeout(()=>{
   camera.fov = 75;
   camera.updateProjectionMatrix();
 },1200);
}
function showMultiKill(streak){

if(streak < 2) return;

let text = "";

if(streak === 2) text = "DOUBLE KILL";
else if(streak === 3) text = "TRIPLE KILL";
else if(streak === 4) text = "QUADRA KILL";
else if(streak === 5) text = "PENTA KILL";
else text = "FANTÁSTICO";

const div = document.createElement("div");

div.innerText = text;

div.style.position = "absolute";
div.style.top = "35%";
div.style.left = "50%";
div.style.transform = "translate(-50%,-50%) scale(0.6)";
div.style.fontSize = "64px";
div.style.fontWeight = "900";
div.style.color = "#ffd700";
div.style.textShadow = `
0 0 10px #ff6600,
0 0 30px #ff0000,
0 0 60px black
`;
div.style.zIndex = "99999";
div.style.pointerEvents = "none";
div.style.opacity = "0";
div.style.transition = "all .25s ease";

document.body.appendChild(div);

setTimeout(()=>{
 div.style.opacity = "1";
 div.style.transform =
 "translate(-50%,-50%) scale(1.1)";
},20);

setTimeout(()=>{
 div.style.opacity = "0";
 div.style.transform =
 "translate(-50%,-50%) scale(1.5)";
},1500);

setTimeout(()=>{
 div.remove();
},2000);

}
function addKillFeed(killer,victim,weapon){

const feed = document.getElementById("killFeed");
if(!feed) return;

const div = document.createElement("div");
div.className = "killItem";
let icon = "🔫";

if(weapon === "knife") icon = "🔪";
if(weapon === "streak") icon = "🔥";
if(weapon && weapon.includes("sniper")) icon = "🎯";
if(weapon && weapon.includes("shotgun")) icon = "💥";

div.innerHTML = `
${killer}
<span class="killWeapon">${icon}</span>
${victim}
`;

feed.prepend(div);

setTimeout(()=>{
  div.style.opacity = "0";
  div.style.transform = "translateX(40px)";
},3500);

setTimeout(()=>{
  div.remove();
},4000);

while(feed.children.length > 6){
  feed.lastChild.remove();
}

}
function flashDir(id){

const el = document.getElementById(id);
if(!el) return;

el.style.opacity = "1";

setTimeout(()=>{
el.style.opacity = "0";
},180);

}

function showHitDirection(fromX,fromZ){

const dx = fromX - player.x;
const dz = fromZ - player.z;

const ang = Math.atan2(dx,dz);
let diff = ang - player.rotY;

while(diff > Math.PI) diff -= Math.PI*2;
while(diff < -Math.PI) diff += Math.PI*2;

if(Math.abs(diff) < 0.75){
  flashDir("hitDirTop");
}
else if(diff > 0.75 && diff < 2.35){
  flashDir("hitDirRight");
}
else if(diff < -0.75 && diff > -2.35){
  flashDir("hitDirLeft");
}
else{
  flashDir("hitDirBottom");
}

}

function spawnBloodHit(){

const wrap = document.getElementById("bloodHits");

const d = document.createElement("div");
d.className = "bloodDot";

d.style.left = (10 + Math.random()*80) + "%";
d.style.top  = (10 + Math.random()*80) + "%";

wrap.appendChild(d);

setTimeout(()=>{
d.remove();
},900);

}
function openScoreboard(){

  if(
    document.getElementById("lobby").style.display !== "none"
  ) return;

  socket.emit("requestScoreboard");

}

function closeScoreboard(){
  document.getElementById("scoreboard").style.display = "none";
}
function chooseTeam(team){
 socket.emit("chooseTeam",team);
}
function joinDeathmatch(){
 socket.emit("chooseTeam","dm");
}

function beHost(){
 socket.emit("beHost");
}

function toggleReady(){
 sendMyName();
 socket.emit("toggleReady");
}

function startMatch(){
 socket.emit("startRoulette");
}
function backLobby(){
 socket.emit("backLobby");
}

function sendMyName(){
 const val =
 document.getElementById("nameInput").value.trim();

 socket.emit("setName", val || "PLAYER");
}
document.getElementById("nameInput")
.addEventListener("input", () => {

  clearTimeout(window.nameTypingDelay);

  window.nameTypingDelay = setTimeout(() => {
    sendMyName();
  }, 120);

});
function setMode(mode){
 socket.emit("setMode",mode);
}
function createPlayerModel() {
  const group = new THREE.Group();

  // MATERIAIS
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x3d4a3d, roughness: 0.9 }); // Verde Musgo
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac });
  const gearMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5 }); // Equipamento preto

  // --- TRONCO (Composto por Peitoral e Abdomen para não ser um tubo) ---
  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.5, 0.4),
    clothMat
  );
  chest.position.y = 1.4;
  
  const stomach = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.4, 0.35),
    clothMat
  );
  stomach.position.y = 1.0;
  
  // Detalhe: Colete Tático (caixas pequenas no peito)
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.1), gearMat);
  pouch.position.set(0.15, 1.4, 0.2);
  const pouch2 = pouch.clone();
  pouch2.position.x = -0.15;

  group.add(chest, stomach, pouch, pouch2);

  // --- CABEÇA (Angular com Máscara/Capacete) ---
  const headGroup = new THREE.Group();
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.35), skinMat);
  
  const helmet = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.2, 0.4),
    gearMat
  );
  helmet.position.y = 0.15;
  
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.1, 0.05),
    new THREE.MeshBasicMaterial({ color: 0x00ffff })
  );
  visor.position.set(0, 0.05, 0.18);
  
  headGroup.add(face, helmet, visor);
  headGroup.position.y = 1.85;
  group.add(headGroup);

  // --- BRAÇOS (Segmentados: Ombro e Antebraço) ---
  function createArm(side) {
    const armGroup = new THREE.Group();
    
    // Ombreira
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), gearMat);
    
    // Bíceps
    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.4, 0.18), clothMat);
    upperArm.position.y = -0.25;
    
    // Antebraço
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.15), skinMat);
    forearm.position.y = -0.6;
const handSocket = new THREE.Group();
handSocket.position.set(-0.12, -0.82, 0);

armGroup.add(handSocket);
armGroup.handSocket = handSocket;
    armGroup.add(shoulder, upperArm, forearm);
    armGroup.position.set(side * 0.5, 1.55, 0);
    
    return armGroup;
  }

  const armR = createArm(1);
  const armL = createArm(-1);
  group.add(armR, armL);

  // --- PERNAS (Com Botas) ---
  function createLeg(x) {
    const legGroup = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), clothMat);
    
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.4, 0.3), gearMat);
    boot.position.y = -0.4;
    boot.position.z = 0.03;
    
    legGroup.add(thigh, boot);
    legGroup.position.set(x, 0.5, 0);
    return legGroup;
  }

  group.add(createLeg(0.2), createLeg(-0.2));
// label nome
const canvas = document.createElement("canvas");
canvas.width = 256;
canvas.height = 64;

const ctx = canvas.getContext("2d");
ctx.fillStyle = "white";
ctx.font = "bold 28px Arial";
ctx.textAlign = "center";
ctx.fillText("PLAYER",128,40);

const tex = new THREE.CanvasTexture(canvas);

const sprite = new THREE.Sprite(
 new THREE.SpriteMaterial({
   map: tex,
   transparent:true
 })
);

sprite.scale.set(3.5,0.9,1);
sprite.position.y = 2.8;

group.add(sprite);

group.nameSprite = sprite;
group.nameCanvas = canvas;
group.nameCtx = ctx;
group.nameTex = tex;
return {
  group,
  armR,
  armL,
  weaponMesh: null,
  lastWeapon: null,
  reloadAnim: 0
};
}
function equipWeapon(name){

  if(currentGunModel){
    gun.remove(currentGunModel);
  }

  currentGunModel = createWeaponModel(name);

  // 🔥 AJUSTE DE POSIÇÃO (ESSENCIAL)
  currentGunModel.position.set(0, -0.2, -0.5);
  currentGunModel.rotation.y = 0;

  gun.add(currentGunModel);
}
function createWeaponModel(name) {
  const g = new THREE.Group();

  // --- MATERIAIS ---
  const matBlack = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8, roughness: 0.2 });
  const matChrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.1 });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const matDarkGreen = new THREE.MeshStandardMaterial({ color: 0x2d3e2d, roughness: 0.8 });

  // --- HELPER PARA CANOS ---
  function addBarrel(radius, len, posZ, mat = matSteel) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat);
    b.rotation.x = Math.PI / 2;
    b.position.z = posZ - (len / 2);
    g.add(b);
  }

  // --- LÓGICA DE CONSTRUÇÃO POR NOME ---

  switch(name) {
    case 'pistol1': // GLOCK 18 (Bloco quadrada e funcional)
      const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.45), matBlack);
      const gGrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.15), matBlack);
      gGrip.position.set(0, -0.15, 0.1);
      g.add(gBody, gGrip);
      addBarrel(0.02, 0.46, 0.01);
      break;

    case 'pistol2': // DESERT EAGLE (Grande, pesada e cromada)
      const dBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.6), matChrome);
      const dGrip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.2), matBlack);
      dGrip.position.set(0, -0.2, 0.15);
      g.add(dBody, dGrip);
      addBarrel(0.035, 0.6, 0);
      break;

    case 'smg1': // MP5 (Compacta com carregador curvo)
      const mpBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.6), matBlack);
      const mpMag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 0.12), matSteel);
      mpMag.position.set(0, -0.25, -0.1);
      mpMag.rotation.x = 0.2;
      const mpStock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.3), matBlack);
      mpStock.position.z = 0.4;
      g.add(mpBody, mpMag, mpStock);
      addBarrel(0.03, 0.8, -0.2);
      break;

    case 'smg2': // UMP45 (Corpo alto de polímero e carregador reto)
      const umpBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.7), matBlack);
      const umpMag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.1), matBlack);
      umpMag.position.set(0, -0.3, -0.15);
      g.add(umpBody, umpMag);
      addBarrel(0.035, 0.8, -0.2);
      break;

    case 'rifle1': // AK-47 (Corpo clássico com madeira e carregador banana)
      const akBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.8), matSteel);
      const akWoodGrip = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.35), matWood);
      akWoodGrip.position.z = -0.4;
      const akStock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.5), matWood);
      akStock.position.set(0, -0.05, 0.6);
      const akMag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.2), matBlack);
      akMag.position.set(0, -0.3, -0.15);
      akMag.rotation.x = 0.4;
      g.add(akBody, akWoodGrip, akStock, akMag);
      addBarrel(0.035, 1.2, -0.3);
      break;

    case 'rifle2': // M4A1 (Tática, modular, carregador inclinado)
      const m4Body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.25, 0.7), matBlack);
      const m4Stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.4), matBlack);
      m4Stock.position.z = 0.5;
      const m4Mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.2), matSteel);
      m4Mag.position.set(0, -0.3, -0.1);
      m4Mag.rotation.x = -0.15;
      g.add(m4Body, m4Stock, m4Mag);
      addBarrel(0.03, 1.1, -0.2);
      break;

    case 'sniper': // AWP (Verde militar, cano longo, luneta grande)
      const awpBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.3, 1.4), matDarkGreen);
      const awpScope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7), matBlack);
      awpScope.rotation.x = Math.PI/2;
      awpScope.position.y = 0.25;
      const awpStock = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.6), matDarkGreen);
      awpStock.position.z = 1.0;
      g.add(awpBody, awpScope, awpStock);
      addBarrel(0.045, 2.2, -0.5);
      break;

    case 'marshal': // MARSHAL (Corpo fino, estilo rifle de caça, sem luneta)
      const marBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 1.2), matBlack);
      const marStock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.6), matWood);
      marStock.position.z = 0.8;
      g.add(marBody, marStock);
      addBarrel(0.035, 1.8, -0.4);
      break;

    case 'shotgun1': // SHOTGUN (Cano grosso, peça de pump em madeira)
      const shBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.25, 1.1), matBlack);
      const shPump = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.4), matWood);
      shPump.position.z = -0.4;
      g.add(shBody, shPump);
      addBarrel(0.06, 1.3, -0.2); // Cano bem largo
      break;

case 'knife': // 🔪 FACA DE COMBATE PROFISSIONAL (ORIENTAÇÃO CORRIGIDA)
  const knifeGroup = new THREE.Group();

  // ===== MATERIAIS =====
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x777777,
    metalness: 1.0,
    roughness: 0.2,
    emissive: 0x111111
  });

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x0a0a0a,
    roughness: 0.9,
    metalness: 0.1
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 0.0
  });

  // ==================================================
  // AGORA A FRENTE É -Z
  // cabo = atrás (+Z)
  // ponta = frente (-Z)
  // ==================================================

  // ===== LÂMINA =====
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.08, 0.4),
    bladeMat
  );
  blade.position.z = -0.22;
  blade.position.y = 0.02;

  // ===== PONTA =====
  const tipGeo = new THREE.CylinderGeometry(0, 0.08, 0.15, 3);
  const tip = new THREE.Mesh(tipGeo, bladeMat);

  tip.rotation.x = Math.PI / 2;
  tip.rotation.z = Math.PI;
  tip.scale.set(0.06, 1, 1);

  tip.position.z = -0.48;
  tip.position.y = 0.02;

  // ===== FIO =====
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.04, 0.4),
    chromeMat
  );
  edge.position.z = -0.22;
  edge.position.y = -0.01;

  // ===== CABO =====
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.02, 0.25, 8),
    handleMat
  );
  handle.rotation.x = Math.PI / 2;
  handle.scale.set(0.6, 1, 1);

  handle.position.z = 0.16; // ATRÁS

  // ===== ANÉIS =====
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.027, 0.027, 0.02, 16),
      chromeMat
    );

    ring.rotation.x = Math.PI / 2;
    ring.position.z = 0.07 + (i * 0.07);

    knifeGroup.add(ring);
  }

  // ===== GUARDA =====
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.12, 0.02),
    handleMat
  );
  guard.position.z = 0;

  // ===== POMO =====
  const pommel = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.04, 0.03),
    bladeMat
  );
  pommel.position.z = 0.30;

  // ===== MONTA =====
  knifeGroup.add(
    blade,
    tip,
    edge,
    handle,
    guard,
    pommel
  );

  // ===== AJUSTE NA MÃO =====
  knifeGroup.position.set(0.1, -0.1, 0.4);

  // inclinação natural
  knifeGroup.rotation.x = 0.15;
  knifeGroup.rotation.y = 0;
  knifeGroup.rotation.z = -0.35;

  g.add(knifeGroup);
  break;  }
g.traverse(obj=>{

 if(!obj.isMesh) return;
 if(!obj.material) return;

 // arma da mão continua aparecendo na frente
 obj.renderOrder = 1000;

 // mantém teste de profundidade correto
 obj.material.depthTest = true;

 // não grava no depth buffer (evita clip da arma)
 obj.material.depthWrite = false;

 // sempre renderiza
 obj.frustumCulled = false;

});
  return g;
}
function closeShop(){
  shopOpen = false;
  shop.style.display = "none";
  lockMouse();
  shooting = false;
}
function resumeGame(){
  pauseMenu.style.display = "none";
  lockMouse();
}
function lockMouse(){
  document.body.requestPointerLock();
}

function unlockMouse(){
  document.exitPointerLock();
}

function isMouseLocked(){
  return document.pointerLockElement === document.body;
}
function goHub(){
  window.location.href = "/";
}
function buy(name){
  socket.emit("buyWeapon", name);

  showMessage("Comprou: " + name);

  
}

function sell(type){
  socket.emit("sellWeapon", type);
}
function createBulletMark(pos, normal){

  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4,0.4),
    new THREE.MeshBasicMaterial({
      color:0x111111,
      transparent:true,
      opacity:0.8
    })
  );

  // empurra levemente pra fora da parede
  mark.position.copy(pos).add(normal.clone().multiplyScalar(0.01));

  // orientação correta (grudado na parede)
  const lookAt = pos.clone().add(normal);
  mark.lookAt(lookAt);

  scene.add(mark);

  bulletMarks.push({
    mesh: mark,
    life: 180
  });
}
function shootBullet() {
  // --- 1. GEOMETRIA DA BALA (Ponta Ogival) ---
  // Criamos uma bala que não é apenas um cilindro, mas tem uma ponta mais fina
  const bulletGroup = new THREE.Group();
  
  const bulletGeo = new THREE.CylinderGeometry(0.01, 0.02, 0.15, 8); // Bala menor e mais realista
  const bulletMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,      // Cor de latão/ouro
    metalness: 1.0, 
    roughness: 0.2,
    emissive: 0xffaa00,   // Brilho de calor
    emissiveIntensity: 2
  });

  const bulletMesh = new THREE.Mesh(bulletGeo, bulletMat);
  bulletMesh.rotation.x = Math.PI / 2;
  bulletGroup.add(bulletMesh);

  // --- 2. RASTRO (TRACER) MELHORADO ---
  // Usamos um rastro em formato de cone esticado para dar efeito de velocidade (motion blur)
  const trailGeo = new THREE.CylinderGeometry(0, 0.015, 1.5, 6);
  const trailMat = new THREE.MeshBasicMaterial({
    color: 0xffaa00,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending // Faz o rastro "brilhar" contra o fundo
  });

  const trail = new THREE.Mesh(trailGeo, trailMat);
  trail.rotation.x = Math.PI / 2;
  trail.position.z = 0.8; // Posicionado atrás da bala
  bulletGroup.add(trail);

  // --- 3. POSICIONAMENTO ---
const pos = new THREE.Vector3();

// origem híbrida CS2/Valorant:
// nasce perto da arma, mas alinhada com a câmera
pos.copy(camera.position);

let shotOffset = new THREE.Vector3(0.22, -0.18, -0.55);

// sniper ou marshal no scope = centraliza perfeito
if(
  aiming &&
  (
    gunName === "sniper" ||
    gunName === "marshal"
  )
){
  shotOffset = new THREE.Vector3(0.0, 0.0, -0.15);
}

pos.add(
  shotOffset.applyQuaternion(camera.quaternion)
);
// direção do centro da tela
const aimDir = new THREE.Vector3(0,0,-1);
aimDir.applyQuaternion(camera.quaternion);

// ponto distante no crosshair
const targetPoint = camera.position.clone()
  .add(aimDir.clone().multiplyScalar(200));

// direção REAL do cano até o crosshair
const dir = targetPoint.clone()
  .sub(pos)
  .normalize();

// arma atual
let gunName = "knife";

if(currentWeapon === "primary" && player.primary){
  gunName = player.primary.name;
}
else if(currentWeapon === "secondary" && player.secondary){
  gunName = player.secondary.name;
}

// movimento
const moving = input.w || input.a || input.s || input.d;

// scoped sniper / marshal = precisão máxima
const scopedPrecision =
  aiming &&
  (
    gunName === "sniper" ||
    gunName === "marshal"
  );

if(!scopedPrecision){

  let spread = 0.008;

  if(moving) spread = 0.02;

  if(gunName.includes("smg")) spread *= 1.4;
  if(gunName.includes("rifle")) spread *= 1.1;
  if(gunName.includes("pistol")) spread *= 0.9;
  if(gunName === "shotgun1") spread *= 3;

  dir.x += (Math.random()-0.5) * spread;
  dir.y += (Math.random()-0.5) * spread;
  dir.z += (Math.random()-0.5) * spread;

  dir.normalize();
}

  // Ajuste para sair exatamente da ponta do cano
pos.add(dir.clone().multiplyScalar(0.15));
// scoped sniper precisa nascer mais longe pra enxergar tracer
if(
  aiming &&
  (
    gunName === "sniper" ||
    gunName === "marshal"
  )
){
  bulletGroup.position.copy(
    pos.clone().add(dir.clone().multiplyScalar(1.8))
  );
}else{
  bulletGroup.position.copy(pos);
}
  bulletGroup.lookAt(
  bulletGroup.position.clone().add(dir)
); // Alinha a bala com a direção do tiro

  // --- 4. LOGICA DE MOVIMENTO ---
  bullets.push({
    mesh: bulletGroup,
    dir: dir.clone(),
    life: 140 // Aumentado para tiros de longa distância
  });

  scene.add(bulletGroup);

  // --- 5. MUZZLE FLASH (Efeito de Explosão de Cano) ---
  // Em vez de uma esfera perfeita, usamos um formato irregular de "estrela"
  const flashGroup = new THREE.Group();
  
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, // Núcleo branco para parecer mais quente
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending
  });

  // Criamos 3 esferas achatadas em ângulos diferentes para um flash orgânico
  for(let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 4, 4), flashMat);
    s.scale.set(Math.random() * 2, Math.random() * 0.5, Math.random() * 2);
    s.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    flashGroup.add(s);
  }

  flashGroup.position.copy(pos);
  scene.add(flashGroup);

  // Luz temporária para iluminar o cenário ao redor do tiro
  const flashLight = new THREE.PointLight(0xffaa00, 10, 3);
  flashLight.position.copy(pos);
  scene.add(flashLight);

  setTimeout(() => {
    scene.remove(flashGroup);
    scene.remove(flashLight);
  }, 40); // Flash muito rápido para ser realista
}
// ===== PLAYER =====
function checkCollision(nx, nz){

  for(const wall of walls){

    const dx = Math.abs(nx - wall.mesh.position.x);
    const dz = Math.abs(nz - wall.mesh.position.z);

    if(dx < wall.w + 0.5 && dz < wall.d + 0.5){
      return true;
    }
  }

  return false;
}
let player = {x:0,y:2,z:0,rotY:0,rotX:0};
const input = {w:0,s:0,a:0,d:0};


// ===== INPUT =====
document.addEventListener("input",(e)=>{
  if(e.target.id === "sens"){
    sensitivity = parseFloat(e.target.value);
  }
});
function inGameFocus(){
  return document.pointerLockElement === document.body &&
         !shopOpen &&
         pauseMenu.style.display !== "block" &&
         document.getElementById("lobby").style.display === "none";
}
document.addEventListener("keydown",e=>{

  if(inGameFocus()){
    if(e.code === "KeyE"){
 socket.emit("usePower",1);
}

if(e.code === "KeyC"){
 socket.emit("usePower",2);
}

if(e.code === "KeyX"){
 socket.emit("usePower",3);
}
  // bloqueia TAB
  if(e.code === "Tab"){
    e.preventDefault();
  }

  // bloqueia CTRL e atalhos
if(e.ctrlKey && e.code !== "ControlLeft" && e.code !== "ControlRight"){
  e.preventDefault();
  return;
}

  // bloqueia ALT
  if(e.altKey){
    e.preventDefault();
    return;
  }

}
if(e.code === "Tab"){
   e.preventDefault();
   openScoreboard();
}
  if(e.code==="KeyW") input.w=1;
  if(e.code==="KeyS") input.s=1;
  if(e.code==="KeyA") input.a=1;
  if(e.code==="KeyD") input.d=1;
if(e.code === "Digit1"){
  if(player.primary){
    currentWeapon = "primary";
    equipWeapon(player.primary.name);
  }else{
    showMessage("Sem arma primária");
  }
}

if(e.code === "Digit2"){
  if(player.secondary){
    currentWeapon = "secondary";
    equipWeapon(player.secondary.name);
  }else{
    showMessage("Sem arma secundária");
  }
}

if(e.code === "Digit3"){
  currentWeapon = "knife";

  equipWeapon("knife"); // 🔥 ESSENCIAL

  showMessage("Faca equipada");
}
if(e.code === "Escape"){

  const open = pauseMenu.style.display === "block";

  if(open){
    pauseMenu.style.display = "none";
    lockMouse();
  }else{
    pauseMenu.style.display = "block";
    unlockMouse();
  }
}

if(e.code === "KeyB"){

  shopOpen = !shopOpen;
  shop.style.display = shopOpen ? "block" : "none";
if(shopOpen){
  unlockMouse();
}else{
  lockMouse();
}
}
  if(e.code==="KeyR"){
    socket.emit("reload");
    reloading = 30;
  }

  if(e.code==="Space"){
    socket.emit("jump");
  }

if(e.code==="ShiftLeft" || e.code==="ShiftRight"){
  socket.emit("crouch",true);
}
});
document.addEventListener("keyup",e=>{
if(e.code === "Tab"){
   closeScoreboard();
}
  if(e.code==="KeyW") input.w=0;
  if(e.code==="KeyS") input.s=0;
  if(e.code==="KeyA") input.a=0;
  if(e.code==="KeyD") input.d=0;

 if(e.code==="ShiftLeft" || e.code==="ShiftRight"){
  socket.emit("crouch",false);
}
});

document.addEventListener("mousemove",e=>{
    
if(isMouseLocked() && !shopOpen && pauseMenu.style.display !== "block"){
let sens = sensitivity;

if(aiming){
  sens *= 0.35;
}

player.rotY -= e.movementX * sens;
player.rotX -= e.movementY * sens;
    player.rotX = Math.max(-Math.PI/2,Math.min(Math.PI/2,player.rotX));
  }
});

document.addEventListener("mousedown",(e)=>{
if(e.button === 2){

  if(
    currentWeapon === "primary" &&
    player.primary &&
    (
      player.primary.name === "sniper" ||
      player.primary.name === "marshal"
    )
  ){
    aiming = true;
  }

}
  // 👉 só botão esquerdo
  if(e.button !== 0) return;

 if(currentWeapon === "knife" && knifeAttack <= 0){
    knifeAttack = 10;
    socket.emit("knife");
    return;
  }
  // 🚫 não atira fora do jogo
  if(
    !isMouseLocked() ||
    shopOpen ||
    pauseMenu.style.display === "block"
  ){
    return;
  }

  // 🚫 sem arma
  if(
    (currentWeapon === "primary" && !player.primary) ||
    (currentWeapon === "secondary" && !player.secondary)
  ){
    if(noWeaponCooldown <= 0){
      showMessage("Sem arma equipada");
      noWeaponCooldown = 30;
    }
    return;
  }

  if(currentWeapon === "knife"){
  knifeAttack = 10; // duração da animação
  socket.emit("knife"); // manda pro server
  return;
}

shooting = true;

});
document.addEventListener("mouseup",(e)=>{
if(e.button === 2){
  aiming = false;
}
  if(e.button !== 0) return;

  shooting = false;

});
// 🔥 COLOCA AQUI EMBAIXO
document.addEventListener("wheel",(e)=>{
 
  if(switchDelay > 0) return;
  e.preventDefault();

  const available = [];

  if(player.primary) available.push("primary");
  if(player.secondary) available.push("secondary");

  available.push("knife"); // sempre tem faca

  if(available.length <= 1) return;

  let index = available.indexOf(currentWeapon);

  if(index === -1) index = 0;

  // scroll baixo = próxima
  if(e.deltaY > 0){
    index++;
    if(index >= available.length) index = 0;
  }

  // scroll cima = anterior
  if(e.deltaY < 0){
    index--;
    if(index < 0) index = available.length - 1;
  }

  currentWeapon = available[index];

  // equipa visual
  if(currentWeapon === "primary"){
    equipWeapon(player.primary.name);
    showMessage(player.primary.name);
  }

  else if(currentWeapon === "secondary"){
    equipWeapon(player.secondary.name);
    showMessage(player.secondary.name);
  }

  else if(currentWeapon === "knife"){
    equipWeapon("knife");
    showMessage("Faca equipada");
    
  }
   shooting = false;
   switchingWeapon = true;
   switchDelay = 28;
});
// ===== MAPA =====
// ===== MAPA fy_pool_day REAL =====

// chão
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(80,80),
  new THREE.MeshStandardMaterial({color:0xffffff})
);
floor.rotation.x = -Math.PI/2;
scene.add(floor);


// piscina (água)
const pool = new THREE.Mesh(
  new THREE.PlaneGeometry(14,10),
  new THREE.MeshStandardMaterial({
    color:0x3aa7ff,
    transparent: true,
    opacity: 0.82,
    metalness: 0.15,
    roughness: 0.15,
    depthWrite:false
  })
);

waterTexture.wrapS = THREE.RepeatWrapping;
waterTexture.wrapT = THREE.RepeatWrapping;
waterTexture.repeat.set(2,2);

// 🔥 ESSENCIAL (deita o plano)
pool.rotation.x = -Math.PI / 2;

// posição correta (ligeiramente acima do chão)
;pool.position.set(0,0.12,0);

scene.add(pool);
const poolBottom = new THREE.Mesh(
  new THREE.PlaneGeometry(13.6,9.6),
  new THREE.MeshBasicMaterial({
    color:0x1e90ff
  })
);

poolBottom.rotation.x = -Math.PI / 2;
poolBottom.position.set(0,-2.02,0);

scene.add(poolBottom);
// paredes da piscina
function poolWall(x,z,w,d){
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(w,2,d),
    new THREE.MeshBasicMaterial({color:0x2f6fa3})
  );

  wall.position.set(x,-1,z);
  scene.add(wall);
}

// laterais
poolWall(0,-5,14,0.5);
poolWall(0,5,14,0.5);
poolWall(-7,0,0.5,10);
poolWall(7,0,0.5,10);
// paredes
function wall(x,z,w,d,color=0xffffff){
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w,4,d),
    new THREE.MeshBasicMaterial({color})
  );

  m.position.set(x,2,z);
  scene.add(m);

  walls.push({
    
    mesh: m,
    w: w/2,
    d: d/2
  });
  obstacles.push(m);
}

// bordas externas
// topo (TR vermelho)
wall(0,-40,80,2,0xff4444);

// baixo (CT azul)
wall(0,40,80,2,0x3399ff);

// esquerda (CT azul)
wall(-40,0,2,80,0x3399ff);

// direita (TR vermelho)
wall(40,0,2,80,0xff4444);

// spawn CT
wall(-25,0,2,20,0x3399ff);

// spawn TR
wall(25,0,2,20,0xff4444);

// lado CT (azul)
wall(-10,-15,20,2,0x3399ff);
wall(-10,15,20,2,0x3399ff);

// lado TR (vermelho)
wall(10,-15,20,2,0xff4444);
wall(10,15,20,2,0xff4444);

// lockers (lado CT)
function locker(x,z){

 new THREE.MeshBasicMaterial({map: lockerTexture});

  const l = new THREE.Mesh(
    new THREE.BoxGeometry(6,3,2),
    new THREE.MeshBasicMaterial({map: lockerTexture})
  );

  l.position.set(x,1.5,z);
  scene.add(l);
  obstacles.push(l);
}

locker(-18,-10);
locker(-18,10);

function coverL(x,z,rot=0){

  const mat = new THREE.MeshBasicMaterial({map: coverTexture});

  // parte horizontal
  const h = new THREE.Mesh(
    new THREE.BoxGeometry(6,3,2), // horizontal mais largo
    mat
  );

  // parte vertical
  const v = new THREE.Mesh(
    new THREE.BoxGeometry(2,3,6), // vertical mais longo
    mat
  );

  h.position.set(0,1.5,0);
  v.position.set(0,1.5,0);

  const group = new THREE.Group();
  group.add(h);
  group.add(v);
  group.position.set(x,0,z);
  group.rotation.y = rot;

  scene.add(group);
  obstacles.push(group);
}
// ===== COVERS EM L (CORRIGIDOS) =====

// norte (mais pra fora)
coverL(-18,-28,0);
coverL(18,-28,Math.PI/2);

// sul
coverL(-18,28,Math.PI);
coverL(18,28,-Math.PI/2);

// oeste
coverL(-28,-18,Math.PI/2);
coverL(-28,18,Math.PI);

// leste
coverL(28,-18,0);
coverL(28,18,-Math.PI/2);
// caixas centrais
function crate(x,z){

 new THREE.MeshBasicMaterial({map: crateTexture});

  const c = new THREE.Mesh(
    new THREE.BoxGeometry(4,2,4),
    new THREE.MeshBasicMaterial({map: crateTexture})
  );

  c.position.set(x,1,z);
  scene.add(c);
  obstacles.push(c);
}

// CT
crate(-10,0);

// TR
crate(10,0);
// iluminação
const light = new THREE.DirectionalLight(0xffffff,1);
light.position.set(10,20,10);
scene.add(light);

scene.background = new THREE.Color(0xbfdfff);

// ===== OUTROS =====
const others = {};

// ===== NETWORK =====
socket.on("init",(data)=>{
  player.x = data.x;
  player.z = data.z;
});
//SOCKETS
socket.on("shieldBubble",(data)=>{

 if(data.active){
   activeFX["🛡️"] = true;
 }else{
   delete activeFX["🛡️"];
   powerFx.style.opacity = "0";
 }

});
socket.on("fireState",(data)=>{

 fireMode = data.active;

 if(data.active){

   enableFX("🔥",999999);

 }else{

   delete activeFX["🔥"];
   powerFx.style.opacity = "0";

 }

});;
socket.on("speedState",(data)=>{

   if(data.active){

      enableFX("⚡",999999);

   }else{

      delete activeFX["⚡"];

   }

});

socket.on("burnVictim",()=>{

 burnFx = 420;

 flashColor(`
radial-gradient(circle,
rgba(255,120,0,.35),
rgba(255,0,0,.22),
rgba(0,0,0,.75))
`);

});

socket.on("burnVictim",()=>{
 burnFx = 420;
});
const powerIcons = [
"🔥","⚡","💣","🛡️","🚀","❄️","☠️","💉","🎯","🌀"
];
socket.on("powerUsedFX",(data)=>{

const durations = {
"🔥":180,
"⚡":240,
"💉":70,
"🛡️":140,
"❄️":180,
"👟":240,
"🔋":40,
"👁️":180,
"🩹":300,
"💨":40
};

enableFX(data.power,durations[data.power]||60);

});
socket.on("startRoulette",()=>{

const overlay = document.getElementById("rouletteOverlay");
const icons = document.querySelectorAll(".rIcon");

overlay.style.display = "flex";

let spins = 0;

const timer = setInterval(()=>{

icons.forEach(el=>{
el.innerText =
powerIcons[
Math.floor(Math.random()*powerIcons.length)
];
});

spins++;

},90);

window.rouletteTimer = timer;

});

socket.on("rouletteResult",(data)=>{

clearInterval(window.rouletteTimer);

const icons = document.querySelectorAll(".rIcon");

const my = data[socket.id];
document.getElementById("power1").innerText = my[0];
document.getElementById("power2").innerText = my[1];
document.getElementById("power3").innerText = my[2];
if(!my) return;

for(let i=0;i<3;i++){
icons[i].innerText = my[i];
}

document.getElementById("roulettePlayerName").innerText =
"LOADOUT READY";

setTimeout(()=>{

document.getElementById("rouletteOverlay").style.display = "none";

},2200);

});
socket.on("multiKill",(data)=>{

 showMultiKill(data.streak);

 let txt = "";

 if(data.streak === 2) txt = "DOUBLE KILL";
 else if(data.streak === 3) txt = "TRIPLE KILL";
 else if(data.streak === 4) txt = "QUADRA KILL";
 else if(data.streak === 5) txt = "PENTA KILL";
 else if(data.streak >= 6) txt = "FANTÁSTICO";

 if(txt){
   addKillFeed(data.name, txt, "streak");
 }

});
socket.on("killFeed",(data)=>{
  addKillFeed(
    data.killer,
    data.victim,
    data.weapon
  );
});
socket.on("gotHit",(data)=>{

damageFlash = 22;
cameraShake = 14;

showHitDirection(data.fromX,data.fromZ);

spawnBloodHit();
spawnBloodHit();
spawnBloodHit();

});
socket.on("lobbyUpdate",(data)=>{

let ct = "";
let tr = "";
let dm = "";

const isTeam = data.gameMode === "team";
const lobbyInner = document.getElementById("lobbyInner");

lobbyInner.style.gridTemplateColumns =
isTeam ? "1fr 320px 1fr" : "1fr";

lobbyInner.style.width =
isTeam ? "980px" : "520px";
for(const p of data.players){

let tag = `
<div class="playerSlot">
${p.name || "PLAYER"}
${p.ready ? ' <span class="ready">✔</span>' : ''}
${p.host ? ' <span class="host">👑</span>' : ''}
</div>
`;

if(isTeam){

  if(p.team === "ct") ct += tag;
  else if(p.team === "tr") tr += tag;

}else{

  dm += tag;

}

}

/* BOTÕES */
document.getElementById("joinCtBtn").style.display =
isTeam ? "block" : "none";

document.getElementById("joinTrBtn").style.display =
isTeam ? "block" : "none";

document.getElementById("joinDmBtn").style.display =
isTeam ? "none" : "block";

/* COLUNAS */
document.querySelector(".ctSide").style.display =
isTeam ? "flex" : "none";

document.querySelector(".trSide").style.display =
isTeam ? "flex" : "none";

/* LISTAS */
if(isTeam){

  document.getElementById("ctList").innerHTML = ct;
  document.getElementById("trList").innerHTML = tr;
  document.getElementById("playerCount").innerText =
  data.players.length + " PLAYERS";

}else{

  document.getElementById("playerCount").innerHTML =
'<div style="font-size:14px;margin-bottom:12px;opacity:.7;letter-spacing:2px;">PLAYERS</div>' + dm;

}

/* START HOST */
document.getElementById("startBtn").style.display =
socket.id === data.hostId ? "block" : "none";

});
socket.on("scoreUpdate",(data)=>{

const hud = document.getElementById("scoreHud");

hud.style.display = "block";

if(data.mode === "team"){
 hud.innerText =
 "CT " + data.ct + " x " + data.tr + " TR";
}else{
 hud.innerText =
 data.leader + " - " + data.kills + "/20";
}

});

socket.on("scoreboardData",(data)=>{

const box = document.getElementById("scoreboard");
const body = document.getElementById("scoreboardBody");

function row(p,pos,color="white"){
return `
<div style="
display:grid;
grid-template-columns:60px 1fr 120px 120px;
padding:12px 20px;
border-bottom:1px solid rgba(255,255,255,.05);
font-size:18px;
font-weight:700;
align-items:center;
color:${color};
">
<div>#${pos}</div>
<div>${p.name}</div>
<div>${p.kills}</div>
<div>${p.deaths}</div>
</div>
`;
}

let html = `
<div style="
display:grid;
grid-template-columns:60px 1fr 120px 120px;
padding:14px 20px;
font-size:15px;
font-weight:900;
letter-spacing:2px;
background:rgba(255,255,255,.04);
border-bottom:2px solid rgba(255,255,255,.08);
">
<div>POS</div>
<div>PLAYER</div>
<div>KILLS</div>
<div>MORTES</div>
</div>
`;

if(data.mode === "team"){

function teamRows(list,color){
let html = "";

for(let i=0;i<list.length;i++){

const p = list[i];

html += `
<div style="
display:grid;
grid-template-columns:50px 1fr 80px 80px;
padding:10px 14px;
border-bottom:1px solid rgba(255,255,255,.05);
font-size:17px;
font-weight:700;
align-items:center;
color:${color};
">
<div>#${i+1}</div>
<div>${p.name}</div>
<div>${p.kills}</div>
<div>${p.deaths}</div>
</div>
`;
}

return html;
}

html = `
<div style="
display:grid;
grid-template-columns:1fr 1fr;
gap:0;
min-height:420px;
">

<div style="
border-right:1px solid rgba(255,255,255,.08);
">

<div style="
padding:14px;
font-size:24px;
font-weight:900;
text-align:center;
background:rgba(0,120,255,.18);
color:#42b8ff;
">
CT TEAM
</div>

${teamRows(data.ct,"#42b8ff")}

</div>

<div>

<div style="
padding:14px;
font-size:24px;
font-weight:900;
text-align:center;
background:rgba(255,60,60,.18);
color:#ff6666;
">
TR TEAM
</div>

${teamRows(data.tr,"#ff6666")}

</div>

</div>
`;
}else{

let pos = 1;

for(const p of data.list){
html += row(p,pos,"white");
pos++;
}

}

body.innerHTML = html;
box.style.display = "block";

});
socket.on("matchEnded",(data)=>{

document.exitPointerLock();

document.getElementById("endMatch").style.display = "flex";
document.getElementById("scoreHud").style.display = "none";
document.getElementById("winnerText").innerText =
data.winner;

let html = "";

for(const p of data.ranking){
 html += `
 <div style="
 padding:10px;
 border-bottom:1px solid #333;
 font-size:18px;
 ">
 ${p.name} - ${p.kills} KILLS
 </div>
 `;
}

document.getElementById("rankingBox").innerHTML = html;

});
socket.on("backLobby",()=>{

document.getElementById("endMatch").style.display = "none";
document.getElementById("lobby").style.display = "flex";
document.getElementById("scoreHud").style.display = "none";

});
socket.on("matchStarted",()=>{

 document.getElementById("lobby").style.display = "none";

 lockMouse();

});
  socket.on("damageHit",(data)=>{

  // se dano veio sem coords válidas, usa centro
  if(
    data.x === undefined ||
    data.y === undefined ||
    data.z === undefined
  ){
    createScreenDamageText(data.damage);
    return;
  }

  createDamageText(
    data.damage,
    data.x,
    data.y,
    data.z
  );
});

socket.on("state",(data)=>{

  const serverPlayers = data.players;
  const me = serverPlayers[socket.id];
if(me && me.abilityShield > 0){
  enableFX("🛡️",999999);
}else{
  delete activeFX["🛡️"];
}
  const revealOn = me && me.reveal > 0;
  for(const id in serverPlayers){
    if(me && me.healActive > 0){
   enableFX("💉",999999);
}else{
   delete activeFX["💉"];
}
if(me){

const oldPrimary = player.primary ? player.primary.name : null;
const oldSecondary = player.secondary ? player.secondary.name : null;

player.primary = me.primary;
player.secondary = me.secondary;

// se morreu / sem armas = faca
if(!me.primary && !me.secondary){

  currentWeapon = "knife";
  equipWeapon("knife");
}

// comprou primária nova
else if(me.primary && me.primary.name !== oldPrimary){

  currentWeapon = "primary";
  equipWeapon(me.primary.name);
}

// comprou secundária nova
else if(!me.primary && me.secondary && me.secondary.name !== oldSecondary){

  currentWeapon = "secondary";
  equipWeapon(me.secondary.name);
}



let eTxt = "READY";
let cTxt = "READY";

if(me.abilityShield > 0 && me.powers[0] === "🛡️"){
  eTxt = "USING";
}
else if(me.coolE > 0){
  eTxt = Math.ceil(me.coolE/60)+"s";
}

if(me.coolC > 0){
  cTxt = Math.ceil(me.coolC/60)+"s";
}

document.getElementById("power1").innerText =
me.powers[0] + " " + eTxt;

document.getElementById("power2").innerText =
me.powers[1] + " " + cTxt;

document.getElementById("power3").innerText =
me.powers[2] + " " + me.ult + "%";

}
if(me.hp === 100 && me.spawnProt > 295){

  reloading = 0;
  switchDelay = 0;
  switchingWeapon = false;
  shootEffect = 0;

  recoilOffset = 0;
  recoilVelocity = 0;
  knifeAttack = 0;

  gun.position.set(0,0,0);
  gun.rotation.set(0,0,0);
}
    if(id === socket.id) continue;

if(!others[id]){
  const model = createPlayerModel();
  scene.add(model.group);
  others[id] = model;
}
//OTHERS
    const p = serverPlayers[id];
    // atualizar nome
const ctx = others[id].group.nameCtx;
const tex = others[id].group.nameTex;

ctx.clearRect(0,0,256,64);
ctx.fillStyle = "white";
ctx.font = "bold 28px Arial";
ctx.textAlign = "center";
ctx.fillText(p.name || "PLAYER",128,40);

tex.needsUpdate = true;
    // cor por time
let teamColor = 0xffffff;

if(p.team === "ct") teamColor = 0x3399ff;
if(p.team === "tr") teamColor = 0xff3333;

others[id].group.traverse(obj=>{
  if(obj.isMesh && obj.material){
    obj.material.color.setHex(teamColor);
  }
});
    if(p.reload > 0){
   others[id].reloadAnim = p.reload;
}
    let currentWeaponName = "knife";

if(p.equipped === "primary" && p.primary){
  currentWeaponName = p.primary.name;
}

if(p.equipped === "secondary" && p.secondary){
  currentWeaponName = p.secondary.name;
}

if(others[id].lastWeapon !== currentWeaponName){

others[id].lastWeapon = currentWeaponName;

  if(others[id].weaponMesh){
   others[id].group.remove(others[id].weaponMesh);
  }

  let weaponName = "knife";

  if(p.equipped === "primary" && p.primary){
    weaponName = p.primary.name;
  }

  if(p.equipped === "secondary" && p.secondary){
    weaponName = p.secondary.name;
  }

const mesh = createWeaponModel(weaponName);

mesh.scale.set(0.55,0.55,0.55);

// posição REAL da mão direita

mesh.position.set(0.00,1.69,1.08);


mesh.rotation.x = 0;
mesh.rotation.y = Math.PI;
mesh.rotation.z = 0;
others[id].group.add(mesh);

  others[id].weaponMesh = mesh;

others[id].armL.position.set(-0.50,1.55,0.00);
}
// X e Z suave
others[id].group.position.x += (p.x - others[id].group.position.x) * 0.3;
others[id].group.position.z += (p.z - others[id].group.position.z) * 0.3;

// 🔥 Y DIRETO (SEM LERP)
others[id].group.position.y = p.y - 1.9;

// rotação do corpo
others[id].group.rotation.y = p.rotY + Math.PI;
//HABILIDADES
if(revealOn){

  others[id].group.traverse(obj=>{
    if(obj.isMesh){

      obj.material.transparent = true;
      obj.material.opacity = 0.55;
      obj.material.depthTest = false;
      obj.material.emissive = new THREE.Color(0xff0000);
    }
  });

}else{

  others[id].group.traverse(obj=>{
    if(obj.isMesh){

      obj.material.opacity = 1;
      obj.material.depthTest = true;
      obj.material.emissive = new THREE.Color(0x000000);
    }
  });

}
if(p.abilityShield > 0){

 if(!others[id].shieldBubble){

   const geo = new THREE.SphereGeometry(2.1,36,36);

const mat = new THREE.MeshPhongMaterial({
  color:0x33bbff,
  emissive:0x00aaff,
  emissiveIntensity:2.2,
  transparent:true,
  opacity:0.18,
  side:THREE.DoubleSide,
  depthWrite:false
});

const bubble = new THREE.Mesh(geo,mat);

bubble.position.y = 1.0;

// IMPORTANTE:
bubble.renderOrder = 5;
bubble.frustumCulled = false;

// NÃO desligar depthTest
bubble.material.depthTest = true;
bubble.material.depthWrite = false;

   others[id].group.add(bubble);
   others[id].shieldBubble = bubble;

   const edges = new THREE.LineSegments(
 new THREE.EdgesGeometry(geo),
 new THREE.LineBasicMaterial({
    color:0x66ddff,
  transparent:true,
  opacity:1,
  linewidth:2
 })
);

bubble.add(edges);
 }

 const t = Date.now()*0.01;

 const s = 1.08 + Math.sin(t)*0.06;

 others[id].shieldBubble.scale.set(s,s,s);

others[id].shieldBubble.material.opacity =
0.18 + Math.sin(t*2)*0.14;
}else{

 if(others[id].shieldBubble){

   others[id].group.remove(others[id].shieldBubble);
   others[id].shieldBubble.geometry.dispose();
   others[id].shieldBubble.material.dispose();
   others[id].shieldBubble = null;

 }

}
if(p.healActive > 0){

 others[id].group.traverse(obj=>{
   if(obj.isMesh && obj.material){

     obj.material.emissive = new THREE.Color(0x00ff66);
     obj.material.emissiveIntensity = 1.4;

   }
 });

 // partículas verdes subindo
 const orb = new THREE.Mesh(
   new THREE.SphereGeometry(0.12,8,8),
   new THREE.MeshBasicMaterial({
     color:0x00ff66,
     transparent:true,
     opacity:0.6
   })
 );

 orb.position.copy(others[id].group.position);
 orb.position.y += 1 + Math.random()*1.4;
 orb.position.x += (Math.random()-0.5)*0.8;
 orb.position.z += (Math.random()-0.5)*0.8;

 scene.add(orb);

 setTimeout(()=>scene.remove(orb),220);

}
if(p.speedBoost > 0){

  others[id].group.traverse(obj=>{
    if(obj.isMesh && obj.material && obj.material.emissive){

      obj.material.emissive.setHex(0x00bbff);
      obj.material.emissiveIntensity = 1.2;

    }
  });

  const trail = new THREE.Mesh(
    new THREE.SphereGeometry(0.18,8,8),
    new THREE.MeshBasicMaterial({
      color:0x00bbff,
      transparent:true,
      opacity:0.45
    })
  );

  trail.position.copy(others[id].group.position);
  scene.add(trail);

  setTimeout(()=>scene.remove(trail),120);

}else if(p.healActive <= 0){

  others[id].group.traverse(obj=>{
    if(obj.isMesh && obj.material && obj.material.emissive){

      obj.material.emissive.setHex(0x000000);
      obj.material.emissiveIntensity = 0;

    }
  });

}
if(p.spawnProt > 0){
  others[id].group.traverse(m=>{
    if(m.material) m.material.opacity = 0.45;
    if(m.material) m.material.transparent = true;
  });
}else{
  others[id].group.traverse(m=>{
    if(m.material) m.material.opacity = 1;
  });
}
if(others[id].reloadAnim > 0){

   others[id].reloadAnim--;

   const t = others[id].reloadAnim;

   others[id].armR.rotation.z = Math.sin(t * 0.25) * 1.2;
   others[id].armR.rotation.x = -0.8;

   others[id].armL.rotation.z = -Math.sin(t * 0.25) * 0.8;
   others[id].armL.rotation.x = -1.0;

}else{

   // POSIÇÃO DO BRAÇO DIREITO (arma)
   others[id].armR.position.set(0.50,1.55,-0.08);

   // braço direito acompanha mira vertical
   others[id].armR.rotation.x = -1.38 - (p.rotX * 0.9);
   others[id].armR.rotation.x = -1.38 - (p.rotX * 0.9);

if(others[id].weaponMesh){
  others[id].weaponMesh.rotation.x = -p.rotX * 0.9;
}

   // acompanha lateral suave
   others[id].armR.rotation.y = -0.15;

   // leve compensação lateral
   others[id].armR.rotation.z = -0.35 + (p.rotX * 0.15);

   // braço esquerdo acompanha junto
   others[id].armL.rotation.x = -1.4 - (p.rotX * 0.6);
   others[id].armL.rotation.y = -0.25;
   others[id].armL.rotation.z = 0.5;
}
  }


if(me){

const oldPrimary = player.primary ? player.primary.name : null;
const oldSecondary = player.secondary ? player.secondary.name : null;

  player.primary = me.primary;
  player.secondary = me.secondary;

  // 🔥 EQUIPAR AUTOMÁTICO AO COMPRAR
  if(me.primary && me.primary.name !== oldPrimary){
    equipWeapon(me.primary.name);
    currentWeapon = "primary";
  }

  if(me.secondary && me.secondary.name !== oldSecondary){
    equipWeapon(me.secondary.name);
    currentWeapon = "secondary";
  }
}
 if(me){
  player.x = me.x;
  player.y = me.y; // <<< FALTAVA ISSO
  player.z = me.z;

const hp = Math.max(0, me.hp);
const shield = Math.max(0, me.shield != null ? me.shield : 0);

if(window.lastHp === undefined){
  window.lastHp = hp;
}

document.getElementById("hp").innerText = hp;
document.getElementById("shield").innerText = shield;

document.getElementById("hpBar").style.width = hp + "%";
if(me.healActive > 0){

 const pulse = 18 + Math.sin(Date.now()*0.012)*10;

 hpBar.style.transform = "scaleY(1.08)";
 hpBar.style.boxShadow =
 `0 0 ${pulse}px rgba(0,255,120,1)`;

 shieldBar.style.transform = "scaleY(1.08)";
 shieldBar.style.boxShadow =
 `0 0 ${pulse}px rgba(0,180,255,1)`;

}else{

 hpBar.style.transform = "scaleY(1)";
 shieldBar.style.transform = "scaleY(1)";

}
if(burnFx > 0){

 burnFx--;

 hpBar.style.background =
 "linear-gradient(90deg,#ff2200,#ff8800,#ffff00)";

 hpBar.style.boxShadow =
 "0 0 22px rgba(255,80,0,.95)";

}else{

 hpBar.style.background =
 "linear-gradient(90deg,#00ff66,#7dff00)";
}
document.getElementById("shieldBar").style.width = shield + "%";

// efeito de cura
if(hp > window.lastHp){

  const heal = document.getElementById("healOverlay");
  const bar = document.getElementById("hpBar");

 heal.style.opacity = "1";
heal.style.transform = "scale(1.02)";

  bar.style.boxShadow =
  "0 0 28px rgba(0,255,120,1)";

  setTimeout(()=>{
    heal.style.opacity = "0";
heal.style.transform = "scale(1)";

    bar.style.boxShadow =
    "0 0 18px rgba(0,255,90,.45)";
  },220);

}

window.lastHp = hp;
  let ammoText = "0 / 0";

if(currentWeapon === "primary" && player.primary){
  ammoText = player.primary.ammo + " / " + player.primary.maxAmmo;
}
else if(currentWeapon === "secondary" && player.secondary){
  ammoText = player.secondary.ammo + " / " + player.secondary.maxAmmo;
}
else if(currentWeapon === "knife"){
  ammoText = "∞";
}

if(ammoText.includes("/")){
const parts = ammoText.split("/");
document.getElementById("ammo").innerText = parts[0].trim();
document.getElementById("ammoSmall").innerText = "/ " + parts[1].trim();
}else{
document.getElementById("ammo").innerText = ammoText;
document.getElementById("ammoSmall").innerText = "";
}

  

const weaponUI = document.getElementById("weaponName");

if(currentWeapon === "knife"){
weaponUI.innerText = "KNIFE";
}else if(currentWeapon === "primary" && player.primary){
weaponUI.innerText = player.primary.name.toUpperCase();
}else if(currentWeapon === "secondary" && player.secondary){
weaponUI.innerText = player.secondary.name.toUpperCase();
}else{
weaponUI.innerText = "NO WEAPON";
}
}
if(me && me.hit){

hitTimer = 10;
damageFlash = 22;
cameraShake = 14;

showHitDirection(me);
spawnBloodHit();

}
});
socket.on("shootFX",(data)=>{

  if(data.id === socket.id){
    shootBullet();
    return;
  }

  const enemy = others[data.id];
  if(!enemy) return;

  let pos = new THREE.Vector3();

  if(enemy.weaponMesh){

    enemy.weaponMesh.getWorldPosition(pos);

    const dir = new THREE.Vector3(0,0,-1);

    dir.applyQuaternion(
      enemy.weaponMesh.getWorldQuaternion(
        new THREE.Quaternion()
      )
    );

    pos.add(dir.clone().multiplyScalar(1.2));

    // =========================
    // TRACER INIMIGO
    // =========================
    const bulletGroup = new THREE.Group();

    const bullet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01,0.02,0.15,8),
      new THREE.MeshStandardMaterial({
        color:0xffd700,
        metalness:1,
        roughness:0.2,
        emissive:0xffaa00,
        emissiveIntensity:2
      })
    );

    bullet.rotation.x = Math.PI / 2;
    bulletGroup.add(bullet);

    const trail = new THREE.Mesh(
      new THREE.CylinderGeometry(0,0.015,1.5,6),
      new THREE.MeshBasicMaterial({
        color:0xffaa00,
        transparent:true,
        opacity:0.4,
        blending:THREE.AdditiveBlending
      })
    );

    trail.rotation.x = Math.PI / 2;
    trail.position.z = 0.8;

    bulletGroup.add(trail);

    bulletGroup.position.copy(pos);
    bulletGroup.lookAt(
      pos.clone().add(dir)
    );

    scene.add(bulletGroup);

    bullets.push({
      mesh: bulletGroup,
      dir: dir.clone(),
      life: 35
    });

  }

  // muzzle flash
  const flash = new THREE.PointLight(
    0xffaa00,4,3
  );

  flash.position.copy(pos);

  scene.add(flash);

  setTimeout(()=>{
    scene.remove(flash);
  },60);

});
// ===== LOOP =====
function animate(){

  requestAnimationFrame(animate);
  //Colisão

    // CAMERA ANIMATE
  camera.position.set(player.x,player.y,player.z);

if(cameraShake > 0){
camera.position.x += (Math.random()-0.5) * 0.35;
camera.position.y += (Math.random()-0.5) * 0.22;
camera.rotation.z = (Math.random()-0.5) * 0.03;
  cameraShake--;
}
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.rotY;
camera.rotation.x = player.rotX;
camera.rotation.z *= 0.8;

  //RECOIL
  waterTexture.offset.x += 0.001;
waterTexture.offset.y += 0.001;
// aplica força
recoilOffset += recoilVelocity;

// aplica na câmera
player.rotX += recoilOffset;

// resistência (freia subida)
recoilVelocity *= 0.6;

// retorno da arma (ESSENCIAL)
recoilOffset *= 0.8;
// posição da arma (sempre na frente da câmera)
gun.position.copy(camera.position);
gun.rotation.copy(camera.rotation);

// 🔪 AQUI
if(currentWeapon === "knife"){

  if(knifeAttack > 0){

    // progresso da animação (0 → 1)
    const t = 1 - (knifeAttack / knifeMax);

    // curva suave (ease)
    const ease = Math.sin(t * Math.PI);

    // 🔪 MOVIMENTO EM ARCO
    gun.rotation.x -= ease * 0.8;   // desce forte
    gun.rotation.y += ease * 0.3;   // leve lateral
    gun.position.z -= ease * 0.4;   // avança
    gun.position.x += ease * 0.2;   // puxa pro lado

    knifeAttack--;
  }
}
// offset da arma
gun.translateX(0.4);
gun.translateY(-0.3);
gun.translateZ(-0.8);
//Vida na Arma
const swayX = Math.sin(Date.now()*0.005) * 0.01;
const swayY = Math.cos(Date.now()*0.005) * 0.01;

gun.position.x += swayX;
gun.position.y += swayY;
if(activeFX["⚡"]){

 gun.position.x += Math.sin(Date.now()*0.04)*0.03;
 gun.position.y += Math.cos(Date.now()*0.04)*0.02;

}
if(aiming){

  let targetFov = sniperFov;

  if(
    player.primary &&
    player.primary.name === "marshal"
  ){
    targetFov = marshalFov;
  }

  camera.fov += (targetFov - camera.fov) * 0.15;

}else{
  camera.fov += (normalFov - camera.fov) * 0.15;
}

camera.updateProjectionMatrix();

document.getElementById("scope").style.display =
aiming ? "block" : "none";

document.getElementById("crosshair").style.display =
aiming ? "none" : "block";
if(reloading > 0){

  reloading--;

  const t = reloading;

  let weaponType = "pistol";

  if(currentWeapon === "primary" && player.primary){
    const name = player.primary.name;

    if(name.includes("rifle")) weaponType = "rifle";
    if(name.includes("smg")) weaponType = "smg";
    if(name.includes("sniper") || name.includes("marshal")) weaponType = "sniper";
    if(name.includes("shotgun")) weaponType = "shotgun";
  }

  // ===== PISTOLA =====
  if(weaponType === "pistol"){
    gun.rotation.z = Math.sin(t * 0.2) * 0.3;
    gun.position.y -= 0.01;
  }

  // ===== SMG =====
  if(weaponType === "smg"){
    gun.position.y -= 0.02;
    gun.rotation.z = 0.4;

    if(t < 20){
      gun.rotation.z = -0.2;
    }
  }

  // ===== RIFLE =====
  if(weaponType === "rifle"){
    gun.position.y -= 0.03;
    gun.rotation.z = 0.5;

    if(t < 25){
      gun.position.z += 0.05; // puxar ferrolho
    }
  }

  // ===== SNIPER =====
  if(weaponType === "sniper"){
    gun.position.z += Math.sin(t * 0.3) * 0.1;
    gun.rotation.y = 0.3;
  }

  // ===== SHOTGUN =====
  if(weaponType === "shotgun"){
    gun.position.z += Math.sin(t * 0.4) * 0.2; // pump
  }

}else{
  gun.position.y += (0 - gun.position.y) * 0.2;
  gun.rotation.z *= 0.8;
}
if(shootEffect > 0){
  shootEffect--;

  gunBody.material.emissive = new THREE.Color(0xffaa00);
}else{
  gunBody.material.emissive = new THREE.Color(0x000000);
}
if(
  shooting &&
  !switchingWeapon &&
  shootDelay <= 0 &&
  !reloading &&
  currentWeapon !== "knife" &&
  isMouseLocked() &&
  !shopOpen &&
  pauseMenu.style.display !== "block"
){

  // 🚫 SEM ARMA
  if(
    (currentWeapon === "primary" && !player.primary) ||
    (currentWeapon === "secondary" && !player.secondary)
  ){
    if(noWeaponCooldown <= 0){
  showMessage("Sem arma equipada");
  noWeaponCooldown = 30; // meio segundo (60fps)
}
return;
  }

  let ammo = 0;

  if(currentWeapon === "primary"){
    ammo = player.primary.ammo;
  }
  else if(currentWeapon === "secondary"){
    ammo = player.secondary.ammo;
  }

  if(ammo <= 0){
    socket.emit("reload");
    reloading = 40;
    return;
  }

socket.emit("shoot", {
  weapon: currentWeapon,
  rotY: player.rotY,
  rotX: player.rotX,
  aiming: aiming
});

  shootEffect = 5;
const moving = input.w || input.a || input.s || input.d;

let weaponName = "knife";

if(currentWeapon === "primary" && player.primary){
  weaponName = player.primary.name;
}
else if(currentWeapon === "secondary" && player.secondary){
  weaponName = player.secondary.name;
}

const stats = weaponStats[weaponName] || {
  recoil:0.0002,
  delay:5
};

let recoilAmount = stats.recoil;

if(moving){
  recoilAmount *= 1.8;
}

recoilVelocity += recoilAmount;

shootDelay = stats.delay;



}

if(shootDelay > 0) shootDelay--;

if(switchDelay > 0){
  switchDelay--;

  // animação arma subindo
  gun.position.y -= 0.03;
}else{
  switchingWeapon = false;
}
socket.emit("input",{
  input:{
    w: input.w,
    s: input.s,
    a: input.a,
    d: input.d
  },
  rotY: player.rotY,
  rotX: player.rotX,
  weapon: currentWeapon
});

for(let i=bullets.length-1;i>=0;i--){

  const b = bullets[i];

  const prev = b.mesh.position.clone();
b.mesh.position.addScaledVector(b.dir, 3);
  

  for(const obj of obstacles){

    const box = new THREE.Box3().setFromObject(obj);

    if(box.containsPoint(b.mesh.position)){

      const normal = new THREE.Vector3(
        b.mesh.position.x - obj.position.x,
        0,
        b.mesh.position.z - obj.position.z
      ).normalize();

      createBulletMark(b.mesh.position, normal);

      scene.remove(b.mesh);
      bullets.splice(i,1);
      break;
    }
  }

  b.life--;

  if(b.life <= 0){
    scene.remove(b.mesh);
    bullets.splice(i,1);
  }
}
for(let i=bulletMarks.length-1;i>=0;i--){

  const m = bulletMarks[i];

  m.life--;
if(bulletMarks.length > 50){
  scene.remove(bulletMarks[0].mesh);
  bulletMarks.shift();
}
  if(m.life <= 0){
    scene.remove(m.mesh);
    bulletMarks.splice(i,1);
  }
}
if(noWeaponCooldown > 0) noWeaponCooldown--;
const overlay = document.getElementById("damageOverlay");
const blood = document.getElementById("lowHpBlood");

if(damageFlash > 0){
  overlay.style.opacity = damageFlash / 8;
  damageFlash--;
}else{
  overlay.style.opacity = 0;
}

const hpNow = parseInt(document.getElementById("hp").innerText) || 100;

if(hpNow <= 20){

const pulse =
0.55 + Math.sin(Date.now()*0.012) * 0.25;

blood.style.opacity = pulse;

camera.fov += (68 - camera.fov) * 0.05;
}else{
  blood.style.opacity = 0;
}
updatePowerFX();
if(burnFx > 0){

 burnFx--;

 damageOverlay.style.opacity = "0.45";

 damageOverlay.style.background = `
radial-gradient(circle,
rgba(255,120,0,.22),
rgba(255,0,0,.18),
rgba(60,0,0,.55))`;

}else{
 damageOverlay.style.opacity = "0";
}
  renderer.render(scene,camera);
}
window.onload = () => {
  document.body.requestPointerLock();
};
window.addEventListener("click", ()=>{

  const lobbyOpen =
    document.getElementById("lobby").style.display !== "none";

  if(
    lobbyOpen ||
    shopOpen ||
    pauseMenu.style.display === "block"
  ){
    return;
  }

  if(!isMouseLocked()){
    lockMouse();
  }

});
animate();
function createDamageText(text,x,y,z){

  const div = document.createElement("div");

  div.innerText = text;
  div.style.position = "absolute";
  div.style.color = "#ff3333";
  div.style.fontWeight = "bold";
  div.style.fontSize = "26px";
  div.style.pointerEvents = "none";
  div.style.textShadow = "0 0 8px black";
  div.style.zIndex = "9999";

  document.body.appendChild(div);

  let offset = 0;

  const anim = setInterval(()=>{

    offset += 0.04;

    const pos = new THREE.Vector3(
      x,
      y + offset,
      z
    );

    pos.project(camera);

    const screenX =
      (pos.x * 0.5 + 0.5) * innerWidth;

    const screenY =
      (-pos.y * 0.5 + 0.5) * innerHeight;

    div.style.left = screenX + "px";
    div.style.top = screenY + "px";

    div.style.opacity = 1 - (offset / 1.2);

    if(offset >= 1.2){
      clearInterval(anim);
      div.remove();
    }

  },16);
}