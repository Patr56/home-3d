import {treeConflicts} from './orchard.js';
import {verandaOverlap} from './utilities.js';
import {setYardDoors,nearbyDoor} from './yard-doors.js';
import {walking} from './walk.js';
import {finishes} from './finishes.js';
import {garden} from './garden.js';
import {parkTable} from './workroom.js';
import {setParking} from './parking.js';
import {areas,rooms,roomDoorIds,doorAt,showInterior} from './house-interior.js';
import {bathLayouts,defaultBath} from './bath-layouts.js';
import {defaultLayout,layoutSpec,sizes,workshop} from './workshop.js';
import {carport} from './carport.js';
import {bindPicking,bindPitch,pitch,setPitch,showPitch,slope} from './pitch.js';
import {encodeView,readView,saveView} from './camera.js';
import {settings,postWidth} from './settings.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildSite,placedBath} from './site.js';
const $ = id => document.getElementById(id);
const message = $('message');
document.querySelectorAll('svg:not([viewBox])').forEach(el => el.setAttribute('viewBox','0 0 24 24'));
const renderer = new T.WebGLRenderer({antialias:true,alpha:true});
$('viewer').appendChild(renderer.domElement);
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new T.Scene();
const keys=['pedestrian','vehicle','neighbour'];
const initial=structuredClone(settings);
const storageKey='home-3d-gates-v1';
try {
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(saved?.vehicle?.[0]===13.25 && saved?.pedestrian?.[0]===12 && saved.pedestrian[1]===1 && !saved.sharedPost)
    saved.vehicle[0]=initial.vehicle[0];
  // Update only the previous default, keeping custom gate positions.
  if(saved?.neighbour?.[0]===22 && saved.neighbour[1]===1 && !saved.curbRevision)
    saved.neighbour=[...initial.neighbour];
  if(saved && keys.every(k=>Array.isArray(saved[k]) && saved[k].length===2 && saved[k].every(Number.isFinite)) && !invalid(saved))
    for(const k of keys)settings[k]=saved[k];
}catch{}
setPitch(readView()?.pitch);
let layout=defaultLayout;
let choice=defaultBath;
let site = buildSite(slope(),layout,choice);
scene.add(site);
const sky = new T.HemisphereLight(0xfffcf4,0xc0cfdd,1.87);
const sun = new T.DirectionalLight(0xfff1dc,2.25);
sun.target.position.set(15,0,16);
sun.position.set(41,31,5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-25,right:25,bottom:-25,top:25,near:1,far:90});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = .018;
sun.shadow.bias = -.00012;
scene.add(sky,sun,sun.target);
const perspective = new T.PerspectiveCamera(32,1,.08,400);
const plan = new T.OrthographicCamera(-1,1,1,-1,.1,300);
plan.up.set(0,0,-1);
let camera, controls, active;
const vector = (...args) => new T.Vector3(...args);
const compass = $('compass').firstElementChild;
let labels = site.getObjectByName('dimensions');
const houseModes=['house','houseInside','housePlan'];
let closedRooms=new Set();
const allClosed=()=>!doorOpen && closedRooms.size===roomDoorIds.length;
const roomTags=rooms.map((rects,i)=>{
  const [a,b,c,d]=rects.reduce((best,r)=>(r[2]-r[0])*(r[3]-r[1])>(best[2]-best[0])*(best[3]-best[1])?r:best);
  const el=document.createElement('span');
  el.textContent='№ '+(i+1);
  const area=document.createElement('small');
  area.textContent=areas[i].toLocaleString('ru-RU',{maximumFractionDigits:2})+' м²';
  el.append(area);
  $('houseLabels').append(el);
  return {el,center:vector(settings.houseX+(a+c)/2,.51,settings.houseZ+(b+d)/2)};
});
$('terraceProject').onchange=()=>{showHouse();refresh()};
function showHouse(){
  for(const name of ['Перила террасы','Угловой диван','Стол на террасе'])
    site.getObjectByName('Жилой дом').getObjectByName(name).visible=$('terraceProject').checked;
  const inside=active==='houseInside', above=active==='housePlan';
  sun.castShadow=!above && $('shadow').checked;
  $('housePanel').hidden=!houseModes.includes(active);
  $('houseLabels').hidden=!above;
  $('roomDoors').hidden=!(inside||above);
  $('roomDoors').textContent=allClosed()?'Открыть двери':'Закрыть двери';
  $('doorHelp').hidden=!(inside||above);
  $('doorHelp').textContent=above?'Нажмите внутри дуги, чтобы открыть или закрыть одну дверь.':'Нажмите на полотно, чтобы открыть или закрыть одну дверь.';
  for(const btn of document.querySelectorAll('[data-house]'))
    btn.setAttribute('aria-pressed',active===btn.dataset.house);
  showInterior(site.getObjectByName('Жилой дом'),active==='walk'?'walk':above?'plan':inside?'inside':null,closedRooms);
}
for(const btn of document.querySelectorAll('[data-house]'))btn.onclick=()=>{
  showPitch(false);
  $('shopPanel').hidden=$('bathPanel').hidden=true;
  $('dimensions').checked=labels.visible=false;
  view(btn.dataset.house);
};
$('roomDoors').onclick=()=>{
  const open=allClosed();
  closedRooms=new Set(open?[]:roomDoorIds);
  setDoor(open);
  showHouse();
  refresh();
};
const bathModes=['bath','bathInside','bathPlan'];
let bathTags=[];
for(const [id,spec] of Object.entries(bathLayouts)){
  const button=document.createElement('button');
  button.textContent=spec.title;
  button.dataset.layout=id;
  button.onclick=()=>{
    changeBath(id);
    refresh();
  };
  $('bathChoices').append(button);
}
function changeBath(id){
  if(id===choice && bathTags.length)return;
  if(id!==choice){
    const old=site.getObjectByName('Баня');
    const unit=placedBath(id);
    old.removeFromParent();
    disposeGroup(old);
    site.add(unit);
    choice=id;
    setYardDoors(site,yardMask);
    updateGarden();
    showBath();
    lighting();
  }
  const spec=bathLayouts[id];
  $('bathTitle').textContent='Баня · 5 × '+spec.length+' м';
  $('bathNote').textContent=spec.note;
  for(const btn of document.querySelectorAll('[data-layout]'))
    btn.setAttribute('aria-pressed',btn.dataset.layout===id);
  $('bathRooms').replaceChildren();
  $('bathLabels').replaceChildren();
  bathTags=spec.rooms.map(([name,l,t,r,b],i)=>{
    const row=document.createElement('div'), size=document.createElement('b');
    size.textContent=((r-l)*(b-t)).toLocaleString('ru-RU',{maximumFractionDigits:2})+' м²';
    row.append((i+1)+'. '+name,size);
    $('bathRooms').append(row);
    const el=document.createElement('span');
    $('bathLabels').append(el);
    const [x,z]=spec.labels[i];
    return {el,name,center:vector(x,.3,z)};
  });
  const el=document.createElement('span');
  $('bathLabels').append(el);
  bathTags.push({el,name:'Дровник',center:vector(-1.12,.3,3.46)});
}
function showOrchard(){
  const on=$('orchard').checked;
  site.getObjectByName('Существующие посадки').visible=on;
  const hits=treeConflicts(site.getObjectByName('Баня'),bathLayouts[choice],site.getObjectByName('Мастерская'),layoutSpec(layout));
  site.getObjectByName('Саженец у септика').visible=!hits.includes('баня');
  const note=$('plantConflicts');
  note.hidden=!on||!hits.length;
  note.textContent=hits.includes('баня')?'По видео саженец у септика попадает под баню. Скрыт, пока баня включена.':'Возможное пересечение с деревьями — '+hits.join(', ')+'.';
}
$('orchard').onchange=()=>{showOrchard();refresh()};
function showBath(){
  const unit=site.getObjectByName('Баня');
  unit.visible=$('bathVisible').checked;
  showOrchard();
  site.getObjectByName('Купель').visible=unit.visible && $('tubVisible').checked;
  unit.getObjectByName('Верх бани').visible=!['bathInside','bathPlan'].includes(active);
  $('bathLabels').hidden=!unit.visible||active!=='bathPlan';
  for(const btn of document.querySelectorAll('[data-bath]'))
    btn.setAttribute('aria-pressed',active===btn.dataset.bath);
}
const bbqModes=['bbq','bbqPlan'];
let gapLines=[];
function measureBBQ(group){
  const overlay=$('bbqGaps');
  overlay.hidden=active!=='bbqPlan'||!group.visible||!group.getObjectByName('Площадка для готовки').visible;
  if(overlay.hidden)return;
  overlay.replaceChildren();
  const bounds=name=>new T.Box3().setFromObject(site.getObjectByName(name),true);
  // Project closest edges of the horizontal bounding rectangles, including eaves.
  gapLines=['Теплица 2','Жилой дом','Мастерская'].map((name,i)=>{
    const a=bounds(i===1?'Мангал':'Тандыр'), b=bounds(name);
    const p=a.clampPoint(b.getCenter(vector()),vector()), q=b.clampPoint(p,vector());
    p.y=q.y=.1;
    const line=document.createElement('div'), label=document.createElement('span');
    label.textContent='≈ '+p.distanceTo(q).toFixed(2).replace('.',',')+' м';
    line.append(label);
    overlay.append(line);
    return {p,q,line,label,name};
  });
}
function drawGaps(){
  if($('bbqGaps').hidden)return;
  camera.updateMatrixWorld();
  const screen=v=>{
    const p=v.clone().project(camera);
    return new T.Vector2((p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2);
  };
  for(const {p,q,line,label,name} of gapLines){
    const from=screen(p), delta=screen(q).sub(from), angle=Math.atan2(delta.y,delta.x);
    line.hidden=(name==='Теплица 2'&&!$('assumptions').checked)||(name==='Мастерская'&&!$('studioVisible').checked)||delta.length()<55;
    Object.assign(line.style,{left:from.x+'px',top:from.y+'px',width:delta.length()+'px',transform:'rotate('+angle+'rad)'});
    label.style.transform='translate(-50%,-50%) rotate('+(-angle)+'rad)';
  }
}
function updateGarden(){
  const old=site.getObjectByName('Проект двора');
  old.removeFromParent();
  disposeGroup(old);
  site.add(garden(layout,choice));
  showGarden();
}
function showGarden(){
  const yard=site.getObjectByName('Проект двора');
  const on=$('paths').checked;
  site.getObjectByName('Плитняк').visible=on;
  yard.getObjectByName('К мастерской').visible=on && $('studioVisible').checked;
  yard.getObjectByName('К бане').visible=on && $('bathVisible').checked && $('assumptions').checked;
  yard.getObjectByName('К барбекю').visible=on && $('bbqVisible').checked && layout!=='4x8-end';
  const lines=active==='plan' && $('services').checked;
  yard.getObjectByName('Схема сетей').visible=lines;
  $('netKey').hidden=!lines;
}
$('paths').onchange=refresh;
$('services').onchange=()=>{
  if($('services').checked){toggle(false);view('plan')}
  else refresh();
};
$('hideNet').onclick=()=>{$('services').checked=false;refresh()};
function showBBQ(){
  const group=site.getObjectByName('Барбекю');
  const conflict=layout==='4x8-end';
  group.visible=$('bbqVisible').checked;
  group.getObjectByName('Площадка для готовки').visible=!conflict;
  measureBBQ(group);
  $('bbqPanel').hidden=!bbqModes.includes(active);
  $('bbqAngle').setAttribute('aria-pressed',active==='bbq');
  $('bbqAbove').setAttribute('aria-pressed',active==='bbqPlan');
  $('bbqNote').textContent=conflict?
    'Площадка скрыта. До мастерской 4 × 8 м с торцевой верандой здесь меньше 5 м.':
    active==='bbqPlan'?'Зазоры от краёв оборудования до габаритов построек. Расстояния нужно проверить на месте.':
    'Мангал и тандыр на открытой площадке. Стол и угловой диван на террасе дома.';
}
function bbqView(mode){
  $('bbqVisible').checked=true;
  $('dimensions').checked=labels.visible=false;
  $('shopPanel').hidden=$('bathPanel').hidden=true;
  showPitch(false);
  view(mode);
}
$('bbqAngle').onclick=()=>bbqView('bbq');
$('bbqAbove').onclick=()=>bbqView('bbqPlan');
let doorOpen=true;
function setDoor(open){
  doorOpen=open;
  site.getObjectByName('Дверь Д-2').rotation.y=open?Math.PI/2:0;
  $('swingDoor').textContent=open?'Закрыть дверь':'Открыть дверь';
}
$('swingDoor').onclick=()=>{setDoor(!doorOpen);refresh()};
function terraceView(mode){
  if(mode==='table')$('terraceProject').checked=true;
  showPitch(false);
  $('shopPanel').hidden=$('bathPanel').hidden=true;
  view(mode);
}
$('bbqTable').onclick=()=>terraceView('table');
$('atTable').onclick=()=>terraceView(active==='table'?'terrace':'table');
$('bbqVisible').onchange=()=>{
  if(!$('bbqVisible').checked && bbqModes.includes(active))view('overview');
  else {showBBQ();refresh()}
};
let yardMask=0;
$('walkPlace').addEventListener('change',()=>{
  const place=$('walkPlace').value;
  if(place==='bath'&&!$('bathVisible').checked){
    $('bathVisible').checked=true;showBath();refresh();
  }
  if(['art','workshop'].includes(place)&&!$('studioVisible').checked){
    $('studioVisible').checked=true;showStudio();refresh();
  }
  if(['shed6','shed5','toilet','compost','green1','green2'].includes($('walkPlace').value) && !$('assumptions').checked){
    $('assumptions').checked=site.getObjectByName('assumptions').visible=true;
    refresh();
  }
});
function toggleYardDoor(id){
  yardMask^=id;
  setYardDoors(site,yardMask);
  refresh();
}
$('yardAction').onclick=()=>{
  const item=nearbyDoor(site,camera.position);
  if(item)toggleYardDoor(item.id);
};
document.addEventListener('keydown',e=>{
  if(active==='walk' && e.code==='KeyE' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey &&
    !e.target.matches('input,select,textarea') && !$('yardAction').hidden)$('yardAction').click();
});
function render(){
  if(active==='walk'){
    const item=nearbyDoor(site,camera.position);
    $('yardAction').hidden=!item;
    if(item){
      const action=(yardMask&item.id?'Закрыть':'Открыть')+([2,128].includes(item.id)?' створки':' дверь')+(item.title?' · '+item.title:'');
      if($('yardAction').textContent!==action)$('yardAction').textContent=action;
    }
  }
  showGarden();
  drawGaps();
  if(active==='housePlan'){
    camera.updateMatrixWorld();
    $('houseLabels').classList.toggle('compact',innerHeight*plan.zoom/(plan.top-plan.bottom)<32);
    for(const {el,center} of roomTags){
      const p=center.clone().project(camera);
      el.style.left=(p.x+1)*50+'%';
      el.style.top=(1-p.y)*50+'%';
    }
  }
  if(labels?.visible){
    const unitsPerPixel = camera===plan ? (plan.top-plan.bottom)/plan.zoom/innerHeight :
      2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.position.distanceTo(controls.target)/innerHeight;
    labels.children.forEach(el=>{
      if(el.userData.workshop){
        el.visible=$('studioVisible').checked;
        el.position.x=site.getObjectByName('Мастерская').position.x-layoutSpec(layout).room/2;
      }
      if(el.userData.bath)el.visible=$('bathVisible').checked;
      if(el.userData.carport)el.visible=$('carport').value!=='off';
      if(el.userData.estimated)el.visible=$("assumptions").checked && (el.isSprite || camera===plan);
      if(!el.isSprite)return;
      const scale=T.MathUtils.clamp(1.56/unitsPerPixel,18,32)*unitsPerPixel;
      el.scale.set(scale*5.12,scale,1);
    });
  }
  if(!$('bathLabels').hidden){
    camera.updateMatrixWorld();
    const unit=site.getObjectByName('Баня');
    const small=innerHeight*plan.zoom/(plan.top-plan.bottom)<65;
    bathTags.forEach(({el,name,center},i)=>{
      const p=unit.localToWorld(center.clone()).project(camera);
      el.style.left=(p.x+1)*50+'%';
      el.style.top=(1-p.y)*50+'%';
      el.textContent=small && i<5?String(i+1):name;
    });
  }
  const angle = camera === plan ? (-plan.up.x*Math.PI/2) : controls.getAzimuthalAngle();
  compass.style.transform='rotate('+(angle-Math.asin(.25))+'rad)';
  renderer.render(scene,camera);
}
function refresh(){
  if(active==='walk')controls.rebuild();
  renderer.shadowMap.needsUpdate=true;
  render();
  saveCamera();
}
let previousView;
function leaveWalk(){
  if(active!=='walk')return;
  toggle(false);
  const mode=previousView?.mode||'overview';
  view(mode,previousView);
  $('shopPanel').hidden=!['workshop','interior'].includes(mode);
  $('bathPanel').hidden=!bathModes.includes(mode);
  showPitch(['carport','parking'].includes(mode));
  previousView=null;
}
$('walkExit').onclick=leaveWalk;
$('walkToggle').onclick=()=>{
  if(active==='walk')return leaveWalk();
  saveCamera();
  previousView=readView();
  toggle(false);showPitch(false);
  $('shopPanel').hidden=$('bathPanel').hidden=true;
  view('walk');
};
function view(mode,saved){
  active=mode;
  const onFoot=mode==='walk';
  document.body.classList.toggle('walking',onFoot);
  $('walkHUD').hidden=!onFoot;
  $('walkToggle').setAttribute('aria-pressed',onFoot);
  $('walkToggle').setAttribute('aria-label',onFoot?'Выйти из прогулки':'Прогулка');
  $('walkToggle').querySelector('span').textContent=onFoot?'Выйти':'Прогулка';
  $('walkToggle').title=onFoot?'Выйти из прогулки (Esc)':'Прогулка от первого лица';
  showCarport();
  labels.visible=!onFoot && mode!=='parking' && $('dimensions').checked;
  $('parkPlan').setAttribute('aria-pressed',mode==='parking');
  showHouse();
  $('terracePanel').hidden=mode!=='terrace' && mode!=='table';
  $('atTable').textContent=mode==='table'?'Со двора':'К столу';
  const isStudio=mode==='workshop'||mode==='interior';
  showStudio();
  showBath();
  showBBQ();
  const bbqPlan=mode==='bbqPlan';
  const floorPlan=mode==='bathPlan';
  const housePlan=mode==='housePlan', landscape=innerWidth>=innerHeight;
  const upX=floorPlan?1:housePlan && landscape?-1:0;
  plan.up.set(upX,0,upX?0:-1);
  plan.clearViewOffset();
  perspective.clearViewOffset();
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,onFoot?1.15:1.6));
  renderer.setSize(w,h);
  controls?.dispose();
  if(onFoot){
    camera=perspective;
    camera.aspect=w/h;
    camera.fov=w<h?84:70;
    camera.zoom=1;
    camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate=true;
    controls=walking({site,layout,camera,canvas:renderer.domElement,saved,render,save:saveCamera,exit:leaveWalk});
    controls.start();
    saveCamera();
    return;
  }
  renderer.shadowMap.needsUpdate=true;
  camera= mode==='parking'||mode==='walkPlan'||mode==='plan'||floorPlan||bbqPlan||housePlan ? plan : perspective;
  controls=new OrbitControls(camera,renderer.domElement);
  controls.minDistance=1;
  controls.maxDistance=Math.max(160,105*h/w);
  controls.maxPolarAngle=camera===plan ? Math.PI/2 : Math.PI/2-.012;
  const center=vector(15.25,0,16.4);
  const target = controls.target;
  target.copy(center);
  const usableWidth=Math.max(.65,(w-(w<700?36:170))/w);
  const usableHeight=Math.max(.48,(h-(h<540?108:185))/h);
  const narrow=w<=820 || h<=540;
  const available=narrow?w*.91:w-385;
  const bathCenter=site.getObjectByName('Баня').position.clone().add(vector(-2.5,0,bathLayouts[choice].length/2-1.10));
  if(camera===plan){
    const margin=housePlan && !narrow && w>1130?210:0;
    const inset=margin?85:h<540?86:160;
    const scale=mode==='walkPlan'?Math.min(w/10.8,Math.max(h*.58,h-178)/14.9):mode==='parking'?Math.min((w-(narrow?16:345))/10.8,Math.max(h*.31,h-(narrow?485:175))/8.35):housePlan?Math.min((w-margin-(narrow?26:92))/(landscape?14.9:12.9),Math.max(h*.42,h-inset-(h<540?65:105))/(landscape?12.4:15)):
      bbqPlan?Math.min((w-(narrow?15:180))/19.5,Math.max(h*.4,h-(narrow?195:165))/14):floorPlan?Math.min(available/9.85,Math.max(h*.36,h-(narrow?440:246))/6.22):
      Math.min(w*usableWidth/35,h*usableHeight/37);
    if(mode==='parking'){
      center.copy(site.getObjectByName('Навес').position);
      center.x+=1;
      target.copy(center);
      plan.setViewOffset(w,h,narrow?0:-144,narrow?-Math.min(149,h*.17):10,w,h);
    }
    if(housePlan){
      center.set(settings.houseX+1.94,0,settings.houseZ);
      target.copy(center);
      plan.setViewOffset(w,h,-margin/2,(105-inset)/2,w,h);
    }
    if(bbqPlan){
      center.set(13.45,0,23.75);
      target.copy(center);
      plan.setViewOffset(w,h,narrow?0:-35,narrow?0:10,w,h);
    }
    if(floorPlan){
      center.copy(bathCenter);
      center.x-=.44;
      target.copy(center);
      plan.setViewOffset(w,h,narrow?0:-108,narrow && h>540?136:0,w,h);
    }
    Object.assign(plan,{left:-w/scale/2,right:w/scale/2,top:h/scale/2,bottom:-h/scale/2,zoom:1});
    plan.position.copy(center).y=60;
    controls.enableRotate=false;
    controls.mouseButtons.LEFT=T.MOUSE.PAN;
    controls.touches.ONE=T.TOUCH.PAN;
    controls.minZoom=.42;
    controls.maxZoom=16;
  } else {
    perspective.aspect=w/h;
    perspective.fov=mode==='terrace'?56:mode==='carport'?59:32;
    if(isStudio){
      const interior=mode==='interior';
      const studio=site.getObjectByName('Мастерская');
      const studioWidth=narrow?w*.92:w-360;
      perspective.fov=45;
      perspective.setViewOffset(w,h,narrow?0:-112,narrow && h>540?112:0,w,h);
      target.copy(studio.position).add(vector(interior?-4.55:-4.38,interior?.74:1.5,-2.46));
      const direction=interior?vector(-.12,1,-.73):vector(-.48,narrow?.56:.37,-1);
      const distance=interior?Math.max(11.25,13.4*h/studioWidth):Math.max(12,16.9*h/studioWidth);
      camera.position.copy(target).addScaledVector(direction.normalize(),distance);
    }else if(mode==='bath'||mode==='bathInside'){
      const inside=mode==='bathInside';
      perspective.fov=42;
      perspective.setViewOffset(w,h,narrow?0:-108,narrow && h>540?136:0,w,h);
      target.copy(bathCenter).add(vector(-.36,inside?.26:1.28,0));
      const direction=inside?vector(-.62,1,-.105):vector(-1,.58,-.54);
      const distance=inside?Math.max(13.45,14.4*h/available):Math.max(16.65,16.3*h/available);
      camera.position.copy(target).addScaledVector(direction.normalize(),distance);
    }else if(mode==='bbq'){
      perspective.fov=39;
      target.set(14.86,.52,23.5);
      const direction=vector(.23,1,.75);
      camera.position.copy(target).addScaledVector(direction.normalize(),Math.max(20.5,23*h/w));
    }else if(mode==='overview'){
      const direction=vector(.87,1,.6).normalize();
      const right=vector(0,1,0).cross(direction).normalize();
      const up=direction.clone().cross(right);
      const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));
      let distance=0;
      const corners=[];
      for(const x of [0,30.5]) for(const z of [0,32.8]) for(const y of [0,1.7]){
        const v=vector(x,y,z).sub(target);
        corners.push(v);
        distance=Math.max(distance,v.dot(direction)+Math.max(
          Math.abs(v.dot(right))/(usableWidth*w/h),Math.abs(v.dot(up))/usableHeight)/tan);
      }
      // Center the projected footprint, including perspective foreshortening.
      const heights=corners.map(v=>v.dot(up)/(distance-v.dot(direction)));
      const shift=(Math.max(...heights)+Math.min(...heights))/2;
      target.addScaledVector(up,distance*shift);
      camera.position.copy(target).addScaledVector(direction,distance);
    }else if(mode==='carport'){
      const center=site.getObjectByName('Навес').position;
      target.copy(center).add(new T.Vector3(-.35,1.65,0));
      // For a portrait viewport, pull back on the street side to avoid the house.
      const outside=w/h<1.42;
      const direction=outside?vector(1,.32,-.4):vector(-1,.14,-.48);
      camera.position.copy(target).addScaledVector(direction,outside?Math.max(10,12*h/w):8.45);
    }else if(mode==='table'){
      perspective.fov=Math.min(94,Math.max(58,T.MathUtils.radToDeg(2*Math.atan(.48*h/w))));
      target.set(settings.houseX+5.53,1.46,settings.houseZ+4.32);
      camera.position.set(settings.houseX+5.60,w<h?3.09:2.50,settings.houseZ+1.12);
    }else if(mode==='houseInside'){
      perspective.fov=38;
      target.set(settings.houseX+1.54,1.14,settings.houseZ);
      const dir=landscape?vector(.50,1,.12):vector(.11,1,.42);
      const distance=landscape?Math.max(27.5,32*h/w):Math.max(31,22*h/w);
      camera.position.copy(target).addScaledVector(dir.normalize(),distance);
    }else if(mode==='house'){
      target.set(settings.houseX+1,1.35,settings.houseZ+.5);
      camera.position.copy(target).addScaledVector(vector(1,.60,.63).normalize(),
        Math.max(23.5/usableHeight,42/(w/h*usableWidth)));
    }else{
      target.set(settings.houseX+4,2.04,settings.houseZ+3.45);
      camera.position.set(target.x+Math.max(9.2,3+5.75*h/w),1.91,target.z+1.9);
    }
  }
  if(saved){
    camera.position.fromArray(saved.position);
    target.fromArray(saved.target);
    camera.zoom=saved.zoom;
  }
  camera.updateProjectionMatrix();
  controls.update();
  controls.addEventListener('change',()=>{
    render();
    clearTimeout(saveTimer);
    saveTimer=setTimeout(saveCamera,120);
  });
  controls.addEventListener('end',saveCamera);
  saveCamera();
  const current=mode==='walkPlan'?'plan':mode==='parking'?'carport':houseModes.includes(mode)?'house':bbqModes.includes(mode)?'bbq':bathModes.includes(mode)?'bath':mode==='interior'?'workshop':mode==='table'?'terrace':mode;
  document.querySelectorAll('[data-view]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.view===current));
  $('guide').textContent=camera===plan?'Тяните мышью для сдвига · Колесо для масштаба':'Тяните мышью для поворота · Правая кнопка для сдвига · Колесо для масштаба';
  render();
}
for(const id of ['dimensions','assumptions']){
  const layer=site.getObjectByName(id);
  if(!layer){$(id).parentElement.remove();continue}
  layer.visible=$(id).checked;
  $(id).onchange=()=>{site.getObjectByName(id).visible=$(id).checked && !(id==='dimensions' && active==='walk');refresh()};
}
function showCarport(){
  const canopy=site.getObjectByName('Навес');
  const cut=['parking','walkPlan'].includes(active);
  if(canopy.userData.cut!==cut)renderer.shadowMap.needsUpdate=true;
  canopy.userData.cut=cut;
  canopy.visible=$('carport').value!=='off';
  if(!canopy.visible)showPitch(false);
  for(const part of canopy.children)part.visible=cut?part.name==='Стойки и продольные балки':part.name!=='Кровля навеса'||$('carport').value==='full';
}
function parkingTab(on){
  $('parkControls').hidden=$('exitPark').hidden=!on;
  $('roofControls').hidden=on;
  $('parkTab').setAttribute('aria-pressed',on);
  $('roofTab').setAttribute('aria-pressed',!on);
}
const pressed=id=>$(id).getAttribute('aria-pressed')==='true';
function parkingState(){
  return [$('cars').value,$('gap').value,$('doors').value,+pressed('trunks'),+pressed('leaves'),$('degreesOpen').value].join(',');
}
function updateParking(){
  const count=+$('cars').value, gap=+$('gap').value;
  const degrees=+$('degreesOpen').value, doors=+$('doors').value;
  $('openAngle').hidden=!count||!doors;
  $('angleText').textContent=degrees+'°';
  const {margin,ramp,path,between,outside}=setParking(site,count,gap/100,+$('doors').value,pressed('trunks'),pressed('leaves'),degrees);
  $('spacing').hidden=count!==2;
  $('trunks').disabled=$('doors').disabled=!count;
  $('gapText').textContent=gap+' см';
  const cm=Math.round(margin*100);
  const warning=count===2 && doors && between>gap/100
    ?' Между машинами не хватает места для дверей.'
    :count && doors && outside>margin?' Открытая дверь выходит за границу парковочной полосы.':'';
  $('clearance').textContent='От дорожки до пандуса '+(ramp-path).toFixed(2).replace('.',',')+' м.'+(count?' По бокам по '+cm+' см.':'')+warning;
  $('clearance').classList.toggle('warn',!!warning||cm<0);
}
function restoreParking(data){
  const values=/^[012],(20|25|30|35|40|45|50|55|60|65|70|75|80|85),[0123],[01],[01](,(5|[1-7][05]))?$/.test(data)?data.split(','):['0','45','0','0','0'];
  $('degreesOpen').value=values[5]||'60';
  [$('cars').value,$('gap').value,$('doors').value]=values;
  ['trunks','leaves'].forEach((id,i)=>$(id).setAttribute('aria-pressed',values[i+3]==='1'));
  updateParking();
}
function parkView(mode){
  parkingTab(true);
  $('assumptions').checked=site.getObjectByName('assumptions').visible=true;
  updateParking();
  renderer.shadowMap.needsUpdate=true;
  view(mode);
}
$('parkTab').onclick=()=>{
  if(!$('parkControls').hidden)return;
  if($('cars').value==='0')$('cars').value='2';
  parkView('parking');
};
$('roofTab').onclick=()=>{parkingTab(false);view('carport')};
$('exitPark').onclick=()=>showPitch(false);
$('parkPlan').onclick=()=>parkView('parking');
$('park3d').onclick=()=>parkView('carport');
$('parkStreet').onclick=()=>{
  parkView('carport');
  const c=site.getObjectByName('Навес').position;
  controls.target.copy(c).y=1.2;
  camera.position.copy(c).add(vector(Math.max(8,7*innerHeight/innerWidth),2.6,.15));
  controls.update();refresh();
};
for(const id of ['cars','gap','doors','degreesOpen'])$(id).oninput=()=>{updateParking();refresh()};
for(const id of ['trunks','leaves'])$(id).onclick=()=>{
  $(id).setAttribute('aria-pressed',!pressed(id));
  updateParking();refresh();
};
function disposeGroup(group){
  group.traverse(o=>{o.geometry?.dispose();if(o.isSprite)o.material?.map?.dispose();o.material?.dispose()});
}
function updateCarport(){
  const old=site.getObjectByName('Навес');
  const next=carport(settings.carport,slope());
  next.position.copy(old.position);
  site.remove(old);
  disposeGroup(old);
  site.add(next);
  showCarport();
  renderer.shadowMap.needsUpdate=true;
}
let pitchFrame;
bindPitch(()=>{
  cancelAnimationFrame(pitchFrame);
  pitchFrame=requestAnimationFrame(()=>{
    updateCarport();
    render();
  });
},saveCamera);
function showStudio(){
  const studio=site.getObjectByName('Мастерская');
  studio.visible=$('studioVisible').checked;
  showOrchard();
  site.getObjectByName('Бочки у крана').visible=!studio.visible;
  $('wellConflict').hidden=!verandaOverlap(studio,layoutSpec(layout),settings.irrigation.lid);
  studio.getObjectByName('Крыша и съёмные стены').visible=active!=='interior';
  studio.getObjectByName('Открытая дверь в разрезе').visible=active==='interior';
  $('inside').setAttribute('aria-pressed',active==='interior');
  $('outside').setAttribute('aria-pressed',active!=='interior');
  const {size,side,room,width,split}=layoutSpec(layout);
  for(const button of document.querySelectorAll('[data-size]'))
    button.setAttribute('aria-pressed',button.dataset.size===size);
  for(const button of document.querySelectorAll('[data-side]'))
    button.setAttribute('aria-pressed',button.dataset.side===side);
  const dims=(a,b)=>a.toFixed(1).replace('.',',')+' × '+b.toFixed(1).replace('.',',')+' м';
  $('moveTable').hidden=room!==8 || active!=='interior';
  parkTable(studio,side==='front',pressed('moveTable'));
  $('moveTable').textContent=pressed('moveTable')?'Вернуть сборочный стол':'Освободить вход';
  $('benchSize').textContent=dims(split-.15,width-.2);
  $('artSize').textContent=dims(room-split-.15,width-.2);
  $('frontSize').textContent='1,5 × '+room+' м';
  $('endSize').textContent='2 × '+width+' м';
  renderer.shadowMap.needsUpdate=true;
}
function changeStudio(next){
  if(layout===next)return;
  const old=site.getObjectByName('Мастерская');
  const studio=workshop(settings.workshop,next);
  studio.position.copy(old.position);
  studio.rotation.copy(old.rotation);
  site.remove(old);
  disposeGroup(old);
  site.add(studio);
  layout=next;
  setYardDoors(site,yardMask);
  updateGarden();
  showBBQ();
  showStudio();
  lighting();
}
function bathView(mode){
  $('bathVisible').checked=true;
  $('dimensions').checked=labels.visible=false;
  showPitch(false);
  $('shopPanel').hidden=true;
  $('bathPanel').hidden=false;
  view(mode);
}
$('tubVisible').onchange=()=>{
  showBath();
  refresh();
};
$('tubView').onclick=()=>{
  $('tubVisible').checked=true;
  bathView('bath');
  const tub=site.getObjectByName('Купель').position;
  controls.target.copy(tub).add(vector(1.34,.88,.14));
  camera.position.copy(controls.target).addScaledVector(vector(-.44,.68,1),Math.max(6,7*innerHeight/innerWidth));
  controls.update();refresh();
};
$('closeBath').onclick=()=>{$('bathPanel').hidden=true};
$('bathVisible').onchange=()=>{
  if(!$('bathVisible').checked && bathModes.includes(active))view('overview');
  else {showBath();refresh()}
};
for(const btn of document.querySelectorAll('[data-bath]'))btn.onclick=()=>bathView(btn.dataset.bath);
function studioView(mode){
  $('bathPanel').hidden=true;
  $('studioVisible').checked=true;
  $('dimensions').checked=labels.visible=false;
  showPitch(false);
  $('shopPanel').hidden=false;
  view(mode);
}
$('closeShop').onclick=()=>{$('shopPanel').hidden=true};
$('moveTable').onclick=()=>{
  $('moveTable').setAttribute('aria-pressed',!pressed('moveTable'));
  showStudio();refresh();
};
$('inside').onclick=()=>studioView('interior');
$('outside').onclick=()=>studioView('workshop');
$('studioVisible').onchange=()=>{showStudio();refresh()};
for(const button of document.querySelectorAll('[data-size],[data-side]')){
  button.onclick=()=>{
    const {size,side}=layoutSpec(layout);
    changeStudio((button.dataset.size||size)+'-'+(button.dataset.side||side));
    refresh();
  };
}
bindPicking(renderer.domElement,()=>site,()=>camera,(name,hit)=>{
  for(let node=hit.object;node;node=node.parent){
    if(node.userData.yardDoor)return toggleYardDoor(node.userData.yardDoor);
  }
  if(name==='Жилой дом' && ['housePlan','houseInside','walk'].includes(active)){
    const id=doorAt(site.getObjectByName(name),hit,active==='housePlan');
    if(id!==undefined){
      if(id==='Д-2')setDoor(!doorOpen);
      else if(closedRooms.has(id))closedRooms.delete(id);
      else closedRooms.add(id);
      showHouse();
      refresh();
      return;
    }
  }
  if(active==='walk')return;
  if(name==='Барбекю' && !bbqModes.includes(active))return bbqView('bbq');
  if(['Баня','Мастерская','Навес'].includes(name))$('housePanel').hidden=true;
  $('bathPanel').hidden=name!=='Баня';
  if(name==='Баня'){showPitch(false);$('shopPanel').hidden=true}
  if(name==='Мастерская'){showPitch(false);$('shopPanel').hidden=false}
  if(name==='Навес'){$('shopPanel').hidden=true;showPitch(true)}
});
$('carport').onchange=()=>{showCarport();refresh()};
$('shadow').onchange=()=>{sun.castShadow=active!=='housePlan' && $('shadow').checked;refresh()};
$('plants').onchange=$('textures').onchange=()=>{lighting();refresh()};
function lighting(){
  site.getObjectByName('Озеленение и подсветка').visible=$('plants').checked;
  finishes(site,$('textures').checked);
  const evening=$('evening').checked;
  document.body.classList.toggle('evening',evening);
  sky.color.setHex(evening?0x9abbee:0xfffcf4);
  sky.groundColor.setHex(evening?0x8392b9:0xc0cfdd);
  sky.intensity=evening?.47:1.87;
  sun.intensity=evening?.22:2.25;
  sun.color.setHex(evening?0xc2dcff:0xfff1dc);
  site.traverse(o=>{
    if(o.userData.exterior)o.visible=evening;
    if(o.userData.bulb)o.material.emissiveIntensity=evening?3:0;
  });
}
$('evening').onchange=()=>{lighting();refresh()};
for(const button of document.querySelectorAll('[data-walk]')){
  button.onclick=()=>{
    const [x,z]=button.dataset.walk==='sheds'?[24.75,22.17]:[4.9,25.55];
    $('paths').checked=$('assumptions').checked=site.getObjectByName('assumptions').visible=true;
    $('dimensions').checked=$('services').checked=false;
    showPitch(false);
    $('shopPanel').hidden=$('bathPanel').hidden=true;
    toggle(false);
    renderer.shadowMap.needsUpdate=true;
    view('walkPlan',{position:[x,60,z],target:[x,0,z],zoom:1});
  };
}
const photoViews={
  porch:[[17.62,2.36,12.85],[27,-.55,14.18]],
  ramp:[[26.85,1.58,12.888],[27,1.4,18.888]],
  long:[[20.4,1.63,21.9],[27,1.36,26.78]],
  ends:[[35.3,5.6,33.3],[27.5,1.3,23.6]],
  yard:[[24.55,1.55,15.92],[17.22,2.25,14.55]],
  garden:[[19.73,1.62,21.38],[4,.45,25.9]]
};
document.querySelectorAll('[data-photo]').forEach(button=>button.onclick=()=>{
  showPitch(false);
  $('shopPanel').hidden=true;
  const [position,target]=photoViews[button.dataset.photo];
  $('dimensions').checked=labels.visible=false;
  $('assumptions').checked=site.getObjectByName('assumptions').visible=true;
  renderer.shadowMap.needsUpdate=true;
  view('terrace',{position,target,zoom:1});
  toggle(false);
});
function toggle(open){
  if(open){showPitch(false);$('shopPanel').hidden=$('bathPanel').hidden=true}
  $('layers').hidden=!open;
  $('options').setAttribute('aria-expanded',open);
}
$('options').onclick=()=>toggle($('layers').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#options,#layers'))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle(false);showPitch(false);$('shopPanel').hidden=$('bathPanel').hidden=true}});
document.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>{
  if(el.dataset.view==='bbq')return bbqView('bbq');
  if(el.dataset.view==='bath')return bathView('bath');
  $('bathPanel').hidden=true;
  if(el.dataset.view==='workshop')return studioView('workshop');
  $('shopPanel').hidden=true;
  if(el.dataset.view==='carport' && $('carport').value==='off'){
    $('carport').value='full';
    showCarport();
    renderer.shadowMap.needsUpdate=true;
  }
  parkingTab(false);
  showPitch(el.dataset.view==='carport');
  view(el.dataset.view);
});
$('reset').onclick=()=>{showPitch(false);$('shopPanel').hidden=$('bathPanel').hidden=true;view('overview')};
function zoom(factor){
  if(camera===plan){
    plan.zoom=T.MathUtils.clamp(plan.zoom*factor,controls.minZoom,controls.maxZoom);
    plan.updateProjectionMatrix();
  } else camera.position.sub(controls.target).divideScalar(factor).add(controls.target);
  controls.update();
  render();
  saveCamera();
}
$('closer').onclick=()=>zoom(1.25);
$('further').onclick=()=>zoom(.8);
$('export').onclick=async()=>{
  clearTimeout(toastTimer);
  $('export').disabled=true;
  message.textContent='Подготовка GLB…';
  message.hidden=false;
  try{
    const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
    const copy=site.clone();
    copy.getObjectByName('Схема сетей')?.removeFromParent();
    copy.getObjectByName('dimensions')?.removeFromParent();
    copy.getObjectByName('Обозначения на плане дома')?.removeFromParent();
    const data=await new GLTFExporter().parseAsync(copy,{binary:true,onlyVisible:true});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));
    link.download='home-3d.glb';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    message.hidden=true;
  }catch(error){
    console.error(error);
    message.textContent='Не удалось сохранить GLB';
    setTimeout(()=>{message.hidden=true},4000);
  }finally{$('export').disabled=false}
};
// Legacy four-bit links show the proposed roof. Bits 4–5 store its display mode.
const canopyModes=['full','frame','off'];
const layerIds=['dimensions','assumptions','shadow','evening'];
let saveTimer, toastTimer;
function saveCamera(){
  clearTimeout(saveTimer);
  const flags=layerIds.reduce((bits,id,i)=>bits|($(id).checked<<i),canopyModes.indexOf($('carport').value)<<4);
  return saveView(encodeView(active,camera,controls.target,flags,pitch(),layout+($('studioVisible').checked?'':'-off'),!$('bathVisible').checked,choice,$('bbqVisible').checked?'full':'off',doorOpen,[...closedRooms])+($('tubVisible').checked?'':'&tub=off')+($('terraceProject').checked?'':'&terrace=bare')+($('paths').checked?'':'&paths=off')+($('services').checked?'&nets=on':'')+($('orchard').checked?'':'&orchard=off')+($('plants').checked?'':'&plants=off')+($('textures').checked?'':'&textures=off')+(yardMask?'&yard='+yardMask:'')+'&park='+parkingState()+(pressed('moveTable')?'&table=side':''));
}
function restoreCamera(){
  previousView=null;
  clearTimeout(saveTimer);
  const saved=readView();
  setDoor(saved?.doorOpen??true);
  closedRooms=new Set(saved?.closedRooms.filter(id=>roomDoorIds.includes(id)));
  showPitch(false);
  const savedLayout=saved?.shop?.replace(/-off$/,'');
  $('studioVisible').checked=!saved?.shop?.endsWith('-off');
  const [size,side]=(savedLayout||'').split('-');
  changeStudio(Object.hasOwn(sizes,size) && ['front','end'].includes(side)?size+'-'+side:defaultLayout);
  $('shopPanel').hidden=!$('studioVisible').checked || !['workshop','interior'].includes(saved?.mode);
  $('bbqVisible').checked=['open','full'].includes(saved?.bbq)||bbqModes.includes(saved?.mode);
  $('orchard').checked=!saved?.hideOrchard;
  $('plants').checked=!saved?.hidePlants;
  $('textures').checked=!saved?.plain;
  $('terraceProject').checked=!saved?.bareTerrace;
  $('paths').checked=!saved?.hidePaths;
  $('services').checked=!!saved?.nets;
  $('tubVisible').checked=!saved?.hideTub;
  $('bathVisible').checked=!saved?.hideBath;
  changeBath(Object.hasOwn(bathLayouts,saved?.choice)?saved.choice:defaultBath);
  $('bathPanel').hidden=saved?.hideBath||!bathModes.includes(saved?.mode);
  const previous=pitch();
  setPitch(saved?.pitch);
  if(pitch()!==previous)updateCarport();
  $('carport').value=canopyModes[(saved?.layers??0)>>4];
  showCarport();
  if(saved){
    layerIds.forEach((id,i)=>{$(id).checked=!!(saved.layers&(1<<i))});
    for(const id of layerIds.slice(0,2))site.getObjectByName(id).visible=$(id).checked;
    sun.castShadow=$('shadow').checked;
  }
  lighting();
  renderer.shadowMap.needsUpdate=true;
  $('moveTable').setAttribute('aria-pressed',!!saved?.table);
  yardMask=saved?.yard||0;
  setYardDoors(site,yardMask);
  restoreParking(saved?.parking);
  parkingTab(saved?.mode==='parking');
  view(saved?.mode || 'overview',saved);
  showPitch(saved?.mode==='parking');
}
$('copyView').onclick=async()=>{
  const url=saveCamera();
  try{
    await navigator.clipboard.writeText(url);
  }catch{
    const field=document.createElement('textarea');
    field.value=url;
    document.body.append(field);
    field.select();
    let ok=false;
    try{ok=document.execCommand('copy')}catch{}
    field.remove();
    if(!ok){window.prompt('Скопируйте ссылку на ракурс',url);return}
  }
  clearTimeout(toastTimer);
  message.textContent='Ссылка на ракурс скопирована';
  message.hidden=false;
  toastTimer=setTimeout(()=>{message.hidden=true},2000);
};
window.addEventListener('resize',()=>view(active,{
  position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom
}));
window.addEventListener('hashchange',restoreCamera);
window.addEventListener('pagehide',saveCamera);
restoreCamera();
message.hidden=true;
function invalid(data){
 const [p,pw]=data.pedestrian,[v,vw]=data.vehicle,[n,nw]=data.neighbour;
 if(p<.5||v<.5||Math.max(p+pw,v+vw)>32.25||n+nw/2-settings.pathWidth/2<settings.houseX+7+settings.terraceApron||n+nw>30)
   return 'Оставьте от углов хотя бы 0,5 м. Дорожка к соседям должна проходить за краем мощения террасы.';
 if(pw<.8||nw<.8||pw>2||nw>2||vw<2||vw>8)return 'Ширина калиток от 0,8 до 2 м, ворот от 2 до 8 м.';
 const gap=Math.max(v-p-pw,p-v-vw);
 if(Math.abs(gap-postWidth)>1e-6 && gap<2*postWidth-1e-6)return 'Для общего столба оставьте 0,065 м, для отдельных от 0,13 м.';
 return '';
}
function rebuild(){
 scene.remove(site);
 disposeGroup(site);
 site=buildSite(slope(),layout,choice);scene.add(site);
 setDoor(doorOpen);
 labels=site.getObjectByName('dimensions');
 setYardDoors(site,yardMask);
 updateParking();
 labels.visible=$('dimensions').checked=$('assumptions').checked=true;
 showCarport();
 lighting();
 renderer.shadowMap.needsUpdate=true;
 view('plan');toggle(false);
}
for(const key of keys){
 for(const title of ['Отступ','Ширина']){
  const input=document.createElement('input');
  input.type='number';input.required=true;input.step='.001';
  input.setAttribute('aria-label',$(key).textContent+' • '+title);$(key).append(input);
 }
}
function fill(){
 for(const key of keys){
  const [a,b]=$(key).querySelectorAll('input'),[start,width]=settings[key];
  a.value=+(key==='neighbour'?30.5-start-width:start).toFixed(3);b.value=width;
 }
 $('warning').textContent='';
}
fill();
$('adjust').onsubmit=e=>{
 e.preventDefault();
 const data={};
 for(const k of keys){
  const [start,width]=Array.from($(k).querySelectorAll('input'),i=>i.valueAsNumber);
  data[k]=[k==='neighbour'?30.5-start-width:start,width];
 }
 const reason=invalid(data);
 if(reason){$('warning').textContent=reason;return}
 Object.assign(settings,data);
 try{localStorage.setItem(storageKey,JSON.stringify({...data,curbRevision:1,sharedPost:1}))}catch{}
 fill();rebuild();
};
$('defaults').onclick=()=>{
 for(const k of keys)settings[k]=initial[k];
 try{localStorage.removeItem(storageKey)}catch{}
 fill();rebuild();
};
