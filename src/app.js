import * as THREE from 'three';
import './style.css';

const $ = id => document.getElementById(id);
const lessons = [
 ['Xuất phát','Bật xi-nhan trái trước khi xe di chuyển, đi qua vạch xuất phát rồi tắt xi-nhan.'],
 ['Dừng xe nhường đường người đi bộ','Dừng hẳn trước vạch trắng, không để bánh xe chạm vạch.'],
 ['Dừng và khởi hành ngang dốc','Dừng trên dốc, giữ phanh và tăng ga để khởi hành; tránh tụt lùi quá 50 cm.'],
 ['Qua vệt bánh xe và đường hẹp vuông góc','Đi chậm qua vùng cảm biến, căn bánh xe và ôm hai góc vuông 90 độ.'],
 ['Ngã tư có tín hiệu giao thông lần 1','Quan sát đèn, dừng khi đỏ và bật xi-nhan theo hướng đi.'],
 ['Đường vòng quanh co chữ S','Giữ tốc độ thấp, đánh lái mượt và không chạm bó vỉa cam.'],
 ['Ngã tư có tín hiệu giao thông lần 2','Chấp hành tín hiệu đèn và sử dụng xi-nhan khi rẽ.'],
 ['Ghép xe dọc vào nơi đỗ','Gài R, quan sát hướng lùi và đưa xe vào ô đỗ mà không chạm vạch.'],
 ['Ngã tư có tín hiệu giao thông lần 3','Dừng đúng vạch khi đèn đỏ, chỉ đi khi được phép.'],
 ['Tạm dừng nơi có đường sắt chạy qua','Dừng trước vạch, quan sát hai phía rồi mới đi tiếp.'],
 ['Thay đổi số trên đường thẳng và về đích','Tăng tốc trên 20 km/h, bật xi-nhan phải và qua vạch kết thúc.'],
 ['Ghép xe ngang (luyện tập mở rộng)','Luyện tập lùi xe vào ô đỗ ngang, quan sát gương và camera lùi, căn bánh xe trong vùng cảm biến.']
];
const state={mode:'exam',lesson:0,score:100,time:1080,speed:0,rpm:850,gear:'D',steer:0,throttle:0,brake:false,handbrake:true,signal:'off',hazard:false,camera:2,paused:true,started:false,completed:[],events:[],emergency:false,emergencyUntil:0,signalTimer:0};
const audioCtx={value:null};
function tone(kind='beep'){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audioCtx.value ||= new C();const c=audioCtx.value;if(c.state==='suspended')c.resume();const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);const f=kind==='error'?175:kind==='horn'?430:kind==='success'?880:620;o.frequency.setValueAtTime(f,c.currentTime);if(kind==='horn')o.frequency.linearRampToValueAtTime(510,c.currentTime+.8);g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(kind==='horn'?.16:.07,c.currentTime+.025);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+(kind==='horn'?1.05:.18));o.start();o.stop(c.currentTime+(kind==='horn'?1.08:.2));}catch{}}
function message(text,kind='info'){ $('message').textContent=text; $('message').parentElement.className='message '+kind; }
function event(text,kind='bad'){state.events.unshift({text,kind});state.events=state.events.slice(0,3);message(text,kind);tone(kind==='bad'?'error':'beep');}
function penalty(text,serious=false){if(serious){state.score=0;event('TRUẤT QUYỀN THI · '+text,'bad');pause(true);return;}state.score=Math.max(0,state.score-5);event(text,'bad');}
function updateHUD(){ $('score').textContent=state.score;$('timer').textContent=String(Math.floor(state.time/60)).padStart(2,'0')+':'+String(state.time%60).padStart(2,'0');$('speed').textContent=Math.round(Math.abs(state.speed));$('rpm').textContent=state.rpm+' RPM';$('lessonNo').textContent='BÀI '+String(state.lesson+1).padStart(2,'0')+' / '+(state.mode==='exam'?'11':'1');$('lessonName').textContent=lessons[state.lesson][0];$('lessonHint').textContent=lessons[state.lesson][1];$('steerValue').textContent=Math.round(state.steer*450)+'°';$('gasValue').textContent=Math.round(state.throttle*100)+'%';$('finalScore').textContent=state.score;$('gas').style.setProperty('--fill',(state.throttle*100)+'%');$('brake').classList.toggle('pressed',state.brake);$('handbrake').innerHTML='PHANH TAY <b>'+(state.handbrake?'KÉO':'HẠ')+'</b>';$('handbrake').classList.toggle('active',state.handbrake);document.querySelectorAll('[data-gear]').forEach(b=>b.classList.toggle('chosen',b.dataset.gear===state.gear));document.querySelectorAll('[data-camera]').forEach(b=>b.classList.toggle('chosen',Number(b.dataset.camera)===state.camera));$('leftSignal').classList.toggle('active',state.signal==='left');$('rightSignal').classList.toggle('active',state.signal==='right');$('hazard').classList.toggle('active',state.hazard);}
function reset(selected=state.lesson,mode=state.mode){Object.assign(state,{lesson:selected,mode,score:100,time:1080,speed:0,rpm:850,gear:'D',steer:0,throttle:0,brake:true,handbrake:true,signal:'off',hazard:false,paused:false,started:true,completed:[],emergency:false,events:[]});car.position.set(0,.18,45);car.rotation.set(0,Math.PI,0);buildCourse(selected);message('Đã khởi động · Chúc bạn thi tốt!');$('overlay').classList.add('hidden');$('pauseOverlay').classList.add('hidden');updateHUD();tone('success');}
function pause(force=false){state.paused=true;$('pauseOverlay').classList.remove('hidden');$('pauseTitle').textContent=state.score===0?'Đã bị truất quyền thi':'Tạm dừng mô phỏng';$('pauseText').textContent=state.score===0?'Bạn đã mắc lỗi nghiêm trọng. Hãy luyện tập lại.':'Bạn có thể tiếp tục bài thi hoặc quay lại màn hình chính.';$('resume').textContent=state.score===0?'THI LẠI':'TIẾP TỤC';updateHUD();}
function nextLesson(){state.completed.push(state.lesson);tone('success');if(state.mode==='practice'||state.lesson===10){pause();$('pauseTitle').textContent=state.mode==='practice'?'Hoàn thành bài luyện tập':'HOÀN THÀNH BÀI THI';$('pauseText').textContent='Kết quả mô phỏng: '+state.score+'/100 điểm.';return;}state.lesson++;buildCourse(state.lesson);car.position.set(0,.18,45);car.rotation.set(0,Math.PI,0);message('Bài '+(state.lesson+1)+': '+lessons[state.lesson][0]);updateHUD();}
function checkpoint(){if(state.lesson===0&&state.signal!=='left'){penalty('Quên xi-nhan trái khi xuất phát');return;}if([1,2,4,6,8,9].includes(state.lesson)&&Math.abs(state.speed)>3){penalty('Chưa dừng hẳn tại vạch');return;}if([4,6,8].includes(state.lesson)&&state.signal==='off'){penalty('Quên bật xi-nhan tại ngã tư');return;}if((state.lesson===7||state.lesson===11)&&state.gear!=='R'){penalty('Cần số phải ở R khi ghép xe');return;}if(state.lesson===10&&(Math.abs(state.speed)<20||state.signal!=='right')){penalty('Cần đạt trên 20 km/h và bật xi-nhan phải');return;}if(state.lesson===2&&Math.abs(state.speed)>2){penalty('Xe chưa dừng trên dốc');return;}nextLesson();}
function startPractice(){state.mode='practice';$('lessonDrawer').classList.remove('open');$('overlay').classList.add('hidden');reset(state.lesson,'practice');}
$('beginExam').onclick=()=>reset(0,'exam');$('practiceMode').onclick=()=>{$('lessonDrawer').classList.add('open');$('overlay').classList.add('hidden');};
$('lessonMenu').onclick=()=>$('lessonDrawer').classList.toggle('open');$('closeDrawer').onclick=()=>$('lessonDrawer').classList.remove('open');
$('lessonList').innerHTML=lessons.map((l,i)=>'<button data-lesson="'+i+'"><b>'+String(i+1).padStart(2,'0')+'</b><span>'+l[0]+'</span></button>').join('');
document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{reset(Number(b.dataset.lesson),'practice');$('lessonDrawer').classList.remove('open');});
$('startExam').onclick=()=>reset(0,'exam');$('checkpoint').onclick=checkpoint;$('pause').onclick=()=>state.paused?($('pauseOverlay').classList.add('hidden'),state.paused=false):pause();$('exit').onclick=()=>{$('pauseOverlay').classList.remove('hidden');$('pauseTitle').textContent='Thoát mô phỏng?';$('pauseText').textContent='Tiến độ lượt hiện tại sẽ kết thúc.';state.paused=true;};
$('home').onclick=()=>{state.paused=true;$('pauseOverlay').classList.add('hidden');$('overlay').classList.remove('hidden');};$('resume').onclick=()=>{if(state.score===0){reset(state.lesson,state.mode);return;}state.paused=false;$('pauseOverlay').classList.add('hidden');};
$('help').onclick=()=>{$('helpTitle').textContent=lessons[state.lesson][0];$('helpText').textContent=lessons[state.lesson][1];$('helpPanel').classList.toggle('open');};document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).classList.remove('open'));
document.querySelectorAll('[data-gear]').forEach(b=>b.onclick=()=>{state.gear=b.dataset.gear;state.throttle=0;updateHUD();});document.querySelectorAll('[data-camera]').forEach(b=>b.onclick=()=>{state.camera=Number(b.dataset.camera);updateHUD();});
$('leftSignal').onclick=()=>{state.signal=state.signal==='left'?'off':'left';updateHUD();tone();};$('rightSignal').onclick=()=>{state.signal=state.signal==='right'?'off':'right';updateHUD();tone();};$('hazard').onclick=()=>{state.hazard=!state.hazard;updateHUD();tone();};$('handbrake').onclick=()=>{state.handbrake=!state.handbrake;updateHUD();};
function bindHold(el,down,up){el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);down();});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,up));}
bindHold($('gas'),()=>{state.throttle=1;updateHUD();},()=>{state.throttle=0;updateHUD();});
bindHold($('brake'),()=>{state.brake=true;updateHUD();},()=>{state.brake=false;updateHUD();});
const wheel=$('wheel');let wheelId=null,wheelX=0,wheelStart=0;
function setSteer(v){state.steer=THREE.MathUtils.clamp(v,-1,1);wheel.style.transform='rotate('+(state.steer*150)+'deg)';updateHUD();}
wheel.addEventListener('pointerdown',e=>{e.preventDefault();wheelId=e.pointerId;wheelX=e.clientX;wheelStart=state.steer;wheel.setPointerCapture(e.pointerId);});
wheel.addEventListener('pointermove',e=>{if(e.pointerId===wheelId)setSteer(wheelStart+(e.clientX-wheelX)/95);});
function wheelUp(e){if(e.pointerId===wheelId){wheelId=null;setSteer(0);}}wheel.addEventListener('pointerup',wheelUp);wheel.addEventListener('pointercancel',wheelUp);
window.addEventListener('keydown',e=>{if(e.repeat)return;if(['ArrowUp','w','W'].includes(e.key))state.throttle=1;if(['ArrowDown','s','S',' '].includes(e.key))state.brake=true;if(['ArrowLeft','a','A'].includes(e.key))setSteer(-1);if(['ArrowRight','d','D'].includes(e.key))setSteer(1);if(e.key==='1'||e.key==='2'||e.key==='3')state.camera=Number(e.key);updateHUD();});
window.addEventListener('keyup',e=>{if(['ArrowUp','w','W'].includes(e.key))state.throttle=0;if(['ArrowDown','s','S',' '].includes(e.key))state.brake=false;if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key))setSteer(0);updateHUD();});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('selectstart',e=>e.preventDefault());

const scene=new THREE.Scene();scene.background=new THREE.Color('#9bd9f2');scene.fog=new THREE.Fog('#b9e5f5',90,220);
const camera=new THREE.PerspectiveCamera(55,1,.1,300);
const renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
scene.add(new THREE.HemisphereLight('#e9f8ff','#617d4d',2));const sun=new THREE.DirectionalLight('#fff1d2',2.25);sun.position.set(-35,55,30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-75;sun.shadow.camera.right=75;sun.shadow.camera.top=75;sun.shadow.camera.bottom=-75;scene.add(sun);
const mat=(c,rough=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:rough});
const M={grass:mat('#63a84e'),road:mat('#343c44'),white:mat('#f7f5ee'),yellow:mat('#f2d14b'),red:mat('#e24c4b'),orange:mat('#f49a36'),trunk:mat('#76543a'),leaf:mat('#378b4c'),leaf2:mat('#69aa50'),black:mat('#19242b'),silver:mat('#b9c7cd'),glass:new THREE.MeshStandardMaterial({color:'#34596d',roughness:.18,metalness:.2}),body:new THREE.MeshStandardMaterial({color:'#f4f5f2',roughness:.32,metalness:.18}),lamp:new THREE.MeshStandardMaterial({color:'#fff1c3',emissive:'#fff1c3',emissiveIntensity:.7}),tail:new THREE.MeshStandardMaterial({color:'#ef3b42',emissive:'#7d1018',emissiveIntensity:.7})};
const world=new THREE.Group();scene.add(world);const course=new THREE.Group();world.add(course);
function mesh(parent,geo,material,x,y,z,ry=0){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function box(parent,w,h,d,material,x,y,z,ry=0){return mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z,ry);}
function tree(x,z,type=0){const g=new THREE.Group();mesh(g,new THREE.CylinderGeometry(.14,.22,1.8,6),M.trunk,0,.9,0);if(type===1){mesh(g,new THREE.ConeGeometry(1.2,3.2,7),M.leaf,0,3,0);mesh(g,new THREE.ConeGeometry(.85,2.4,7),M.leaf2,0,4.25,0);}else if(type===2){mesh(g,new THREE.CylinderGeometry(.07,.1,3,6),M.trunk,0,2.4,0);for(let k=0;k<6;k++){const f=mesh(g,new THREE.ConeGeometry(.25,2.6,5),M.leaf,Math.cos(k*Math.PI/3)*.6,3.7,Math.sin(k*Math.PI/3)*.6);f.rotation.z=-.5;}}else{mesh(g,new THREE.IcosahedronGeometry(1.3,0),M.leaf,0,2.7,0);mesh(g,new THREE.IcosahedronGeometry(.8,0),M.leaf2,.65,3.1,.2);}g.position.set(x,0,z);course.add(g);}
function sign(x,z,type='warning'){const g=new THREE.Group();mesh(g,new THREE.CylinderGeometry(.07,.09,2.6,8),M.silver,0,1.3,0);if(type==='rail'){mesh(g,new THREE.ConeGeometry(.85,1.45,3),M.red,0,2.9,0);mesh(g,new THREE.ConeGeometry(.72,1.25,3),M.yellow,0,2.9,.05);box(g,.1,.95,.08,M.red,0,2.9,.58);box(g,.95,.1,.08,M.red,0,2.9,.58);}else{box(g,1.2,.85,.12,M.red,0,2.8,0);box(g,1.02,.68,.1,M.yellow,0,2.8,.08);}g.position.set(x,0,z);course.add(g);}
function roadSegment(x,z,w,d,rotation=0){box(course,w,.12,d,M.road,x,.02,z,rotation);}
function line(x,z,w,d,material=M.white,rotation=0){box(course,w,.025,d,material,x,.09,z,rotation);}
const mainPath=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,48),new THREE.Vector3(0,0,34),new THREE.Vector3(0,0,19),new THREE.Vector3(0,0,3),new THREE.Vector3(0,0,-13),new THREE.Vector3(0,0,-29),new THREE.Vector3(0,0,-46),new THREE.Vector3(0,0,-60)]);
function clearCourse(){while(course.children.length){const o=course.children[0];course.remove(o);}}
function buildCourse(index){clearCourse();box(course,190,.2,170,M.grass,0,-.14,0);roadSegment(0,-4,13,120);roadSegment(-19,-4,40,12);roadSegment(19,-21,38,12);roadSegment(19,20,38,12);roadSegment(-18,43,42,12);roadSegment(20,43,42,12);
 for(let z=-59;z<57;z+=2.1){box(course,1.9,.28,.42,Math.round(z/2)%2?M.red:M.white,-6.75,.16,z);box(course,1.9,.28,.42,Math.round(z/2)%2?M.white:M.red,6.75,.16,z);}
 for(let x=-39;x<41;x+=2.1){box(course,1.9,.28,.42,Math.round(x/2)%2?M.white:M.red,x,.16,-6);box(course,1.9,.28,.42,Math.round(x/2)%2?M.red:M.white,x,.16,6);}
 for(let z=-55;z<55;z+=7)line(0,z,.13,3.1,M.yellow);
 [-35,-13,8,30,48].forEach(z=>line(0,z,12,.25));
 for(let i=-5;i<=5;i++)line(i*.85,-12,.5,3,M.white);
 // course-specific road and safety sensors
 if(index===2){const ramp=box(course,11,1.2,16,M.road,-21,.6,36,-.13);line(-21,29,10,.22);line(-21,44,10,.22);}
 if(index===3){for(let i=0;i<8;i++){box(course,.38,.22,1.7,M.orange,-3.1+(i%2)*6, .18,22-i*5);}}
 if(index===5){const pts=[];for(let i=0;i<=42;i++){const z=23-i*1.35;pts.push(new THREE.Vector3(23+Math.sin(i/42*Math.PI*2)*5,.2,z));}for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),ang=Math.atan2(dx,dz);for(const s of [-1,1])box(course,.4,.25,len,M.orange,(a.x+b.x)/2+s*4.8*Math.cos(ang),.2,(a.z+b.z)/2-s*4.8*Math.sin(ang),ang);}}
 if(index===7||index===9){for(let z=12;z<=24;z+=2){box(course,.38,.25,1.8,M.orange,34,.2,z);box(course,.38,.25,1.8,M.orange,44,.2,z);}box(course,10,.25,.38,M.orange,39,.2,12);box(course,10,.25,.38,M.orange,39,.2,24);}
 if(index===4||index===6||index===8){roadSegment(0,-18,30,12);for(let x=-4;x<=4;x+=2)line(x,-12,1.3,.18,M.yellow);const signal=new THREE.Group();box(signal,.12,4,.12,M.black,0,2,0);box(signal,.7,1.8,.45,M.black,0,4.4,0);['#ed4646','#f4c343','#48c67a'].forEach((c,i)=>mesh(signal,new THREE.SphereGeometry(.18,12,10),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.5}),0,4.95-i*.55,.24));signal.position.set(-7,0,-10);course.add(signal);}
 if(index===9){for(let i=-4;i<=4;i++)line(i*1.3,45,.9,5.5,M.white);sign(-9,43,'rail');}
 if(index===1||index===2||index===4||index===6||index===8||index===9){line(0,index===9?38:9,12,.3,M.white);}
 if(index===7||index===9){for(let z=12;z<24;z+=2)line(39,z,9,.13,M.yellow);}
 // Buildings and tree-lined perimeter
 for(let i=0;i<22;i++){tree(-48, -55+i*5.1,i%3);tree(48,-55+i*5.1,(i+1)%3);}
 for(let i=0;i<15;i++){tree(-45+i*6.4,-65,i%3);tree(-45+i*6.4,63,(i+1)%3);}
 for(let x=-52;x<=52;x+=4){box(course,.2,2.1,.2,M.silver,x,1.05,-68);box(course,.2,2.1,.2,M.silver,x,1.05,67);}
 for(let z=-66;z<=66;z+=4){box(course,.2,2.1,.2,M.silver,-53,1.05,z);box(course,.2,2.1,.2,M.silver,53,1.05,z);}
 sign(-9,-12);sign(-9,45,'rail');sign(-28,29);sign(9,-22);sign(47,0);
 for(let i=0;i<4;i++){const b=box(course,9,8+i%2*3,8,M.silver,-34+i*21,4,-79);box(course,9.3,.7,8.3,M.black,-34+i*21,8.2+i%2*3,-79);}
 for(let i=0;i<8;i++){const x=-4+i*1.1;line(x,45,.65,4.5,M.white);}
}
buildCourse(0);
// Procedural low-poly sedan
const car=new THREE.Group();scene.add(car);
box(car,2.08,.62,4.2,M.body,0,.82,0);box(car,1.82,.72,2.02,M.body,0,1.48,-.15);box(car,1.66,.55,1.7,M.glass,0,1.53,-.17);box(car,1.7,.08,1.82,M.black,0,1.9,-.17);box(car,1.92,.08,1.05,M.body,0,1.12,1.45);box(car,1.9,.08,.7,M.body,0,1.12,-1.55);
const wheels=[];for(const x of [-1.06,1.06])for(const z of [-1.34,1.34]){const pivot=new THREE.Group();pivot.position.set(x,.46,z);car.add(pivot);mesh(pivot,new THREE.CylinderGeometry(.42,.42,.28,18),M.black,0,0,0).rotation.z=Math.PI/2;mesh(pivot,new THREE.CylinderGeometry(.22,.22,.3,12),M.silver,0,0,0).rotation.z=Math.PI/2;wheels.push({pivot,front:z>0});}
for(const x of [-.73,.73]){box(car,.28,.2,.08,M.lamp,x,.9,2.1);box(car,.3,.2,.08,M.tail,x,.9,-2.1);box(car,.16,.13,.32,M.body,x*1.5,1.32,.55);}
const cockpit=new THREE.Group();cockpit.position.set(0,1.65,.35);car.add(cockpit);mesh(cockpit,new THREE.TorusGeometry(.32,.05,8,24),M.black,0,0,-.35);box(cockpit,1.8,.18,.45,M.black,0,-.28,.5);box(cockpit,1.6,.08,.65,M.body,0,-.25,1.1);
const amber=new THREE.MeshStandardMaterial({color:'#ffb13b',emissive:'#b75b08',emissiveIntensity:.15});for(const side of [-1,1]){box(car,.13,.1,.08,amber,side*.98,.88,2.08);box(car,.13,.1,.08,amber,side*.98,.88,-2.08);}const guideMaterial=new THREE.LineBasicMaterial({color:0x70edac,transparent:true,opacity:.8});const guideLeft=new THREE.Line(new THREE.BufferGeometry(),guideMaterial),guideRight=new THREE.Line(new THREE.BufferGeometry(),guideMaterial);scene.add(guideLeft,guideRight);
const clock=new THREE.Clock();let lastEmergency=0;
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);
 if(state.started&&!state.paused){state.time=Math.max(0,state.time-dt);if(state.time===0){penalty('Hết thời gian làm bài');pause();}
  const forward=state.gear==='D'||state.gear==='R';const direction=state.gear==='R'?-1:1;const target=forward?state.throttle*(state.gear==='R'?6:11):0;const creep=forward&&!state.brake&&!state.handbrake?direction*.7:0;const targetSpeed=target*direction+creep;
  state.speed+=(targetSpeed-state.speed)*Math.min(1,dt*2.2);if(state.brake||state.handbrake)state.speed*=Math.pow(.08,dt);if(state.gear==='P'||state.gear==='N')state.speed*=Math.pow(.3,dt);
  state.speed=THREE.MathUtils.clamp(state.speed,-9,28);const ackermann=Math.tan(state.steer*.55)/2.72;const yawRate=state.speed/3.6*ackermann;car.rotation.y+=yawRate*dt;car.position.x+=Math.sin(car.rotation.y)*state.speed/3.6*dt;car.position.z+=Math.cos(car.rotation.y)*state.speed/3.6*dt;
  wheels.forEach(w=>{if(w.front)w.pivot.rotation.y=state.steer*.55;w.pivot.rotation.x-=state.speed/3.6*dt/.42;});cockpit.children[0].rotation.z=-state.steer*.9;
  state.rpm=Math.round(850+Math.abs(state.speed)*185+state.throttle*900);M.tail.emissiveIntensity=state.brake?2.8:.7;amber.emissiveIntensity=((state.hazard||(state.signal!=='off'&&Math.floor(Date.now()/420)%2===0))?2.4:.15);
  if(state.gear==='R'){const left=[],right=[];for(let i=0;i<=14;i++){const t=i/14*8,curve=state.steer*.28*t*t*.1;left.push(new THREE.Vector3(car.position.x-Math.sin(car.rotation.y)*t+Math.cos(car.rotation.y)*(-.8+curve),.12,car.position.z-Math.cos(car.rotation.y)*t+Math.sin(car.rotation.y)*(-.8+curve)));right.push(new THREE.Vector3(car.position.x-Math.sin(car.rotation.y)*t+Math.cos(car.rotation.y)*(.8+curve),.12,car.position.z-Math.cos(car.rotation.y)*t+Math.sin(car.rotation.y)*(.8+curve)));}guideLeft.geometry.setFromPoints(left);guideRight.geometry.setFromPoints(right);guideLeft.visible=guideRight.visible=true;}else{guideLeft.visible=guideRight.visible=false;}
  if(Date.now()-lastEmergency>35000&&Math.random()<.0012){lastEmergency=Date.now();state.emergency=true;state.emergencyUntil=Date.now()+3000;state.brake=true;state.throttle=0;state.hazard=true;$('emergency').classList.remove('hidden');$('emergencyCount').textContent='3';tone('horn');}
  if(state.emergency){const left=Math.max(0,Math.ceil((state.emergencyUntil-Date.now())/1000));$('emergencyCount').textContent=String(left);if(left===0){state.emergency=false;state.hazard=false;$('emergency').classList.add('hidden');}}
  if(Math.abs(car.position.x)>51||Math.abs(car.position.z)>61){penalty('Xe đi ra khỏi khu vực sa hình',true);}
  if(car.position.z<-52&&state.lesson===10&&state.mode==='exam'){message('Đã tới vạch kết thúc · Kiểm tra xi-nhan phải');}
 }
 if(state.camera===1){cockpit.visible=true;camera.position.set(car.position.x,car.position.y+1.8,car.position.z);camera.lookAt(car.position.x+Math.sin(car.rotation.y)*14,1.5,car.position.z+Math.cos(car.rotation.y)*14);}
 else{cockpit.visible=false;if(state.camera===2){const desired=new THREE.Vector3(car.position.x-Math.sin(car.rotation.y)*9,5.5,car.position.z-Math.cos(car.rotation.y)*9);camera.position.lerp(desired,.12);camera.lookAt(car.position.x,1,car.position.z+Math.cos(car.rotation.y)*4);}else{camera.position.lerp(new THREE.Vector3(car.position.x,34,car.position.z+13),.12);camera.lookAt(car.position.x,0,car.position.z);}}
 renderer.render(scene,camera);updateHUD();
}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();frame();updateHUD();
