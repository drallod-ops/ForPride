// ---------- Connexion entre les deux joueurs ----------
const FB='https://www.gstatic.com/firebasejs/13.5.1/';
let fbp;const loadFB=()=>fbp=fbp||Promise.all([import(FB+'firebase-app.js'),import(FB+'firebase-database.js')]).then(([a,d])=>({d,db:d.getDatabase(a.initializeApp({databaseURL:FIREBASE_URL}))})).catch(e=>{fbp=null;throw e});
const limit=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))]);
// Une coupure courte met le duel en pause ; il ne s'arrête qu'après GRACE.
const GRACE=20000;
class Net{
  constructor(code,side){this.code=code;this.side=side;this.off=[];this.closed=false;this.q=0;this.lastQ=0;this.box=new Map();this.up=true;this.peer=false}
  async open(){
    const {d,db}=await limit(loadFB(),12000);this.d=d;const r=p=>d.ref(db,`duels/${this.code}/${p}`),me='p'+this.side,op='p'+(1-this.side);
    if(this.side===1&&!(await limit(new Promise((y,n)=>d.onValue(r('p0/on'),y,n,{onlyOnce:true})),9000)).exists())throw new Error('nocode');
    const id=Math.random().toString(36).slice(2),t=await limit(d.runTransaction(r(me+'/id'),c=>c?undefined:id),9000);
    if(!t.committed)throw new Error('full');
    this.root=d.ref(db,`duels/${this.code}`);this.ev=r(me+'/ev');this.sr=r(me+'/s');this.on=r(me+'/on');
    await limit(this.presence(),9000);
    if(this.closed){this.close();return}
    let seen=false,lastN=0,was=true;
    this.off.push(d.onValue(r(op+'/on'),s=>{const here=s.exists();if(here&&!seen){seen=true;this.peer=true;this.onjoin&&this.onjoin()}
      else if(seen&&here!==this.peer){this.peer=here;this.check(here)}}));
    this.off.push(d.onChildAdded(r(op+'/ev'),s=>{const v=s.val();d.remove(s.ref).catch(()=>{});if(!v||!(v.q>this.lastQ))return;this.box.set(v.q,v);
      while(this.box.has(this.lastQ+1)){const n=this.box.get(++this.lastQ);this.box.delete(this.lastQ);if(this.onmsg)this.onmsg(n)}}));
    this.off.push(d.onValue(r(op+'/s'),s=>{const v=s.val();if(v&&v.n>lastN){lastN=v.n;this.onmsg&&this.onmsg(v)}}));
    this.off.push(d.onValue(d.ref(db,'.info/connected'),s=>{const c=!!s.val();if(c===was)return;was=c;
      if(!c){this.up=false;this.check()}
      else this.presence().then(()=>{if(this.closed)return;this.up=true;this.check(true)}).catch(()=>{})}));
  }
  // chaque connexion a sa propre marque de présence, effacée par Firebase si elle tombe
  async presence(){const k=this.d.push(this.on);this.key=k;await this.d.onDisconnect(k).remove();if(this.closed)return;await this.d.set(k,true)}
  get ok(){return this.up&&this.peer}
  check(back){clearTimeout(this.timer);
    if(!this.ok){const lost=!this.up;this.timer=setTimeout(()=>{if(!this.closed&&this.onleave)this.onleave(lost)},this.bye?0:GRACE)}
    else if(back)this.timer=setTimeout(()=>{if(!this.closed&&this.onback)this.onback()},700)}
  send(m){if(this.closed)return;(m.t==='s'?this.d.set(this.sr,m):this.d.push(this.ev,{...m,q:++this.q})).catch(()=>{})}
  close(){if(this.d&&this.key&&!this.closed)this.send({t:'bye'});
    this.closed=true;clearTimeout(this.timer);this.onmsg=this.onleave=this.onjoin=this.onback=null;this.off.forEach(f=>f());this.off=[];
    if(this.key){this.d.onDisconnect(this.key).cancel().catch(()=>{});this.d.remove(this.peer&&!this.bye?this.key:this.root).catch(()=>{});this.key=null}}
}

