"""Rebuild Léa from procedural meshes in Blender 4.5.
blender -b --factory-startup --python art/lea.py
Design coordinates are centimetres, +Y up, +Z towards the face.
"""
import bpy
import bmesh
import math
import os
import struct
import json
from pathlib import Path
from math import sin,cos,pi,sqrt,exp,atan2
from mathutils import Vector
from bisect import bisect_right

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'src/assets'
T=2*pi
V=Vector
SKIN=20
HAIR=21
DRESS=22
LEATHER=23
INK=24
EYE=25
METAL=26
BLOUSE=27
LACE=28
skin=0xffdcc2
pale=0xffead8
rose=0xfc9483
shade=0xcd7468
coffee=0x5c2434
ink=0x281321
lashes=0x2a1320
white=0xf8faff
sky=0xbcd3eb
deep=0x556b93
cream=0xfff2d8
gold=0xffcb70
hair=0x884237
hairdark=0x49232d
brown=0x974035
oxblood=0x802734
blue=0x245697
def sat(x):return max(0,min(1,x))
def mix(a,b,t):return a+(b-a)*t
def rgb(v):return ((v>>16)&255,(v>>8)&255,v&255)
def integer(r,g,b):return (max(0,min(255,round(r)))<<16)|(max(0,min(255,round(g)))<<8)|max(0,min(255,round(b)))
def blend(a,b,t):return integer(*(mix(c,d,sat(t)) for c,d in zip(rgb(a),rgb(b))))
def tone(c,n):return integer(*(t*n for t in rgb(c)))
def to_blender(p):return V((p[0],-p[2],p[1]))*.01
def from_blender(p):return V((p.x,p.z,-p.y))
def ease(t):return sat(t)**2*(3-2*sat(t))
def circle(n):return [i*T/n for i in range(n)]
def g(x,c,w):return exp(-((x-c)/w)**2)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bones={}
def bone(name,parent,p):
    bones[name]=(parent,V(p))
bone('hips',None,(0,89,0))
bone('spine','hips',(0,102,0))
bone('chest','spine',(0,119,0))
bone('neck','chest',(0,137.6,.24))
bone('head','neck',(0,148.8,1.31))
for a,s in [(-1,'L'),(1,'R')]:
    bone('eye'+s,'head',(a*5.2,158.55,10.5))
    bone('upper'+s,'chest',(16.62*a,135.36,.1))
    bone('lower'+s,'upper'+s,(20.4*a,109.06,-.48))
    bone('hand'+s,'lower'+s,(22.88*a,86.22,2.52))
    bone('leg'+s,'hips',(8.06*a,89,0))
    bone('knee'+s,'leg'+s,(8.73*a,48.91,1.282))
    bone('foot'+s,'knee'+s,(8.86*a,9.23,-.243))
    bone('skirt'+s,'hips',(8.06*a,93,0))
    bone('ribbon'+s,'hips',(0,106.24,-10.13))
bone('strand','head',(10.88,157.41,7.53))
bone('tip','strand',(7.19,143.0,13.2))
bone('tuft','head',(-5.84,174.59,2.26))

# Each collection can be edited in Blender, including the vertex paint and
# the weights. Two joint influences keep the in-browser skinning inexpensive.
parts={}
def select(name):
    global points,faces,colors,weights,types
    points,faces,colors,weights,types=parts.setdefault(name,([],[],[],[],[]))
def add(p,c,joint,kind,line=1):
    points.append(V(p));colors.append(c);weights.append(joint);types.append((kind,line))
    return len(points)-1
def connect(row,last,cyclic=True,reverse=False):
    for i in range(len(row) if cyclic else len(row)-1):
        j=(i+1)%len(row)
        f=[last[i],last[j],row[j],row[i]]
        faces.append(f[::-1] if reverse else f)
def loft(rows,cap=True,cyclic=True,reverse=False):
    for j in range(1,len(rows)):connect(rows[j],rows[j-1],cyclic,reverse)
    if cap and cyclic:
        faces.append(rows[0][::-1]);faces.append(rows[-1][:])
def local_color(c,p,t,a):
    return c(p,t,a) if callable(c) else c
def local_weight(b,p):
    return b(p) if callable(b) else b
def disk(o,rx,ry,rz,c,joint,kind=SKIN,n=16,m=10,rot=(0,0,0),line=1):
    from mathutils import Euler
    mat=Euler(rot).to_matrix()
    rows=[]
    for i in range(m+1):
        t=i/m
        phi=(t-.5)*(pi-.004)
        row=[]
        for a in circle(n):
            q=V((rx*cos(phi)*sin(a),ry*sin(phi),rz*cos(phi)*cos(a)))
            p=mat@q+V(o)
            row.append(add(p,local_color(c,p,t,a),local_weight(joint,p),kind,line))
        rows.append(row)
    loft(rows)
def curve(pts,step=5):
    verts=[V(p) for p in pts]
    result=[]
    for k in range(len(pts)-1):
        a,b,c,d=verts[max(k-1,0)],verts[k],verts[k+1],verts[min(k+2,len(pts)-1)]
        for i in range(step):
            t=i/step
            result.append(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
    return result+[verts[-1]]
def tube(path,r,c,joint,kind=SKIN,n=8,steps=4,ref=(0,0,1),thick=1,line=1):
    ps=curve(path,steps)
    rs=curve([(v,0) for v in r],steps) if isinstance(r,list) else None
    rows=[]
    prev=None
    for i,o in enumerate(ps):
        t=i/(len(ps)-1)
        radius=max(.005,rs[i].x) if rs else r
        tangent=(ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)]).normalized()
        normal=V(ref(t) if callable(ref) else ref).normalized()
        axis=tangent.cross(normal)
        if axis.length<.05:axis=tangent.cross(V((1,0,0)))
        axis.normalize()
        if prev is not None and axis.dot(prev)<0:axis=-axis
        prev=axis
        normal=axis.cross(tangent).normalized()
        row=[]
        for a in circle(n):
            p=o+radius*(axis*sin(a)+normal*cos(a)*thick)
            row.append(add(p,local_color(c,p,t,a),local_weight(joint,p),kind,line))
        rows.append(row)
    loft(rows)
def sample(profile,y):
    # Cubic Hermite interpolation with a monotonic tangent at extrema.
    i=min(len(profile)-2,max(0,bisect_right([p[0] for p in profile],y)-1))
    a,b,c,d=[profile[k] for k in (max(0,i-1),i,i+1,min(len(profile)-1,i+2))]
    span=c[0]-b[0];t=sat((y-b[0])/span)
    def f(j):
        s=(c[j]-b[j])/span
        m1=(c[j]-a[j])/(c[0]-a[0])
        m2=(d[j]-b[j])/(d[0]-b[0])
        if (b[j]-a[j])*s<=0:m1=0
        if (d[j]-c[j])*s<=0:m2=0
        return mix(b[j],c[j],ease(t))+span*t*(1-t)*((1-t)*m1-t*m2)
    return [f(j) for j in range(1,len(b))]
def profiles(prof,col,joint,kind=SKIN,n=20,sub=2,modify=None,line=1):
    rows=[]
    for k in range((len(prof)-1)*sub+1):
        i=k//sub
        y=mix(prof[i][0],prof[min(i+1,len(prof)-1)][0],(k%sub)/sub)
        x,z,w,d=sample(prof,y)
        t=k/((len(prof)-1)*sub)
        row=[]
        for a in circle(n):
            p=V((x+w*sin(a),y,z+d*cos(a)))
            if modify:p=modify(p,t,a)
            row.append(add(p,local_color(col,p,t,a),local_weight(joint,p),kind,line))
        rows.append(row)
    loft(rows)

# Facial surface, including chin, brow ridge, eye sockets and the nose.
face=[
 (146.63, .21,  7.71,7.46),(147.11,2.05,8.52,4.61),
 (148.46,4.83,9.35,-1.16),(150.36,7.68,9.846,-6.666),
 (153.29,10.28,10.57,-9.558),(156.414,11.413,11.229,-10.642),
 (159.61,11.741,11.41,-11.257),(162.915,11.633,11.469,-11.372),
 (166.419,10.936,10.773,-10.857),(170.115,8.829,8.6,-8.816),
 (172.467,5.375,5.02,-5.542),(173.82,.054,.21,-.37)]
def faceZ(x,y):
    width,front,back=sample(face,y)
    side=min(1.,abs(x)/width)
    z=(front+back)*.5+(front-back)*.5*sqrt(max(0,1-side**2.64))
    z+=1.67*g(y,154.158,.909)*g(x,0,1.034)+.682*g(x,0,.948)*g(y,155.691,2.136)
    z+=.401*g(y,151.531,.8)*g(x,0,2.061)
    z-=.44*g(y,158.61,1.99)*g(abs(x),5.41,2.836)
    z+=.197*g(y,156,1.988)*g(abs(x),5.804,3.669)
    return z

select('01 • Visage')
rows=[]
ys=[face[0][0]+i*(face[-1][0]-face[0][0])/76 for i in range(77)]
for y in ys:
    width,front,back=sample(face,y)
    row=[]
    for i in range(76):
        angle=i*T/76
        x=width*sin(angle)
        z=faceZ(x,y) if cos(angle)>0 else (front+back)*.5+cos(angle)*(front-back)*.5
        col=blend(skin,0xff867c,.45*g(y,155.607,1.128)*g(abs(x),6.89,2.457)*sat(z/6))
        col=blend(col,0xef9481,.248*g(y,154.211,.948)*g(abs(x),0,1.232)*sat(z/6))
        col=blend(col,0xf5a881,.23*sat((y-161.33)/2))
        row.append(add((x,y,z),col,'head',SKIN))
    rows.append(row)
loft(rows)
for a in [-1,1]:
    disk((11.314*a,156.62,.527),1.964,3.18,1.221,skin,'head',SKIN,22,14,(.13,.089,-a*.247))
    disk((a*11.931,156.625,1.367),1.004,2.133,.409,0xd78a79,'head',SKIN,18,10,(.11,0,-.268*a),0)
    tube([(11.513*a,157.694,1.846),(12.147*a,158.072,1.849),(12.545*a,156.822,1.776),(11.811*a,155.774,1.782)],[.085,.211,.193,.057],pale,'head',SKIN,7,3,line=0)
    disk((11.889*a,154.322,1.831),.386,.41,.348,gold,'head',METAL,10,7)

select('02 • Traits et yeux')
def onFace(x,y,off=.11):
    return (x,y,faceZ(x,y)+off)
def brush(xys,r,c,joint='head',off=.1,kind=INK,n=6):
    tube([onFace(x,y,off) for x,y in xys],r,c,joint,kind,n,3,thick=.59,line=0)
def patch(cx,cy,rx,ry,offset,c,joint='head',kind=EYE,n=30,clip=lambda x,y:y):
    center=add(onFace(cx,cy,offset),c,joint,kind,0);prev=[]
    for t in (.25,.49,.736,1):
        row=[]
        for a in circle(n):
            x=cx+rx*sin(a)*t;y=clip(x,cy+ry*cos(a)*t)
            row.append(add(onFace(x,y,offset),c,joint,kind,0))
        if not prev:
            for i in range(n):faces.append([center,row[(i+1)%n],row[i]])
        else:connect(row,prev)
        prev=row
for a,s in [(-1,'L'),(1,'R')]:
    joint='eye'+s
    cx=a*5.15
    cy=158.355
    def lids(x):
        f=(a*x-5.351)/3.442
        edge=sqrt(max(0,1-f*f))
        return 158.355-.022*f-1.752*edge,158.411+.519*f+1.963*edge
    def lidClip(x,y):
        low,high=lids(x)
        return min(high,max(y,low))
    rows=[]
    for j in range(9):
        row=[]
        for k in range(39):
            x=a*mix(1.91,8.79,k/38)
            lo,hi=lids(x)
            y=mix(lo,hi,j/8)
            col=blend(0xfffcfa,0xb3a5b5,sat((j-4)/4)*.88)
            row.append(add(onFace(x,y,.158),col,joint,EYE,0))
        rows.append(row)
    loft(rows,False,False)
    patch(cx,cy,1.976,2.135,.238,0x271326,joint,EYE,40,lidClip)
    patch(cx,cy-.022,1.741,1.972,.296,0x713b33,joint,EYE,40,lidClip)
    patch(cx,cy-.364,1.617,1.519,.346,0xa15539,joint,EYE,34,lidClip)
    patch(cx,cy-.59,1.422,1.287,.391,0xca7548,joint,EYE,32,lidClip)
    patch(cx,cy+.36,1.124,1.516,.426,0x381e26,joint,EYE,32,lidClip)
    patch(cx,cy+.33,.884,1.316,.477,0x170f20,joint,EYE,28,lidClip)
    patch(cx-.61,cy+.935,.452,.421,.538,0xfffef9,joint,EYE,16,lidClip)
    patch(cx+.838,cy-.872,.246,.191,.54,0xffebb2,joint,EYE,13,lidClip)
    patch(cx-.141,cy+.417,.124,.144,.554,0xffefd7,joint,EYE,11,lidClip)
    for k in range(6):
        angle=k*.361+.66
        x=cx-cos(angle)*1.355;y=cy-.14-sin(angle)*1.389
        brush([(x,y),(x*.969+.031*cx,y+.25)],[.068,.011],0xffb051,joint,.41)
    outline=[1.824,2.484,3.364,4.8,6.311,7.469,8.336,8.846,9.443]
    brush([(a*x,lids(a*x)[1] if x<8.8 else (159.243 if x<9 else 159.629)) for x in outline],
          [.021,.135,.21,.264,.296,.302,.233,.136,.011],lashes,joint,.556)
    for k in range(3):
        xx=7.779+k*.387
        brush([(a*xx,lids(a*xx)[1]),(a*(xx+.541),lids(a*xx)[1]+.184),(a*(xx+.796),lids(a*xx)[1]+.56)],[.144,.079,.011],lashes,joint,.477)
    brush([(a*x,lids(a*x)[0]-.015) for x in [2.774,4.033,5.482,6.918,7.921,8.75]],
          [.011,.032,.039,.061,.084,.013],0x773744,joint,.349)
    brush([(a*x,lids(a*x)[1]+.611) for x in [2.371,3.746,5.323,6.842,7.632]],[.012,.063,.078,.07,.009],0xc2765a,'head',.093)
    brush([(a*x,y) for x,y in [(2.438,161.934),(3.926,162.359),(5.482,162.564),(7.134,162.437),(8.684,161.949)]],
        [.064,.154,.172,.12,.02],0x5d3030,'head',.133)
    for j in range(3):
        x=a*(6.591+.45*j)
        brush([(x,155.629),(x-.197,155.301)],[.047,.024],0xe79883,'head',.136)
# Small hand-inked nose and lips.
brush([(-.738,153.633),(-.342,153.473),(-.048,153.438)],[.023,.087,.011],0xa45c50)
brush([(-.252,154.467),(-.12,154.555),(.103,154.483)],[.013,.097,.012],0xfff4da)
brush([(-1.493,151.239),(-.957,151.158),(-.348,151.082),(.477,151.098),(1.146,151.184),(1.435,151.391)],
      [.019,.069,.076,.073,.065,.016],0x7f343a)
brush([(-.631,150.721),(.014,150.668),(.599,150.789)],[.016,.138,.011],0xf18a7e,'head',.068)

# Short auburn bob. The underlayer follows the head, the outer layer
# is made of overlapping, individually curved and painted locks.
select('03 • Carré auburn')
def strandcolor(p,t,a):
    col=blend(0x592431,0x964437,.37+.45*cos(a)+.21*g(p.y,169,4))
    return blend(col,0xef8753,.54*ease((t-.72)*3.54))
def depth(a):
    front=ease((cos(a)-.39)/.27)
    return 149.87+2.03*cos(a)+front*12.98+.538*sin(a*19)
def cap(a,t):
    edge=depth(a)
    ang=(t*1.595 if edge<161 else t*(1.585-(edge-161)/15.21))
    y=160.51+15.36*cos(ang)
    s=sin(ang)
    if t>1:
        f=(t-1)/.54
        y=mix(160.14,edge,f)
        s=1-.165*f**2
    z=-1.52+14.49*s*cos(a)
    x=13.425*s*sin(a)
    return V((x-.916*(1-s),y,z+1.809*(1-s)))
rows=[]
for i in range(25,-1,-1):
    row=[]
    for a in circle(64):
        t=i/25
        if depth(a)<161:t*=1+.54*sat((161-depth(a))*.37)
        p=cap(a,max(.005,t))
        col=blend(hairdark,0x872f2b,.417+.447*sat((p.y-152)/18)+.067*cos(a*17))
        row.append(add(p,col,'head',HAIR))
    rows.append(row)
loft(rows,False)
faces.append(rows[-1][:])
# Flicked silhouette, with a second layer over the nape.
for k in range(20):
    a=1.054+k*(T-2.108)/19
    ref=(sin(a),0,cos(a))
    h=sin(k*4.793)
    d=cos(k*9.671)
    def shift(phi,y,r):
        return (sin(phi)*r,y,-1.62+cos(phi)*(r+.87))
    path=[shift(a-.203,174.77,4.35),shift(a-.133,170.16,10.39),shift(a-.07,164.07,13.305),
          shift(a,157.09+.544*h,13.462),shift(a+.024*d,153.18+.36*d,12.945+.796*h),
          shift(a+.074*d,149.02+cos(a)*1.44+1.65*h,12.166+1.892*d)]
    if k==0 or k==19:
        path[2]=shift(a,164.86,13.455)
        path[3]=shift(a,160.16,13.618)
        path[4]=shift(a+.086*d,156.68,13.091)
        path[5]=shift(a+.136*d,153.51,12.404)
    tube(path,[.082,2.638,2.646,2.383,1.763,.018],strandcolor,'head',HAIR,9,3,ref,.413)
    if k%3!=1:
        glaze=[]
        for j,q in enumerate([.133,.281,.391,.624]):
            p=V(path[1]).lerp(V(path[2]),q)
            p+=V(ref)*(1.353+.163*sin(q*pi))
            glaze.append(p)
        tube(glaze,[.022,.15+.135*h,.376,.01],0xf09262,'head',HAIR,5,2,ref,.153,0)
    if k%2:
        path[-3]=shift(a-.055,158.241,13.899)
        path[-2]=shift(a-.077,155.136+.61*d,14.427)
        path[-1]=shift(a-.153,153.281+1.44*d,15.513+.64*h)
        tube(path[2:],[.071,1.33,1.097,.018],strandcolor,'head',HAIR,8,3,ref,.325)
# A swept parting, broken into asymmetric pointed bangs.
select('04 • Frange et mèches')
fringe=[
 (-11.71,155.84,1.84,-.437),(-10.56,157.8,1.779,.19),
 (-9.244,161.306,1.78,-.344),(-7.835,161.148,1.678,.438),
 (-6.726,162.966,1.632,.607),(-5.09,163.524,1.642,.46),
 (-3.421,162.121,1.825,-.42),(-1.346,161.592,2.161,-.646),
 (-.624,162.381,1.243,.408),(1.048,162.397,1.762,.47),
 (2.705,163.372,1.989,.741),(3.221,162.202,1.257,1.036),
 (5.461,163.474,1.468,.088),(7.247,161.814,2.123,-.72),
 (8.771,161.651,1.241,-.32),(10.474,158.037,2.342,.43)]
for k,(x,y,r,d) in enumerate(fringe):
    a=math.asin(x/13.85)
    side=sin(a)
    ref=(side,0,cos(a))
    baseY=max(y+2.11,164.546)
    bank=.214*sin(k*2.613)
    z=-.442+13.646*cos(a)
    path=[(-2.866+x*.121,175.441,.667+1.345*cos(a)),
          (x*.47-1.355+bank,173.279,-.137+8.877*cos(a*.73)),
          (x*.87-.361+d,169.038+.76*d,-.4+12.463*cos(a*.87)+bank),
          (x+d*.813,baseY,z+bank),
          (x+.5*d,y+(baseY-y)*.34,z+.084+(bank*.78)),
          (x,y,z-.484)]
    tube(path,[.16,1.856,r*1.071,r*.86,r*.38+.133,.017],strandcolor,'head',HAIR,9,4,ref,.497)
    if k in (0,3,6,9,10,13,15):
        p0=V(path[1]);p1=V(path[2]);p2=V(path[3])
        tube([p0.lerp(p1,.397)+V(ref)*1.414,p0.lerp(p1,.969)+V(ref)*(r*.535+.134),p1.lerp(p2,.368)+V(ref)*(r*.607)],
             [.019,.099 if k<9 else .298,.012],0xd97550,'head',HAIR,6,3,ref,.21,0)
    # fine stray hair
    if k%4==1:
        tube([V(p)+V((.722,.361-i*.236,.386)) for i,p in enumerate(path[2:])],
             [.04,.283,.176,.01],hairdark,'head',HAIR,6,4,ref,.42)
for a in [-1,1]:
    for j in range(2):
        tube([(-2.06,175.144,2.272),(3.46*a,175.75,4.13),(7.46*a,172.116,7.595),
              (11.241*a,164.442,7.928),(12.391*a,160.384,6.392),(a*(13.991+j),157.291+j*4.531,4.38-j)],
             [.135,.789,1.802,1.137,.516,.024],strandcolor,'head',HAIR,8,3,(.6*a,0,.8),.485)
tube([(-11.374,162.695,5.403),(-11.971,158.121,5.261),(-11.382,153.79,4.191),(-10.924,151.436,2.871)],[1.112,1.646,.917,.027],strandcolor,'head',HAIR,9,4,(-.553,0,.811),.477)
tube([(-1.629,175.115,3.911),(-4.334,176.986,5.73),(-7.106,176.759,5.801),(-9.619,175.464,6.112)],
     [.263,.376,.266,.01],strandcolor,'tuft',HAIR,7,5,(0,0,1),.681)
tube([(-1.63,175.116,3.288),(-3.934,175.956,4.224),(-7.66,174.926,6.345),(-11.296,171.792,7.114)],
     [.313,.421,.178,.01],hairdark,'tuft',HAIR,7,4,(0,0,1),.622)
# Long side lock, a separate articulated section with a warm dip dye and crossed clips.
def lockWeight(p):
    if p.y>149:return ('head','strand',ease((158-p.y)/6))
    return ('strand','tip',ease((146-p.y)/6))
def lockColor(p,t,a):
    return blend(strandcolor(p,t*.946,a),0xf3a06a,ease((136-p.y)*.159)*.789)
path=[(8.112,168.962,9.78),(10.49,162.238,8.394),(10.839,157.347,7.972),
      (10.681,153.781,8.185),(9.196,149.398,10.338),(7.33,144.654,12.372),
      (7.068,139.119,14.28),(7.974,134.134,15.311),(7.422,130.949,16.969),(5.063,129.476,17.114)]
tube(path,[.906,2.283,2.055,1.637,1.733,1.392,1.513,1.276,.643,.032],lockColor,lockWeight,HAIR,11,4,(.46,0,.86),.571)
tube([V(p)+V((-.746,.111,.402)) for p in path],[.116,.733,.421,.331,.638,.436,.297,.214,.09,.017],lockColor,lockWeight,HAIR,7,3,(.46,0,.86),.557)
tube([(11.416,152.736,8.476),(11.181,150.369,10.146),(9.531,146.628,12.712),(8.123,144.144,13.25)],[.01,.11,.143,.01],0xd5754c,lockWeight,HAIR,6,3,(.46,0,.86),.32,0)
for a in [-1,1]:
    coords=[(8.938,155.912-1.47*a,9.956),(11.276,155.941,9.256),(13.14,156.096+1.461*a,7.636)]
    tube(coords,[.184,.222,.168],gold,'head',METAL,7,4,(.513,0,.854),.493)
    tube([V(p)+V((.063,.054,.105)) for p in coords],[.064,.092,.046],cream,'head',EYE,6,3,(.513,0,.854),.5,0)
disk((11.333,155.991,9.488),.28,.28,.19,cream,'head',METAL,9,7)

# Shoulders, collarbones, neck and continuous arms.
select('05 • Buste et bras')
def trunk(p):
    y=p.y
    if y<111:return ('hips','spine',ease((y-99)/12))
    if y<132:return ('spine','chest',ease((y-111)/12))
    if y<143:return ('chest','neck',ease((y-136)/7))
    return ('neck','head',ease((y-143)/7))
def skinColor(p,t,a):
    return blend(skin,0xf5a384,.4*g(p.y,146,3.54)+.243*g(p.y,108,3.44)+.31*g(p.y,84,6))
profiles([
 (119.84,0,.651,12.12,8.52),(125.6,0,.357,13.43,9.153),
 (130.39,0,-.038,15.57,8.374),(134.38,0,-.095,18.19,7.618),
 (136.452,0,-.149,17.87,6.413),(138.19,0,-.41,12.436,5.579),
 (139.734,0,-.553,8.379,5.224),(142.327,0,-.641,5.67,4.814),
 (145.749,0,-.529,5.024,4.667),(150.467,0,.846,5.61,5.841),
 (153.298,0,1.368,6.17,6.418)],skinColor,trunk,SKIN,32,3)
for a,s in [(-1,'L'),(1,'R')]:
    tube([(a*1.41,132.14,8.067),(a*4.307,132.953,7.754),(a*8.331,134.274,6.82),(a*11.367,135.574,5.421)],
         [.05,.371,.352,.037],pale,trunk,SKIN,7,3,thick=.528,line=0)
    def armWeights(p):
        if p.y>125:return ('chest','upper'+s,ease((abs(p.x)-11.1)*.142+(136-p.y)*.048))
        if p.y>94:return ('upper'+s,'lower'+s,ease((115-p.y)/12))
        return ('lower'+s,'hand'+s,ease((89-p.y)/6))
    def mirror(prof):
        return [(y,x*a,z,w,d) for y,x,z,w,d in prof]
    profiles(mirror([
      (84.34,23.243,2.978,2.059,2.739),(86.936,22.941,2.442,2.231,2.934),
      (92.52,22.216,1.849,2.582,3.041),(100.344,21.27,.117,3.65,4.042),
      (104.278,20.659,-.577,3.932,4.277),(109.1,20.401,-.682,3.566,4.078),
      (113.246,20.196,-.422,3.967,4.326),(121.179,19.108,.049,4.288,4.646),
      (127.428,18.089,.566,4.652,5.136),(132.163,17.129,.068,5.036,5.949),
      (135.769,16.404,-.218,4.278,5.198),(137.724,15.091,-.225,2.715,3.211),
      (138.174,14.666,-.207,.153,.197)]),skinColor,armWeights,SKIN,18,3)
    # Fine hands with separate tapered fingers, nail beds and thumbs.
    hand='hand'+s
    profiles(mirror([
      (76.76,23.631,3.827,.706,1.278),(77.867,23.872,3.752,1.422,3.763),
      (80.667,23.71,3.764,1.664,4.046),(84.148,23.246,3.028,2.184,3.168),
      (86.617,22.984,2.482,2.16,2.83)]),skin,armWeights,SKIN,14,2)
    for i in range(4):
        z=.721+1.86*i
        length=[5.876,7.182,7.749,7.293][i]
        x=23.731-.17*abs(i-1)
        bend=(i-1.6)*.28
        tip=78.054-length
        r=[.764,.899,.964,.951][i]
        tube([(a*x,79.171,z),(a*(x-.082),76.661,z+.135),(a*(x-.753),tip+1.731,z+.393+bend),
              (a*(x-1.169),tip+.444,z+.802+bend),(a*(x-1.299),tip,z+.882+bend)],
             [r*.82,r,r*.879,r*.711,.211],skin,hand,SKIN,8,2)
        disk((a*(x-.412),tip+1.01,z+.688+bend),.189,.604,.459,0xffe6da,hand,SKIN,8,4,(-.367,0,-a*.243),0)
    tube([(a*23.523,83.038,4.585),(a*22.681,81.652,6.216),
          (a*21.211,78.633,7.978),(a*20.918,76.68,8.512),(a*20.966,76.14,8.598)],
         [1.32,1.374,1.129,.939,.203],skin,hand,SKIN,9,3)
    # Pair of slim friendship bracelets.
    if s=='L':
        for y,c in [(88.84,0x904933),(89.871,gold)]:
            tube([(a*22.649+sin(phi)*2.566,y+.289*sin(phi),2.167+3.066*cos(phi))
                  for phi in [*circle(18),T]],.243,c,'lowerL',METAL,6,1)
        disk((a*24.522,89.41,4.412),.573,.71,.623,gold,'lowerL',METAL,9,6)

select('06 • Jambes')
for a,s in [(-1,'L'),(1,'R')]:
    def legWeights(p):
        if p.y>69:return ('hips','leg'+s,ease((94-p.y)/11))
        if p.y>27:return ('leg'+s,'knee'+s,ease((56-p.y)/14))
        return ('knee'+s,'foot'+s,ease((13-p.y)/7))
    def legColor(p,t,w):return blend(skin,0xf29a7a,.248*g(p.y,48,4.2)+.773*ease((p.y-56)/11))
    profiles([(y,a*x,z,w,d) for y,x,z,w,d in [
        (7.196,8.953,-.119,3.065,3.723),(11.127,8.842,-.495,3.364,4.148),
        (16.135,8.821,-.303,3.481,4.353),(22.448,8.871,-.426,4.044,4.912),
        (32.904,9.232,-.87,5.606,6.407),(37.375,9.197,-.667,5.45,6.12),
        (43.767,8.934,.456,4.798,5.451),(48.37,8.749,1.447,5.317,5.669),
        (52.535,8.716,1.026,5.542,6.306),(61.752,8.499,.746,6.853,7.581),
        (73.492,8.618,.183,7.622,8.324),(82.713,8.095,-.347,7.835,8.986),
        (90.463,7.822,-.134,7.177,8.636),(94.124,7.631,.254,6.334,6.591)]],
        legColor,legWeights,SKIN,20,3)
    # Covered underlayer for aerial poses.
    profiles([(y,x*a,z,w,d) for y,x,z,w,d in [
        (66.7,8.329,.316,7.945,8.794),(68.861,8.17,.102,8.078,9.045),
        (81.797,8.243,-.421,8.542,9.615),(90.133,7.682,-.242,8.439,9.679),
        (96.054,6.813,.424,7.843,8.252)]],0x384964,legWeights,DRESS,18,2)

select('07 • Chaussettes et chaussures')
for a,s in [(-1,'L'),(1,'R')]:
    def footwear(values,c,b,k,n=22):
        profiles([(y,(8.897+x)*a,z,w,d) for y,x,z,w,d in values],c,b,k,n,2)
    knee='knee'+s
    foot='foot'+s
    def sock(p):return (knee,foot,ease((13-p.y)/7))
    footwear([(4.7,0,1.125,3.671,4.96),(8.934,.03,.044,3.586,4.594),
        (12.52,0,-.358,3.827,4.497),(14.611,.042,-.497,4.103,4.613),
        (15.327,.057,-.458,3.756,4.559),(17.147,.071,-.464,4.13,4.758),
        (19.076,.067,-.397,4.01,4.87),(19.51,.042,-.404,3.831,4.635)],white,sock,DRESS)
    for i in range(2):
        footwear([(17.283+i*1.197,0,-.411,4.25,4.962),(17.762+i*1.197,0,-.398,4.137,4.987)],0x457196,knee,DRESS)
    # Rounded Mary Janes with a leather welt, straps and brass buckles.
    footwear([(0.116,.202,4.277,4.91,10.368),(.53,.131,4.28,5.508,11.132),
              (1.914,.114,4.362,5.581,11.361),(2.38,.114,4.364,5.326,11.127)],0x452236,foot,LEATHER,26)
    footwear([(1.731,.121,4.316,5.672,11.487),(2.57,.114,4.363,5.592,11.343),
              (2.833,.124,4.377,5.442,11.279)],0xe1a876,foot,LEATHER,26)
    footwear([(2.605,.146,4.406,5.381,11.213),(3.948,.166,4.317,5.491,11.223),
             (5.269,.197,3.867,5.327,10.596),(6.742,.142,3.103,5.048,9.257),
             (7.826,.134,2.36,4.592,7.969),(8.01,.108,.992,4.018,6.035)],oxblood,foot,LEATHER,26)
    disk((a*9.161,5.131,9.901),4.836,2.846,5.535,0xad3432,foot,LEATHER,18,9)
    tube([(a*4.282,5.42,5.554),(a*5.36,8.144,5.203),(a*8.976,9.536,4.579),(a*12.265,8.451,4.966),(a*13.692,5.842,5.131)],
         1.18,0xb14233,foot,LEATHER,8,3,(0,1,0),.481)
    disk((a*13.066,7.641,5.094),.811,1.126,1.176,gold,foot,METAL,10,7)
    disk((a*13.616,7.788,5.111),.376,.606,.701,0x54232a,foot,LEATHER,8,6)
    tube([(a*5.251,6.644,11.195),(a*7.274,7.716,11.668),
          (a*9.146,7.91,11.773),(a*11.15,7.628,11.746),(a*12.811,6.684,11.54)],.092,0xffb16d,foot,LEATHER,5,3,line=0)

# Summer dress. The silhouette is gathered at the waist, the hem is
# scalloped and the pleats follow the two leg joints independently.
select('08 • Robe plissée')
def skirtWeight(p):
    t=ease((p.x+12)/24)
    if p.y>96:return trunk(p)
    return ('skirtL','skirtR',t)
def pleats(a,t):
    return cos(a*13+t*.574)+.339*cos(a*26+t*.688)+.23*sin(a*8-t*1.713)
def foldColor(p,t,a):
    return blend(0xb5cbe6,0xfffcf6,.725+.251*pleats(a,t)+.121*cos(4*a+t))
def skirt(a,t):
    f=pleats(a,t)
    w=13.681+12.918*t**.772+f*(.395+1.415*t)
    d=10.053+12.165*t**.76+f*(.461+1.232*t)
    return V((w*sin(a),104.346-45.5*t+t*t*(1.124*cos(a*6+t)+.667*f),d*cos(a)-.973*t))
def skirtRing(t,stretch=0,shift=0):
    return [skirt(a,t)+V((stretch*sin(a),shift,stretch*cos(a))) for a in circle(130)]
def sew(rings,joint,col,kind=DRESS,cap=False,line=1):
    rows=[]
    for i,ring in enumerate(rings):
        t=i/(len(rings)-1)
        rows.append([add(p,local_color(col,p,t,a),local_weight(joint,p),kind,line)
                     for a,p in zip(circle(len(ring)),ring)])
    loft(rows,cap)
sew([skirtRing(i/13) for i in range(13,-1,-1)],skirtWeight,lambda p,t,a:foldColor(p,1-t,a))
sew([skirtRing(1,-.38,-.16),skirtRing(1,.17,-.014),skirtRing(.974,.21)],skirtWeight,white,LACE)
sew([skirtRing(.954,.172),skirtRing(.947,.176)],skirtWeight,0x6792b5,LACE,line=0)
sew([skirtRing(.924,.189),skirtRing(.917,.184)],skirtWeight,0x9dbad5,LACE,line=0)
# Lined hem.
sew([skirtRing(1,-.343),skirtRing(.894,-.478)],skirtWeight,0xaac0dd,DRESS)
rows=[]
for j in range(4):
    row=[]
    for a in circle(180):
        t=j/3
        p=skirt(a,.982+t*.039)
        p.y-=t*(.736+.632*cos(a*45))
        shift=-.76+t*.377*cos(a*45)
        p+=V((shift*sin(a),0,shift*cos(a)))
        row.append(add(p,blend(0xafc2e1,0xfffdfa,.669+.289*cos(a*45)),skirtWeight(p),LACE,.317))
    rows.append(row)
loft(rows,False)

select('09 • Corsage et dentelle')
# Continuous fitted upper panel with darts, folds and a lace top edge.
def neckline(a):
    t=abs(cos(a))
    return 125.777+4.333*ease(t*1.32)+1.014*cos(a)-.873*t*t
def bodice(a,t):
    y=mix(103.173,neckline(a),t)
    fold=.401*sin(a*16+.831*t)+.18*cos(a*21-t*1.893)
    x=(13.74+1.617*sin(t*pi*.686)+fold*t)*sin(a)
    d=10.137+1.146*t+1.511*g(t,.732,.29)*max(0,cos(a))
    z=.331+.623*sin(pi*t)+cos(a)*(d+fold*.728)
    return V((x,y,z))
sew([[bodice(a,i/16) for a in circle(80)] for i in range(17)],trunk,
    lambda p,t,a:blend(0xbbd2eb,0xfffdf5,.648+.314*sin(a*16+.831*t)+.132*cos(a*21-t*1.893)),BLOUSE,True)
def frill(a,t):
    p=bodice(a,.87+.143*t)
    ripple=cos(a*40+t*.581)
    lift=.55+(1-t)*(.845+.643*ripple)
    return p+V((sin(a)*lift,.2*ripple*(1-t),cos(a)*lift))
sew([[frill(a,i/3) for a in circle(160)] for i in range(4)],trunk,
    lambda p,t,a:blend(0x99b5d5,0xffffff,.631+.342*cos(a*40+t*.581)),LACE,False,.48)
tube([frill(a,1) for a in [*circle(80),T]],.249,white,trunk,BLOUSE,6,1,(0,1,0),line=.43)
tube([frill(a,.06) for a in [*circle(160),T]],.121,0x7188aa,trunk,BLOUSE,5,1,(0,1,0),line=.19)
# Fine embroidered straps and golden adjusters.
for a in [-1,1]:
    strap=[(11.538*a,128.445,8.231),(11.943*a,131.994,6.911),
           (12.27*a,135.818,5.643),(12.641*a,138.16,2.833),(12.409*a,138.694,-.626),
           (11.735*a,137.572,-4.227),(10.689*a,134.637,-6.412),(10.011*a,127.13,-8.311)]
    tube(strap,1.08,white,trunk,DRESS,10,3,lambda t:(0,sin(t*pi),cos(t*pi)),.369)
    for k in [-1,1]:
        tube([V(p)+V((.885*k,.112,0)) for p in strap],.147,0xbfcee4,trunk,LACE,6,3,line=.22)
    for j in [0,1]:
        y=131.836+1.152*j; z=7.389-.377*j
        tube([(a*10.854,y,z),(a*13.178,y+.112,z-.376)],.173,gold,trunk,METAL,7,2)
    disk((a*12.029,132.454,7.194),.361,.364,.396,gold,trunk,METAL,8,6)
# Pale satin sash at the waist and a little navy piping.
for t1,t2,r,c in [(101.543,106.98,.12,0xcfdfef),(101.581,102.145,.27,0x6081a2),(106.334,106.71,.32,0xf5fbff)]:
    profiles([(y,0,.194,14.752+.052*(y-104)**2+r,10.996+.028*(y-104)**2+r) for y in [t1,(t1+t2)*.5,t2]],c,trunk,DRESS,44,1)

select('10 • Nœuds et rubans')
def bow(origin,scale,sign,joint):
    o=V(origin)
    def f(x,y,z):
        return o+V((x,y,z*sign))*scale
    for a in [-1,1]:
        path=[f(x*a,y,z) for x,y,z in [(0,0,.476),(4.38,1.221,1.903),
              (8.659,2.194,2.488),(10.297,1.683,1.833),(9.033,.609,.723),(4.731,-.149,.019),(.787,0,.297)]]
        tube(path,[i*scale for i in [1.476,2.957,3.396,3.023,2.44,2.14,1.266]],lambda p,t,a:blend(0xa6c0df,white,.68+.31*cos(a)),
             joint,BLOUSE,10,3,(0,0,sign),.321,.627)
        tube([f(x*a,y,z) for x,y,z in [(1.076,.019,1.133),(5.113,1.337,2.937),(9.298,3.213,3.298)]],
             [.04*scale,.294*scale,.011],0x93afce,joint,DRESS,6,3,line=0)
        if sign>0:
            tube([f(x*a,y,z) for x,y,z in [(0,0,0),(2.6,-4.9,1.87),(4.291,-9.873,3.253),(6.021,-14.728,2.642)]],
                 1.94*scale,white,joint,DRESS,8,3,(0,0,1),.177)
    disk(f(0,0,1.331),2.742*scale,2.354*scale,2.146*scale,white,joint,LACE,18,8)
    disk(f(0,0,3.423),.804*scale,.868*scale,.354*scale,gold,joint,METAL,12,7)
bow((0,129.877,12.266),.51,1,'chest')
bow((0,104.398,-11.162),1,-1,'spine')
for a,s in [(-1,'L'),(1,'R')]:
    path=[(1.134*a,104.349,-11.748),(3.916*a,100.381,-13.471),
          (7.968*a,93.459,-15.683),(9.618*a,85.706,-17.799),(12.243*a,78.317,-20.202)]
    tube(path,[1.82,2.978,3.149,3.033,3.343],white,'ribbon'+s,DRESS,10,4,(0,0,-1),.128)
    for d in [-1,1]:
        tube([V(p)+V((d*off,.08*d,-.287)) for p,off in zip(path,[1.31,2.291,2.594,2.381,2.635])],
             .166,0x6892b4,'ribbon'+s,DRESS,6,4,line=0)

# Editable, rigged Blender master and compact, quantized mesh for WebGL.
def export():
    scene=bpy.context.scene
    bpy.context.preferences.filepaths.save_version=0
    arm=bpy.data.armatures.new('Léa • Armature')
    rig=bpy.data.objects.new('Léa',arm)
    scene.collection.objects.link(rig)
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    joints={}
    for name,(parent,coord) in bones.items():
        b=arm.edit_bones.new(name)
        b.head=to_blender(coord)
        child=next((v for par,v in bones.values() if par==name),None)
        direction=to_blender(child-coord) if child is not None else V((0,0,.048))
        if name in ['neck','chest','spine','hips','head']:
            direction=V((0,0,.097))
        b.tail=b.head+direction
        if parent:b.parent=joints[parent]
        joints[name]=b
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.display_type='STICK'
    rig.show_in_front=False
    mat=bpy.data.materials.new('Gouache • couleurs par sommet')
    mat.use_nodes=True
    vcol=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    vcol.layer_name='Paint'
    vcol.location=(-505,190)
    surface=mat.node_tree.nodes.get('Principled BSDF')
    mat.node_tree.links.new(vcol.outputs['Color'],surface.inputs['Base Color'])
    surface.inputs['Roughness'].default_value=.63
    buf=bytearray()
    indices=[]
    vertexCount=0
    jointIndex={key:i for i,key in enumerate(bones)}
    for label,(pts,fs,cs,ws,ts) in parts.items():
        mesh=bpy.data.meshes.new(label)
        mesh.from_pydata([to_blender(v) for v in pts],[],fs)
        mesh.update()
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
        mesh.update()
        layer=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
        obj=bpy.data.objects.new(label,mesh)
        scene.collection.objects.link(obj)
        obj.parent=rig
        mesh.materials.append(mat)
        modifier=obj.modifiers.new('Squelette','ARMATURE')
        modifier.object=rig
        groups={b:obj.vertex_groups.new(name=b) for b in bones}
        batches={}
        for v in mesh.vertices:
            i=v.index
            p=from_blender(v.co)
            c=rgb(cs[i])
            layer.data[i].color_srgb=(*(n/255 for n in c),1.)
            w=ws[i]
            b1,b2,t=(w,w,0) if isinstance(w,str) else w
            if t<1:batches.setdefault((b1,round(255*(1-t))),[]).append(i)
            if t>0:batches.setdefault((b2,round(255*t)),[]).append(i)
            n=from_blender(v.normal)
            kind,line=ts[i]
            buf.extend(struct.pack('<hhhbbbBBBBBBBB',*(round(x*10000) for x in p),
                  *(round(x*127) for x in n),*c,kind,jointIndex[b1],jointIndex[b2],round(255*t),round(255*line)))
        for (bone,amt),indicesInGroup in batches.items():
            obj.vertex_groups[bone].add(indicesInGroup,amt/255,'REPLACE')
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            indices.extend(i+vertexCount for i in tri.vertices)
        vertexCount+=len(pts)
        print(label,len(pts),len(mesh.loop_triangles))
    while len(buf)%4:buf.append(0)
    width=2 if vertexCount<65536 else 4
    meta={'points':vertexCount,'offset':len(buf),'width':width,
          'bones':[[k,parent,*[round(x*.01,6) for x in p]] for k,(parent,p) in bones.items()]}
    print('Léa:',vertexCount,'points,',len(indices)//3,'triangles')
    buf.extend(struct.pack('<%d%s'%(len(indices),'H' if width==2 else 'I'),*indices))
    import zlib
    (OUT/'lea.bin').write_bytes(zlib.compress(buf,9))
    (OUT/'lea-rig.json').write_text(json.dumps(meta,indent=2))
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='VERTEX'
            space.overlay.show_overlays=False
            space.region_3d.view_distance=2.964
            space.region_3d.view_location=V((0,0,.901))
            from mathutils import Euler
            space.region_3d.view_rotation=Euler((1.492,0,.405)).to_quaternion()
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/Lea.blend'),compress=True)
if __name__=='__main__':export()
