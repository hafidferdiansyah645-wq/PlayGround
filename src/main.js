import * as THREE from 'three';

const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x090a10);scene.fog=new THREE.FogExp2(0x090a10,.018);
const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,500);
scene.add(new THREE.HemisphereLight(0xaabaff,.08,1.1));
const moon=new THREE.DirectionalLight(0xbfcfff,2);moon.position.set(-15,25,10);moon.castShadow=true;scene.add(moon);

const floor=new THREE.Mesh(new THREE.CircleGeometry(44,48),new THREE.MeshStandardMaterial({color:0x11131a,roughness:.75,metalness:.15}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(88,44,0x27304a,0x171925);grid.position.y=.012;scene.add(grid);
for(let i=0;i<30;i++){let r=18+Math.random()*24,a=Math.random()*Math.PI*2;let h=1+Math.random()*5;let p=new THREE.Mesh(new THREE.BoxGeometry(.25,h,.25),new THREE.MeshStandardMaterial({color:0x090a0e}));p.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);p.rotation.z=(Math.random()-.5)*.3;scene.add(p)}

const torii=[];for(const z of [-18,18])for(const x of [-20,20]){let g=new THREE.Group();let mat=new THREE.MeshStandardMaterial({color:0x151219,emissive:0x260020,emissiveIntensity:.15});let b=new THREE.Mesh(new THREE.CylinderGeometry(.12,.18,7,8),mat);b.position.y=3.5;g.add(b);g.position.set(x,.1,z);torii.push(g);scene.add(g)}

const player=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.55,1.25,5,10),new THREE.MeshStandardMaterial({color:0x171822,roughness:.35}));body.position.y=1.2;body.castShadow=true;player.add(body);const coat=new THREE.Mesh(new THREE.ConeGeometry(.82,1.7,8),new THREE.MeshStandardMaterial({color:0x1d202c,side:THREE.DoubleSide}));coat.position.y=1.0;player.add(coat);scene.add(player);

let hp=100,en=100,kills=0,playing=false,gameOver=false,last=performance.now(),cooldown=0,spawnTimer=0,dashTime=0;
const keys={}, enemies=[], slashes=[], particles=[];
const mouse=new THREE.Vector2(), ray=new THREE.Raycaster();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space')attack();if(e.key==='Shift')dash()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
addEventListener('mousemove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=-(e.clientY/innerHeight*2-1)});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')attack()});

document.getElementById('play').onclick=()=>{start();if(innerWidth<innerHeight&&screen.orientation?.lock){screen.orientation.lock('landscape').catch(()=>{})}else if(document.documentElement.requestFullscreen&&innerWidth<900){document.documentElement.requestFullscreen?.().catch?.(()=>{})}};document.getElementById('retry').onclick=()=>start();
function start(){playing=true;gameOver=false;hp=100;en=100;kills=0;player.position.set(0,0,0);enemies.forEach(e=>scene.remove(e.group));enemies.length=0;document.getElementById('start').style.display='none';document.getElementById('gameover').style.display='none';updateHud()}

function makeEnemy(boss=false){const g=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:boss?0x411322:0x241530,emissive:boss?0x8f102c:0x502b70,emissiveIntensity:.7,roughness:.25});const core=new THREE.Mesh(new THREE.IcosahedronGeometry(boss?2:1,1),mat);core.position.y=boss?2.2:1.1;core.castShadow=true;g.add(core);for(let i=0;i<(boss?8:5);i++){let s=new THREE.Mesh(new THREE.ConeGeometry(boss?.28:.18,boss?1.4:.9,5),mat);let a=i*Math.PI*2/(boss?8:5);s.position.set(Math.cos(a)*(boss?1.3:.65),boss?1.9:1.1,Math.sin(a)*(boss?1.3:.65));s.rotation.z=a;s.castShadow=true;g.add(s)}const a=Math.random()*6.28,r=boss?24:18;g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);scene.add(g);const e={group:g,boss,hp:boss?180:35,max:boss?180:35,speed:boss?2.1:1.4+Math.random(),hit:0};enemies.push(e);if(boss){document.getElementById('boss').style.display='block'}}

function attack(){if(!playing||cooldown>0||en>12)return;cooldown=.26;en-=12;const dir=new THREE.Vector3();camera.getWorldDirection(dir);dir.y=0;dir.normalize();player.rotation.y=Math.atan2(dir.x,dir.z)+Math.PI;
 const ring=new THREE.Mesh(new THREE.RingGeometry(.7,1.05,32,1,0,Math.PI*1.5),new THREE.MeshBasicMaterial({color:0xdfff69,transparent:true,opacity:.9,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.copy(player.position);ring.position.y=1.05;ring.rotation.z=-player.rotation.y;scene.add(ring);slashes.push({m:ring,t:.2});
 for(const e of [...enemies]){let d=e.group.position.distanceTo(player.position);let forward=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));let to=e.group.position.clone().sub(player.position).normalize();if(d<5&&forward.dot(to)>-.15){e.hp-=e.boss?22:18;e.hit=.18;e.group.position.add(forward.multiplyScalar(.8));burst(e.group.position,e.boss?0xff4a62:0xbe78ff,5);if(e.hp<=0){scene.remove(e.group);enemies.splice(enemies.indexOf(e),1);kills++;if(e.boss)document.getElementById('boss').style.display='none'}}}}

function dash(){if(!playing||en<22)return;en-=22;dashTime=.18}
function burst(pos,color,n=8){for(let i=0;i<n;i++){let m=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,.06),new THREE.MeshBasicMaterial({color,transparent:true}));m.position.copy(pos);m.position.y+=1.2;scene.add(m);particles.push({m:m,v:new THREE.Vector3((Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4),t:.5})}}

function updateHud(){document.querySelector('.hp i').style.width=hp+'%';document.querySelector('.energy i').style.width=en+'%';document.getElementById('hpText').textContent=Math.ceil(hp);document.getElementById('enText').textContent=Math.ceil(en);document.getElementById('kills').textContent=kills}

const stick=document.getElementById('stick'),knob=stick.querySelector('i');let touchMove={x:0,y:0},stickPointer=null;
function updateStick(clientX,clientY){const r=stick.getBoundingClientRect();let x=clientX-(r.left+r.width/2),y=clientY-(r.top+r.height/2);const max=38,l=Math.hypot(x,y)||1;if(l>max){x=x/l*max;y=y/l*max}touchMove={x:x/max,y:y/max};knob.style.transform=`translate(${x}px,${y}px)`}
stick.addEventListener('pointerdown',e=>{e.preventPreventDefault?.();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e.clientX,e.clientY)});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)updateStick(e.clientX,e.clientY)});function releaseStick(e){if(e.pointerId===stickPointer){stickPointer=null;touchMove={x:0,y:0};knob.style.transform=''}}stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);
document.getElementById('attack').ontouchstart=e=>{e.preventDefault();attack()};document.getElementById('dash').ontouchstart=e=>{e.preventDefault();dash()};

function animate(now){requestAnimationFrame(animate);let dt=Math.min(.033,(now-last)/1000);last=now;if(playing&&!gameOver){cooldown-=dt;spawnTimer-=dt;if(spawnTimer<=0&&enemies.length<12){makeEnemy(kills>0&&kills%7===0&&kills>0&&!enemies.some(e=>e.boss));spawnTimer=Math.max(1.2,3-kills*.04)}en=Math.min(100,en+8*dt);
 let move=new THREE.Vector3((keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+touchMove.x,0,(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)-touchMove.y);if(move.lengthSq()>1)move.normalize();if(dashTime>0){dashTime-=dt;move.multiplyScalar(3)}player.position.add(move.clone().multiplyScalar(dt*(dashTime>0?13:5)));player.position.x=THREE.MathUtils.clamp(player.position.x,-38,38);player.position.z=THREE.MathUtils.clamp(player.position.z,-38,38);if(move.lengthSq()>.01){player.rotation.y=Math.atan2(move.x,move.z)}
 ray.setFromCamera(mouse,camera);const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);let aim=new THREE.Vector3();ray.ray.intersectPlane(plane,aim);if(aim&&!touchMove.x&&!touchMove.y){let dx=aim.x-player.position.x,dz=aim.z-player.position.z;if(Math.hypot(dx,dz)>1)player.rotation.y=Math.atan2(dx,dz)}
 for(const e of enemies){let dir=player.position.clone().sub(e.group.position);let d=dir.length();dir.y=0;if(d>1.2){dir.normalize();e.group.position.add(dir.multiplyScalar(e.speed*dt));e.group.lookAt(player.position.x,e.group.position.y,player.position.z)}if(d< (e.boss?2.8:1.6)){hp-=dt*(e.boss?15:8);document.getElementById('game').classList.add('damage');setTimeout(()=>document.getElementById('game').classList.remove('damage'),100)}if(e.hit>0)e.hit-=dt;if(e.boss)document.getElementById('bossbar').style.width=(e.hp/e.max*100)+'%'}
 if(hp<=0){hp=0;gameOver=true;playing=false;document.getElementById('gameover').style.display='flex'}updateHud()
 }
 for(let i=slashes.length-1;i>=0;i--){let s=slashes[i];s.t-=dt;s.m.scale.setScalar(1+s.t*-1.5);s.m.material.opacity=Math.max(0,s.t*4);if(s.t<=0){scene.remove(s.m);slashes.splice(i,1)}}for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.t-=dt;p.v.y-=4*dt;p.m.position.addScaledVector(p.v,dt);p.m.material.opacity=p.t*2;if(p.t<=0){scene.remove(p.m);particles.splice(i,1)}}
 camera.position.lerp(player.position.clone().add(new THREE.Vector3(0,11,15)),.08);camera.lookAt(player.position.x,1.2,player.position.z);renderer.render(scene,camera)}

camera.position.set(0,11,15);makeEnemy(false);animate(performance.now());
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
