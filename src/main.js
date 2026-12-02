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
 const points=[[-0,25],[0,16],[0,7],[0,-2],[0,-11],[0,-20],[0,-29],[0,-38],[0,-47]];
 if(index===3||index===5){points.splice(1,7,[-2,16],[-4,7],[-3,-2],[1,-11],[4,-20],[3,-29],[0,-38])}
 if(index===4){points.splice(3,2,[-7,-2],[-7,-11],[0,-20])}
 if(index===6||index===9){points.splice(4,3,[-1,-11],[-1,-20],[-1,-29])}
 for(let i=0;i<points.length-1;i++){const [x1,z1]=points[i],[x2,z2]=points[i+1],dx=x2-x1,dz=z2-z1,angle=Math.atan2(dx,-dz),len=Math.hypot(dx,dz)+1;courseBlock(9,.08,len,asphalt,(x1+x2)/2,0,(z1+z2)/2,angle);for(const side of [-1,1]){const sx=Math.cos(angle)*side*4.7,sz=Math.sin(angle)*side*4.7;courseBlock(.22,.16,len,side===1?red:white,(x1+x2)/2+sx,.06,(z1+z2)/2+sz,angle)}}
 // dashed lane center
 for(let z=20;z>-48;z-=5)courseBlock(.12,.025,2,yellow,0,.06,z);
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
 // cones at course edges and green verge details
 for(let z=27;z>=-50;z-=12){makeCone(-6.2,z);makeCone(6.2,z)}
 for(let i=0;i<16;i++){const x=(i%2?1:-1)*(13+(i%4)),z=24-Math.floor(i/2)*10;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.17,1.4,7),material(0x795331));trunk.position.set(x,.7,z);courseGroup.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(.9,8,7),material(0x36884a));crown.position.set(x,1.8,z);courseGroup.add(crown)}
}
buildCourse(0);
// Car model
const car=new THREE.Group();scene.add(car);car.position.set(0,.15,25);
block(2.05,.68,4.1,white,0,.78,0,car);block(1.65,.7,1.85,white,0,1.43,-.25,car);block(1.52,.5,1.45,glass,0,1.5,-.28,car);
for(const x of [-1.08,1.08])for(const z of [-1.3,1.3]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.22,16),black);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.38,z);car.add(wheel)}
function resize(){const r=$('world').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/Math.max(r.height,1);camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe($('world')); resize();

function drawLessons(){ $('lessonSelect').innerHTML=lessons.map((l,i)=>`<option value="${i}">Bài ${i+1} · ${l[0]}</option>`).join('');$('lessonSelect').value=String(lesson);$('lessonList').innerHTML=lessons.map((l,i)=>`<button class="lesson ${i===lesson?'selected':''}" data-lesson="${i}"><span class="n">${i+1}</span><span><b>Bài ${i+1}</b><small>${l[0]}</small></span></button>`).join('');document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{lesson=Number(b.dataset.lesson);reset();drawLessons()});$('lessonTitle').textContent=`Bài ${lesson+1} · ${lessons[lesson][0]}`;$('lessonDescription').textContent=lessons[lesson][1]}
drawLessons();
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
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;if(running){elapsed+=dt;const manual=$('vehicle').value==='mt';const gear=$('gear').value;const powered=gear!=='N'&&(!manual||clutch||speed>.6);if(gas&&powered)speed=Math.min(speed+dt*(manual?4.8:6.5),65);else speed=Math.max(0,speed-dt*(brake?22:2.5));if(brake&&speed<.5)speed=0;const dir=gear==='R'?-1:1;car.rotation.y+=steer*dt*(speed/26)*.8*dir;car.position.x+=Math.sin(car.rotation.y)*speed/3.6*dt*dir;car.position.z-=Math.cos(car.rotation.y)*speed/3.6*dt*dir;rpm=Math.round(800+speed*52+(gas?350:0));if(Math.abs(car.position.x)>7.5||car.position.z<-55||car.position.z>31){penalty('Ra khỏi phần đường bài thi',5);car.position.x=THREE.MathUtils.clamp(car.position.x,-7,7);car.position.z=THREE.MathUtils.clamp(car.position.z,-54,30)}if(car.position.z<-47&&!finished){setHint('Đã đến cuối bài '+(lesson+1)+'. Kiểm tra vị trí xe rồi nhấn Nộp bài.');}}$('speedHud').innerHTML=Math.round(speed)+' <small>KM/H</small>';$('rpmHud').textContent=rpm+' RPM';$('speedOverlay').textContent=Math.round(speed);$('rpmOverlay').textContent=rpm+' RPM';$('timerHud').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');$('scoreHud').textContent=score;$('progress').style.width=((lesson+1)/11*100)+'%';updateCamera();renderer.render(scene,camera)}
requestAnimationFrame(animate);
if(db){db.from('exam_attempts').select('id',{count:'exact',head:true}).then(({error})=>{$('connection').textContent=error?'● DB LỖI':'● SUPABASE ONLINE';$('connection').style.color=error?'#ff7184':'#37d69a'})}else $('connection').textContent='● CHƯA CẤU HÌNH DB';
