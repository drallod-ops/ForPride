// ---------- Partie ----------
let game=null,net=null,cls=0,invite='';
try{cls=localStorage.getItem('fp-cls')==='1'?1:0}catch(e){}
const demo=()=>{const c=new Core(0,()=>{},()=>{},cls);c.phase='demo';c.op.c=1-cls;c.me.g=2;return c};
let idle=demo();
const screens=['home','solo','help','online','join','wait','end'];let cur='home';
function show(n){cur=n;screens.forEach(s=>$('s-'+s).hidden=s!==n);$('hud').hidden=!!n;const d=CLS[cls].guard;$('dl').hidden=$('dr').hidden=d;$('gp').hidden=!d}
function setCls(c){cls=c;try{localStorage.setItem('fp-cls',c)}catch(e){}document.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.c===c));idle.me.c=c;idle.op.c=1-c}
function fresh(){ghost[0]=ghost[1]=100;pops=[];trail=[]}
function coreFx(n,f,v){if(n==='count'){fresh();show(null)}
  if(n==='end'){const c=game.core,a=c.sc[c.side],b=c.sc[1-c.side];$('etitle').textContent=f?'Victoire':'Défaite';$('etext').textContent=`${a} manche${a>1?'s':''} à ${b}.`;$('again').textContent='Revanche';$('again').disabled=false;$('again').hidden=false;show('end')}
  else if(n==='opAgain'&&game.net&&!game.core.meAgain)$('etext').textContent='Ton adversaire veut sa revanche.';
  else fx(n,f,v)}
function solo(lv){leave();hint=lv===0;const t=lv===0?1.3:1,qa=[],qb=[],A=new Core(0,m=>qb.push(m),coreFx,cls,t),B=new Core(1,m=>qa.push(m),null,Math.random()<.5?1:0,t),bot=new Bot(B,lv);
  game={core:A,tick(dt){while(qb.length)B.recv(qb.shift());bot.step(dt);B.step(dt);while(qa.length)A.recv(qa.shift());A.step(dt)}};B.hello();A.begin()}
function online(n){hint=false;const g=game={core:new Core(n.side,m=>n.send(m),coreFx,cls),net:n,tick(dt){if(n.ok)this.core.step(dt)}};
  n.onback=()=>g.core.resync();n.onmsg=m=>{if(m.t==='bye'){n.bye=true;n.onleave&&n.onleave(false)}else g.core.recv(m)};
  n.onleave=lost=>{if(game!==g)return;leave();$('etitle').textContent='Duel interrompu';$('etext').textContent=lost?'La connexion a été coupée.':'Ton adversaire est parti.';$('again').hidden=true;show('end')};
  g.core.hello();if(n.side===0)g.core.begin()}
function leave(){fresh();if(net){net.close();net=null}game=null}
const ERR={nocode:"Ce code n'existe pas ou le duel est terminé.",full:'Ce duel a déjà deux joueurs.',timeout:'Firebase ne répond pas. Vérifie la connexion et réessaie.'};
async function connect(code,side){
  leave();show('online');const n=net=new Net(code,side);$('oerr').textContent='Connexion…';let on=false;
  const begin=()=>{if(!on&&net===n){on=true;online(n)}};n.onjoin=begin;
  n.onmsg=m=>{begin();if(game&&game.net===n)n.onmsg(m)};
  try{await n.open();if(net!==n)return;$('oerr').textContent='';if(side===0&&!on){$('code').textContent=code;show('wait')}}
  catch(e){if(net!==n)return;leave();show('online');const s=String(e&&e.message);$('oerr').textContent=ERR[s]||(/permission/i.test(s)?"Firebase refuse l'accès : vérifie les règles de la base.":'Connexion impossible. Vérifie ta connexion et réessaie.')}
}
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b%31]).join('');

// ---------- Menus ----------
const on=(id,f)=>$(id).addEventListener('click',f);
document.addEventListener('pointerdown',()=>Snd.wake());document.addEventListener('pointerup',()=>Snd.wake());
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>setCls(+b.dataset.c));
on('go-online',()=>{$('oerr').textContent='';show('online')});on('go-solo',()=>show('solo'));on('go-help',()=>show('help'));
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{leave();show('home')});
document.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>solo(+b.dataset.lv));
on('create',()=>connect(newCode(),0));on('accept',()=>connect(invite,1));
$('joinf').onsubmit=e=>{e.preventDefault();const c=$('codein').value.toUpperCase().replace(/[^A-Z0-9]/g,'');document.activeElement.blur();if(c.length!==6)$('oerr').textContent='Le code compte 6 caractères.';else connect(c,1)};
on('cancel',()=>{leave();show('online')});
on('share',async()=>{const c=$('code').textContent,url=location.origin+location.pathname+'?duel='+c;try{if(navigator.share)await navigator.share({title:'ForPride',text:'Je te défie en duel. Code : '+c,url});else{await navigator.clipboard.writeText(url);$('share').textContent='Lien copié';setTimeout(()=>$('share').textContent='Envoyer le lien',1800)}}catch(e){}});
on('again',()=>{if(!game)return;if(game.net){$('again').disabled=true;$('again').textContent="En attente de l'adversaire"}game.core.again()});
on('home',()=>{leave();show('home')});on('quit',()=>{leave();show('home')});
on('snd',()=>{Snd.on=!Snd.on;$('snd').textContent='Son : '+(Snd.on?'oui':'non')});

// ---------- Gestes ----------
// main droite : poser le doigt lève l'arme de ce côté, le tracé décide du vrai coup ;
// deux doigts ensemble ou deux tapes rapides = brise-garde
const pts=new Map();const play=()=>game&&!cur;let tap=null;
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(!play())return;try{cv.setPointerCapture(e.pointerId)}catch(_){}
  const now=performance.now(),p={x:e.clientX,y:e.clientY,t:now,used:false,far:0},core=game.core;let two=false;
  for(const q of pts.values())if(!q.used&&q.far<16&&now-q.t<260){q.used=two=true}
  if(tap&&now-tap.t<280&&Math.hypot(tap.x-p.x,tap.y-p.y)<70)two=true;tap=null;
  if(two){p.used=true;core.arm(-1);core.grab();trail.push({x:p.x,y:p.y,l:220,id:-1})}
  else{const z=zone();core.arm(sector(p.x-z.x,p.y-z.y))}
  pts.set(e.pointerId,p)});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.far=Math.max(p.far,Math.hypot(dx,dy));trail.push({x:e.clientX,y:e.clientY,l:220,id:e.pointerId});
  if(p.used||p.far<34||!play())return;p.used=true;game.core.arm(-1);game.core.swipe(Math.abs(dy)>Math.abs(dx)?0:dx>0?1:2)});
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>{const p=pts.get(e.pointerId);pts.delete(e.pointerId);if(!p||p.used)return;if(play())game.core.arm(-1);const t=performance.now();if(n==='pointerup'&&t-p.t<200&&p.far<16)tap={x:p.x,y:p.y,t}});
// main gauche : le pavé oriente la garde, elle reste où on la laisse
let gid=null;const aim=e=>{const c=padC(),dx=e.clientX-c.x,dy=e.clientY-c.y;if(Math.hypot(dx,dy)>10&&play())game.core.guardTo(sector(dx,dy))};
$('gp').addEventListener('pointerdown',e=>{e.preventDefault();if(gid!==null)return;gid=e.pointerId;try{$('gp').setPointerCapture(gid)}catch(_){}aim(e)});
$('gp').addEventListener('pointermove',e=>{if(e.pointerId===gid)aim(e)});
for(const n of ['pointerup','pointercancel'])$('gp').addEventListener(n,e=>{if(e.pointerId===gid)gid=null});
for(const [id,s] of [['dl',-1],['dr',1]]){$(id).addEventListener('pointerdown',e=>{e.preventDefault();$(id).classList.add('down');play()&&game.core.dodge(s)});for(const n of ['pointerup','pointercancel','pointerleave'])$(id).addEventListener(n,()=>$(id).classList.remove('down'))}
const KEY={ArrowDown:()=>game.core.swipe(0),ArrowUp:()=>game.core.swipe(0),ArrowRight:()=>game.core.swipe(1),ArrowLeft:()=>game.core.swipe(2),Space:()=>game.core.grab(),KeyW:()=>game.core.guardTo(0),KeyA:()=>{game.core.guardTo(1);game.core.dodge(-1)},KeyD:()=>{game.core.guardTo(2);game.core.dodge(1)}};
addEventListener('keydown',e=>{if(!play()||!KEY[e.code])return;e.preventDefault();if(!e.repeat)KEY[e.code]()});
addEventListener('blur',()=>{pts.clear();gid=null;if(game)game.core.arm(-1)});
for(const n of ['gesturestart','contextmenu','dblclick'])document.addEventListener(n,e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!e.target.closest('.screen'))e.preventDefault()},{passive:false});

// ---------- Boucle ----------
let prev=performance.now();
function loop(t){requestAnimationFrame(loop);const dt=clamp(t-prev,0,250);prev=t;let left=dt,sl=1;
  while(game&&left>0){const s=Math.min(16,left);let v=s;if(slow>0){slow-=s;if(!game.net){v=s*.25;sl=.25}}game.tick(v);left-=s}
  const c=game?game.core:idle;clock+=dt;if(!game){idle.me.t+=dt;idle.op.t+=dt}
  const won=c.phase==='over'||c.phase==='end';if(view){view.draw(c.me,c.op,Math.min(dt,50)*sl,clock,!game?'menu':won&&c.me.s==='win'?'win':'fight');overlay(game&&cur!=='end'?c:null,dt)}}
try{view=ForPrideView.default(cv)}catch(e){$('herr').textContent="Ce navigateur n'arrive pas à afficher la 3D."}
setCls(cls);size();addEventListener('resize',()=>{size();setTimeout(size,250)});show('home');requestAnimationFrame(loop);
const link=new URLSearchParams(location.search).get('duel');
if(link&&/^[A-Z0-9]{6}$/i.test(link)){history.replaceState(null,'',location.pathname);invite=link.toUpperCase();show('join')}
