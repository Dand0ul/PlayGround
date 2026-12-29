import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = s => document.querySelector(s);
const game = $('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x737e78);
scene.fog = new THREE.Fog(0x737e78, 18, 75);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 180);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
game.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xbad1ca, 0x25281f, 1.7));
const sun = new THREE.DirectionalLight(0xffe4b2, 2.2);
sun.position.set(-25, 35, 18); sun.castShadow = true; scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({color:0x3b443b, roughness:1}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

const roadMat = new THREE.MeshStandardMaterial({color:0x252927, roughness:1});
const roadA = new THREE.Mesh(new THREE.PlaneGeometry(18,180),roadMat); roadA.rotation.x=-Math.PI/2; roadA.position.y=.01; scene.add(roadA);
const roadB = roadA.clone(); roadB.rotation.z=Math.PI/2; scene.add(roadB);

function box(w,h,d,color,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.9}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
for(let i=-72;i<=72;i+=18){for(let side of [-1,1]){if(Math.abs(i)<10)continue;const x=i,z=side*(22+Math.random()*20);box(12+Math.random()*5,8+Math.random()*12,12,[0x59625b,0x454d48,0x686b60][Math.floor(Math.random()*3)],x,4,z)}}
for(let i=-65;i<70;i+=12){const pole=box(.12,5,.12,0x4a4a42,i,2.5,9);pole.rotation.z=(Math.random()-.5)*.08}

const wreck=box(12,3,5,0x7e5f3d,0,1.5,-38); box(4,1,1,0x333936,-2,3,-38);
const zombies=[];
function zombie(x,z){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(.8,1.35,.55),new THREE.MeshStandardMaterial({color:0x6d8061}));body.position.y=1.35;body.castShadow=true;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.35,12,8),new THREE.MeshStandardMaterial({color:0x718169}));head.position.y=2.3;g.add(head);g.position.set(x,0,z);scene.add(g);zombies.push({g,alive:true,hp:3})}
for(let i=0;i<10;i++)zombie(-18+Math.random()*36,-18-Math.random()*42);

const state={started:false,paused:false,hp:100,hunger:100,stamina:100,keys:{},yaw:0,pitch:0,ammo:12,parts:0,toastTimer:null};
camera.position.set(0,1.7,18);

function notify(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function updateUI(){ $('#hpv').textContent=Math.round(state.hp); $('#hungerv').textContent=Math.round(state.hunger); $('#stamv').textContent=Math.round(state.stamina); $('#hpbar').style.width=state.hp+'%';$('#hungerbar').style.width=state.hunger+'%';$('#stambar').style.width=state.stamina+'%'; $('#ammo').textContent=`AMMO · ${state.ammo}` }

$('#start').addEventListener('click',()=>{state.started=true;$('#intro').style.display='none';$('#hud').style.display='block';if(matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.();notify('Search the streets. Reach the wreck.');});
$('#pause').addEventListener('click',()=>togglePause());

function togglePause(){state.paused=!state.paused;if(state.paused){$('#modalbg').style.display='flex';$('#modal').innerHTML='<h2>Paused</h2><p>Afterlight survival run.</p><div class="row"><span>Look sensitivity</span><input id="sense" type="range" min=".05" max=".5" step=".01" value=".18"></div><div class="actions"><button class="btn" id="resume">Resume</button><button class="btn secondary" onclick="location.reload()">Restart</button></div>';$('#resume').onclick=togglePause}else{$('#modalbg').style.display='none';document.body.classList.remove('touch-look')}}

window.addEventListener('keydown',e=>{state.keys[e.key.toLowerCase()]=true;if(e.key==='Tab'){e.prevent?e.prevent():null}});
window.addEventListener('keyup',e=>state.keys[e.key.toLowerCase()]=false);
window.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();toggleInventory()}if(e.key.toLowerCase()==='e')use();if(e.key.toLowerCase()==='f')eat();});
window.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&!state.paused){state.yaw-=e.movementX*(Number($('#sense')?.value||.18));state.pitch-=e.movementY*(Number($('#sense')?.value||.18));state.pitch=Math.max(-1.45,Math.min(1.45,state.pitch))}});
renderer.domElement.addEventListener('click',()=>{if(state.started&&matchMedia('(pointer:fine)').matches&&!state.paused)renderer.domElement.requestPointerLock?.()});

function toggleInventory(){const inv=$('#inventory');if(inv.style.display==='block'){inv.style.display='none';return}inv.style.display='block';$('#invgrid').innerHTML=`<div class="item"><span>Ammo</span><b>${state.ammo}</b></div><div class="item"><span>Plane parts</span><b>${state.parts}/5</b></div><div class="item"><span>Health kit</span><b>1</b></div>`}
function eat(){if(state.hunger<95){state.hunger=Math.min(100,state.hunger+18);notify('You eat and feel steadier.')}else notify('You are not hungry.')}

function attack(){if(!state.started||state.paused)return;if(state.ammo<=0){notify('Out of ammo');return}state.ammo--;updateUI();const dir=new THREE.Vector3();camera.getWorldDirection(dir);let hit=false;for(const z of zombies){if(!z.alive)continue;if(z.g.position.distanceTo(camera.position)<18&&Math.abs(z.g.position.clone().sub(camera.position).normalize().dot(dir))>.78){z.hp--;if(z.hp<=0){z.alive=false;z.g.visible=false;notify('Infected neutralized')}hit=true;break}}if(!hit)notify('Shot into the ashfall.')}
renderer.domElement.addEventListener('mousedown',e=>{if(e.button===0)attack()});

function use(){if(!state.started||state.paused)return;let d=camera.position.distanceTo(wreck.position);if(d<7){if(state.parts<5){state.parts++;state.ammo+=6;notify(`Plane part recovered · ${state.parts}/5`)}else notify('The wreck is fully stripped.')}else notify('Nothing you can use nearby.')}

let touchLook=null;
renderer.domElement.addEventListener('touchstart',e=>{if(e.touches.length===1){touchLook={x:e.touches[0].clientX,y:e.touches[0].clientY}}},{passive:true});
renderer.domElement.addEventListener('touchmove',e=>{if(!touchLook||e.touches.length!==1)return;const t=e.touches[0],dx=t.clientX-touchLook.x,dy=t.clientY-touchLook.y;touchLook.x=t.clientX;touchLook.y=t.clientY;if(!state.paused){state.yaw-=dx*.004;state.pitch-=dy*.004;state.pitch=Math.max(-1.45,Math.min(1.45,state.pitch))}},{passive:true});
renderer.domElement.addEventListener('touchend',()=>touchLook=null,{passive:true});

document.querySelectorAll('.touchmove button').forEach(b=>{const key=b.dataset.key;const on=e=>{e.preventDefault();state.keys[key]=true};const off=e=>{e.preventDefault();state.keys[key]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
$('#mobilehit').addEventListener('pointerdown',e=>{e.preventDefault();attack()});
$('#mobileuse').addEventListener('pointerdown',e=>{e.preventDefault();use()});
$('#mobilesprint').addEventListener('pointerdown',e=>{e.preventDefault();state.keys.shift=true});
$('#mobilesprint').addEventListener('pointerup',()=>state.keys.shift=false);
$('#mobilesprint').addEventListener('pointercancel',()=>state.keys.shift=false);
$('#closeinv').addEventListener('click',toggleInventory);

function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2))}
addEventListener('resize',resize); addEventListener('orientationchange',()=>setTimeout(resize,150));

const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(state.started&&!state.paused){const forward=new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw));const right=new THREE.Vector3(Math.cos(state.yaw),0,-Math.sin(state.yaw));const move=new THREE.Vector3();if(state.keys.w)move.add(forward);if(state.keys.s)move.sub(forward);if(state.keys.d)move.add(right);if(state.keys.a)move.sub(right);if(move.lengthSq()){move.normalize();const sprint=state.keys.shift&&state.stamina>0;const speed=sprint?7.2:4.1;if(sprint)state.stamina=Math.max(0,state.stamina-dt*18);else state.stamina=Math.min(100,state.stamina+dt*10);camera.position.addScaledVector(move,dt*speed);camera.position.x=Math.max(-78,Math.min(78,camera.position.x));camera.position.z=Math.max(-78,Math.min(78,camera.position.z))}camera.rotation.set(state.pitch,state.yaw,0);for(const z of zombies){if(!z.alive)continue;const d=z.g.position.distanceTo(camera.position);if(d<18){const v=camera.position.clone().sub(z.g.position).setY(0).normalize();z.g.position.addScaledVector(v,dt*.55);z.g.lookAt(camera.position.x,1,camera.position.z);if(d<1.3){state.hp-=dt*5;if(state.hp<=0){state.hp=0;state.paused=true;$('#endingtitle').textContent='The City Keeps You';$('#endingtext').textContent='The infected found you in the street.';$('#ending').style.display='flex'}}}}state.hunger=Math.max(0,state.hunger-dt*.12);updateUI()}renderer.render(scene,camera)}
animate();
