import {beds} from './orchard.js'
import * as T from 'three'
import {bathLayouts} from './bath-layouts.js'
import {settings as s} from './settings.js'
import {houseDefaults as house} from './house.js'
import {layoutSpec,defaultLayout} from './workshop.js'
import survey from './survey.json' with {type:'json'}

export const eye=1.65
const radius=.19
const lane=s.houseZ+house.doorZ, stairLane=s.houseZ+house.stepZ
export const starts={
  gate:[survey.width-.95,lane,-1,0],
  steps:[s.houseX+9.6,stairLane,-1,0],
  terrace:[s.houseX+6.48,lane,1,0],
  home:[s.houseX+.2,s.houseZ+4.4,1,0],
  garden:[7.35,19.65,-.32,1],
  green1:[s.greenhouses.setback+s.greenhouses.length+1.455,s.greenhouses.startZ+s.greenhouses.width/2,-1,0],
  green2:[s.greenhouses.setback+s.greenhouses.length+1.455,s.greenhouses.startZ+s.greenhouses.width*1.5+s.greenhouses.gap,-1,0],
  workshop:[20.22,22.94,0,1],
  bath:[22.97,7.36,1,-.28],
  shed6:[25.55,26.787,1,0],
  shed5:[25.61,17.92,0,1],
  toilet:[s.toilet.setback+s.toilet.depth+1.56,survey.depth-s.toilet.sideSetback-s.toilet.width/2-.011,-1,0],
  compost:[s.compost.x+2.7,s.compost.z-.36,-1,.13]
}

// Slice visible geometry at torso and rail heights, then bucket the segments
// into metre cells. Low paths and treads do not block horizontal motion.
export function obstacles(site){
  site.updateMatrixWorld(true)
  const cells=new Map()
  function segment(x,z,u,v){
    const dx=u-x,dz=v-z, size=dx*dx+dz*dz
    if(size<1e-10)return
    const edge={x,z,dx,dz,size}
    for(let i=Math.floor(Math.min(x,u)-radius);i<=Math.max(x,u)+radius;i++)
      for(let j=Math.floor(Math.min(z,v)-radius);j<=Math.max(z,v)+radius;j++){
        const key=i*64+j
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(edge)
      }
  }
  if(site.getObjectByName('Существующие посадки')?.visible){
    for(const {x,z,length,width} of beds){
      for(const sign of [-1,1]){
        const u=x+sign*length/2,v=z+sign*width/2
        segment(x-length/2,v,x+length/2,v)
        segment(u,z-width/2,u,z+width/2)
      }
    }
  }
  // The toilet seat is below all three horizontal slices.
  if(site.getObjectByName('assumptions').visible){
    const tap=s.irrigation.tap
    segment(tap.x,tap.z,tap.x-.21,tap.z)
    // Leave the two aisles and the spaces at both ends of each island free.
    const gh=s.greenhouses,bed=gh.beds
    for(const id of [1,2]){
      const {x,z}=site.getObjectByName('Теплица '+id).position
      const a=gh.length/2-.10,b=gh.width/2-.10
      for(const sign of [-1,1]){
        segment(x-a,z+sign*(b-bed.side),x+a,z+sign*(b-bed.side))
        segment(x-a+bed.endGap,z+sign*bed.middle/2,x+a-bed.endGap,z+sign*bed.middle/2)
        const edge=x+sign*(a-bed.endGap)
        segment(edge,z-bed.middle/2,edge,z+bed.middle/2)
      }
    }
    const {x,z}=site.getObjectByName('Уличный туалет').position
    segment(x-.1,z-s.toilet.width/2,x-.1,z+s.toilet.width/2)
  }
  const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  site.traverseVisible(obj=>{
    if(!obj.isMesh || obj.userData.foliage || obj.userData.exterior)return
    const {index,attributes:{position}}=obj.geometry
    for(let i=0;i<(index||position).count;i+=3){
      for(let k=0;k<3;k++)points[k].fromBufferAttribute(position,index?index.getX(i+k):i+k).applyMatrix4(obj.matrixWorld)
      const [a,b,c]=points
      const low=Math.min(a.y,b.y,c.y),high=Math.max(a.y,b.y,c.y)
      if(high<.81 || low>=1.59)continue
      for(const h of [.81,1.385,1.59]){
        if(low>=h || high<h)continue
        let first=true,x,z
        for(let k=0;k<3;k++){
          const p=points[k],q=points[(k+1)%3]
          if((p.y<h)===(q.y<h))continue
          const t=(h-p.y)/(q.y-p.y)
          const u=p.x+t*(q.x-p.x),v=p.z+t*(q.z-p.z)
          if(first){x=u;z=v;first=false}
          else segment(x,z,u,v)
        }
      }
    }
  })
  return (x,z)=>{
    if(x<radius||z<radius||x>survey.width-radius||z>survey.depth-radius)return true
    const edges=cells.get(Math.floor(x)*64+Math.floor(z))
    return !!edges?.some(e=>{
      const a=x-e.x,b=z-e.z
      const t=T.MathUtils.clamp((a*e.dx+b*e.dz)/e.size,0,1)
      return (a-t*e.dx)**2+(b-t*e.dz)**2<radius**2
    })
  }
}

export function ground(x,z,site,layout=defaultLayout){
  const u=x-s.houseX,v=z-s.houseZ
  if(u>=-4 && u<=4 && Math.abs(v)<=7 || u>=4 && u<=5.7 && v>=-6.29 && v<=-3.29 ||
     u>=4 && u<=7 && v>=1 && v<=6)return house.floor
  if(u>7 && Math.abs(z-stairLane)<house.stepWidth/2){
    const tread=Math.floor((u-7)/house.stepDepth)
    if(tread<house.stairs)return house.floor-tread*(house.floor-.043)/house.stairs
  }
  const studio=site.getObjectByName('Мастерская')
  if(studio.visible){
    const {room,width,along,porch}=layoutSpec(layout)
    const a=studio.position.x-x,b=studio.position.z-z
    if(a>=0 && a<=room+(along?0:porch) && b>=0 && b<=width+(along?porch:0))return .30
  }
  const sauna=site.getObjectByName('Баня')
  if(sauna.visible){
    const a=z-sauna.position.z,b=sauna.position.x-x
    if(a>=0 && a<=bathLayouts[sauna.userData.layout].length && b>=0 && b<=5.04)return .30
    const end=sauna.userData.deckEnd
    if(a>=-2.2 && a<=end && b>=5.04 && b<=5.88 || a>=-2.2 && a<0 && b>=2.55 && b<5.04)return .30
    if(a>end && a<=end+.72 && b>=5.04 && b<=5.88)return a<end+.36?.30:.15
  }
  if(site.getObjectByName('assumptions').visible){
    const [shed,store]=s.cabins
    const front=survey.width-shed.setback-shed.width
    const end=survey.depth-shed.sideSetback
    const wall=end-shed.length-store.gap-store.width
    if(x>=front && x<=front+shed.width && z>=end-shed.length && z<=end)return .25
    if(x>=front-.38 && x<front && Math.abs(z-(end-shed.length/2+shed.doorX))<=.52)return .195
    if(z>=wall && z<=wall+store.width && x>=survey.width-store.setback-store.length && x<=survey.width-store.setback)return .25
    const wc=site.getObjectByName('Уличный туалет').position
    if(Math.abs(x-wc.x)<s.toilet.depth/2 && Math.abs(z-wc.z)<s.toilet.width/2)return .137
    const ramp=wall
    const mid=survey.width-store.setback-store.length/2-store.doorX
    if(Math.abs(x-mid)<=store.ramp.width/2 && z>=ramp-store.ramp.run && z<=ramp)
      return .25*(1-(ramp-z)/store.ramp.run)
  }
  return .03
}

export function advance(p,dx,dz,blocked){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055))
  for(let i=0;i<n;i++){
    if(!blocked(p.x+dx/n,p.z))p.x+=dx/n
    if(!blocked(p.x,p.z+dz/n))p.z+=dz/n
  }
}

export function walking({site,layout,camera,canvas,saved,render,save,exit}){
  const controller=new AbortController()
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:controller.signal})
  const target=new T.Vector3(),p=camera.position
  const keys=new Set()
  const move=new T.Vector2(), turn=new T.Vector2()
  const places=document.getElementById('walkPlace')
  let blocked=obstacles(site),yaw=0,pitch=0,look,frame=0,last=0,timer
  function draw(){
    pitch=T.MathUtils.clamp(pitch,-1.34,1.34)
    target.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(2).add(p)
    camera.lookAt(target)
    render()
    clearTimeout(timer)
    timer=setTimeout(save,140)
  }
  function place(id){
    let [x,z,dx,dz]=starts[id]||starts.gate
    const building=site.getObjectByName(id==='bath'?'Баня':'Мастерская')
    const entryId={bath:1024,art:256,workshop:128}[id]
    if(entryId && building.visible){
      const entry=building.userData.entries.find(e=>e.id===entryId)
      const door=building.localToWorld(new T.Vector3(entry.x,0,entry.z))
      const end=id==='workshop'&&!layoutSpec(layout).along
      dx=id==='bath'?1:end?1:0
      dz=dx?0:1
      x=door.x-dx*1.42;z=door.z-dz*1.42
    }
    p.set(x,eye+ground(x,z,site,layout),z)
    yaw=Math.atan2(dx,-dz)
    pitch=['compost','toilet','shed6','shed5','green1','green2','bath','art','workshop'].includes(id)?-.37:-.07
    places.value=''
    draw()
  }
  function tick(now){
    frame=0
    const dt=T.MathUtils.clamp((now-last)/1000,0,.4)
    last=now
    const key=k=>Number(keys.has(k))
    yaw+=(key('ArrowRight')-key('ArrowLeft')+turn.x*1.22)*dt*1.65
    pitch+=turn.y*dt*1.28
    const forward=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')+move.y
    const side=key('KeyD')-key('KeyA')+move.x
    const step=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?3.9:1.75)/Math.max(1,Math.hypot(side,forward))
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    if(forward||side)advance(p,(sin*forward+cos*side)*step,(sin*side-cos*forward)*step,blocked)
    const height=eye+ground(p.x,p.z,site,layout)
    p.y=T.MathUtils.damp(p.y,height,14,dt)
    draw()
    if(keys.size||move.lengthSq()||turn.lengthSq()||Math.abs(height-p.y)>.002)frame=requestAnimationFrame(tick)
  }
  function run(){
    if(frame)return
    last=performance.now()
    frame=requestAnimationFrame(tick)
  }
  const clearMove=bindStick('walkStick',move)
  const clearTurn=bindStick('lookStick',turn)
  listen(document.getElementById('walkLevel'),'click',()=>{clearTurn();pitch=0;draw()})
  function stop(){
    keys.clear()
    look=null
    clearMove();clearTurn()
    cancelAnimationFrame(frame)
    frame=0
  }
  listen(window,'blur',stop)
  listen(document,'visibilitychange',stop)
  listen(window,'keydown',e=>{
    if(e.code==='Escape'){exit();return}
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return
    if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code))return
    e.preventDefault()
    keys.add(e.code);run()
  })
  listen(window,'keyup',e=>{
    if(!keys.has(e.code))return
    if(frame && performance.now()-last>16){
      cancelAnimationFrame(frame)
      tick(performance.now())
    }
    keys.delete(e.code)
  })
  listen(places,'change',()=>{if(places.value)place(places.value);places.blur()})
  listen(canvas,'pointerdown',e=>{
    if(look||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    look=e
  })
  listen(canvas,'pointermove',e=>{
    if(look?.pointerId!==e.pointerId)return
    const gain=e.pointerType==='touch'?.006:.004
    yaw+=(e.clientX-look.clientX)*gain
    pitch-=(e.clientY-look.clientY)*gain
    look=e
    draw()
  })
  function releaseLook(e){
    if(look?.pointerId===e.pointerId)look=null
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,releaseLook)
  function bindStick(id,axis){
    const stick=document.getElementById(id),dot=stick.firstElementChild
    let pointer
    function reset(e){
      if(e && e.pointerId!==pointer)return
      pointer=undefined
      axis.set(0,0)
      dot.style.transform=''
    }
    function steer(e){
      if(pointer!==e.pointerId)return
      const r=stick.getBoundingClientRect()
      const x=e.clientX-r.left-r.width/2,y=r.top+r.height/2-e.clientY
      const radius=r.width*.32,distance=Math.hypot(x,y)
      const amount=Math.min(1,distance/radius)
      axis.set(x,y).normalize()
      dot.style.transform='translate('+axis.x*amount*radius+'px,'+(-axis.y*amount*radius)+'px)'
      // Let the thumb rest near the centre, then ramp up smoothly.
      const speed=Math.max(0,(amount-.12)/.88)
      axis.multiplyScalar(axis===turn?speed*speed:speed)
      run()
    }
    listen(stick,'pointerdown',e=>{
      if(pointer!==undefined||e.button!==0)return
      e.preventDefault()
      pointer=e.pointerId
      stick.setPointerCapture(pointer)
      steer(e)
    })
    listen(stick,'pointermove',steer)
    for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(stick,type,reset)
    listen(stick,'contextmenu',e=>e.preventDefault())
    return reset
  }
  return {
    target,getAzimuthalAngle:()=>-yaw,
    start(){
      places.value=''
      if(!saved || blocked(saved.position[0],saved.position[2]))return place('gate')
      p.fromArray(saved.position)
      p.y=eye+ground(p.x,p.z,site,layout)
      const d=target.fromArray(saved.target).sub(p)
      yaw=Math.atan2(d.x,-d.z)
      pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
      draw()
    },
    rebuild(){
      blocked=obstacles(site)
      if(!blocked(p.x,p.z))return run()
      // A swinging door can displace the visitor a short distance.
      for(let d=.05;d<1;d+=.05)for(let k=0;k<16;k++){
        const a=k*Math.PI/8,x=p.x+d*Math.cos(a),z=p.z+d*Math.sin(a)
        if(!blocked(x,z)){p.x=x;p.z=z;run();return}
      }
      place('gate')
    },
    dispose(){controller.abort();stop();clearTimeout(timer)}
  }
}
