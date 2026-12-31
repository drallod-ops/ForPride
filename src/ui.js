// ---------- Affichage par-dessus la 3D : jauges, gardes, annonces ----------
const $=id=>document.getElementById(id),cv=$('cv'),ov=$('ov'),cx=ov.getContext('2d');
let view=null,W=1,H=1,dpr=1,slow=0,clock=0,pops=[],trail=[],ins={l:0,r:0,t:0},hint=false;
function size(){W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio||1);ov.width=W*dpr;ov.height=H*dpr;if(view)view.size(W,H);
  const d=document.createElement('div');d.style.cssText='position:fixed;visibility:hidden;padding:var(--st) var(--sr) 0 var(--sl)';document.body.append(d);const c=getComputedStyle(d);ins={l:parseFloat(c.paddingLeft)||0,r:parseFloat(c.paddingRight)||0,t:parseFloat(c.paddingTop)||0};d.remove()}
const VEC=[[0,1],[1,0],[-1,0]],INK='#10151d',PAPER='#f4ead6',OC='#e0a33a',TE='#4fb3a5';
const serif='Grenze,Georgia,serif',goth='"Grenze Gotisch",Georgia,serif';
function label(s,x,y,px,c,f=serif,w=600){cx.font=`${w} ${px}px ${f}`;cx.textAlign='center';cx.lineJoin='round';cx.lineWidth=px*.17+2;cx.strokeStyle='rgba(16,21,29,.88)';cx.strokeText(s,x,y);cx.fillStyle=c;cx.fillText(s,x,y)}
// flèche annonçant l'attaque : elle se remplit, la fin (zone claire) est le moment de parer
function arrow(core){
  const inc=core.inc;if(!inc||core.phase!=='fight')return;const o=view.screen('op',1.3),u=Math.min(W,H)/390,ready=inc.left<=(inc.k==='gb'?TECH:PARRY),e=clamp(1-inc.left/inc.w,0,1);
  if(inc.k==='gb'){ // cercle qui se referme et deux points : deux doigts
    const r=(34+62*(1-e))*u;cx.lineWidth=10*u;cx.strokeStyle='rgba(16,21,29,.6)';ring(o,34*u);ring(o,r);cx.lineWidth=5*u;cx.strokeStyle=ready?'#fff':'#7db4ff';ring(o,34*u);ring(o,r);
    cx.fillStyle=ready?'#fff':'#7db4ff';for(const s of [-1,1]){cx.beginPath();cx.arc(o.x+s*13*u,o.y,8*u,0,7);cx.fill()}
    if(hint)label(ready?'Deux doigts !':'Brise-garde',o.x,o.y-62*u,24*u,ready?'#fff':'#a9ccff');return}
  if(inc.k==='pun'){label('Riposte !',o.x,o.y,28*u,'#ffd34d');return}
  const d=mirror(inc.d),[vx,vy]=VEC[d],pf=CLS[core.cls].guard?PERFECT:PERFDODGE,best=inc.left<=pf,heavy=inc.k==='heavy'||inc.k==='red',red=inc.k==='red',len=(heavy?230:190)*u,th=(red?34:heavy?30:20)*u,col=best?'#ffd34d':ready?'#ffffff':red?'#ff3b26':heavy?'#ff9a2e':'#ffe2a0';
  cx.save();cx.translate(o.x,o.y);cx.rotate(Math.atan2(vy,vx));const p=1+(ready?Math.sin(clock/40)*.05:0);cx.scale(p,p);
  const shape=g=>{const a=-len/2-g,b=len/2+g*1.6,h=th/2+g,t=th*1.05+g*1.5,n=len/2-th*1.15;cx.beginPath();cx.moveTo(a,-h*.55);cx.lineTo(n,-h);cx.lineTo(n,-t);cx.lineTo(b,0);cx.lineTo(n,t);cx.lineTo(n,h);cx.lineTo(a,h*.55);cx.closePath()};
  if(ready){cx.shadowColor=red?'#ff5a3a':'#fff';cx.shadowBlur=26*u}shape(5*u);cx.fillStyle='rgba(16,21,29,.78)';cx.fill();cx.shadowBlur=0;
  shape(0);cx.save();cx.clip();cx.fillStyle=red?'rgba(255,59,38,.3)':'rgba(244,234,214,.22)';cx.fillRect(-len,-len,len*2,len*2);
  const z=1-PARRY/inc.w;cx.fillStyle='rgba(255,255,255,.35)';cx.fillRect(-len/2+len*z,-len,len,len*2);const zp=1-pf/inc.w;cx.fillStyle='rgba(255,211,77,.75)';cx.fillRect(-len/2+len*zp,-len,len,len*2);cx.fillStyle=col;cx.fillRect(-len/2,-len,len*e,len*2);cx.restore();cx.restore();
  if(hint||red){const side=['en haut','à gauche','à droite'][d];label(ready?'Glisse !':red?'Pare !':CLS[core.cls].guard?'Garde '+side:d?'Esquive '+side:'Esquive',o.x,o.y+(d?-(42*u+th*.4):-len/2-16*u),24*u,ready?'#fff':red?'#ff8a73':PAPER)}
}
const ring=(o,r)=>{cx.beginPath();cx.arc(o.x,o.y,r,0,7);cx.stroke()};
// trois secteurs, haut / gauche / droite : la garde, et le côté où l'arme est levée
const SEC=[[-90,0],[165,1],[15,2]];
function sectors(o,r,u,col,wide){for(const [a,d] of SEC){const [w,c]=col(d);if(!w)continue;const k=a*Math.PI/180;cx.lineCap='butt';for(const [ww,cc] of [[w+5,'rgba(16,21,29,.7)'],[w,c]]){cx.lineWidth=ww*u;cx.strokeStyle=cc;cx.beginPath();cx.arc(o.x,o.y,r*u,k-wide,k+wide);cx.stroke()}}}
const OFF=[3,'rgba(244,234,214,.42)'];
// main gauche : pavé de garde ; main droite : zone d'attaque
const zone=()=>W<H?{x:W*.7,y:H*.74}:{x:W*.77,y:H*.6};
const padC=()=>W<H?{x:86+ins.l,y:H-112}:{x:92+ins.l,y:H-92};
const sector=(dx,dy)=>dy<-Math.abs(dx)*.75?0:dx<0?1:2;
function guards(core){
  const {me,op}=core,u=Math.min(W,H)/390,live=core.phase==='fight'||core.phase==='count';if(!live)return;
  const o=view.screen('op',1.95);o.y-=22*u;const m=d=>d?3-d:0,pulse=9+Math.sin(clock/70)*2,busy=op.s==='stun'||op.s==='rec'||op.s==='atk';
  if(CLS[op.c].guard)sectors(o,27,u,d=>m(op.g)===d?[8,busy?'#8f8a80':TE]:OFF,.78);
  if(op.arm>=0&&op.s==='idle')sectors(o,43,u,d=>m(op.arm)===d?[pulse,'#ff9a2e']:[0,'rgba(0,0,0,0)'],.5);
  if(CLS[me.c].guard){const p=padC(),b=me.s==='stun'||me.s==='rec'||me.s==='atk';cx.fillStyle='rgba(16,21,29,.34)';cx.beginPath();cx.arc(p.x,p.y,62,0,7);cx.fill();
    sectors(p,52,1,d=>me.g===d?[17,b?'#8f8a80':OC]:[6,'rgba(244,234,214,.5)'],.86);label('Garde',p.x,p.y+6,17,PAPER)}
  const z=zone();sectors(z,46,1,d=>me.arm===d?[14,'#ff9a2e']:[3,'rgba(244,234,214,.3)'],.8);
}
const ghost=[100,100];
function bars(core,dt){
  const w=Math.min(300,W*.36),y=14+ins.t;[core.me,core.op].forEach((f,i)=>{
    const L=!i,x=L?16+ins.l:W-16-ins.r-w,mx=CLS[f.c].hp,hp=f.hp/mx*100,side=i?1-core.side:core.side;ghost[i]=hp>ghost[i]?hp:Math.max(hp,ghost[i]-dt*.03);
    const bar=(v,yy,h,c)=>{const ww=w*clamp(v,0,100)/100;cx.fillStyle=c;cx.fillRect(L?x:x+w-ww,yy,ww,h)};
    cx.fillStyle='rgba(16,21,29,.82)';cx.fillRect(x-3,y-3,w+6,25);bar(ghost[i],y,13,PAPER);bar(hp,y,13,hp<30?'#e5533d':L?OC:TE);bar(f.st,y+15,4,L&&f.tired&&clock%300<150?'#e5533d':'#a9b6bd');
    cx.font='600 16px '+serif;cx.textAlign=L?'left':'right';cx.lineWidth=3;cx.strokeStyle='rgba(16,21,29,.8)';const n=(L?'Toi':'Adversaire')+' · '+CLS[f.c].n;cx.strokeText(n,L?x:x+w,y+38);cx.fillStyle=PAPER;cx.fillText(n,L?x:x+w,y+38);
    for(let k=0;k<WIN;k++){cx.save();cx.translate(L?x+7+k*18:x+w-7-k*18,y+53);cx.rotate(Math.PI/4);cx.fillStyle='rgba(16,21,29,.85)';cx.fillRect(-7,-7,14,14);cx.fillStyle=k<core.sc[side]?(L?OC:TE):'rgba(244,234,214,.25)';cx.fillRect(-4.5,-4.5,9,9);cx.restore()}});
}
function overlay(core,dt){
  cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);if(!core)return;const u=Math.min(W,H)/390;
  bars(core,dt);guards(core);arrow(core);
  if(core.me.chain>0&&core.me.s==='idle'&&!core.inc&&core.phase==='fight')label('Double trait : attaque rouge',W/2,H*.93,18*u,'#ff8a73');
  if(core.phase==='fight'&&!core.inc&&core.me.s!=='atk'&&(core.me.pun>0||core.me.rip>0)){const z=zone();label(core.me.pun>0?'Frappe !':'Enchaîne',z.x,z.y-66,core.me.pun>0?30:22,core.me.pun>0?'#ffd34d':PAPER)}
  // trace du doigt
  trail=trail.filter(p=>(p.l-=dt)>0);cx.lineCap='round';for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i];if(a.id!==b.id)continue;cx.lineWidth=12*b.l/220;cx.strokeStyle=`rgba(255,240,205,${b.l/260})`;cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}
  pops=pops.filter(p=>(p.l-=dt)>0);for(const p of pops){const o=p.w==='me'?{x:W*.5,y:H*(W<H?.7:.66)}:view.screen('op',1.75);cx.globalAlpha=Math.min(1,p.l/300);label(p.s,o.x+(p.w==='me'?0:70*u),o.y-(900-p.l)*.035,p.big?30*u:24*u,p.c)}cx.globalAlpha=1;
  let m='';if(core.phase==='count')m=core.pt<1500?'Manche '+core.round:'En garde';else if(core.phase==='fight'&&core.pt<650)m='Combattez';
  if(core.phase==='over')m=core.winner===-1?'Double coup':core.winner===core.side?'Manche gagnée':'Manche perdue';
  if(game&&game.net&&!game.net.ok&&core.phase!=='end')m='Reconnexion…';if(m)label(m,W/2,H*.4,Math.min(66,W*.13),PAPER,goth,700);
}
const pop=(w,s,c,big)=>{pops=pops.filter(p=>!(p.w===w&&p.s===s));pops.push({w,s,c,big,l:900})};
function fx(n,f,v){
  const core=game&&game.core,who=f&&core&&f===core.op?'op':'me';Snd.play(n);if(!view)return;const other=who==='me'?'op':'me';
  if(n==='swing'&&who==='me')view.kick(.16);
  if(n==='charge')pop(who,f.k==='red'?'Attaque rouge':'Lourde',f.k==='red'?'#ff6a50':'#ffb45c');
  if(n==='block'){view.burst('mid','#ffc27a',22,.8);view.shake(.05);pop(who,'Bloqué','#d8d2c4')}
  if(n==='parry'){view.burst('mid',v?'#ffd34d':'#fff3d6',v?80:34,v?1.4:1);view.shake(v?.13:.07);slow=v?260:110;pop(who,v?'Parade parfaite !':'Parade',v?'#ffd34d':'#fff',v)}
  if(n==='clash'){view.burst('mid','#9cc4ff',36,1);view.shake(.08);pop(who,'Contré !','#cfe0ff',1)}
  if(n==='hit'||n==='throw'){view.burst(who,'#ff5533',v>15?40:24,v>15?1.1:.8);view.flash(who);view.shake(v>15?.16:.08);slow=v>15?130:60;pop(who,n==='throw'?'Garde brisée':'-'+v,'#ff8a73',v>15)}
  if(n==='dodge'){pop(who,v?'Esquive parfaite !':'Esquivé',v?'#ffd34d':'#cfe3e0',v);if(v)slow=220};if(n==='early')pop('me','Trop tôt','#d8d2c4');if(n==='tired')pop('me','Essoufflé','#a9b6bd');
  if(n==='ko'){slow=700;view.shake(.18)}
  if((n==='hit'||n==='throw'||n==='parry')&&who==='me'&&navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate(n==='parry'?30:60);
}
