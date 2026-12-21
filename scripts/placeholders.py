"""Renders the temporary material images in public/img. Replace them with real photos."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
N=1200
Y,X=np.mgrid[0:N,0:N].astype(np.float32)
rng=np.random.default_rng(7)
def col(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)/255
def noise(scale):
    n=rng.random((N//scale+3,N//scale+3)).astype(np.float32)
    return zoom(n,scale,order=3)[:N,:N]-.5
def fbm(): return noise(160)+noise(60)*.5+noise(20)*.25+noise(5)*.12
def flat(c): return np.ones((N,N,3),np.float32)*col(c)
def render(name,alb,h,spec=.08,sh=12,amb=.42):
    h=gaussian_filter(h,.8)
    gy,gx=np.gradient(h)
    n=np.dstack([-gx,-gy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array([-.55,-.65,.55]); L/=np.linalg.norm(L)
    d=np.clip(n@L,0,1)
    # cast shadows toward the lower right
    sd=np.zeros_like(h)
    for s in (4,8,14,22,32,46):
        sd=np.maximum(sd,np.roll(h,(s,s),(0,1))-h-s*.95)
    sd=gaussian_filter(np.clip(sd/14,0,1),2)
    ao=np.clip(1+(h-gaussian_filter(h,14))/45,.55,1.08)
    H=(L+[0,0,1]); H/=np.linalg.norm(H)
    sp=np.clip(n@H,0,1)**sh*spec
    c=alb*((amb+(1-amb)*1.25*d*(1-.75*sd))*ao)[...,None]+(sp*(1-sd))[...,None]
    r=np.hypot(X-N*.38,Y-N*.34)/N
    c*=np.clip(1.08-.42*r**1.6,0,1.2)[...,None]
    c+=(rng.random((N,N))-.5)[...,None]*.025
    Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(f'public/img/{name}.jpg',quality=80,optimize=True,progressive=True)
    print(name)
def stamp(h,alb,cx,cy,a,b,th,z,thick,color,ridges=0,seam=False,rough=0):
    R=int(max(a,b))+2
    x0,x1=max(0,int(cx)-R),min(N,int(cx)+R); y0,y1=max(0,int(cy)-R),min(N,int(cy)+R)
    if x1<=x0 or y1<=y0: return
    dx=X[y0:y1,x0:x1]-cx; dy=Y[y0:y1,x0:x1]-cy
    u=dx*np.cos(th)+dy*np.sin(th); v=-dx*np.sin(th)+dy*np.cos(th)
    q=1-(u/a)**2-(v/b)**2
    zz=z+thick*np.sqrt(np.clip(q,0,1))
    if ridges: zz=zz-np.abs(np.sin(v/b*ridges))*thick*.12
    if seam: zz=zz-np.exp(-(v/(b*.1))**2)*thick*.28
    if rough: zz=zz+noise_patch[y0:y1,x0:x1]*rough
    m=(q>0)&(zz>h[y0:y1,x0:x1])
    h[y0:y1,x0:x1][m]=zz[m]
    alb[y0:y1,x0:x1][m]=color
noise_patch=noise(6)+noise(3)*.5
def grains(name,colors,a,b,thick,spacing,layers=3,**kw):
    spec=kw.pop('spec',.14)
    h=fbm()*30; alb=flat(colors[0])*.35
    for l in range(layers):
        for gy in np.arange(-a,N+a,spacing):
            for gx in np.arange(-a,N+a,spacing):
                c=col(colors[rng.integers(len(colors))])*rng.uniform(.86,1.12)
                s=rng.uniform(.84,1.14)
                stamp(h,alb,gx+rng.uniform(-.5,.5)*spacing,gy+rng.uniform(-.5,.5)*spacing,a*s,b*s,rng.uniform(0,np.pi),l*thick*.55+rng.uniform(0,thick*.4),thick*s,c,**kw)
    render(name,alb,h,spec=spec,sh=22)
def powder(name,c1,c2,peaks):
    h=fbm()*26
    for px,py,r,z in peaks:
        d=np.hypot(X-px*N,Y-py*N)/(r*N)
        h=np.maximum(h,z*np.clip(1-d,0,1)**1.15+fbm()*18)
    h+=noise(3)*3.5+noise(9)*5+noise(28)*9
    t=np.clip(fbm()*.9+.5+noise(3)*.5,0,1)[...,None]
    render(name,col(c1)*(1-t)+col(c2)*t,h,spec=.02,amb=.5)

powder('turmeric','#b96d00','#f2ad0c',[(.34,.4,.55,330),(.85,.82,.4,200)])
powder('chilli','#6e0d05','#c22d10',[(.64,.55,.56,340),(.08,.9,.36,170)])
grains('pepper',['#2e241c','#44362a','#1c1712','#58452f'],27,26,25,46,rough=14)
grains('cumin',['#8a6a36','#a5824a','#6f5328','#b59458'],46,9,9,29,layers=4,ridges=7)
grains('cardamom',['#7f8f45','#95a355','#68793a','#a9ad66'],52,29,27,66,ridges=9)
grains('wheat',['#c29148','#d7aa5d','#a87835','#e0bb72'],30,13,13,31,seam=True)
grains('rice',['#e9e1cc','#f4eedd','#ddd2b8'],34,9,9,23,layers=4,spec=.2)
grains('chickpea',['#c9a161','#d8b574','#b88c4e'],34,31,29,58,rough=9)
grains('groundnut',['#9c4a34','#b25d41','#843a2a','#c17a55'],40,27,25,55,spec=.22)

# jute weave
def weave(name,c1,c2,p,amp):
    jx=gaussian_filter(noise(24),3)*p*.45; jy=gaussian_filter(noise(30),3)*p*.45
    u=(X+jx)/p; v=(Y+jy)/p
    over=((np.floor(u)+np.floor(v))%2)
    wa=np.sin(np.pi*(u%1))**.6; wb=np.sin(np.pi*(v%1))**.6
    a=wa*(.65+.35*np.sin(np.pi*(v%1))*(over*2-1)); b=wb*(.65-.35*np.sin(np.pi*(u%1))*(over*2-1))
    top=a>b
    fib=gaussian_filter(rng.random((N,N)),(5,.6))-.5; fib2=gaussian_filter(rng.random((N,N)),(.6,5))-.5
    f=np.where(top,fib,fib2)
    h=np.maximum(a,b)*amp+f*amp*1.2+fbm()*26
    t=np.clip(.5+f*3+fbm()*.4,0,1)[...,None]
    render(name,(col(c1)*(1-t)+col(c2)*t),h,spec=.03)
weave('jute','#8b6a3f','#c6a373',34,15)
weave('cotton','#cfc6b2','#eee8da',16,6)

# corrugated rolls
h=fbm()*6; alb=flat('#3b2a18')
for cx,cy,R in [(330,330,360),(950,250,300),(880,880,350),(240,960,280),(1210,560,170),(590,690,130)]:
    r=np.hypot(X-cx,Y-cy); th=np.arctan2(Y-cy,X-cx)
    m=r<R
    ring=((r+th/(2*np.pi)*30)%30)/30
    flute=np.abs(np.sin(th*(r//30*30+15)/9))
    z=np.where(ring<.28,70,np.where(np.abs((ring-.28)/.72-flute)<.2,64,18)).astype(np.float32)
    z[r<R*.13]=0
    h[m]=z[m]; alb[m]=col('#b98d57')
    alb[m&(z<30)]=col('#5a4124')
render('corrugated',alb*(1+noise(4)*.22)[...,None],h,spec=.03)

# coiled basket
cx,cy=N*.58,N*.56
r=np.hypot(X-cx,Y-cy); th=np.arctan2(Y-cy,X-cx)
P=62; s=(r+th/(2*np.pi)*P)/P
coil=np.sin(np.pi*(s%1))**.55
k=np.floor(s); st=((th*(k*P+30)/30+k*.5)%1)
wrap=np.sin(np.pi*st)**.35
dark=((np.floor((th+np.pi)/(2*np.pi)*20)%2==0)&(k>6)&(k<10))|(k==13)
alb=np.where(dark[...,None],col('#4a2a17'),col('#cda25f'))*(1+noise(4)*.3)[...,None]
render('basket',alb.astype(np.float32),coil*34+wrap*7+r*.04,spec=.14)

# hammered brass
h=np.zeros((N,N),np.float32)+60
for gy in range(0,N+80,74):
    for i,gx in enumerate(range(0,N+80,80)):
        px=gx+(40 if (gy//74)%2 else 0)+rng.uniform(-9,9); py=gy+rng.uniform(-9,9)
        x0,x1=max(0,int(px)-52),min(N,int(px)+52); y0,y1=max(0,int(py)-52),min(N,int(py)+52)
        if x1<=x0 or y1<=y0: continue
        q=np.clip(1-((X[y0:y1,x0:x1]-px)**2+(Y[y0:y1,x0:x1]-py)**2)/50**2,0,1)
        h[y0:y1,x0:x1]=np.minimum(h[y0:y1,x0:x1],60-q*15)
alb=flat('#a87c2e')*(1+fbm()*.35)[...,None]
render('brass',alb,h+noise(3),spec=.55,amb=.35)

# block print
alb=flat('#e8e0cd'); P=200
u=(X+P/2)%P-P/2; v=(Y+P/2)%P-P/2
rr=np.hypot(u,v); tt=np.arctan2(v,u)
alb[(rr<62*(.62+.38*np.abs(np.cos(tt*4))))]=col('#7a2318')
alb[rr<26]=col('#e8e0cd'); alb[rr<13]=col('#14264f')
u2=X%P-P/2; v2=Y%P-P/2
alb[(np.abs(u2)+np.abs(v2))<30]=col('#14264f')
alb[(np.abs(np.hypot(u,v)-82)<3)&(np.sin(tt*28)>0)]=col('#14264f')
alb=alb*(1-np.clip(noise(5)*.5+noise(2)*.4,0,.4))[...,None]+col('#e8e0cd')*np.clip(noise(5)*.5+noise(2)*.4,0,.4)[...,None]
fold=np.sin((X*1.0+Y*.45)/150+fbm()*1.2)*30
render('blockprint',alb.astype(np.float32),fold+(np.sin(X*1.1)+np.sin(Y*1.1))*.7,spec=.02,amb=.55)

# areca leaf plates
h=fbm()*5; alb=flat('#2f3a29')*(1+noise(8)*.2)[...,None]
streak=gaussian_filter(rng.random((N,N)),(1.2,28)); streak=(streak-streak.mean())/streak.std()
for k,(cx,cy,R) in enumerate([(790,300,330),(390,720,430),(1090,1030,310)]):
    r=np.hypot(X-cx,Y-cy)+fbm()*7; m=r<R
    t=r/R
    z=70+k*18+np.where(t<.7,0,np.where(t<.84,(t-.7)/.14*48,48-(t-.84)*60))+streak*1.4
    h[m]=z[m]
    base=col('#caa670')*(1+streak*.075+fbm()*.35)[...,None]
    base=base*np.where(noise(5)+noise(30)>.55,.72,1)[...,None]
    alb[m]=base[m]
render('areca',alb.astype(np.float32),h,spec=.06)

# bamboo cut ends
h=np.zeros((N,N),np.float32); alb=flat('#241a0e')
row=0
for gy in range(30,N+80,104):
    for gx in range(30+(60 if row%2 else 0),N+80,120):
        cx,cy=gx+rng.uniform(-7,7),gy+rng.uniform(-7,7); R=rng.uniform(50,61)
        r=np.hypot(X-cx,Y-cy); m=r<R; rim=m&(r>R*.58); hole=r<=R*.58
        c=col(['#d3b06d','#c39d58','#ddbd7e','#b78f4d'][rng.integers(4)])
        alb[rim]=c; h[rim]=46; alb[m&(r>R*.9)]=c*.65; alb[hole]=col('#3a2a15'); h[hole]=8
    row+=1
render('bamboo',alb*(1+noise(3)*.3+noise(14)*.2)[...,None],h+noise(4)*3,spec=.08)
