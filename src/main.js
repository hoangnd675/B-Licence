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
 ['Xuất phát','Khởi hành đúng quy trình, bật tín hiệu và di chuyển.'],
 ['Dừng xe nhường đường','Dừng đúng vị trí trước vạch người đi bộ.'],
 ['Dừng và khởi hành ngang dốc','Dừng trên dốc và khởi hành không tụt lùi.'],
 ['Qua vệt bánh xe','Căn bánh qua vệt giới hạn và đường hẹp vuông góc.'],
 ['Qua ngã tư có tín hiệu','Quan sát đèn tín hiệu, dừng và đi đúng thời điểm.'],
 ['Đường vòng quanh co','Đi đúng quỹ đạo qua các đoạn cong liên tiếp.'],
 ['Ghép xe dọc','Lùi xe vào vị trí đỗ dọc đúng giới hạn.'],
 ['Ghép xe ngang','Lùi xe vào vị trí đỗ ngang đúng giới hạn.'],
 ['Tạm dừng đường sắt','Dừng đúng vị trí an toàn trước đường sắt.'],
 ['Thay đổi số trên đường bằng','Tăng tốc và chuyển số phù hợp.'],
 ['Kết thúc','Đi đúng làn, bật tín hiệu và dừng tại vạch kết thúc.']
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
block(240,.2,240,grass,0,-.16,0); block(88,.08,62,asphalt,0,-.04,0);
// Lane markings, curbs and training areas
for(let x=-42;x<=42;x+=4){block(2,.025,.16,white,x,.02,-30);block(2,.025,.16,white,x,.02,30)}
for(let z=-28;z<=28;z+=4){block(.16,.025,2,white,-44,.02,z);block(.16,.025,2,white,44,.02,z)}
// Parallel parking bay and cross lines
for(let i=0;i<6;i++){block(.14,.05,8,white,29+i*2.2,.03,-18);block(.14,.05,8,white,29+i*2.2,.03,-8)}
// Slalom cones
for(let i=0;i<8;i++){const cone=new THREE.Mesh(new THREE.ConeGeometry(.48,1.2,12),red);cone.position.set(-30+i*5,.62,8+(i%2)*3);scene.add(cone);block(.8,.1,.8,white,-30+i*5,.08,8+(i%2)*3)}
// Pedestrian crossing and rail crossing
for(let i=0;i<7;i++)block(1.2,.035,5,white,-7+i*2,0,-24);
for(let i=0;i<8;i++)block(1.1,.04,.22,yellow,-4+i*1.2,.02,20);
// Buildings and trees around the course
for(let i=0;i<12;i++){const x=(i%6)*22-55,z=i<6?-48:48;block(9,9+(i%3)*3,8,material(i%2?0xc8c8c1:0x879ba6),x,5,z)}
for(let i=0;i<28;i++){const x=Math.sin(i*12.3)*90,z=Math.cos(i*8.2)*88;if(Math.abs(x)<50&&Math.abs(z)<38)continue;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,2,7),material(0x795331));trunk.position.set(x,1,z);scene.add(trunk);const crown=new THREE.Mesh(new THREE.SphereGeometry(1.5,8,7),material(0x36884a));crown.position.set(x,3,z);crown.scale.set(1.2,1.3,1.2);scene.add(crown)}
// Car model
const car=new THREE.Group();scene.add(car);car.position.set(0,.15,25);
block(2.05,.68,4.1,white,0,.78,0,car);block(1.65,.7,1.85,white,0,1.43,-.25,car);block(1.52,.5,1.45,glass,0,1.5,-.28,car);
for(const x of [-1.08,1.08])for(const z of [-1.3,1.3]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.22,16),black);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.38,z);car.add(wheel)}
function resize(){const r=$('world').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/Math.max(r.height,1);camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe($('world')); resize();

function drawLessons(){ $('lessonList').innerHTML=lessons.map((l,i)=>`<button class="lesson ${i===lesson?'selected':''}" data-lesson="${i}"><span class="n">${i+1}</span><span><b>Bài ${i+1}</b><small>${l[0]}</small></span></button>`).join('');document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{lesson=Number(b.dataset.lesson);reset();drawLessons()});$('lessonTitle').textContent=`Bài ${lesson+1} · ${lessons[lesson][0]}`;$('lessonDescription').textContent=lessons[lesson][1]}
drawLessons();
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
function reset(){running=false;finished=false;score=100;speed=0;rpm=800;elapsed=0;gas=brake=false;steer=0;setWheelAngle(0);car.position.set(0,.15,25);car.rotation.set(0,0,0);$('scoreHud').textContent=100;$('progress').style.width='0%';setHint('Bài '+(lesson+1)+': '+lessons[lesson][1])}
$('start').onclick=()=>{running=true;finished=false;last=performance.now();setHint('Đang luyện tập · Dùng phím mũi tên hoặc nút GA / PHANH')};
$('reset').onclick=reset;
function penalty(message,points=5){score=Math.max(0,score-points);setHint('⚠ '+message+' · -'+points+' điểm')}
$('submit').onclick=async()=>{if(finished)return;running=false;finished=true;const passed=score>=80;const payload={session_id:sessionId,vehicle_type:$('vehicle').value,score,passed,duration_seconds:Math.round(elapsed),mistakes:[]};let message=`Kết quả: ${score}/100 · ${passed?'ĐẠT':'CHƯA ĐẠT'}\nThời gian: ${Math.round(elapsed)} giây`;if(db){try{const {error}=await db.from('exam_attempts').insert(payload);if(error)throw error;const {data}=await db.from('practice_progress').select('attempts,best_score').eq('session_id',sessionId).eq('vehicle_type',payload.vehicle_type).eq('lesson_number',lesson+1).maybeSingle();const {error:upsertError}=await db.from('practice_progress').upsert({session_id:sessionId,vehicle_type:payload.vehicle_type,lesson_number:lesson+1,best_score:Math.max(score,data?.best_score||0),attempts:(data?.attempts||0)+1,updated_at:new Date().toISOString()},{onConflict:'session_id,vehicle_type,lesson_number'});if(upsertError)throw upsertError;message+='\nĐã lưu kết quả lên Supabase.'}catch(e){message+='\nLỗi lưu cloud: '+e.message}}else message+='\nChưa cấu hình Supabase.';$('result').textContent=message;setHint(passed?'✓ Hoàn thành tốt!':'Chưa đạt 80 điểm. Hãy luyện tập thêm.')};
function updateCamera(){if(cameraMode==='top'){camera.position.set(car.position.x,42,car.position.z+3);camera.lookAt(car.position.x,0,car.position.z-2);camera.fov=48}else if(cameraMode==='cockpit'){camera.position.set(car.position.x,2.25,car.position.z+.12);camera.lookAt(car.position.x,1.8,car.position.z-14);camera.fov=72}else{const offset=new THREE.Vector3(0,5.3,10).applyAxisAngle(new THREE.Vector3(0,1,0),car.rotation.y);camera.position.copy(car.position).add(offset);camera.lookAt(car.position.x,1,car.position.z-3);camera.fov=58}camera.updateProjectionMatrix()}
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;if(running){elapsed+=dt;const manual=$('vehicle').value==='mt';const gear=$('gear').value;const powered=gear!=='N'&&(!manual||clutch||speed>.6);if(gas&&powered)speed=Math.min(speed+dt*(manual?4.8:6.5),65);else speed=Math.max(0,speed-dt*(brake?22:2.5));if(brake&&speed<.5)speed=0;const dir=gear==='R'?-1:1;car.rotation.y+=steer*dt*(speed/26)*.8*dir;car.position.x+=Math.sin(car.rotation.y)*speed/3.6*dt*dir;car.position.z-=Math.cos(car.rotation.y)*speed/3.6*dt*dir;rpm=Math.round(800+speed*52+(gas?350:0));if(Math.abs(car.position.x)>42||Math.abs(car.position.z)>28){penalty('Ra khỏi khu vực sa hình',10);car.position.x=THREE.MathUtils.clamp(car.position.x,-41,41);car.position.z=THREE.MathUtils.clamp(car.position.z,-27,27)}}$('speedHud').innerHTML=Math.round(speed)+' <small>KM/H</small>';$('rpmHud').textContent=rpm+' RPM';$('speedOverlay').textContent=Math.round(speed);$('rpmOverlay').textContent=rpm+' RPM';$('timerHud').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');$('scoreHud').textContent=score;$('progress').style.width=((lesson+1)/11*100)+'%';updateCamera();renderer.render(scene,camera)}
requestAnimationFrame(animate);
if(db){db.from('exam_attempts').select('id',{count:'exact',head:true}).then(({error})=>{$('connection').textContent=error?'● DB LỖI':'● SUPABASE ONLINE';$('connection').style.color=error?'#ff7184':'#37d69a'})}else $('connection').textContent='● CHƯA CẤU HÌNH DB';
