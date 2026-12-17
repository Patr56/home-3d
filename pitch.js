import {MathUtils, Raycaster, Vector2} from 'three'
import {settings} from './settings.js'

const panel=document.getElementById('pitchPanel')
const slider=document.getElementById('pitch')
const presets=panel.querySelectorAll('[data-pitch]')
const cabin=settings.cabins.find(c=>c.ramp)
const defaultSlope=cabin.rise/cabin.width
const defaultAngle=+MathUtils.radToDeg(Math.atan(defaultSlope)).toFixed(1)
document.getElementById('cabinPitch').dataset.pitch=defaultAngle

export function showPitch(open){
  panel.hidden=!open
}
export function pitch(){
  return slider.valueAsNumber
}
export function slope(){
  // Preserve the exact 10% grade when the displayed angle matches the cabin.
  return pitch()===defaultAngle ? defaultSlope : Math.tan(MathUtils.degToRad(pitch()))
}
export function setPitch(angle){
  slider.value=angle>=+slider.min && angle<=+slider.max ? angle : defaultAngle
  const degrees=slider.value.replace('.',',')+'°'
  document.getElementById('degrees').textContent=degrees
  slider.setAttribute('aria-valuetext',degrees)
  const halfSpan=settings.carport.width/2+settings.carport.overhang
  document.getElementById('rise').textContent=Math.round(halfSpan*slope()*100)+' см'
  document.getElementById('pitchLine').setAttribute('d','M2 21 L32 '+(21-30*slope())+' L62 21')
  for(const button of presets)button.setAttribute('aria-pressed',+button.dataset.pitch===pitch())
}

export function bindPitch(onInput,onSave){
  document.getElementById('closePitch').onclick=()=>showPitch(false)
  slider.oninput=()=>{setPitch(pitch());onInput()}
  slider.onchange=onSave
  for(const button of presets)button.onclick=()=>{
    setPitch(+button.dataset.pitch)
    onInput()
    onSave()
  }

}

export function bindPicking(canvas,getSite,getCamera,select){
  // OrbitControls also uses pointer capture. Ignore pans, rotations and pinches.
  let start
  canvas.addEventListener('pointerdown',e=>{
    start=e.isPrimary && e.button===0 ? e : null
  })
  canvas.addEventListener('pointercancel',()=>{start=null})
  canvas.addEventListener('pointermove',e=>{
    if(start && Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>5)start=null
  })
  canvas.addEventListener('pointerup',e=>{
    if(start?.pointerId!==e.pointerId)return
    start=null
    const site=getSite()
    const rect=canvas.getBoundingClientRect()
    const pointer=new Vector2((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height)
    const ray=new Raycaster()
    ray.setFromCamera(pointer,getCamera())
    const meshes=[]
    site.traverseVisible(obj=>{if(obj.isMesh)meshes.push(obj)})
    const intersection=ray.intersectObjects(meshes,false)[0]
    let hit=intersection?.object
    while(hit && hit.parent!==site)hit=hit.parent
    if(hit)select(hit.name,intersection)
  })
}
