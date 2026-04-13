const socket = io("/", {
  path: "/socket.io",
  transports: ["websocket"]
});
socket.on("connect", ()=>{
  sendLobbyData();
});
socket.emit("joinGame","battle");

const canvas = document.getElementById("gameCanvas");
canvas.style.cursor = "none";
const ctx = canvas.getContext("2d");
const damages = [];
canvas.width = innerWidth;
canvas.height = innerHeight;
const rarityColor = {
  common: "#aaaaaa",
  rare: "#3b82f6",
  epic: "#a855f7",
  legendary: "#facc15"
};
let waterZones = [];
let state = {players:{},bullets:[],obstacles:[],items:[],world:{}};
let survivalStartTime = Date.now();
let myName = "Player";
let myColor = "#00ff88";
const colorOptions = [
  "#00ff88",
  "#ff4444",
  "#3b82f6",
  "#facc15",
  "#a855f7",
  "#ffffff"
];
const recoil = {};
const lastShotTime = {};
const input = {w:0,s:0,a:0,d:0,angle:0};
let mouse = {x: canvas.width/2, y: canvas.height/2};
const camera = {x:0,y:0};
const explosions = [];
document.addEventListener("keydown",e=>{

  if(state.lobby && state.lobby.gameEnded){

    if(e.key === "r"){
      socket.emit("voteRestart");
    }

    if(e.key === "Escape"){
      location.reload();
    }
  }
});
document.getElementById("killLimitSelect").onchange = (e)=>{
  socket.emit("setKillLimit", Number(e.target.value));
};
document.addEventListener("keydown",e=>{
  if(e.key === "r"){
    socket.emit("reload");
  }
});
const lobbyUI = document.getElementById("lobbyScreen");
const playerList = document.getElementById("playerList");

document.getElementById("nameInput").onchange = (e)=>{
  socket.emit("setName", e.target.value);
};

document.getElementById("colorPicker").oninput = (e)=>{
  myColor = e.target.value;
  socket.emit("setColor", myColor);
};

document.getElementById("readyBtn").onclick = ()=>{
  socket.emit("toggleReady");
};

document.getElementById("hostBtn").onclick = ()=>{
  socket.emit("becomeHost");
};

document.getElementById("startBtn").onclick = ()=>{
  socket.emit("startGame");
};
document.addEventListener("keydown",e=>{
  if(e.key === "1") socket.emit("switchWeapon",0);
  if(e.key === "2") socket.emit("switchWeapon",1);
});
document.addEventListener("keydown",e=>{
  if(e.key==="w")input.w=1;
  if(e.key==="s")input.s=1;
  if(e.key==="a")input.a=1;
  if(e.key==="d")input.d=1;
});
document.addEventListener("keyup",e=>{
  if(e.key==="w")input.w=0;
  if(e.key==="s")input.s=0;
  if(e.key==="a")input.a=0;
  if(e.key==="d")input.d=0;
});
document.addEventListener("keydown",e=>{
if(e.key === "g"){
const me = state.players[socket.id];
if(!me) return;

const worldMouseX = mouse.x + camera.x;
const worldMouseY = mouse.y + camera.y;

socket.emit("throwGrenade",{
  targetX: worldMouseX,
  targetY: worldMouseY
});
}
});
canvas.addEventListener("click",(e)=>{


  // respawn normal
  const me = state.players[socket.id];
  if(me && !me.alive){
    socket.emit("respawn");
  }
});

canvas.addEventListener("mousemove",e=>{

  mouse.x = e.clientX;
  mouse.y = e.clientY;

  input.angle = Math.atan2(
    e.clientY - canvas.height/2,
    e.clientX - canvas.width/2
  );
});


let shooting = false;

canvas.addEventListener("mousedown", ()=>{
  shooting = true;
});

canvas.addEventListener("mouseup", ()=>{
  shooting = false;
});
setInterval(()=>{
  socket.emit("input",{
    ...input,
    shooting
  });
},1000/60);


socket.on("state", data=>{
  state = data;
 // explosões baseadas nas granadas
  if(data.grenades){
    data.grenades.forEach(g=>{
      if(g.timer < 5){
        explosions.push({x:g.x,y:g.y,time:20});
      }
    });
  }
  if(data.lobby){

    lobbyUI.style.display = data.lobby.inGame ? "none" : "flex";

    playerList.innerHTML = "";

    for(const id in data.lobby.players){
      const p = data.lobby.players[id];

      const div = document.createElement("div");

      div.textContent =
        (id === data.lobby.host ? "👑 " : "") +
        p.name +
        (p.ready ? " ✅" : "");

      div.style.color = p.color;

      playerList.appendChild(div);
    }
  }
});
socket.on("damage", data=>{
  damages.push({
    x: data.x,
    y: data.y,
    value: data.value,
    armor: data.armor,
    life: 60
  });
});
function sendLobbyData(){
  socket.emit("setName", myName);
  socket.emit("setColor", myColor);
}
function drawPlayer(p,id){

  const x = p.x - camera.x;
  const y = p.y - camera.y;

  const isMe = id === socket.id;

  ctx.save();
  ctx.translate(x,y);

  // ===== SOMBRA =====
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 10, 10, 6, 0, 0, Math.PI*2);
  ctx.fill();

  // ===== PERNAS (NÃO ROTACIONA) =====
 const moving = p.input && (p.input.w || p.input.a || p.input.s || p.input.d);
  const t = Date.now()/120;
  const offset = moving ? Math.sin(t)*2 : 0;

  ctx.fillStyle = "#222";
  ctx.fillRect(-6, 6 + offset, 4, 6);
  ctx.fillRect(2, 6 - offset, 4, 6);

  // ===== TRONCO =====
 ctx.fillStyle = p.color || "#00ff88";
  ctx.beginPath();
  ctx.roundRect(-7, -8, 14, 16, 4);
  ctx.fill();

  // ===== CABEÇA =====
  ctx.beginPath();
  ctx.arc(0, -10, 5, 0, Math.PI*2);
  ctx.fillStyle = "#ffe0bd";
  ctx.fill();

  // ===== AGORA ROTACIONA SÓ A ARMA =====
  ctx.save();
  ctx.rotate(p.angle);
// ===== CALCULA RECOIL PRIMEIRO =====
let recoilOffset = 0;

const r = recoil[id];
if(r){
  const elapsed = Date.now() - r.time;

  if(elapsed < 150){
    recoilOffset = -Math.sin(elapsed / 150 * Math.PI) * r.force;
  } else {
    delete recoil[id];
  }
}
const weapon = p.weapons[p.currentWeapon];

if (weapon) {
    // Braço do personagem
    ctx.fillStyle = "#ffe0bd";
    ctx.fillRect(6 + recoilOffset * 0.5, -2, 8, 3);

    if (weapon === "pistol") {
        ctx.fillStyle = "#111";
        ctx.fillRect(10 + recoilOffset, -3, 12, 4); // Corpo
        ctx.fillStyle = "#333";
        ctx.fillRect(10 + recoilOffset, -4, 12, 2); // Slide
    } 
    else if (weapon === "shotgun") {
        ctx.fillStyle = "#4a2c1a"; 
        ctx.fillRect(8 + recoilOffset, -2, 10, 4); // Madeira
        ctx.fillStyle = "#222";
        ctx.fillRect(18 + recoilOffset, -3, 16, 3); // Cano metal
    } 
    else if (weapon === "sniper") {
        ctx.fillStyle = "#111";
        ctx.fillRect(8 + recoilOffset, -2, 35, 3); // Cano longo
        ctx.fillStyle = "#333";
        ctx.fillRect(15 + recoilOffset, -5, 10, 3); // Mira/Scope
    }
    else if (weapon === "smg") {
    ctx.fillStyle = "#666";
    ctx.fillRect(10 + recoilOffset, -2, 14, 3);
    ctx.fillRect(10 + recoilOffset, -2, 4, 8);
}

else if (weapon === "rifle") {
    ctx.fillStyle = "#333";
    ctx.fillRect(10 + recoilOffset, -2, 20, 3);
    ctx.fillRect(10 + recoilOffset, -2, 6, 10);
}

else if (weapon === "burst") {
    ctx.fillStyle = "#555";
    ctx.fillRect(10 + recoilOffset, -2, 16, 3);
}

else if (weapon === "minigun") {
    ctx.fillStyle = "#999";
    ctx.beginPath();
    ctx.arc(15 + recoilOffset, 0, 6, 0, Math.PI*2);
    ctx.fill();
}

else if (weapon === "railgun") {
    ctx.fillStyle = "#00ffff";
    ctx.fillRect(10 + recoilOffset, -2, 25, 3);
}

    // Muzzle flash (fogo do disparo)
   if (r && (Date.now() - r.time < 40)) {
        ctx.fillStyle = "rgba(255, 165, 0, 0.8)";
        ctx.beginPath();
        ctx.arc(weapon === "sniper" ? 45 : 30 + recoilOffset, 0, 6, 0, Math.PI * 2);
        ctx.fill();
    }
}


ctx.restore(); // arma
ctx.restore(); // player
}
function draw(){
 if(state.lobby && state.lobby.gameEnded){

  const winner = state.lobby.winner;
  const isWinner = winner === socket.id;

  ctx.fillStyle = "rgba(0,0,0,0.8)";
  ctx.fillRect(0,0,canvas.width,canvas.height);

  ctx.fillStyle = isWinner ? "#00ff88" : "#ff4444";
  ctx.font = "bold 50px Arial";
  ctx.textAlign = "center";

  ctx.fillText(
    isWinner ? "VITÓRIA" : "DERROTA",
    canvas.width/2,
    150
  );

  // ranking
  let y = 250;

  state.ranking.forEach((p,i)=>{
    ctx.fillStyle = "white";
    ctx.fillText(
      `${i+1}. ${p.name} - ${p.kills}`,
      canvas.width/2,
      y
    );
    y += 40;
  });

  ctx.fillText("Pressione R para REINICIAR", canvas.width/2, y+40);
  ctx.fillText("Pressione ESC para LOBBY", canvas.width/2, y+80);

  return;
}
// --- CHÃO REALISTA ---
// Cor base de grama escura
ctx.fillStyle = "#2d4d1f"; 
ctx.fillRect(0, 0, canvas.width, canvas.height);

// Desenha detalhes de textura (moitas e terra) baseados na posição do mundo
ctx.save();
ctx.translate(-camera.x, -camera.y);

// Grid de terra/detalhes orgânicos
for (let x = 0; x < state.world.width; x += 150) {
    for (let y = 0; y < state.world.height; y += 150) {
        // Apenas desenha se estiver visível na tela para não travar
        if (x > camera.x - 150 && x < camera.x + canvas.width + 150 &&
            y > camera.y - 150 && y < camera.y + canvas.height + 150) {
            
            ctx.fillStyle = "rgba(0,0,0,0.05)";
            ctx.beginPath();
            ctx.arc(x + (x % 30), y + (y % 40), 20, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
ctx.restore();

// Grid de coordenadas sutil
ctx.strokeStyle = "rgba(255,255,255,0.02)";
ctx.lineWidth = 1;
for(let y= -camera.y%50; y<canvas.height; y+=50){
  ctx.beginPath();
  ctx.moveTo(0,y);
  ctx.lineTo(canvas.width,y);
  ctx.stroke();
}
if(state.ranking){

  let x = canvas.width - 200;
  let y = 300;

  ctx.fillStyle = "white";
  ctx.font = "16px Arial";
  ctx.fillText("RANKING", x, y);

  y += 20;

  state.ranking.forEach((p,i)=>{
    ctx.fillText(
      `${i+1}. ${p.name} (${p.kills})`,
      x,
      y
    );
    y += 20;
  });
}
  const me = state.players[socket.id];

  if(me){
    camera.x += ((me.x - canvas.width/2) - camera.x)*0.1;
    camera.y += ((me.y - canvas.height/2) - camera.y)*0.1;
  }
  if(me && me.grenades > 0){

  const range = 150;

  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.arc(canvas.width/2, canvas.height/2, range, 0, Math.PI*2);
  ctx.stroke();

  const targetX = Math.cos(input.angle)*range;
  const targetY = Math.sin(input.angle)*range;

  ctx.fillStyle = "yellow";
  ctx.beginPath();
  ctx.arc(canvas.width/2 + targetX, canvas.height/2 + targetY,5,0,Math.PI*2);
  ctx.fill();
}
// ===== INVENTÁRIO COD STYLE =====
// ===== INVENTÁRIO HUD PREMIUM =====
if (me) {
    const baseX = canvas.width - 220;
    const baseY = 40;
    const slotW = 180;
    const slotH = 50;

    function drawModernSlot(x, y, weapon, active, index) {
        // Fundo com gradiente ou transparência sólida
        ctx.fillStyle = active ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.4)";
        ctx.beginPath();
        ctx.roundRect(x, y, slotW, slotH, 4);
        ctx.fill();

        // Borda lateral de destaque se ativo
        if (active) {
            ctx.fillStyle = "#00ff88"; // Cor de destaque (verde)
            ctx.fillRect(x, y, 4, slotH);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        } else {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
        }
        ctx.strokeRect(x, y, slotW, slotH);

        // Número do slot (Teclas 1 e 2)
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
        ctx.font = "10px Orbitron, Arial";
        ctx.fillText(index + 1, x + 5, y + 12);

        if (weapon) {
            // Desenho minimalista da silhueta da arma no slot
            ctx.save();
            ctx.translate(x + 40, y + 25);
            ctx.fillStyle = active ? "white" : "rgba(255, 255, 255, 0.6)";
            
            if (weapon === "pistol") {
                ctx.fillRect(0, 0, 25, 6);
                ctx.fillRect(0, 0, 8, 12);
            } else if (weapon === "shotgun") {
                ctx.fillRect(0, 0, 45, 7);
                ctx.fillRect(0, 4, 15, 6);
            } else if (weapon === "sniper") {
                ctx.fillRect(-10, 0, 65, 4);
                ctx.fillRect(15, -4, 15, 3); // Scope
                ctx.fillRect(-10, 0, 10, 10); // Coronha
            }
            ctx.restore();

            // Nome da Arma
            ctx.fillStyle = "white";
            ctx.font = "bold 12px Arial";
            ctx.textAlign = "right";
            ctx.fillText(weapon.toUpperCase(), x + slotW - 10, y + slotH - 10);
            ctx.textAlign = "left";
        } else {
            ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
            ctx.font = "italic 11px Arial";
            ctx.fillText("EMPTY SLOT", x + 55, y + 30);
        }
    }

    // Desenha Slots de Armas
    drawModernSlot(baseX, baseY, me.weapons[0], me.currentWeapon === 0, 0);
    drawModernSlot(baseX, baseY + 60, me.weapons[1], me.currentWeapon === 1, 1);

    // --- SLOT DE GRANADA ---
    const gY = baseY + 120;
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.roundRect(baseX, gY, 80, 40, 4);
    ctx.fill();
    ctx.strokeStyle = me.grenades > 0 ? "rgba(0, 255, 0, 0.3)" : "rgba(255, 255, 255, 0.1)";
    ctx.strokeRect(baseX, gY, 80, 40);

    // Ícone Granada
    ctx.fillStyle = "#4d6b35";
    ctx.beginPath();
    ctx.arc(baseX + 20, gY + 20, 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = "white";
    ctx.font = "bold 14px Arial";
    ctx.fillText("G", baseX + 5, gY + 12); // Tecla de atalho
    ctx.font = "16px Arial";
    ctx.fillText("x" + me.grenades, baseX + 40, gY + 26);
}
if(me){
  const weapon = me.weapons[me.currentWeapon];
if(me.reloading){

  const duration = 3000; // visual (aproximado)
  const progress = (Date.now() % duration) / duration;

  const barW = 200;
  const barH = 10;

  const x = canvas.width/2 - barW/2;
  const y = canvas.height/2 + 60;

  // fundo
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x,y,barW,barH);

  // barra
  ctx.fillStyle = "#00ff88";
  ctx.fillRect(x,y,barW*progress,barH);

  // texto
  ctx.fillStyle = "white";
  ctx.font = "bold 16px Arial";
  ctx.textAlign = "center";
  ctx.fillText("RECARREGANDO...", canvas.width/2, y-10);

  ctx.textAlign = "left";
}
  if(weapon){
    ctx.fillStyle = "white";
    ctx.font = "20px Arial";

    ctx.fillText(
      me.ammo[weapon] + " / ∞",
      canvas.width - 120,
      220
    );
  }
}
if(me && !me.alive){

  // ===== FUNDO ESCURECIDO =====
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // ===== TEXTO "VOCÊ MORREU" =====
  ctx.fillStyle = "#ff4444";
  ctx.font = "bold 50px Arial";
  ctx.textAlign = "center";
  ctx.fillText("VOCÊ MORREU", canvas.width/2, canvas.height/2 - 80);

  // ===== CAIXA DO BOTÃO =====
  const btnW = 220;
  const btnH = 60;
  const x = canvas.width/2 - btnW/2;
  const y = canvas.height/2 - btnH/2;

  // efeito hover fake (pulse)
  const pulse = Math.sin(Date.now()/200) * 10;

  // fundo botão
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.roundRect(x - pulse*0.2, y - pulse*0.2, btnW + pulse*0.4, btnH + pulse*0.4, 8);
  ctx.fill();

  // borda
  ctx.strokeStyle = "#00ff88";
  ctx.lineWidth = 2;
  ctx.stroke();

  // texto botão
  ctx.fillStyle = "white";
  ctx.font = "bold 20px Arial";
  ctx.fillText("CLIQUE PARA RENASCER", canvas.width/2, canvas.height/2 + 8);

  // ===== DICA =====
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = "14px Arial";
  ctx.fillText("Clique em qualquer lugar", canvas.width/2, canvas.height/2 + 50);

  ctx.textAlign = "left";
}
// itens no chão
state.items.forEach(it=>{
const x = it.x - camera.x;
    const y = it.y - camera.y;

    ctx.save();
    ctx.translate(x, y);
    
    // Brilho no chão sob o item
    const pulse = Math.sin(Date.now() / 200) * 5;
    ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 15 + pulse, 8 + pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    if (it.type === "pistol") {
        ctx.fillStyle = "#222";
        ctx.fillRect(-6, -2, 12, 4); // Cano
        ctx.fillRect(-6, -2, 4, 8);  // Cabo
        ctx.fillStyle = "#444";
        ctx.fillRect(0, -3, 6, 2);   // Slide
    }
if (it.type === "smg") {
    ctx.fillStyle = "#666";
    ctx.fillRect(-8, -2, 16, 4);
    ctx.fillRect(-4, -2, 6, 8);
}

if (it.type === "rifle") {
    ctx.fillStyle = "#333";
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillRect(-6, -2, 6, 10);
}

if (it.type === "burst") {
    ctx.fillStyle = "#555";
    ctx.fillRect(-8, -2, 16, 4);
    ctx.fillRect(-3, -4, 6, 3);
}

if (it.type === "minigun") {
    ctx.fillStyle = "#999";
    ctx.beginPath();
    ctx.arc(0,0,6,0,Math.PI*2);
    ctx.fill();
}

if (it.type === "railgun") {
    ctx.fillStyle = "#00ffff";
    ctx.fillRect(-12, -2, 24, 3);
}
    if (it.type === "shotgun") {
        ctx.fillStyle = "#4a2c1a"; // Madeira
        ctx.fillRect(-12, 0, 10, 5); // Coronha
        ctx.fillStyle = "#222";    // Metal
        ctx.fillRect(-5, -2, 20, 4); // Cano longo
        ctx.fillStyle = "#333";
        ctx.fillRect(-2, 1, 8, 3);   // Bomba/Pumpe
    }

    if (it.type === "sniper") {
        ctx.fillStyle = "#1a1a1a";
        ctx.fillRect(-15, -1, 30, 3); // Cano extra longo
        ctx.fillRect(-15, -1, 8, 6);  // Coronha
        ctx.fillStyle = "#444";
        ctx.fillRect(-2, -4, 10, 3);  // Mira telescópica (Scope)
        ctx.fillStyle = "#555";
        ctx.fillRect(4, -5, 1, 2);    // Lente
    }

    if (it.type === "grenade") {
        ctx.fillStyle = "#3b4d2b";
        ctx.beginPath();
        ctx.roundRect(-5, -6, 10, 12, 3);
        ctx.fill();
        ctx.fillStyle = "#222";
        ctx.fillRect(-2, -8, 4, 3);   // Pino
    }

    if (it.type === "armor") {
        ctx.fillStyle = "#1e3a8a"; // Azul militar
        ctx.beginPath();
        ctx.moveTo(-10, -10);
        ctx.lineTo(10, -10);
        ctx.lineTo(10, 5);
        ctx.lineTo(0, 12);
        ctx.lineTo(-10, 5);
        ctx.fill();
        ctx.strokeStyle = "#3b82f6";
        ctx.stroke();
    }
    if (it.type === "medkit_half") {
    ctx.fillStyle = "#facc15"; // amarelo

    // caixa
    ctx.fillRect(-6, -6, 12, 12);

    // cruz
    ctx.fillStyle = "white";
    ctx.fillRect(-2, -5, 4, 10);
    ctx.fillRect(-5, -2, 10, 4);
}

if (it.type === "medkit_full") {
    ctx.fillStyle = "#22c55e"; // verde

    // caixa
    ctx.fillRect(-7, -7, 14, 14);

    // cruz
    ctx.fillStyle = "white";
    ctx.fillRect(-2, -6, 4, 12);
    ctx.fillRect(-6, -2, 12, 4);
}
    
    ctx.restore();
});
if(me){
  ctx.fillStyle = "white";
  ctx.fillText("HP: "+Math.floor(me.hp),20,250);
  ctx.fillText("Armor: "+Math.floor(me.armor),20,270);
  ctx.fillText("Grenades: "+me.grenades,20,290);
 const current = me.weapons[me.currentWeapon];
ctx.fillText("Weapon: "+(current||"NONE"),20,310);
}
  // obstáculos
state.obstacles.forEach(o=>{
  const x=o.x-camera.x;
  const y=o.y-camera.y;

  // sombra
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(x+5,y+5,o.w,o.h);

  // parede
  ctx.fillStyle = "#8b6f47";
  ctx.fillRect(x,y,o.w,o.h);

  // textura fake (linhas)
  ctx.strokeStyle = "rgba(0,0,0,0.2)";
  for(let i=0;i<o.w;i+=10){
    ctx.beginPath();
    ctx.moveTo(x+i,y);
    ctx.lineTo(x+i,y+o.h);
    ctx.stroke();
  }

  // borda
  ctx.strokeStyle = "#3e2f1c";
  ctx.lineWidth = 2;
  ctx.strokeRect(x,y,o.w,o.h);
});
  // ===== EXPLOSÕES =====
for(let i=explosions.length-1;i>=0;i--){
  const e = explosions[i];

const radius = (40-e.time)*1.5;

// glow externo
ctx.fillStyle = "rgba(255,150,0,0.2)";
ctx.beginPath();
ctx.arc(e.x-camera.x,e.y-camera.y,radius,0,Math.PI*2);
ctx.fill();

// núcleo
ctx.fillStyle = "orange";
ctx.beginPath();
ctx.arc(e.x-camera.x,e.y-camera.y,radius*0.6,0,Math.PI*2);
ctx.fill();

  e.time--;
  if(e.time<=0) explosions.splice(i,1);
}
for(let i=damages.length-1;i>=0;i--){
  const d = damages[i];

  const x = d.x - camera.x;
  const y = d.y - camera.y - (60 - d.life);

  if(d.value > 40){
    ctx.fillStyle = "yellow";
    ctx.font = "bold 20px Arial";
  } else {
    ctx.fillStyle = d.armor ? "#00aaff" : "#ff4444";
    ctx.font = "bold 16px Arial";
  }

  ctx.fillText(d.value, x, y); // 👈 FALTAVA ISSO

  d.life--;

  if(d.life <= 0){
    damages.splice(i,1);
  }
}
  // players
  for(const id in state.players){
    const p=state.players[id];
    if(p.alive) drawPlayer(p,id);
  }
// ===== RECOIL POR ARMA (CERTO) =====
let appliedRecoil = false;

state.bullets.forEach(b=>{

  if(appliedRecoil) return;

  if(b.owner === socket.id){

    if(!lastShotTime[b.owner] || Date.now() - lastShotTime[b.owner] > 30){

      const me = state.players[socket.id];
      if(!me) return;

      const weapon = me.weapons[me.currentWeapon];

     const recoilMap = {
  pistol: 2.5,
  smg: 0.4,
  shotgun: 6,
  rifle: 1.5,
  sniper: 8,
  burst: 2,
  minigun: 0.2,
  railgun: 10
};

      recoil[socket.id] = {
        force: recoilMap[weapon] || 4,
        time: Date.now()
      };

      lastShotTime[b.owner] = Date.now();
      appliedRecoil = true;
    }
  }

});
  // balas
state.bullets.forEach(b=>{
  const x = b.x - camera.x;
  const y = b.y - camera.y;

  // trilha
  ctx.strokeStyle = "yellow";
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(
    x - Math.cos(b.angle)*10,
    y - Math.sin(b.angle)*10
  );
  ctx.stroke();

  // ponta
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(x,y,2,0,Math.PI*2);
  ctx.fill();
});
// ===== CROSSHAIR NO MOUSE =====
const cx = mouse.x;
const cy = mouse.y;

ctx.strokeStyle = "white";
ctx.lineWidth = 2;

// linhas
ctx.beginPath();
ctx.moveTo(cx-10, cy);
ctx.lineTo(cx-3, cy);

ctx.moveTo(cx+3, cy);
ctx.lineTo(cx+10, cy);

ctx.moveTo(cx, cy-10);
ctx.lineTo(cx, cy-3);

ctx.moveTo(cx, cy+3);
ctx.lineTo(cx, cy+10);

ctx.stroke();

// ponto
ctx.fillStyle = "white";
ctx.beginPath();
ctx.arc(cx, cy, 2, 0, Math.PI*2);
ctx.fill();
// ===== VIDA + ARMOR =====
if(me){

  const barWidth = 300;
  const barHeight = 12;

  const x = canvas.width/2 - barWidth/2;
  const y = canvas.height - 40;

  // fundo
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(x, y, barWidth, barHeight);

  // vida
  ctx.fillStyle = "#00ff88";
  ctx.fillRect(x, y, barWidth * (me.hp/100), barHeight);

  // armor (overlay azul)
  ctx.fillStyle = "rgba(0,150,255,0.7)";
  ctx.fillRect(x, y-6, barWidth * (me.armor/100), 4);

  // borda
  ctx.strokeStyle = "white";
  ctx.strokeRect(x, y, barWidth, barHeight);
}
// ===== MINIMAPA =====
const mapSize = 180;
const mapX = 20;
const mapY = 20;

// fundo claro
ctx.fillStyle="rgba(255,255,255,0.1)";
ctx.fillRect(mapX,mapY,mapSize,mapSize);

// borda
ctx.strokeStyle="white";
ctx.strokeRect(mapX,mapY,mapSize,mapSize);

// players
for(const id in state.players){
  const p=state.players[id];

  ctx.fillStyle = p.color || "#00ff88";

  ctx.beginPath();
  ctx.arc(
    mapX + (p.x/state.world.width)*mapSize,
    mapY + (p.y/state.world.height)*mapSize,
    3,0,Math.PI*2
  );
  ctx.fill();
}

  for(const id in state.players){
    const p=state.players[id];
    ctx.fillStyle=id===socket.id?"lime":"red";
    ctx.fillRect(
      20 + (p.x/state.world.width)*mapSize,
      20 + (p.y/state.world.height)*mapSize,
      4,4
    );
  }


  requestAnimationFrame(draw);
}

draw();