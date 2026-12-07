'use strict';
// Xess original procedural sound design. Each voice has its own synthesis model.
// Offline PCM rendering; no external samples, speech, or network dependencies.
const RATE=48000,TAU=Math.PI*2;
const PACKS=['wood','metal','duck','marble','soft','digital','retro','glass','minimal','water'];
const TYPES=['move','capture','check','error','start','end'];
const seconds={wood:.13,metal:.38,duck:.29,marble:.12,soft:.13,digital:.17,retro:.15,glass:.40,minimal:.06,water:.24};
function renderSound(pack,type){
 if(!PACKS.includes(pack)||!TYPES.includes(type))throw Error('Som inválido');
 let seed=2166136261;for(const c of pack+type)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 const note=(t,f)=>Math.sin(TAU*f*t),dec=(t,d)=>Math.exp(-t/d),attack=(t,a=.0015)=>Math.min(1,t/a);
 const modal=(t,partials,p)=>partials.reduce((v,[f,a,d])=>v+a*note(t,f*p)*dec(t,d),0);
 const dur=seconds[pack],spacing=pack==='duck'?.12:pack==='metal'||pack==='glass'?.095:.066;
 // Individual event gestures, with extra tactile impact for capture and a falling warning.
 const events=type==='move'?[[0,1,1]]:type==='capture'?[[0,.82,1],[spacing*.54,.65,.62]]:type==='check'?[[0,1.24,.86],[spacing*1.1,1.52,.82]]:type==='error'?[[0,.75,.9],[spacing*.9,.51,.73]]:type==='start'?[[0,1,.72],[spacing,1.5,.85]]:[[0,1,.7],[spacing,1.26,.75],[spacing*2,1.5,.86]];
 const n=Math.ceil((events.at(-1)[0]+dur+.025)*RATE),out=new Float32Array(n);
 for(const [offset,p,amp] of events){
  let low=0,slow=0,prev=0,phase=0;
  const start=Math.round(offset*RATE),len=Math.min(n-start,Math.ceil(dur*RATE));
  for(let i=0;i<len;i++){const t=i/RATE,w=rand();low+=.16*(w-low);slow+=.025*(w-slow);const hp=w-low,diff=w-prev;prev=w;let x=0;
   switch(pack){
    case 'wood':{ // contact click and multiple short resonances of a wooden piece and board
     x=modal(t,[[185,.55,.033],[412,.33,.021],[773,.20,.012],[1451,.12,.006],[2520,.07,.003]],p)+.34*hp*dec(t,.003)+.25*low*dec(t,.009);
     if(type==='capture')x+=.23*note(t,105)*dec(t,.028);break;}
    case 'metal':{ // inharmonic plate modes, metallic strike and a sustained ringing tail
     x=modal(t,[[470,.20,.075],[1197,.34,.084],[1811,.25,.064],[2913,.15,.042],[4531,.085,.024],[6711,.04,.014]],p)+.37*diff*dec(t,.0018);break;}
    case 'duck':{ // reed-like nonlinear voice with moving formants, roughness and nasal release
     const u=t/dur,env=Math.min(1,t/.016)*Math.pow(Math.max(0,1-u),1.7),f=(170+135*Math.sin(Math.PI*Math.min(1,u*1.8))+37*Math.sin(TAU*24*t))*p;
     phase+=TAU*f/RATE;let reed=0;const formant=1050+450*Math.sin(Math.PI*u),f2=2350-400*u;
     for(let h=1;h<=16;h++){const hz=h*f,weight=.16/h+.72*Math.exp(-(((hz-formant)/490)**2))/Math.sqrt(h)+.32*Math.exp(-(((hz-f2)/620)**2))/Math.sqrt(h);reed+=weight*Math.sin(phase*h);}
     x=env*(Math.tanh(reed*1.9)*.77+.18*hp+.08*slow)*(1+.19*Math.sin(TAU*38*t));break;}
    case 'marble':{ // dense stone impact, hard broadband attack with short, dry resonances
     x=.58*hp*dec(t,.0028)+.24*diff*dec(t,.0012)+modal(t,[[320,.31,.017],[1030,.24,.013],[2240,.21,.009],[3890,.13,.005]],p);break;}
    case 'soft':{ // rubber/felt landing: low-pass noise and compressed low thud
     x=.72*note(t,98*p+55*dec(t,.011))*dec(t,.022)+.48*slow*dec(t,.017)+.18*low*dec(t,.009);x=Math.tanh(x*1.6);break;}
    case 'digital':{ // FM interface blip with a clean sine tail
     const f=540*p;phase+=TAU*(f+f*.20*dec(t,.022))/RATE;x=(Math.sin(phase+1.7*dec(t,.017)*Math.sin(phase*2.01))*.64+note(t,2*f)*.12)*dec(t,.044);break;}
    case 'retro':{ // band-limited pulse wave, stepped arpeggio and quick arcade envelope
     const step=t<.028?1:t<.060?1.33:1.66,f=330*p*step;phase+=TAU*f/RATE;let sum=0;for(let h=1;h<=11;h+=2)sum+=Math.sin(phase*h)/h;x=.68*sum*dec(t,.038)*(t<.11?1:Math.max(0,1-(t-.11)/.04));break;}
    case 'glass':{ // clear bright chime, long narrow resonances and very light contact
     x=modal(t,[[1020,.42,.11],[2044,.22,.082],[2727,.19,.063],[4089,.12,.039],[6121,.06,.025]],p)+.10*hp*dec(t,.0016);break;}
    case 'minimal':{ // tiny dry switch, no sustained oscillator
     x=(.62*diff+.28*low)*dec(t,.0022)+.16*note(t,780*p)*dec(t,.0035);break;}
    case 'water':{ // rounded bubble pop: resonant upward chirp, tiny droplets and splash
     const f=(125+780*(1-dec(t,.028)))*p;phase+=TAU*f/RATE;x=.72*Math.sin(phase)*dec(t,.036)+.22*Math.sin(phase*1.9)*dec(t,.019)+.20*hp*dec(t,.006);if(t>.026){const q=t-.026;x+=.22*note(q,1320*p)*dec(q,.013)*attack(q);}break;}
   }
   const fade=Math.min(1,(len-i)/(RATE*.012));out[start+i]+=x*amp*attack(t,pack==='duck'?.003:.0007)*fade;
  }
 }
 // Remove DC and peak-limit each gesture to a comfortable, consistent level.
 let mean=0;for(const v of out)mean+=v;mean/=n;let peak=0;for(let i=0;i<n;i++){out[i]=(out[i]-mean)*Math.min(1,i/48,(n-i)/120);peak=Math.max(peak,Math.abs(out[i]));}const target=type==='error'?.55:type==='move'?.66:.78;const gain=target/Math.max(peak,.09);for(let i=0;i<n;i++)out[i]*=gain;return out;
}
function wav(pack,type){const samples=renderSound(pack,type),b=Buffer.alloc(44+samples.length*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(RATE,24);b.writeUInt32LE(RATE*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples.length*2,40);for(let i=0;i<samples.length;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),44+i*2);return b;}
module.exports={PACKS,TYPES,RATE,renderSound,wav};
