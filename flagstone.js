import * as T from 'three'
import {settings as s} from './settings.js'
import survey from './survey.json' with {type:'json'}

// Points mark the centres of individual stepping stones in the lawn.
export function run(out,points,n,spur=false){
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
  n ??= Math.round(curve.getLength()/.60)
  for(let i=spur?1:0;i<=n;i++){
    const u=i/n, p=curve.getPointAt(u), t=curve.getTangentAt(u)
    out.push({x:p.x,z:p.z,angle:Math.atan2(t.z,t.x)})
  }
}

export function walks(){
  const gh=s.greenhouses, end=gh.setback+gh.length
  const first=gh.startZ+gh.width/2, second=first+gh.width+gh.gap
  const wc=survey.depth-s.toilet.sideSetback-s.toilet.width/2-.011
  const [shed,store]=s.cabins
  const door=survey.depth-shed.sideSetback-shed.length/2+shed.doorX
  const rampX=survey.width-store.setback-store.length/2-store.doorX-store.ramp.width/2
  const rampZ=survey.depth-shed.sideSetback-shed.length-store.gap-store.width
  const out=[]
  const g1=[end+1.04,first],g2=[end+1.04,second]
  run(out,[[7.67,s.houseZ+7+s.apron+.34],[6.91,20.16],g1],4)
  run(out,[g1,[6.14,22.35],[6.05,23.96],[5.87,25.24],g2],9,true)
  for(const g of [g1,g2])run(out,[g,[end+.40,g[1]]],1,true)
  run(out,[g2,[5.72,27.68],[4.94,29.24],[4.41,29.74],[s.toilet.setback+s.toilet.depth+.46,wc]],8,true)
  const fork=[23.16,rampZ-.82]
  run(out,[[s.houseX+7+s.terraceApron+.34,18.01],[21.94,18.22],fork],4)
  run(out,[fork,[23.82,18.02],[rampX-.32,rampZ-.82]],2,true)
  run(out,[fork,[23.05,19.65],[23.43,21.29],[25.56,22.72],[26.03,24.10],
    [survey.width-shed.setback-shed.width-.8,door]],17,true)
  return out
}

export function flagstones(points=walks(),seed=942){
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const vertices=[],colors=[]
  const palette=[0xc4b59f,0xd3c5ad,0xb7af9f,0xcec1ac,0xbda991,0xd9ccb8]
  function triangle(a,b,c,tint){
    vertices.push(...a,...b,...c)
    for(let i=0;i<3;i++)colors.push(tint.r,tint.g,tint.b)
  }
  for(const {x,z,angle} of points){
    const yaw=angle+(random()-.5)*.4,dx=Math.cos(yaw),dz=Math.sin(yaw)
    const length=.237+random()*.023,width=.284+random()*.063,h=.034+.007*random()
    const offset=(random()-.5)*.082
    const base=new T.Color(palette[Math.floor(random()*palette.length)])
    const n=7+Math.floor(random()*4)
    const power=.53+.36*random()
    const edge=t=>Math.sign(t)*Math.pow(Math.abs(t),power)
    const rim=Array.from({length:n},(_,i)=>{
      const a=2*Math.PI*(i+random()*.64)/n
      const u=length*edge(Math.cos(a))*(.81+.19*random()),v=width*edge(Math.sin(a))*(.8+.20*random())
      return (k,y)=>[x-dz*offset+k*(dx*u-dz*v),y,z+dx*offset+k*(dz*u+dx*v)]
    })
    for(let i=0;i<n;i++){
      const a=rim[i],b=rim[(i+1)%n]
      triangle([x,h,z],b(.955,h),a(.955,h),base.clone().multiplyScalar(.976+random()*.048))
      for(const [k,y,r,t,shade] of [[.955,h,1,h-.012,.89],[1,h-.012,.99,-.007,.60]]){
        const c=base.clone().multiplyScalar(shade)
        triangle(a(k,y),b(k,y),a(r,t),c)
        triangle(a(r,t),b(k,y),b(r,t),c)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95}))
  mesh.name='Плитняк'
  mesh.receiveShadow=mesh.castShadow=true
  return mesh
}
