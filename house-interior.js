import {glazingMaterial} from './glass.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Metres in house coordinates. Clear dimensions from technical plan, sheet 17.
// Numbering and handing follow the mirrored builder's plan. Room 7 has a bay.
export const rooms=[
  [[-3.835,-6.835,-.575,-3.465]],
  [[-3.835,-3.325,-.575,-.365]],
  [[-3.835,-.225,-.575,2.735]],
  [[-3.835,2.865,3.835,6.835]],
  [[-.435,-6.835,2.025,-4.625]],
  [[-.435,-4.515,1.225,2.865]],
  [[1.365,-4.515,2.165,-3.465],[2.165,-6.835,3.835,-3.465],[3.835,-6.115,5.335,-3.465]],
  [[1.365,-3.325,3.835,-1.375]],
  [[1.365,-1.235,3.835,.815]],
  [[1.365,.955,3.835,2.725]]
]
export const areas=rooms.map(rects=>rects.reduce((sum,[a,b,c,d])=>sum+(c-a)*(d-b),0))

// Door centre along wall, jamb carrying the hinge, and swing toward +/- X or Z.
export const roomDoorIds=[0,1,2,3,5,7,8,9,10] // 0 is the front door
const door=(id,center,hinge,swing,width=.85)=>({id,center,hinge,swing,width,low:0,high:2.06})
const windowGap=(center,width=1.4,low=.16,height=2.1,count=2)=>({center,width,low,high:low+height,count})
const small=u=>windowGap(u,.8,.76,1.5,1)
export const glazing={center:4.45,width:2,leaf:.82}
const {center,leaf}=glazing
// [wall normal, first face, second face, start, end, ...openings]
export const partitions=[
  ['x',-.575,-.435,-6.835,2.865,door(1,-3.98,1,-1),door(2,-2.76,-1,1),door(3,.34,-1,1)],
  ['z',-3.465,-3.325,-3.835,-.575],
  ['z',-.365,-.225,-3.835,-.575],
  ['z',2.735,2.865,-3.835,-.575],
  ['z',-4.625,-4.515,-.435,2.165,door(5,.49,1,1)],
  ['x',2.025,2.165,-6.835,-4.625],
  ['x',1.225,1.365,-4.515,2.865,door(7,-3.98,1,1),door(8,-2.58,-1,-1),door(10,1.52,-1,1)],
  ['z',-3.465,-3.325,1.365,3.835],
  ['z',-1.375,-1.235,1.365,3.835],
  ['z',.815,.955,1.365,3.835,door(9,3.245,1,-1)],
  ['z',2.725,2.865,1.365,3.835]
]
function perimeter(entryZ){
  return [
    ['x',-4,-3.835,-7,7,...[-1.85,1.27,4.79].map(c=>windowGap(c))],
    ['z',-7,-6.835,-3.835,4,windowGap(-2.29),small(.73)],
    ['z',6.835,7,-3.835,4,windowGap(0,1.8,.19,2,3)],
    ['x',3.835,4,-6.835,-6.115],
    ['z',-6.29,-6.115,4,5.7],
    ['x',5.335,5.7,-6.115,-3.465,windowGap(-4.79)],
    ['z',-3.465,-3.29,3.835,5.7],
    ['x',3.835,4,-3.29,6.835,small(-2.18),small(-.045),door('Вход',entryZ,-1,1,.88),
      {center,width:glazing.width,low:0,high:2.1,terrace:true}]
  ]
}

export function buildInterior(floor,entryZ,steel){
  const root=new T.Group()
  root.name='Помещения дома'
  root.position.y=floor
  const cut=1.18, height=2.70
  const plaster=0xf5efe4, casing=0xfaf6eb, ash=0xbb895b, dark=0x433a35, glass=0x648292
  const unit=new T.BoxGeometry()
  const materials=new Map()
  // Keep the upper walls and lintels removable for a readable horizontal section.
  function batch(parent,name,upper=false){
    const group=new T.Group(), parts=new Map()
    group.name=name
    if(upper)group.userData.aboveCut=true
    parent.add(group)
    function box(color,x,y,z,w,h,d){
      if(Math.min(w,h,d)<.00001)return
      if(!parts.has(color))parts.set(color,[])
      parts.get(color).push(unit.clone().scale(w,h,d).translate(x,y,z))
    }
    function finish(){
      for(const [color,pieces] of parts){
        if(!materials.has(color))materials.set(color,color===glass?glazingMaterial(.13):new T.MeshStandardMaterial({color,roughness:.78}))
        const mesh=new T.Mesh(mergeGeometries(pieces),materials.get(color))
        mesh.name=name+' • '+color.toString(16)
        mesh.castShadow=mesh.receiveShadow=color!==glass
        group.add(mesh)
      }
    }
    return {box,finish}
  }

  const deck=batch(root,'Пол дома')
  // Neutral provisional floor. Continuous under the doorways, including the bay.
  for(const [x0,x1,z0,z1] of [[-3.84,3.84,-6.84,6.84],[3.84,5.34,-6.12,-3.46]]){
    const n=Math.ceil((x1-x0)/.18), w=(x1-x0)/n
    const tones=[0xe4c49d,0xe1bf97,0xe8c9a5,0xe5c69f]
    for(let i=0;i<n;i++){
      for(let b=z0-((i*7)%11)*.19;b<z1;b+=2.2){
        const l=Math.max(z0,b),r=Math.min(z1,b+2.2)
        deck.box(tones[i%4],x0+(i+.5)*w,-.008,(l+r)/2,w-.002,.022,r-l-.002)
      }
    }
  }
  deck.finish()

  // Drafting marks only appear on the overhead view, never in the GLB.
  const marks=new T.Group()
  marks.name='Обозначения на плане дома'
  marks.visible=false
  marks.raycast=()=>false // annotations are not physical obstacles
  root.add(marks)
  const ink=batch(marks,'Сечение стен')
  const arcs=[]
  function swingArc(axis,v,u,hinge,swing,w){
    let prev
    for(let i=0;i<=24;i++){
      const t=i*Math.PI/48
      const along=u-hinge*w*Math.cos(t), across=v+swing*w*Math.sin(t)
      const point=axis==='x'?[across,2.24,along]:[along,2.24,across]
      if(prev)arcs.push(...prev,...point)
      prev=point
    }
  }
  swingArc('x',4.14,center-leaf/2,-1,1,leaf)
  const lower=batch(root,'Стены и перегородки')
  const upper=batch(root,'Верх стен и перемычки',true)
  for(const [axis,a,b,start,end,...holes] of [...partitions,...perimeter(entryZ)]){
    // u runs along the wall, v across it. Splitting boxes keeps the plan cut capped.
    function piece(color,l,r,bottom,top,v1=a,v2=b){
      function segment(layer,y0,y1){
        if(y1<=y0)return
        const u=(l+r)/2,v=(v1+v2)/2,y=(y0+y1)/2
        if(axis==='x')layer.box(color,v,y,u,v2-v1,y1-y0,r-l)
        else layer.box(color,u,y,v,r-l,y1-y0,v2-v1)
      }
      segment(lower,bottom,Math.min(top,cut))
      segment(upper,Math.max(bottom,cut),top)
    }
    function solid(l,r){
      piece(plaster,l,r,0,height)
      const u=(l+r)/2, v=(a+b)/2
      if(axis==='x')ink.box(0x374b48,v,cut+.003,u,b-a,.006,r-l)
      else ink.box(0x374b48,u,cut+.003,v,r-l,.006,b-a)
      // Skirtings on the interior faces only.
      if(a!==-4 && a!==-7 && a!==-6.29)piece(casing,l,r,.005,.083,a-.012,a)
      if(b!==4 && b!==7 && b!==5.7 && b!==-3.29)piece(casing,l,r,.005,.083,b,b+.012)
    }
    function pane(l,r,low,high,count){
      const v=(a+b)/2
      piece(casing,l,r,low,low+.055,v-.035,v+.035)
      piece(casing,l,r,high-.055,high,v-.035,v+.035)
      for(let i=0;i<=count;i++){
        const u=l+i*(r-l)/count
        piece(casing,Math.max(l,u-.032),Math.min(r,u+.032),low,high,v-.035,v+.035)
      }
      piece(glass,l,r,low+.05,high-.05,v-.009,v+.009)
      if(low>0)piece(casing,l,r,low-.027,low,a<0?a:a-.022,b>0?b:b+.022)
    }
    let from=start
    for(const hole of holes){
      const {id,center,width,hinge,swing,low,high}=hole
      const l=center-width/2,r=center+width/2
      solid(from,l)
      piece(plaster,l,r,0,low)
      piece(plaster,l,r,high,height)
      if(hole.terrace){
        pane(l,center-leaf/2,0,high,1)
        pane(center+leaf/2,r,0,high,1)
        piece(casing,center-leaf/2,center+leaf/2,2.04,high)
      }else if(!id){
        pane(l,r,low,high,hole.count)
      }else{
        const entry=id==='Вход', frame=entry?dark:casing
        for(const u of [l,r])piece(frame,u-.032,u+.032,0,high,a-.018,b+.018)
        piece(frame,l-.032,r+.032,high-.04,high+.026,a-.018,b+.018)
        const pivot=new T.Group()
        pivot.name=entry?'Входная дверь':'Дверь №'+id
        const u=center+hinge*(width/2-.035),v=entry?4.12:swing>0?b:a
        pivot.position.set(axis==='x'?v:u,0,axis==='x'?u:v)
        pivot.userData.openAngle=(axis==='x'?-1:1)*hinge*swing*Math.PI/2
        root.add(pivot)
        pivot.userData.doorId=entry?0:id
        const w=width-.07
        pivot.userData.closedTip=axis==='x'?[0,-hinge*w]:[-hinge*w,0]
        swingArc(axis,v,u,hinge,swing,w)
        function slab(layer,y0,y1){
          function part(color,along,across,span,depth,h0,h1){
            const x=-hinge*along, y=(h0+h1)/2
            if(axis==='x')layer.box(color,across,y,x,depth,h1-h0,span)
            else layer.box(color,x,y,across,span,h1-h0,depth)
          }
          part(entry?steel:ash,w/2,0,w,.04,y0,y1)
          for(const s of [-1,1]){
            part(entry?dark:0xce9e70,w/2,s*.022,w-.14,.008,y0===cut?y0:y0+.10,y1===cut?y1:y1-.10)
            if(y0<1){
              part(dark,w-.067,s*.042,.045,.052,.96,1.045)
              part(entry?casing:dark,w-.117,s*.071,.145,.024,.99,1.017)
            }
          }
          layer.finish()
        }
        slab(batch(pivot,'Полотно'),.012,cut)
        slab(batch(pivot,'Верх полотна',true),cut,high-.042)
      }
      from=r
    }
    solid(from,end)
  }
  ink.finish()
  const curves=new T.BufferGeometry()
  curves.setAttribute('position',new T.Float32BufferAttribute(arcs,3))
  marks.add(new T.LineSegments(curves,new T.LineBasicMaterial({color:0x855634})))
  lower.finish()
  upper.finish()
  return root
}

export function showInterior(house,section,closed=new Set()){
  house.getObjectByName('Кровля и фасады').visible=!section||section==='walk'
  const interior=house.getObjectByName('Помещения дома')
  interior.getObjectByName('Обозначения на плане дома').visible=section==='plan'
  interior.traverse(obj=>{
    if(obj.userData.aboveCut)obj.visible=section!=='plan'
    if(obj.userData.openAngle)obj.rotation.y=section && !closed.has(obj.userData.doorId)?obj.userData.openAngle:0
  })
}

// On the plan, the whole quarter circle is a target, including the thin leaf.
export function doorAt(house,hit,plan){
  for(let obj=hit.object;obj && obj!==house;obj=obj.parent){
    if(obj.userData.doorId!==undefined)return obj.userData.doorId
  }
  if(!plan)return
  const p=house.worldToLocal(hit.point.clone())
  for(const pivot of [...house.getObjectByName('Помещения дома').children,house.getObjectByName('Дверь Д-2')]){
    const {doorId,closedTip,openAngle}=pivot.userData
    if(!closedTip)continue
    const [dx,dz]=closedTip, x=p.x-pivot.position.x, z=p.z-pivot.position.z
    if(Math.hypot(x,z)>Math.hypot(dx,dz)+.065)continue
    if(x*dx+z*dz>=-.04 && (x*dz-z*dx)*Math.sign(openAngle)>=-.04)return doorId
  }
}
