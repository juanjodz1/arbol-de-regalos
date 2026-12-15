// "Noche de paz" (Gruber, 1818, dominio público) como caja de música, sintetizada con Web Audio
const N={C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46,G3:196,C3:130.81,F3:174.61,G2:98,E3:164.81};
// [nota, corcheas] en 6/8
const MEL=[["G4",3],["A4",1],["G4",2],["E4",6],["G4",3],["A4",1],["G4",2],["E4",6],
  ["D5",4],["D5",2],["B4",6],["C5",4],["C5",2],["G4",6],
  ["A4",4],["A4",2],["C5",3],["B4",1],["A4",2],["G4",3],["A4",1],["G4",2],["E4",6],
  ["A4",4],["A4",2],["C5",3],["B4",1],["A4",2],["G4",3],["A4",1],["G4",2],["E4",6],
  ["D5",4],["D5",2],["F5",3],["D5",1],["B4",2],["C5",6],["E5",6],
  ["C5",2],["G4",2],["E4",2],["G4",3],["F4",1],["D4",2],["C4",12]];
// un bajo por compás (6 corcheas)
const BASS=["C3","C3","C3","C3","G2","G2","C3","C3","F3","F3","C3","C3","F3","F3","C3","C3","G2","G2","C3","E3","C3","G2","C3","C3"];
const EIGHTH=.3;

let ctx=null,master=null,timer=null,playing=false;
function impulse(c){const len=c.sampleRate*2.2,b=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}return b}
function bell(t,f,vol,dec){
  const o1=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain();
  o1.type="sine";o2.type="sine";o1.frequency.value=f;o2.frequency.value=f*3.01;
  const g2=ctx.createGain();g2.gain.value=.18;o2.connect(g2).connect(g);o1.connect(g);g.connect(master);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dec);
  o1.start(t);o2.start(t);o1.stop(t+dec+.05);o2.stop(t+dec+.05);
}
function schedule(start){
  let t=start;for(const[n,d]of MEL){bell(t,N[n],.22,Math.min(2.4,d*EIGHTH+1.2));t+=d*EIGHTH}
  BASS.forEach((n,i)=>bell(start+i*6*EIGHTH,N[n],.1,2.6));
  return t-start;
}
export function isPlaying(){return playing}
export function start(){
  if(playing)return true;
  try{
    ctx??=new (window.AudioContext||window.webkitAudioContext)();
    if(!master){master=ctx.createGain();master.gain.value=.5;const rev=ctx.createConvolver(),wet=ctx.createGain();rev.buffer=impulse(ctx);wet.gain.value=.35;master.connect(ctx.destination);master.connect(rev).connect(wet).connect(ctx.destination)}
    ctx.resume();master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(.5,ctx.currentTime,.3);
    playing=true;
    const loop=()=>{if(!playing)return;const len=schedule(ctx.currentTime+.1);timer=setTimeout(loop,(len+2.5)*1000)};loop();
    return true;
  }catch{playing=false;return false}
}
export function stop(){if(!playing)return;playing=false;clearTimeout(timer);master.gain.setTargetAtTime(0,ctx.currentTime,.2);setTimeout(()=>{if(!playing)ctx.suspend()},900)}
