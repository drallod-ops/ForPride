// ---------- Son ----------
const Snd={on:true,ac:null,
  wake(){try{this.ac=this.ac||new(window.AudioContext||window.webkitAudioContext)();if(this.ac.state!=='running')this.ac.resume()}catch(e){}},
  noise(d,f,v,q=1){const a=this.ac;if(!this.on||!a||a.state!=='running')return;const n=a.sampleRate*d|0,b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);
    for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n)**2;const s=a.createBufferSource(),l=a.createBiquadFilter(),g=a.createGain();
    s.buffer=b;l.type='bandpass';l.frequency.value=f;l.Q.value=q;g.gain.value=v;s.connect(l).connect(g).connect(a.destination);s.start()},
  tone(f,d,v,ty='triangle',f2){const a=this.ac;if(!this.on||!a||a.state!=='running')return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
    o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(a.destination);o.start();o.stop(t+d)},
  play(n){({swing:()=>this.noise(.16,1400,.35),whoosh:()=>this.noise(.22,600,.35),
    block:()=>{[1870,2790,4130].forEach(f=>this.tone(f,.22,.07));this.noise(.06,3500,.5)},
    parry:()=>{[2350,3520,5270].forEach(f=>this.tone(f,.6,.08));this.noise(.1,5000,.6)},
    hit:()=>{this.tone(170,.2,.45,'sine',50);this.noise(.12,900,.7)},throw:()=>{this.tone(110,.3,.5,'sine',38);this.noise(.2,300,.8)},
    ko:()=>this.tone(98,1.4,.4,'triangle',46),fight:()=>{this.tone(196,.9,.25);this.tone(294,.9,.18)},tired:()=>this.tone(120,.12,.12,'square')}[n]||(()=>{}))()}};

