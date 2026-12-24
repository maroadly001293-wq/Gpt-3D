import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);
const canvas = $('game-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090d12);
scene.fog = new THREE.FogExp2(0x090d12, 0.027);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.08, 100);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !matchMedia('(pointer:coarse)').matches;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const colliders = [];
const interactables = [];
const flickerLights = [];
const particles = [];
const mats = {};
const state = {
  started:false, paused:false, ended:false, hasFuse:false, hasCard:false, fuseInstalled:false, switchStep:0,
  power:false, doorOpen:false, lamp:true, noteRead:false, foundRecording:false, creatureAwake:false,
  creatureX:0, creatureZ:-8, creatureAlert:0, messageTimer:0, stepTimer:0,
  yaw:0, pitch:0, velocity:new THREE.Vector3(), mobileMove:new THREE.Vector2(), moving:false, nextKnock:15,
  touchLook:null, lastFoot:0
};

const mat = (name,color,roughness=0.85,metalness=0)=>mats[name]=new THREE.MeshStandardMaterial({color,roughness,metalness});
mat('wall',0x343a3d);mat('wall2',0x242a2e);mat('floor',0x4a4b45);mat('tile',0x555750);
mat('dark',0x10171b);mat('metal',0x555d60,.42,.72);mat('rust',0x60453a,.8,.35);
mat('yellow',0xb68b43,.55,.3);mat('red',0x8f342e,.6,.2);mat('glass',0x6d827d,.25,.2);
mat('paper',0xc8c1a9);mat('black',0x080b0d);mat('white',0xc4c6bb);
const boxGeo = new THREE.BoxGeometry(1,1,1);
const sphereGeo = new THREE.SphereGeometry(1,12,10);

function box(name,x,y,z,w,h,d,material,collide=true,cast=true){
  const mesh=new THREE.Mesh(boxGeo,material);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=cast;mesh.receiveShadow=true;scene.add(mesh);
  if(collide)colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:y-h/2,maxY:y+h/2});
  return mesh;
}
function cylinder(x,y,z,r,h,material,segments=12){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
}
function pointLight(x,y,z,color,intensity,distance,decay=2){
  const l=new THREE.PointLight(color,intensity,distance,decay);l.position.set(x,y,z);scene.add(l);return l;
}
function areaLight(x,y,z,intensity=1.1,color=0xd4d9d0){
  const l=new THREE.PointLight(color,intensity,13,2);l.position.set(x,y,z);l.castShadow=false;scene.add(l);return l;
}
function floor(x,z,w,d,material=mats.floor){const m=box('floor',x,-.15,z,w,.3,d,material,false,false);return m;}
function wall(x,z,w,h,d,material=mats.wall){return box('wall',x,h/2,z,w,h,d,material,true);}
function addLightFixture(x,z,color=0xd6d8c8,broken=false){
  box('ceiling fixture',x,4.73,z,1.25,.12,.35,mats.metal,false);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(1.05,.035,.22),new THREE.MeshBasicMaterial({color:broken?0x4a3425:color}));glow.position.set(x,4.65,z);scene.add(glow);
  const l=areaLight(x,4.25,z,broken?.28:1.25,broken?0x9d6943:color);if(broken){flickerLights.push({light:l,base:.28,phase:Math.random()*9});}
  return l;
}
function makeRoom(cx,cz,w,d,doorSide=null,doorOffset=0){
  floor(cx,cz,w,d);
  wall(cx-w/2,cz,w===0?0:.35,5,d,mats.wall2);
  wall(cx+w/2,cz,.35,5,d,mats.wall2);
  wall(cx,cz-d/2,w,5,.35,mats.wall2);
  wall(cx,cz+d/2,w,5,.35,mats.wall2);
}
function addInteractable(mesh,label,fn,range=2.35){
  mesh.userData.interact={label,fn,range};interactables.push(mesh);return mesh;
}
function labelText(text,x,y,z,size=.16,color=0xd5d1c3){
  const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
  ctx.clearRect(0,0,512,128);ctx.font='bold 48px monospace';ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillText(text,12,78);
  const tex=new THREE.CanvasTexture(c);const m=new THREE.Mesh(new THREE.PlaneGeometry(size*4,size),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));
  m.position.set(x,y,z);scene.add(m);return m;
}
function propDesk(x,z){
  box('desk top',x,1.05,z,2.4,.16,1.1,mats.rust);
  for(const dx of [-1,1])for(const dz of [-.38,.38])box('desk leg',x+dx, .52,z+dz,.12,1,.12,mats.metal);
  box('monitor',x,1.8,z-.25,.95,.7,.12,mats.dark);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.82,.55),new THREE.MeshBasicMaterial({color:0x263b3b}));screen.position.set(x,1.8,z-.18);scene.add(screen);
}
function createWorld(){
  scene.add(new THREE.HemisphereLight(0x82909a,0x171614,.42));
  const main=new THREE.DirectionalLight(0x9ba5a3,.34);main.position.set(-8,14,6);main.castShadow=true;main.shadow.mapSize.set(1024,1024);scene.add(main);
  // Main facility: a long central spine with connected work rooms.
  floor(0,0,12,48,mats.tile);box('main ceiling',0,5.08,0,12,.22,48,mats.dark,false,false);
  wall(-6,0,.35,5,48,mats.wall2);wall(6,0,.35,5,48,mats.wall2);
  wall(-4.65,-24,2.7,5,.35,mats.wall2);wall(4.65,-24,2.7,5,.35,mats.wall2);
  // Entrance bulkhead and corridor dividers with wide openings.
  wall(-4.65,15,2.7,5,.35);wall(4.65,15,2.7,5,.35);
  wall(-4.65,-14,2.7,5,.35);wall(4.65,-14,2.7,5,.35);
  // Side rooms: workshop (left), records (right), generator chamber (left), observation (right).
  floor(-10,8,8,13);box('maintenance ceiling',-10,5.08,8,8,.22,13,mats.dark,false,false);wall(-14,8,.35,5,13);wall(-6,4.4,.35,5,5.8);wall(-6,11.6,.35,5,5.8);wall(-10,1.5,8,5,.35);wall(-10,14.5,8,5,.35);
  floor(10,7,8,14);box('archive ceiling',10,5.08,7,8,.22,14,mats.dark,false,false);wall(14,7,.35,5,14);wall(6,3.5,.35,5,7);wall(6,10.5,.35,5,7);wall(10,0,8,5,.35);wall(10,14,8,5,.35);
  floor(-10,-9,8,10);box('generator ceiling',-10,5.08,-9,8,.22,10,mats.dark,false,false);wall(-14,-9,.35,5,10);wall(-10,-14,8,5,.35);wall(-10,-4,8,5,.35);wall(-6,-12.25,.35,5,3.5);wall(-6,-5.75,.35,5,3.5);
  floor(10,-9,8,10);box('observation ceiling',10,5.08,-9,8,.22,10,mats.dark,false,false);wall(14,-9,.35,5,10);wall(10,-14,8,5,.35);wall(10,-4,8,5,.35);wall(6,-12.25,.35,5,3.5);wall(6,-5.75,.35,5,3.5);
  // A sealed exit vestibule.
  floor(0,-20,12,8,mats.tile);box('vestibule ceiling',0,5.08,-20,12,.22,8,mats.dark,false,false);floor(0,-29,12,10,mats.floor);box('exit passage ceiling',0,5.08,-29,12,.22,10,mats.dark,false,false);wall(-6,-20,.35,5,8,mats.wall2);wall(6,-20,.35,5,8,mats.wall2);wall(-6,-29,.35,5,10,mats.wall2);wall(6,-29,.35,5,10,mats.wall2);addLightFixture(0,-28,0xcbd5cf,false);
  // ceiling beams and floor details.
  for(let z=-22;z<=22;z+=4){box('beam',0,4.92,z,11.7,.18,.22,mats.metal,false);addLightFixture(0,z,z%8===0?0xd5d9ce:0xb5c0c0,z===8||z===-4);}
  for(let z=-22;z<=22;z+=2){box('floor seam',0,.006,z,11.8,.012,.025,mats.dark,false,false);}
  // Room labels and practical props.
  labelText('MAINTENANCE',-10,3.1,1.3,.13,0xd5b27a);
  labelText('ARCHIVE',10,3.1,.3,.13,0x9eb3ad);
  labelText('POWER / AUX',-10,3.1,-4.2,.13,0xd5b27a);
  labelText('OBSERVATION',10,3.1,-4.2,.13,0x9eb3ad);
  addLightFixture(-10,5);addLightFixture(10,5,0xc1d0c9,true);addLightFixture(-10,-9,0xd0c5a5,true);addLightFixture(10,-9);
  // Workshop benches and fuse.
  propDesk(-10,8);box('tool cabinet',-12.8,1.3,11.4,1.1,2.6,.8,mats.metal);
  for(let i=0;i<4;i++)box('drawer',-12.8,.55+i*.48,10.97, .85,.36,.05,mats.dark);
  const fuse=cylinder(-9.3,1.28,7.7,.14,.42,mats.yellow,8);fuse.rotation.z=Math.PI/2;
  addInteractable(fuse,'TAKE CERAMIC FUSE',()=>{if(!state.hasFuse){state.hasFuse=true;scene.remove(fuse);interactables.splice(interactables.indexOf(fuse),1);updateInventory();notify('A ceramic fuse. Still intact.');}});
  // Archive desk and keycard.
  propDesk(10,7);box('shelf',12.6,1.7,10.5,.5,3.4,4,mats.metal);
  const card=box('access card',9.5,1.2,6.75,.36,.045,.55,mats.white,false);
  addInteractable(card,'TAKE ACCESS CARD',()=>{if(!state.hasCard){state.hasCard=true;scene.remove(card);interactables.splice(interactables.indexOf(card),1);updateInventory();notify('ACCESS CARD RECOVERED.');}});
  // Readable memo.
  const memo=box('memo',10.65,1.16,7.2,.5,.025,.35,mats.paper,false);
  addInteractable(memo,'READ HANDWRITTEN NOTE',()=>openNote('SHIFT NOTE — 02:14','If you are reading this, the night crew has already left.\n\nThe auxiliary generator is in the west service room. It needs a ceramic fuse. The exit lock still accepts the old blue access cards.\n\nDo not follow the knocking. The pipes do not knock back.'));
  const relayNote=box('relay sequence note',-10.8,1.16,8.55,.55,.025,.36,mats.paper,false);addInteractable(relayNote,'READ RELAY SEQUENCE',()=>openNote('MAINTENANCE — RELAY ORDER','Auxiliary relay test:\n\n1. BOTTOM\n2. TOP\n3. MIDDLE\n\nDo not bridge the contacts. The sequence must be entered cleanly.')); 
  // Generator room.
  box('generator body',-10,1.3,-9,3.2,2.6,2.3,mats.metal);
  cylinder(-10,2.7,-9,1.05,.28,mats.rust,16);
  for(let i=0;i<4;i++)box('generator vent',-11.2+i*.8,1.35,-7.82,.38,.8,.08,mats.dark,false);
  const panel=box('generator panel',-8.15,1.55,-7.5,.12,1.3,1.15,mats.dark);
  const socket=box('fuse socket',-8.06,1.62,-7.5,.05,.28,.2,mats.red,false);
  addInteractable(panel,'INSERT CERAMIC FUSE',()=>{
    if(state.power){notify('GENERATOR ONLINE.');return;}
    if(!state.hasFuse){notify('THE FUSE SOCKET IS EMPTY.');return;}
    if(!state.fuseInstalled){state.fuseInstalled=true;socket.material=mats.yellow;notify('FUSE SEATED. THREE RELAYS MUST BE SET.');updateObjective();return;}
    notify('SET THE THREE RELAYS IN THE CORRECT ORDER.');
  });
  const relayMeshes=[];
  for(let i=0;i<3;i++){
    const relay=box('auxiliary relay',-8.055,1.05+i*.48,-7.5,.07,.25,.25,mats.red,false);
    relayMeshes.push(relay);
    addInteractable(relay,'SET RELAY '+(i+1),()=>{
      if(!state.fuseInstalled){notify('THE RELAY PANEL HAS NO POWER.');return;}
      if(state.power){notify('AUXILIARY POWER IS STABLE.');return;}
      const sequence=[2,0,1];
      if(i===sequence[state.switchStep]){
        state.switchStep++;relay.material=mats.yellow;tone(330+state.switchStep*80,.1,'sine',.07);
        if(state.switchStep===3){state.power=true;pointLight(-8,1.7,-7.2,0xd59c45,2,5);notify('AUXILIARY POWER RESTORED. SOMETHING MOVED IN THE DARK.');state.creatureAwake=true;updateObjective();}
        else notify('RELAY ACCEPTED. CONTINUE THE SEQUENCE.');
      }else{
        state.switchStep=0;for(const m of relayMeshes)m.material=mats.red;notify('WRONG RELAY. SEQUENCE RESET.');tone(95,.2,'square',.06);
      }
    });
  }
  // Observation room: evidence, environmental storytelling.
  box('observation glass',10,2.3,-9,5,.08,.12,mats.glass,false);
  box('observation console',10,1,-11.4,4,.12,1.2,mats.metal);
  for(let i=0;i<3;i++){const mon=box('dead monitor',9+i,1.8,-11.5,.75,.58,.12,mats.dark,false);box('monitor glow',9+i,1.8,-11.42,.62,.43,.025,mats.glass,false,false);}const recorder=box('field recorder',11.45,1.16,-11.05,.48,.16,.32,mats.rust,false);addInteractable(recorder,'PLAY RECOVERED RECORDING',()=>{state.foundRecording=true;openNote('FIELD RECORDING — 07','[A low electrical hum. Three knocks. A long pause.]\n\nVOICE: If this is playing, then the door opened. I need you to understand: the thing in the corridor is not what kept us here. It was trying to keep something else inside.\n\n[The speaker breathes close to the microphone.]\n\nVOICE: When you reach the surface, do not answer if you hear your own voice coming from below.');});
  // Exit door: visually substantial and opens only with both conditions.
  const door=box('exit bulkhead',0,2.25,-23.72,4.6,4.5,.42,mats.metal);
  box('door stripe',0,2.25,-23.48,3.7,.14,.025,mats.yellow,false,false);
  const exitPanel=box('exit access panel',2.8,1.5,-22.8,.25,1.25,.7,mats.dark);
  addInteractable(exitPanel,'UNLOCK EXIT',()=>{
    if(!state.hasCard){notify('ACCESS DENIED. CARD REQUIRED.');return;}
    if(!state.power){notify('LOCK HAS NO POWER. RESTORE AUXILIARY POWER.');return;}
    state.doorOpen=true;scene.remove(door);for(let i=colliders.length-1;i>=0;i--){const c=colliders[i];if(c.minX < -2.29 && c.maxX > 2.29 && c.minZ < -23.5 && c.maxZ > -24)colliders.splice(i,1);}notify('BULKHEAD RELEASED. MOVE.');updateObjective();
  });
  const exitTrigger=box('exit trigger',0,1,-25,5,2,1,mats.dark,false,false);exitTrigger.visible=false;
  state.exitTrigger=exitTrigger;
  // Small environmental details.
  for(let i=0;i<18;i++){const x=(Math.random()-.5)*10,z=22-Math.random()*44;box('debris',x,.04,z,.12+Math.random()*.3,.08,.12+Math.random()*.25,mats.rust,false);}
  for(const x of [-5.7,5.7])for(let z=-20;z<20;z+=5)box('pipe',x,.38,z,.09,.09,4,mats.metal,false);
  createCreature();
}
function createCreature(){
  const g=new THREE.Group();scene.add(g);
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,1.35,5,8),new THREE.MeshStandardMaterial({color:0x090c0d,roughness:1}));body.position.y=1.25;body.scale.set(.72,1.05,.55);body.castShadow=true;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.34,12,10),new THREE.MeshStandardMaterial({color:0x07090a,roughness:1}));head.position.set(0,2.35,-.04);head.scale.set(.8,1.2,.72);g.add(head);
  const eyeMat=new THREE.MeshBasicMaterial({color:0xa84437});
  for(const x of [-.13,.13]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),eyeMat);eye.position.set(x,2.4,-.33);g.add(eye);}
  for(const x of [-.42,.42]){const limb=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.9,3,6),body.material);limb.position.set(x,.95,0);limb.rotation.z=x*.55;g.add(limb);}
  g.position.set(0,0,-8);g.visible=false;state.creature=g;
}
function updateInventory(){$('inventory').textContent=[state.hasFuse?'FUSE':'',state.hasCard?'ACCESS CARD':''].filter(Boolean).join(' / ')||'EMPTY';}
function updateObjective(){
  const t=state.doorOpen?'REACH THE OPEN BULKHEAD':!state.hasCard?'SEARCH THE ARCHIVE FOR AN ACCESS CARD':!state.hasFuse?'FIND THE CERAMIC FUSE IN MAINTENANCE':!state.fuseInstalled?'INSTALL THE FUSE IN THE WEST SERVICE ROOM':!state.power?'SET THE AUXILIARY RELAYS — CHECK THE MAINTENANCE NOTE':'UNLOCK THE EXIT BULKHEAD';
  $('objective').textContent=t;
}
let audioCtx=null,master=null,ambientOsc=null;
function initAudio(){
  if(audioCtx)return;audioCtx=new (window.AudioContext||window.webkitAudioContext)();master=audioCtx.createGain();master.gain.value=.23;master.connect(audioCtx.destination);
  const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='sawtooth';osc.frequency.value=43;gain.gain.value=.025;osc.connect(gain);gain.connect(master);osc.start();ambientOsc=osc;
  const lfo=audioCtx.createOscillator(),lg=audioCtx.createGain();lfo.frequency.value=.12;lg.gain.value=4;lfo.connect(lg);lg.connect(osc.frequency);lfo.start();
}
function tone(freq=220,duration=.08,type='sine',volume=.12){
  if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioCtx.currentTime);g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(master);o.start();o.stop(audioCtx.currentTime+duration);
}
function notify(text){const el=$('message');el.textContent=text;el.classList.add('show');state.messageTimer=3.1;tone(560,.055,'triangle',.045);}
function openNote(title,body){$('note-title').textContent=title;$('note-body').textContent=body;$('note-modal').classList.remove('hidden');state.paused=true;if(document.pointerLockElement)document.exitPointerLock();}
$('close-note').addEventListener('click',()=>{$('note-modal').classList.add('hidden');state.paused=false;});
function setStarted(){state.started=true;state.paused=false;$('title-screen').classList.add('hidden');$('hud').classList.remove('hidden');$('loading').classList.add('hidden');if(innerWidth<900||matchMedia('(pointer:coarse)').matches)$('mobile-controls').classList.remove('hidden');else canvas.requestPointerLock?.();initAudio();updateObjective();notify('THE FACILITY IS QUIET. TOO QUIET.');}
function pause(){if(!state.started||state.ended)return;state.paused=true;$('pause-screen').classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock();}
function resume(){state.paused=false;$('pause-screen').classList.add('hidden');if(!matchMedia('(pointer:coarse)').matches)canvas.requestPointerLock?.();}
$('start-button').addEventListener('click',setStarted);$('resume-button').addEventListener('click',resume);
$('restart-button').addEventListener('click',()=>location.reload());$('ending-restart').addEventListener('click',()=>location.reload());
document.addEventListener('keydown',e=>{if(e.code==='Escape'){if($('note-modal').classList.contains('hidden'))state.paused?resume():pause();}if(e.code==='KeyE'||e.code==='Enter')interact();if(e.code==='KeyF')toggleLamp();});
canvas.addEventListener('click',()=>{if(state.started&&!state.paused&&!matchMedia('(pointer:coarse)').matches&&!document.pointerLockElement)canvas.requestPointerLock?.();});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement&&!state.paused){state.yaw-=e.movementX*.0022;state.pitch-=e.movementY*.0018;state.pitch=THREE.MathUtils.clamp(state.pitch,-1.25,1.25);}});
function toggleLamp(){state.lamp=!state.lamp;playerLamp.intensity=state.lamp?2.3:0;notify(state.lamp?'LAMP ON':'LAMP OFF');}
$('lamp-mobile').addEventListener('click',toggleLamp);$('interact-mobile').addEventListener('click',interact);
const playerLamp=new THREE.SpotLight(0xdce5df,2.3,19,Math.PI/7,.42,1.4);playerLamp.position.set(0,0,0);playerLamp.castShadow=false;scene.add(playerLamp);scene.add(playerLamp.target);
const ambientLamp=new THREE.PointLight(0xb7c4bd,.18,5);scene.add(ambientLamp);
function cameraUpdate(){
  camera.position.set(player.x,1.68+(state.moving?Math.sin(clock.elapsedTime*11)*.025:0),player.z);camera.rotation.set(state.pitch,state.yaw,0);
  const dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);playerLamp.position.copy(camera.position).add(new THREE.Vector3(0,-.08,0));playerLamp.target.position.copy(camera.position).add(dir.multiplyScalar(8));
  ambientLamp.position.copy(camera.position);
}
const player={x:0,z:19.2,r:.34};
function blocked(x,z){
  for(const c of colliders){if(c.maxY<.15||c.minY>2.05)continue;if(x+player.r>c.minX&&x-player.r<c.maxX&&z+player.r>c.minZ&&z-player.r<c.maxZ)return true;}
  return false;
}
function nearestInteractable(){
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
  const hits=raycaster.intersectObjects(interactables,false);
  for(const h of hits){const obj=h.object,info=obj.userData.interact;if(info&&h.distance<=info.range)return {obj,info};}
  return null;
}
let currentTarget=null;
function interact(){
  if(!state.started||state.paused||state.ended)return;
  if(currentTarget){currentTarget.info.fn();tone(180,.09,'square',.07);}
}
function updatePrompt(){
  currentTarget=nearestInteractable();$('prompt').textContent=currentTarget?'[ E ]  '+currentTarget.info.label:'';
}
function mobileInput(){
  const pad=$('move-pad'),knob=pad.querySelector('span');let moveId=null;
  pad.addEventListener('pointerdown',e=>{moveId=e.pointerId;pad.setPointerCapture(moveId);movePad(e);});
  pad.addEventListener('pointermove',e=>{if(e.pointerId===moveId)movePad(e);});
  const end=()=>{moveId=null;state.mobileMove.set(0,0);knob.style.transform='translate(0,0)';};
  pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end);
  function movePad(e){const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),scale=Math.min(1,45/(len||1));const x=dx*scale,y=dy*scale;knob.style.transform='translate('+x+'px,'+y+'px)';state.mobileMove.set(x/45,-y/45);}
  const look=$('look-pad');let lookId=null,lastX=0,lastY=0;
  look.addEventListener('pointerdown',e=>{lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;look.setPointerCapture(lookId);});
  look.addEventListener('pointermove',e=>{if(e.pointerId!==lookId||state.paused)return;state.yaw-=(e.clientX-lastX)*.005;state.pitch=THREE.MathUtils.clamp(state.pitch-(e.clientY-lastY)*.004,-1.25,1.25);lastX=e.clientX;lastY=e.clientY;});
  look.addEventListener('pointerup',()=>lookId=null);look.addEventListener('pointercancel',()=>lookId=null);
}
mobileInput();
function updatePlayer(dt){
  const keys=keyState;let forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+state.mobileMove.y;
  let side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+state.mobileMove.x;
  const len=Math.hypot(forward,side);state.moving=len>.08;if(len>1){forward/=len;side/=len;}
  const speed=keys.ShiftLeft||keys.ShiftRight?4.6:3.15;
  const fx=-Math.sin(state.yaw),fz=-Math.cos(state.yaw),rx=Math.cos(state.yaw),rz=-Math.sin(state.yaw);
  const dx=(fx*forward+rx*side)*speed*dt,dz=(fz*forward+rz*side)*speed*dt;
  if(!blocked(player.x+dx,player.z))player.x+=dx;
  if(!blocked(player.x,player.z+dz))player.z+=dz;
  if(len>.1){state.stepTimer-=dt;if(state.stepTimer<=0){tone(62+Math.random()*20,.045,'triangle',.018);state.stepTimer=keys.ShiftLeft?.28:.43;}}
  state.creatureAlert=Math.max(0,state.creatureAlert-dt*.06);
}
const keyState={};document.addEventListener('keydown',e=>{keyState[e.code]=true;});document.addEventListener('keyup',e=>{keyState[e.code]=false;});
function updateCreature(dt){
  const c=state.creature;if(!state.creatureAwake||state.ended)return;c.visible=true;
  const dx=player.x-c.position.x,dz=player.z-c.position.z,dist=Math.hypot(dx,dz);
  if(dist<12){const speed=dist<2.2?1.65:1.08;c.position.x+=(dx/(dist||1))*speed*dt;c.position.z+=(dz/(dist||1))*speed*dt;c.rotation.y=Math.atan2(dx,dz);}
  if(dist<1.05){finish(false);return;}
  const d=player.z-c.position.z;if(Math.abs(d)<5&&Math.abs(dx)<2.5){playerLamp.intensity=state.lamp?1.2:0;}
}
function finish(escaped){
  if(state.ended)return;state.ended=true;state.paused=true;
  $('hud').classList.add('hidden');$('ending-screen').classList.remove('hidden');
  $('ending-title').textContent=escaped?'THE QUIET BELOW':'THE RECORDING ENDS';
  $('ending-copy').textContent=escaped?(state.foundRecording?'The outer door opens onto a cold, empty morning. The recording follows you into the silence: the thing in the corridor was guarding the deeper levels, not hunting you. You finally understand why the knocking always came from beneath the floor.\n\nFIELD RECORDING 07 — COMPLETE':'The outer door opens onto a cold, empty morning. Behind you, somewhere beneath the concrete, the generator keeps running. You leave the access card in the lock. You do not look back.\n\nFIELD RECORDING 07 — COMPLETE'):'The signal cuts out. The facility returns to its low electrical hum. Somewhere, a door unlocks by itself.';
  tone(escaped?440:72,1.2,'sine',.08);
}
function updateExit(){
  if(state.doorOpen&&Math.abs(player.x)<2.3&&player.z<-23.5)finish(true);
}
function animateFlicker(t){for(const f of flickerLights){const wave=Math.sin(t*4+f.phase)*Math.sin(t*1.7+f.phase*2);f.light.intensity=f.base+(wave>.88?Math.random()*1.3:0);}}
function update(dt,t){
  if(!state.started||state.paused||state.ended)return;
  updatePlayer(dt);cameraUpdate();updatePrompt();updateCreature(dt);updateExit();animateFlicker(t);
  if(state.messageTimer>0){state.messageTimer-=dt;if(state.messageTimer<=0)$('message').classList.remove('show');}if(t>state.nextKnock){tone(78,.18,'triangle',.055);setTimeout(()=>tone(48,.22,'triangle',.035),190);state.nextKnock=t+24+Math.random()*18;if(!state.power)notify('A DISTANT KNOCK TRAVELS THROUGH THE PIPES.');}
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));}
addEventListener('resize',resize);
createWorld();cameraUpdate();
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.04);update(dt,clock.elapsedTime);renderer.render(scene,camera);}
loop();
setTimeout(()=>$('loading').classList.add('hidden'),900);
