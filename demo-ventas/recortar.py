"""Recorta los cuadros de storyboard_2 y genera las texturas de media/. Requiere: pip install numpy pillow"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import pathlib
D=pathlib.Path(__file__).resolve().parent
S=str(D.parent/"design/storyboard/storyboard_2")+"/"
O=str(D/"media")+"/"
op=lambda f:Image.open(S+f).convert("RGB")
blur=lambda im,r:im.filter(ImageFilter.GaussianBlur(r))
def poly(size,pts,soft=1.6):
    m=Image.new("L",size,0);ImageDraw.Draw(m).polygon(pts,fill=255)
    return blur(m,soft)
def inflate(mask,radii):
    # suma de desenfoques: relieve convexo barato
    w,h=mask.size;s=mask.resize((w//4,h//4));base=np.asarray(s,float)/255
    acc=0
    for r in radii: acc=acc+np.clip(np.asarray(blur(s,r/4),float)/255*2-1,0,1)
    acc=np.sqrt(acc/len(radii))*(base>.5)
    im=Image.fromarray((acc/acc.max()*255).astype("uint8"))
    return blur(im,3).resize((w,h),Image.BICUBIC)
def tighten(img,m,ref,t0,t1):
    "recorta el fondo oscuro que queda en el borde del polígono"
    a=np.asarray(img,float);d=np.abs(a-np.array(ref)).max(2)
    k=np.clip((np.asarray(blur(Image.fromarray(np.clip(d,0,255).astype('uint8')),1.5),float)-t0)/(t1-t0),0,1)
    core=np.asarray(m.filter(ImageFilter.MinFilter(15)),float)/255
    return Image.fromarray((np.asarray(m,float)*np.maximum(core,k)).astype("uint8"))
# --- roca
box=(1000,350,2300,1400);A=op("01_roca.jpeg").crop(box);B=op("02_roca_apertura.jpeg").crop(box)
R=[(530,268),(532,240),(560,205),(640,170),(700,128),(760,100),(815,90),(865,66),(910,60),(940,78),(975,103),(1003,104),(1032,128),(1062,168),(1088,213),(1120,243),(1138,273),(1168,306),(1203,348),(1243,398),(1253,455),(1248,492),(1230,542),(1222,602),(1197,658),(1167,703),(1152,748),(1112,803),(1087,853),(1042,882),(992,908),(962,942),(915,964),(870,960),(820,960),(760,954),(700,947),(660,924),(620,920),(603,895),(600,850),(590,790),(585,740),(590,690),(585,650),(567,625),(552,600),(547,570),(540,520),(525,470),(505,440),(498,400),(500,360),(488,320),(490,295)]
L=[(515,218),(530,245),(545,275),(515,300),(515,320),(520,360),(520,400),(525,440),(545,470),(560,520),(568,570),(575,610),(600,640),(610,700),(605,760),(612,820),(608,890),(575,907),(500,914),(430,920),(370,917),(310,920),(270,914),(235,892),(215,872),(190,870),(145,860),(108,827),(83,792),(73,755),(76,718),(90,678),(98,643),(123,623),(126,588),(143,548),(168,498),(208,463),(228,398),(263,358),(278,318),(318,288),(360,270),(410,260),(440,236),(480,223)]
mr=poly(A.size,R);ml=poly(A.size,L)
ml=Image.fromarray(np.maximum(np.asarray(ml),np.asarray(poly(A.size,[(500,222),(560,204),(585,215),(560,300),(505,300)]))))
sil=Image.fromarray(np.maximum(np.asarray(mr),np.asarray(ml)))
sil=Image.fromarray(np.maximum(np.asarray(sil),np.asarray(poly(A.size,[(505,222),(560,206),(560,300),(505,300)]))))
sil=tighten(A,sil,(38,39,46),10,26)
h=inflate(sil,(60,140,260))
lum=np.asarray(blur(A.convert("L"),5),float);d=lum-np.asarray(blur(A.convert("L"),40),float)
h=Image.fromarray(np.clip(np.asarray(h,float)*.86+d*.14,0,255).astype("uint8"))
# borde de fractura: se sigue la grieta real del cuadro 02 (paso de oscuro a claro) y se le suma irregularidad
g=np.asarray(blur(B.convert("L"),2),float);borde=np.asarray(mr)>127
guia=np.array([np.argmax(f) if f.any() else -1 for f in borde]);y0,y1=250,925
gx=np.zeros_like(g);gx[:,4:-4]=g[:,8:]-g[:,:-8]
K=26;coste=np.array([[-gx[y,guia[y]+k]+abs(k)*.35 for k in range(-K,K+1)] for y in range(y0,y1)])
ac=coste.copy();de=np.zeros(coste.shape,int)
for i in range(1,len(ac)):
    for k in range(2*K+1):
        lo=max(0,k-2);j=lo+int(np.argmin(ac[i-1][lo:k+3]+np.abs(np.arange(lo,min(2*K+1,k+3))-k)*2));ac[i,k]+=ac[i-1,j]+abs(j-k)*2;de[i,k]=j
k=int(np.argmin(ac[-1]));cam=[]
for i in range(len(ac)-1,-1,-1): cam.append(k-K);k=de[i,k]
rng=np.random.default_rng(4)
def fractal(n,amps):
    return sum(np.interp(np.arange(n),np.arange(0,n+p,p),rng.uniform(-1,1,len(np.arange(0,n+p,p))))*a for p,a in amps)
n=y1-y0;der=guia[y0:y1]+np.array(cam[::-1])+fractal(n,((46,5),(17,4),(6,2)))
izq=der-10-np.abs(fractal(n,((70,16),(24,9),(8,4))))-np.interp(np.arange(n),[0,70],[34,0])
X=np.arange(A.size[0])[None,:]
MR=np.asarray(mr,float).copy();ML=np.asarray(ml,float).copy()
Y=np.arange(y0,y1);suave=lambda e:np.clip((X-e[:,None])/2+.5,0,1)
zona=X<700                                              # solo el lado de la grieta
MR[Y]=np.where(zona,np.maximum(MR[Y],255*(X>der[:,None]-1)*(X<der[:,None]+60)*(np.asarray(ml)[Y]>127))*suave(der),MR[Y])
arriba=izq[0]-(y0-np.arange(y0))*1.5+fractal(y0,((14,5),(5,2)))   # la punta se rompe en diagonal
fuera=np.concatenate([suave(arriba),suave(izq),np.repeat(suave(izq)[-1:],A.size[1]-y1,0)])
ML=ML*(1-fuera*.42)                                     # nivel medio: zona que solo existe con la roca cerrada
mr,ml=[Image.fromarray(np.clip(m,0,255).astype("uint8")) for m in(MR,ML)]
T=lambda m:Image.fromarray(np.minimum(np.asarray(m),np.asarray(sil)))
aux=Image.merge("RGB",(h,T(mr),T(ml)))
aux.resize((650,525),Image.LANCZOS).save(O+"roca-aux.webp",lossless=True)
# G = pieza derecha, B = pieza izquierda
A.save(O+"roca-1.webp",quality=86);B.save(O+"roca-2.webp",quality=86)
# --- muestras
src=op("03_roca_transformacion.jpeg")
P={"suelo":(180,288,[(107,112),(180,106),(235,101),(290,102),(345,105),(400,104),(455,112),(457,172),(430,255),(402,335),(395,345),(110,347),(34,345),(29,290),(66,205),(72,175)]),
"aridos":(660,262,[(70,92),(110,82),(165,78),(215,82),(260,76),(300,78),(345,80),(390,86),(420,98),(422,170),(407,285),(398,347),(300,349),(180,350),(40,348),(22,320),(22,240),(38,185),(55,130)]),
"hormigon":(1130,212,[(45,56),(110,50),(190,51),(235,61),(270,49),(355,51),(388,68),(398,200),(399,330),(360,347),(290,342),(200,339),(110,347),(50,345),(33,327),(30,215),(38,140)]),
"asfalto":(1590,245,[(28,96),(80,79),(180,77),(250,76),(340,82),(372,105),(385,150),(414,230),(414,290),(407,325),(370,346),(270,348),(170,350),(60,343),(42,322),(40,280),(22,180)]),
"acero":(2010,318,[(37,130),(240,128),(300,95),(345,68),(370,69),(395,85),(403,115),(390,145),(410,185),(474,325),(474,346),(100,348),(95,325),(35,150)])}
sheet=Image.new("RGB",(1500,800));sa=Image.new("RGB",(1500,800))
for i,(k,(x,hy,p)) in enumerate(P.items()):
    c=src.crop((x,930,x+500,1330));m=poly(c.size,p,1.3)
    if k in("suelo","aridos","hormigon"): m=tighten(c,m,(40,43,52),14,34)
    y=np.arange(400)[:,None]*np.ones((1,500))
    z=np.where(y>hy,1.0,1-(hy-y)/(hy-50))           # cara frontal vertical, cara superior que se aleja
    l=c.convert("L");dt=np.asarray(blur(l,2),float)-np.asarray(blur(l,16),float)
    z=np.clip(z*215+20+dt*.35,0,255).astype("uint8")
    a=Image.merge("RGB",(blur(Image.fromarray(z),2),m,m))
    q=((i%3)*500,(i//3)*400);sheet.paste(c,q);sa.paste(a,q)
sheet.save(O+"muestras.webp",quality=88);sa.save(O+"muestras-aux.webp",lossless=True)
# --- miniaturas de las muestras para el cotizador, con fondo transparente
for i in range(5):
    x,y=(i%3)*500,(i//3)*400+40;caja=(x,y,x+500,y+320)
    t=sheet.crop(caja).convert("RGB");t.putalpha(sa.split()[1].crop(caja));t.save(O+f"muestra-{i+1}.webp",quality=84)
# --- macro: se quita la retícula dibujada para redibujarla en vivo
M=np.asarray(op("04_br.jpeg").crop((60,130,1290,1450)),float).copy();H,W,_=M.shape
def vfix(x,w,y0,y1):
    a=M[y0:y1,x-w-3:x-w].mean(1);b=M[y0:y1,x+w+1:x+w+4].mean(1)
    for j in range(-w,w+1):
        t=(j+w+1)/(2*w+2);sh=M[y0:y1,min(W-1,x+j+2*w+2)]
        M[y0:y1,x+j]=.75*(a*(1-t)+b*t)+.25*sh
def hfix(y,w,x0,x1):
    a=M[y-w-3:y-w,x0:x1].mean(0);b=M[y+w+1:y+w+4,x0:x1].mean(0)
    for j in range(-w,w+1):
        t=(j+w+1)/(2*w+2);sh=M[min(H-1,y+j+2*w+2),x0:x1]
        M[y+j,x0:x1]=.75*(a*(1-t)+b*t)+.25*sh
for y0,y1 in((262,380),(874,992)):
    vfix(252,7,y0,y1);vfix(971,7,y0,y1)
for x0,x1 in((245,354),(870,979)):
    hfix(267,7,x0,x1);hfix(986,7,x0,x1)
for x,y0,y1 in((476,498,566),(748,498,566),(476,684,754),(748,684,754),(525,541,584),(700,541,584),(525,668,711),(700,668,711)): vfix(x,4,y0,y1)
for y,s in((502,((472,540),(685,752))),(750,((472,540),(683,752))),(545,((521,563),(658,704))),(707,((521,563),(660,704)))):
    for x0,x1 in s: hfix(y,4,x0,x1)
for x in(252,432,612,792,972): vfix(x,3,0,H)
for y in(266,446,626,806,986): hfix(y,3,0,W)
m=Image.fromarray(np.clip(M,0,255).astype("uint8")).crop((14,16,1210,1310));m.save(O+"macro.webp",quality=86)
# --- hormigón
op("05.jpeg").crop((0,510,1330,1110)).resize((1024,512),Image.LANCZOS).save(O+"hormigon.webp",quality=84)
# --- miniaturas del storyboard
for i,f in enumerate(["01_roca","02_roca_apertura","03_roca_transformacion","04_br","05","06"]):
    op(f+".jpeg").resize((320,180),Image.LANCZOS).save(O+f"sb-{i+1}.webp",quality=74)
