import * as T from 'three'

// Seamless, deterministic surface variation in local metres. The standalone
// viewer builds these maps in memory, without remote image requests.
const maps=new Map()
function surface(kind){
  if(maps.has(kind))return maps.get(kind)
  const c=document.createElement('canvas'),n=512
  c.width=c.height=n
  const ctx=c.getContext('2d')
  let seed=31417
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const image=ctx.createImageData(n,n)
  const grass=kind==='grass', wood=kind==='wood'
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*Math.PI*2/n,v=y*Math.PI*2/n
    let level=grass?221+9*Math.sin(3*u+Math.sin(v)*3)*Math.cos(2*v)+42*(rand()-.5):244+21*(rand()-.5)
    if(kind==='concrete')level=224+60*(rand()-.5)-55*(rand()<.07)
    if(wood)level=240+9*Math.sin(38*v+2*Math.sin(u)+Math.sin(7*v+u))+10*(rand()-.5)
    const i=4*(y*n+x)
    image.data.set([level,level,level,255],i)
  }
  ctx.putImageData(image,0,0)
  if(grass||wood)for(let i=0;i<(grass?38000:3800);i++){
    const x=rand()*n,y=rand()*n
    ctx.strokeStyle=rand()<.5?'#ffffff52':'#392f161f'
    ctx.lineWidth=.5+rand()*.5
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+(grass?rand()*5-2.5:rand()*52),y+(grass?rand()*6:rand()-.5))
    ctx.stroke()
  }
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  maps.set(kind,map)
  return map
}
const timber=new Set([0xb17a4b,0xb98555,0xad7549,0xc08d60,0xc3ac87,0x805740,0x855b43,0x78523e,0x79513b,0xb07950,0x875338,0xbe8a5c,0xa57048,0xb48863,0xad7954,0xd6ac7d,0xc3a080,0xb98d66,0xbd9671,0xa07251,0xa97b59,0x966848,0xa47656,0x986c4c,0xaf805e,0x9e7051,0xa87048,0xb47c51,0xb98255,0xad754c,0xd7ae7d,0xc99c6b,0xd1a471,0xe0b57c])
export function finishes(root,enabled){
  root.traverse(obj=>{
    if(!obj.isMesh||!obj.material.isMeshStandardMaterial)return
    const c=obj.material.color.getHex()
    const kind=c===0xb0a18d?'concrete':c===0x91aa69?'grass':['Мощение','Плитняк'].includes(obj.name)?'stone':timber.has(c)?'wood':null
    if(!kind)return
    const {position:p,normal:n}=obj.geometry.attributes
    if(!obj.geometry.userData.projected){
      const uv=[]
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        const top=Math.abs(n.getY(i))>.7,side=Math.abs(n.getX(i))>.7
        if(kind==='grass')uv.push(x/4,z/4)
        else if(kind==='stone')uv.push(x,z)
        else if(obj.parent.userData.yardDoor===4)uv.push(y/1.8,z/.76)
        else uv.push((side?z:x)/1.8,(top?z:y)/.76)
      }
      obj.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      obj.geometry.userData.projected=true
    }
    const map=enabled?surface(kind):null
    if(obj.material.map!==map){obj.material.map=map;obj.material.needsUpdate=true}
  })
}
