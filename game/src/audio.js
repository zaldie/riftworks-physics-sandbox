// Tiny synthesized sound effects (WebAudio, no files, no network). Starts on first user gesture.
let ac=null, muted=false;
export function initAudio(){ if(!ac){ try{ ac=new (window.AudioContext||window.webkitAudioContext)(); }catch{ ac=null; } } if(ac&&ac.state==='suspended') ac.resume(); }
export function setMuted(m){ muted=m; }
export function isMuted(){ return muted; }
function env(g,t0,a,peak,dur){ g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(peak,t0+a); g.gain.exponentialRampToValueAtTime(0.0001,t0+dur); }
export function sfxBoom(){ if(!ac||muted) return; const t0=ac.currentTime;
  const len=0.5, buf=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length);
  const src=ac.createBufferSource(); src.buffer=buf;
  const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(900,t0); f.frequency.exponentialRampToValueAtTime(60,t0+len);
  const g=ac.createGain(); env(g,t0,0.01,0.5,len); src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t0);
}
export function sfxBreak(kind){ if(!ac||muted) return; const t0=ac.currentTime; const o=ac.createOscillator(), g=ac.createGain();
  o.type=kind==='glass'?'triangle':'sawtooth'; o.frequency.setValueAtTime(kind==='glass'?1400:220,t0); o.frequency.exponentialRampToValueAtTime(kind==='glass'?500:60,t0+0.14);
  env(g,t0,0.005,kind==='glass'?0.12:0.16,0.16); o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0+0.18);
}
export function sfxPop(){ if(!ac||muted) return; const t0=ac.currentTime; const o=ac.createOscillator(), g=ac.createGain();
  o.type='sine'; o.frequency.setValueAtTime(320,t0); o.frequency.exponentialRampToValueAtTime(560,t0+0.07);
  env(g,t0,0.005,0.10,0.09); o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0+0.1);
}
export function sfxWin(){ if(!ac||muted) return; const t0=ac.currentTime; [523,659,784,1046].forEach((fr,i)=>{ const o=ac.createOscillator(), g=ac.createGain(); o.type='triangle'; o.frequency.value=fr; env(g,t0+i*0.11,0.01,0.14,0.22); o.connect(g); g.connect(ac.destination); o.start(t0+i*0.11); o.stop(t0+i*0.11+0.24); }); }
