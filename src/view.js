// Scène 3D : deux guerriers face à face sur un pont en ruine, vue de derrière le tien.
import {Scene,WebGLRenderer,PerspectiveCamera,Color,Fog,Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,CylinderGeometry,SphereGeometry,BoxGeometry,PlaneGeometry,ConeGeometry,TorusGeometry,LatheGeometry,
  Vector2,Vector3,Quaternion,DirectionalLight,HemisphereLight,PointLight,CanvasTexture,RepeatWrapping,SRGBColorSpace,BackSide,DoubleSide,PMREMGenerator,PCFShadowMap,ACESFilmicToneMapping,Points,BufferGeometry,BufferAttribute,PointsMaterial,AdditiveBlending,Shape,ExtrudeGeometry} from 'three';
const V=(x,y,z)=>new Vector3(x,y,z),UP=V(0,1,0),lerp=(a,b,t)=>a+(b-a)*t;
let seed=11;const rnd=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296);
function tex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;if(rep){t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(...rep)}t.anisotropy=4;return t}

// ---------- guerrier ----------
// repère du personnage : il regarde vers +z, sa gauche est vers +x
class Rig{
  constructor(col,env){
    this.root=new Group();this.body=new Group();this.root.add(this.body);
    const m=(c,me,r)=>{const x=new MeshStandardMaterial({color:c,metalness:me,roughness:r});x.envMapIntensity=1.1;return x};
    this.steel=m('#8d97a3',.92,.34);this.dark=m('#2b323d',.75,.5);this.leather=m('#3a2a20',.05,.85);this.cloth=m(col,.0,.8);this.cloth.side=DoubleSide;this.capeM=new MeshStandardMaterial({side:DoubleSide,roughness:.82,map:tex(256,384,(c,w,h)=>{c.fillStyle=col;c.fillRect(0,0,w,h);for(let i=0;i<7;i++){const x=i*w/6.2,g=c.createLinearGradient(x-22,0,x+22,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(0,0,0,.3)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-22,0,44,h)}c.strokeStyle='#e9cf94';c.lineWidth=9;c.strokeRect(11,-20,w-22,h+8);c.fillStyle='#e9cf94';c.translate(w/2,h*.5);for(const s of [1,-1]){c.save();c.scale(s,1);c.beginPath();c.moveTo(0,-62);c.lineTo(46,-34);c.lineTo(40,26);c.lineTo(0,66);c.lineTo(0,48);c.lineTo(27,18);c.lineTo(31,-26);c.lineTo(0,-45);c.fill();c.restore()}c.fillRect(-4,-30,8,62);c.fillRect(-16,-14,32,8)})});this.gold=m('#b98a3c',.9,.38);
    this.blade=m('#f3f6f8',.8,.24);this.blade.emissive=new Color('#000');
    const add=(p,g,mat,x=0,y=0,z=0,s)=>{const o=new Mesh(g,mat);o.position.set(x,y,z);if(s)o.scale.set(...s);o.castShadow=true;p.add(o);return o};
    const bone=(r1,r2,mat)=>{const o=add(this.body,new CylinderGeometry(r1,r2,1,10),mat);return o};
    // jambes
    this.legs=[1,-1].map(s=>({s,th:bone(.105,.08,this.dark),sh:bone(.085,.06,this.steel),kn:add(this.body,new SphereGeometry(.085,12,8),this.steel),ft:add(this.body,new BoxGeometry(.13,.09,.3),this.steel)}));
    this.arms=[1,-1].map(s=>({s,up:bone(.07,.06,this.dark),fo:bone(.075,.052,this.steel),el:add(this.body,new SphereGeometry(.07,12,8),this.steel),ha:add(this.body,new SphereGeometry(.062,10,8),this.leather)}));
    // bassin et tassettes
    this.hips=new Group();this.body.add(this.hips);
    add(this.hips,new CylinderGeometry(.17,.2,.2,12),this.dark,0,0,0,[1,1,.75]);add(this.hips,new TorusGeometry(.165,.028,8,20),this.gold,0,.09,0,[1,.78,1]).rotation.x=Math.PI/2;
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.39,p=add(this.hips,new BoxGeometry(.13,.26,.025),i%2?this.steel:this.cloth,Math.sin(a)*.2,-.14,Math.cos(a)*.16);p.rotation.set(-.22*Math.cos(a),a,0,'YXZ')}
    // torse
    this.torso=new Group();this.body.add(this.torso);
    const prof=[[.15,0],[.165,.08],[.2,.2],[.225,.34],[.2,.45],[.1,.52],[.07,.54]].map(p=>new Vector2(...p));
    add(this.torso,new LatheGeometry(prof,18),this.steel,0,0,0,[1,1,.74]);
    add(this.torso,new BoxGeometry(.035,.34,.03),this.gold,0,.24,.155).rotation.x=-.1;
    add(this.torso,new TorusGeometry(.1,.03,8,18),this.dark,0,.5,0).rotation.x=Math.PI/2;
    for(const s of [1,-1]){const p=new Group();p.position.set(.235*s,.42,0);p.rotation.z=-.35*s;this.torso.add(p);for(let i=0;i<3;i++)add(p,new SphereGeometry(.125-i*.012,14,8,0,Math.PI*2,0,Math.PI/2),i?this.steel:this.steel,.035*i*s,-.05*i,0,[1.05,.85,1.05]);add(p,new TorusGeometry(.12,.012,6,18),this.gold,.07*s,-.1,0).rotation.x=Math.PI/2}
    // heaume
    this.head=new Group();this.head.position.set(0,.56,0);this.torso.add(this.head);
    const hp=[[.085,0],[.108,.06],[.118,.16],[.105,.25],[.062,.31],[0,.335]].map(p=>new Vector2(...p));
    add(this.head,new LatheGeometry(hp,18),this.steel,0,0,0,[1,1,1.12]);add(this.head,new BoxGeometry(.19,.022,.05),this.glow=new MeshBasicMaterial({color:col}),0,.185,.105);
    add(this.head,new BoxGeometry(.022,.3,.03),this.gold,0,.15,.125);add(this.head,new ConeGeometry(.09,.13,4,1),this.steel,0,.09,.1,[1,1,.7]).rotation.set(Math.PI,Math.PI/4,0,'XYZ');
    for(let i=0;i<7;i++)add(this.head,new BoxGeometry(.035,.17-i*.012,.075),this.cloth,0,.34-i*.018-(i*i)*.004,.07-i*.055).rotation.x=-.25*i;
    // cape
    this.cg=new PlaneGeometry(.62,1.02,8,10);this.cg.translate(0,-.51,0);this.cape=new Mesh(this.cg,this.capeM);this.cape.castShadow=true;this.cape.position.set(0,.45,-.17);this.torso.add(this.cape);this.cb=this.cg.attributes.position.array.slice();this.sway=0;
    // épée
    this.sword=new Group();this.body.add(this.sword);
    const sh=new Shape();sh.moveTo(-.034,0);sh.lineTo(-.024,.98);sh.lineTo(0,1.1);sh.lineTo(.024,.98);sh.lineTo(.034,0);
    const bg=new ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1});bg.translate(0,.1,-.006);add(this.sword,bg,this.blade);
    add(this.sword,new BoxGeometry(.3,.036,.045),this.gold,0,.09,0);add(this.sword,new CylinderGeometry(.018,.02,.24,8),this.leather,0,-.03,0);add(this.sword,new SphereGeometry(.034,10,8),this.gold,0,-.16,0);
    // traînée de lame
    this.tn=14;const g=this.tg=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(this.tn*6),3));g.setAttribute('color',new BufferAttribute(new Float32Array(this.tn*6),3));
    const ix=[];for(let i=0;i<this.tn-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
    this.trail=new Mesh(g,new MeshBasicMaterial({vertexColors:true,transparent:true,blending:AdditiveBlending,side:DoubleSide,depthWrite:false}));this.trail.frustumCulled=false;this.th=[];
    this.p=null;this.flash=0;
  }
  place(o,a,b){o.position.copy(a).add(b).multiplyScalar(.5);const d=b.clone().sub(a),l=d.length()||.001;o.scale.y=l;o.quaternion.setFromUnitVectors(UP,d.divideScalar(l))}
  ik(a,t,l1,l2,pole){const d=t.clone().sub(a);let l=d.length();const mx=l1+l2-.004;if(l>mx){d.multiplyScalar(mx/l);l=mx}const n=d.clone().normalize(),x=(l1*l1+l*l-l2*l2)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize();return[a.clone().add(n.multiplyScalar(x)).add(p.multiplyScalar(h)),a.clone().add(d)]}
  update(f,dt,time){
    const [tp,tau]=target(f);if(!this.p)this.p={...tp};const p=this.p,m=1-Math.exp(-dt/tau);for(const k in tp)p[k]=lerp(p[k],tp[k],m);
    const br=f.s==='idle'?Math.sin(time/520+(this.off||0))*.012:0;
    this.body.position.set(p.x,-p.cr+br*.5,p.z);this.body.rotation.set(p.pitch,0,p.roll);
    const hip=V(0,.93,0);this.hips.position.copy(hip);this.hips.rotation.y=p.yaw*.45;
    this.torso.position.set(0,1.02+br,0);this.torso.rotation.set(p.lean,p.yaw,p.tilt,'YXZ');this.head.rotation.set(-p.lean*.6+p.nod,-p.yaw*.75,0);
    this.torso.updateMatrix();
    for(const L of this.legs){const s=L.s,a=V(.1*s,.9,0),t=V((.17+p.wide)*s,.1+p.cr,s>0?.26+p.fz:-.24-p.fz*.4);t.x-=0;const [k,e]=this.ik(a,t,.43,.45,V(.12*s,0,1));this.place(L.th,k,a);this.place(L.sh,e,k);L.kn.position.copy(k);L.ft.position.set(e.x,e.y-.04,e.z+.07);L.ft.rotation.y=.25*s}
    const h=V(p.hx,p.hy+br,p.hz),d=V(p.dx,p.dy,p.dz).normalize();
    this.sword.position.copy(h);this.sword.quaternion.setFromUnitVectors(UP,d);
    for(const A of this.arms){const s=A.s,a=V(.235*s,.4,0).applyMatrix4(this.torso.matrix);let t;if(s<0)t=h.clone();else t=f.c===1||p.off>.5?V(p.ox,p.oy,p.oz):h.clone().sub(d.clone().multiplyScalar(.11));
      const [e,w]=this.ik(a,t,.31,.3,V(.5*s,-1,-.35));this.place(A.up,e,a);this.place(A.fo,w,e);A.el.position.copy(e);A.ha.position.copy(w)}
    // cape
    this.sway=lerp(this.sway,(p.yaw-(this.py||0))*-9,.12);this.py=p.yaw;const q=this.cg.attributes.position;
    for(let i=0;i<q.count;i++){const x=this.cb[i*3],y=this.cb[i*3+1],k=-y/1.02;q.setXYZ(i,x*(.72+k*.5)+this.sway*k*k*.3,y+k*k*.05,-k*(.12+Math.max(0,p.lean)*.55)-Math.sin(time/310+k*4+x*5)*.05*k-Math.abs(x)*-.12-Math.abs(this.sway)*k*.12)}q.needsUpdate=true;this.cg.computeVertexNormals();
    // éclats
    this.flash=Math.max(0,this.flash-dt/110);const red=f.s==='atk'&&f.k==='red',hv=f.s==='atk'&&f.k==='heavy';
    this.blade.emissive.set(red?'#ff2411':hv?'#ff8a1e':f.s==='atk'&&f.k==='pun'?'#ffd34d':f.chain>0&&f.s!=='atk'?'#8a1208':'#000');this.blade.emissiveIntensity=red?2.2+Math.sin(time/45)*.8:hv?.75:.7;
    for(const x of [this.steel,this.dark]){x.emissive.set('#ff5a3a');x.emissiveIntensity=this.flash*.9}
    this.root.updateMatrixWorld(true);
    const tip=V(0,1.18,0).applyMatrix4(this.sword.matrixWorld),mid=V(0,.45,0).applyMatrix4(this.sword.matrixWorld);this.tip=tip;this.th.unshift([tip,mid]);if(this.th.length>this.tn)this.th.length=this.tn;
    const on=f.k!=='gb'&&(f.s==='atk'&&f.dur-f.t<130||f.s==='rec'&&f.t<170);this.ta=lerp(this.ta||0,on?1:0,on?.6:.2);
    const P=this.tg.attributes.position,C=this.tg.attributes.color,c=f.k==='red'?[1,.2,.1]:f.k==='heavy'?[1,.62,.25]:[.75,.82,.95];
    for(let i=0;i<this.tn;i++){const [a,b]=this.th[Math.min(i,this.th.length-1)],k=this.ta*Math.pow(1-i/(this.tn-1),1.3)*.7;P.setXYZ(i*2,a.x,a.y,a.z);P.setXYZ(i*2+1,b.x,b.y,b.z);C.setXYZ(i*2,c[0]*k,c[1]*k,c[2]*k);C.setXYZ(i*2+1,c[0]*k*.15,c[1]*k*.15,c[2]*k*.15)}P.needsUpdate=C.needsUpdate=true;
  }
}
const B={x:0,z:0,cr:.05,pitch:0,roll:0,lean:.08,yaw:0,tilt:0,nod:0,wide:0,fz:0,off:0,ox:.42,oy:1.02,oz:.22};
const mk=(h,d,o)=>({...B,hx:h[0],hy:h[1],hz:h[2],dx:d[0],dy:d[1],dz:d[2],...o});
const G=[mk([-.2,1.6,.36],[.9,.42,.22],{yaw:-.12}),mk([.3,1.14,.38],[.32,1,.12],{yaw:.32}),mk([-.36,1.14,.38],[-.32,1,.12],{yaw:-.42})];
const DU=mk([-.24,1.06,.44],[.12,.28,1],{yaw:-.6,cr:.1,wide:.03,ox:.4,oy:1.2,oz:-.22});
const WI=[mk([-.06,1.86,-.06],[.05,.42,-1],{lean:-.16,yaw:-.1}),mk([.44,1.42,.0],[.75,.42,-.6],{yaw:.8,tilt:-.06}),mk([-.5,1.42,-.08],[-.75,.42,-.6],{yaw:-.95,tilt:.06})];
const ST=[mk([-.02,1.2,.72],[0,.05,1],{lean:.34,z:.5,cr:.14,fz:.16}),mk([.02,1.3,.7],[.06,.02,1],{lean:.22,yaw:.05,z:.5,cr:.12,fz:.16}),mk([-.02,1.3,.7],[-.06,.02,1],{lean:.22,yaw:-.05,z:.5,cr:.12,fz:.16})];
const EN=[mk([0,.86,.58],[0,-.62,1],{lean:.48,z:.45,cr:.2,fz:.16}),mk([-.46,1.08,.4],[-1,-.12,.35],{yaw:-.75,lean:.26,z:.45,cr:.14,fz:.14}),mk([.4,1.08,.42],[1,-.12,.35],{yaw:.7,lean:.26,z:.45,cr:.14,fz:.14})];
const GW=mk([-.42,1.0,-.12],[-.4,.7,-.6],{yaw:-.5,off:1,ox:.2,oy:1.35,oz:.1,lean:-.05,cr:.12}),GH=mk([-.42,1.0,-.1],[-.4,.7,-.6],{yaw:-.7,off:1,ox:.12,oy:1.38,oz:.6,lean:.32,z:.85,cr:.12,fz:.2});
const SN=mk([-.42,.82,.2],[-.45,-.75,.4],{lean:.42,nod:.35,z:-.18,cr:.12,off:1,ox:.34,oy:.86,oz:.22}),HT=mk([-.4,1.1,.1],[-.6,.5,.4],{lean:-.32,yaw:.3,z:-.32,nod:-.2,off:1,ox:.5,oy:1.1,oz:0});
const PR=[mk([-.2,1.72,.5],[1,.3,.25],{lean:-.02}),mk([.42,1.3,.5],[.1,1,.5],{yaw:.5}),mk([-.46,1.3,.5],[-.1,1,.5],{yaw:-.6})];
const WN=mk([-.3,1.86,.1],[-.12,1,.1],{lean:-.1,cr:0,off:1,ox:.4,oy:.95,oz:.05}),KN=mk([-.4,.75,.2],[-.6,-.6,.4],{lean:.5,cr:.42,nod:.4,off:1,ox:.35,oy:.7,oz:.2}),DD=mk([-.5,.7,.1],[-.9,-.3,.1],{lean:-.1,cr:.72,pitch:-1.42,z:-.35,off:1,ox:.55,oy:.8,oz:.05});
function target(f){const left=f.dur-f.t;
  if(f.s==='atk'){if(f.k==='gb')return left<120?[GH,34]:[GW,110];if(left<115)return[ST[f.d],32];const w={...WI[f.d]},b=f.k==='heavy'||f.k==='red'?1:0;if(b){w.cr+=.1;w.yaw*=1.25;w.lean-=.06;w.hz-=.08}return[w,b?150:125]}
  if(f.s==='rec'&&f.t<300&&f.k)return f.k==='gb'?[GH,60]:[EN[f.d],48];
  if(f.s==='stun')return f.t<190?[HT,38]:[SN,110];if(f.s==='parry')return[PR[f.d],24];
  if(f.s==='dodge'){const s=f.dd,k=f.t<430?1:.25;return[{...DU,x:-s*.85*k,roll:s*.3*k,cr:.24*k+.05},75]}
  if(f.s==='win')return[WN,260];if(f.s==='dead')return f.t<520?[KN,130]:[DD,170];
  if(f.arm>=0){const w={...WI[f.arm]};w.lean+=.06;w.off=0;return[w,70]}
  return[f.c===1?DU:G[f.g],80]}

// ---------- décor ----------
export default function makeView(canvas){
  const R=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.toneMapping=ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=PCFShadowMap;
  const S=new Scene();S.fog=new Fog('#a08a7c',9,46);
  const sky=tex(32,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);[[0,'#1f2c40'],[.3,'#4c5a72'],[.43,'#a58878'],[.5,'#f0bd84'],[.53,'#8d7468'],[1,'#2c2a30']].forEach(s=>g.addColorStop(...s));c.fillStyle=g;c.fillRect(0,0,w,h)});
  const dome=new Mesh(new SphereGeometry(70,24,24),new MeshBasicMaterial({map:sky,side:BackSide,fog:false}));S.add(dome);
  const es=new Scene();es.add(new Mesh(new SphereGeometry(20,16,16),new MeshBasicMaterial({map:sky,side:BackSide})));const el=new Mesh(new SphereGeometry(4,12,12),new MeshBasicMaterial({color:'#ffdca8'}));el.material.color.multiplyScalar(6);el.position.set(5,5,-14);es.add(el);const el2=new Mesh(new BoxGeometry(10,5,.5),new MeshBasicMaterial({color:'#8fb0d8'}));el2.material.color.multiplyScalar(2);el2.position.set(-6,9,12);es.add(el2);
  const pm=new PMREMGenerator(R);S.environment=pm.fromScene(es,.03).texture;S.environmentIntensity=.75;
  S.add(new HemisphereLight('#9fb4d6','#54443a',.9));
  const sun=new DirectionalLight('#ffc98f',3.4);sun.position.set(4.2,5.2,-6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:18});sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;S.add(sun);
  const fill=new DirectionalLight('#a9c2ea',1.5);fill.position.set(-3,4,7);S.add(fill);
  const spark=new PointLight('#ffd49a',0,6);S.add(spark);
  const disc=new Mesh(new SphereGeometry(3.6,24,16),new MeshBasicMaterial({color:'#ffe6b8',fog:false}));disc.position.set(12,8.5,-60);S.add(disc);
  // pont
  const slab=tex(512,512,(c,w,h)=>{c.fillStyle='#5a5a5e';c.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<4;x++){const l=74+rnd()*34|0;c.fillStyle=`rgb(${l+6},${l+2},${l})`;c.fillRect(x*160+(y%2)*80+4,y*128+4,152,120)}for(let i=0;i<5000;i++){c.fillStyle=`rgba(${rnd()<.5?'20,20,24':'190,180,165'},${rnd()*.14})`;c.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*3)}},[3,14]);
  const stone=new MeshStandardMaterial({color:'#7b767a',roughness:.95});
  const fl=new Mesh(new BoxGeometry(6.4,.6,40),new MeshStandardMaterial({map:slab,roughness:.92}));fl.position.set(0,-.3,-8);fl.receiveShadow=true;S.add(fl);
  const box=(w,h,d,x,y,z,ry=0,rz=0)=>{const b=new Mesh(new BoxGeometry(w,h,d),stone);b.position.set(x,y,z);b.rotation.set(0,ry,rz);b.castShadow=b.receiveShadow=true;S.add(b)};
  for(const s of [-1,1])for(let i=0;i<11;i++){const z=4-i*2.6;if(rnd()>.16)box(.42,.7,2.3,s*3.05,.35,z,0,(rnd()-.5)*.03);if(i%2===0){const h=rnd()>.4?3+rnd()*2.4:1.3+rnd();box(.72,h,.72,s*3.05,h/2,z-1.3,rnd()*.06,(rnd()-.5)*.05);box(.95,.2,.95,s*3.05,h>3?h:.1,z-1.3)}}
  for(let i=0;i<16;i++)box(.12+rnd()*.25,.1+rnd()*.16,.12+rnd()*.25,(rnd()<.5?-1:1)*(1.9+rnd()*.8),.05,2-rnd()*14,rnd()*3);
  const arch=(z)=>{for(const s of [-1,1])box(1.1,6.4,1.1,s*2.9,3.2,z);box(7.2,1,1.2,0,6.6,z);box(5.4,.6,1.3,0,7.3,z)};arch(-15);
  [['#6e6870',38,15,9],['#8d7f7e',50,19,11]].forEach(([c,z,h,n])=>{const mt=new MeshBasicMaterial({color:c,fog:false});for(let i=0;i<n;i++){const a=new Mesh(new ConeGeometry(7+rnd()*7,h*(.5+rnd()*.7),5),mt);a.position.set((i-n/2+rnd()*.5)*11,-4,-z-rnd()*4);a.rotation.y=rnd()*3;S.add(a)}});
  // braises
  const en=90,ep=new Float32Array(en*3);for(let i=0;i<en;i++){ep[i*3]=(rnd()-.5)*9;ep[i*3+1]=rnd()*5;ep[i*3+2]=3-rnd()*12}const eg=new BufferGeometry();eg.setAttribute('position',new BufferAttribute(ep,3));const em=new Points(eg,new PointsMaterial({color:'#ffb469',size:.03,transparent:true,opacity:.8,depthWrite:false}));S.add(em);
  // étincelles
  const sn=140,sp=new Float32Array(sn*3).fill(-99),sc=new Float32Array(sn*3),sv=[];for(let i=0;i<sn;i++)sv.push({v:V(0,0,0),l:0});const sg=new BufferGeometry();sg.setAttribute('position',new BufferAttribute(sp,3));sg.setAttribute('color',new BufferAttribute(sc,3));const sm=new Points(sg,new PointsMaterial({size:.05,vertexColors:true,transparent:true,blending:AdditiveBlending,depthWrite:false}));sm.frustumCulled=false;S.add(sm);let si=0;
  const me=new Rig('#d08a26'),op=new Rig('#2f9c8c');me.off=1;op.off=3;me.root.position.set(-.34,0,1.26);me.root.rotation.y=Math.PI-.13;op.root.position.set(0,0,-1.28);op.root.rotation.y=-.13;S.add(me.root,op.root,me.trail,op.trail);
  const cam=new PerspectiveCamera(46,1,.1,120);let W=1,H=1,shake=0,kick=0,orbit=0;const cp=V(1,2,4),cl=V(0,1.2,0);
  const v={
    size(w,h){W=w;H=h;R.setPixelRatio(Math.min(window.devicePixelRatio||1,2,1500/Math.max(w,h)*1.35));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?60:46;cam.updateProjectionMatrix()},
    fresh(){for(const r of [me,op]){r.p=null;r.th=[]}},
    burst(who,c,n,pow=1){const r=who==='me'?me:op,o=who==='mid'?V(0,1.35,0):V(0,1.3,0).applyMatrix4(r.body.matrixWorld);if(who!=='mid')o.z+=who==='me'?-.35:.35;const k=new Color(c);
      for(let i=0;i<n;i++){const j=si=(si+1)%sn;sv[j].l=.35+Math.random()*.5;sv[j].v.set((Math.random()-.5)*5*pow,Math.random()*3.4*pow,(Math.random()-.5)*4*pow);sp.set([o.x,o.y,o.z],j*3);sc.set([k.r,k.g,k.b],j*3)}spark.position.copy(o);spark.color.set(c);spark.intensity=14*pow},
    flash(who){(who==='me'?me:op).flash=1},shake(n){shake=Math.max(shake,n)},kick(n){kick=n},
    screen(who,y=1.25){const p=V(0,y,0);(who==='me'?me:op).body.localToWorld(p);p.project(cam);return{x:(p.x+1)/2*W,y:(1-p.y)/2*H}},
    draw(a,b,dt,time,mode){
      me.update(a,dt,time);op.update(b,dt,time);const s=dt/1000,tall=W<H;
      let tx=tall?.78:1.08,ty=tall?2.25:1.86,tz=tall?4.1:3.0,lx=tall?-.06:-.12,ly=tall?1.05:1.16,lz=-1.28;
      if(mode==='menu'){orbit+=s*.12;tx=2.7+Math.sin(orbit)*.35;ty=1.25;tz=2.35;lx=tall?.2:-1.0;ly=tall?.75:1.12;lz=-.1;if(tall){tx=2.2+Math.sin(orbit)*.2;tz=3.4;ty=1.5;lx=0;ly=.15;lz=0}}
      else if(mode==='win'){tx=1.9;ty=1.0;tz=-.9;lx=tall?0:.0;ly=1.25;lz=1.2;if(tall)tz=-2.2}
      const m=1-Math.exp(-dt/(mode==='fight'?160:420));cp.lerp(V(tx+me.p.x*-.35,ty,tz),m);cl.lerp(V(lx,ly,lz),m);shake*=Math.exp(-dt/110);kick*=Math.exp(-dt/140);
      cam.position.copy(cp).add(V((Math.random()-.5)*shake,(Math.random()-.5)*shake,-kick));cam.lookAt(cl);
      for(let i=0;i<en;i++){ep[i*3+1]+=s*(.18+i%5*.05);ep[i*3]+=Math.sin(time/900+i)*s*.12;if(ep[i*3+1]>5)ep[i*3+1]=0}eg.attributes.position.needsUpdate=true;
      for(let i=0;i<sn;i++){const q=sv[i];if(q.l<=0)continue;q.l-=s;q.v.y-=9*s;sp[i*3]+=q.v.x*s;sp[i*3+1]=Math.max(.02,sp[i*3+1]+q.v.y*s);sp[i*3+2]+=q.v.z*s;if(q.l<=0)sp[i*3+1]=-99;else for(let c=0;c<3;c++)sc[i*3+c]*=Math.exp(-s*2.2)}sg.attributes.position.needsUpdate=sg.attributes.color.needsUpdate=true;
      spark.intensity*=Math.exp(-dt/70);R.render(S,cam)}
  };return v}
