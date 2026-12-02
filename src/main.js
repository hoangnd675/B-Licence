import './style.css';
import './reference-ui.css';
import * as THREE from 'three';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const sessionId = localStorage.getItem('b-licence-session') || crypto.randomUUID();
localStorage.setItem('b-licence-session', sessionId);

const lessons = [
 ['Xuất phát','Khởi hành đúng quy trình và di chuyển đúng làn.'],
 ['Dừng vạch đi bộ','Giảm tốc và dừng trước vạch người đi bộ.'],
 ['Dốc cầu','Lên dốc, dừng và khởi hành không tụt lùi.'],
 ['Hàng đinh chữ Z','Đi đúng quỹ đạo qua hàng đinh zíc-zắc.'],
 ['Ngã tư','Quan sát giao lộ, dừng và đi đúng hướng.'],
 ['Chữ S','Đi qua đường cong chữ S, không chạm vạch.'],
 ['Đỗ xe','Đưa xe vào ô đỗ đúng giới hạn.'],
 ['Xe lửa','Dừng trước đường sắt, quan sát rồi đi tiếp.'],
 ['Tăng tốc','Tăng tốc trên đoạn đường thẳng và giảm tốc đúng lúc.'],
 ['Ghép xe ngang','Lùi xe vào ô đỗ ngang đúng vị trí.'],
 ['Kết thúc','Đi đúng làn và dừng tại vạch kết thúc.']
];
const $ = id => document.getElementById(id);
let lesson=0, cameraMode='chase', running=false, score=100, speed=0, rpm=800, elapsed=0, gas=false, brake=false, steer=0, clutch=false, finished=false, last=performance.now();
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9bc9d6); scene.fog=new THREE.Fog(0x9bc9d6,75,180);
const renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true;
const camera=new THREE.PerspectiveCamera(58,1,.1,400);
scene.add(new THREE.HemisphereLight(0xeaf8ff,0x66844d,2));
const sun=new THREE.DirectionalLight(0xffffff,2.2); sun.position.set(-25,45,20); sun.castShadow=true; scene.add(sun);
const material=c=>new THREE.MeshStandardMaterial({color:c,roughness:.85});
const grass=material(0x57964c), asphalt=material(0x343d48), white=material(0xf4f3e9), red=material(0xc64242), yellow=material(0xf4c94f), glass=material(0x83bdce), black=material(0x141b22);
function block(w,h,d,m,x,y,z,parent=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
// A reusable 3D practice-course builder: each lesson gets its own recognizable layout.
const courseGroup=new THREE.Group();scene.add(courseGroup);
function courseBlock(w,h,d,m,x,y,z,rot=0){const o=block(w,h,d,m,x,y,z,courseGroup);o.rotation.y=rot;return o}
function makeCone(x,z){const base=new THREE.Mesh(new THREE.CylinderGeometry(.38,.42,.12,12),white);base.position.set(x,.06,z);courseGroup.add(base);const c=new THREE.Mesh(new THREE.ConeGeometry(.3,1.05,12),red);c.position.set(x,.64,z);c.castShadow=true;courseGroup.add(c)}
function buildCourse(index){
 while(courseGroup.children.length) {const o=courseGroup.children.pop();o.geometry?.dispose();if(o.material?.dispose)o.material.dispose();}
 courseBlock(220,.2,220,grass,0,-.16,0);
 // perimeter course boundary, red-white curbs and distant practice-yard scenery
 for(let x=-22;x<=22;x+=2){courseBlock(1.8,.14,.28,x%4===0?red:white,x,-.01,-58);courseBlock(1.8,.14,.28,x%4===0?white:red,x,-.01,34)}
 for(let z=-58;z<=34;z+=2){courseBlock(.28,.14,1.8,z%4===0?red:white,-22,-.01,z);courseBlock(.28,.14,1.8,z%4===0?white:red,22,-.01,z)}
 const routes=[
  [[0,29],[0,18],[0,5],[0,-8],[0,-22],[0,-38],[0,-52]], // start / stop
  [[0,29],[0,17],[0,7],[0,-7],[0,-22],[0,-38],[0,-52]],
  [[0,29],[0,17],[0,8],[0,-2],[0,-12],[0,-22],[0,-38],[0,-52]], // ramp
  [[0,29],[-2,19],[-3,10],[3,1],[3,-8],[-3,-17],[-3,-28],[0,-40],[0,-52]], // Z
  [[0,29],[0,17],[0,7],[-8,0],[-8,-12],[0,-20],[8,-12],[8,0],[0,7],[0,-8],[0,-24],[0,-52]], // intersection
  [[0,29],[-2,19],[-4,9],[-4,-2],[0,-12],[4,-22],[4,-34],[0,-43],[0,-52]], // S
  [[0,29],[0,18],[0,7],[0,-4],[7,-9],[13,-9],[13,-23],[7,-28],[0,-28],[0,-40],[0,-52]], // parking
  [[0,29],[0,18],[0,7],[0,-7],[0,-20],[0,-34],[0,-52]], // railway
  [[0,29],[0,18],[0,5],[0,-10],[0,-25],[0,-40],[0,-52]], // acceleration
  [[0,29],[0,18],[0,7],[7,2],[13,2],[13,-14],[7,-20],[0,-20],[0,-37],[0,-52]], // parallel park
  [[0,29],[0,18],[0,7],[0,-8],[0,-23],[0,-38],[0,-52]]
 ];
 const points=routes[index]||routes[0];
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],.02,p[1])),false,'centripetal',.35);
 const samples=curve.getPoints(180),half=4.6;
 const verts=[],uv=[],indices=[];
 const left=[],right=[];
 for(let i=0;i<samples.length;i++){
  const p=samples[i],t=curve.getTangent(i/(samples.length-1)),n=new THREE.Vector3(-t.z,0,t.x).normalize();
  const l=p.clone().addScaledVector(n,half),r=p.clone().addScaledVector(n,-half);
  left.push(l);right.push(r);
  verts.push(l.x,.025,l.z,r.x,.025,r.z);uv.push(0,i/10,1,i/10);
  if(i<samples.length-1){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
 }
 const roadGeo=new THREE.BufferGeometry();roadGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));roadGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));roadGeo.setIndex(indices);roadGeo.computeVertexNormals();
 const roadMesh=new THREE.Mesh(roadGeo,asphalt);roadMesh.receiveShadow=true;courseGroup.add(roadMesh);
 function tubeAlong(arr,radius,mat){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arr),180,radius,8,false),m=new THREE.Mesh(g,mat);m.position.y=.09;m.castShadow=true;courseGroup.add(m)}
 tubeAlong(left,.12,white);tubeAlong(right,.12,red);
 // Broken yellow center line follows the real course curvature.
 for(let i=5;i<samples.length-5;i+=13){const p=samples[i],t=curve.getTangent(i/(samples.length-1));const dash=courseBlock(.13,.035,1.6,yellow,p.x,.1,p.z,Math.atan2(t.x,-t.z))}
 // Starting and finish gates are placed on the route.
 const startPoint=samples[8],finishPoint=samples[samples.length-9];
 courseBlock(9,.12,.22,yellow,startPoint.x,.13,startPoint.z);
 courseBlock(9,.12,.22,white,finishPoint.x,.13,finishPoint.z);
 // lesson-specific training elements
 if(index===0){for(let i=0;i<3;i++)makeCone(-2+i*2,-2);courseBlock(8,.05,.22,yellow,0,.08,18)}
 if(index===1){for(let i=0;i<7;i++)courseBlock(1.1,.035,3,white,-3+i, .07,3);courseBlock(9,.08,.18,yellow,0,.08,5)}
 if(index===2){const ramp=courseBlock(8,1.2,13,asphalt,0,.45,-12,-.13);for(let x=-3;x<=3;x+=1.5)courseBlock(.12,.06,1.2,yellow,x,1.1,-12,-.13);courseBlock(9,.12,.2,white,0,.12,-5)}
 if(index===3){for(let i=0;i<8;i++){const x=(i%2?2.1:-2.1);makeCone(x,12-i*5)}for(let i=0;i<6;i++)courseBlock(.18,.08,1.1,yellow,(i%2?1:-1)*1.2,.08,14-i*5)}
 if(index===4){courseBlock(22,.1,8,asphalt,0,.04,-13);courseBlock(.22,.1,8,yellow,-4,.12,-13);courseBlock(.22,.1,8,yellow,4,.12,-13);for(let i=0;i<5;i++)courseBlock(1.1,.04,.22,white,-2+i,.12,-8);const pole=courseBlock(.18,3,.18,black,6,1.5,-7);courseBlock(.8,.8,.2,red,6,2.7,-7)}
 if(index===5){for(let i=0;i<10;i++){const x=4*Math.sin(i*.72);makeCone(x,16-i*6)}}
 if(index===6){courseBlock(12,.08,9,white,11,.08,-18);courseBlock(11,.06,8,grass,11,.12,-18);for(let x=6;x<=16;x+=2)courseBlock(.12,.12,9,yellow,x,.18,-18)}
 if(index===7){for(let i=0;i<8;i++)courseBlock(1.3,.06,.24,white,-5+i*1.4,.1,-17);courseBlock(.25,2,.25,black,6,1,-12);courseBlock(2,.25,.3,red,6,2,-12);courseBlock(2,.25,.3,white,6,2.3,-12)}
 if(index===8){for(let i=0;i<8;i++)courseBlock(1.1,.04,.18,yellow,-4+i*1.15,.1,-24);for(let i=0;i<4;i++)makeCone(-3+i*2,-38)}
 if(index===9){courseBlock(12,.08,8,white,11,.08,-17);courseBlock(11,.06,7,grass,11,.12,-17);for(let z=-20;z<=-14;z+=1.5)courseBlock(.12,.1,7,yellow,5,.15,z)}
 if(index===10){courseBlock(9,.08,.25,yellow,0,.1,-45);for(let i=0;i<6;i++)courseBlock(1,.05,.2,white,-3+i*1.2,.12,-49)}
 // Traffic signs, lamp posts and marked training-yard furniture.
 function roadSign(x,z,label,color=0x1d5c39){
  const pole=courseBlock(.12,2.6,.12,black,x,1.3,z);
  const board=courseBlock(1.15,.82,.12,white,x,2.45,z);
  const face=courseBlock(1.02,.68,.035,material(color),x,2.45,z-.08);
  // Simple high-contrast sign symbol built from geometric strokes.
  courseBlock(.08,.48,.025,white,x,2.45,z-.11);
  courseBlock(.48,.08,.025,white,x,2.45,z-.11);
 }
 roadSign(-9,12,'P');roadSign(9,-2,'!');
 roadSign(-9,-24,'S');roadSign(9,-40,'STOP',0x9e2525);
 for(let z=22;z>-48;z-=8){
  courseBlock(.12,3.4,.12,black,-10,1.7,z);
  const lampHead=courseBlock(.55,.12,.22,white,-10,3.38,z-.16);
 }
 // Dashed pedestrian crossing and stop lines for road-reading practice.
 for(let i=0;i<9;i++)courseBlock(.72,.035,2.2,white,-3.2+i*.8,.09,9);
 courseBlock(9,.08,.22,white,0,.1,10);
 // cones at course edges and green verge details
 for(let z=27;z>=-50;z-=12){makeCone(-6.2,z);makeCone(6.2,z)}
 for(let i=0;i<16;i++){const x=(i%2?1:-1)*(13+(i%4)),z=24-Math.floor(i/2)*10;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.17,1.4,7),material(0x795331));trunk.position.set(x,.7,z);courseGroup.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(.9,8,7),material(0x36884a));crown.position.set(x,1.8,z);courseGroup.add(crown)}
}
buildCourse(0);
// Toyota Vios-inspired white sedan model with exterior details and a basic cockpit.
const car=new THREE.Group();scene.add(car);car.position.set(0,.15,25);
const paint=new THREE.MeshPhysicalMaterial({color:0xf5f6f4,metalness:.32,roughness:.26,clearcoat:.85,clearcoatRoughness:.18});
const trim=new THREE.MeshStandardMaterial({color:0x111820,metalness:.55,roughness:.32});
const chrome=new THREE.MeshStandardMaterial({color:0xc5d0d5,metalness:.88,roughness:.2});
const windowGlass=new THREE.MeshPhysicalMaterial({color:0x203d50,metalness:.28,roughness:.12,transparent:true,opacity:.76,clearcoat:1});
const lamp=new THREE.MeshStandardMaterial({color:0xf7fff4,emissive:0x9db9c5,emissiveIntensity:.35,metalness:.2,roughness:.12});
const tailLamp=new THREE.MeshStandardMaterial({color:0x9e1725,emissive:0x5d0711,emissiveIntensity:.5,roughness:.3});
const rubber=new THREE.MeshStandardMaterial({color:0x111316,roughness:.94});
const rimMat=new THREE.MeshStandardMaterial({color:0xaeb9c1,metalness:.9,roughness:.24});
function carMesh(geo,mat,x,y,z,rx=0,ry=0,rz=0,parent=car){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function carBox(w,h,d,mat,x,y,z,rx=0,ry=0,rz=0){return carMesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,rx,ry,rz)}
// Lower chassis, sculpted main body, hood and rear deck.
carBox(2.02,.55,4.35,paint,0,.73,0);
carBox(1.98,.36,1.18,paint,0,.94,-1.48,-.06);
carBox(1.98,.34,1.03,paint,0,.91,1.62,.04);
carBox(1.88,.13,2.18,trim,0,.48,0);
carBox(1.7,.58,1.95,paint,0,1.22,-.22);
carBox(1.55,.48,1.56,windowGlass,0,1.52,-.28,-.24);
carBox(1.56,.43,1.12,windowGlass,0,1.49,.98,.28);
carBox(.08,.52,1.82,paint,-.84,1.25,-.22,0,0,-.05);
carBox(.08,.52,1.82,paint,.84,1.25,-.22,0,0,.05);
// Window pillars and roof highlight.
for(const x of [-.81,.81]){carBox(.09,.66,.12,paint,x,1.45,-1.02,.1);carBox(.09,.66,.12,paint,x,1.45,.67,-.1)}
carBox(1.62,.12,1.72,paint,0,1.82,-.18);
// Front fascia, grille, bumper, chrome strip and rear diffuser.
carBox(1.35,.24,.08,trim,0,.66,-2.19);
carBox(1.0,.09,.035,chrome,0,.73,-2.24);
carBox(.55,.12,.045,trim,0,.63,-2.245);
carBox(1.7,.12,.12,paint,0,.53,-2.12);
carBox(1.38,.1,.08,trim,0,.48,2.17);
carBox(1.4,.08,.05,chrome,0,.56,2.2);
// Headlamps and tail lamps, mirrors, door handles and side sills.
for(const side of [-1,1]){
 carBox(.48,.18,.12,lamp,side*.69,.94,-2.12,-.15,0,side*.12);
 carBox(.38,.16,.1,tailLamp,side*.73,.89,2.12,0,0,side*.12);
 carBox(.2,.16,.32,paint,side*1.03,1.35,-1.05,0,0,side*.12);
 carBox(.11,.12,.12,trim,side*1.12,1.34,-1.04);
 carBox(.055,.075,.25,chrome,side*1.015,1.1,-.12);
 carBox(.12,.1,3.0,trim,side*.99,.49,0);
 carBox(.1,.045,.4,chrome,side*1.01,.72,-.7);
 carBox(.1,.045,.4,chrome,side*1.01,.72,.75);
}
// Four detailed wheels with metallic multi-spoke hubs.
for(const x of [-1.02,1.02])for(const z of [-1.38,1.38]){
 const wheel=new THREE.Group();wheel.position.set(x,.43,z);car.add(wheel);
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.22,32),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;wheel.add(tire);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.245,.245,.235,24),rimMat);rim.rotation.z=Math.PI/2;wheel.add(rim);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.25,16),trim);hub.rotation.z=Math.PI/2;wheel.add(hub);
 for(let k=0;k<5;k++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.34,.045),chrome);spoke.position.y=.0;spoke.rotation.x=k*Math.PI/5;spoke.rotation.z=Math.PI/2;wheel.add(spoke)}
}
// Basic cabin visible through glass: seats, dashboard, steering wheel and headrests.
const cabin=new THREE.Group();car.add(cabin);
const seatMat=new THREE.MeshStandardMaterial({color:0x242b31,roughness:.88});
for(const x of [-.48,.48]){
 carMesh(new THREE.BoxGeometry(.48,.48,.52),seatMat,x,1.15,-.12,0,0,0,cabin);
 carMesh(new THREE.BoxGeometry(.45,.56,.16),seatMat,x,1.48,.12,-.12,0,0,cabin);
 carMesh(new THREE.BoxGeometry(.12,.2,.12),seatMat,x,1.78,.16,0,0,0,cabin);
}
carMesh(new THREE.BoxGeometry(1.5,.16,.28),trim,0,1.12,-1.05,0,0,0,cabin);
carMesh(new THREE.BoxGeometry(1.5,.12,.16),trim,0,1.32,-1.13,0,0,0,cabin);
// Dashboard steering wheel (three spokes) visible from the exterior/cockpit camera.
const dashWheel=new THREE.Group();dashWheel.position.set(-.48,1.48,-.88);dashWheel.rotation.x=.22;cabin.add(dashWheel);
const wheelRing=new THREE.Mesh(new THREE.TorusGeometry(.24,.035,10,32),trim);dashWheel.add(wheelRing);
const wheelHub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.08,16),chrome);wheelHub.rotation.x=Math.PI/2;dashWheel.add(wheelHub);
for(let i=0;i<3;i++){const a=i*Math.PI*2/3-Math.PI/2;const spoke=new THREE.Mesh(new THREE.BoxGeometry(.045,.22,.055),chrome);spoke.position.set(Math.sin(a)*.12,Math.cos(a)*.12,0);spoke.rotation.z=-a;dashWheel.add(spoke)}
function resize(){const r=$('world').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/Math.max(r.height,1);camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe($('world')); resize();

function drawLessons(){ $('lessonPicker').textContent='☷ BÀI '+(lesson+1)+'/11 · '+lessons[lesson][0].toUpperCase(); $('mobileLessonList').innerHTML=lessons.map((l,i)=>'<button class="mobile-lesson '+(i===lesson?'selected':'')+'" data-mobile-lesson="'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+l[0]+'</span></button>').join(''); document.querySelectorAll('[data-mobile-lesson]').forEach(b=>b.onclick=()=>{lesson=Number(b.dataset.mobileLesson);reset();drawLessons();$('lessonDrawer').classList.remove('open')}); $('lessonSelect').innerHTML=lessons.map((l,i)=>`<option value="${i}">Bài ${i+1} · ${l[0]}</option>`).join('');$('lessonSelect').value=String(lesson);$('lessonList').innerHTML=lessons.map((l,i)=>`<button class="lesson ${i===lesson?'selected':''}" data-lesson="${i}"><span class="n">${i+1}</span><span><b>Bài ${i+1}</b><small>${l[0]}</small></span></button>`).join('');document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{lesson=Number(b.dataset.lesson);reset();drawLessons()});$('lessonTitle').textContent=`Bài ${lesson+1} · ${lessons[lesson][0]}`;$('lessonDescription').textContent=lessons[lesson][1]}
drawLessons();
$('lessonPicker').addEventListener('click',()=> $('lessonDrawer').classList.toggle('open')); $('closeLessonDrawer').addEventListener('click',()=> $('lessonDrawer').classList.remove('open'));
$('lessonSelect').onchange=()=>{lesson=Number($('lessonSelect').value);reset();drawLessons()};
function setHint(t){$('hint').textContent=t}
function setGear(v){$('gear').value=v}
$('vehicle').onchange=()=>{$('clutchBox').hidden=$('vehicle').value!=='mt';setGear($('vehicle').value==='mt'?'1':'D')};
document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>{cameraMode=b.dataset.camera;document.querySelectorAll('[data-camera]').forEach(x=>x.classList.toggle('active',x===b))});
function hold(id,fn,on){const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();fn(on)});['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>fn(false)))}
hold('gas',v=>gas=v,true);hold('brake',v=>brake=v,true);hold('clutch',v=>clutch=v,true);
const wheel=$('steeringWheel');
$('settingsToggle').onclick=()=>{$('settingsPanel').classList.toggle('mobile-open')};
$('exitSim').onclick=()=>{running=false;setHint('Đã tạm dừng mô phỏng. Nhấn Bắt đầu để tiếp tục.')};
$('cameraQuick').onclick=()=>{const modes=['chase','cockpit','top'];cameraMode=modes[(modes.indexOf(cameraMode)+1)%modes.length];document.querySelectorAll('[data-camera]').forEach(x=>x.classList.toggle('active',x.dataset.camera===cameraMode));$('cameraQuick').innerHTML='▣ <b>'+ (modes.indexOf(cameraMode)+1)+'</b>'};
$('gearQuick').onclick=()=>{const options=$('vehicle').value==='mt'?['1','2','3','4','5','N','R']:['D','R','N'];const i=options.indexOf($('gear').value);setGear(options[(i+1)%options.length]);$('gearQuick').textContent=$('gear').value+'⌃'};
$('signalLeft').onclick=()=>setHint('Đã bật xi-nhan trái');$('signalRight').onclick=()=>setHint('Đã bật xi-nhan phải');$('hazard').onclick=()=>setHint('Đã bật đèn cảnh báo');let wheelPointer=null,wheelStartX=0,wheelStartAngle=0,wheelAngle=0;
function setWheelAngle(value){wheelAngle=THREE.MathUtils.clamp(value,-150,150);steer=wheelAngle/150;wheel.style.transform=`rotate(${wheelAngle}deg)`;wheel.setAttribute('aria-valuenow',String(Math.round(steer*100)))}
wheel.addEventListener('pointerdown',e=>{e.preventDefault();wheelPointer=e.pointerId;wheelStartX=e.clientX;wheelStartAngle=wheelAngle;wheel.setPointerCapture(e.pointerId)});
wheel.addEventListener('pointermove',e=>{if(wheelPointer!==e.pointerId)return;e.preventDefault();setWheelAngle(wheelStartAngle+(e.clientX-wheelStartX)*1.8)});
function releaseWheel(e){if(wheelPointer!==e.pointerId)return;wheelPointer=null;setWheelAngle(0)}
wheel.addEventListener('pointerup',releaseWheel);wheel.addEventListener('pointercancel',releaseWheel);
wheel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();setWheelAngle(wheelAngle-18)}if(e.key==='ArrowRight'){e.preventDefault();setWheelAngle(wheelAngle+18)}if(e.key==='Home'){e.preventDefault();setWheelAngle(0)}});

window.addEventListener('keydown',e=>{if(['ArrowUp','w','W'].includes(e.key))gas=true;if(['ArrowDown','s','S',' '].includes(e.key))brake=true;if(['ArrowLeft','a','A'].includes(e.key)){steer=-1;setWheelAngle(-150)}if(['ArrowRight','d','D'].includes(e.key)){steer=1;setWheelAngle(150)}});
window.addEventListener('keyup',e=>{if(['ArrowUp','w','W'].includes(e.key))gas=false;if(['ArrowDown','s','S',' '].includes(e.key))brake=false;if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key)){steer=0;setWheelAngle(0)}});
function reset(){running=false;finished=false;score=100;speed=0;rpm=800;elapsed=0;gas=brake=false;steer=0;setWheelAngle(0);buildCourse(lesson);car.position.set(0,.15,25);car.rotation.set(0,0,0);$('scoreHud').textContent=100;$('progress').style.width='0%';setHint('Bài '+(lesson+1)+': '+lessons[lesson][1])}
$('start').onclick=()=>{running=true;finished=false;last=performance.now();setHint('Đang luyện tập · Dùng phím mũi tên hoặc nút GA / PHANH')};
$('reset').onclick=reset;
function penalty(message,points=5){score=Math.max(0,score-points);setHint('⚠ '+message+' · -'+points+' điểm')}
$('submit').onclick=async()=>{if(finished)return;running=false;finished=true;const passed=score>=80;const payload={session_id:sessionId,vehicle_type:$('vehicle').value,score,passed,duration_seconds:Math.round(elapsed),mistakes:[]};let message=`Kết quả: ${score}/100 · ${passed?'ĐẠT':'CHƯA ĐẠT'}\nThời gian: ${Math.round(elapsed)} giây`;if(db){try{const {error}=await db.from('exam_attempts').insert(payload);if(error)throw error;const {data}=await db.from('practice_progress').select('attempts,best_score').eq('session_id',sessionId).eq('vehicle_type',payload.vehicle_type).eq('lesson_number',lesson+1).maybeSingle();const {error:upsertError}=await db.from('practice_progress').upsert({session_id:sessionId,vehicle_type:payload.vehicle_type,lesson_number:lesson+1,best_score:Math.max(score,data?.best_score||0),attempts:(data?.attempts||0)+1,updated_at:new Date().toISOString()},{onConflict:'session_id,vehicle_type,lesson_number'});if(upsertError)throw upsertError;message+='\nĐã lưu kết quả lên Supabase.'}catch(e){message+='\nLỗi lưu cloud: '+e.message}}else message+='\nChưa cấu hình Supabase.';$('result').textContent=message;setHint(passed?'✓ Hoàn thành tốt!':'Chưa đạt 80 điểm. Hãy luyện tập thêm.')};
function updateCamera(){if(cameraMode==='top'){camera.position.set(car.position.x,42,car.position.z+3);camera.lookAt(car.position.x,0,car.position.z-2);camera.fov=48}else if(cameraMode==='cockpit'){camera.position.set(car.position.x,2.25,car.position.z+.12);camera.lookAt(car.position.x,1.8,car.position.z-14);camera.fov=72}else{const offset=new THREE.Vector3(0,5.3,10).applyAxisAngle(new THREE.Vector3(0,1,0),car.rotation.y);camera.position.copy(car.position).add(offset);camera.lookAt(car.position.x,1,car.position.z-3);camera.fov=58}camera.updateProjectionMatrix()}
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;if(running){elapsed+=dt;const manual=$('vehicle').value==='mt';const gear=$('gear').value;const powered=gear!=='N'&&(!manual||clutch||speed>.6);if(gas&&powered)speed=Math.min(speed+dt*(manual?4.8:6.5),65);else speed=Math.max(0,speed-dt*(brake?22:2.5));if(brake&&speed<.5)speed=0;const dir=gear==='R'?-1:1;car.rotation.y+=steer*dt*(speed/26)*.8*dir;car.position.x+=Math.sin(car.rotation.y)*speed/3.6*dt*dir;car.position.z-=Math.cos(car.rotation.y)*speed/3.6*dt*dir;rpm=Math.round(800+speed*52+(gas?350:0));if(Math.abs(car.position.x)>19||car.position.z<-55||car.position.z>32){penalty('Ra khỏi khu vực sa hình',5);car.position.x=THREE.MathUtils.clamp(car.position.x,-18,18);car.position.z=THREE.MathUtils.clamp(car.position.z,-54,31)}if(car.position.z<-47&&!finished){setHint('Đã đến cuối bài '+(lesson+1)+'. Kiểm tra vị trí xe rồi nhấn Nộp bài.');}}$('speedHud').innerHTML=Math.round(speed)+' <small>KM/H</small>';$('rpmHud').textContent=rpm+' RPM';$('speedOverlay').textContent=Math.round(speed);$('rpmOverlay').textContent=rpm+' RPM';$('timerHud').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');$('scoreHud').textContent=score;$('progress').style.width=((lesson+1)/11*100)+'%';updateCamera();renderer.render(scene,camera)}
requestAnimationFrame(animate);
if(db){db.from('exam_attempts').select('id',{count:'exact',head:true}).then(({error})=>{$('connection').textContent=error?'● DB LỖI':'● SUPABASE ONLINE';$('connection').style.color=error?'#ff7184':'#37d69a'})}else $('connection').textContent='● CHƯA CẤU HÌNH DB';
