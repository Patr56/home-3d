import * as T from 'three'

// Thin, tinted panes transmit daylight and do not occlude other transparent surfaces.
export function glazingMaterial(opacity=.24){
  const m=new T.MeshStandardMaterial({color:0x91bfd1,roughness:.18,transparent:true,
    opacity,depthWrite:false,side:T.DoubleSide})
  m.name='Стекло'
  m.forceSinglePass=true
  return m
}

// Cut the same rectangular opening through every board, lining and trim layer.
// Only axis-aligned wall parts are passed here, in the building's local coordinates.
export function windowCuts(){
  const holes=[]
  function add(side,wall,u,y,w,h,depth=.20){
    holes.push({side,wall,u,y,w,h,depth})
  }
  function cut(draw,color,x,y,z,w,h,d){
    function split(i,x,y,z,w,h,d){
      for(;i<holes.length;i++){
        const a=holes[i], side=a.side
        const v=side?x:z, u=side?z:x, span=side?d:w, thick=side?w:d
        if(Math.abs(v-a.wall)+thick/2>a.depth+.00001)continue
        const l=u-span/2,r=u+span/2,b=y-h/2,t=y+h/2
        const left=Math.max(l,a.u-a.w/2),right=Math.min(r,a.u+a.w/2)
        const low=Math.max(b,a.y-a.h/2),high=Math.min(t,a.y+a.h/2)
        if(right-left<1e-6||high-low<1e-6)continue
        function keep(p,q,s,e){
          if(q-p<1e-6||e-s<1e-6)return
          const c=(p+q)/2
          split(i+1,side?v:c,(s+e)/2,side?c:v,side?thick:q-p,e-s,side?q-p:thick)
        }
        keep(l,left,b,t);keep(right,r,b,t)
        keep(left,right,b,low);keep(left,right,high,t)
        return
      }
      draw(color,x,y,z,w,h,d)
    }
    split(0,x,y,z,w,h,d)
  }
  return {add,cut}
}

export function pane(parent,side,wall,u,y,w,h){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),glazingMaterial())
  mesh.position.set(side?wall:u,y,side?u:wall)
  if(side)mesh.rotation.y=Math.PI/2
  mesh.name='Стекло'
  parent.add(mesh)
}
