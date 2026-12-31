// ---------- Règles du combat ----------
// Chaque téléphone calcule son propre guerrier. C'est le défenseur qui décide
// si un coup touche : il a toujours tout son temps de réaction, même si la
// connexion est lente.
// Directions, vues par celui qui glisse : 0 = de haut en bas, 1 = vers la droite, 2 = vers la gauche.
const K={
  light:{w:700,dmg:10,st:12,rec:240,blk:420,miss:650,stun:420},
  heavy:{w:1080,dmg:22,st:22,rec:320,blk:540,miss:800,stun:600,chip:3},
  red:{w:1250,dmg:30,st:26,rec:400,blk:400,miss:900,stun:750},
  rip:{w:590,dmg:10,st:8,rec:240,blk:420,miss:600,stun:420}, // enchaînement après une défense réussie : rapide mais parable
  pun:{w:270,dmg:8,st:0,rec:260,blk:300,miss:300,stun:420},  // petit coup punitif après une défense parfaite : garanti
  gb:{w:580,dmg:4,st:15,rec:250,blk:300,miss:750,stun:1350}};
const CLS=[{n:'Chevalier',guard:true,hp:100,spd:1,st:1},{n:'Duelliste',guard:false,hp:84,spd:.97,st:.95}];
const PERFECT=130,PERFDODGE=100,FOLLOW=1000,PARRY=320,LOCK=380,DOUBLE=360,CHAIN=1300,IFRAME=500,TECH=360,WIN=2;
const mirror=d=>d?3-d:0;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d;
const fighter=c=>({c,g:0,hp:CLS[c].hp,st:100,s:'idle',t:0,dur:0,k:null,d:0,dd:0,chain:0,lock:0,arm:-1,rip:0,pun:0,tired:false});

class Core{
  constructor(side,send,fx,cls=0,tempo=1){
    this.side=side;this.send=send;this.fx=fx||(()=>{});this.cls=cls;this.opCls=0;this.tempo=tempo;
    this.phase='wait';this.sc=[0,0];this.round=0;this.id=0;this.acc=0;this.last='';this.beat=0;this.done=-1;
    this.meAgain=this.opAgain=false;this.reset();
  }
  reset(){this.me=fighter(this.cls);this.me.g=this.want||0;this.op=fighter(this.opCls);this.inc=null;this.queue=[];this.koT=0}
  w(k,c){return K[k].w*CLS[c].spd*this.tempo}
  // gestes du joueur
  push(q){q.ttl=260;if(this.queue.length>1)this.queue.shift();this.queue.push(q)}
  swipe(d){this.push({a:'swipe',d})}
  grab(){this.push({a:'gb'})}
  dodge(dd){this.push({a:'dodge',dd})}
  // main gauche : oriente la garde (0 = haut, 1 = gauche, 2 = droite)
  guardTo(d){this.want=d}
  // main droite posée : l'arme part d'un côté, l'adversaire le voit ; le tracé décide ensuite
  arm(d){const me=this.me;if(me.arm===d||d>=0&&(this.phase!=='fight'||me.s!=='idle'))return;me.arm=d;this.send({t:'m',d})}
  set(f,s,dur){if(s!=='idle')f.arm=-1;if(s==='stun'||s==='dead')f.rip=f.pun=0;f.s=s;f.t=0;f.dur=dur}
  // --- manches : le créateur du duel (côté 0) arbitre ---
  hello(){this.send({t:'c',c:this.cls})}
  begin(){this.sc=[0,0];this.round=0;this.next()}
  next(){this.round++;this.send({t:'start',n:this.round,a:this.sc[0],b:this.sc[1]});this.start()}
  resync(){this.hello();if(this.side===1)return this.send({t:'sync'});
    if(this.phase==='count'&&this.pt<900||this.phase!=='count'&&this.phase!=='fight')return;this.round--;this.next()}
  start(){this.reset();this.phase='count';this.pt=0;this.meAgain=this.opAgain=false;this.hello();this.fx('count')}
  ko(){if(this.phase==='fight'){this.phase='ko';this.koT=0;this.inc=null;this.queue=[];this.fx('ko')}}
  finish(w){this.winner=w;this.phase='over';this.pt=0;
    if(w===this.side&&this.me.s!=='dead')this.set(this.me,'win',1e9);
    if(w===1-this.side&&this.op.s!=='dead')this.set(this.op,'win',1e9);this.fx('round',w)}
  again(){if(this.phase!=='end'||this.meAgain)return;this.meAgain=true;this.send({t:'again'});this.tryAgain()}
  tryAgain(){if(this.side===0&&this.meAgain&&this.opAgain&&this.phase==='end')this.begin()}

  step(dt){
    const me=this.me,op=this.op;this.pt+=dt;
    if(this.phase==='count'&&this.pt>=2400){this.phase='fight';this.pt=0;this.fx('fight')}
    if(this.phase==='ko'&&this.side===0){this.koT+=dt;if(this.koT>=900){
      const a=me.hp<=0,b=op.s==='dead',w=a&&b?-1:a?1:0;if(w>=0)this.sc[w]++;
      this.send({t:'round',w,a:this.sc[0],b:this.sc[1]});this.finish(w)}}
    if(this.phase==='over'&&this.pt>=2800){
      if(Math.max(...this.sc)>=WIN){this.phase='end';this.fx('end',this.sc[this.side]>=WIN)}
      else if(this.side===0)this.next()}
    for(const f of [me,op]){f.t+=dt;f.chain-=dt;f.lock-=dt;f.rip-=dt;f.pun-=dt;
      if(f.dur&&f.t>=f.dur){
        if(f.s==='atk'){this.set(f,'rec',K[f.k].rec);this.fx('swing',f)}
        else if(f.s==='rec'||f.s==='stun'||f.s==='dodge'||f.s==='parry')this.set(f,'idle',0)}}
    if(op.s!=='atk')op.st=Math.min(100,op.st+dt*.012);
    if(this.phase==='fight'){
      if(this.want!==undefined&&me.s!=='atk')me.g=this.want;
      if((me.s==='idle'||me.s==='rec')&&me.arm<0)me.st=Math.min(100,me.st+dt*(me.tired?.026:.02));
      if(me.st>=35)me.tired=false;
      this.act();for(const q of this.queue)q.ttl-=dt;this.queue=this.queue.filter(q=>q.ttl>0);
      if(this.inc&&(this.inc.left-=dt)<=0)this.resolve();
    }else this.queue=[];
    this.sync(dt);
  }
  pay(c){const me=this.me;c*=CLS[me.c].st;if(me.tired||me.st<c){this.fx('tired');return false}me.st-=c;if(me.st<4)me.tired=true;return true}
  attack(k){const me=this.me;me.k=k;this.id++;this.set(me,'atk',this.w(k,me.c));this.send({t:'a',i:this.id,k,d:me.d,e:0});this.fx('wind',me)}
  act(){
    const q=this.queue[0],me=this.me,inc=this.inc;if(!q)return;
    // deuxième trait dans le même sens : la légère devient lourde, ou rouge en enchaînement
    if(q.a==='swipe'&&me.s==='atk'&&(me.k==='light'||me.k==='rip')&&me.d===q.d&&me.t<=DOUBLE){
      this.queue.shift();const k=me.red?'red':'heavy';if(!this.pay(K[k].st-K[me.k].st))return;
      me.k=k;me.dur=this.w(k,me.c);this.send({t:'a',i:this.id,k,d:me.d,e:Math.round(me.t)});this.fx('charge',me);return}
    if(me.s!=='idle'&&me.s!=='parry')return;
    this.queue.shift();
    if(q.a==='swipe'){
      if(inc&&inc.k==='pun')return;
      if(inc&&inc.k!=='gb'){ // défense
        const best=inc.left<=PERFECT;
        if(q.d===mirror(inc.d)&&inc.left<=PARRY&&me.lock<=0){
          this.inc=null;this.done=inc.i;me.d=q.d;me.st=Math.min(100,me.st+15);this.result(inc,'parry',best);
          this.set(me,'parry',best?140:200);this.set(this.op,'stun',best?1150:480);this.reward(best);this.fx('parry',me,best);return}
        me.lock=LOCK;this.fx('early',me);return}
      const k=me.pun>0?'pun':me.rip>0?'rip':'light';if(!this.pay(K[k].st))return;
      me.red=k!=='pun'&&me.chain>0;me.chain=me.rip=me.pun=0;me.d=q.d;this.attack(k);
    }else if(q.a==='gb'){
      if(inc){if(inc.k!=='gb')return;
        if(inc.left<=TECH&&me.lock<=0){this.inc=null;this.done=inc.i;this.result(inc,'clash');this.set(me,'rec',380);this.set(this.op,'rec',380);this.fx('clash',me)}
        else me.lock=LOCK;return}
      if(this.pay(K.gb.st))this.attack('gb');
    }else if(q.a==='dodge'&&!CLS[me.c].guard){
      if(!this.pay(22))return;me.dd=q.dd;this.set(me,'dodge',640);this.send({t:'d',f:me.dd});this.fx('whoosh',me)}
  }
  reward(best){this.me[best?'pun':'rip']=FOLLOW}
  result(inc,o,best){this.send({t:'r',i:inc.i,o,k:inc.k,p:best?1:0,h:Math.max(0,Math.round(this.me.hp))})}
  resolve(){
    const inc=this.inc,me=this.me,k=K[inc.k],d=mirror(inc.d);this.inc=null;this.done=inc.i;
    if(me.s==='dodge'&&me.t<IFRAME&&inc.k!=='gb'&&inc.k!=='red'&&inc.k!=='pun'&&(d===0||(d===2?1:-1)===me.dd)){const best=me.t<=PERFDODGE;me.dur=me.t+(best?90:180);this.reward(best);this.set(this.op,best?'stun':'rec',best?1150:480);this.fx('dodge',me,best);return this.result(inc,'dodge',best)}
    if(inc.k==='gb'){if(me.s==='atk')return this.result(inc,'miss')}
    else if((me.s==='idle'||me.s==='parry')&&CLS[me.c].guard&&inc.k!=='red'&&inc.k!=='pun'&&me.g===d){
      this.reward(false);
      me.hp-=k.chip||0;me.st=Math.max(0,me.st-(inc.k==='heavy'?12:5));
      this.fx('block',me);this.result(inc,'block');return this.check()}
    if(me.s==='atk')this.send({t:'cx',i:this.id});
    me.hp-=k.dmg;this.set(me,'stun',k.stun);this.queue=[];
    this.fx(inc.k==='gb'?'throw':'hit',me,k.dmg);this.result(inc,'hit');this.check();
  }
  check(){const me=this.me;if(me.hp<=0){me.hp=0;this.set(me,'dead',1e9);this.send({t:'dead'});this.ko()}}
  recv(m){
    if(!m||typeof m!=='object')return;const me=this.me,op=this.op,max=()=>CLS[this.op.c].hp;
    if(m.t==='c'){const c=m.c===1?1:0;this.opCls=c;if(op.c!==c){op.c=c;op.hp=Math.min(op.hp,CLS[c].hp);if(this.phase==='count')op.hp=CLS[c].hp}}
    else if(m.t==='s'){op.g=clamp(num(m.g,0)|0,0,2);if(op.s!=='dead')op.hp=clamp(num(m.h,op.hp),0,max());op.st=clamp(num(m.e,op.st),0,100)}
    else if(m.t==='a'&&Object.hasOwn(K,m.k)){
      if(this.phase!=='fight'||m.i===this.done)return;
      const d=clamp(num(m.d,0)|0,0,2),e=clamp(num(m.e,0),0,DOUBLE+50),w=this.w(m.k,op.c);
      op.k=m.k;op.d=d;this.set(op,'atk',w);op.t=e;
      this.inc={i:m.i,k:m.k,d,left:w-e,w};this.fx(e?'charge':'wind',op)}
    else if(m.t==='d'){op.dd=m.f===1?1:-1;this.set(op,'dodge',640);this.fx('whoosh',op)}
    else if(m.t==='m')op.arm=clamp(num(m.d,-1)|0,-1,2);
    else if(m.t==='cx'){if(this.inc&&this.inc.i===m.i)this.inc=null}
    else if(m.t==='r'&&Object.hasOwn(K,m.k)){
      if(op.s!=='dead')op.hp=clamp(num(m.h,op.hp),0,max());
      const same=m.i===this.id,busy=me.s==='rec'||me.s==='atk'||me.s==='idle';
      if(m.o==='hit'){if(op.s!=='dead')this.set(op,'stun',K[m.k].stun);if(m.k==='light'||m.k==='rip')me.chain=CHAIN;this.fx(m.k==='gb'?'throw':'hit',op,K[m.k].dmg)}
      else if(m.o==='block'){this.fx('block',op);if(m.k==='light'||m.k==='rip')me.chain=CHAIN;if(same&&busy)this.set(me,'rec',K[m.k].blk)}
      else if(m.o==='parry'){this.set(op,'parry',260);op.d=mirror(me.d);this.fx('parry',op,m.p);if(me.s!=='dead'){if(me.s==='atk'&&!same)this.send({t:'cx',i:this.id});me.st=Math.max(0,me.st-15);this.set(me,'stun',m.p?1150:480)}}
      else if(m.o==='clash'){this.fx('clash',op);if(me.s!=='dead')this.set(me,'rec',380);this.set(op,'rec',380)}
      else if(m.o==='dodge'){this.fx('dodge',op,m.p);if(same&&busy)this.set(me,m.p?'stun':'rec',m.p?1150:480)}
      else if(m.o==='miss'&&same&&me.s==='rec')this.set(me,'rec',K[m.k].miss)}
    else if(m.t==='dead'){op.hp=0;this.set(op,'dead',1e9);this.ko()}
    else if(m.t==='start'&&this.side===1){this.round=num(m.n,1);this.sc=[num(m.a,0),num(m.b,0)];this.start()}
    else if(m.t==='round'&&this.side===1){this.sc=[num(m.a,0),num(m.b,0)];this.finish(num(m.w,-1))}
    else if(m.t==='sync'&&this.side===0)this.resync();
    else if(m.t==='again'){this.opAgain=true;this.fx('opAgain');this.tryAgain()}
  }
  // garde et jauges : quelques fois par seconde, seulement si ça change
  sync(dt){this.acc+=dt;this.beat+=dt;if(this.acc<90)return;this.acc=0;const me=this.me;
    const m={t:'s',g:me.g,h:Math.round(me.hp),e:Math.round(me.st/5)*5},j=JSON.stringify(m);
    if(j===this.last&&this.beat<1500)return;this.last=j;this.beat=0;m.n=++this.seq||(this.seq=1);this.send(m)}
}

// ---------- Adversaire de l'ordinateur ----------
class Bot{
  constructor(core,lv,rnd){this.c=core;this.r=rnd||Math.random;
    this.p=[{see:420,def:.5,parry:.05,wait:1900,heavy:.25,feint:.15,late:150},{see:320,def:.74,parry:.2,wait:1150,heavy:.35,feint:.4,late:95},{see:230,def:.88,parry:.42,wait:700,heavy:.42,feint:.5,late:55}][lv];
    this.cool=1200;this.seen='';this.plan=null;this.dbl=0}
  step(dt){
    const c=this.c,p=this.p,me=c.me,op=c.op,r=this.r,inc=c.inc;if(c.phase==='end'&&!c.meAgain)c.again();
    if(c.phase!=='fight'){this.seen='';this.cool=600+r()*700;return}
    this.cool-=dt;
    if(this.dbl>0&&(this.dbl-=dt)<=0&&me.s==='atk')c.swipe(me.d);
    if(inc){
      const key=inc.i+inc.k;
      if(this.seen!==key){this.seen=key;this.delay=p.see*(.8+r()*.5);const x=r();
        this.plan=inc.k==='gb'?(x<p.parry+.12?'tech':x<p.def*.6?'hit':null):x<p.parry*(inc.k==='red'?1.5:1)?'parry':x<p.def&&inc.k!=='red'?(CLS[me.c].guard?'block':'dodge'):null;
        this.at=p.late+r()*170;this.back=r()<.35+p.def*.5?90+r()*160:0}
      this.delay-=dt;const d=mirror(inc.d);
      if(this.delay<=0&&this.plan){
        if(this.plan==='block'){c.guardTo(d);this.plan=null}
        else if(this.plan==='hit'){c.swipe(r()*3|0);this.plan=null}
        else if(inc.left<=this.at){if(this.plan==='parry')c.swipe(d);if(this.plan==='tech')c.grab();if(this.plan==='dodge')c.dodge(d===2?1:d===1?-1:r()<.5?1:-1);this.plan=null}}
      this.next=null;c.arm(-1);return}
    if(me.s!=='idle'){this.next=null;return}
    if(this.back&&(me.pun>0||me.rip>0)){if((this.back-=dt)<=0){this.back=0;let d=r()*3|0;if(CLS[op.c].guard&&d===mirror(op.g))d=(d+1)%3;this.cool=p.wait*(.5+r());c.swipe(d)}return}
    if(this.next){if((this.next.t-=dt)<=0){const n=this.next;this.next=null;this.strike(n.d,false)}return}
    const free=op.s==='stun'&&op.dur-op.t>c.w('light',me.c)+60;
    if((free||this.cool<=0)&&me.st>(free?14:38)){
      this.cool=p.wait*(.5+r());const blocked=CLS[op.c].guard?mirror(op.g):-1;let d=r()*3|0;if(d===blocked&&r()<.75)d=(d+1+(r()*2|0))%3;
      if(!free&&CLS[op.c].guard&&r()<.2)return c.grab();
      if(free||r()<.35)return this.strike(d,free);
      c.arm(r()<p.feint?(d+1+(r()*2|0))%3:d);this.next={d,t:220+r()*480}}
    else if(CLS[me.c].guard&&op.s==='idle'){if(op.arm>=0&&op.arm!==this.saw&&r()<.7)c.guardTo(mirror(op.arm));else if(r()<dt/1500)c.guardTo(r()*3|0);this.saw=op.arm}
  }
  strike(d,free){const c=this.c,me=c.me,op=c.op;c.swipe(d);if(me.chain>0?this.r()<.6:this.r()<this.p.heavy&&!(free&&op.dur-op.t<c.w('heavy',me.c)))this.dbl=150}
}
