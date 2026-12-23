
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

/* assets are loaded from the assets/ folder (serve the folder over http, see README.md) */
const ASSET=async n=>new Uint8Array(await (await fetch('assets/'+n)).arrayBuffer());
const CLIPJSON={}; /* voice notes disabled */
const MMIMGS=[{c:"Palli Cross highway",d:'assets/menu/s1_highway.jpg'},{c:"Maarigudi temple gate",d:'assets/menu/s2_temple.jpg'},{c:"Park lights at night",d:'assets/menu/s3_park_night.jpg'},{c:"Six hill curves",d:'assets/menu/s4_hill.jpg'},{c:"Drive. Get out. Walk.",d:'assets/menu/s5_market.jpg'},{c:"Run with Sheru!",d:'assets/menu/s5b_run.jpg'},{c:"Bailur City Mall",d:'assets/menu/s6_mall.jpg'},{c:"Night drive",d:'assets/menu/s7_night_road.jpg'}];

const $=id=>document.getElementById(id), V=(x,y,z)=>new THREE.Vector3(x,y,z);
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, pick=a=>a[Math.floor(rnd()*a.length)];
const sm=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const H0=x=>x<-190?-2*sm((-190-x)/150):x>190?2*sm((x-190)/150):0;
const HILL={x:-245,z:-330,R:170,top:62,h:34,x0:-430,z0:-520,step:2.5,nx:149,nz:157,g:null};
const hillAt=(x,z)=>{if(!HILL.g)return 0;const u=(x-HILL.x0)/HILL.step,v=(z-HILL.z0)/HILL.step,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=HILL.nx-1||j>=HILL.nz-1)return 0;const a=u-i,b=v-j,g=HILL.g,k=j*HILL.nx+i;return(g[k]*(1-a)+g[k+1]*a)*(1-b)+(g[k+HILL.nx]*(1-a)+g[k+HILL.nx+1]*a)*b};
const H=(x,z)=>H0(x)+hillAt(x,z);

/* ---------- renderer ---------- */
const mobile=matchMedia('(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.08;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0xb8d4ec); scene.fog=new THREE.FogExp2(0xd8cbb8,0.00145);
const camera=new THREE.PerspectiveCamera(62,1,0.5,1800);
const pm=new THREE.PMREMGenerator(renderer); const envMap=pm.fromScene(new RoomEnvironment(renderer),0.04).texture;
const hemi=new THREE.HemisphereLight(0xffe6c7,0x5f4a32,1.25); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdfb0,2.7); sun.castShadow=true;
sun.shadow.mapSize.setScalar(mobile?1024:2048); Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:220}); sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.04;
scene.add(sun,sun.target);
let baseFov=60;
function resize(){const w=$('app').clientWidth,h=$('app').clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;baseFov=w<h?74:60;camera.fov=baseFov;camera.updateProjectionMatrix()}
addEventListener('resize',resize); resize();

/* ---------- textures and batched geometry ---------- */

function canvasTex(w,h,draw,repeat=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const speckle=(base,cols,n)=>(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=pick(cols);const s=1+rnd()*3;g.fillRect(rnd()*w,rnd()*h,s,s)}};
const std=o=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,...o});
const MAT={
 paint:std({}),
 glass:std({roughness:.08,metalness:.7,envMap,envMapIntensity:.9}),
 wall:std({map:canvasTex(256,256,speckle('#eeeae2',['#e2ddd2','#f8f5ee','#d9d3c6'],2600))}),
 asphalt:std({map:canvasTex(256,256,speckle('#45474b',['#3f4145','#4d4f53','#595a5e','#3a3c40'],3500)),roughness:.92}),
 soil:std({map:canvasTex(256,256,speckle('#9c5836',['#8a4a2c','#b06a44','#c08a66','#77402a'],4500))}),
 grass:std({map:canvasTex(256,256,speckle('#507a34',['#436a2b','#619040','#769a48','#385a26'],6000))}),
 tile:std({map:canvasTex(128,128,g=>{g.fillStyle='#ad4a2a';g.fillRect(0,0,128,128);for(let x=0;x<128;x+=16){g.fillStyle='#c8603a';g.fillRect(x+4,0,7,128);g.fillStyle='#7d311c';g.fillRect(x+14,0,2,128)}g.fillStyle='rgba(60,20,10,.45)';for(let y=0;y<128;y+=32)g.fillRect(0,y,128,4)}),side:THREE.DoubleSide}),
 laterite:std({map:canvasTex(256,256,(g,w,h)=>{speckle('#96492e',['#7d3a24','#ab5b3b','#63301f','#b56c4a'],3500)(g,w,h);g.fillStyle='#b39a86';for(let r=0;r<8;r++){g.fillRect(0,r*32,256,3);for(let c=0;c<5;c++)g.fillRect((c*64+(r%2)*32)%256,r*32,3,32)}})}),
 lamp:new THREE.MeshStandardMaterial({vertexColors:true,emissive:0xffd27a,emissiveIntensity:.15})
};
for(const[k,f,u]of[['asphalt',-1,-2],['soil',-1,-1],['paint',-2,-4]])Object.assign(MAT[k],{polygonOffset:true,polygonOffsetFactor:f,polygonOffsetUnits:u});
const SCALE={wall:4,asphalt:6,soil:6,grass:9,tile:2.2,laterite:2.4};
const buckets=new Map(), col=new THREE.Color();
function tri(pts,color,mat){
 const [a,b,c]=pts, key=mat+':'+Math.floor((a.x+500)/130)+':'+Math.floor((a.z+500)/180);
 let B=buckets.get(key); if(!B){B={mat,p:[],n:[],u:[],c:[]};buckets.set(key,B)}
 const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize(), s=SCALE[mat]||1;
 const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z); col.set(color);
 for(const v of pts){B.p.push(v.x,v.y,v.z);B.n.push(n.x,n.y,n.z);B.c.push(col.r,col.g,col.b);
  if(ay>=ax&&ay>=az)B.u.push(v.x/s,v.z/s);else if(ax>az)B.u.push(v.z/s,v.y/s);else B.u.push(v.x/s,v.y/s)}
}
const quad=(a,b,c,d,color,mat)=>{tri([a,b,c],color,mat);tri([a,c,d],color,mat)};
function flush(){for(const B of buckets.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(B.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(B.c,3));
 const m=new THREE.Mesh(g,MAT[B.mat]);m.receiveShadow=true;m.castShadow=!['asphalt','soil','grass'].includes(B.mat);scene.add(m)}buckets.clear()}

/* a local frame: front faces +Z, ry turns it, origin sits on the ground */
class Frame{
 constructor(x,z,ry=0,y=H(x,z)){this.x=x;this.z=z;this.y=y;this.ry=ry;this.c=Math.cos(ry);this.s=Math.sin(ry)}
 P(x,y,z){return V(this.x+x*this.c+z*this.s,this.y+y,this.z-x*this.s+z*this.c)}
 poly(pts,color,mat='paint'){const q=pts.map(p=>this.P(...p));for(let i=1;i<q.length-1;i++)tri([q[0],q[i],q[i+1]],color,mat)}
 box(x0,x1,y0,y1,z0,z1,color,mat='paint'){
  if(mat==='lamp')glowPts.push([this.P((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),color]);
  const F=(a,b,c,d)=>this.poly([a,b,c,d],color,mat);
  F([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);F([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);
  F([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);F([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
  F([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);
 }
 cyl(x,y,z,r0,r1,h,color,n=8,mat='paint'){if(mat==='lamp')glowPts.push([this.P(x,y+h/2,z),color]);const at=(r,yy,i)=>[x+r*Math.cos(i/n*2*Math.PI),yy,z-r*Math.sin(i/n*2*Math.PI)];
  for(let i=0;i<n;i++){this.poly([at(r0,y,i),at(r0,y,i+1),at(r1,y+h,i+1),at(r1,y+h,i)],color,mat);if(r1>.01)this.poly([[x,y+h,z],at(r1,y+h,i),at(r1,y+h,i+1)],color,mat)}}
 solid(x0,x1,z0,z1){const c=this.P((x0+x1)/2,0,(z0+z1)/2);rects.push({x:c.x,z:c.z,hw:(x1-x0)/2,hd:(z1-z0)/2,c:this.c,s:this.s})}
}
const rects=[], circles=[], nightGlow=[], glowPts=[];
const lerp=(a,b,t)=>a+(b-a)*t;
const STRING=['#ffd27a','#ff9a3c','#fff3c2','#ff5a5a','#7ad1ff','#9dff7a'];
const glowX=(F,x,y,z,c='#ffd27a')=>glowPts.push([F.P(x,y,z),c]);
function glowLine(F,x0,z0,x1,z1,y,n,sag=.3){for(let i=0;i<=n;i++){const t=i/n;glowPts.push([F.P(lerp(x0,x1,t),y-Math.sin(t*Math.PI)*sag,lerp(z0,z1,t)),STRING[i%STRING.length]])}}


/* ---------- signboards ---------- */
function signTex(title,sub,bg,fg,w=768,h=192){return canvasTex(w,h,g=>{
 const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,bg);gr.addColorStop(1,'rgba(0,0,0,0.22)');
 g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.strokeStyle='#f6c21c';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);
 g.strokeStyle='rgba(255,255,255,0.65)';g.lineWidth=2.5;g.strokeRect(15,15,w-30,h-30);
 g.textAlign='center';g.textBaseline='middle';
 const fit=(t,px,y)=>{g.font=`800 ${px}px 'Baloo Tamma 2','Noto Sans Kannada',sans-serif`;while(g.measureText(t).width>w-56&&px>16){px-=2;g.font=`800 ${px}px 'Baloo Tamma 2','Noto Sans Kannada',sans-serif`}g.fillStyle='rgba(0,0,0,0.45)';g.fillText(t,w/2+2,y+3);g.fillStyle=fg;g.fillText(t,w/2,y)};
 if(sub){fit(title,h*.40,h*.36);fit(sub,h*.25,h*.74)}else fit(title,h*.52,h*.52)},false)}
function sign(F,x,y,z,w,h,title,sub,bg='#0e5c3a',fg='#fff',turn=0){
 const t=signTex(title,sub,bg,fg,512,Math.max(64,Math.round(512*h/w)));
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.08,roughness:.6}));
 m.position.copy(F.P(x,y,z));m.rotation.y=F.ry+turn;scene.add(m);nightGlow.push(m.material)}

/* ---------- sky ---------- */
const skyTex=canvasTex(2048,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#3f7fcf');gr.addColorStop(.55,'#86b8e8');gr.addColorStop(.92,'#bfd6e6');gr.addColorStop(1,'#bfd6e6');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<70;i++){const cx=rnd()*w,cy=h*(.3+rnd()*.45),r=20+rnd()*46;for(let j=0;j<22;j++){const x=cx+(rnd()-.5)*r*4,y=cy+(rnd()-.5)*r*.7,q=r*(.35+rnd()*.5);const c=g.createRadialGradient(x,y,0,x,y,q);c.addColorStop(0,'rgba(255,255,255,.34)');c.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=c;g.fillRect(x-q,y-q,q*2,q*2)}}},false);
const sky=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16,0,Math.PI*2,0,Math.PI*.52),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-1;scene.add(sky);
/* Western Ghats style ridges around the village */
function ridge(r,hMax,color){const n=200,p=[],ix=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,h=hMax*(.45+.3*Math.sin(a*5+r)+.17*Math.sin(a*13+r*2)+.08*Math.sin(a*31));const c=Math.cos(a),sn=Math.sin(a);p.push(c*r,-4,sn*r, c*(r+60),h*.65,sn*(r+60), c*(r+130),Math.max(4,h),sn*(r+130));if(i<n){const k=i*3;for(const j of[0,1])ix.push(k+j,k+j+3,k+j+1,k+j+1,k+j+3,k+j+4)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide})))}
ridge(560,75,0x2f5a2a);ridge(760,150,0x3d6448);

/* ---------- roads ---------- */
const roads=[];
function road(name,pts,w,shoulder,sColor){
 const curve=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],0,p[1])),false,'centripetal');
 const n=Math.ceil(curve.getLength()/3), S=[];
 for(let i=0;i<=n;i++){const p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n);S.push({x:p.x,z:p.z,tx:t.x,tz:t.z,nx:t.z,nz:-t.x,d:i/n*curve.getLength()})}
 const R={name,w,shoulder,S,len:curve.getLength()};roads.push(R);
 const lift={main:.06,palli:.052,oni:.048,beedi:.044,hill:.13}[name];
 const ribbon=(o0,o1,dy,color,mat,a=0,b=S.length-1,skip)=>{for(let i=a;i<b;i++){if(skip&&skip(i))continue;const p=S[i],q=S[i+1],P=(s,o)=>V(s.x+s.nx*o,H(s.x+s.nx*o,s.z+s.nz*o)+dy,s.z+s.nz*o);quad(P(p,o1),P(p,o0),P(q,o0),P(q,o1),color,mat)}};
 ribbon(-w/2-shoulder*1.12,w/2+shoulder*1.12,lift-.035,'#8e4a2b','soil');
 ribbon(-w/2-shoulder*.45,w/2+shoulder*.45,lift-.026,sColor,'soil');
 ribbon(-w/2,w/2,lift,'#ffffff','asphalt');
 if(name!=='beedi'){const JN=[[0,6,3],[120,5.6,1],[-90,5.4,1]],onMain=i=>{const q=atX0(S[i].x);return Math.abs(S[i].z-q.z)<5.8},
   sk=side=>name==='main'?(i=>JN.some(([x,g,m])=>Math.abs(S[i].x-x)<g&&(m&(side>0?1:2)))):onMain;
  for(let i=1;i<S.length-2;i+=3)ribbon(-.09,.09,lift+.012,'#f4f1e4','paint',i,i+2,name==='main'?null:onMain);
  ribbon(w/2-.35,w/2-.20,lift+.012,'#f2c230','paint',0,S.length-1,sk(1));ribbon(-w/2+.20,-w/2+.35,lift+.012,'#f2c230','paint',0,S.length-1,sk(-1))}
 return R}
const MAINPTS=1;const main=road('main',[[-360,46],[-270,34],[-180,6],[-90,-14],[0,-26],[90,-24],[180,-6],[270,30],[360,58]],9,2.4,'#c9b39c');
function atX(x){return atX0(x)}
function atX0(x){const S=main.S;let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;S[m].x<x?lo=m:hi=m}const a=S[lo],b=S[hi],t=Math.min(1,Math.max(0,(x-a.x)/(b.x-a.x||1)));
 const L=k=>a[k]+(b[k]-a[k])*t;return{x:L('x'),z:L('z'),tx:L('tx'),tz:L('tz'),nx:L('nx'),nz:L('nz'),d:L('d')}}
const J0=atX(0),J1=atX(120),J2=atX(-90);
const palli=road('palli',[[J0.x,J0.z],[J0.x-J0.nx*30,J0.z-J0.nz*30],[10,60],[14,115],[-2,165],[12,225]],6,1.6,'#c9a58a');
const oni=road('oni',[[J1.x,J1.z],[140,J1.z-24],[162,-72],[156,-135],[182,-200]],5,1.4,'#b9744e');
const beedi=road('beedi',[[J2.x,J2.z],[-90,J2.z-28],[-62,-62],[-100,-98],[-64,-134],[-94,-166],[-80,-198]],4.5,1.2,'#b9603c');
/* six-curve road up Umikkal hill: shape the slope, then cut a level bench for the road */
const hillPts=[[atX0(-230).x,atX0(-230).z],[-230,-40],[-232,-100],[-222,-150],[-178,-170],[-232,-186],[-296,-192],[-240,-207],[-182,-212],[-236,-227],[-290,-234],[-244,-246],[-196,-254],[-220,-268],[-245,-282]];
{const dome=(x,z)=>{const t=Math.min(1,Math.max(0,(HILL.R-Math.hypot(x-HILL.x,z-HILL.z))/(HILL.R-HILL.top)));return HILL.h*(.45*t+.55*sm(t))};
 const c=new THREE.CatmullRomCurve3(hillPts.map(p=>V(p[0],0,p[1])),false,'centripetal'),n=260,P=[];for(let i=0;i<=n;i++){const p=c.getPointAt(i/n);P.push({x:p.x,z:p.z,y:dome(p.x,p.z)})}
 for(let k=0;k<6;k++){const y=P.map(p=>p.y);for(let i=1;i<n;i++)P[i].y=(y[i-1]+y[i]+y[i+1])/3}
 const g=new Float32Array(HILL.nx*HILL.nz);
 for(let j=0;j<HILL.nz;j++)for(let i=0;i<HILL.nx;i++){const x=HILL.x0+i*HILL.step,z=HILL.z0+j*HILL.step;let h=dome(x,z),bd=14,by=0;
  for(let q=0;q<n;q++){const a=P[q],b=P[q+1];if(Math.abs(a.x-x)>18||Math.abs(a.z-z)>18)continue;const dx=b.x-a.x,dz=b.z-a.z,t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(a.x+dx*t-x,a.z+dz*t-z);if(d<bd){bd=d;by=a.y+(b.y-a.y)*t}}
  if(bd<14)h=bd<5.5?by:by+(h-by)*sm((bd-5.5)/8.5);g[j*HILL.nx+i]=h}
 HILL.g=g}
const hill=road('hill',hillPts,7,1.2,'#b9603c');
const roadDist=(x,z,list=roads)=>{let best=1e9;for(const R of list)for(let i=0;i<R.S.length;i++){const s=R.S[i];const d=Math.hypot(s.x-x,s.z-z)-R.w/2;if(d<best)best=d}return best};

/* point beside the main road: side +1 is north (eastbound lane), -1 south. Front faces the road. */
function beside(x,side,off){const a=atX(x),px=a.x+a.nx*side*off,pz=a.z+a.nz*side*off;return new Frame(px,pz,Math.atan2(-a.nx*side,-a.nz*side))}

/* ---------- ground and paddy fields ---------- */
for(let j=0;j<HILL.nz-1;j++)for(let i=0;i<HILL.nx-1;i++){const x=HILL.x0+i*HILL.step,z=HILL.z0+j*HILL.step,e=HILL.step,c=[[x,z],[x,z+e],[x+e,z+e],[x+e,z]];if(!c.some(p=>hillAt(...p)>.02))continue;const q=c.map(([a,b])=>V(a,H(a,b)-.02,b));quad(q[0],q[1],q[2],q[3],hillAt(x,z)>20?'#e9ffd8':'#ffffff','grass')}
const paddies=[];
for(let x=-720;x<720;x+=8)for(let z=-720;z<720;z+=60)quad(V(x,H0(x)-.03,z),V(x,H0(x)-.03,z+60),V(x+8,H0(x+8)-.03,z+60),V(x+8,H0(x+8)-.03,z),'#ffffff','grass');
for(const [cx,cz,nx,nz] of [[-290,130,5,3],[90,110,5,3],[250,-110,4,4],[-130,90,4,3],[260,130,4,3]])
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=cx+(i-nx/2)*22,z=cz+(j-nz/2)*18;if(roadDist(x,z)<16)continue;const F=new Frame(x,z);paddies.push([x,z]);
  F.box(-10,10,-.1,.015,-8,8,pick(['#8fc04a','#a9cc52','#77ad3c','#b9c75a']));for(const[a,b,c,d]of[[-11,11,-9,-8],[-11,11,8,9],[-11,-10,-8,8],[10,11,-8,8]])F.box(a,b,-.1,.22,c,d,'#8a6844','soil')}

/* ---------- building kit ---------- */
const WALL=['#f2e6c8','#f0c46a','#9fd0c4','#eaa08c','#a8bfe4','#c9e097','#e2875a','#f6f4ee'];
const GOOD=['#c8261c','#f0b91a','#1c57b8','#1f8a42','#ef6c0d','#c22a72','#6a2b8c','#eee6d4'];
const standList=[];let tempF=null,schoolF=null;
function person(F,x,z,color){const p=F.P(x,0,z);standList.push({x:p.x,z:p.z,h:F.ry+(rnd()-.5)*.9,top:color})}
function gable(F,x0,x1,z0,z1,y,rise,wall){const zm=(z0+z1)/2,o=.7;
 F.poly([[x0-o,y-.2,z1+o],[x1+o,y-.2,z1+o],[x1+o,y+rise,zm],[x0-o,y+rise,zm]],'#ffffff','tile');
 F.poly([[x1+o,y-.2,z0-o],[x0-o,y-.2,z0-o],[x0-o,y+rise,zm],[x1+o,y+rise,zm]],'#ffffff','tile');
 for(const x of[x0,x1])F.poly([[x,y,z0],[x,y,z1],[x,y+rise*.85,zm]],wall,'wall');
 F.box(x0-o,x1+o,y+rise-.06,y+rise+.14,zm-.14,zm+.14,'#7d311c')}
/* shops: list of [title, subtitle, board colour, text colour] */
function complex(x,side,width,name,shops,{floors=2,color,off=10.2,tiled=false}={}){
 const F=beside(x,side,off),w=width/2,D=9,wall=color||pick(WALL),h=3.6*floors;
 F.box(-w,w,0,h,-D,-1.4,wall,'wall');F.box(-w,w,0,.16,-1.4,1.2,'#9d998f');
 const bw=width/shops.length;
 shops.forEach((s,i)=>{const a=-w+i*bw,b=a+bw;
  F.box(a,a+.22,0,2.8,-1.4,0,wall,'wall');F.box(b-.22,b,0,2.8,-1.4,0,wall,'wall');F.box(a+.22,b-.22,.16,2.8,-1.39,-1.35,'#1d1815');
  for(const y of[1,1.65,2.3]){F.box(a+.35,b-.35,y,y+.05,-1.35,-1.05,'#6a4424');for(let k=a+.45;k<b-.6;k+=.34)F.box(k,k+.22,y+.05,y+.2+rnd()*.3,-1.3,-1.1,pick(GOOD))}
  F.box(a+.22,b-.22,2.45,2.8,-.12,-.05,'#8d949c');for(const y of[2.54,2.66])F.box(a+.22,b-.22,y,y+.025,-.05,-.035,'#5d646c');
  F.box(a+.4,a+bw*.55,.16,1.05,-.5,.05,'#7a4d2a');
  F.box(a,b,2.8,3.6,-1.4,0,wall,'wall');
  const aw=pick(['#2f6fb3','#2e7d4f','#a8432c','#7c8790']);F.poly([[a+.08,2.72,.02],[a+.08,2.38,1.3],[b-.08,2.38,1.3],[b-.08,2.72,.02]],aw);F.poly([[b-.08,2.7,.02],[b-.08,2.36,1.3],[a+.08,2.36,1.3],[a+.08,2.7,.02]],aw);
  sign(F,(a+b)/2,3.28,.65,Math.min(bw-.3,7),Math.min(1.1,(bw-.3)/4),s[0],s[1],s[2],s[3]);
  if(rnd()<.7)person(F,a+bw*(.6+rnd()*.25),.4+rnd()*.5,pick(GOOD))});
 for(let f=1;f<floors;f++){const y=3.6*f;F.box(-w,w,y,y+3.6,-1.4,0,wall,'wall');F.box(-w,w,y,y+.16,0,.6,'#c9c4b8');
  for(let k=-w+1.4;k<w-.8;k+=2.5){F.box(k-.65,k+.65,y+1,y+2.6,0,.04,'#6a4424');F.box(k-.54,k+.54,y+1.1,y+2.5,.04,.07,'#34546e','glass')}
  F.box(-w,w,y+1,y+1.08,.54,.6,'#c2c6ca');for(let k=-w;k<w;k+=.55)F.box(k,k+.05,y+.16,y+1,.55,.59,'#9aa0a6')}
 if(tiled)gable(F,-w,w,-D,0,h,2.1,wall);else{F.box(-w,w,h,h+.6,-.25,0,wall,'wall');F.box(-w,w,h,h+.6,-D,-D+.25,wall,'wall');F.box(-w,-w+.25,h,h+.6,-D+.25,-.25,wall,'wall');F.box(w-.25,w,h,h+.6,-D+.25,-.25,wall,'wall');F.cyl(-w+1.6,h,-D+1.8,.8,.8,1.3,'#1b1b1d',10)}
 if(name){const top=h+(tiled?2.6:1.15);sign(F,0,top,tiled?.3:.02,Math.min(width*.7,9),.95,name,'',"#f4efe0",'#3a1d10')}
 F.solid(-w,w,-D,.05);
}
function house(x,z,ry){const F=new Frame(x,z,ry),w=3+rnd()*1.6,d=5+rnd()*2,c=pick(WALL);
 F.box(-w,w,0,3.1,-d,0,c,'wall');F.box(-.6,.6,0,2.2,0,.06,'#5a3319');for(const k of[-w+1,w-1])F.box(k-.55,k+.55,1,2.2,0,.06,'#34546e','glass');
 gable(F,-w,w,-d,0,3.1,1.8,c);F.box(-w,w,0,.2,0,1.6,'#a4523a');for(const k of[-w+.2,w-.2])F.cyl(k,.2,1.4,.09,.09,2.5,'#6a4424');
 F.poly([[-w-.3,3,.1],[-w-.3,2.55,2],[w+.3,2.55,2],[w+.3,3,.1]],'#ffffff','tile');F.solid(-w,w,-d,.1)}
function wallSeg(ax,az,bx,bz,h=1.5){const L=Math.hypot(bx-ax,bz-az),F=new Frame((ax+bx)/2,(az+bz)/2,Math.atan2(-(bz-az),bx-ax));F.box(-L/2,L/2,0,h,-.2,.2,'#ffffff','laterite');F.box(-L/2,L/2,h,h+.14,-.28,.28,'#8d4a34');F.solid(-L/2,L/2,-.25,.25)}
const pyramid=(F,cx,cz,hw,y,rise,top)=>{const a=[[cx-hw,y,cz+hw],[cx+hw,y,cz+hw],[cx+hw,y,cz-hw],[cx-hw,y,cz-hw]],b=[[cx-top,y+rise,cz+top],[cx+top,y+rise,cz+top],[cx+top,y+rise,cz-top],[cx-top,y+rise,cz-top]];for(let i=0;i<4;i++){const j=(i+1)%4;F.poly([a[i],a[j],b[j],b[i]],'#ffffff','tile')}F.poly(b,'#ffffff','tile')};
function kalasha(F,x,y,z,k=1){for(const[r0,r1,h]of[[.18,.34,.18],[.34,.14,.26],[.14,.22,.14],[.22,.03,.3],[.05,.01,.3]]){F.cyl(x,y,z,r0*k,r1*k,h*k,'#f2bc2c',10,'glass');y+=h*k}}

/* ---------- fuel stations and garage ---------- */
function fuelStation(x,side,name,sub,color){
 const F=beside(x,side,7);
 F.box(-15,15,-.1,.075,-17,.4,'#c7c3b8','wall');
 for(const k of[-5,5]){F.box(k-.55,k+.55,0,.25,-9.5,-4.5,'#9d998f');
  for(const z of[-8.4,-5.6]){F.box(k-.4,k+.4,.25,1.8,z-.3,z+.3,color);F.box(k-.42,k+.42,1.2,1.62,z-.31,z+.31,'#15181c');F.box(k-.44,k+.44,1.8,2,z-.33,z+.33,'#f4f1e8')}
  F.cyl(k,0,-7,.22,.22,5.2,'#eeeae0',10);F.solid(k-.55,k+.55,-9.5,-4.5)}
 F.box(-10,10,5.2,5.4,-12,-2,'#f4f1e8');F.box(-10.05,10.05,5.4,6.4,-12.05,-1.95,color);for(const k of[-5,0,5])F.box(k-.4,k+.4,5.15,5.2,-7.4,-6.6,'#fff2c0','lamp');
 sign(F,0,5.9,-1.9,11,.95,name,sub,color,'#fff');
 F.box(-8,8,0,3.3,-17,-13,'#f2ead6','wall');F.box(-4,1,.2,2.5,-13,-12.94,'#34546e','glass');F.box(3,5,0,2.4,-13,-12.94,'#5a3319');F.box(-8.3,8.3,3.3,3.55,-17.3,-12.6,color);F.solid(-8,8,-17,-12.9);
 F.cyl(13.5,0,-.6,.18,.18,6.4,'#9aa0a6');F.box(12.4,14.6,4.6,7.2,-.75,-.45,color);for(let i=0;i<3;i++)F.box(12.6,14.4,4.9+i*.7,5.4+i*.7,-.44,-.42,'#f4f1e8');
 person(F,-3.6,-6,color);person(F,6.4,-8,'#1c57b8');
}
function garage(x,side){const F=beside(x,side,10.5);F.box(-8,8,-.1,.075,-9,3.5,'#8e887c','wall');
 F.box(-8,8,0,4,-9,-8.6,'#d9d2bf','wall');for(const k of[-8,0,7.7])F.box(k,k+.3,0,4,-8.6,0,'#d9d2bf','wall');
 F.poly([[-8.4,4.4,-9.3],[-8.4,3.8,.8],[8.4,3.8,.8],[8.4,4.4,-9.3]],'#8b9198');F.poly([[8.4,4.38,-9.3],[8.4,3.78,.8],[-8.4,3.78,.8],[-8.4,4.38,-9.3]],'#8b9198');
 sign(F,0,4.45,.85,10,1.2,'ASHWATH GARAGE','ಗ್ಯಾರೇಜ್ · TYRES · SERVICE','#1c3f8f');
 for(const k of[-5.6,-3.6,-1.9])F.box(k-.1,k+.1,0,1.5,-4,-3.8,'#e8b91c');F.box(-5.7,-1.8,1.5,1.62,-6,-3,'#c22b1f');
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)F.cyl(2+j*1.3,i*.3,-7.4,.55,.55,.28,'#19191b',10);
 F.box(5,7,0,1,-8,-7,'#c22b1f');person(F,4,-4,'#1c57b8');person(F,-3,-2,'#2a2a30');F.solid(-8,8,-9,-4)}

/* ---------- temples and civic ---------- */
function mahalingeshwara(){
 const F=new Frame(-80,-211,0);
 F.box(-20,20,-.1,.075,-36,3,'#b6b0a2','wall');
 const W=(x0,x1,z0,z1)=>{F.box(x0,x1,0,2.2,z0,z1,'#ffffff','laterite');F.box(x0-.15,x1+.15,2.2,2.45,z0-.15,z1+.15,'#ffffff','tile');F.solid(x0,x1,z0,z1)};
 W(-20,-4,-6.4,-5.8);W(4,20,-6.4,-5.8);W(-20,-19.4,-36,-6.4);W(19.4,20,-36,-6.4);W(-19.4,19.4,-36,-35.4);
 for(const k of[-4.6,4.6]){F.box(k-.7,k+.7,0,4.6,-6.9,-5.3,'#f2ead6','wall');kalasha(F,k,6,-6.1,1);F.solid(k-.7,k+.7,-6.9,-5.3)}
 F.box(-5.6,5.6,4.6,5.8,-6.8,-5.4,'#e2875a','wall');pyramid(F,0,-6.1,2.2,5.8,1.2,.3);
 sign(F,0,5.2,-5.35,8,1.1,'ಶ್ರೀ ಮಹಾಲಿಂಗೇಶ್ವರ ದೇವಸ್ಥಾನ','SRI MAHALINGESHWARA TEMPLE','#8c2a14','#ffe39a');
 F.box(-.6,.6,0,.6,-12.6,-11.4,'#9d998f');F.cyl(0,.6,-12,.22,.14,9,'#f2bc2c',12,'glass');F.box(0,.8,9,9.45,-12.05,-11.95,'#f2bc2c');kalasha(F,0,9.6,-12,.8);F.solid(-.6,.6,-12.6,-11.4);
 F.box(-8,8,0,.8,-31,-17,'#ffffff','laterite');F.box(-5,5,.8,4.4,-28,-20,'#f2ead6','wall');for(let k=-7;k<=7;k+=2.8)for(const z of[-18,-30])F.cyl(k,.8,z,.22,.18,2.8,'#6a3c1c');
 pyramid(F,0,-24,9,3.5,2.6,4.2);F.box(-3.4,3.4,5.6,7.2,-27,-21,'#f2ead6','wall');pyramid(F,0,-24,5.2,7,2.8,.5);kalasha(F,0,9.7,-24,1.5);
 F.box(-1,1,.8,3.1,-20,-19.93,'#5a3319');for(const k of[-1.7,1.7]){F.cyl(k,.8,-19.4,.08,.08,1.5,'#f2bc2c');F.cyl(k,2.3,-19.4,.2,.2,.14,'#ffd36b',8,'lamp')}
 F.solid(-8,8,-31,-17);
 let y=.5;F.cyl(-10,0,-12,.7,.7,.5,'#9d998f',10);for(let i=0;i<8;i++){F.cyl(-10,y,-12,.16,.14,.55,'#8b9198');F.cyl(-10,y+.55,-12,.75-i*.06,.75-i*.06,.1,'#f2bc2c',12);y+=.65}
 F.box(8,16,0,.14,-16,-9,'#1e4a46','glass');for(const[a,b,c,d]of[[7.4,16.6,-16.6,-16],[7.4,16.6,-9,-8.4],[7.4,8,-16,-9],[16,16.6,-16,-9]])F.box(a,b,0,.4,c,d,'#ffffff','laterite');F.solid(7.4,16.6,-16.6,-8.4);
 person(F,-3,-9,'#c22a72');person(F,3.4,-11,'#f0b91a');person(F,-6,-15,'#c8261c');
}
function maarigudi(){const F=beside(-74,-1,16);tempF=F;const W=15,LAT='#ffffff',RED='#8c2a14',STONE='#a39d90';
 const wc=(x,z,r)=>{const p=F.P(x,0,z);circles.push({x:p.x,z:p.z,r})};
 F.box(-W,W,-.1,.1,-34,2.6,'#bdb09b','wall');
 /* compound walls, with a wide gate in the middle */
 for(const[a,b]of[[-W,-4.8],[4.8,W]]){F.box(a,b,0,2.3,1.4,2.2,LAT,'laterite');F.box(a-.05,b+.05,2.3,2.5,1.3,2.3,'#8d4a34');F.solid(a,b,1.3,2.3)}
 for(const x of[-W,W-.5]){F.box(x,x+.5,0,2.3,-34,1.4,LAT,'laterite');F.box(x-.05,x+.55,2.3,2.5,-34,1.4,'#8d4a34');F.solid(x,x+.5,-34,1.4)}
 F.box(-W,W,0,2.3,-34.5,-34,LAT,'laterite');F.solid(-W,W,-34.5,-34);
 /* entrance gopuram */
 for(const[a,b]of[[-4.8,-2.4],[2.4,4.8]]){F.box(a,b,0,4,.2,3.2,'#f2ead6','wall');F.box(a-.1,b+.1,3.5,3.8,.1,3.3,'#c8261c');F.solid(a,b,.1,3.3)}
 F.box(-2.5,2.5,3.2,4,.2,3.2,'#f2ead6','wall');F.box(-2.6,2.6,3.55,3.85,.1,3.3,'#c8261c');
 gopura(F,0,1.7,4,4.8,5);toran(F,-2.4,2.4,3.2,3.3);
 sign(F,-9.9,1.35,2.25,9.2,1.05,'ಶ್ರೀ ಮಾರಿಯಮ್ಮ ಮಾರಿಗುಡಿ','MAARIGUDI · KOWDOOR, BAILUR',RED,'#ffe39a');
 sign(F,9.9,1.35,2.25,9.2,1.05,'ಸ್ವಾಗತ · WELCOME','ಶ್ರೀ ಮಾರಿಯಮ್ಮ ದೇವಸ್ಥಾನ',RED,'#ffe39a');
 /* flagstaff, altar and two lamp towers in the courtyard */
 F.cyl(0,.1,-5,.8,.8,.4,'#9d998f',12);F.cyl(0,.5,-5,.17,.14,9,'#b8782a',10);for(const y of[2,4.5,7])F.cyl(0,y,-5,.24,.24,.18,'#f2bc2c',10,'glass');kalasha(F,0,9.5,-5,.8);wc(0,-5,.85);
 F.poly([[.1,9,-5],[2.3,8.6,-5],[.1,8.2,-5]],'#ef7a14');F.box(-.45,.45,.1,.9,-8.3,-7.5,STONE);
 for(const k of[-8,8]){let y=.5;F.cyl(k,.1,-5,.55,.55,.4,'#9d998f',12);for(let i=0;i<8;i++){F.cyl(k,y,-5,.13,.11,.42,'#8b9198');F.cyl(k,y+.42,-5,.6-i*.05,.6-i*.05,.08,'#f2bc2c',14,'glass');glowX(F,k,y+.55,-5,'#ffb347');y+=.5}kalasha(F,k,y,-5,.5);wc(k,-5,.65)}
 /* pillared mantapa */
 F.box(-8,8,.1,.5,-19.5,-9.5,STONE);
 for(const x of[-7.2,-3.6,0,3.6,7.2])for(const z of[-10.4,-14.5,-18.6]){F.cyl(x,.5,z,.26,.22,3.3,RED,10);glowX(F,x,1,z+.4,'#ffb347')}
 F.poly([[-8.7,3.8,-9],[8.7,3.8,-9],[7.4,5.8,-14.5],[-7.4,5.8,-14.5]],'#ffffff','tile');F.poly([[-7.4,5.8,-14.5],[7.4,5.8,-14.5],[8.7,3.8,-20],[-8.7,3.8,-20]],'#ffffff','tile');
 for(const x of[-7.4,7.4])kalasha(F,x,5.8,-14.5,.7);toran(F,-8,8,3.8,-9.1);F.solid(-8,8,-19.5,-9.5);
 /* sanctum with a tall vimana */
 F.box(-6.5,6.5,.1,.8,-30.5,-19.5,STONE);F.box(-5.6,5.6,.8,5.4,-29.6,-20.4,'#f0c46a','wall');
 for(let i=0;i<8;i++)F.box(-5.6+i*1.4,-5.6+i*1.4+.7,.8,5.4,-20.4,-20.3,i%2?'#c8261c':'#f6f1e2');
 F.box(-1.3,1.3,.8,3.8,-20.4,-20.28,'#5a3319');
 pyramid(F,0,-25,6.6,5.4,1.5,4.6);gopura(F,0,-25,6.9,4.4,4);F.solid(-6.5,6.5,-30.5,-19.5);
 /* corridors along both sides, small shrines, peepal tree */
 for(const sd of[-1,1]){F.poly([[sd*14.9,3.4,-5],[sd*14.9,3.4,-33],[sd*12.6,2.7,-33],[sd*12.6,2.7,-5]],'#ffffff','tile');for(let z=-6;z>-33;z-=3.4){F.cyl(sd*12.8,.1,z,.14,.14,2.6,RED,8);glowX(F,sd*12.8,.8,z+.4,'#ffb347')}}
 for(const[x,c]of[[-10.3,'#e2875a'],[10.3,'#9bb2c4']]){F.box(x-1.4,x+1.4,.1,2.6,-15.4,-12.4,c,'wall');pyramid(F,x,-13.9,1.9,2.6,1.4,.3);kalasha(F,x,4,-13.9,.7);F.solid(x-1.4,x+1.4,-15.4,-12.4)}
 {const p=F.P(9,0,-27);trees.push([p.x,p.z,1.7]);const q=F.P(-9,0,-27);trees.push([q.x,q.z,1.5])}
 for(let k=0;k<6;k++)F.box(-8+k*.35,-7.7+k*.35,.1,.7+(k%3)*.3,-31.5,-31.3,'#4c4a46');
 /* festival lights, lit at night */
 glowLine(F,-W,2.5,W,2.5,2.7,34,.35);glowLine(F,-4.8,4,4.8,4,4.3,16,.25);glowLine(F,-8.7,-9,8.7,-9,3.7,18,.3);glowLine(F,-6.9,-19.4,6.9,-19.4,5.3,14,.25);glowX(F,0,12,1.7,'#ffd27a');glowX(F,0,11.2,-25,'#ffd27a');
 for(const z of[-12,-24])for(const x of[-W+.4,W-.4])glowX(F,x,2.6,z,'#ffd27a')}
function nagaBana(){const F=beside(-238,-1,20);F.cyl(0,0,0,4.5,4.3,.6,'#8d8a82',14);for(let i=-3;i<=3;i++){F.box(i*.9-.3,i*.9+.3,.6,1.7,-.2,.1,'#4c4a46');F.cyl(i*.9,1.7,-.05,.42,.05,.35,'#4c4a46');F.box(i*.9-.08,i*.9+.08,.8,1.5,.1,.15,'#c8261c')}
 F.solid(-4,4,-3,3);for(let i=0;i<14;i++){const a=i/14*6.28,p=F.P(Math.cos(a)*9,0,Math.sin(a)*8);if(Math.sin(a)<.6)trees.push([p.x,p.z,1+rnd()*.5])}
 const G=beside(-238,-1,8.6);sign(G,0,1.6,0,6,1.1,'ನಾಗ ಬ್ರಹ್ಮಸ್ಥಾನ','D K NAGA BRAMASTANA','#14532d');G.cyl(-2.6,0,0,.08,.08,1.6,'#9aa0a6');G.cyl(2.6,0,0,.08,.08,1.6,'#9aa0a6')}
function garodi(){const F=new Frame(-50,-104,-Math.PI/2);F.box(-9,9,-.1,.5,-9,1,'#ffffff','laterite');F.box(-7,7,.5,3.6,-8,-3,'#f2ead6','wall');for(let k=-8;k<=8;k+=3.2)F.cyl(k,.5,0,.2,.18,2.8,'#6a3c1c');gable(F,-8.6,8.6,-9,1,3.4,2.6,'#f2ead6');kalasha(F,0,6,-4,1);
 sign(F,0,3.1,1.8,9,1,'ಶ್ರೀ ಬ್ರಹ್ಮ ಬೈದರ್ಕಳ ಸ್ಥಾನ','BRAHMA BAIDARKALA STHANA','#8c2a14','#ffe39a');F.solid(-9,9,-9,.6)}
/* civic block beside a village road: k = sample index, side picks the verge */
function civic(R,dist,side,w,title,sub,color,floors=2,yard=8){const s=R.S[Math.min(R.S.length-1,Math.round(dist/R.len*(R.S.length-1)))],off=R.w/2+yard;
 const F=new Frame(s.x+s.nx*side*off,s.z+s.nz*side*off,Math.atan2(-s.nx*side,-s.nz*side)),h=3.4*floors;
 F.box(-w,w,0,h,-9,0,color,'wall');for(let f=0;f<floors;f++){F.box(-w,w,f*3.4+3.2,f*3.4+3.45,0,.7,'#c9c4b8');for(let k=-w+1.3;k<w-.8;k+=2.4)if(f||Math.abs(k)>1.8)F.box(k-.6,k+.6,f*3.4+1,f*3.4+2.6,0,.05,'#34546e','glass')}
 F.box(-1.4,1.4,0,2.7,0,.06,'#2c2019');gable(F,-w,w,-9,0,h,1.8,color);sign(F,0,h-.05,.8,Math.min(w*1.8,11),1.25,title,sub,'#0b4f8a');F.solid(-w,w,-9,.1);person(F,2.5,2,pick(GOOD));return F}

/* ---------- more sacred places and the school ---------- */
function toran(F,x0,x1,y,z){const n=Math.round((x1-x0)/.45);for(let i=0;i<n;i++){const a=x0+i*(x1-x0)/n,sag=Math.sin(i/n*Math.PI)*.5;F.poly([[a,y-sag,z],[a+.36,y-sag,z],[a+.18,y-sag-.42,z]],pick(['#ef7a14','#f6c21c','#c8261c','#2f8a3a']));F.poly([[a+.18,y-sag-.42,z],[a+.36,y-sag,z],[a,y-sag,z]],'#ef7a14')}}
function gopura(F,x,z,y,w,tiers){const cols=['#c8261c','#1f8a42','#1c57b8','#ef6c0d','#6a2b8c'];for(let i=0;i<tiers;i++){F.box(x-w,x+w,y,y+.8,z-w*.45,z+w*.45,'#f7dc8c','wall');F.box(x-w-.18,x+w+.18,y+.8,y+1,z-w*.45-.18,z+w*.45+.18,cols[i%5]);
  for(let k=x-w+.35;k<x+w-.2;k+=.62){F.box(k-.11,k+.11,y+.1,y+.66,z+w*.45,z+w*.45+.08,cols[(i+2)%5]);F.cyl(k,y+1,z+w*.45,.1,.03,.24,'#f7dc8c',6)}y+=1;w*=.82}for(const k of[-.6,0,.6])kalasha(F,x+k*w,y,z,.75)}
function shrine(x,side,off,title,sub){const F=beside(x,side,off);F.box(-5,5,-.1,.09,-9,3,'#b6b0a2','wall');for(let i=0;i<3;i++)F.box(-3+i*.3,3-i*.3,i*.25,(i+1)*.25,-7,-1+(2-i)*.45,'#a39d90');
 F.box(-2.6,2.6,.75,3.6,-6.8,-2.4,'#f4e6c4','wall');F.box(-.9,.9,.75,2.9,-2.4,-2.34,'#3a2010');for(const k of[-2.3,-1.25,1.25,2.3])F.cyl(k,.75,-1.6,.17,.14,2.9,'#c8261c',10);F.box(-3,3,3.65,3.95,-7,-1.2,'#e2875a','wall');gopura(F,0,-4.4,3.95,2.3,3);
 toran(F,-2.9,2.9,3.6,-1.15);for(const k of[-4,4]){F.cyl(k,0,0,.3,.3,.4,'#9d998f',10);let y=.4;for(let i=0;i<5;i++){F.cyl(k,y,0,.09,.08,.32,'#f2bc2c',8,'glass');F.cyl(k,y+.32,0,.42-i*.05,.42-i*.05,.07,'#f2bc2c',12,'glass');y+=.39}F.solid(k-.4,k+.4,-.4,.4)}
 sign(F,0,3.3,-1.05,5,.65,title,sub,'#8c2a14','#ffe39a');person(F,-1.6,1,'#c22a72');person(F,1.8,.4,'#f0b91a');F.solid(-3,3,-7,-1)}
function katte(x,side,off){const F=beside(x,side,off),p=F.P(0,0,0);F.cyl(0,0,0,3.2,3.2,.7,'#ffffff',16,'laterite');F.cyl(0,.7,0,3.4,3.4,.18,'#b6b0a2',16);for(let i=0;i<8;i++){const a=i/8*6.283;F.box(Math.cos(a)*2.4-.2,Math.cos(a)*2.4+.2,.88,1.5,Math.sin(a)*2.4-.08,Math.sin(a)*2.4+.08,'#55524c')}trees.push([p.x,p.z,2])}
function beediArch(){const s=beedi.S[7],F=new Frame(s.x,s.z,Math.atan2(-s.tx,-s.tz));for(const k of[-4.6,4.6]){F.box(k-.55,k+.55,0,5.4,-.55,.55,'#f0c46a','wall');F.box(k-.7,k+.7,0,.6,-.7,.7,'#9d998f');kalasha(F,k,6.6,0,1);F.solid(k-.55,k+.55,-.55,.55)}
 F.box(-5.3,5.3,5.4,6.6,-.45,.45,'#c8261c');sign(F,0,6,.5,8.4,1,'ಶ್ರೀ ಮಹಾಲಿಂಗೇಶ್ವರ ದ್ವಾರ','BEEDI BAILUR','#f6c21c','#5a1408');gopura(F,0,0,6.6,2.4,2);toran(F,-4,4,5.35,.5)}
function school(){const R=palli,s=R.S[Math.round(178/R.len*(R.S.length-1))],side=-1,F=new Frame(s.x+s.nx*side*9,s.z+s.nz*side*9,Math.atan2(-s.nx*side,-s.nz*side));schoolF=F;
 F.box(-22,22,-.1,.07,-44,0,'#c08a62','soil');
 for(const[a,b]of[[-22,-4],[4,22]]){F.box(a,b,0,1.5,-.4,0,'#ffffff','laterite');F.box(a,b,1.5,1.66,-.5,.1,'#8d4a34');F.solid(a,b,-.4,0)}
 for(const x of[-22,21.6]){F.box(x,x+.4,0,1.5,-44,-.4,'#ffffff','laterite');F.solid(x,x+.4,-44,-.4)}F.box(-22,22,0,1.5,-44.4,-44,'#ffffff','laterite');F.solid(-22,22,-44.4,-44);
 for(const k of[-4,4]){F.box(k-.45,k+.45,0,3.8,-.6,.2,'#f4e6c4','wall');F.solid(k-.45,k+.45,-.6,.2)}F.box(-4.6,4.6,3.8,4.9,-.4,0,'#0b4f8a');sign(F,0,4.35,.05,8.8,1,'ಸರ್ಕಾರಿ ಪದವಿ ಪೂರ್ವ ಕಾಲೇಜು, ಬೈಲೂರು','GOVT. PRE-UNIVERSITY COLLEGE','#0b4f8a','#fff');
 const block=(x0,x1,z0,z1)=>{for(const y of[0,3.6]){F.box(x0,x1,y,y+3.6,z0,z1-2.2,'#f2c56a','wall');F.box(x0,x1,y,y+.25,z1-2.2,z1,'#b0503a');F.box(x0,x1,y+3.3,y+3.6,z1-.3,z1,'#f4efe0','wall');
   for(let k=x0+.3;k<=x1-.2;k+=3.3)F.cyl(k,y,z1-.15,.17,.17,3.3,'#f4efe0',10);for(let k=x0+1.9;k<x1-1;k+=3.3){F.box(k-.9,k+.9,y+1.1,y+2.6,z1-2.2,z1-2.14,'#2f6f4a');F.box(k-.75,k+.75,y+1.2,y+2.5,z1-2.14,z1-2.11,'#34546e','glass')}
   if(y)for(let k=x0;k<x1;k+=.4)F.box(k,k+.06,y+.25,y+1.15,z1-.1,z1-.05,'#2f6f4a')}gable(F,x0,x1,z0,z1,7.2,2.6,'#f2c56a');F.solid(x0,x1,z0,z1)};
 block(-18,18,-42,-32);
 sign(F,0,6.9,-31.9,9,.9,'ಜ್ಞಾನವೇ ಬೆಳಕು','BAILUR','#f4efe0','#8c2a14');
 F.cyl(0,0,-19,1,1,.5,'#9d998f',12);F.cyl(0,.5,-19,.09,.06,9,'#c2c6ca',8);for(const[y,c]of[[8.8,'#ef7a14'],[8.25,'#f6f4ee'],[7.7,'#1f8a42']])F.box(.08,2.6,y,y+.55,-19.03,-18.97,c);F.solid(-1,1,-20,-18);
 for(const x of[-19,19])for(const z of[-6,-16,-26]){const p=F.P(x,0,z);trees.push([p.x,p.z,.9])}
 for(const x of[-9,9]){F.box(x-.06,x+.06,0,2.6,-12.06,-11.94,'#c2c6ca')}F.box(-9,9,2.35,2.42,-12.03,-11.97,'#1b1b1d');
 /* playground: swings, slide, goal posts, basket hoop, field lines, gate lamps */
 F.box(-16,-10,2.4,2.5,-10.1,-9.9,'#c22b1f');for(const x of[-16,-10])for(const dz of[-.8,.8])F.box(x-.05,x+.05,0,2.5,-10+dz-.05,-10+dz+.05,'#c22b1f');
 for(const x of[-14.6,-12.2]){F.box(x,x+.9,.42,.48,-10.2,-9.8,'#2f6fb3');for(const dx of[.05,.85])F.box(x+dx,x+dx+.04,.48,2.4,-10.02,-9.98,'#9aa0a6')}F.solid(-16.2,-9.8,-10.9,-9.1);
 F.box(12,14,1.95,2.05,-11.2,-9.8,'#e8a317');for(const x of[12.05,13.95])for(const z of[-11.1,-9.9])F.box(x-.05,x+.05,0,2,z-.05,z+.05,'#6a6e74');
 F.poly([[12.3,2,-9.8],[13.7,2,-9.8],[13.7,.3,-6.4],[12.3,.3,-6.4]],'#e8a317');F.poly([[12.3,2,-9.8],[12.3,.3,-6.4],[12.2,.3,-6.4],[12.2,2.3,-9.8]],'#c8261c');F.poly([[13.7,2,-9.8],[13.8,2.3,-9.8],[13.8,.3,-6.4],[13.7,.3,-6.4]],'#c8261c');
 for(let k=0;k<6;k++)F.box(12.55,13.45,.25+k*.3,.3+k*.3,-11.45+k*.0,-11.4,'#6a6e74');F.solid(12,14,-11.3,-6.3);
 for(const x of[-3.6,3.6])F.box(x-.06,x+.06,0,2.4,-30.6,-30.5,'#f4f1e6');F.box(-3.6,3.6,2.35,2.47,-30.6,-30.5,'#f4f1e6');
 F.cyl(15,0,-24,.08,.08,3.5,'#6a6e74');F.box(14.1,15,3.05,3.95,-24.12,-24,'#f4f1e6');F.box(14.3,14.8,3.05,3.1,-23.9,-23.4,'#e8531c');circles.push({x:F.P(15,0,-24).x,z:F.P(15,0,-24).z,r:.4});
 for(const[x0,x1,z0,z1]of[[-17,17,-8.1,-8],[-17,17,-30.1,-30],[-17.1,-17,-30,-8],[17,17.1,-30,-8]])F.box(x0,x1,.075,.085,z0,z1,'#f4f1e6');
 for(const x of[-6.6,6.6]){F.cyl(x,0,1.5,.1,.08,3.6,'#33363a',8);F.cyl(x,3.6,1.5,.3,.2,.4,'#ffe9b0',10,'lamp')}}

/* ---------- Parashurama Theme Park on Umikkal hill ---------- */
function themePark(){const cx=HILL.x,cz=HILL.z,F=new Frame(cx,cz,0);
 F.cyl(0,-.35,0,57,57,.43,'#86a84f',64,'grass');F.cyl(0,-.3,-12,21,21,.42,'#d3c8ae',48,'wall');F.box(-7,7,-.1,.14,6,52,'#c9bda2','wall');
 for(const[x0,x1,z0,z1]of[[-42,-12,-4,-1],[12,34,-4,-1],[-14,-9,-36,-30]])F.box(x0,x1,-.1,.13,z0,z1,'#c9bda2','wall');
 /* stepped stone pedestal, 7 m */
 for(const[w,y0,y1,c]of[[9,0,1.2,'#a39d90'],[7,1.2,2.6,'#b6b0a2'],[4.6,2.6,6.2,'#8d8a82'],[5.2,6.2,7,'#b6b0a2']])F.box(-w,w,y0,y1,-12-w,-12+w,c,'wall');
 for(let i=0;i<8;i++)F.box(-2.4,2.4,0,2.6-i*.325,-5+i*.4,-4.6+i*.4,'#cfc8b4','wall');
 for(let i=0;i<14;i++){const a=i/14*6.283;kalasha(F,Math.cos(a)*6.4,2.6,-12+Math.sin(a)*6.4,1.1)}
 sign(F,0,4.6,-7.35,8,1.8,'ಶ್ರೀ ಪರಶುರಾಮ','SRI PARASHURAMA · UMIKKAL HILL, BAILUR','#5a1408','#ffe39a');F.solid(-9,9,-21,-3);
 /* amphitheatre */
 for(let r=0;r<6;r++){const rad=9+r*1.7;for(let i=0;i<22;i++){const a0=Math.PI*(.5+i/22),a1=Math.PI*(.5+(i+1)/22);const P=(a,q)=>[-32+Math.cos(a)*q,Math.sin(a)*q+6];const y=.45+r*.45;
   F.poly([[P(a0,rad)[0],y,P(a0,rad)[1]],[P(a1,rad)[0],y,P(a1,rad)[1]],[P(a1,rad+1.7)[0],y,P(a1,rad+1.7)[1]],[P(a0,rad+1.7)[0],y,P(a0,rad+1.7)[1]]].reverse(),r%2?'#c9b18c':'#b89a72','wall');
   F.poly([[P(a0,rad)[0],y-.45,P(a0,rad)[1]],[P(a1,rad)[0],y-.45,P(a1,rad)[1]],[P(a1,rad)[0],y,P(a1,rad)[1]],[P(a0,rad)[0],y,P(a0,rad)[1]]],'#8a6a48','wall')}}
 F.box(-32,-25,0,.7,0,12,'#a4523a','wall');for(const z of[.5,11.5])F.cyl(-25.5,.7,z,.25,.25,4,'#f4efe0',10);F.box(-26.2,-24.8,4.7,5.5,0,12,'#8c2a14');sign(F,-24.75,5.1,6,9,.75,'ಬಯಲು ರಂಗಮಂದಿರ','AMPHITHEATRE','#8c2a14','#ffe39a',Math.PI/2);F.solid(-48,-25,-13,25);
 const hallB=(x,z,w,d,title,sub,wall)=>{F.box(x-w,x+w,0,.6,z-d,z+d+3,'#a39d90');F.box(x-w+.4,x+w-.4,.6,5,z-d,z+d,wall,'wall');for(let k=x-w+.6;k<=x+w-.5;k+=(2*w-1.2)/5)F.cyl(k,.6,z+d+2.4,.28,.22,4.2,'#f4efe0',12);gable(F,x-w,x+w,z-d,z+d+3,4.9,3.2,wall);F.box(x-1.4,x+1.4,.6,3.6,z+d,z+d+.08,'#5a3319');for(const k of[-w*.6,w*.6])F.box(x+k-1.1,x+k+1.1,2,3.8,z+d,z+d+.06,'#34546e','glass');sign(F,x,4.55,z+d+2.75,Math.min(w*1.7,11),1.05,title,sub,'#0b4f8a','#fff');F.solid(x-w,x+w,z-d,z+d+2.8)};
 hallB(34,-9,9,5,'ಪರಶುರಾಮ ವಸ್ತು ಸಂಗ್ರಹಾಲಯ','MUSEUM & AUDIO-VISUAL GALLERY','#f2e2bd');hallB(-21,-40,6,4,'ಭಜನಾ ಮಂದಿರ','BHAJANA MANDIR','#f0c46a');hallB(23,-40,7,4,'ಉಪಾಹಾರ ಗೃಹ','RESTAURANT','#e2875a');kalasha(F,-21,8.2,-38.5,1.2);
 /* corridor of paintings beside the entry walk */
 for(const x of[-10,10]){for(let z=14;z<=38;z+=4){F.cyl(x-1.3,0,z,.16,.14,3.2,'#8c2a14',10);F.cyl(x+1.3,0,z,.16,.14,3.2,'#8c2a14',10)}gableZ(F,x-1.9,x+1.9,13,39,3.2);const inner=x<0?x-1.2:x+1.2;F.box(inner-.1,inner+.1,.5,3,14,38,'#f4e6c4','wall');
  for(let z=15;z<37;z+=4){const fx=x<0?inner+.11:inner-.11;F.box(fx-.02,fx+.02,1,2.6,z,z+2.4,pick(['#b8862b','#8c2a14','#1c4f7a','#2f6f4a']));F.box(fx-.04,fx+.04,1.25,2.35,z+.5,z+1.9,pick(['#f0c46a','#e2875a','#c9e097']))}F.solid(x-1.5,x+1.5,13,39)}
 /* viewpoint */
 F.cyl(0,0,-48,5,5,.6,'#b6b0a2',20);for(let i=0;i<8;i++){const a=i/8*6.283;F.cyl(Math.cos(a)*4.3,.6,-48+Math.sin(a)*4.3,.18,.15,3.2,'#f4efe0',10)}F.cyl(0,3.8,-48,5.4,.3,2.4,'#b0503a',20);kalasha(F,0,6.1,-48,1);F.solid(-4.5,4.5,-52.5,-43.5);sign(F,0,3.55,-43.2,5.5,.6,'ವೀಕ್ಷಣಾ ಸ್ಥಳ','VIEW POINT','#0e5c3a','#fff');
 /* entrance arch */
 for(const k of[-8,8]){F.box(k-1.2,k+1.2,0,7,49,51.4,'#b6553a','wall');F.box(k-1.45,k+1.45,0,.9,48.8,51.6,'#a39d90');gopura(F,k,50.2,7,1.3,2);F.solid(k-1.2,k+1.2,49,51.4)}
 F.box(-6.8,6.8,6,8,49.6,50.8,'#8c2a14');sign(F,0,7,50.85,13,1.8,'ಪರಶುರಾಮ ಥೀಮ್ ಪಾರ್ಕ್','PARASHURAMA THEME PARK · BAILUR','#f6c21c','#5a1408');toran(F,-6.8,6.8,6,50.9);
 /* railing, lamps, flower beds, benches, boulders, visitors */
 for(let i=0;i<90;i++){const a=i/90*6.283,x=Math.cos(a)*55,z=Math.sin(a)*55;if(z>45&&Math.abs(x)<22)continue;const g=new Frame(cx+x,cz+z,-a-Math.PI/2);g.box(-1.9,1.9,.95,1.08,-.06,.06,'#f4efe0');for(let k=-1.8;k<2;k+=.6)g.box(k-.05,k+.05,0,1,-.05,.05,'#8d949c');g.solid(-1.9,1.9,-.2,.2)}
 for(const[x,z]of[[-9,8],[9,8],[-9,44],[9,44],[-20,3],[20,3],[-18,-24],[18,-24]]){F.cyl(x,0,z,.1,.07,4.4,'#33363a',8);F.cyl(x,4.4,z,.35,.2,.45,'#ffe9b0',10,'lamp');circles.push({x:cx+x,z:cz+z,r:.3})}
 for(let i=0;i<34;i++){const a=i/34*6.283,x=Math.cos(a)*19,z=-12+Math.sin(a)*19;if(z>2&&Math.abs(x)<9)continue;F.cyl(x,0,z,1.1,1,.3,'#7d3a24',10,'laterite');for(let k=0;k<9;k++)F.cyl(x+rnd()*1.4-.7,.3,z+rnd()*1.4-.7,.16,.02,.3,pick(['#e8261c','#f6c21c','#e24a9a','#f4f1e8','#ef7a14']),5)}
 glowLine(F,-18,40,18,40,4.2,24,.5);glowLine(F,-18,10,18,10,4.2,24,.5);
 for(const[x,z]of[[15,12],[21,18],[-15,30],[16,32]]){F.box(x-1.2,x+1.2,.45,.57,z-.3,z+.3,'#7a4d2a');F.box(x-1.2,x+1.2,.55,1.1,z-.42,z-.3,'#7a4d2a');for(const k of[-1,1])F.box(x+k-.08,x+k+.08,0,.45,z-.25,z+.25,'#33363a');F.solid(x-1.2,x+1.2,z-.4,z+.3)}
 for(let i=0;i<30;i++){const a=rnd()*6.283,r=59+rnd()*12,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(roadDist(x,z)<6)continue;const g=new Frame(x,z,rnd()*6),q=1+rnd()*2.6;g.cyl(0,-.6,0,q,q*.8,q*.7,'#77726a',7);g.cyl(0,q*.7-.6,0,q*.8,q*.3,q*.5,'#8a857c',7)}
 for(let i=0;i<4;i++)person(F,rnd()*36-18,2+rnd()*34*(i%2),pick(GOOD));
 for(let i=0;i<90;i++){const a=rnd()*6.283,r=44+rnd()*9,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z>30&&Math.abs(x)<22)continue;if(!rects.some(o=>Math.hypot(o.x-cx-x,o.z-cz-z)<Math.max(o.hw,o.hd)+2))(i%3?trees:palms).push([cx+x,cz+z,.75+rnd()*.4])}
}
function gableZ(F,x0,x1,z0,z1,y){const xm=(x0+x1)/2;F.poly([[x0,y,z1],[xm,y+1.2,z1],[xm,y+1.2,z0],[x0,y,z0]],'#ffffff','tile');F.poly([[xm,y+1.2,z1],[x1,y,z1],[x1,y,z0],[xm,y+1.2,z0]],'#ffffff','tile')}
function hillDetails(){const S=hill.S;for(let i=14;i<S.length-6;i+=2){const s=S[i];if(H(s.x,s.z)-H0(s.x)<1)continue;for(const side of[-1,1]){const x=s.x+s.nx*side*5,z=s.z+s.nz*side*5;if(roadDist(x,z,[hill])<1.2||H(s.x+s.nx*side*11,s.z+s.nz*side*11)>H(s.x,s.z)+.3)continue;const F=new Frame(x,z,Math.atan2(s.tx,s.tz));F.box(-.14,.14,0,.55,-.14,.14,'#f4f1e8');F.box(-.15,.15,.55,.8,-.15,.15,'#1b1b1d');circles.push({x,z,r:.2})}}
 [[-181,-170],[-293,-192],[-185,-212],[-287,-234],[-199,-254],[-222,-268]].forEach(([x,z],k)=>{let b=S[0],d=1e9;for(const s of S){const q=Math.hypot(s.x-x,s.z-z);if(q<d){d=q;b=s}}const px=b.x+b.nx*5.6,pz=b.z+b.nz*5.6,F=new Frame(px,pz,Math.atan2(-b.tx,-b.tz));F.cyl(0,0,0,.08,.08,1.8,'#9aa0a6');sign(F,0,2.2,.05,2.4,.9,`ತಿರುವು ${k+1}/6`,'SHARP CURVE','#f6c21c','#111');circles.push({x:px,z:pz,r:.25})})}

/* ---------- the village ---------- */
const trees=[],palms=[];
fuelStation(-285,1,'HP · BAILOOR SERVICE STATION','ಪೆಟ್ರೋಲ್ ಬಂಕ್','#1b4aa0');
garage(-250,1);
fuelStation(-211,1,'INDIANOIL · DIYA PETROLEUM','ಕೊಡೂರು','#e2620d');
complex(-170,1,13,'',[['ಜಲದುರ್ಗಾ','JALADURGA DRIVING SCHOOL','#c8261c','#fff']],{floors:1,tiled:true});
complex(-145,1,15,'',[['AMMA ELECTRONICS','& FURNITURE','#15306e','#fff'],['ಸ್ಟೋರ್ಸ್','FANCY STORE','#6a2b8c','#fff']]);
complex(-116,1,21,'RACHANA COMPLEX',[['ಅಮೃತಪಾಣಿ','AMRUTHAPANI AYURVEDA','#14603a','#fff'],['ಮೊಬೈಲ್','MOBILE & XEROX','#1746a2','#fff'],['ಬೇಕರಿ','BAKERY','#f0b91a','#3a1d10']]);
complex(-69,1,11,'',[['ZAM ZAM','ICE CREAMS · ಜ್ಯೂಸ್','#0a93a8','#fff']],{floors:1});
complex(-52,1,13,'',[['SBI BAILUR','ಬ್ಯಾಂಕ್ · BANK','#1d4fa8','#fff']],{color:'#f6f4ee'});
complex(-35,1,17,'',[['B S S KINI AND CO','ಜನರಲ್ ಸ್ಟೋರ್ಸ್','#7b0f2b','#ffd66b']],{tiled:true,color:'#f2e6c8'});
complex(-16,1,16,'',[['POORNIMA TEXTILES','ಬಟ್ಟೆ ಅಂಗಡಿ · BAILUR','#8a1c6b','#fff']],{color:'#eaa08c'});
complex(14,1,24,'SAMRUDDHI COMPLEX',[['SAMRUDDHI','SUPER MART','#1f8a42','#fff'],['HOTEL NAMMA KADEL','ಶುದ್ಧ ಸಸ್ಯಾಹಾರಿ · PURE VEG','#a3161a','#ffe27a']],{floors:3,color:'#f0c46a'});
complex(42,1,19,'ANUGRAHA COMPLEX',[['SOUNDARYA','FOOTWEAR','#2a2a30','#f0b91a'],['ತರಕಾರಿ','VEGETABLES & FRUITS','#1f7a1f','#fff']]);
complex(66,1,18,'JM COMPLEX',[['ONE STOP','ACCESSORIES','#c22a72','#fff'],['ಮೆಡಿಕಲ್ಸ್','MEDICALS','#f6f4ee','#0a7a3a']]);
complex(92,1,19,'MADA COMPLEX',[['BANK OF BARODA','ನಿರೆಬೈಲೂರು','#e2570d','#fff'],['ಟೈಲರ್ಸ್','TAILORS','#f6f4ee','#1b2a6b']]);
complex(182,1,23,'',[['ARCHANA','BAR & FAMILY RESTAURANT (A/C) · LODGING','#3d0a3d','#ffd66b']],{floors:3,color:'#a8bfe4'});
complex(214,1,18,'HOTEL WELCOME BUILDING',[['ASHAKIRAN','GENERAL STORE','#14603a','#fff'],['ಹೂವಿನ ಅಂಗಡಿ','FLOWERS','#8a1c6b','#fff']],{tiled:true});
nagaBana(); maarigudi(); themePark(); hillDetails();
board(-221,1,'ಪರಶುರಾಮ ಥೀಮ್ ಪಾರ್ಕ್ ↰','UMIKKAL HILL · 6 CURVES','#7a3b12','#ffe39a');board(-236,1,'ಅರಣ್ಯ ಪ್ರದೇಶ','FOREST AREA · DRIVE SLOW','#14532d','#fff');
complex(-36,-1,10,'',[['ಡೆಂಟಲ್ ಕ್ಲಿನಿಕ್','BAILUR DENTAL CLINIC','#f6f4ee','#1746a2']],{floors:1});
complex(-17,-1,12,'',[['CANARA BANK','ಕೆನರಾ ಬ್ಯಾಂಕ್','#0b6fb3','#ffe27a']],{color:'#f6f4ee'});
complex(46,-1,17,'',[['BLU ORCHID','BAR & RESTAURANT','#10245a','#8fe3ff']],{color:'#c9e097'});
complex(68,-1,17,'',[['ಟೈಲರ್ಸ್','LADIES TAILORS','#f6f4ee','#1b2a6b'],['ಹಣ್ಣು','FRUIT STALL','#1f7a1f','#fff']],{tiled:true});
complex(-52,-1,16,'',[['UNIVERSAL CLOTH STORES','ಬಟ್ಟೆ ಅಂಗಡಿ','#7b0f2b','#fff']],{tiled:true});
complex(119,-1,24,'SAFA COMPLEX',[['HOTEL UDUPI','ಉಪಾಹಾರ · TIFFIN','#fff3d6','#8c1d04'],['ಜ್ಯೂಸ್','COOL DRINKS','#0a93a8','#fff']],{color:'#9fd0c4'});
/* more shops near Bailur */
complex(156,1,30,'BAILUR CITY MALL',[['FASHION','ಫ್ಯಾಷನ್ ಹಬ್','#a31d5e','#fff'],['FAMILY SUPERMARKET','ಸೂಪರ್ ಮಾರ್ಕೆಟ್','#1f8a42','#fff'],['ELECTRONICS','& HOME APPLIANCES','#15306e','#ffe27a']],{floors:4,color:'#e6d6b8'});
complex(240,1,16,'',[['ಹಾರ್ಡ್‌ವೇರ್','HARDWARE & PAINTS','#8a2b12','#fff'],['ಟೈಲ್ಸ್','TILES & SANITARY','#2a2a30','#f0b91a']],{tiled:true});
complex(-190,1,10,'',[['ಮೊಬೈಲ್ ಕೇರ್','MOBILE CARE & RECHARGE','#1746a2','#fff']],{floors:1});
complex(-150,-1,14,'',[['ವಿದ್ಯಾ ಜ್ಯೋತಿ','VIDYA JYOTHI TUTORIALS · NEET · CET','#0e3d7a','#ffe27a']],{floors:2,color:'#f6f4ee'});
complex(92,-1,16,'',[['ಶ್ರೀ ಲಕ್ಷ್ಮಿ','STATIONERY · BOOKS · XEROX','#c28a10','#2a1608'],['ಕಂಪ್ಯೂಟರ್','COMPUTER INSTITUTE · TALLY · DTP','#1d3b6e','#fff']],{tiled:true});
complex(178,-1,16,'',[['ಹಾಲಿನ ಡೈರಿ','MILK PARLOUR · CURD · PANEER','#f6f4ee','#1746a2'],['ಹೇರ್ ಸಲೂನ್','GENTS & LADIES SALON','#7a1f5c','#fff']],{floors:1});
complex(204,-1,16,'',[['ಆಭರಣ','GOLD & SILVER JEWELLERS','#6b0f1a','#ffd66b'],['ಫಾರ್ಮಸಿ','PHARMACY · 24 HRS','#0a7a3a','#fff']],{floors:2,color:'#f2e6c8'});
complex(-180,-1,14,'',[['ಗ್ರಾಂಡ್','GRAND TAILORS & BOUTIQUE','#7a1f5c','#fff']],{floors:1,tiled:true});
/* hoardings and banners: education, shopping, school admissions */
function hoarding(x,side,title,sub,bg,fg){const a=atX(x),F=beside(x,side,7.6);if(rects.some(o=>Math.hypot(o.x-F.x,o.z-F.z)<Math.max(o.hw,o.hd)+3))return;for(const k of[-2.6,2.6])F.cyl(k,0,0,.1,.1,3.6,'#7d8289');circles.push({x:F.x,z:F.z,r:.5});
 const G=new Frame(F.x,F.z,Math.atan2(-a.tx*side,-a.tz*side));sign(G,0,4.1,.02,6.4,2.2,title,sub,bg,fg);sign(G,0,4.1,-.04,6.4,2.2,title,sub,bg,fg,Math.PI)}
function roadBanner(x,title,sub,bg,fg){const a=atX(x),F=new Frame(a.x,a.z,Math.atan2(a.tx,a.tz));for(const k of[-8.2,8.2]){const p=F.P(k,0,0);if(roadDist(p.x,p.z,[palli,oni,beedi,hill])<2.2)return}
 for(const k of[-8.2,8.2]){F.cyl(k,0,0,.13,.1,6.4,'#8b9198');const p=F.P(k,0,0);circles.push({x:p.x,z:p.z,r:.4})}
 sign(F,0,5.5,.03,15,1.6,title,sub,bg,fg);sign(F,0,5.5,-.03,15,1.6,title,sub,bg,fg,Math.PI)}
hoarding(-132,-1,'ADMISSIONS OPEN 2027-28','ಪ್ರವೇಶ ಪ್ರಾರಂಭ · NURSERY TO 10TH · KANNADA & ENGLISH MEDIUM','#0e3d7a','#ffe27a');
hoarding(-40,1,'PU COLLEGE ADMISSIONS','SCIENCE · COMMERCE · ARTS · HOSTEL FACILITY','#7a1f1f','#fff');
hoarding(34,-1,'MEGA FESTIVAL SALE','UP TO 50% OFF · SAREES · SHOES · MOBILES','#c2182e','#ffe27a');
hoarding(128,1,'BAILUR CITY MALL','GRAND OPENING · SHOP · DINE · ENJOY','#1f3b75','#ffd66b');
hoarding(172,1,'COACHING CLASSES','NEET · CET · KAS · SPOKEN ENGLISH · NEW BATCH','#0a6a4a','#fff');
hoarding(-206,-1,'SCHOOL ADMISSIONS','LKG TO 7TH · FREE BUS FACILITY · ಸಂಪರ್ಕಿಸಿ','#8a4a0e','#fff');
roadBanner(-58,'ADMISSIONS OPEN · BAILUR VIDYA MANDIRA','ಪ್ರವೇಶ ಪ್ರಾರಂಭ · NURSERY TO 10TH','#0e3d7a','#ffe27a');
roadBanner(58,'FESTIVAL OFFER · UP TO 50% OFF','TEXTILES · FOOTWEAR · ELECTRONICS · BAILUR MALL','#b01a2c','#ffe27a');
roadBanner(200,'WELCOME TO BAILUR','ಬೈಲೂರಿಗೆ ಸ್ವಾಗತ · EDUCATION · TRADE · TEMPLES','#14532d','#fff');
/* bus stop */
{const F=beside(24,-1,7.6);F.box(-6,6,-.1,.075,-4,1.6,'#9d998f');for(const k of[-4,4])for(const z of[-.6,-2.6])F.cyl(k,0,z,.09,.09,2.9,'#9aa0a6');F.box(-4.6,4.6,2.9,3.1,-3.2,.2,'#a8432c');F.box(-3.5,3.5,.45,.58,-2.6,-2,'#7a4d2a');F.box(-4.2,4.2,0,2.5,-2.9,-2.75,'#f2ead6','wall');
 sign(F,0,3.55,.1,7,.85,'ಬೈಲೂರು ಬಸ್ ನಿಲ್ದಾಣ','BAILUR BUS STOP','#f0b91a','#141414');for(const[k,c]of[[-2,'#c22a72'],[0,'#1c57b8'],[2.3,'#1f8a42']])person(F,k,-1.2,c);F.solid(-4.6,4.6,-3.2,-2.6)}
/* Palli / Neere road */
civic(palli,62,1,8,'ಆರೋಗ್ಯ ಕೇಂದ್ರ','KOWDUR SRINIVASA HEGDE HEALTH CENTRE','#f6f4ee');
civic(palli,84,-1,6,'ಡೆಂಟಲ್','DENTAL SPECIALITY HOSPITAL','#c9e097',1);
civic(palli,118,1,10,'ಗುರುಕೃಪಾ ಆಸ್ಪತ್ರೆ','GURUKRIPA GENERAL HOSPITAL','#a8bfe4',3,11);
school();
mahalingeshwara(); garodi(); beediArch();
shrine(-92,-1,14,'ಶ್ರೀ ಗಣಪತಿ ಗುಡಿ','SRI GANAPATHI GUDI');shrine(150,-1,13,'ಶ್ರೀ ದುರ್ಗಾಪರಮೇಶ್ವರಿ','SRI DURGAPARAMESHWARI GUDI');shrine(262,1,14,'ಶ್ರೀ ಹನುಮಾನ್ ಮಂದಿರ','SRI HANUMAN MANDIRA');katte(-118,-1,11);katte(128,-1,11);

/* village road walls and houses */
const freeSpot=(x,z,r)=>roadDist(x,z)>r*.8&&!rects.some(o=>Math.hypot(o.x-x,o.z-z)<Math.max(o.hw,o.hd)+r)&&!(x>-102&&x<-58&&z>-250&&z<-206);
for(const R of[beedi,oni,palli])for(let i=8;i<R.S.length-4;i+=7)for(const side of[-1,1]){const s=R.S[i],off=R.w/2+10,x=s.x+s.nx*side*off,z=s.z+s.nz*side*off;if(rnd()<.72&&Math.hypot(x-HILL.x,z-HILL.z)>185&&freeSpot(x,z,7.5))house(x,z,Math.atan2(-s.nx*side,-s.nz*side))}
for(let i=6;i<beedi.S.length-6;i+=2)for(const side of[-1,1]){const P=s=>[s.x+s.nx*side*4.6,s.z+s.nz*side*4.6],a=P(beedi.S[i]),b=P(beedi.S[i+2]);const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(i%12<8&&roadDist(mx,mz,[beedi])>1.6&&roadDist(mx,mz,[main])>8&&!rects.some(o=>Math.hypot(o.x-mx,o.z-mz)<Math.max(o.hw,o.hd)+1))wallSeg(...a,...b)}
for(let x=-345;x<350;x+=13)for(const side of[-1,1]){if(x>-295&&x<230)continue;const a=atX(x),off=13+rnd()*5,px=a.x+a.nx*side*off,pz=a.z+a.nz*side*off;if(freeSpot(px,pz,7))house(px,pz,Math.atan2(-a.nx*side,-a.nz*side))}
/* entry boards and speed breakers */
function board(x,side,title,sub,bg,fg){const F=beside(x,side,7.4);for(const k of[-1.8,1.8])F.cyl(k,0,0,.08,.08,2.2,'#9aa0a6');const a=atX(x);const G=new Frame(F.x,F.z,Math.atan2(-a.tx*side,-a.tz*side));sign(G,0,2.7,.02,4.4,1.3,title,sub,bg,fg)}
board(-315,1,'ಬೈಲೂರು','BAILUR · PIN 574102','#f6c21c','#111');board(-105,1,'ದೇವಸ್ಥಾನ ← 250 m','BEEDI BAILUR ROAD','#0e5c3a','#fff');board(-14,1,'PALLI CROSS →','ಪಳ್ಳಿ · NITTE','#0e5c3a','#fff');board(106,1,'ONIMAJAL CROSS','ಒನಿಮಜಲ್','#0e5c3a','#fff');board(300,1,'ಕಾರ್ಕಳ →','RANGANAPALKE · KARKALA','#0e5c3a','#fff');
const humps=[-26,30,108].map(x=>atX(x));
for(const h of humps)for(let k=0;k<18;k++){const F=new Frame(h.x+h.nx*(k*.5-4.25),h.z+h.nz*(k*.5-4.25),Math.atan2(h.nz*-1,h.nx));F.box(-.25,.25,0,.11,-.3,.3,k%2?'#e8b91c':'#1b1b1d')}

/* poles and wires */
const wirePts=[];
for(const side of[-1,1]){let prev=null;for(let x=-340;x<=345;x+=28){const a=atX(x),px=a.x+a.nx*side*6.3,pz=a.z+a.nz*side*6.3;if(roadDist(px,pz,[palli,oni,beedi,hill])<2){prev=null;continue}
 const F=new Frame(px,pz,Math.atan2(a.tx,a.tz));F.cyl(0,0,0,.17,.11,8.6,'#a7a399');F.box(-.8,.8,8.1,8.24,-.06,.06,'#5a3319');circles.push({x:px,z:pz,r:.22});
 if(side>0&&x%56===0){F.box(-.05,1.2*side,7.3,7.4,-.05,.05,'#8b9198');F.box(1*side-.25,1*side+.25,7.15,7.3,-.2,.2,'#ffe9b0','lamp')}
 const tips=[-.7,.7].map(k=>F.P(k,8.25,0));if(prev)for(let j=0;j<2;j++)for(let i=0;i<6;i++)for(const t of[i/6,(i+1)/6]){const p=prev[j].clone().lerp(tips[j],t);p.y-=.5*4*t*(1-t);wirePts.push(p)}prev=tips}}
scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wirePts),new THREE.LineBasicMaterial({color:0x1a1a1a})));

/* coconut, areca and shade trees as instances */
function geoFrom(fn){const save=new Map(buckets);buckets.clear();fn(new Frame(0,0,0,0));const out=[];for(const B of buckets.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(B.c,3));out.push(g)}buckets.clear();save.forEach((v,k)=>buckets.set(k,v));return out[0]}
const palmGeo=geoFrom(F=>{F.cyl(0,0,0,.24,.13,9,'#8a6f4e',6);for(let k=0;k<9;k++){const a=k/9*6.283+rnd()*.3,dx=Math.cos(a),dz=Math.sin(a),P=t=>[dx*3.6*t,9+1.5*Math.sin(t*2.2)-1.7*t*t,dz*3.6*t],c=k%2?'#3f7a26':'#57902f';
 for(let i=0;i<6;i++){const p=P(i/6),q=P((i+1)/6),w=.85*Math.sin(Math.PI*Math.min(i/6+.18,.96));for(const s of[-1,1]){const tip=[(p[0]+q[0])/2-dz*s*w,(p[1]+q[1])/2-.3*w,(p[2]+q[2])/2+dx*s*w];F.poly([p,q,tip],c);F.poly([tip,q,p],c)}}}F.cyl(0,8.5,0,.34,.2,.4,'#6f8a2c',6)});
const crownGeo=geoFrom(F=>{F.cyl(0,0,0,.35,.22,3.2,'#6e553c',7);for(const[x,y,z,r]of[[0,4.6,0,2.2],[1.5,3.9,.4,1.5],[-1.4,4,-.5,1.6],[.2,3.9,-1.6,1.4],[-.3,4.1,1.5,1.4]]){const g=new THREE.IcosahedronGeometry(r,1),p=g.attributes.position;for(let i=0;i<p.count;i+=3)F.poly([0,1,2].map(j=>[x+p.getX(i+j),y+p.getY(i+j)*.8,z+p.getZ(i+j)]),rnd()<.5?'#3d6e2a':'#4c8233')}});
const jungle=[],bushes=[],tufts=[];
const clear=(x,z,d,r)=>d>r&&freeSpot(x,z,r)&&!paddies.some(p=>Math.abs(p[0]-x)<13&&Math.abs(p[1]-z)<11)&&!(Math.abs(x+80)<30&&z>-260&&z<-196);
for(let i=0;i<9000&&palms.length<(mobile?260:460);i++){const x=-430+rnd()*860,z=-300+rnd()*560,d=roadDist(x,z);if(d<6||d>60)continue;if(!clear(x,z,d,d<25?6:3))continue;if(Math.abs(z-atX(x).z)<22&&x>-300&&x<230)continue;palms.push([x,z,.65+rnd()*.55])}
/* areca gardens in rows */
for(const[cx,cz]of[[-150,70],[60,-95],[-30,-140],[200,70],[-260,-70]])for(let i=0;i<8;i++)for(let j=0;j<6;j++){const x=cx+i*4.2-15+rnd(),z=cz+j*4.2-11+rnd();if(clear(x,z,roadDist(x,z),3))palms.push([x,z,.55+rnd()*.12])}
const want=mobile?2200:5600;
for(let i=0;i<60000&&jungle.length<want;i++){const x=-540+rnd()*1080,z=-440+rnd()*840,d=roadDist(x,z),far=Math.abs(z-atX(x).z);if(d<10||Math.hypot(x-HILL.x,z-HILL.z)<66||(far<45&&x>-200&&x<230&&rnd()<.75))continue;if(!clear(x,z,d,4))continue;jungle.push([x,z,.8+rnd()*.9]);if(rnd()<.45)bushes.push([x+rnd()*6-3,z+rnd()*6-3,.6+rnd()*.8])}
/* thick forest walls beside the highway at both ends */
for(let x=-350;x<=350;x+=4.5)for(const side of[-1,1]){if(x>-300&&x<235)continue;for(let k=0;k<3;k++){const a=atX(x),o=13+k*6+rnd()*4,px=a.x+a.nx*side*o+rnd()*3,pz=a.z+a.nz*side*o+rnd()*3;if(clear(px,pz,roadDist(px,pz),4))(k?jungle:bushes).push([px,pz,.9+rnd()*.6])}}
/* forest covering Umikkal hill */
for(let i=0,n=0;i<30000&&n<(mobile?900:2300);i++){const a=rnd()*6.283,r=68+rnd()*140,x=HILL.x+Math.cos(a)*r,z=HILL.z+Math.sin(a)*r,d=roadDist(x,z);if(d<10||(z>HILL.z+30&&Math.abs(x-HILL.x)<30&&r<100)||!clear(x,z,d,3))continue;jungle.push([x,z,.7+rnd()*.8]);n++;if(rnd()<.6)bushes.push([x+rnd()*5-2.5,z+rnd()*5-2.5,.6+rnd()*.8])}
/* grass clumps along every road and through the meadows */
for(const R of roads)for(const s of R.S)for(const side of[-1,1])for(let k=0;k<(mobile?1:3);k++){const o=R.w/2+R.shoulder+.4+rnd()*6,x=s.x+s.nx*side*o+rnd()*2-1,z=s.z+s.nz*side*o+rnd()*2-1;if(roadDist(x,z)>1.8&&!rects.some(q=>Math.hypot(q.x-x,q.z-z)<Math.max(q.hw,q.hd)+.5))tufts.push([x,z,.6+rnd()*.8])}
for(let i=0;i<(mobile?3000:12000);i++){const x=-420+rnd()*840,z=-440+rnd()*780;if(roadDist(x,z)>5&&!rects.some(q=>Math.hypot(q.x-x,q.z-z)<Math.max(q.hw,q.hd))&&Math.hypot(x-HILL.x,z-HILL.z)>58)tufts.push([x,z,.6+rnd()])}
/* hillside canopy */
for(let i=0;i<(mobile?500:1400);i++){const a=rnd()*6.283,r=470+rnd()*110;jungle.push([Math.cos(a)*r,Math.sin(a)*r,1.6+rnd()*1.4])}
for(const[x,s]of[[-97,-1],[-192,-1],[4,-1],[100,-1],[235,1]]){const a=atX(x);trees.push([a.x+a.nx*s*11,a.z+a.nz*s*11,1.1])}
const leafMat=std({side:THREE.DoubleSide,roughness:.95});
function instances(geo,list,r,shadow=true){const cells=new Map();for(const t of list){const k=Math.floor(t[0]/220)+':'+Math.floor(t[1]/220);(cells.get(k)||cells.set(k,[]).get(k)).push(t)}
 for(const L of cells.values()){const m=new THREE.InstancedMesh(geo,leafMat,L.length),o=new THREE.Object3D(),c=new THREE.Color();L.forEach(([x,z,s],i)=>{o.position.set(x,H(x,z),z);o.scale.set(s,s*(.85+rnd()*.35),s);o.rotation.y=rnd()*6.28;o.updateMatrix();m.setMatrixAt(i,o.matrix);c.setHSL(.24,.25,.74+rnd()*.24);m.setColorAt(i,c);if(r&&Math.abs(x)<425&&z>-295&&z<265)circles.push({x,z,r:r*s})});m.castShadow=shadow&&!mobile;m.computeBoundingSphere();scene.add(m)}}
const tuftGeo=geoFrom(F=>{for(let i=0;i<7;i++){const a=i*.9,r=.28,x=Math.cos(a)*r,z=Math.sin(a)*r,c=i%2?'#5f9a32':'#79ad3e',t=[x*2,.42+(i%3)*.14,z*2];F.poly([[x-.07,0,z],[x+.07,0,z],t],c);F.poly([t,[x+.07,0,z],[x-.07,0,z]],c)}});
const forestGeo=geoFrom(F=>{F.cyl(0,0,0,.22,.14,3,'#5d4632',5);for(const[x,y,z,r,q]of[[0,4.2,0,1.9,0],[1.2,3.3,.3,1.3,1],[-1.1,3.4,-.4,1.4,0],[.1,5.5,.2,1.3,1],[-.2,3.2,1.2,1.1,0]]){const g=new THREE.IcosahedronGeometry(r,0),p=g.attributes.position;for(let i=0;i<p.count;i+=3)F.poly([0,1,2].map(j=>[x+p.getX(i+j)*(1+.18*Math.sin(i*7+j)),y+p.getY(i+j)*.85,z+p.getZ(i+j)]),q?'#3a6a28':i%2?'#2c5522':'#487a2e')}});
const bushGeo=geoFrom(F=>{for(const[x,y,z,r]of[[0,.55,0,.9],[.8,.4,.3,.6],[-.7,.4,-.3,.65]]){const g=new THREE.IcosahedronGeometry(r,0),p=g.attributes.position;for(let i=0;i<p.count;i+=3)F.poly([0,1,2].map(j=>[x+p.getX(i+j),y+p.getY(i+j)*.8,z+p.getZ(i+j)]),i%2?'#3f6f26':'#558a2f')}});

/* ---------- vehicles ---------- */
const vm=new Map();
const M=(c,rough=.28,metal=.45)=>{const k=c+rough+metal;if(!vm.has(k))vm.set(k,new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,envMap,envMapIntensity:.85}));return vm.get(k)};
const add=(g,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m};
const bx=(g,w,h,d,x,y,z,c,rx=0)=>add(g,new THREE.BoxGeometry(w,h,d),M(c),x,y,z,rx);
/* side profile [z,y] pushed out to a width, with rounded edges */
function hull(g,pts,width,c,bevel=.06){const sh=new THREE.Shape(pts.map(([z,y])=>new THREE.Vector2(z,y)));const geo=new THREE.ExtrudeGeometry(sh,{depth:width-bevel*2,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:3});geo.translate(0,0,-(width-bevel*2)/2);geo.rotateY(-Math.PI/2);return add(g,geo,M(c))}
function wheel(g,x,z,r,w){add(g,new THREE.TorusGeometry(r-w*.42,w*.42,10,20),M('#121214',.85,0),x,r,z,0,Math.PI/2);add(g,new THREE.CylinderGeometry(r*.55,r*.55,w*.6,16),M('#c4c8cd',.25,.85),x,r,z,0,0,Math.PI/2);add(g,new THREE.CylinderGeometry(r*.16,r*.16,w*.75,10),M('#33363a'),x,r,z,0,0,Math.PI/2)}
function label(g,title,sub,bg,fg,w,h,x,y,z,ry=0){add(g,new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:signTex(title,sub,bg,fg,512,Math.max(64,Math.round(512*h/w))),roughness:.6}),x,y,z,0,ry)}
function bike(g){const c=pick(['#c22b1f','#1c57b8','#141416']);for(const z of[-.66,.66]){const n=g.children.length;wheel(g,0,z,.31,.1);const grp=new THREE.Group();grp.name='W';grp.userData.R=.31;grp.position.set(0,.31,z);for(const c of g.children.splice(n)){c.position.y-=.31;c.position.z-=z;grp.add(c)}(g.userData.wh=g.userData.wh||[]).push(grp)}hull(g,[[-.62,.6],[.3,.45],[.55,.75],[.2,.95],[-.1,.86],[-.75,.82]],.26,c,.08);bx(g,.28,.09,.6,0,.9,-.32,'#141416');bx(g,.06,.7,.06,0,.72,.64,'#c4c8cd',-.3);bx(g,.68,.05,.05,0,1.1,.54,'#22242a');add(g,new THREE.SphereGeometry(.09,10,8),M('#fff6d0'),0,.96,.68);
 bx(g,.38,.62,.26,0,1.28,-.18,pick(GOOD),.18);add(g,new THREE.SphereGeometry(.18,14,10),M(pick(['#e8e4da','#c22b1f','#141416']),.2,.4),0,1.75,-.06);for(const x of[-.13,.13]){bx(g,.13,.14,.5,x,.93,.02,'#232a3d');bx(g,.11,.5,.12,x,.66,.28,'#232a3d',.2)}}
/* merge each vehicle's parts per material so it draws cheaply */
function bake(g){const by=new Map();g.updateMatrixWorld(true);for(const m of g.children){const geo=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);(by.get(m.material)||by.set(m.material,[]).get(m.material)).push(geo)}
 const out=new THREE.Group();for(const[mat,list]of by){const mesh=new THREE.Mesh(mergeGeometries(list),mat);mesh.castShadow=true;mesh.receiveShadow=true;out.add(mesh)}return out}
const models={},waiting=[];
function dress(g,type){const m=models[type==='auto'?'auto':'bus'].clone(true);m.rotation.y=Math.PI;
 const paint={private:['#1457a8','#ef7a14'],school:['#f2b90f','#141416']}[type];
 m.traverse(o=>{if(!o.isMesh)return;o.castShadow=!o.material.transparent;if(paint&&/Bus_(Body|Stripe)/.test(o.material.name)){const i=/Body/.test(o.material.name)?0:1;o.material=o.material.clone();o.material.color.set(paint[i])}});g.add(m);
 if(type==='auto'){label(g,'ಬೈಲೂರು ಆಟೋ','KA 20 · 4102','#fff','#111',.42,.13,0,.56,-1.455,Math.PI);return}
 const[t,sub]={bus:['ಕಾರ್ಕಳ – ಉಡುಪಿ','KARKALA · BAILUR · UDUPI'],private:['ಶ್ರೀ ದುರ್ಗಾ','HIRIYADKA · BAILUR · KARKALA'],school:['ಶಾಲಾ ವಾಹನ','SCHOOL BUS']}[type];
 label(g,t,sub,'#111','#ffd21c',1.9,.34,0,2.8,4.87);label(g,t,sub,'#f4f1e8','#8c1d10',3.6,.42,1.29,2.78,-.6,Math.PI/2);label(g,t,sub,'#f4f1e8','#8c1d10',3.6,.42,-1.29,2.78,-.6,-Math.PI/2)}
const WHL={auto:[[0,.26,-1.05,.26,.13],[-.67,.29,.85,.29,.16],[.67,.29,.85,.29,.16]],bus:[[1.1,.55,3.05,.55,.34],[-1.1,.55,3.05,.55,.34],[1.1,.55,-3.15,.55,.34],[-1.1,.55,-3.15,.55,.34]]};
function splitWheels(scene,list){scene.updateMatrixWorld(true);const piv=list.map(([x,y,z,R])=>{const p=new THREE.Group();p.name='W';p.userData.R=R;p.position.set(x,y,z);return p});const meshes=[];scene.traverse(o=>{if(o.isMesh&&/^(Tyre|Rim|Chrome|Dark)/.test(o.material.name))meshes.push(o)});let moved=0;
 for(const m of meshes){const g=m.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;const idx=g.index?Array.from(g.index.array):Array.from({length:pa.count},(_,i)=>i);const keep=[],out=piv.map(()=>({p:[],n:[],u:[]}));const v=[0,1,2].map(()=>new THREE.Vector3()),c=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(m.matrixWorld),nv=new THREE.Vector3();
  for(let i=0;i<idx.length;i+=3){c.set(0,0,0);for(let j=0;j<3;j++){v[j].fromBufferAttribute(pa,idx[i+j]).applyMatrix4(m.matrixWorld);c.add(v[j])}c.multiplyScalar(1/3);let hit=-1;
   list.forEach(([x,y,z,R,w],k)=>{if(hit>=0)return;const r=Math.hypot(c.y-y,c.z-z);if(Math.abs(c.x-x)<=w/2+.03&&r<=R+.03&&(m.material.name.startsWith('Dark')?r<=R*.36:true))hit=k});
   if(hit<0){keep.push(idx[i],idx[i+1],idx[i+2]);continue}moved++;const o=out[hit],cc=list[hit];for(let j=0;j<3;j++){o.p.push(v[j].x-cc[0],v[j].y-cc[1],v[j].z-cc[2]);if(na){nv.fromBufferAttribute(na,idx[i+j]).applyMatrix3(nm).normalize();o.n.push(nv.x,nv.y,nv.z)}if(ua)o.u.push(ua.getX(idx[i+j]),ua.getY(idx[i+j]))}}
  g.setIndex(keep);out.forEach((o,k)=>{if(!o.p.length)return;const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));if(o.n.length)ng.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));if(o.u.length)ng.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));const mm=new THREE.Mesh(ng,m.material);mm.castShadow=true;piv[k].add(mm)})}
 piv.forEach(p=>scene.add(p));return moved}
async function loadModels(){const L=new GLTFLoader();for(const[k,d]of[['auto','auto.glb'],['bus','bus.glb'],['statue','statue.glb']]){try{const g=await L.parseAsync((await ASSET(d)).buffer,'');g.scene.traverse(o=>{if(o.isMesh){o.material.envMap=envMap;o.material.envMapIntensity=.6}});models[k]=g.scene}catch(e){console.error(e)}}
 for(const k of['auto','bus'])if(models[k]){try{window.__wheelsMoved=(window.__wheelsMoved||0)+splitWheels(models[k],WHL[k])}catch(e){console.error(e)}}
 for(const[g,type]of waiting)if(models[type==='auto'?'auto':'bus'])dress(g,type);
 if(models.statue){const m=models.statue;m.rotation.y=Math.PI;m.position.set(HILL.x,H(HILL.x,HILL.z-12)+7,HILL.z-12);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.material.envMapIntensity=1.1}});scene.add(m)}}
function vehicle(type){const g=new THREE.Group();/* front is +Z */
 if(type!=='bike'){waiting.push([g,type]);scene.add(g);return g}
 bike(g);
 const wh=g.userData.wh||[],o=bake(g);for(const w of wh)o.add(w);scene.add(o);return o}
/* parked: auto stand, school bus, bus at the stop */
function parked(){const put=(type,x,z,ry)=>{const o=vehicle(type);o.position.set(x,H(x,z)+.07,z);o.rotation.y=ry;const L=type==='auto'?.9:3.6,r=type==='auto'?.75:1.35;for(const k of[-L,0,L])circles.push({x:x+Math.sin(ry)*k,z:z+Math.cos(ry)*k,r})};
 const east=a=>Math.atan2(a.tx,a.tz);
 for(let i=0;i<4;i++){const a=atX(-4+i*0+i*2.1),p=beside(1+i*2.1,-1,7.9);put('auto',p.x,p.z,east(a)+Math.PI/2)}
 const sp=beside(52,1,7.4);put('private',sp.x,sp.z,east(atX(52)));
 const i=Math.round(150/palli.len*(palli.S.length-1)),s=palli.S[i];put('school',s.x-s.nx*7,s.z-s.nz*7,Math.atan2(s.tx,s.tz))}
const SIZE={auto:[1.1,1.3],bus:[1.5,4.6],private:[1.5,4.6],school:[1.5,4.6],bike:[.6,1]};
const traffic=[['bus',80,1],['private',460,-1],['school',300,1],['auto',150,1],['auto',330,1],['auto',520,1],['auto',240,-1],['auto',600,-1],['bike',220,1],['bike',420,1],['bike',130,-1],['bike',380,-1]].map(([type,d,dir])=>({type,d,dir,v:SIZE[type][1]>2?8:type==='auto'?7:10,cur:0,mesh:vehicle(type),x:0,z:0,h:0}));
const along=d=>{const S=main.S,f=d/main.len*(S.length-1),i=Math.min(S.length-2,Math.max(0,Math.floor(f))),t=f-i,a=S[i],b=S[i+1],L=k=>a[k]+(b[k]-a[k])*t;return{x:L('x'),z:L('z'),tx:L('tx'),tz:L('tz'),nx:L('nx'),nz:L('nz')}};

/* ---------- player ---------- */
const car={x:0,z:0,h:0,v:0,steer:0,fuel:100,bump:0};
const carRoot=new THREE.Group(),carBody=new THREE.Group();carRoot.add(carBody);scene.add(carRoot);
const wheelNodes=[];
const lights=new THREE.Group();carRoot.add(lights);
for(const x of[-.6,.6]){const l=new THREE.SpotLight(0xfff0d0,0,70,.5,.5,1.2);l.position.set(x,.7,-2.1);l.target.position.set(x*1.5,0,-20);lights.add(l,l.target)}
async function loadCar(){const bin=await ASSET('car.glb');const g=await new GLTFLoader().parseAsync(bin.buffer,'');
 g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.material.envMap=envMap;if(o.material.name.startsWith('Paint')){o.material.roughness=0.18;o.material.metalness=0.65;o.material.envMapIntensity=1.25;}else{o.material.envMapIntensity=1.0;}if(o.material.name==='Glass_Tinted'){o.material.transparent=true;o.material.opacity=.3;o.material.depthWrite=false}}});
 carBody.add(g.scene);for(const n of['FL','FR','RL','RR']){const w=g.scene.getObjectByName('Wheel_'+n);if(w){w.rotation.order='YXZ';wheelNodes.push({w,front:n[0]==='F'})}}}

/* ---------- Sheru the lion (rigged at load from baked mesh data) ---------- */
function makeLion(b64){
 const bin=b64,hl=new DataView(bin.buffer).getUint32(0,true),HD=JSON.parse(new TextDecoder().decode(bin.subarray(4,4+hl))),n=HD.n;
 let o=Math.ceil((4+hl)/4)*4;const grab=(C,len)=>{const a=new C(bin.buffer.slice(o,o+len*C.BYTES_PER_ELEMENT));o+=len*C.BYTES_PER_ELEMENT;return a};
 const q=grab(Uint16Array,n*3),nq=grab(Int8Array,n*3),cl=grab(Uint8Array,n*3),si=grab(Uint8Array,n*4),sw=grab(Uint8Array,n*4);
 const pos=new Float32Array(n*3),nrm=new Float32Array(n*3),col=new Float32Array(n*3),swf=new Float32Array(n*4),sif=new Uint16Array(n*4);
 for(let i=0;i<n*3;i++){const k=i%3;pos[i]=HD.mn[k]+q[i]/65535*(HD.mx[k]-HD.mn[k]);nrm[i]=nq[i]/127;col[i]=Math.pow(cl[i]/255,2.2)}
 for(let i=0;i<n*4;i++){swf[i]=sw[i]/255;sif[i]=si[i]}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nrm,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
 geo.setAttribute('skinIndex',new THREE.BufferAttribute(sif,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(swf,4));HD.groups.forEach(g=>geo.addGroup(g.start,g.count,g.materialIndex));
 const root=new THREE.Group(),B={};
 const defs=[['hips',null,0,.89,0],['spine','hips',0,1.34,0],['head','spine',0,1.45,0],['thighP','hips',.09,.89,0],['shinP','thighP',.09,.48,0],['thighM','hips',-.09,.89,0],['shinM','thighM',-.09,.48,0],['upP','spine',.22,1.37,0],['foreP','upP',.50,1.37,0],['upM','spine',-.22,1.37,0],['foreM','upM',-.50,1.37,0]];
 const W={};const bones=defs.map(([nm,par,x,y,z])=>{const b=new THREE.Bone();b.name=nm;W[nm]=[x,y,z];const p=par?W[par]:[0,0,0];b.position.set(x-p[0],y-p[1],z-p[2]);if(par)B[par].add(b);B[nm]=b;return b});
 const mesh=new THREE.SkinnedMesh(geo,[new THREE.MeshStandardMaterial({color:0x15171c,roughness:.2,metalness:.9}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0})]);
 mesh.add(B.hips);root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));mesh.frustumCulled=false;mesh.castShadow=true;
 const rest={};for(const b of bones)rest[b.name]=b.quaternion.clone();
 const L={root,mesh,B,W,rest,bones};
 const tv=new THREE.Vector3(),tu=new THREE.Vector3(),tp=new THREE.Vector3(),tE=new THREE.Vector3(),qU=new THREE.Quaternion(),qF=new THREE.Quaternion(),X=new THREE.Vector3();
 /* two-bone arm reach: target and pole are in lion-local metres */
 L.reach=(sd,T,pole)=>{const S=new THREE.Vector3(...W[sd>0?'upP':'upM']),E0=new THREE.Vector3(...W[sd>0?'foreP':'foreM']),a=.285,b=.40,
  d=Math.min(a+b-.01,Math.max(Math.abs(a-b)+.02,tv.copy(T).sub(S).length()));tu.copy(T).sub(S).normalize();
  const x=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x));tp.copy(pole).addScaledVector(tu,-pole.dot(tu)).normalize();
  tE.copy(S).addScaledVector(tu,x).addScaledVector(tp,h);const Tn=tv.copy(S).addScaledVector(tu,d);
  X.set(sd,0,0);const up=B[sd>0?'upP':'upM'],fo=B[sd>0?'foreP':'foreM'];
  qU.setFromUnitVectors(X,tu.copy(tE).sub(S).normalize());qF.setFromUnitVectors(X,tp.copy(Tn).sub(tE).normalize());
  up.quaternion.copy(qU);fo.quaternion.copy(qU).invert().multiply(qF)};
 return L}

/* open the roof so the driver can be seen from the chase camera */
function openRoof(root){root.traverse(o=>{if(!o.isMesh||!o.material||!o.geometry.index)return;const n=o.material.name,I=o.geometry.index,P=o.geometry.attributes.position;let lim;
 if(/^Paint/.test(n))lim=(x,y,z)=>y>.93&&Math.abs(x)<.62&&z>-.6&&z<1.3;else if(/^(Trim|Gloss)_Black/.test(n))lim=(x,y,z)=>y>.9&&Math.abs(x)<.62&&z>-.6&&z<1.3;else if(n==='Glass_Tinted')lim=(x,y,z)=>y>.9&&Math.abs(x)<.6&&z>-.25&&z<.95;else return;
 const a=I.array,out=[];for(let t=0;t<a.length;t+=3){let x=0,y=0,z=0;for(let k=0;k<3;k++){const i=a[t+k];x+=P.getX(i);y+=P.getY(i);z+=P.getZ(i)}if(!lim(x/3,y/3,z/3))out.push(a[t],a[t+1],a[t+2])}
 o.geometry.setIndex(new THREE.BufferAttribute(a instanceof Uint32Array?new Uint32Array(out):new Uint16Array(out),1))})}
let LION=null;
async function buildDriver(){const LB=await ASSET('lion.bin');openRoof(carBody);
 const L=makeLion(LB),SC=.66,SX=.38,SZ=.35,HY=.5,B=L.B;
 L.root.scale.setScalar(SC);L.root.position.set(SX,HY-.89*SC,SZ);
 B.thighP.rotation.x=1.2;B.shinP.rotation.x=-1.3;B.thighM.rotation.x=1.2;B.shinM.rotation.x=-1.3;
 carBody.add(L.root);
 const leather=new THREE.MeshStandardMaterial({color:0x17171b,roughness:.7});
 for(const x of[SX,-SX]){const c=new THREE.Mesh(new THREE.BoxGeometry(.5,.12,.55),leather);c.position.set(x,.38,SZ-.02);const b=new THREE.Mesh(new THREE.BoxGeometry(.5,.55,.1),leather);b.position.set(x,.68,SZ+.23);b.rotation.x=-.18;carBody.add(c,b)}
 const fl=new THREE.Mesh(new THREE.BoxGeometry(1.3,.03,1.9),leather);fl.position.set(0,.3,.3);carBody.add(fl);
 const dash=new THREE.Mesh(new THREE.BoxGeometry(1.4,.16,.4),leather);dash.position.set(0,.74,-.62);carBody.add(dash);
 const wb=new THREE.Group();wb.position.set(SX,.78,-.02);wb.rotation.x=-.42;const rim=new THREE.Group();wb.add(rim);
 const wm=new THREE.MeshStandardMaterial({color:0x101012,roughness:.55});
 rim.add(new THREE.Mesh(new THREE.TorusGeometry(.17,.018,10,28),wm));rim.add(new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.03,14).rotateX(Math.PI/2),wm));
 for(const a of[0,2.1,4.2]){const sp=new THREE.Mesh(new THREE.BoxGeometry(.15,.016,.012),wm);sp.position.set(Math.cos(a)*.085,Math.sin(a)*.085,0);sp.rotation.z=a;rim.add(sp)}
 const col=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.26,8).rotateX(Math.PI/2),wm);col.position.z=-.14;wb.add(col);
 carBody.add(wb);L.rim=rim;L.wb=wb;LION=L}
const _gp=new THREE.Vector3(),_pole=new THREE.Vector3();
function driverStep(dt){
 if(!LION||!carBody.visible)return;
 const L=LION,st=car.steer,t=performance.now()/1000,spd=Math.abs(car.v);
 // Steering wheel turns smoothly with car.steer
 L.rim.rotation.z=st*3.4;
 carRoot.updateMatrixWorld(true);
 // Left & right hands grip the wheel and rotate naturally as you turn
 // Right hand (sd=1) briefly reaches down to shift when AE.shift > 0
 const shifting=(typeof AE!=='undefined'&&AE&&AE.shift>0.02);
 for(const sd of[1,-1]){
  if(sd>0&&shifting){
   _gp.set(.12,.48,.05);
   L.reach(sd,_gp,_pole.set(.55,-.9,.25));
  }else{
   const baseA=sd>0?0.35:Math.PI-0.35;
   const micro=Math.sin(t*3.2+sd)*Math.min(.03,spd*.0015);
   _gp.set(Math.cos(baseA+micro)*.17,Math.sin(baseA+micro)*.17,0);
   L.rim.localToWorld(_gp);
   L.root.worldToLocal(_gp);
   L.reach(sd,_gp,_pole.set(sd*.42,-1,.18));
  }
 }
 // Subtle breathing, road vibration & lean into turns
 const breath=Math.sin(t*2.0)*.016;
 const roadBob=Math.sin(t*(6+spd*.35))*Math.min(.012,spd*.0006);
 L.B.head.rotation.y=st*1.05+Math.sin(t*.7)*.045;
 L.B.head.rotation.x=breath*0.6-Math.min(.12,spd*.004)+roadBob;
 L.B.spine.rotation.z=-st*.09;
 L.B.spine.rotation.x=-.08+breath+Math.min(.06,spd*.002);
 L.B.hips.position.y=.89+roadBob*1.4;}

/* ---------- on foot: Sheru gets out, walks, runs (v15 fixed arms + gait) ---------- */
let onFoot=false,kv=0,wph=0,lastStep=0,padTxt=0,jy=0,vy=0,landT=0,jHeld=false,gT=5,gA=0;
const pk={x:0,z:0,h:0},KC={n:'Walk',back:3.8,up:1.85,ahead:2.8,side:.75};
let doorAnim={active:false,mode:'out',t:0,dur:.9,doorPivot:null,seatDone:false};

function ensureCarDoor(){
 // Disabled floating grey box; return null so car.glb looks clean
 return null;
}

function lionSeat(){
 const L=LION,B=L.B;
 carBody.add(L.root);
 L.root.scale.setScalar(.66);
 L.root.rotation.set(0,0,0);
 L.root.position.set(.38,.5-.89*.66,.35);
 for(const b of L.bones)b.quaternion.copy(L.rest[b.name]);
 B.thighP.rotation.x=1.2;B.shinP.rotation.x=-1.3;
 B.thighM.rotation.x=1.2;B.shinM.rotation.x=-1.3;
 // Bent arms resting naturally toward wheel (no T-pose straight arms!)
 B.upP.rotation.set(-.55,0,-1.25);B.foreP.rotation.set(0,.85,0);
 B.upM.rotation.set(-.55,0,1.25);B.foreM.rotation.set(0,-.85,0);
}
const doorSnd=()=>{beep(190,.07,'square',.05);beep(120,.1,'square',.05,.08)};

function getOut(){
 if(onFoot||doorAnim.active||!LION||!running)return;
 if(Math.abs(car.v)>2.5){toast('Stop the car first',1.6);return}
 const fx=-Math.sin(car.h),fz=-Math.cos(car.h);
 pk.x=car.x;pk.z=car.z;pk.h=car.h;
 const sx=car.x-fz*1.85,sz=car.z+fx*1.85,[ox,oz]=pushOut(sx,sz,.4);
 car.x=sx+ox;car.z=sz+oz;car.v=0;car.steer=0;kv=0;wph=0;
 onFoot=true;jy=0;vy=0;landT=0;
 scene.add(LION.root);LION.root.scale.setScalar(.9);
 lionFoot(0.016);
 camSnap=true;$('app').classList.add('foot');doorSnd();
 toast('Sheru is out · Shift runs · F to sit back in',2.8);
}

function getIn(){
 if(!onFoot||doorAnim.active||!LION)return;
 if(Math.hypot(car.x-pk.x,car.z-pk.z)>4){toast('Walk up to your car first',1.6);return}
 car.x=pk.x;car.z=pk.z;car.h=pk.h;car.v=0;kv=0;onFoot=false;
 lionSeat();
 driverStep(0.016);
 camSnap=true;$('app').classList.remove('foot');doorSnd();
}

function toggleEnter(){onFoot?getIn():getOut()}
$('enter').onclick=e=>{toggleEnter();e.target.blur()};

function stepDoorAnim(dt){
 doorAnim.active=false;
}

function walk(dt){
 if(window.__dlgLock&&window.__dlgLock.active){kv=0;return;}
 const fwd=keys.up?1:0,bk=keys.down?1:0,run=keys.run&&fwd?1:0,kb=(keys.left?1:0)-(keys.right?1:0),ws=Math.abs(ctl.steer)>.03?-ctl.steer:kb;
 car.h+=ws*(run?2.0:2.7)*dt;
 const tv=fwd?(run?5.4:1.9):(bk?-1.2:0);kv+=(tv-kv)*Math.min(1,dt*(tv===0?10:5));
 const fx=-Math.sin(car.h),fz=-Math.cos(car.h);car.x+=fx*kv*dt;car.z+=fz*kv*dt;
 car.x=Math.max(-420,Math.min(420,car.x));car.z=Math.max(-420,Math.min(260,car.z));
 {const[ox,oz]=pushOut(car.x,car.z,.4);car.x+=ox;car.z+=oz}
 {const pfx=-Math.sin(pk.h),pfz=-Math.cos(pk.h);for(const k of[1.5,0,-1.5]){const dx=car.x-(pk.x+pfx*k),dz=car.z-(pk.z+pfz*k),d=Math.hypot(dx,dz),R=1.35;if(d<R&&d>1e-3){car.x+=dx/d*(R-d);car.z+=dz/d*(R-d)}}}
 for(const t of traffic){const tfx=Math.sin(t.h),tfz=Math.cos(t.h),[hw,hl]=SIZE[t.type];for(let j=-1;j<=1;j++){const tx=t.x+tfx*j*(hl-hw),tz=t.z+tfz*j*(hl-hw),dx=car.x-tx,dz=car.z-tz,d=Math.hypot(dx,dz),R=.4+hw;if(d<R&&d>1e-3){car.x+=dx/d*(R-d);car.z+=dz/d*(R-d)}}}
 if(keys.brake&&!jHeld&&jy<=.001){vy=4.7;beep(240,.06,'sine',.04)}jHeld=!!keys.brake;
 if(jy>0||vy>0){vy-=15*dt;jy+=vy*dt;if(jy<=0){jy=0;vy=0;landT=.25;beep(65,.09,'sine',.07)}}if(landT>0)landT=Math.max(0,landT-dt);
 car.v=0;car.steer*=.9;wph+=kv*dt*(Math.abs(kv)>3?2.65:4.1);
 const ns=Math.floor(wph/Math.PI);if(ns!==lastStep){lastStep=ns;if(Math.abs(kv)>.6&&jy<=0)beep(Math.abs(kv)>3?85:70,.06,'sine',Math.abs(kv)>3?.07:.045)}
}

function lionFoot(dt){
 if(!LION)return;
 const L=LION,B=L.B;
 const v=Math.abs(kv);
 const walkK=Math.min(1,v/1.9);
 const runK=Math.max(0,Math.min(1,(v-1.9)/3.2));
 const s=Math.sin(wph);
 const c=Math.cos(wph);
 const t=performance.now()/1000;
 const air=jy>.03;

 for(const b of L.bones)b.quaternion.copy(L.rest[b.name]);

 // Clean, simple man-like stride: opposite arm & leg swing (no cross-body tangle)
 const thighAmp=lerp(.32,.68,runK)*walkK;
 let tP= s*thighAmp;
 let tM=-s*thighAmp;

 const kneeSwing=lerp(.42,1.08,runK)*walkK;
 const kneePlant=lerp(.05,.16,runK)*walkK;
 let sP=-kneePlant - Math.max(0, c)*kneeSwing;
 let sM=-kneePlant - Math.max(0,-c)*kneeSwing;

 if(air){
  const up=vy>0?1:0;
  tP=lerp(.22,.72,up); tM=lerp(.1,.38,up);
  sP=lerp(-.25,-.92,up); sM=lerp(-.18,-.68,up);
 }else if(landT>0){
  const q=landT/.25;
  tP=tM=.42*q; sP=sM=-.76*q;
 }

 B.thighP.rotation.x=tP; B.thighM.rotation.x=tM;
 B.shinP.rotation.x=sP;  B.shinM.rotation.x=sM;

 // Arms hang straight down along sides, swinging cleanly opposite to legs
 const dropZ=1.48;
 const armSwing=lerp(.26,.72,runK)*walkK;
 const armFwdP=air ? -.28 : (-s*armSwing - runK*.10);
 const armFwdM=air ? -.28 : ( s*armSwing - runK*.10);
 B.upP.rotation.order='ZYX'; B.upM.rotation.order='ZYX';
 B.upP.rotation.set(armFwdP, 0, -dropZ);
 B.upM.rotation.set(armFwdM, 0,  dropZ);

 // Simple, steady elbow bend (relaxed when walking, slightly tighter when running)
 const elbowBend=lerp(.24,.88,runK)*walkK + .16 + (air?.28:0);
 B.foreP.rotation.set(0,  elbowBend, 0);
 B.foreM.rotation.set(0, -elbowBend, 0);

 // Subtle torso lean & gentle breathing
 const breath=Math.sin(t*2.0)*.015*(1-walkK*.6);
 const leanFwd=lerp(.02,.18,runK)*walkK + (air?.08:0);
 B.spine.rotation.x=breath - leanFwd;
 B.spine.rotation.y= s*lerp(.05,.09,runK)*walkK*(air?0:1);
 B.spine.rotation.z=0;

 B.hips.rotation.y=-s*lerp(.04,.07,runK)*walkK*(air?0:1);
 B.hips.rotation.z=Math.sin(t*.9)*.015*(1-walkK);

 B.head.rotation.x=leanFwd*.55 + Math.sin(2*wph)*.02*walkK;
 B.head.rotation.y=-s*lerp(.02,.04,runK)*walkK + Math.sin(t*.55)*.04*(1-walkK);

 const sc=L.root.scale.x;
 const bobAmp=lerp(.032,.075,runK)*walkK*sc;
 const bob=air?0:Math.abs(Math.sin(wph))*bobAmp;
 const crouch=landT>0?(landT/.25)*.1*sc:0;
 L.root.position.set(car.x, H(car.x,car.z)+bob+jy-crouch, car.z);
 L.root.rotation.y=car.h;
}
const _gt=new THREE.Vector3(),_gp2=new THREE.Vector3();
/* ---------- main menu ---------- */
let freeMode=false;
const MODES={story:'Story missions',free:'Free roam',night:'Night cruise'};
function initMode(){if(!MODES[opt.mode])opt.mode='story';freeMode=opt.mode!=='story';$('app').classList.toggle('free',freeMode);$('modeLbl').textContent=MODES[opt.mode];for(const b of document.querySelectorAll('.mcard'))b.classList.toggle('on',b.dataset.m===opt.mode);setMission()}
function setMode(m){if(!worldReady||!MODES[m])return;const was=opt.mode;opt.mode=m;if(m==='night')setTimeMode('night');else if(was==='night')setTimeMode('day');saveOpt();initMode()}
$('bMode').onclick=()=>{$('mmMode').hidden=false};$('mmModeBack').onclick=()=>{$('mmMode').hidden=true};
for(const b of document.querySelectorAll('.mcard'))b.onclick=()=>{setMode(b.dataset.m);$('mmMode').hidden=true};
$('bHow').onclick=()=>{$('mmHow').hidden=false};$('mmHowBack').onclick=()=>{$('mmHow').hidden=true};
function mmInit(){
 const IM=MMIMGS,sets=[[0,3,6,7,1,2],[4,1,5,2],[5,6,4,3]],gap=[4400,5600,6800];
 document.querySelectorAll('#mmPanels .pn').forEach((pn,pi)=>{let n=0,cur=null;
  const show=first=>{const i=sets[pi][n%sets[pi].length],sl=document.createElement('div');sl.className='sl'+(first?'':' in');
   const im=document.createElement('img');im.src=IM[i].d;im.alt='';im.decoding='async';const cp=document.createElement('span');cp.className='cap';cp.textContent=IM[i].c;sl.append(im,cp);pn.append(sl);
   if(!first){void sl.offsetWidth;sl.classList.remove('in');if(cur){const old=cur;old.classList.add('out');setTimeout(()=>old.remove(),900)}}cur=sl;n++};
  show(true);setInterval(()=>{if(!$('cover').hidden&&document.visibilityState==='visible')show(false)},gap[pi])})}
setTimeout(mmInit,0);

/* ---------- missions and routing ---------- */
const nearMain=(x,side,off)=>{const a=atX(x);return[a.x+a.nx*side*off,a.z+a.nz*side*off]};
const onRoad=(R,dist,off=0)=>{const s=R.S[Math.min(R.S.length-1,Math.round(dist/R.len*(R.S.length-1)))];return[s.x+s.nx*off,s.z+s.nz*off]};
const MIS=[
 ['Fill up the tank','Stop beside the pumps at the HP station on your left.',nearMain(-285,1,11),'Tank full'],
 ['First lesson','Drive to Jaladurga Driving School.',nearMain(-170,1,6),'Lesson passed'],
 ['Bus stop pickup','Collect a passenger at Bailur Bus Stop.',nearMain(24,-1,4.3),'Passenger on board'],
 ['Temple visit','Take the winding Beedi Bailur road to Sri Mahalingeshwara Temple.',[-80,-211],'Darshana done'],
 ['Collect the parcel','Pick up new clothes from Poornima Textiles.',nearMain(-16,1,6.5),'Parcel loaded'],
 ['College delivery','Deliver the parcel to the PU College on Palli road.',onRoad(palli,178,-4),'Delivered'],
 ['Hot tiffin','Collect the order from Hotel Namma Kadel.',nearMain(20,1,6.5),'Tiffin packed'],
 ['Festival breakfast','Carry the tiffin to Maarigudi.',nearMain(-74,-1,8),'Delivered'],
 ['Parashurama Theme Park','Climb the six hill curves and stop below the statue.',[-245,-319],'Park visited'],
 ['Fresh flowers','Buy jasmine garlands at the market flower stall.',nearMain(-40,-1,5.6),'Garlands bought'],
 ['Tender coconut','Pick up tender coconuts at the roadside stall.',nearMain(70,-1,5.6),'Coconuts loaded'],
 ['School run','Drop the children at the village school on Palli road.',onRoad(palli,160,-3),'Children dropped'],
 ['Farm sacks','Collect the rice sacks at Onimajal Cross.',onRoad(oni,Math.round(oni.len*.5),0),'Sacks loaded'],
 ['Express delivery','Rush the medicine to the pumps at the HP station. Beat the clock for full points!',nearMain(-300,-1,5.6),'Medicine delivered',{lim:95}],
 ['Night festival','Reach Parashurama Theme Park after dark and watch the fireworks. Evening comes soon, or pick Night in the menu.',[-245,-319],'Festival joined',{need:'night'}],
 ['Garage night','Finish the day at Ashwath Garage.',nearMain(-250,1,8),'Car serviced']];
const nodes=[],adj=[];
for(const R of roads){const first=nodes.length;R.S.forEach((s,i)=>{nodes.push([s.x,s.z]);adj.push([]);if(i){adj[first+i].push(first+i-1);adj[first+i-1].push(first+i)}});
 if(R!==main){let b=0;main.S.forEach((s,i)=>{if(Math.hypot(s.x-nodes[first][0],s.z-nodes[first][1])<Math.hypot(nodes[b][0]-nodes[first][0],nodes[b][1]-nodes[first][1]))b=i});adj[first].push(b);adj[b].push(first)}}
const nearest=(x,z)=>{let b=0,bd=1e9;nodes.forEach((n,i)=>{const d=(n[0]-x)**2+(n[1]-z)**2;if(d<bd){bd=d;b=i}});return b};
const dmz=(a,b)=>Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1]);
function routeTo(t){const goal=nearest(...t),start=nearest(car.x,car.z),dist=Array(nodes.length).fill(1e9),next=Array(nodes.length).fill(-1),open=new Set([goal]);dist[goal]=0;
 while(open.size){let u=-1;for(const i of open)if(u<0||dist[i]<dist[u])u=i;open.delete(u);if(u===start)break;for(const v of adj[u]){const d=dist[u]+dmz(u,v);if(d<dist[v]){dist[v]=d;next[v]=u;open.add(v)}}}
 const path=[];for(let i=start;i>=0;i=next[i])path.push(nodes[i]);path.push(t);return path}
let wallet=0;const MG=[];let mgGot=0;
(()=>{const gm=new THREE.MeshStandardMaterial({color:0xff9a14,roughness:.55,emissive:0x6a3300,emissiveIntensity:.6}),gm2=new THREE.MeshStandardMaterial({color:0xffd21c,roughness:.5,emissive:0x5a4400,emissiveIntensity:.5});
 for(let i=0;i<14;i++){const x=-320+i*47,a=atX(x),side=i%2?-1:1,off=2.2,g=new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TorusGeometry(.62,.2,8,18),gm));const c=new THREE.Mesh(new THREE.SphereGeometry(.34,10,8),gm2);g.add(c);
  g.position.set(a.x+a.nx*side*off,0,a.z+a.nz*side*off);g.position.y=H(g.position.x,g.position.z)+1.5;g.userData.y0=g.position.y;g.userData.ph=i;scene.add(g);MG.push(g)}})();
function mgText(){const el=$('ma');if(el)el.textContent=`Marigold garlands ${mgGot}/${MG.length}`}
(()=>{for(const x of[-285,-211]){const a=atX(x),c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle='#0d3b1c';g.fillRect(0,0,256,96);g.strokeStyle='#ffd21c';g.lineWidth=6;g.strokeRect(5,5,246,86);g.fillStyle='#ffd21c';g.font='bold 40px sans-serif';g.textAlign='center';g.fillText('OPEN 24/7',128,58);g.font='bold 16px sans-serif';g.fillStyle='#fff';g.fillText('PETROL · ಪೆಟ್ರೋಲ್',128,82);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),fog:false}));sp.scale.set(4.4,1.65,1);const px=a.x+a.nx*11,pz=a.z+a.nz*11;sp.position.set(px,H(px,pz)+5.6,pz);scene.add(sp);
 const ml=new THREE.Mesh(new THREE.RingGeometry(2.6,3.1,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffd21c,transparent:true,opacity:.7}));ml.position.set(px,H(px,pz)+.12,pz);scene.add(ml)}})();
const PET=(()=>{const n=140,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*60;pos[i*3+1]=Math.random()*14;pos[i*3+2]=(Math.random()-.5)*60}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const m=new THREE.Points(geo,new THREE.PointsMaterial({color:0xff7a2a,size:.18,transparent:true,opacity:.8,depthWrite:false}));m.frustumCulled=false;scene.add(m);return {m,pos,n}})();
function petals(dt){const P=PET,t=performance.now()/1000;P.m.position.set(Math.round(car.x),0,Math.round(car.z));for(let i=0;i<P.n;i++){let y=P.pos[i*3+1]-dt*(.5+(i%5)*.12);if(y<0)y=14;P.pos[i*3+1]=y;P.pos[i*3]+=Math.sin(t+i)*dt*.6;P.pos[i*3+2]+=Math.cos(t*.7+i)*dt*.4}P.m.geometry.attributes.position.needsUpdate=true}
const ring=new THREE.Group();
ring.add(new THREE.Mesh(new THREE.TorusGeometry(3.2,.18,8,40).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xffd21c})));
ring.add(new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.2,9,32,1,true).translate(0,4.5,0),new THREE.MeshBasicMaterial({color:0xffd21c,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false})));
const pin=new THREE.Mesh(new THREE.ConeGeometry(.9,1.8,4).rotateX(Math.PI),new THREE.MeshBasicMaterial({color:0xc22b1f}));ring.add(pin);scene.add(ring);

let mi=0,score=0,hold=0,mTime=0,route=[],routeT=0,hits=0;
const store={get(){try{return JSON.parse(localStorage.getItem('bailur-drive'))||{}}catch{return{}}},set(v){try{localStorage.setItem('bailur-drive',JSON.stringify(v))}catch{}}};
let toastT=0;function toast(t,s=2.4){$('toast').textContent=t;$('toast').classList.add('on');toastT=s}
function setMission(){mgText();mTime=0;hold=0;routeT=0;if(freeMode){ring.visible=false;$('mt').textContent='Free roam';$('md').textContent=opt.mode==='night'?'Night cruise: enjoy the lights, lasers and fireworks.':'No timer. Drive, walk, run and jump around Bailur.';$('dv').textContent='';return}if(mi<MIS.length){const[t,d,p]=MIS[mi];$('mt').textContent=`${mi+1}/${MIS.length} · ${t}`;$('md').textContent=d;ring.visible=true;ring.position.set(p[0],H(p[0],p[1])+.2,p[1])}
 else{ring.visible=false;route=[];$('mt').textContent='All trips done';$('md').textContent=`You scored ${score}. Free drive: explore the village.`;$('dv').textContent=''}}
function spawn(x=-335){const a=atX(x);Object.assign(car,{x:a.x+a.nx*2.2,z:a.z+a.nz*2.2,h:Math.atan2(-a.tx,-a.tz),v:0,steer:0});camSnap=true}

/* ---------- input ---------- */
const keys={};let running=false,camMode=0,camSnap=true,night=false,sound=true,bigMap=false;
const MAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'brake',ShiftLeft:'run',ShiftRight:'run'};
addEventListener('keydown',e=>{if(MAP[e.code]){keys[MAP[e.code]]=true;e.preventDefault()}if(e.repeat)return;
 if(e.code==='KeyH')hornOn();if(e.code==='KeyE')refuel();if(e.code==='KeyF')toggleEnter();if(e.code==='KeyC')setCam((camMode+1)%CAMS.length);if(e.code==='KeyB')lookBack=true;if(e.code==='KeyN')toggleNight();if(e.code==='KeyM')toggleMap();if(e.code==='KeyR')reset();if(e.code==='KeyP'||e.code==='Escape')running?pause():resume()});
addEventListener('keyup',e=>{if(MAP[e.code])keys[MAP[e.code]]=false;if(e.code==='KeyB')lookBack=false;if(e.code==='KeyH')hornOff()});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
for(const b of document.querySelectorAll('.pad button')){const set=on=>{keys[b.dataset.k]=on;b.classList.toggle('down',on)};
 b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);set(true)});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>set(false));b.addEventListener('contextmenu',e=>e.preventDefault())}
/* ---- camera views, drag to look around, wheel and settings ---- */
const CAMS=[{n:'Chase',back:7.6,up:3.1,ahead:5},{n:'Far',back:14,up:8,ahead:6},{n:'Top',back:4,up:34,ahead:0},{n:'Hood',fw:1.15,h:1.42,inside:1},{n:'Driver',fw:.3,h:1.45,inside:1,hide:1}];
let orbYaw=0,orbPitch=0,orbZoom=1,orbIdle=0,lookBack=false,lbA=0,wasRunning=false;
const ctl={steer:0},pts=new Map();
const opt=Object.assign({style:'wheel',sens:100,size:'m',auto:false,left:false,touch:false,cam:0,time:'auto',vol:80,talk:false,mode:'story'},(()=>{try{return JSON.parse(localStorage.getItem('bailur-opts'))||{}}catch{return{}}})());
const saveOpt=()=>{try{localStorage.setItem('bailur-opts',JSON.stringify(opt))}catch{}};
function setCam(i){camMode=i;opt.cam=i;orbYaw=0;orbPitch=0;camSnap=true;$('bCam').textContent='Camera: '+CAMS[i].n;for(const b of $('oCam').children)b.classList.toggle('on',+b.dataset.v===i);saveOpt()}
function applyOpt(){const a=$('app');a.classList.toggle('touch',mobile||opt.touch);a.classList.toggle('cs-wheel',opt.style==='wheel');a.classList.toggle('lefty',opt.left);a.classList.remove('sz-s','sz-l');if(opt.size!=='m')a.classList.add('sz-'+opt.size);
 for(const b of $('oStyle').children)b.classList.toggle('on',b.dataset.v===opt.style);for(const b of $('oSize').children)b.classList.toggle('on',b.dataset.v===opt.size);
 $('oSens').value=opt.sens;if(worldReady)applyOpt2();$('oAuto').checked=opt.auto;$('oLeft').checked=opt.left;$('oTouch').checked=opt.touch;saveOpt()}
CAMS.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c.n;b.dataset.v=i;b.onclick=()=>setCam(i);$('oCam').append(b)});
$('oStyle').onclick=e=>{const v=e.target.dataset.v;if(v){opt.style=v;applyOpt()}};
$('oSize').onclick=e=>{const v=e.target.dataset.v;if(v){opt.size=v;applyOpt()}};
$('oSens').oninput=e=>{opt.sens=+e.target.value;saveOpt()};
$('oAuto').onchange=e=>{opt.auto=e.target.checked;saveOpt()};$('oLeft').onchange=e=>{opt.left=e.target.checked;applyOpt()};$('oTouch').onchange=e=>{opt.touch=e.target.checked;applyOpt()};
$('bMenu').onclick=()=>{wasRunning=running;pause();$('cover').hidden=true;$('opts').hidden=false};
$('bOpts').onclick=()=>{wasRunning=false;$('cover').hidden=true;$('opts').hidden=false};
$('oDone').onclick=()=>{$('opts').hidden=true;if(wasRunning)resume();else $('cover').hidden=false};
$('bFull').onclick=async e=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();try{await screen.orientation.lock('landscape')}catch{}}}catch{e.target.textContent='Not available here'}};
const wheelEl=$('wheel'),wsvg=wheelEl.firstElementChild;let wid=null,w0=0,wa=0;
const wAng=e=>{const r=wheelEl.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))};
function setW(){wsvg.style.transform='rotate('+wa+'rad)';const q=wa/1.1*opt.sens/100;ctl.steer=Math.sign(q)*Math.min(1,Math.abs(q))**1.35}
wheelEl.addEventListener('pointerdown',e=>{wid=e.pointerId;wheelEl.setPointerCapture(wid);w0=wAng(e)-wa;wheelEl.classList.add('on');e.preventDefault()});
wheelEl.addEventListener('pointermove',e=>{if(e.pointerId!==wid)return;let a=wAng(e)-w0;a=Math.atan2(Math.sin(a),Math.cos(a));wa=Math.max(-1.9,Math.min(1.9,a));setW()});
for(const ev of['pointerup','pointercancel','lostpointercapture'])wheelEl.addEventListener(ev,e=>{if(e.pointerId!==wid)return;wid=null;wa=0;wheelEl.classList.remove('on');setW()});
const lb=$('bLook');lb.addEventListener('pointerdown',e=>{lb.setPointerCapture(e.pointerId);lookBack=true;lb.classList.add('down')});
for(const ev of['pointerup','pointercancel','lostpointercapture'])lb.addEventListener(ev,()=>{lookBack=false;lb.classList.remove('down')});
const view=$('view');let pinch=0;
view.addEventListener('pointerdown',e=>{view.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);orbIdle=0;pinch=0});
view.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;orbIdle=0;
 if(pts.size===1){orbYaw-=(e.clientX-p[0])*.0065;orbPitch=Math.max(-.25,Math.min(1.3,orbPitch+(e.clientY-p[1])*.008));p[0]=e.clientX;p[1]=e.clientY}
 else{p[0]=e.clientX;p[1]=e.clientY;const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)orbZoom=Math.max(.55,Math.min(2.2,orbZoom*pinch/d));pinch=d}});
for(const ev of['pointerup','pointercancel','lostpointercapture'])view.addEventListener(ev,e=>{pts.delete(e.pointerId);pinch=0});
view.addEventListener('wheel',e=>{orbZoom=Math.max(.55,Math.min(2.2,orbZoom*(1+Math.sign(e.deltaY)*.08)));e.preventDefault()},{passive:false});
applyOpt();setCam(Math.min(opt.cam|0,CAMS.length-1));
let ac,engG=null;
function beep(freq,dur,type='square',vol=.07,delay=0){if(!ac||!sound)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur)}
const horn=()=>{beep(415,.45);beep(523,.45)};
function toggleMap(){bigMap=!bigMap;$('map').classList.toggle('big',bigMap)}
function reset(){jy=0;vy=0;if(onFoot){onFoot=false;lionSeat();kv=0;camSnap=true;$('app').classList.remove('foot')}const n=nodes[nearest(car.x,car.z)];let best=0,bd=1e9;roads.forEach(R=>R.S.forEach((s,i)=>{const d=(s.x-car.x)**2+(s.z-car.z)**2;if(d<bd){bd=d;best=[R,i]}}));const[R,i]=best,s=R.S[i];
 const east=(-Math.sin(car.h))*s.tx+(-Math.cos(car.h))*s.tz>=0?1:-1;car.x=s.x+s.nx*east*R.w/4;car.z=s.z+s.nz*east*R.w/4;car.h=Math.atan2(-s.tx*east,-s.tz*east);car.v=0;camSnap=true}
function pause(){if(!running)return;running=false;$('cover').hidden=false;$('go').textContent='Resume';$('again').hidden=false;hornOff();if(ac&&masterG)masterG.gain.setTargetAtTime(0,ac.currentTime,.05);try{speechSynthesis.cancel()}catch{}for(const k in keys)keys[k]=false;ctl.steer=0;lookBack=false}
function resume(){if($('go').disabled||!$('opts').hidden)return;if(!window.__ttsUnlocked&&'speechSynthesis'in window){window.__ttsUnlocked=true;try{window.speechSynthesis.getVoices();const u=new SpeechSynthesisUtterance('');u.volume=0;window.speechSynthesis.speak(u);}catch{}}if(introOn){introOn=false;orbYaw=0;orbPitch=0;camSnap=true}endIntro();audio();running=true;$('cover').hidden=true;document.activeElement?.blur()}
$('go').onclick=resume;
let introOn=true;$('app').classList.add('intro');
let introDone=false,introUrl=null,introUnmute=null;
function endIntro(){if(introDone)return;introDone=true;const box=$('introBox'),v=$('introv');
 try{document.removeEventListener('pointerdown',introUnmute,true);removeEventListener('keydown',introKey,true)}catch{}
 box.classList.add('out');try{v.pause()}catch{}
 $('app').classList.remove('intro');
 setTimeout(()=>{try{v.removeAttribute('src');v.load()}catch{}if(introUrl){URL.revokeObjectURL(introUrl);introUrl=null}const d=$('introdata');if(d)d.remove();box.remove()},900)}
function introKey(e){if(introDone)return;if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();endIntro()}}
async function startIntro(){const v=$('introv'),hint=$('introHint');
 $('skipIntro').addEventListener('click',e=>{e.stopPropagation();endIntro()});addEventListener('keydown',introKey,true);
 try{introUrl=null;
  v.onended=endIntro;v.onerror=endIntro;v.src='assets/intro.mp4';v.muted=false;setTimeout(()=>{if(!introDone&&v.currentTime<.3)endIntro()},5000);
  let ok=true;try{await v.play()}catch{ok=false}
  if(!ok){v.muted=true;try{await v.play()}catch{endIntro();return}
   hint.classList.add('on');introUnmute=e=>{if(e.target.closest&&e.target.closest('#skipIntro'))return;v.muted=false;hint.classList.remove('on');document.removeEventListener('pointerdown',introUnmute,true)};document.addEventListener('pointerdown',introUnmute,true)}
 }catch{endIntro()}}
setTimeout(startIntro,0);
$('again').onclick=()=>{mi=0;score=0;hits=0;car.fuel=100;store.set({});spawn();setMission();resume()};
$('bCam').onclick=e=>{setCam((camMode+1)%CAMS.length);e.target.blur()};$('bNight').onclick=e=>{toggleNight();e.target.blur()};{const hb=$('bHorn');hb.addEventListener('pointerdown',()=>{audio();hornOn();hb.classList.add('down')});for(const ev of['pointerup','pointercancel','pointerleave'])hb.addEventListener(ev,()=>{hornOff();hb.classList.remove('down')})}
$('bMute').onclick=e=>{sound=!sound;e.target.textContent=sound?'Mute':'Unmute';$('bSound').textContent=sound?'Sound on':'Sound off';try{if(masterG)masterG.gain.value=sound?1:0}catch{}e.target.blur()};
$('bSound').onclick=e=>{sound=!sound;try{if(masterG)masterG.gain.value=sound?1:0}catch{}$('bMute').textContent=sound?'Mute':'Unmute';e.target.textContent=sound?'Sound on':'Sound off';e.target.blur()};$('bReset').onclick=e=>{reset();e.target.blur()};$('map').onclick=toggleMap;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

/* ---------- physics ---------- */
function pushOut(px,pz,r){let ox=0,oz=0;
 for(const o of rects){const dx=px-o.x,dz=pz-o.z;if(Math.abs(dx)>o.hw+o.hd+r||Math.abs(dz)>o.hw+o.hd+r)continue;
  let lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c;const cx=Math.max(-o.hw,Math.min(o.hw,lx)),cz=Math.max(-o.hd,Math.min(o.hd,lz));let ex=lx-cx,ez=lz-cz,d=Math.hypot(ex,ez),depth,ux,uz;
  if(d>=r)continue;if(d>1e-4){ux=ex/d;uz=ez/d;depth=r-d}else{const ax=o.hw-Math.abs(lx),az=o.hd-Math.abs(lz);if(ax<az){ux=Math.sign(lx)||1;uz=0;depth=ax+r}else{ux=0;uz=Math.sign(lz)||1;depth=az+r}}
  ox+=(ux*o.c+uz*o.s)*depth;oz+=(-ux*o.s+uz*o.c)*depth}
 for(const o of circles){const dx=px-o.x,dz=pz-o.z,R=r+o.r;if(Math.abs(dx)>R||Math.abs(dz)>R)continue;const d=Math.hypot(dx,dz);if(d<R&&d>1e-4){ox+=dx/d*(R-d);oz+=dz/d*(R-d)}}
 return[ox,oz]}
let lastHump=null;
function drive(dt){
 if(window.__dlgLock&&window.__dlgLock.active){car.v*=0.82;return;}
 const off=roadDist(car.x,car.z)>2.6, gas=(keys.up||(opt.auto&&!keys.down&&!keys.brake))?1:0, back=keys.down?1:0;
 let max=off?14:33; if(car.fuel<=0)max=4;
 if(gas)car.v+=(car.v<0?22:11*(1-Math.max(0,car.v)/45))*dt;
 if(back)car.v-=(car.v>0.3?24:6)*dt;
 if(keys.brake)car.v-=Math.sign(car.v)*Math.min(Math.abs(car.v),30*dt);
 if(!gas&&!back)car.v-=Math.sign(car.v)*Math.min(Math.abs(car.v),(2+Math.abs(car.v)*.12)*dt);
 if(car.v>max)car.v=Math.max(max,car.v-18*dt);car.v=Math.max(-8,car.v);
 const kb=(keys.left?1:0)-(keys.right?1:0), want=Math.abs(ctl.steer)>.03?-ctl.steer:kb, lock=.6/(1+Math.abs(car.v)*.065);
 car.steer+=Math.max(-2.4*dt,Math.min(2.4*dt,want*lock-car.steer));
 car.h+=car.v/2.72*Math.tan(car.steer)*dt;
 const fx=-Math.sin(car.h),fz=-Math.cos(car.h);
 car.x+=fx*car.v*dt;car.z+=fz*car.v*dt;
 car.x=Math.max(-420,Math.min(420,car.x));car.z=Math.max(-420,Math.min(260,car.z));
 let hx=0,hz=0;
 for(const k of[1.45,0,-1.45]){const[ox,oz]=pushOut(car.x+fx*k,car.z+fz*k,1.02);car.x+=ox;car.z+=oz;hx+=ox;hz+=oz}
 for(const t of traffic){const tfx=Math.sin(t.h),tfz=Math.cos(t.h),[hw,hl]=SIZE[t.type];
  for(let j=-1;j<=1;j++){const tx=t.x+tfx*j*(hl-hw),tz=t.z+tfz*j*(hl-hw);for(const k of[1.45,0,-1.45]){const dx=car.x+fx*k-tx,dz=car.z+fz*k-tz,d=Math.hypot(dx,dz),R=1.02+hw;if(d<R&&d>1e-3){car.x+=dx/d*(R-d);car.z+=dz/d*(R-d);hx+=dx/d*(R-d);hz+=dz/d*(R-d)}}}}
 const m=Math.hypot(hx,hz);
 car.bump-=dt;
 if(m>.01){const into=Math.abs((fx*hx+fz*hz)/m);if(into*Math.abs(car.v)>4&&car.bump<0){car.bump=.8;hits++;crashHonks();score=Math.max(0,score-10);beep(70,.3,'sawtooth',.2);toast('Bumped! −10',1.2)}car.v*=1-Math.min(.9,into*.8)}
 for(const h of humps){const d=(car.x-h.x)*h.tx+(car.z-h.z)*h.tz,l=(car.x-h.x)*h.nx+(car.z-h.z)*h.nz;if(Math.abs(d)<.8&&Math.abs(l)<4.5&&lastHump!==h){lastHump=h;if(Math.abs(car.v)>9){car.v*=.62;carBody.userData.jolt=.35;beep(60,.2,'sine',.25);toast('Slow down for speed breakers',1.4)}}}
 if(lastHump&&Math.hypot(car.x-lastHump.x,car.z-lastHump.z)>6)lastHump=null;
 car.fuel=Math.max(0,car.fuel-Math.abs(car.v)*dt*.022);
}
function moveTraffic(dt){for(const t of traffic){const a=along(t.d),lane=a.nx*t.dir*2.15,lz=a.nz*t.dir*2.15;t.x=a.x+lane;t.z=a.z+lz;t.h=Math.atan2(a.tx*t.dir,a.tz*t.dir);
 const fx=Math.sin(t.h),fz=Math.cos(t.h);let stop=false;
 for(const o of[car,...traffic]){if(o===t)continue;const dx=o.x-t.x,dz=o.z-t.z,f=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);if(f>0&&f<SIZE[t.type][1]+7&&l<2)stop=true}
 t.cur+=((stop?0:t.v)-t.cur)*Math.min(1,dt*(stop?5:1.2));t.d+=t.cur*t.dir*dt;if(t.d>main.len-4)t.d=4;if(t.d<4)t.d=main.len-4;
 t.mesh.position.set(t.x,H(t.x,t.z)+.07,t.z);t.mesh.rotation.y=t.h;
 if(!t.wh&&t.mesh.children.length){t.wh=[];t.mesh.traverse(o=>{if(o.name==='W')t.wh.push(o)});t.ws=t.type==='bike'?1:-1}
 if(t.wh)for(const w of t.wh)w.rotation.x+=t.ws*t.cur*dt/w.userData.R}}

/* ---------- map ---------- */
const mc=$('map').getContext('2d');
function drawMap(){const el=$('map'),w=el.clientWidth,h=el.clientHeight,r=Math.min(devicePixelRatio,2);if(el.width!==w*r){el.width=w*r;el.height=h*r}
 const g=mc;g.setTransform(r,0,0,r,0,0);g.fillStyle='#2f4a27';g.fillRect(0,0,w,h);
 const k=bigMap?Math.min(w/760,h/680):.75,cx=bigMap?-10:car.x,cz=bigMap?-90:car.z,X=x=>w/2+(x-cx)*k,Y=z=>h/2+(z-cz)*k;
 g.lineCap='round';g.lineJoin='round';const line=(pts,c,lw)=>{g.strokeStyle=c;g.lineWidth=lw;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke()};
 for(const R of roads)line(R.S.map(s=>[s.x,s.z]),'#d9d4c4',Math.max(2.5,R.w*k));
 g.fillStyle='#b5774f';for(const o of rects)if(o.hw>2.5)g.fillRect(X(o.x)-2,Y(o.z)-2,4,4);
 if(route.length)line(route,'#2d7ff0',3);
 if(bigMap){g.font="700 12px 'Baloo Tamma 2',sans-serif";g.textAlign='center';for(const[t,x,z]of[['Fuel & garage',-250,8],['Palli Cross',0,-44],['Onimajal Cross',128,-40],['Temple',-80,-240],['College',-4,238],['Naga Bana',-238,58],['Parashurama Park',-245,-384],['Karkala →',310,26]]){g.lineWidth=3;g.strokeStyle='#14180f';g.strokeText(t,X(x),Y(z));g.fillStyle='#fbf7ea';g.fillText(t,X(x),Y(z))}}
 if(mi<MIS.length){const p=MIS[mi][2];let x=X(p[0]),y=Y(p[1]);x=Math.max(8,Math.min(w-8,x));y=Math.max(8,Math.min(h-8,y));g.fillStyle='#ffd21c';g.strokeStyle='#14180f';g.lineWidth=2;g.beginPath();g.arc(x,y,6,0,7);g.fill();g.stroke()}
 g.save();g.translate(X(car.x),Y(car.z));g.rotate(-car.h);g.fillStyle='#e02d20';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-8);g.lineTo(5.5,6);g.lineTo(-5.5,6);g.closePath();g.fill();g.stroke();g.restore()}

/* ---------- loop ---------- */
const clock=new THREE.Clock(),camPos=V(0,0,0),camLook=V(0,0,0);let mapT=0,spin=0;
let pumpNear=false;
function refuel(){if(!pumpNear)return;const fee=wallet>=50?50:0;wallet-=fee;car.fuel=100;pumpNear=false;$('pumpTip').classList.remove('on');toast(fee?'Tank full  -₹50':'Tank full (free refill)');beep(520,.12,'triangle',.12);beep(780,.18,'triangle',.12,.1);if(mi===0||MIS[mi]&&MIS[mi][0]==='Fill up the tank')hold=1.01}
$('pumpTip').onclick=refuel;
function step(dt){
 onFoot?walk(dt):drive(dt);moveTraffic(dt);mTime+=dt;
 if(!freeMode&&mi<MIS.length){const p=MIS[mi][2],d=Math.hypot(car.x-p[0],car.z-p[1]);
  if((routeT-=dt)<0){routeT=.6;route=routeTo(p)}
  while(route.length>2&&Math.hypot(route[1][0]-car.x,route[1][1]-car.z)<Math.hypot(route[1][0]-route[0][0],route[1][1]-route[0][1])+.5)route.shift();
  let aim=p,acc=0,px=car.x,pz=car.z;for(const q of route){acc+=Math.hypot(q[0]-px,q[1]-pz);px=q[0];pz=q[1];if(acc>16){aim=q;break}}
  const rel=Math.atan2(-(aim[0]-car.x),-(aim[1]-car.z))-car.h;$('arrow').style.transform=`rotate(${-rel}rad)`;$('dv').textContent=d<4.5?(Math.abs(car.v)>1.5?'Stop here':'Hold…'):Math.round(d)+' m';
  const mo=MIS[mi][4]||{},wait=mo.need==='night'&&nightK<.45;if(mo.lim&&d>=4.5)$('dv').textContent+=` · ${Math.max(0,Math.round(mo.lim-mTime))}s`;if(wait&&d<4.5)$('dv').textContent='Wait for night';
  if(d<4.5&&Math.abs(car.v)<1.5&&!wait){hold+=dt;if(hold>1){const late=mo.lim&&mTime>mo.lim,bonus=late?0:Math.max(0,Math.round(100-mTime)),pts=late?50:100+bonus;score+=pts;wallet+=pts;toast(`${MIS[mi][3]}${late?' (late)':''}  +${pts}`);beep(660,.15,'triangle',.15);beep(880,.3,'triangle',.15,.15);if(mi===0||mi===MIS.length-1)car.fuel=100;mi++;setMission();const s=store.get();store.set({mi,score,best:mi===MIS.length?Math.max(score,s.best||0):s.best});if(mi===MIS.length)toast(`Village tour complete! ${score} points`,5)}}else hold=0}
 let atPump=false;for(const x of[-285,-211]){const p=nearMain(x,1,11);if(Math.hypot(car.x-p[0],car.z-p[1])<7&&Math.abs(car.v)<1.5&&car.fuel<99&&!onFoot)atPump=true}
 pumpNear=atPump;$('pumpTip').classList.toggle('on',atPump);
 for(const g of MG){if(g.visible&&Math.hypot(car.x-g.position.x,car.z-g.position.z)<3.1){g.visible=false;mgGot++;score+=20;wallet+=20;mgText();beep(880,.1,'triangle',.14);beep(1180,.14,'triangle',.12,.08);if(mgGot===MG.length){score+=200;toast('All marigold garlands collected! +200',4)}else toast(`Marigold ${mgGot}/${MG.length}  +20`,1.4)}}
 if(car.fuel<=0&&toastT<=0)toast('Out of fuel. Crawl to a petrol pump.',3);
}
function visuals(dt){petals(dt);
 {const tt=performance.now()/1000;for(const g of MG){if(!g.visible)continue;g.rotation.y=tt*1.8+g.userData.ph;g.position.y=g.userData.y0+Math.sin(tt*2+g.userData.ph)*.18}}
 const y=H(car.x,car.z),fx=-Math.sin(car.h),fz=-Math.cos(car.h),j=carBody.userData.jolt||0;carBody.userData.jolt=Math.max(0,j-dt);
 {const CP=onFoot?pk:car,cy=H(CP.x,CP.z),cx=-Math.sin(CP.h),cz=-Math.cos(CP.h);carRoot.position.set(CP.x,cy+(hillAt(CP.x,CP.z)>.3?.14:.07),CP.z);carRoot.rotation.set(0,CP.h,0);carRoot.rotateX(Math.atan((H(CP.x+cx,CP.z+cz)-H(CP.x-cx,CP.z-cz))/2))}
 carBody.position.y=Math.sin(j*30)*j*.25;
 spin-=car.v*dt/.35;for(const{w,front}of wheelNodes){w.rotation.x=spin;w.rotation.y=front?car.steer:0}
 stepDoorAnim(dt);if(!doorAnim.active){onFoot?lionFoot(dt):driverStep(dt);}
 {const o=onFoot?1:0;if(padTxt!==o+1){padTxt=o+1;document.querySelector('#pedal [data-k=up]').textContent=o?'WALK':'GAS'}const en=$('enter');en.textContent=onFoot?'Get in car':'Get out';en.classList.toggle('off',onFoot?Math.hypot(car.x-pk.x,car.z-pk.z)>4:Math.abs(car.v)>2.5)}
 const C=onFoot?KC:CAMS[camMode],ins=!!C.inside;
 if(introOn){orbIdle=0;orbYaw+=dt*.22;orbPitch=.16}
 lbA+=((lookBack?Math.PI:0)-lbA)*Math.min(1,dt*9);
 if(pts.size===0&&!lookBack){orbIdle+=dt;if(orbIdle>2.2){const k=Math.min(1,dt*3);orbYaw-=orbYaw*k;orbPitch-=orbPitch*k}}
 orbYaw=Math.atan2(Math.sin(orbYaw),Math.cos(orbYaw));
 const ang=car.h+orbYaw+lbA;let want,look;
 if(ins){const px=car.x+fx*C.fw,pz=car.z+fz*C.fw;want=V(px,y+C.h,pz);look=V(px-Math.sin(ang)*14,y+C.h-.25-orbPitch*5,pz-Math.cos(ang)*14)}
 else{const z=orbZoom,b=C.back*z,sh=(onFoot&&C.side?C.side:0)*z,rx=-Math.cos(ang)*sh,rz=Math.sin(ang)*sh,k=1-Math.min(1,Math.abs(Math.atan2(Math.sin(orbYaw+lbA),Math.cos(orbYaw+lbA)))/1.1),cx=car.x+Math.sin(ang)*b+rx,cz=car.z+Math.cos(ang)*b+rz;
  want=V(cx,Math.max(y+C.up*z+orbPitch*C.back*.9,H(cx,cz)+1.8),cz);look=V(car.x+fx*C.ahead*k,y+1,car.z+fz*C.ahead*k)}
 if(window.__dlgLock&&window.__dlgLock.active&&window.__dlgLock.focusPos){
  const fp=window.__dlgLock.focusPos,fy=H(fp.x,fp.z)+1.5;
  want.set(fp.x+5.2,fy+2.1,fp.z+5.8);
  look.set(fp.x,fy,fp.z);
}
const a=camSnap||ins?1:1-Math.exp(-dt*(pts.size?14:6));camSnap=false;camPos.lerp(want,a);camLook.lerp(look,a);camera.position.copy(camPos);camera.lookAt(camLook);
 camera.near=ins?.12:.5;camera.fov=baseFov+Math.min(9,Math.abs(car.v)*.28)+(ins?6:0);camera.updateProjectionMatrix();
 carBody.visible=!C.hide;
 sky.position.set(car.x,-20,car.z);{const qx=Math.round(car.x/4)*4,qz=Math.round(car.z/4)*4,qy=Math.round(y/4)*4;sun.position.set(qx+sunX,qy+sunY,qz+30);sun.target.position.set(qx,qy,qz)}
 ring.rotation.y+=dt;pin.position.y=6+Math.sin(performance.now()/300)*.5;
 $('spd').textContent=Math.round(Math.abs(onFoot?kv:car.v)*3.6);$('wallet').textContent='₹'+wallet;$('fuel').firstElementChild.style.width=car.fuel+'%';$('fuel').firstElementChild.style.background=car.fuel<20?'var(--red)':'var(--board)';$('score').textContent=score+' pts';
 if(toastT>0&&(toastT-=dt)<=0)$('toast').classList.remove('on');
}
function frame(){const dt=Math.min(clock.getDelta(),.05);if(running){const n=Math.ceil(dt/.017);for(let i=0;i<n;i++)step(dt/n)}visuals(dt);worldStep(dt);if((mapT-=dt)<0){mapT=.08;drawMap()}if($('cover').hidden||(menuF++%30===0))renderer.render(scene,camera);requestAnimationFrame(frame)}
let menuF=0;


/* ======================================================================
   World life: time of day, night lights, laser show, people and sound
   ====================================================================== */
var worldReady=false;
const clamp01=x=>Math.max(0,Math.min(1,x));
let tod=10,todMode='auto',nightK=0,duskK=0,todT=0,sunX=40,sunY=80,wClock=0;
const C_DAY=new THREE.Color(0xbfd6e6),C_DUSK=new THREE.Color(0xf0a878),C_NIGHT=new THREE.Color(0x111b3a),toneC=new THREE.Color();
const SUN_DAY=new THREE.Color(0xfff0d8),SUN_DUSK=new THREE.Color(0xffa860),SUN_NIGHT=new THREE.Color(0x9fb6ff),SKY_NIGHT=new THREE.Color(0x1a2444),SKY_DUSK=new THREE.Color(0xffc9a0),WHITEC=new THREE.Color(1,1,1);
let stars=null,glow=null,glowMat=null,laserG=null,templeL=null,parkL=null,statueL=null;const lasers=[];
const TIMES={morning:8,day:12.5,evening:18.3,night:22};
let clkS='';function clockStr(){const h=Math.floor(tod),m=Math.floor((tod-h)*60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
function applyTime(){
 const e=Math.sin((tod-6)/12*Math.PI);
 nightK=clamp01((.1-e)/.32);duskK=clamp01(1-Math.abs(e-.04)/.3)*(1-nightK);
 toneC.copy(C_DAY).lerp(C_DUSK,duskK*.85).lerp(C_NIGHT,nightK);
 scene.background.copy(toneC);scene.fog.color.copy(toneC);
 hemi.intensity=.4+.7*(1-nightK)*(1-duskK*.25);
 sun.intensity=.22+2.2*clamp01(e*2.6)*(1-nightK);
 sun.color.copy(SUN_DAY).lerp(SUN_DUSK,duskK).lerp(SUN_NIGHT,nightK);
 sky.material.color.copy(WHITEC).lerp(SKY_DUSK,duskK*.8).lerp(SKY_NIGHT,nightK);
 if(e>0){sunX=Math.cos((tod-6)/12*Math.PI)*75;sunY=22+e*70}else{sunX=-35;sunY=55}
 MAT.lamp.emissiveIntensity=.12+2.2*nightK;
 for(const m of nightGlow)m.emissiveIntensity=.08+.5*nightK;
 lights.children.forEach(l=>{if(l.isSpotLight)l.intensity=170*clamp01(nightK*1.8+duskK*.3)});
 if(stars){stars.material.opacity=nightK;stars.visible=nightK>.02}
 if(glow){glowMat.opacity=clamp01(nightK*1.1+duskK*.5);glow.visible=glowMat.opacity>.02}
 if(templeL)templeL.intensity=90*nightK;if(parkL)parkL.intensity=110*nightK;if(statueL)statueL.intensity=700*nightK;
 if(laserG)laserG.visible=nightK>.35;
 night=nightK>.5;$('bNight').textContent=night?'Day':'Night'}
function setTimeMode(m){todMode=m;opt.time=m;if(TIMES[m]!=null)tod=TIMES[m];applyTime();saveOpt();for(const b of $('oTime').children)b.classList.toggle('on',b.dataset.v===m)}
function toggleNight(){setTimeMode(nightK>.5?'day':'night')}

/* glowing lamps, string lights and stars */
const glowTex=canvasTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.22,'rgba(255,255,255,.6)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)},false);
function buildGlow(){const n=glowPts.length,pos=new Float32Array(n*3),col=new Float32Array(n*3),c=new THREE.Color();
 glowPts.forEach(([p,k],i)=>{pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;c.set(k);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
 glowMat=new THREE.PointsMaterial({size:3.2,map:glowTex,vertexColors:true,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true});
 glow=new THREE.Points(g,glowMat);glow.frustumCulled=false;glow.visible=false;scene.add(glow);
 const sp=[];for(let i=0;i<700;i++){const el=Math.asin(rnd()*.97+.02),a=rnd()*6.283;sp.push(Math.cos(el)*Math.cos(a)*1300,Math.sin(el)*1300,Math.cos(el)*Math.sin(a)*1300)}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
 stars=new THREE.Points(sg,new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,color:0xffffff,transparent:true,opacity:0,fog:false,depthWrite:false}));stars.frustumCulled=false;stars.visible=false;scene.add(stars)}
function buildLights(){
 templeL=new THREE.PointLight(0xffb066,0,46,1.5);templeL.position.copy(tempF.P(0,7,-8));scene.add(templeL);
 const py=H(HILL.x,HILL.z);
 parkL=new THREE.PointLight(0xff77dd,0,60,1.4);parkL.position.set(HILL.x,py+7,HILL.z+10);scene.add(parkL);
 statueL=new THREE.SpotLight(0xffe6c0,0,80,.55,.6,1.3);statueL.position.set(HILL.x,py+3,HILL.z+16);statueL.target.position.set(HILL.x,py+14,HILL.z-12);scene.add(statueL,statueL.target);
 /* laser show over the park plaza */
 laserG=new THREE.Group();const geo=new THREE.CylinderGeometry(.14,.14,190,5,1,true).translate(0,95,0),cols=[0x00ff9d,0xff2bd6,0x38b6ff,0xffe14d,0xff4a4a,0x9d5cff];
 for(let i=0;i<8;i++){const a=i/8*6.283,x=HILL.x+Math.cos(a)*17,z=HILL.z+4+Math.sin(a)*14;
  for(let k=0;k<2;k++){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:cols[(i+k*3)%6],transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}));m.position.set(x,py+.4,z);m.userData={i,k};m.frustumCulled=false;laserG.add(m);lasers.push(m)}
  glowPts.push([V(x,py+.8,z),'#ffffff'])}
 laserG.visible=false;scene.add(laserG)}

/* ---------------- people ---------------- */
const SKIN=['#f0c8a4','#dba37a','#c68a5e','#a8693f','#8a5530','#6b4226'],HAIRC=['#16110e','#1f1712','#2a1d14','#3b2a1c'];
const MEN_TOP=['#f4f1e6','#2f6fb0','#c8431f','#e0b21a','#3f8f4e','#7a4b9a','#d6d6d6','#1d3f73','#b8324a','#8c6a3c','#0f8b8d','#e9e0c0','#f08a1c'];
const MEN_BOT=['#2a2a30','#1d2a55','#4a3a2a','#5a5a60','#2d3f2a','#3b4a68'],LUNGI=['#f4f1e6','#2b4a8a','#8a3a2a','#3b3b44','#1f6a4a','#a8324a'];
const SAREE=['#c22a72','#1f8a42','#d9382a','#e8a317','#6a2b8c','#1c57b8','#0e8a7e','#e2644a','#b0284f','#f08a1c'],BLOUSE=['#f4e3a0','#2a2a6a','#8c1d3f','#f4f1e6','#1b6b3a','#d95a2b'];
const PPL=[],NMAX=mobile?190:340;
function look(kind,hint){
 const o={skin:pick(SKIN),hair:pick(HAIRC),s:1,skirt:false,skirtLen:1,skirtW:1,bun:false,sleeves:rnd()<.6,speed:1.15+rnd()*.35,top:'#f4f1e6',bot:'#2a2a30',skirtCol:'#fff'};
 const man=()=>{o.top=hint&&rnd()<.5?hint:pick(MEN_TOP);o.bot=pick(MEN_BOT);if(rnd()<.3){o.skirt=true;o.skirtW=.8;o.skirtCol=pick(LUNGI);o.bot=o.skirtCol}};
 const woman=()=>{o.bun=true;o.sleeves=true;if(rnd()<.72){o.skirt=true;o.skirtCol=hint&&rnd()<.5?hint:pick(SAREE);o.top=pick(BLOUSE);o.bot=o.skirtCol}else{o.top=pick(SAREE);o.bot=pick(['#f4f1e6','#2a2a6a','#d9382a','#1b6b3a'])}};
 if(kind==='man')man();else if(kind==='woman')woman();
 else if(kind==='elder'){if(rnd()<.55)man();else woman();o.hair='#d2cdc4';o.s=.96;o.speed=.75}
 else if(kind==='boy'){o.s=.74+rnd()*.1;o.top=pick(['#e24a4a','#2f6fb0','#e0b21a','#3f8f4e']);o.bot=pick(['#1d2a55','#6a5a3a']);o.speed=1.3}
 else if(kind==='girl'){o.s=.74+rnd()*.1;o.top=pick(['#e24a9a','#f08a1c','#7a4b9a','#2aa6b8']);o.skirt=true;o.skirtLen=.55;o.skirtCol=pick(['#e24a9a','#f2c21c','#2aa6b8']);o.bot=o.skirtCol;o.bun=rnd()<.4;o.speed=1.3}
 else if(kind==='sboy'){o.s=.88+rnd()*.12;o.top=rnd()<.7?'#f4f1e6':'#9ec7e8';o.bot='#1d2a55';o.sleeves=false;o.speed=1.4}
 else if(kind==='sgirl'){o.s=.86+rnd()*.12;o.top=rnd()<.7?'#f4f1e6':'#9ec7e8';o.skirt=true;o.skirtLen=.6;o.skirtCol='#1d2a55';o.bot='#1d2a55';o.sleeves=false;o.speed=1.4}
 else if(kind==='priest'){o.top='#f08a1c';o.bot='#f4f1e6';o.skirt=true;o.skirtW=.85;o.skirtCol='#f6f1e2';o.hair='#16110e';o.speed=.7}
 return o}
const pMat=new THREE.MeshStandardMaterial({roughness:.85}),pG={
 torso:new THREE.CylinderGeometry(.17,.15,.58,8).scale(1,1,.72).translate(0,1.13,0),
 head:new THREE.SphereGeometry(.115,10,8).translate(0,1.56,.01),
 hair:new THREE.SphereGeometry(.125,10,8,0,6.2832,0,1.75).translate(0,1.58,-.018),
 bun:new THREE.SphereGeometry(.06,6,5).translate(0,1.6,-.14),
 leg:new THREE.BoxGeometry(.11,.84,.12).translate(0,-.42,0),
 arm:new THREE.BoxGeometry(.075,.56,.08).translate(0,-.28,0),
 skirt:new THREE.CylinderGeometry(.18,.27,.86,10).translate(0,.47,0)};
let pM=null;
const _o=new THREE.Object3D(),_RM=new THREE.Matrix4(),_RU=new THREE.Matrix4(),_A=new THREE.Matrix4(),_B=new THREE.Matrix4(),_C=new THREE.Matrix4(),_L=new THREE.Matrix4(),_M=new THREE.Matrix4(),_q=new THREE.Quaternion(),_v=new THREE.Vector3(),_s=new THREE.Vector3(),_X=new THREE.Vector3(1,0,0);
_o.rotation.order='YXZ';
const pput=(base,mesh,idx,px,py,pz,rx,sx=1,sy=1,sz=1)=>{_q.setFromAxisAngle(_X,rx);_L.compose(_v.set(px,py,pz),_q,_s.set(sx,sy,sz));_M.multiplyMatrices(base,_L);mesh.setMatrixAt(idx,_M)};
function sAt(R,d){const f=Math.min(R.S.length-1.001,Math.max(0,d/R.len*(R.S.length-1))),i=Math.floor(f),t=f-i,a=R.S[i],b=R.S[i+1],L=k=>a[k]+(b[k]-a[k])*t;return{x:L('x'),z:L('z'),tx:L('tx'),tz:L('tz'),nx:L('nx'),nz:L('nz')}}
function pickTarget(p){const q=p.F.P(lerp(p.r[0],p.r[1],rnd()),0,lerp(p.r[2],p.r[3],rnd()));p.tx=q.x;p.tz=q.z}
function addP(kind,o){if(PPL.length>=NMAX)return null;const L=look(kind,o.hint);const p=Object.assign({kind,ph:rnd()*6.28,wait:rnd()*3,moving:0,fall:0,x:0,z:0,y:0,h:0,yo:0,tx:0,tz:0,lean:0,talk:rnd()<.5,pray:false,hop:0},L,o);
 p.s*=.97+rnd()*.06;if(p.F&&p.r){pickTarget(p);p.x=p.tx;p.z=p.tz;pickTarget(p)}p.y=H(p.x,p.z)+p.yo;PPL.push(p);return p}
function spawnPeople(){
 let L=standList;if(mobile)L=L.filter(()=>rnd()<.55);
 for(const s of L){const r=rnd();addP(r<.58?'man':r<.86?'woman':'elder',{mode:'stand',x:s.x,z:s.z,h:s.h,hint:s.top})}
 /* walkers on the road shoulders */
 for(let i=0;i<(mobile?16:30);i++){const R=i%6===5?palli:main,side=rnd()<.5?1:-1,r=rnd();
  addP(r<.4?'man':r<.72?'woman':r<.8?'elder':r<.9?'sgirl':'sboy',{mode:'road',R,d:20+rnd()*(R.len-40),dir:rnd()<.5?1:-1,off:side*(R.w/2+R.shoulder*.55)})}
 /* standing groups chatting by shops and stalls */
 for(let i=0;i<(mobile?6:12);i++){const d=30+rnd()*(main.len-60),a=along(d),side=rnd()<.5?1:-1,off=side*(main.w/2+main.shoulder+1.1),cx=a.x+a.nx*off,cz=a.z+a.nz*off,n=2+Math.floor(rnd()*2);
  for(let k=0;k<n;k++){const ang=k/n*6.283,x=cx+Math.cos(ang)*.7,z=cz+Math.sin(ang)*.7;addP(rnd()<.5?'man':'woman',{mode:'stand',x,z,h:Math.atan2(cx-x,cz-z)})}}
 /* school playground */
 if(schoolF){for(let i=0;i<(mobile?20:34);i++)addP(rnd()<.5?'sboy':'sgirl',{mode:'play',F:schoolF,r:[-17,17,-30,-7],speed:2.4+rnd()*1.2});
  for(let i=0;i<6;i++){const q=schoolF.P(-3+i*1.2,0,-5+rnd()*2);addP(i%2?'sboy':'sgirl',{mode:'stand',x:q.x,z:q.z,h:schoolF.ry+Math.PI*.5})}
  for(const[x,z]of[[5,-16],[-6,-9]]){const q=schoolF.P(x,0,z);addP(rnd()<.5?'man':'woman',{mode:'stand',x:q.x,z:q.z,h:schoolF.ry+2.5})}}
 /* Maarigudi courtyard */
 if(tempF){for(let i=0;i<(mobile?9:16);i++){const r=rnd();addP(r<.4?'woman':r<.7?'man':r<.85?'elder':'girl',{mode:'temple',F:tempF,r:[-12,12,-8.3,.7],speed:.62+rnd()*.2,yo:.1})}
  for(const x of[-2.5,2.5]){const q=tempF.P(x,.1,-9.3);addP('priest',{mode:'stand',x:q.x,z:q.z,h:tempF.ry,yo:.5})}}
 /* theme park */
 {const F=new Frame(HILL.x,HILL.z,0);for(let i=0;i<(mobile?12:24);i++){const r=rnd();addP(r<.3?'man':r<.6?'woman':r<.75?'girl':r<.9?'boy':'elder',{mode:'park',F,r:[-9,9,3,38],speed:.7+rnd()*.3})}
  for(let i=0;i<6;i++)addP(rnd()<.5?'boy':'girl',{mode:'play',F,r:[-16,16,14,34],speed:2+rnd()});
  for(let i=0;i<8;i++){const q=F.P(-7+i*2,0,4+rnd()*3);addP(rnd()<.5?'man':'woman',{mode:'stand',x:q.x,z:q.z,h:Math.PI,yo:0})}}
 const N=PPL.length,mk=(g,n,cast)=>{const m=new THREE.InstancedMesh(g,pMat,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=false;scene.add(m);return m};
 pM={torso:mk(pG.torso,N,true),head:mk(pG.head,N,false),hair:mk(pG.hair,N,false),bun:mk(pG.bun,N,false),leg:mk(pG.leg,N*2,true),arm:mk(pG.arm,N*2,false),skirt:mk(pG.skirt,N,true)};
 const c=new THREE.Color();PPL.forEach((p,i)=>{pM.torso.setColorAt(i,c.set(p.top));pM.head.setColorAt(i,c.set(p.skin));pM.hair.setColorAt(i,c.set(p.hair));pM.bun.setColorAt(i,c.set(p.hair));
  pM.leg.setColorAt(i*2,c.set(p.bot));pM.leg.setColorAt(i*2+1,c.set(p.bot));const ac=p.sleeves?p.top:p.skin;pM.arm.setColorAt(i*2,c.set(ac));pM.arm.setColorAt(i*2+1,c.set(ac));pM.skirt.setColorAt(i,c.set(p.skirtCol))});
 for(const k in pM)pM[k].instanceColor.needsUpdate=true;
 for(const p of PPL)pPose(p,0,0);for(const k in pM)pM[k].instanceMatrix.needsUpdate=true}
function pPose(p,t,dt){
 let sw=0,al=0,tilt=0,lean=p.lean,bob=0,armR=0;
 const mv=p.moving,sp=p.mode==='play'?p.speed:p.speed;
 if(mv){p.ph+=dt*(p.mode==='play'?p.speed*3.9:p.speed*4.3);const amp=p.mode==='play'?.95:.62;sw=Math.sin(p.ph)*amp;al=-sw*.8;armR=sw*.8;bob=Math.abs(Math.cos(p.ph))*(p.mode==='play'?.07:.025)}
 else if(p.pray){al=armR=-1.3;lean=.12+.28*Math.max(0,Math.sin(t*.7+p.ph))}
 else{al=Math.sin(t*1.3+p.ph)*.05;armR=-al;if(p.talk){const g=Math.max(0,Math.sin(t*.8+p.ph*2));al=-1.0*g;armR=-.5*Math.max(0,Math.sin(t*1.1+p.ph))}}
 if(p.hop>0){p.hop-=dt;bob+=Math.max(0,Math.sin(p.hop*9))*.25;al=-2.2;armR=-2.2}
 if(p.fall>0){const k=p.fall<.5?p.fall/.5:Math.min(1,(2.8-p.fall)/.35);tilt=-1.45*clamp01(k);sw=0;al=-.5;armR=-.5}
 _o.position.set(p.x,p.y+bob,p.z);_o.rotation.set(tilt,p.h,0);_o.scale.setScalar(p.s);_o.updateMatrix();_RM.copy(_o.matrix);
 _A.makeTranslation(0,.84,0);_B.makeRotationX(lean);_C.makeTranslation(0,-.84,0);_RU.multiplyMatrices(_RM,_A.multiply(_B).multiply(_C));
 const i=p.i,M=pM;
 pput(_RU,M.torso,i,0,0,0,0);pput(_RU,M.head,i,0,0,0,0);pput(_RU,M.hair,i,0,0,0,0);
 if(p.bun)pput(_RU,M.bun,i,0,0,0,0);else pput(_RU,M.bun,i,0,0,0,0,0,0,0);
 pput(_RU,M.arm,i*2,-.215,1.4,0,al);pput(_RU,M.arm,i*2+1,.215,1.4,0,armR);
 pput(_RM,M.leg,i*2,-.075,.84,0,sw);pput(_RM,M.leg,i*2+1,.075,.84,0,-sw);
 if(p.skirt)pput(_RM,M.skirt,i,0,.9*(1-p.skirtLen),0,sw*.1,p.skirtW,p.skirtLen,p.skirtW);else pput(_RM,M.skirt,i,0,0,0,0,0,0,0)}
function peopleStep(dt,t){
 if(!pM)return;const cx=camera.position.x,cz=camera.position.z;
 const fx=-Math.sin(car.h),fz=-Math.cos(car.h);
 for(let n=0;n<PPL.length;n++){const p=PPL[n];p.i=n;const dx=p.x-cx,dz=p.z-cz;if(dx*dx+dz*dz>14400)continue;
  if(p.fall>0){p.fall-=dt}
  else{
   switch(p.mode){
    case'road':{p.d+=p.dir*p.speed*dt;if(p.d<14){p.d=14;p.dir=1}else if(p.d>p.R.len-14){p.d=p.R.len-14;p.dir=-1}const a=sAt(p.R,p.d);p.x=a.x+a.nx*p.off;p.z=a.z+a.nz*p.off;p.h=Math.atan2(a.tx*p.dir,a.tz*p.dir);p.moving=1;break}
    case'stand':p.moving=0;break;
    default:{if(p.wait>0){p.wait-=dt;p.moving=0;if(p.mode==='play'&&rnd()<dt*.8&&p.hop<=0)p.hop=.7;if(p.mode==='temple'&&p.wait<.2)p.pray=false}
     else{const ex=p.tx-p.x,ez=p.tz-p.z,d=Math.hypot(ex,ez);if(d<.35){p.wait=p.mode==='play'?.2+rnd()*1.2:p.mode==='temple'?3+rnd()*6:1.5+rnd()*5;p.pray=p.mode==='temple'&&rnd()<.6;if(p.pray)p.h=p.F.ry+Math.PI;pickTarget(p);p.moving=0}
      else{const sp=p.speed*dt;p.x+=ex/d*sp;p.z+=ez/d*sp;const want=Math.atan2(ex,ez),dh=Math.atan2(Math.sin(want-p.h),Math.cos(want-p.h));p.h+=dh*Math.min(1,dt*6);p.moving=1;p.pray=false}}
     p.y=H(p.x,p.z)+p.yo}}
   if(p.mode==='road')p.y=H(p.x,p.z)+.02;
   /* a car hitting someone */
   if(Math.abs(car.v)>1.5){for(const k of[1.6,.2,-1.4]){if(Math.hypot(car.x+fx*k-p.x,car.z+fz*k-p.z)<.95){p.fall=2.8;score=Math.max(0,score-15);toast('Watch out for people! −15',1.5);speakLine(CHAT.hit[0],'Pedestrian',PITCH[p.kind]||1,VK[p.kind],p.x,p.z);crashHonks();beep(95,.25,'sawtooth',.18);break}}}}
  pPose(p,t,dt)}
 for(const k in pM)pM[k].instanceMatrix.needsUpdate=true}

/* ---------------- sound ---------------- */
let prevZone=null,lastAarti=-99,lastChat=-99,lastSayT=-99,dholStep=0,hornHeld=false,HORN=null,masterG=null,NB=null,AE=null,AI=null,AW=null,AR=null,AG=null,AQ=null,ACr=null,CH={},TS=[],near=[],aT={bird:2,bell:3,aarti:25,school:20,laugh:3,cheer:8,voice:2,say:10,note:0,bike:6,whistle:15,near:0,dhol:0,chat:3,hornChat:0};
const ZN={};let speakT=null;
function noiseSrc(){const s=ac.createBufferSource();s.buffer=NB;s.loop=true;s.start(0,Math.random()*1.5);return s}
function mkNoise(type,f,q){const s=noiseSrc(),fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||.7;const g=ac.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);return{fl,g}}
function chatter(f1,f2,rate){const s=noiseSrc(),b1=ac.createBiquadFilter(),b2=ac.createBiquadFilter(),mod=ac.createGain(),out=ac.createGain();out.gain.value=0;b1.type=b2.type='bandpass';b1.frequency.value=f1;b2.frequency.value=f2;b1.Q.value=5;b2.Q.value=7;mod.gain.value=.5;
 s.connect(b1);s.connect(b2);b1.connect(mod);b2.connect(mod);mod.connect(out);out.connect(masterG);
 const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=rate;lg.gain.value=.5;l.connect(lg);lg.connect(mod.gain);l.start();
 const l2=ac.createOscillator(),lg2=ac.createGain();l2.frequency.value=.35+Math.random()*.3;lg2.gain.value=f1*.35;l2.connect(lg2);lg2.connect(b1.frequency);l2.start();return out}
function buildAudio(){
 masterG=ac.createGain();masterG.gain.value=0;const comp=ac.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=4;masterG.connect(comp);comp.connect(ac.destination);
 NB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 /* engine: pulse-train wave, exhaust saturation, intake hiss, cylinder lope */
 const NH=40,re=new Float32Array(NH),im=new Float32Array(NH);for(let n=1;n<NH;n++)im[n]=(1/Math.pow(n,.8))*(n%2?1:.7)*(n>16?Math.max(0,1-(n-16)/24):1);
 const wave=ac.createPeriodicWave(re,im),o1=ac.createOscillator(),o2=ac.createOscillator(),o3=ac.createOscillator(),o4=ac.createOscillator();o1.setPeriodicWave(wave);o2.type='sawtooth';o3.type='triangle';o4.type='sine';
 const g1=ac.createGain(),g2=ac.createGain(),g3=ac.createGain(),g4=ac.createGain(),mix=ac.createGain(),sh=ac.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++)cv[i]=Math.tanh((i/512-1)*2.2);sh.curve=cv;sh.oversample='2x';
 g1.gain.value=.55;g2.gain.value=.2;g3.gain.value=.3;g4.gain.value=.35;
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;lp.Q.value=2.2;const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=34;const eb=ac.createGain();eb.gain.value=0;
 o1.connect(g1);o2.connect(g2);o3.connect(g3);o4.connect(g4);for(const g of[g1,g2,g3,g4])g.connect(mix);mix.connect(sh);sh.connect(lp);lp.connect(hp);hp.connect(eb);eb.connect(masterG);
 const lf=ac.createOscillator(),lfg=ac.createGain();lf.frequency.value=15;lfg.gain.value=.045;lf.connect(lfg);lfg.connect(eb.gain);
 for(const o of[o1,o2,o3,o4,lf])o.start();
 AI=mkNoise('bandpass',900,.9);AI.g.connect(masterG);
 AE={o1,o2,o3,o4,lf,lp,eb,rpm:900,gear:1,shift:0,prevThr:0};engG=eb;
 AW=mkNoise('bandpass',650,.45);AW.g.connect(masterG);AR=mkNoise('lowpass',240,.7);AR.g.connect(masterG);AG=mkNoise('bandpass',1900,.8);AG.g.connect(masterG);AQ=mkNoise('bandpass',2100,9);AQ.g.connect(masterG);
 ACr=mkNoise('bandpass',4700,14);ACr.g.connect(masterG);{const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=26;lg.gain.value=.5;l.connect(lg);const m=ac.createGain();m.gain.value=.5;lg.connect(m.gain);ACr.g.disconnect();ACr.g.connect(m);m.connect(masterG);l.start()}
 CH.market=chatter(520,1650,3.2);CH.school=chatter(900,2700,4.6);CH.park=chatter(640,2000,3.6);
 for(let k=0;k<3;k++){const o=ac.createOscillator(),og=ac.createGain(),n=mkNoise('bandpass',900,.8),pan=ac.createStereoPanner?ac.createStereoPanner():null,sg=ac.createGain();o.type='sawtooth';o.frequency.value=60;og.gain.value=.4;o.start();o.connect(og);og.connect(sg);n.g.gain.value=.3;n.g.connect(sg);sg.gain.value=0;if(pan){sg.connect(pan);pan.connect(masterG)}else sg.connect(masterG);TS.push({o,n,sg,pan,t:null,hornT:3+Math.random()*8})}}
function audio(){if(ac){ac.resume();return}try{ac=new AudioContext();buildAudio();loadClips()}catch(e){ac=null}}
const ep=(f,t,type='sine',v=.05,dur=.3,pan=0,at=.005)=>{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(v,t0+at);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);let out=g;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);out=p}o.connect(g);out.connect(masterG);o.start(t0);o.stop(t0+dur+.05);return o};
const puff=(f,q,v,dur,t=0,pan=0,at=.02)=>{if(!ac)return;const s=ac.createBufferSource();s.buffer=NB;const fl=ac.createBiquadFilter(),g=ac.createGain(),t0=ac.currentTime+t;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(v,t0+at);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);s.connect(fl);fl.connect(g);let out=g;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);out=p}out.connect(masterG);s.start(t0,Math.random()*1.5,dur+.1)};
const bell=(v,pan=0)=>{const b=480+Math.random()*120;[[1,1],[2.76,.5],[5.4,.3],[8.9,.18]].forEach(([m,a],i)=>ep(b*m,0,'sine',v*a,2.4/(1+i*.5),pan,.003))};
const smallBell=(v,pan=0)=>[[1,1],[2.4,.5],[4.1,.3]].forEach(([m,a])=>ep(1500*m*.8,0,'sine',v*a,.45,pan,.002));
const kick=(v,t=0)=>{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+t;o.frequency.setValueAtTime(140,t0);o.frequency.exponentialRampToValueAtTime(45,t0+.18);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.25);o.connect(g);g.connect(masterG);o.start(t0);o.stop(t0+.3);puff(1800,1.5,v*.5,.05,t)};
const conch=(v)=>{if(!ac)return;const t0=ac.currentTime,o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type=o2.type='sawtooth';o.frequency.value=262;o2.frequency.value=264;f.type='lowpass';f.frequency.value=900;g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(v,t0+.9);g.gain.setValueAtTime(v,t0+2.2);g.gain.exponentialRampToValueAtTime(.0001,t0+3.2);o.connect(f);o2.connect(f);f.connect(g);g.connect(masterG);o.start(t0);o2.start(t0);o.stop(t0+3.3);o2.stop(t0+3.3)};
const squeal=(v,pan,base)=>{const o=ep(base,0,'sine',v,.28,pan,.01);if(o)o.frequency.exponentialRampToValueAtTime(base*(1.2+Math.random()*.5),ac.currentTime+.2)};
const laugh=(v,pan,base=520)=>{for(let k=0;k<4;k++){puff(base+k*20,2.5,v,.12,k*.14,pan);ep(base*.5+k*8,k*.14,'sawtooth',v*.25,.12,pan)}};
const voice=(v,pan,base=150)=>{const f=ac.createBiquadFilter();const t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(base,t0);o.frequency.linearRampToValueAtTime(base*(.8+Math.random()*.5),t0+.45);f.type='bandpass';f.frequency.value=600+Math.random()*900;f.Q.value=3;g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(v,t0+.08);g.gain.linearRampToValueAtTime(v*.6,t0+.25);g.gain.exponentialRampToValueAtTime(.0001,t0+.5);let out=g;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);out=p}o.connect(f);f.connect(g);out.connect(masterG);o.start(t0);o.stop(t0+.55)};
const hCurve=(()=>{const c=new Float32Array(1024);for(let i=0;i<1024;i++)c[i]=Math.tanh((i/512-1)*3);return c})();
function hornVoice(fa,fb,vol,pan=0){const t=ac.currentTime,env=ac.createGain(),mix=ac.createGain(),sh=ac.createWaveShaper(),bp=ac.createBiquadFilter();sh.curve=hCurve;bp.type='bandpass';bp.frequency.value=(fa+fb)*1.3;bp.Q.value=.5;
 const os=[[fa,'sawtooth',.5],[fb,'sawtooth',.5],[fa*2.01,'square',.12],[fb*.5,'triangle',.25]].map(([f,ty,gv])=>{const o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.value=f;g.gain.value=gv;o.connect(g);g.connect(mix);o.start(t);return o});
 mix.connect(sh);sh.connect(bp);bp.connect(env);let out=env;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;env.connect(p);out=p}out.connect(masterG);
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+.014);
 return{off(rel=.06){const n=ac.currentTime;env.gain.cancelScheduledValues(n);env.gain.setValueAtTime(env.gain.value,n);env.gain.linearRampToValueAtTime(0,n+rel);os.forEach(o=>o.stop(n+rel+.05))}}}
function hornOn(){if(!ac||!sound||HORN)return;HORN=hornVoice(420,525,.3);hornHeld=true}
function hornOff(){hornHeld=false;if(!HORN)return;const h=HORN;HORN=null;h.off(.07)}
function crashHonks(){if(!ac||!sound)return;const rx=camera.matrixWorld.elements[0],rz=camera.matrixWorld.elements[2];let k=0;
 for(const o of traffic.map(o=>({o,d:Math.hypot(o.x-car.x,o.z-car.z)})).filter(e=>e.d<55).sort((a,b)=>a.d-b.d).slice(0,4)){const dx=o.o.x-car.x,dz=o.o.z-car.z,pan=Math.max(-1,Math.min(1,(dx*rx+dz*rz)/(o.d+3))),g=.3/(1+o.d/18),big=/bus|private|school/.test(o.o.type);
  setTimeout(()=>{const hv=hornVoice(big?310:o.o.type==='auto'?470:o.o.type==='bike'?640:405,big?392:o.o.type==='auto'?590:o.o.type==='bike'?800:510,g*1.6,pan);setTimeout(()=>hv.off(.1),700+Math.random()*500)},140+k*190+Math.random()*160);k++}}
const honkAt=(pan,v,type='car')=>{if(!ac)return;if(type==='auto'||type==='bike'){const a=type==='auto',h1=hornVoice(a?470:640,a?590:800,v*1.2,pan);setTimeout(()=>h1.off(.04),170);setTimeout(()=>{const h2=hornVoice(a?470:640,a?590:800,v*1.2,pan);setTimeout(()=>h2.off(.05),230)},260);return}
 const big=type==='bus'||type==='private'||type==='school',hv=hornVoice(big?310:405,big?392:510,v*1.6,pan);setTimeout(()=>hv.off(.08),(big?900:450))};
function engineStart(){const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),lf=ac.createOscillator(),lg=ac.createGain(),m=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(55,t);o.frequency.linearRampToValueAtTime(95,t+.9);lf.frequency.value=9;lg.gain.value=.5;m.gain.value=.5;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.07,t+.1);g.gain.setValueAtTime(.07,t+.8);g.gain.exponentialRampToValueAtTime(.0001,t+1);lf.connect(lg);lg.connect(m.gain);o.connect(m);m.connect(g);g.connect(masterG);o.start(t);lf.start(t);o.stop(t+1.05);lf.stop(t+1.05);for(let k=0;k<6;k++)puff(300,1,.09,.05,k*.14)}
const VOICES={
 market:[['ಅಕ್ಕಾ, ತರಕಾರಿ ತಾಜಾ ಇದೆ, ಬನ್ನಿ ಬನ್ನಿ!','Kannada','Sister, fresh vegetables, come come!'],['ಅಣ್ಣಾ, ಬಟ್ಟೆ ಕಡಿಮೆ ಬೆಲೆಗೆ ಸಿಗುತ್ತೆ!','Kannada','Brother, clothes at a low price!'],['ಮೀನು ತಾಜಾ ಇದೆ, ತಗೊಳ್ಳಿ!','Kannada','Fresh fish, take some!'],['ಬಿಸಿ ಬಿಸಿ ಚಹಾ, ಬನ್ನಿ ಅಣ್ಣ!','Kannada','Hot tea, come brother!'],['ಹೂವು ಬೇಕಾ ಅಕ್ಕಾ? ಮಲ್ಲಿಗೆ ಇದೆ!','Kannada','Flowers, sister? Jasmine is here!'],['ಎಂಚ ಉಲ್ಲರ್?','Tulu','How are you?'],['ಬಲೆ, ಬಲೆ, ಎಂಕ್ ಒಂಜಿ ಚಾ ಬೋಡು','Tulu','Come, come, I want one tea'],['ಮೀನ್ ತಾಜಾ ಉಂಡು, ಬಲೆ!','Tulu','Fresh fish is here, come!']],
 temple:[['ತಾಯೇ, ಕಾಪಾಡಮ್ಮ!','Kannada','Mother, protect us!'],['ಪ್ರಸಾದ ತಗೊಳ್ಳಿ','Kannada','Please take the prasada'],['ಜೈ ಮಾರಿಯಮ್ಮ!','Kannada','Victory to Mariyamma!'],['ಹರ ಹರ ಮಹಾದೇವ!','Kannada','Hara Hara Mahadeva!'],['ಕೈ ಮುಗೀರಿ, ಆರತಿ ಶುರು ಆಯ್ತು','Kannada','Fold hands, the aarti has begun'],['ಜೈ ತುಳುನಾಡ್!','Tulu','Victory to Tulunad!']],
 school:[['ಟೀಚರ್, ನಾನು ಮೊದಲು!','Kannada','Teacher, me first!'],['ಬಾ, ಆಟ ಆಡೋಣ!','Kannada','Come, let us play!'],['ಬೆಲ್ ಆಯ್ತು, ಬೇಗ ಬಾ!','Kannada','The bell rang, come fast!'],['ಓಡು ಓಡು, ಹಿಡಿ ಹಿಡಿ!','Kannada','Run run, catch catch!'],['ಮಸ್ತ್ ಲಾಯಿಕ್ ಉಂಡು ಆಟ!','Tulu','This game is very good!']],
 park:[['ಅಮ್ಮಾ, ನೋಡು ಎಷ್ಟು ದೊಡ್ಡ ಪರಶುರಾಮ!','Kannada','Mom, look how big Parashurama is!'],['ಒಂದು ಫೋಟೋ ತೆಗೆಯಿರಿ!','Kannada','Take a photo!'],['ವಾಹ್, ಎಷ್ಟು ಚೆನ್ನಾಗಿದೆ!','Kannada','Wow, how beautiful!'],['ಇಲ್ಲಿಂದ ಊರೆಲ್ಲ ಕಾಣುತ್ತೆ!','Kannada','The whole town is visible from here!'],['ಮಸ್ತ್ ಲಾಯಿಕ್ ಉಂಡು!','Tulu','It is very nice!']]};
let PHV=[];function refreshVoices(){try{PHV=(window.speechSynthesis.getVoices()||[]).filter(x=>/^kn/i.test(x.lang))}catch{PHV=[]}}
try{refreshVoices();window.speechSynthesis&&(window.speechSynthesis.onvoiceschanged=refreshVoices)}catch{}
const PV={man:[.82,.95],man2:[.72,.9],woman:[1.1,1],woman2:[1.25,1.05],elder:[.62,.82],priest:[.58,.85],kid:[1.7,1.1],kid2:[1.5,1.05],sboy:[1.45,1.05],sgirl:[1.6,1.05],bus:[.7,1],bus2:[.8,1.05],auto:[.85,1.1],auto2:[.95,1.05],rider:[.9,1.12]};
function phoneVoice(L,vk,px,pz){return false;
 if(!PHV.length)refreshVoices();if(!PHV.length)return false;
 try{const sy=window.speechSynthesis,k=vk&&vk.length?pick(vk):'man',fem=/woman|kid|sgirl/.test(k)&&k!=='sboy';
  const isF=x=>/female|knf|(^|[^a-z])f($|[^a-z])/i.test(x.name+' '+x.voiceURI);const isM=x=>!isF(x)&&/male|knm/i.test(x.name+' '+x.voiceURI);
  let v=PHV.find(x=>fem?isF(x):isM(x))||PHV[0];const pr=PV[k]||[1,1];let pt=pr[0];
  if(!fem&&isF(v)&&PHV.length&&!PHV.find(isM))pt=Math.min(pt,.7);
  let d=0;if(px!==null&&px!==undefined)d=Math.hypot(px-car.x,pz-car.z);
  sy.cancel();const u=new SpeechSynthesisUtterance(L[0]);u.voice=v;u.lang=v.lang;u.pitch=Math.max(.1,Math.min(2,pt));u.rate=Math.max(.6,Math.min(1.3,pr[1]*(.97+Math.random()*.06)));u.volume=Math.max(.35,Math.min(1,(opt.vol/100)*(1.25-d/30)));sy.speak(u);return true}catch{return false}}
let CLIPBUF={},clipsLoaded=false,curVoice=null;
function loadClips(){return; if(clipsLoaded||!ac)return;clipsLoaded=true;try{const J=CLIPJSON;for(const k of Object.keys(J)){const bin=atob(J[k]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const p=ac.decodeAudioData(u.buffer,b=>{CLIPBUF[k]=b},()=>{});if(p&&p.catch)p.catch(()=>{})}}catch(e){}}
const VK={woman:['woman','woman2'],man:['man','man2'],elder:['elder'],priest:['priest'],boy:['kid','kid2'],girl:['kid','kid2'],sboy:['sboy'],sgirl:['sgirl']};
const ZV={market:['man','woman','man2','woman2'],temple:['woman','elder','priest'],school:['sboy','sgirl','kid'],park:['woman','man','kid']};
function playVoice(L,vk,px,pz){return false;
 if(!ac||!sound||!opt.talk)return false;
 let keys=(vk||[]).filter(k=>CLIPBUF[L[0]+'|'+k]);
 if(!keys.length){keys=Object.keys(CLIPBUF).filter(k=>k.startsWith(L[0]+'|')).map(k=>k.split('|').pop())}
 if(!keys.length)return false;
 const buf=CLIPBUF[L[0]+'|'+pick(keys)];
 try{if(curVoice){curVoice.stop()}}catch{}
 const src=ac.createBufferSource();src.buffer=buf;src.playbackRate.value=.96+Math.random()*.08;
 const g=ac.createGain(),pn=ac.createStereoPanner?ac.createStereoPanner():null;
 let d=0,pan=0;if(px!==undefined&&px!==null){d=Math.hypot(px-car.x,pz-car.z);pan=camPan(px,pz,d)}
 g.gain.value=Math.max(.35,Math.min(1.6,1.7-d/14))*(vk&&(vk[0]==='bus'||vk[0]==='auto'||vk[0]==='rider')?1.15:1);
 src.connect(g);if(pn){pn.pan.value=pan;g.connect(pn);pn.connect(masterG)}else g.connect(masterG);
 src.start();curVoice=src;src.onended=()=>{if(curVoice===src)curVoice=null};return true}
function speakLine(L,who,pitch=1,vk=null,px=null,pz=null){return;
 if(!opt.talk||!sound)return;if(playVoice(L,vk,px,pz))return;if(phoneVoice(L,vk,px,pz))return;
 try{const sy=window.speechSynthesis;if(!sy)return;const v=sy.getVoices().find(x=>/^kn/i.test(x.lang));if(!v)return;sy.cancel();const u=new SpeechSynthesisUtterance(L[0]);u.voice=v;u.lang=v.lang;u.volume=Math.min(1,opt.vol/100);u.pitch=pitch;sy.speak(u)}catch{}}
function speak(zone){return;}
const PITCH={woman:1.3,man:.95,elder:.85,boy:1.7,girl:1.7,sboy:1.45,sgirl:1.5,priest:.8};
const CHAT={
 ped:[['ನಿಧಾನವಾಗಿ ಹೋಗಿ ಅಣ್ಣ!','Kannada','Go slowly, brother!'],['ಎಲ್ಲಿಗೆ ಹೋಗ್ತಿದ್ದೀರಿ?','Kannada','Where are you going?'],['ಹೊಸ ಕಾರಾ? ಚೆನ್ನಾಗಿದೆ!','Kannada','A new car? Looks good!'],['ಇವತ್ತು ಬಿಸಿಲು ಜಾಸ್ತಿ ಅಲ್ವಾ?','Kannada','It is very sunny today, no?'],['ಎಂಚ ಉಲ್ಲರ್?','Tulu','How are you?'],['ನಿಧಾನ ಪೋಲೆ!','Tulu','Go slowly!'],['ಕಾರ್ ಮಸ್ತ್ ಲಾಯಿಕ್ ಉಂಡು!','Tulu','The car is very nice!']],
 man:[['ಏ ಮಾರಾಯ, ನಿಧಾನ ಹೋಗು!','Kannada','Hey friend, go slow!'],['ಅಣ್ಣ, ಕಾರ್ಕಳಕ್ಕೆ ಹೋಗ್ತೀರಾ?','Kannada','Brother, going to Karkala?'],['ಒಳ್ಳೆ ಕಾರು ಮಾರಾಯ!','Kannada','Nice car, friend!']],
 woman:[['ಅಣ್ಣಾ, ನಿಧಾನವಾಗಿ ಹೋಗಿ, ಮಕ್ಕಳು ಇದ್ದಾರೆ!','Kannada','Brother, go slowly, there are children!'],['ಅಯ್ಯೋ, ಎಷ್ಟು ಜೋರಾಗಿ ಹೋಗ್ತಿದ್ದೀರಿ!','Kannada','Oh, how fast you are going!'],['ಅಂಗಡಿಗೆ ಹೋಗ್ತಿದ್ದೀನಿ','Kannada','I am going to the shop']],
 elder:[['ಮಗ, ನಿಧಾನ ಹೋಗು ಮಗ','Kannada','Son, go slowly son'],['ದೇವರು ಒಳ್ಳೇದು ಮಾಡಲಿ','Kannada','May God bless you'],['ನಮ್ಮ ಕಾಲದಲ್ಲಿ ಈ ಕಾರು ಇರಲಿಲ್ಲ!','Kannada','In our time there was no such car!']],
 kid:[['ಅಣ್ಣಾ, ಒಂದು ರೌಂಡ್ ಕರ್ಕೊಂಡು ಹೋಗಿ!','Kannada','Brother, take me for a round!'],['ಹಾಯ್ ಅಣ್ಣ, ಟಾಟಾ!','Kannada','Hi brother, bye bye!'],['ಮಸ್ತ್ ಲಾಯಿಕ್ ಉಂಡು ಕಾರ್!','Tulu','Very nice car!']],
 bus:[['ಸೈಡ್ ಕೊಡಿ, ಸೈಡ್!','Kannada','Give side, side!'],['ಕಾರ್ಕಳ ಕಾರ್ಕಳ, ಉಡುಪಿ ಉಡುಪಿ, ಹತ್ತಿ ಹತ್ತಿ!','Kannada','Karkala Karkala, Udupi Udupi, get in!'],['ಸೈಡ್ ಕೊರ್ಲೆ!','Tulu','Give side!']],
 auto:[['ಅಣ್ಣ, ಆಟೋ ಬೇಕಾ?','Kannada','Brother, need an auto?'],['ಬೈಲೂರಿಂದ ಕಾರ್ಕಳ, ಬನ್ನಿ ಅಣ್ಣ!','Kannada','Bailur to Karkala, come brother!'],['ಬಲೆ, ಬಲೆ, ಆಟೋ ಉಂಡು!','Tulu','Come, come, auto is here!']],
 bike:[['ಏ, ನೋಡ್ಕೊಂಡು ಹೋಗಿ!','Kannada','Hey, watch where you go!'],['ದಾರಿ ಬಿಡಿ ಅಣ್ಣ!','Kannada','Leave the way, brother!'],['ಲೇಟಾಯ್ತು, ಸೈಡ್ ಕೊಡಿ!','Kannada','I am late, give side!']],
 horn:[['ಯಾಕೆ ಹಾರ್ನ್ ಮಾಡ್ತೀರಿ, ಬರ್ತೀನಿ!','Kannada','Why honk, I am coming!'],['ಒಂದು ನಿಮಿಷ, ಬರ್ತೀನಿ!','Kannada','One minute, I am coming!'],['ಹಾರ್ನ್ ಬೇಡ ಮಾರಾಯ, ಹೋಗ್ತೀನಿ!','Kannada','No horn friend, I am going!']],
 hit:[['ಅಯ್ಯೋ ದೇವರೇ, ನೋಡ್ಕೊಂಡು ಓಡಿಸಿ!','Kannada','Oh God, drive carefully!'],['ಅಯ್ಯೋ!','Kannada','Ouch!']]};
const GEAR_MAX=[7,13,20,28,40];
function sndUpdate(dt){
 if(!ac||!masterG)return;const t=ac.currentTime,v=Math.abs(car.v);
 masterG.gain.setTargetAtTime(running&&sound?Math.pow(opt.vol/100,1.4):0,t,.08);
 /* engine with gears, throttle blips and exhaust pops */
 const thr=!onFoot&&(keys.up||(opt.auto&&!keys.down&&!keys.brake))&&car.fuel>0?1:0;
 let g=AE.gear;if(g<5&&v>GEAR_MAX[g-1]*.93){g++;AE.shift=.2}else if(g>1&&v<GEAR_MAX[g-2]*.62){g--;AE.shift=.12}AE.gear=g;
 AE.shift=Math.max(0,AE.shift-dt);
 let target=1000+(v/GEAR_MAX[g-1])*4800*(g===1?.9:1);if(AE.shift>0)target-=1000;if(thr&&v<2)target+=1100;if(car.fuel<=0)target=650;
 AE.rpm+=(target-AE.rpm)*Math.min(1,dt*(thr?7:3.5));const f=AE.rpm/60*3;
 AE.o1.frequency.setTargetAtTime(f,t,.02);AE.o2.frequency.setTargetAtTime(f*.5,t,.03);AE.o3.frequency.setTargetAtTime(f,t,.03);AE.o4.frequency.setTargetAtTime(f*.25,t,.03);AE.lf.frequency.setTargetAtTime(f/3,t,.05);
 AE.lp.frequency.setTargetAtTime(200+AE.rpm*.28+(thr?450:0),t,.04);
 AE.eb.gain.setTargetAtTime((.035+.07*thr+.03*(AE.rpm/6000))*(AE.shift>0?.4:1)*(car.fuel<=0?.5:1)*(onFoot?0:1),t,.04);
 AI.g.gain.setTargetAtTime((.008+.05*thr)*(AE.rpm/6000)*(onFoot?0:1),t,.05);AI.fl.frequency.setTargetAtTime(600+AE.rpm*.3,t,.1);
 if(AE.prevThr&&!thr&&AE.rpm>2800){const n=2+Math.floor(Math.random()*4);for(let k=0;k<n;k++)puff(150+Math.random()*90,1.2,.17,.07,.05+k*.09+Math.random()*.06,0,.004)}
 AE.prevThr=thr;
 const off=roadDist(car.x,car.z)>2.6;
 AW.g.gain.setTargetAtTime(.06*Math.pow(v/33,2),t,.1);AW.fl.frequency.setTargetAtTime(500+v*30,t,.1);
 AR.g.gain.setTargetAtTime(off?0:.005+.045*(v/33),t,.1);AG.g.gain.setTargetAtTime(off?.1*(v/20):0,t,.1);
 AQ.g.gain.setTargetAtTime(clamp01((Math.abs(car.steer)*v-11)/6)*.05,t,.05);
 /* ambience weights */
 const wz=(x,z,R)=>clamp01((R-Math.hypot(car.x-x,car.z-z))/(R*.55));
 const w={temple:ZN.temple?wz(ZN.temple.x,ZN.temple.z,ZN.temple.R):0,school:ZN.school?wz(ZN.school.x,ZN.school.z,ZN.school.R):0,park:wz(HILL.x,HILL.z+10,125),market:clamp01(1-(Math.abs(car.x+5)-105)/45)*clamp01(1-Math.max(0,roadDist(car.x,car.z)-13)/16)};
 CH.market.gain.setTargetAtTime(.04*w.market,t,.3);CH.school.gain.setTargetAtTime(.05*w.school,t,.3);CH.park.gain.setTargetAtTime(.045*w.park,t,.3);
 ACr.g.gain.setTargetAtTime(0,t,.5);
 /* scheduled events */
 for(const k in aT)aT[k]-=dt;
 if(aT.bird<0){aT.bird=1.2+Math.random()*3;if(false){const p=Math.random()*1.6-.8,b=2400+Math.random()*1800,vv=.018*(1-nightK);for(let k=0;k<2+Math.floor(Math.random()*3);k++)ep(b*(1+k*.12),k*.11,'sine',vv,.1,p)}}
 if(w.temple>.05&&aT.bell<0){aT.bell=2.5+Math.random()*4;bell(.07*w.temple,Math.random()-.5)}
 if(w.temple>.25&&aT.aarti<0){aT.aarti=40+Math.random()*20;lastAarti=wClock;conch(.06*w.temple);for(let k=0;k<20;k++){kick(.1*w.temple,3.4+k*.36);if(k%2)smallBell(.05*w.temple,0)}speak('temple')}
 if(w.school>.1){if(aT.laugh<0){aT.laugh=.5+Math.random()*1.2;const pn=Math.random()*1.6-.8;laugh(.008*w.school,pn,600)}
  if(aT.school<0){aT.school=38+Math.random()*12;for(let k=0;k<14;k++)ep(784,k*.34,'sine',.022*w.school,.28,0,.01)}
  if(aT.whistle<0){aT.whistle=22+Math.random()*10;0}}
 if(w.park>.1){if(aT.laugh<0){aT.laugh=1+Math.random()*2.2;laugh(.008*w.park,Math.random()-.5,520)}
  if(aT.cheer<0){aT.cheer=9+Math.random()*8;puff(900,.7,.03*w.park,1.8,0,0,.5)}
  if(aT.dhol<0&&(wClock%26<15||nightK>.3)){aT.dhol=.2;const st=dholStep++%16;if([1,0,0,1,0,1,0,0,1,0,0,1,0,1,1,0][st])kick(.04*w.park);if(st%2===0)0;if(st%4===2)0}
  if(nightK>.35&&aT.note<0){aT.note=.28;const sc=[392,440,523,587,659,784,880];ep(sc[Math.floor(Math.random()*sc.length)],0,'sine',.016*w.park,.5,Math.random()*.6-.3)}}
 if(w.market>.1){if(aT.voice<0){aT.voice=30}
  if(aT.bike<0){aT.bike=7+Math.random()*9;ep(1500,0,'sine',.012*w.market,.09,.5)}}
 const zone=w.temple>.55?'temple':w.school>.55?'school':w.park>.55?'park':w.market>.5?'market':null;
 if(zone!==prevZone){if(zone){aT.say=Math.min(aT.say,1.2);if(zone==='temple'&&wClock-lastAarti>30)aT.aarti=Math.min(aT.aarti,1)}prevZone=zone}
 if(zone&&aT.say<0){aT.say=24+Math.random()*14;speak(zone)}
 /* people and drivers talk to you as you pass */
 if(aT.chat<0){aT.chat=.6;if(wClock-lastChat>20&&wClock-lastSayT>10){let bp=null,bd=13;for(const p of PPL){if(p.fall>0)continue;const d=Math.hypot(p.x-car.x,p.z-car.z);if(d<bd){bd=d;bp=p}}
   let vb=null,vd=11;for(const e of near){if(e.d<vd){vd=e.d;vb=e.o}}
   if((bp||vb)&&Math.random()<.65){lastChat=wClock;if(bp&&(!vb||bd<=vd)){const kid=/boy|girl/.test(bp.kind);speakLine(pick(kid?CHAT.kid:(CHAT[bp.kind]&&Math.random()<.6?CHAT[bp.kind]:CHAT.ped)),kid?'Child':'Pedestrian',PITCH[bp.kind]||1,VK[bp.kind],bp.x,bp.z)}
    else{const big=vb.type==='bus'||vb.type==='private'||vb.type==='school';speakLine(pick(big?CHAT.bus:vb.type==='auto'?CHAT.auto:CHAT.bike),big?'Bus driver':vb.type==='auto'?'Auto driver':'Rider',.9,big?['bus','bus2']:vb.type==='auto'?['auto','auto2']:['rider'],vb.x,vb.z)}}}}
 if(hornHeld&&aT.hornChat<0){aT.hornChat=5;let bp=null,bd=16;for(const p of PPL){if(p.fall>0)continue;const d=Math.hypot(p.x-car.x,p.z-car.z);if(d<bd){bd=d;bp=p}}if(bp&&wClock-lastSayT>2.5)speakLine(pick(CHAT.horn),'Pedestrian',PITCH[bp.kind]||1,VK[bp.kind],bp.x,bp.z)}
 /* nearest traffic: engines, doppler, passing hiss, horns */
 if(aT.near<0){aT.near=.3;near=traffic.map(o=>({o,d:Math.hypot(o.x-car.x,o.z-car.z)})).filter(e=>e.d<80).sort((a,b)=>a.d-b.d).slice(0,3)}
 const cvx=-Math.sin(car.h)*car.v,cvz=-Math.cos(car.h)*car.v,rx=camera.matrixWorld.elements[0],rz=camera.matrixWorld.elements[2];
 TS.forEach((S,k)=>{const e=near[k];if(!e||!(e.o===S.t||(S.t=e.o))){S.sg.gain.setTargetAtTime(0,t,.1);return}
  const o=e.o,dx=o.x-car.x,dz=o.z-car.z,d=Math.max(.5,Math.hypot(dx,dz)),ux=dx/d,uz=dz/d,tvx=Math.sin(o.h)*o.cur,tvz=Math.cos(o.h)*o.cur,closing=-((tvx-cvx)*ux+(tvz-cvz)*uz);
  const big=o.type==='bus'||o.type==='private'||o.type==='school',au=o.type==='auto';
  S.o.type=big?'sawtooth':au?'sawtooth':'square';
  const base=(big?44:au?92:150)*(1+o.cur*.035)*(1+clamp01(Math.abs(closing)/60)*Math.sign(closing)*.28*(Math.abs(closing)>1?1:0));
  S.o.frequency.setTargetAtTime(base,t,.05);S.n.fl.frequency.setTargetAtTime(big?170:au?420:600,t,.1);
  const vol=(big?.34:au?.24:.14)/(1+Math.pow(d/9,1.7));const pass=d<12?clamp01(closing/18)*.18:0;
  S.n.g.gain.setTargetAtTime(.25+pass*4,t,.05);S.sg.gain.setTargetAtTime(vol*.28,t,.08);
  if(S.pan)S.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,(dx*rx+dz*rz)/(d+3))),t,.05);
  S.hornT-=dt;if(S.hornT<0){S.hornT=7+Math.random()*14;if(d<32&&Math.random()<.5&&sound)honkAt(Math.max(-1,Math.min(1,(dx*rx+dz*rz)/(d+3))),.16/(1+d/14),o.type)}})
}

/* ---------------- fireworks over the park ---------------- */
let fwFlash=0;const FWN=mobile?1500:2600,fw={pos:null,col:null,c0:null,vel:null,life:null,l0:null,drag:null,grav:null,head:0,rockets:[],q:[],T:3,finale:22,gT:4,active:0,pts:null,pa:null,ca:null};
const FWC=[[1,.25,.25],[.25,1,.45],[.35,.65,1],[1,.85,.25],[1,.35,.9],[1,1,1],[1,.55,.15]];
function buildFireworks(){fw.pos=new Float32Array(FWN*3);for(let i=0;i<FWN;i++)fw.pos[i*3+1]=-1000;fw.col=new Float32Array(FWN*3);fw.c0=new Float32Array(FWN*3);fw.vel=new Float32Array(FWN*3);fw.life=new Float32Array(FWN);fw.l0=new Float32Array(FWN).fill(1);fw.drag=new Float32Array(FWN);fw.grav=new Float32Array(FWN);
 const g=new THREE.BufferGeometry();fw.pa=new THREE.BufferAttribute(fw.pos,3).setUsage(THREE.DynamicDrawUsage);fw.ca=new THREE.BufferAttribute(fw.col,3).setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',fw.pa);g.setAttribute('color',fw.ca);
 fw.pts=new THREE.Points(g,new THREE.PointsMaterial({size:4.2,map:glowTex,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,sizeAttenuation:true}));fw.pts.frustumCulled=false;scene.add(fw.pts)}
function fwSpawn(x,y,z,vx,vy,vz,c,life,drag,grav){const i=fw.head;fw.head=(i+1)%FWN;const k=i*3;fw.pos[k]=x;fw.pos[k+1]=y;fw.pos[k+2]=z;fw.vel[k]=vx;fw.vel[k+1]=vy;fw.vel[k+2]=vz;fw.c0[k]=c[0];fw.c0[k+1]=c[1];fw.c0[k+2]=c[2];fw.life[i]=life;fw.l0[i]=life;fw.drag[i]=drag;fw.grav[i]=grav}
const camPan=(x,z,d)=>Math.max(-1,Math.min(1,((x-car.x)*camera.matrixWorld.elements[0]+(z-car.z)*camera.matrixWorld.elements[2])/(d+5)));
function boom(v,pan,delay){if(!ac||!sound)return;const t0=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t0);o.frequency.exponentialRampToValueAtTime(32,t0+.55);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.7);let out=g;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);out=p}o.connect(g);out.connect(masterG);o.start(t0);o.stop(t0+.75);
 puff(420,.6,v*1.3,.55,delay,pan,.004);for(let k=0;k<9;k++)puff(2800+Math.random()*2200,2,v*.28,.05,delay+.2+Math.random()*1.3,pan,.002)}
function fwBurst(x,y,z){const type=Math.floor(Math.random()*3),c1=pick(FWC),c2=pick(FWC),n=mobile?105:200,tl=Math.random()*1.2;
 for(let i=0;i<n;i++){let dx,dy,dz;if(type===1){const a=i/n*6.283,z0=Math.sin(a);dx=Math.cos(a);dy=z0*Math.sin(tl);dz=z0*Math.cos(tl)}else{const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u);dx=r*Math.cos(a);dy=u;dz=r*Math.sin(a)}
  const w=type===2,sp=w?15:25+Math.random()*8;fwSpawn(x,y,z,dx*sp,dy*sp,dz*sp,w?[1,.8,.3]:(i%2?c2:c1),w?4.2:2.4+Math.random()*.8,w?.7:1.15,w?10:6)}
 const d=Math.hypot(car.x-x,car.z-z);fwFlash=Math.max(fwFlash,clamp01(1-d/520));
 if(ac&&sound){const att=Math.max(.1,1/(1+d/110));boom(.24*att,camPan(x,z,d),Math.min(2.4,d/343));if(d<220)puff(1100,.7,.07*att,1.3,Math.min(2.4,d/343)+.2,0,.5)}}
function fwLaunch(){const py=H(HILL.x,HILL.z)+.5,x=HILL.x+(Math.random()-.5)*90,z=HILL.z+(Math.random()-.5)*60,d=Math.hypot(car.x-x,car.z-z),T=1.5+Math.random()*.7;
 fw.rockets.push({x,z,y0:py,yt:py+80+Math.random()*50,T,t:0});
 if(ac&&sound&&d<900)puff(1300,.8,.06*Math.max(.12,1/(1+d/110)),T*.9,0,camPan(x,z,d),T*.7)}
function crackers(){const F=new Frame(HILL.x,HILL.z,0),q=F.P(-14+Math.random()*28,0,6+Math.random()*26);
 for(let i=0;i<46;i++){const a=Math.random()*6.283,sp=2+Math.random()*6;fwSpawn(q.x,H(q.x,q.z)+.4,q.z,Math.cos(a)*sp,2+Math.random()*5,Math.sin(a)*sp,[1,.9,.55],.5,1,9)}
 if(ac&&sound){const d=Math.hypot(car.x-q.x,car.z-q.z),v=.1*Math.max(.1,1/(1+d/60)),pn=camPan(q.x,q.z,d);for(let k=0;k<26;k++)puff(2400+Math.random()*1800,1.5,v,.05,k*.07+Math.random()*.04,pn,.002);boom(v*1.4,pn,1.9)}}
function fireworksStep(dt){
 if(!fw.pts)return;const dp=Math.hypot(car.x-HILL.x,car.z-HILL.z);fw.pts.visible=dp<1000;if(dp>1000)return;
 const on=nightK>.3;
 if(on){fw.T-=dt;if(fw.T<=0){fw.T=1.7+Math.random()*2.6;fwLaunch()}fw.finale-=dt;if(fw.finale<=0){fw.finale=38+Math.random()*25;for(let k=0;k<9;k++)fw.q.push(k*.3)}}
 else if(dp<130){fw.gT-=dt;if(fw.gT<=0){fw.gT=7+Math.random()*8;crackers()}}
 for(let i=fw.q.length-1;i>=0;i--){fw.q[i]-=dt;if(fw.q[i]<=0){fw.q.splice(i,1);fwLaunch()}}
 for(let i=fw.rockets.length-1;i>=0;i--){const r=fw.rockets[i];r.t+=dt;const u=Math.min(1,r.t/r.T),y=r.y0+(r.yt-r.y0)*(1-(1-u)*(1-u));
  for(let k=0;k<2;k++)fwSpawn(r.x,y,r.z,(Math.random()-.5)*2,-Math.random()*5,(Math.random()-.5)*2,[1,.7,.3],.55,.6,3);
  if(u>=1){fwBurst(r.x,y,r.z);fw.rockets.splice(i,1)}}
 let act=0;const P=fw.pos,V3=fw.vel,C=fw.col,C0=fw.c0;
 for(let i=0;i<FWN;i++){const k=i*3;if(fw.life[i]>0){act++;const l=fw.life[i]-=dt,dr=Math.exp(-fw.drag[i]*dt);V3[k]*=dr;V3[k+1]=V3[k+1]*dr-fw.grav[i]*dt;V3[k+2]*=dr;P[k]+=V3[k]*dt;P[k+1]+=V3[k+1]*dt;P[k+2]+=V3[k+2]*dt;
   const f=l>0?Math.pow(l/fw.l0[i],1.2)*(l<.6?1:1):0;C[k]=C0[k]*f;C[k+1]=C0[k+1]*f;C[k+2]=C0[k+2]*f;if(l<=0){P[k+1]=-1000}}}
 if(act||fw.active){fw.pa.needsUpdate=true;fw.ca.needsUpdate=true}fw.active=act}
function worldStep(dt){
 if(!worldReady)return;
 if(running){wClock+=dt;if(todMode==='auto'){tod=(tod+dt*.05)%24;if((todT-=dt)<0){todT=.3;applyTime()}}
  peopleStep(dt,wClock);fireworksStep(dt);if(parkL)parkL.intensity=110*nightK+fwFlash*240;fwFlash=Math.max(0,fwFlash-dt*3);
  if(laserG&&laserG.visible){for(const m of lasers){const{i,k}=m.userData;m.rotation.x=Math.sin(wClock*.6+i*.9+k*2)*.85;m.rotation.z=Math.cos(wClock*.45+i*1.3+k)*.85;m.material.opacity=((Math.floor(wClock*1.5+i)%3)===0?.12:.7)*nightK}
   parkL.color.setHSL((wClock*.08)%1,.9,.55)}
  sndUpdate(dt)}
 else if(ac&&masterG)masterG.gain.setTargetAtTime(0,ac.currentTime,.05);
 if(stars){stars.position.set(car.x,0,car.z)}
 {const c='km/h · '+clockStr();if(c!==clkS){clkS=c;$('clk').textContent=c}}}
function applyOpt2(){for(const b of $('oTime').children)b.classList.toggle('on',b.dataset.v===todMode);$('oVol').value=opt.vol;$('oTalk').checked=opt.talk;saveOpt()}
function buildWorld(){
 buildGlow();buildLights();buildFireworks();spawnPeople();
 ZN.temple={...tempF.P(0,0,-10),R:95};if(schoolF)ZN.school={...schoolF.P(0,0,-20),R:80};
 $('oTime').onclick=e=>{const v=e.target.dataset.v;if(v)setTimeMode(v)};
 $('oVol').oninput=e=>{opt.vol=+e.target.value;saveOpt()};$('oTalk').onchange=e=>{opt.talk=e.target.checked;saveOpt()};
 todMode=opt.time||'auto';tod=TIMES[todMode]!=null?TIMES[todMode]:10;applyTime();applyOpt2();worldReady=true}

/* ---------- boot ---------- */
async function boot(){
 try{await Promise.race([Promise.all([document.fonts.load("800 40px 'Baloo Tamma 2'",'ಬೈಲೂರು'),document.fonts.load("800 40px 'Baloo Tamma 2'",'Bailur')]),new Promise(r=>setTimeout(r,2500))])}catch{}
 /* signs drawn before the font arrived are fine with the fallback face */
 await loadModels();parked();flush();buildWorld();instances(palmGeo,palms,.25);instances(crownGeo,trees,.35);instances(forestGeo,jungle,.3,false);instances(bushGeo,bushes,0,false);instances(tuftGeo,tufts,0,false);
 try{await loadCar()}catch(e){console.error(e);part(carBody,1.9,.7,4.3,0,.7,0,'#8a0a16');wheels(carBody,[[-.85,1.4],[.85,1.4],[-.85,-1.4],[.85,-1.4]],.36,.28)}
 const s=store.get();if(s.mi>0&&s.mi<MIS.length){mi=s.mi;score=s.score||0}
 spawn();setMission();moveTraffic(0);
 if(s.best&&$('modeLbl'))$('modeLbl').title=`Your best: ${s.best} points`;
 try{await buildDriver()}catch(e){console.error('driver',e)}
 $('go').disabled=false;$('go').textContent=mi?'Continue':'Play Bailur';const lw=$('mmLoadWrap'),lt=$('mmLoadTxt');if(lw)lw.classList.add('ready');if(lt)lt.textContent='Village ready · Tap Play';$('again').hidden=!mi;initMode();
 window.__cine={sun,sky,sunSet(x,y,z,R){const qx=Math.round(x/4)*4,qz=Math.round(z/4)*4,qy=Math.round(y/4)*4;sun.position.set(qx+sunX,qy+sunY,qz+30);sun.target.position.set(qx,qy,qz);const c=sun.shadow.camera;if(c.right!==R){Object.assign(c,{left:-R,right:R,top:R,bottom:-R});c.updateProjectionMatrix()}},camera,renderer,scene,car,traffic,PPL,along,atX,main,H,HILL,get tempF(){return tempF},tick(dt){running=true;try{moveTraffic(dt);worldStep(dt)}finally{running=false}},vis:visuals,setTime:setTimeMode,fw:fwBurst,get nightK(){return nightK},setTod(h){todMode='day';tod=h;applyTime()},get wClock(){return wClock},shadow:()=>renderer.shadowMap};window.__bailur2={get nclips(){return Object.keys(CLIPBUF).length},get voicing(){return !!curVoice},playVoice,VK,ZV,fwBurst,fw,hornOn,hornOff,speakLine,CHAT,get lastSayT(){return lastSayT},get tod(){return tod},get nightK(){return nightK},PPL,setTimeMode,get ac(){return ac},audio,opt,tempF:()=>tempF,schoolF:()=>schoolF};
 window.__bailur={setMode,get freeMode(){return freeMode},get jy(){return jy},getOut,getIn,get onFoot(){return onFoot},get kv(){return kv},getLion:()=>LION,carBody,hill,H,car,MIS,rects,circles,pushOut,keys,step,get mi(){return mi},setMi(n){mi=n;setMission()},get score(){return score},get mg(){return mgGot},set nk(v){nightK=v},roadDist,spawn,routeTo};
 frame();
}
boot();


/* =====================================================================
   BAILUR DRIVE v16 - CLICK-ONLY NPC VOICE (TEXT MESSAGE PANEL HIDDEN)
   ===================================================================== */
(() => {
  if (typeof THREE === 'undefined' || typeof scene === 'undefined' || typeof camera === 'undefined') return;

  const DIALOGUE_DATA = {
    mariyamma_temple: {
      id: 'mariyamma_temple',
      title: 'Sri Mariyamma Temple',
      npcName: 'Temple Priest · Mariyamma',
      lines: [
        'Namaskara! Welcome to Sri Mariyamma Temple. Please leave your footwear outside before entering.',
        'Goddess Mariyamma is worshipped here as the protector of Bailur, bringing peace, rain, and blessings every Jatre.'
      ]
    },
    mahalingeshwara_temple: {
      id: 'mahalingeshwara_temple',
      title: 'Sri Mahalingeshwara Temple',
      npcName: 'Temple Elder · Mahalingeshwara',
      lines: [
        'Namaskara! Welcome to Sri Mahalingeshwara Temple. It is good to see you here.',
        'This is one of the oldest Shiva shrines around Bailur and Karkala, especially lively during Shivaratri.'
      ]
    },
    parushram_park: {
      id: 'parushram_park',
      title: 'Parashurama Theme Park',
      npcName: 'Park Guide · Bailur',
      lines: [
        'Hey! Welcome to Parashurama Theme Park. Enjoying the view?',
        'Dedicated to Parashurama and coastal Karnataka heritage, with great evening breezes overlooking Karkala.'
      ]
    }
  };

  const NPC_VOICE_PROFILES = {
    mariyamma_temple: { lang: 'en-IN', pitch: 0.86, rate: 0.92 },
    mahalingeshwara_temple: { lang: 'en-IN', pitch: 0.74, rate: 0.88 },
    parushram_park: { lang: 'en-IN', pitch: 1.08, rate: 1.02 }
  };

  const npcVoice = (() => {
    let currentZoneId = '';

    function pickVoice() {
      if (!('speechSynthesis' in window)) return null;
      const list = window.speechSynthesis.getVoices() || [];
      if (!list.length) return null;
      return (
        list.find(v => /en[-_]IN/i.test(v.lang)) ||
        list.find(v => /^kn/i.test(v.lang)) ||
        list.find(v => /^en/i.test(v.lang)) ||
        list[0]
      );
    }

    function chime(zoneId) {
      if (typeof ac === 'undefined' || !ac || typeof masterG === 'undefined' || !masterG) return;
      if (typeof sound !== 'undefined' && !sound) return;
      const freqMap = { mariyamma_temple: 528, mahalingeshwara_temple: 440, parushram_park: 659 };
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'sine';
      o.frequency.setValueAtTime(freqMap[zoneId] || 528, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.connect(g).connect(masterG);
      o.start(t); o.stop(t + 0.3);
    }

    function stop() {
      currentZoneId = '';
      if (!('speechSynthesis' in window)) return;
      try { window.speechSynthesis.cancel(); } catch {}
    }

    function speak(text, zoneId = 'mariyamma_temple') {
      stop();
      if (!text) return;
      if (typeof sound !== 'undefined' && !sound) return;
      if (typeof opt !== 'undefined' && opt && opt.vol === 0) return;
      currentZoneId = zoneId;
      chime(zoneId);
      if (!('speechSynthesis' in window)) return;
      const p = NPC_VOICE_PROFILES[zoneId] || { lang: 'en-IN', pitch: 0.95, rate: 0.95 };
      const vol = typeof opt !== 'undefined' && opt ? Math.max(0.2, Math.min(1, opt.vol / 100)) : 0.9;
      const run = () => {
        try {
          const u = new SpeechSynthesisUtterance(text);
          const v = pickVoice();
          if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = p.lang; }
          u.pitch = p.pitch; u.rate = p.rate; u.volume = vol;
          window.speechSynthesis.speak(u);
        } catch {}
      };
      const voices = window.speechSynthesis.getVoices() || [];
      if (voices.length) run();
      else {
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.onvoiceschanged = null;
          if (currentZoneId === zoneId) run();
        };
        setTimeout(() => { if (currentZoneId === zoneId) run(); }, 150);
      }
    }

    return { speak, stop };
  })();

  // Hide any legacy text-message dialogue UI and talk prompt
  const box = document.getElementById('dlgBox');
  if (box) box.classList.add('hidden');
  const talkTip = document.getElementById('talkTip');
  if (talkTip) talkTip.classList.add('hidden');

  function createNpcActor(colorTop, zoneId) {
    const g = new THREE.Group();
    g.userData.zoneId = zoneId;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 1.15, 10),
      new THREE.MeshStandardMaterial({ color: colorTop, roughness: 0.75 })
    );
    body.position.y = 0.65;
    body.castShadow = true;
    body.userData.zoneId = zoneId;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xdba37a, roughness: 0.7 })
    );
    head.position.y = 1.42;
    head.castShadow = true;
    head.userData.zoneId = zoneId;
    g.add(body, head);
    scene.add(g);
    return g;
  }

  class ClickNpcZone {
    constructor(cfg) {
      this.id = cfg.id;
      this.dialogueId = cfg.dialogueId;
      this.x = cfg.x;
      this.z = cfg.z;
      this.radius = cfg.radius || 8.5;
      this.isTemple = !!cfg.isTemple;
      this.shoesRemoved = false;
      this.lineIndex = 0;

      const y = (typeof H === 'function' ? H(this.x, this.z) : 0) + 0.14;
      const group = new THREE.Group();
      group.position.set(this.x, y, this.z);

      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(this.radius - 0.55, this.radius, 48).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: cfg.color || 0xf6c21c,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      group.add(outerRing);
      scene.add(group);
      this.outerRing = outerRing;

      this.npc = createNpcActor(cfg.npcColor || 0xf59e0b, this.dialogueId);
      this.npc.position.set(this.x + 2.8, (typeof H === 'function' ? H(this.x + 2.8, this.z + 2.4) : 0), this.z + 2.4);
    }

    update(nowSec, playerPos) {
      const pulse = 1 + Math.sin(nowSec * 3.2) * 0.04;
      this.outerRing.scale.set(pulse, 1, pulse);
      const baseY = (typeof H === 'function' ? H(this.npc.position.x, this.npc.position.z) : 0);
      this.npc.position.y = baseY;
      this.npc.lookAt(playerPos.x, baseY + 0.65, playerPos.z);

      const d = Math.hypot(playerPos.x - this.x, playerPos.z - this.z);
      if (this.isTemple && d < 22 && !this.shoesRemoved && typeof toast === 'function') {
        this.shoesRemoved = true;
        toast('Footwear left at entrance', 2.2);
      } else if (this.isTemple && d > 36) {
        this.shoesRemoved = false;
      }
      // Auto-speak when entering the glowing trigger ring (10s cooldown)
      const nowMs = performance.now();
      if (!this.lastAutoMs) this.lastAutoMs = -1e9;
      if (d <= this.radius && (nowMs - this.lastAutoMs) > 10000 && typeof running !== 'undefined' && running) {
        this.lastAutoMs = nowMs;
        this.speakNext();
      }
    }

    speakNext() {
      const conv = DIALOGUE_DATA[this.dialogueId];
      if (!conv || !conv.lines || !conv.lines.length) return;
      const line = conv.lines[this.lineIndex % conv.lines.length];
      this.lineIndex++;
      if (typeof audio === 'function') audio();
      npcVoice.speak(line, this.dialogueId);
      if (typeof toast === 'function') toast(conv.npcName + ' (voice)', 1.8);
    }
  }

  const mPos = (typeof tempF !== 'undefined' && tempF) ? tempF.P(0, 0, 2.2) : { x: -74, z: -26 };
  const zones = [
    new ClickNpcZone({
      id: 'mariyamma',
      dialogueId: 'mariyamma_temple',
      x: mPos.x,
      z: mPos.z,
      radius: 8.5,
      color: 0xf6c21c,
      npcColor: 0xe67e22,
      isTemple: true
    }),
    new ClickNpcZone({
      id: 'mahalingeshwara',
      dialogueId: 'mahalingeshwara_temple',
      x: -80,
      z: -206,
      radius: 9.0,
      color: 0xff9f1c,
      npcColor: 0xd97706,
      isTemple: true
    }),
    new ClickNpcZone({
      id: 'parushram_park',
      dialogueId: 'parushram_park',
      x: (typeof HILL !== 'undefined' ? HILL.x : -245),
      z: (typeof HILL !== 'undefined' ? HILL.z + 42 : -288),
      radius: 10.5,
      color: 0x34d399,
      npcColor: 0x0ea5e9,
      isTemple: false
    })
  ];

  // Raycast ONLY when user clicks on an NPC character mesh
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const viewCanvas = document.getElementById('view');
  if (viewCanvas) {
    viewCanvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const rect = viewCanvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const targets = zones.map(z => z.npc);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length) {
        const hitZoneId = hits[0].object.userData && hits[0].object.userData.zoneId;
        const zone = zones.find(z => z.dialogueId === hitZoneId);
        if (zone) zone.speakNext();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') npcVoice.stop();
  });

  // Mariyamma Temple MP3 song (Sarva Mangala Mangalye) with smooth distance fade
  let mariAudio = null;
  let mariCurVol = 0;
  function updateMariyammaSong(level) {
    if (typeof sound !== 'undefined' && !sound) level = 0;
    if (typeof running !== 'undefined' && !running) level = 0;
    const masterScale = (typeof opt !== 'undefined' && opt && typeof opt.vol === 'number') ? (opt.vol / 100) : 0.85;
    const target = Math.max(0, Math.min(1, level * 0.82 * masterScale));
    if (!mariAudio && target > 0.01) {
      mariAudio = new Audio('assets/audio/mariyamma_song.mp3');
      mariAudio.loop = true;
      mariAudio.preload = 'auto';
      mariAudio.volume = 0;
    }
    if (!mariAudio) return;
    // Smooth fade in when entering, smooth fade down when leaving
    const step = target > mariCurVol ? 0.045 : 0.03;
    if (Math.abs(target - mariCurVol) <= step) mariCurVol = target;
    else mariCurVol += Math.sign(target - mariCurVol) * step;
    mariAudio.volume = Math.max(0, Math.min(1, mariCurVol));
    if (mariCurVol > 0.005) {
      if (mariAudio.paused) mariAudio.play().catch(() => {});
    } else if (!mariAudio.paused) {
      mariAudio.pause();
    }
  }

  // Mahalingeshwara Temple MP3 song (Om Namah Shivay) with smooth distance fade
  let mahaAudio = null;
  let mahaCurVol = 0;
  function updateTempleMusic(level) {
    if (typeof sound !== 'undefined' && !sound) level = 0;
    if (typeof running !== 'undefined' && !running) level = 0;
    const masterScale = (typeof opt !== 'undefined' && opt && typeof opt.vol === 'number') ? (opt.vol / 100) : 0.85;
    const target = Math.max(0, Math.min(1, level * 0.82 * masterScale));
    if (!mahaAudio && target > 0.01) {
      mahaAudio = new Audio('assets/audio/mahalingeshwara_song.mp3');
      mahaAudio.loop = true;
      mahaAudio.preload = 'auto';
      mahaAudio.volume = 0;
    }
    if (!mahaAudio) return;
    // Smooth fade in when entering, smooth fade down to 0 and pause when leaving
    const step = target > mahaCurVol ? 0.045 : 0.03;
    if (Math.abs(target - mahaCurVol) <= step) mahaCurVol = target;
    else mahaCurVol += Math.sign(target - mahaCurVol) * step;
    mahaAudio.volume = Math.max(0, Math.min(1, mahaCurVol));
    if (mahaCurVol > 0.005) {
      if (mahaAudio.paused) mahaAudio.play().catch(() => {});
    } else if (!mahaAudio.paused) {
      mahaAudio.pause();
    }
  }

  setInterval(() => {
    if (typeof car === 'undefined') return;
    const nowSec = performance.now() / 1000;
    const playerPos = { x: car.x, z: car.z };
    let mariFade = 0;
    let mahaFade = 0;
    let parkFade = 0;
    for (const z of zones) {
      z.update(nowSec, playerPos);
      const d = Math.hypot(playerPos.x - z.x, playerPos.z - z.z);
      if (z.id === 'mariyamma' && d < 65) {
        mariFade = Math.max(0, Math.min(1, (65 - d) / 50));
      } else if (z.id === 'mahalingeshwara' && d < 65) {
        mahaFade = Math.max(0, Math.min(1, (65 - d) / 50));
      } else if (z.id === 'parushram_park' && d < 70) {
        parkFade = Math.max(0, Math.min(1, (70 - d) / 55));
      }
    }
  // Parushram Theme Park MP3 song with smooth distance fade-in and fade-off
  let parkAudio = null;
  let parkCurVol = 0;
  function updateParkSong(level) {
    if (typeof sound !== 'undefined' && !sound) level = 0;
    if (typeof running !== 'undefined' && !running) level = 0;
    const masterScale = (typeof opt !== 'undefined' && opt && typeof opt.vol === 'number') ? (opt.vol / 100) : 0.85;
    const target = Math.max(0, Math.min(1, level * 0.82 * masterScale));
    if (!parkAudio && target > 0.01) {
      parkAudio = new Audio('assets/audio/parushram_park_song.mp3');
      parkAudio.loop = true;
      parkAudio.preload = 'auto';
      parkAudio.volume = 0;
    }
    if (!parkAudio) return;
    const step = target > parkCurVol ? 0.045 : 0.03;
    if (Math.abs(target - parkCurVol) <= step) parkCurVol = target;
    else parkCurVol += Math.sign(target - parkCurVol) * step;
    parkAudio.volume = Math.max(0, Math.min(1, parkCurVol));
    if (parkCurVol > 0.005) {
      if (parkAudio.paused) parkAudio.play().catch(() => {});
    } else if (!parkAudio.paused) {
      parkAudio.pause();
    }
  }

    // Exclusive proximity winner with smooth fade-out on non-winning zones
    const best = Math.max(mariFade, mahaFade, parkFade);
    const effMari = (mariFade === best && best > 0) ? mariFade : 0;
    const effMaha = (mahaFade === best && best > 0 && mariFade !== best) ? mahaFade : 0;
    const effPark = (parkFade === best && best > 0 && mariFade !== best && mahaFade !== best) ? parkFade : 0;
    updateMariyammaSong(effMari);
    updateTempleMusic(effMaha);
    updateParkSong(effPark);
  }, 150);
})();


(() => {
  const hideUi = () => {
    for (const id of ['dlgBox', 'dlgReplies', 'dlgLang', 'talkTip']) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.add('hidden');
        el.style.display = 'none';
        el.style.visibility = 'hidden';
      }
    }
  };
  hideUi();
  setInterval(hideUi, 500);
})();
