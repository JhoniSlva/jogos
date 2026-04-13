const socket = io();
socket.emit("joinGame","fps");
let hitTimer = 0;
let reloading = 0;
let shooting = false;
let shootDelay = 0;
const bullets = [];
const colliders = [];
let mag = null;
let recoil = 0;
let recoilVel = 0;
let recoilOffset = 0;
let recoilVelocity = 0;
let prevX = 0;
let prevZ = 0;
// ===== THREE =====
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0f14);
// CAMERA
const camera = new THREE.PerspectiveCamera(75,innerWidth/innerHeight,0.1,1000);
// ===== ARMA MELHOR (VIEWMODEL) =====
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

gun.add(gunBody);
gun.add(gunBarrel);
gun.add(handL);
gun.add(handR);

scene.add(gun);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
document.body.appendChild(renderer.domElement);
let shootEffect = 0;
//FUNÇÕES
function shootBullet(){

  const geo = new THREE.SphereGeometry(0.05,8,8);
  const mat = new THREE.MeshBasicMaterial({color:0xffaa00});

  const bullet = new THREE.Mesh(geo,mat);

  // posição do cano
  bullet.position.copy(gunBarrel.getWorldPosition(new THREE.Vector3()));

  // direção da câmera
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);

  bullets.push({
    mesh: bullet,
    dir: dir.clone(),
    life: 60
  });

  scene.add(bullet);
}
// ===== PLAYER =====
let player = {x:0,y:2,z:0,rotY:0,rotX:0};
const input = {w:0,s:0,a:0,d:0};

// ===== INPUT =====
document.addEventListener("keydown",e=>{
  if(e.key==="w") input.w=1;
  if(e.key==="s") input.s=1;
  if(e.key==="a") input.a=1;
  if(e.key==="d") input.d=1;
  if(e.key==="r"){
  socket.emit("reload");
  reloading = 30;
}
if(e.key===" "){
  socket.emit("jump");
}
if(e.key==="Control"){
  socket.emit("crouch",true);
}
});

document.addEventListener("keyup",e=>{
  if(e.key==="w") input.w=0;
  if(e.key==="s") input.s=0;
  if(e.key==="a") input.a=0;
  if(e.key==="d") input.d=0;
  if(e.key==="Control"){
  socket.emit("crouch",false);
}
});

document.addEventListener("mousemove",e=>{
  if(document.pointerLockElement){
    player.rotY -= e.movementX * 0.003;
player.rotX -= e.movementY * 0.003;
    player.rotX = Math.max(-Math.PI/2,Math.min(Math.PI/2,player.rotX));
  }
});

document.addEventListener("mousedown",()=>{
  shooting = true;
});
document.addEventListener("mouseup",()=>{
  shooting = false;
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

// piscina central
const pool = new THREE.Mesh(
  new THREE.BoxGeometry(14,1,10),
  new THREE.MeshStandardMaterial({color:0x4fc3f7})
);
pool.position.set(0,-0.5,0);
scene.add(pool);

// paredes
function wall(x,z,w,d,color=0xffffff){
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w,4,d),
    new THREE.MeshStandardMaterial({color})
  );
  colliders.push({
  x, z,
  w, d
});
  m.position.set(x,2,z);
  scene.add(m);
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
  const l = new THREE.Mesh(
    new THREE.BoxGeometry(6,3,2),
    new THREE.MeshStandardMaterial({color:0xdddddd})
  );
  l.position.set(x,1.5,z);
  scene.add(l);
}

locker(-18,-10);
locker(-18,10);

// caixas centrais
function crate(x,z){
  const w = 4;
  const d = 4;

  const c = new THREE.Mesh(
    new THREE.BoxGeometry(w,2,d),
    new THREE.MeshStandardMaterial({color:0xcccccc})
  );
  c.position.set(x,1,z);
  scene.add(c);

  colliders.push({
    x, z,
    w, d
  });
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

socket.on("state",(data)=>{

  const serverPlayers = data.players;

  for(const id in serverPlayers){

    if(id === socket.id) continue;

    if(!others[id]){
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1,2,1),
        new THREE.MeshStandardMaterial({color:0xff5555})
      );
      scene.add(mesh);
      others[id] = mesh;
    }

    const p = serverPlayers[id];

    others[id].position.lerp(
      new THREE.Vector3(p.x,p.y,p.z),
      0.3
    );
  }

  const me = serverPlayers[socket.id];
 if(me){
  player.x = me.x;
  player.y = me.y; // <<< FALTAVA ISSO
  player.z = me.z;

  document.getElementById("hp").innerText = me.hp;
  document.getElementById("ammo").innerText = me.ammo + " / " + me.maxAmmo;
}
if(me && me.hit){
  hitTimer = 10;
}

});

// ===== LOOP =====
function animate(){
   prevX = player.x;
prevZ = player.z;
  requestAnimationFrame(animate);
  //Colisão
  function collide(x,z){
  for(const c of colliders){
    if(
      x > c.x - c.w/2 &&
      x < c.x + c.w/2 &&
      z > c.z - c.d/2 &&
      z < c.z + c.d/2
    ){
      return true;
    }
  }
  return false;
}

// trava player
if(collide(player.x, player.z)){
  player.x = prevX;
  player.z = prevZ;
}
    // CAMERA ANIMATE
  camera.position.set(player.x,player.y,player.z);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.rotY;
  camera.rotation.x = player.rotX;

  //RECOIL
// aplica força
recoilOffset += recoilVelocity;

// aplica na câmera
player.rotX -= recoilOffset;

// resistência (freia subida)
recoilVelocity *= 0.6;

// retorno da arma (ESSENCIAL)
recoilOffset *= 0.8;
// posição da arma (sempre na frente da câmera)
gun.position.copy(camera.position);
gun.rotation.copy(camera.rotation);

// offset da arma
gun.translateX(0.4);
gun.translateY(-0.3);
gun.translateZ(-0.8);
//Vida na Arma
const swayX = Math.sin(Date.now()*0.005) * 0.01;
const swayY = Math.cos(Date.now()*0.005) * 0.01;

gun.position.x += swayX;
gun.position.y += swayY;
if(reloading > 0){
  reloading--;

  // abaixa arma
  gun.position.y -= 0.015;
  gun.rotation.z = Math.sin(reloading * 0.15) * 0.6;

  // criar carregador velho
  if(reloading === 30){
    mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.15,0.4,0.15),
      new THREE.MeshStandardMaterial({color:0x222222})
    );

    mag.position.copy(gun.position);
    scene.add(mag);
  }

  // queda do carregador
  if(mag){
    mag.position.y -= 0.08;
    mag.rotation.x += 0.1;
  }

  // puxar ferrolho (simulado)
  if(reloading < 15 && reloading > 5){
    gun.position.z += 0.02;
  }

  // volta arma
  if(reloading < 10){
    gun.position.y += 0.03;
    gun.rotation.z *= 0.8;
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
if(shooting && shootDelay <= 0 && !reloading){

  const ammoText = document.getElementById("ammo").innerText;
  const ammo = parseInt(ammoText.split("/")[0]);

  if(ammo <= 0){
    socket.emit("reload");
    reloading = 40;
    return;
  }

  socket.emit("shoot");

  shootEffect = 5;
const moving = input.w || input.a || input.s || input.d;

if(moving){
  recoilVelocity += 0.0015; // pior
}else{
  recoilVelocity += 0.0004; // melhor
}
  shootDelay = 5;

  shootBullet();

}

if(shootDelay > 0) shootDelay--;
  socket.emit("input",{input,rotY:player.rotY,rotX:player.rotX});

for(let i=bullets.length-1;i>=0;i--){

  const b = bullets[i];

  b.mesh.position.addScaledVector(b.dir, 1.5);

  b.life--;

  if(b.life <= 0){
    scene.remove(b.mesh);
    bullets.splice(i,1);
  }
}
  renderer.render(scene,camera);
}

animate();