"""Reproduce the local, metre-based cadastral overlay from the technical plan."""
import math, json, pathlib, re, subprocess, sys
from shapely.geometry import Polygon, box
pdf = pathlib.Path(sys.argv[1])
raw = subprocess.check_output(['pdftotext','-layout','-f','3','-l','7',str(pdf),'-'],text=True)
pts = [(float(e),-float(n)) for n,e in re.findall(r'Наземный\s+\d+\s+([\d.]+)\s+([\d.]+)',raw)]
assert len(pts)==25 and pts[0]==pts[-1]
# Pixel anchors on sheet 15 rendered at 1150 px height. NW, NE, SW and house point 1.
a,b,c,h = (261,351),(490,409),(198,597),(304,392)
scale = math.sqrt(1000/(math.dist(a,b)*math.dist(a,c)))
theta = math.atan2(pts[0][0]-pts[-2][0],pts[-2][1]-pts[0][1])
def rotate(x,z):
 return (x*math.cos(theta)+z*math.sin(theta),z*math.cos(theta)-x*math.sin(theta))
x0,z0=rotate((h[0]-a[0])*scale,(h[1]-a[1])*scale)
p=[]
for x,z in pts[:-1]:
 u,v=rotate(x-pts[0][0],z-pts[0][1])
 p.append([round(x0+u,3),round(z0+v,3)])
assert len(set(map(tuple,p)))==24
w=round(math.dist(a,b)*scale,2)
assert Polygon(p).is_valid and box(0,0,w,1000/w).contains(Polygon(p))
data=dict(width=w,depth=round(1000/w,3),angle=round(theta,5),outline=p)
print(data)
pathlib.Path('survey.json').write_text(json.dumps(data,indent=2)+'\n')
