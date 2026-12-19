"""Repack the supplied glTF for the synchronous Three.js scene (numpy, scipy)."""
from pathlib import Path
import base64,gzip,zipfile
folder=Path(__file__).parent
import json,numpy as np
source=zipfile.ZipFile(folder/'source.zip')
s=json.loads(source.read('scene.gltf'))
buf=source.read('scene.bin')
def get(i):
 a=s['accessors'][i]; v=s['bufferViews'][a['bufferView']]
 return np.frombuffer(buf,{5123:'H',5125:'I',5126:'f'}[a['componentType']],a['count']*(3 if a['type']=='VEC3' else 1),v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
meshes=[]
for i,m in enumerate(s['meshes']):
 for p in m['primitives']:
  mat=p['material'];v=get(p['attributes']['POSITION']);t=get(p['indices'])
  meshes.append((mat,v,t,get(p['attributes']['NORMAL'])))
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def comps(mat):
 vv=[];tt=[];nn=[];n=0
 for m,v,t,norm in meshes:
  if m==mat:
   vv.append(v);tt.append(t.astype(int)+n);nn.append(norm);n+=len(v)
 v=np.vstack(vv);t=np.vstack(tt);norm=np.vstack(nn)
 q,idx=np.unique(v.round(3),axis=0,return_inverse=True)
 f=idx.reshape(-1)[t]
 a=coo_matrix((np.ones(f.size),(f.flatten(),np.roll(f,1,1).flatten())),shape=(len(q),len(q)))
 _,c=connected_components(a,directed=False)
 lab=c[f[:,0]]
 for i in np.argsort(-np.bincount(lab)):
  u,r=np.unique(t[lab==i],return_inverse=True)
  yield v[u],r.reshape(-1,3),norm[u]

# Positions in the source are across, along, up. Keep both axle centres
# 2690 mm apart, adapting only the overhangs to the 4600 mm envelope.
vertices=np.vstack([m[1] for m in meshes])
length=vertices[:,1].max()
half=vertices[:,0].max()/2
# Keep each tyre round by putting scale transitions outside the wheel arches.
scale=2.69/(142.208-35.0326)
width_scale=1.855/(2*(half-6.48206))
batches={}
for mat in range(16):
 for i,(v,t,norm) in enumerate(comps(mat)):
  a,b=v.min(0),v.max(0)
  x,y,h=v[t].mean(axis=1).T
  side=np.where(x>half,1,-1)
  group=np.zeros(len(t),int)
  colour=mat
  if mat==15 and i!=0:continue # inner duplicate skins
  if mat==10:colour=16 # window panes
  if mat==14:group=3+i # keep wheels separate
  if mat in (0,6,10,11,13) and a[1]>54 and b[1]<102 and (b[0]<21 or a[0]>66) and b[2]>19:
   group=side
  if mat==0 and a[1]>55 and b[1]>130 and b[1]<140 and b[2]>62:
   group[y<99]=side[y<99]
  # Rear sheet metal between the factory panel gaps, plus glazing, badges and spoiler.
  if mat==13 and i==1:
   group[(y>170)&(abs(x-half)<25)&(h>29)]=2
  elif mat!=14 and a[1]>151 and a[2]>27 and a[0]>18 and b[0]<69.4:
   group[:]=2
  elif mat in (12,5):group[y>166]=2
  for key in np.unique(group):
   ids=t[group==key].flatten()
   batches.setdefault((int(key),colour),[]).append(np.hstack((v[ids],norm[ids])))
out=[]
for (group,mat),pieces in batches.items():
 v=np.vstack(pieces).astype(float)
 x,y,h=v[:,:3].T
 pos=np.column_stack([np.interp(y,[0,15,162,length],[-2.3,-1.37+(15-35.0326)*scale,1.32+(162-142.208)*scale,2.3]),
                      h*1.685/vertices[:,2].max(),(x-half)*width_scale])
 packed=np.column_stack((pos*10000,v[:,[4,5,3]]*32767)).round().astype('<i2')
 unique,indices=np.unique(packed,axis=0,return_inverse=True)
 data=unique.tobytes()+indices.astype('<u4').tobytes()
 out.append([group,mat,len(unique),base64.b64encode(gzip.compress(data,6,mtime=0)).decode()])
(folder/'geometry.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
