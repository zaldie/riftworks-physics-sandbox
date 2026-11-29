// RIFTWORKS world: bodies, terrain, demo scenes, challenges, explosions, rewind history.
import { makeBody, local } from './engine.js';
import { MATERIALS, W, H } from './config.js';
export class World {
  constructor(){
    this.bodies=[]; this.joints=[]; this.rifts=[]; this.particles=[]; this.floaters=[]; this.rings=[]; this.flash=0;
    this.onBoom=null; this.onBreak=null;
    this.gravity=1; this.wind=0; this.paused=false; this.slowmo=false;
    this.score=0; this.destruction=0; this.maxHeight=9999; this.time=0; this.shake=0;
    this.challenge=null; this.challengeDone=false; this.orbitTimer=0; this.history=[]; this.histTimer=0;
    this.stats={ jointsBroken:0, breakBody:(b)=>this.breakBody(b) };
    this.groundY=648;
  }
  spawnSparks(x,y,n,color){ for(let i=0;i<n;i++){ const a=Math.random()*6.28, sp=60+Math.random()*260; this.particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-60,life:0.5+Math.random()*0.5,t:0,color,size:2+Math.random()*3}); } }
  add(b){ // hard part cap: past ~240 dynamic parts the solver can no longer hold 60fps — refuse politely instead of melting
    if(!b.isStatic && this.bodies.filter(x=>!x.isStatic).length>=240){ this.floaters.push({x:640,y:110,text:'⚠ PART LIMIT (240) — erase something first!',t:0,life:1.6,color:'#ffd166'}); return b; }
    this.bodies.push(b); return b; }
  mat(key){ return MATERIALS[key]; }
  box(x,y,w,h,key='wood',o={}){ return this.add(makeBody(o.shape||'box',x,y,{w,h,mat:MATERIALS[key],matKey:key,...o})); }
  ball(x,y,r,key='rubber',o={}){ return this.add(makeBody('circle',x,y,{r,mat:MATERIALS[key],matKey:key,...o})); }
  staticBox(x,y,w,h,o={}){ return this.add(makeBody('box',x,y,{w,h,isStatic:true,color:'#3d4b3a',...o})); }
  link(a,b,breakable=true){ const pa={x:0,y:0}; this.joints.push({a,b,ax:0,ay:0,bx:0,by:0,rest:Math.hypot(b.x-a.x,b.y-a.y),stiff:0.9,breakable,breakDist:30}); }
  linkAt(a,b,ax,ay,bx,by,breakable=true){ this.joints.push({a,b,ax,ay,bx,by,rest:Math.hypot(0,0)+Math.hypot((b.x+bx)-(a.x+ax),(b.y+by)-(a.y+ay)),stiff:0.9,breakable,breakDist:34}); }
  clear(){ this.bodies=[]; this.joints=[]; this.rifts=[]; this.particles=[]; this.flags=[]; this.destruction=0; this.score=0; this.maxHeight=9999; this.challengeDone=false; this.orbitTimer=0; this.history=[]; }
  terrain(){
    this.staticBox(W/2,this.groundY+36,W,72,{color:'#43543e'});
    // side walls + ceiling (reverse gravity must not lose parts off the top)
    this.staticBox(-20,H/2,40,H*2,{color:'#2b3629'}); this.staticBox(W+20,H/2,40,H*2,{color:'#2b3629'});
    this.staticBox(W/2,-30,W,40,{color:'#2b3629'});
  }
  // ---- Demo scene: castle + rover + rift, alive from first frame ----
  sceneCastle(){
    this.clear(); this.terrain();
    const gy=this.groundY;
    // castle: two clean stacked towers + spanning plank + glass turrets (no spawn overlap)
    for(let row=0;row<4;row++){ const y=gy-20-row*40;
      this.box(280,y,80,40,'stone'); this.box(412,y,80,40,row%2?'wood':'stone'); }
    this.box(346,gy-160-13,212,26,'wood');
    const tur1=this.box(264,gy-186-30,36,60,'glass'); const tur2=this.box(428,gy-186-30,36,60,'glass');
    this.box(346,gy-186-11,110,22,'metal',{label:'★ RIFT CASTLE ★'});
    // pyramid right
    let pyrTop=null;
    for(let row=0;row<4;row++){ const n=4-row, y=gy-20-row*40; for(let i=0;i<n;i++){ const bx=this.box(880+i*48-row*24,y,44,38,row===3?'glass':'wood'); if(row===3) pyrTop=bx; } }
    // flags are TIED to their turret/top block: if the block falls or breaks, its flag goes with it
    this.flags=[{body:tur1,dx:0,dy:-30,color:'#ff4757'},{body:tur2,dx:0,dy:-30,color:'#ffa502'},{body:pyrTop,dx:0,dy:-19,color:'#2ed573'}];
    // structures start asleep: rock-stable until a real hit, bomb or drag wakes them
    for(const b of this.bodies) if(!b.isStatic && (b.shape==='box')) { b.sleeping=true; b.vx=b.vy=b.av=0; }
    // rover vehicle centre-right on ground
    this.buildRover(620,gy-54);
    // wrecking ball hanging
    const anchor=this.staticBox(1080,110,26,26,{color:'#222'});
    const ball=this.ball(1080,300,30,'metal'); ball.hp=9999;
    this.joints.push({a:anchor,b:ball,ax:0,ay:10,bx:0,by:-24,rest:165,stiff:1,breakable:false});
    // rift in sky with orbiting debris
    this.rifts.push({x:1010,y:210,radius:190,strength:1});
    for(let i=0;i<6;i++){ const a=i/6*6.28; const d=this.ball(1010+Math.cos(a)*102,210+Math.sin(a)*102,15,i%2?'glass':'rubber'); d.vx=-Math.sin(a)*250; d.vy=Math.cos(a)*250; d.hp=99999; d.maxHp=99999; }
    // scattered balls left of the castle, clear of the rover
    this.ball(120,gy-24,24,'rubber'); this.ball(165,gy-18,18,'glass'); this.box(130,gy-72,50,30,'glass');
    this.floaters.push({x:250,y:330,text:'BUILD IT. BREAK IT. REWIND IT.',t:0,life:4,color:'#fff'});
  }
  buildRover(x,y){
    const body=this.box(x,y,120,30,'metal',{label:'RIFT ROVER'});
    const w1=this.add(makeBody('wheel',x-42,y+30,{r:22,mat:MATERIALS.rubber,matKey:'rubber'}));
    const w2=this.add(makeBody('wheel',x+42,y+30,{r:22,mat:MATERIALS.rubber,matKey:'rubber'}));
    this.joints.push({a:body,b:w1,ax:-42,ay:14,bx:0,by:0,rest:16,stiff:1,breakable:false});
    this.joints.push({a:body,b:w2,ax:42,ay:14,bx:0,by:0,rest:16,stiff:1,breakable:false});
    const crate=this.box(x,y-36,52,38,'wood'); this.link(crate,body,false);
    const balloon=this.ball(x-30,y-110,26,'rubber',{isBalloon:true,color:'#ffcf3f'}); balloon.mat=MATERIALS.rubber;
    this.joints.push({a:crate,b:balloon,ax:-10,ay:-16,bx:0,by:20,rest:44,stiff:0.6,breakable:false});
    return {body,w1,w2};
  }
  sceneBridge(){
    this.clear(); this.flags=[];
    this.staticBox(W/2,-30,W,40,{color:'#2b3629'}); this.staticBox(-20,H/2,40,H*2,{color:'#2b3629'}); this.staticBox(W+20,H/2,40,H*2,{color:'#2b3629'});
    // cliffs with gap + a pit floor far below so the chasm reads clearly
    this.staticBox(240,this.groundY+36,480,72,{color:'#5d7050'});
    this.staticBox(1040,this.groundY+36,480,72,{color:'#5d7050'});
    this.staticBox(640,712,340,26,{color:'#1d2a1a'});
    // flag on right cliff
    this.staticBox(1160,this.groundY-50,10,100,{color:'#ddd'});
    const flagBlk=this.box(1185,this.groundY-92,52,26,'rubber',{label:'FLAG',color:'#ff4757'});
    this.flags=[{body:flagBlk,dx:-25,dy:-13,color:'#ff4757'}];
    // planks + rover on left
    for(let i=0;i<4;i++) this.box(430+i*8,this.groundY-120-i*2,150,18,'wood',{angle:0});
    for(let row=0;row<3;row++) this.box(120,this.groundY-22-row*44,70,42,'stone');
    for(const b of this.bodies) if(!b.isStatic && b.shape==='box'){ b.sleeping=true; b.vx=b.vy=b.av=0; }
    this.buildRover(240,this.groundY-54);
    this.challenge='bridge';
  }
  sceneCollapse(){
    this.sceneCastle();
    this.explode(360,this.groundY-120,170);
    const b=this.ball(700,120,34,'metal'); b.vx=-120; b.vy=60;
  }
  explode(x,y,power=170){
    if(this.onBoom) this.onBoom();
    this.flash=0.55; this.rings.push({x,y,r:10,t:0,life:0.45});
    this.shake=Math.min(18,power/10);
    this.spawnSparks(x,y,42,'#ffb347'); this.spawnSparks(x,y,24,'#ff5d5d');
    for(let i=0;i<10;i++) this.particles.push({x:x+(Math.random()-0.5)*70,y:y+(Math.random()-0.5)*40,vx:(Math.random()-0.5)*40,vy:-40-Math.random()*60,life:1.1+Math.random()*0.7,t:0,color:'#8d99ae',size:10+Math.random()*14,smoke:true});
    this.floaters.push({x,y:y-40,text:'BOOM!',t:0,life:1.1,color:'#ffd166'});
    for(const b of [...this.bodies]){
      if(b.inv===0) continue; const dx=b.x-x, dy=b.y-y, d=Math.hypot(dx,dy)||1;
      if(d<power*2.2){ b.sleeping=false; b.sleepT=0; const f=(1-d/(power*2.2))*power*7; b.vx+=dx/d*f; b.vy+=dy/d*f-120; b.av+=(Math.random()-0.5)*8;
        if(b.isBomb && b.x!==x) setTimeout(()=>{},0);
        this.damageExplosion(b,(1-d/(power*2.2))*160);
      }
    }
    this.destruction+=120; this.score+=120;
  }
  damageExplosion(b,amt){ if(b.isStatic) return; b.hp-=amt*0.55; if(b.hp<=0) this.breakBody(b); }
  breakBody(b){
    const i=this.bodies.indexOf(b); if(i<0) return; this.bodies.splice(i,1);
    if(b.isBomb && !b._exploded){ b._exploded=true; this.explode(b.x,b.y,180); return; }
    if(this.onBreak) this.onBreak(b.matKey);
    this.joints=this.joints.filter(j=>j.a!==b&&j.b!==b);
    const pts=b.matKey==='glass'?90:b.matKey==='wood'?50:30; this.destruction+=pts; this.score+=pts;
    this.spawnSparks(b.x,b.y,b.matKey==='glass'?18:10,b.mat?b.mat.fill:'#fff');
    this.floaters.push({x:b.x,y:b.y-20,text:'+'+pts,t:0,life:0.9,color:'#ffe08a'});
  }
  checkBombs(){
    // bombs detonate on hard IMPACT (via damage->breakBody), never just for falling fast
    for(const b of [...this.bodies]) if(b.isBomb && (Math.abs(b.vx)+Math.abs(b.vy)>1500)){ this.bodies.splice(this.bodies.indexOf(b),1); this.explode(b.x,b.y,180); }
  }
  snapshot(){
    // joints are stored by body ID so links to STATIC anchors (wrecking ball) survive a rewind too
    const dyn=this.bodies.filter(b=>!b.isStatic||b.pinned);
    return JSON.stringify({b:dyn.map(b=>[b.shape,b.x,b.y,b.angle,b.vx,b.vy,b.av,b.w,b.h,b.r,b.matKey,b.hp,b.isBomb?1:0,b.isBalloon?1:0,b.id,b.label||'',b.pinned?1:0,b.sleeping?1:0]), j:this.joints.map(j=>[j.a.id,j.b.id,j.ax,j.ay,j.bx,j.by,j.rest,j.breakable?1:0]), r:this.rifts, s:this.score, d:this.destruction, f:(this.flags||[]).filter(f=>f.body).map(f=>[f.body.id,f.dx,f.dy,f.color])});
  }
  restore(snap){
    const d=JSON.parse(snap); const statics=this.bodies.filter(b=>b.isStatic&&!b.pinned);
    const byId=new Map(); for(const s of statics) byId.set(s.id,s);
    this.bodies=[...statics];
    const dyn=d.b.map(a=>{ const b=makeBody(a[0],a[1],a[2],{w:a[7],h:a[8],r:a[9],mat:MATERIALS[a[10]],matKey:a[10],hp:a[11]}); b.angle=a[3]; b.vx=a[4]; b.vy=a[5]; b.av=a[6]; b.isBomb=!!a[12]; b.isBalloon=!!a[13]; b.id=a[14]; b.label=a[15]||undefined; if(a[16]){ b.pinned=true; b.isStatic=true; b.inv=0; b.invI=0; } if(a[17]) b.sleeping=true; byId.set(b.id,b); return b; });
    this.bodies.push(...dyn);
    this.joints=d.j.map(j=>({a:byId.get(j[0]),b:byId.get(j[1]),ax:j[2],ay:j[3],bx:j[4],by:j[5],rest:j[6],stiff:0.9,breakable:!!j[7],breakDist:34})).filter(j=>j.a&&j.b);
    this.rifts=d.r; this.score=d.s; this.destruction=d.d;
    this.flags=(d.f||[]).map(f=>({body:byId.get(f[0]),dx:f[1],dy:f[2],color:f[3]})).filter(f=>f.body);
    this.floaters.push({x:640,y:120,text:'⏪ REWOUND!',t:0,life:1.4,color:'#7ef0ff'});
  }
  recordHistory(dt){
    this.histTimer+=dt; if(this.histTimer>0.12){ this.histTimer=0; this.history.push(this.snapshot()); if(this.history.length>84) this.history.shift(); }
  }
  rewind(){ if(this.history.length>3){ const s=this.history[0]; this.history=[]; this.restore(s); } }
  update(dt){
    this.time+=dt;
    // safety net: a part that somehow leaves the world (or goes NaN) is vaporised with sparks — it must NEVER fall forever
    for(const b of [...this.bodies]){ if(b.isStatic) continue; if(!isFinite(b.x)||!isFinite(b.y)||b.y>1200||b.y<-700||b.x<-700||b.x>1980){ this.bodies.splice(this.bodies.indexOf(b),1); this.joints=this.joints.filter(j=>j.a!==b&&j.b!==b); this.spawnSparks(Math.max(0,Math.min(1280,b.x||640)),Math.max(0,Math.min(700,b.y||300)),8,'#c0c8d8'); } }
    this.flash=Math.max(0,this.flash-dt*1.6);
    for(const r of this.rings){ r.t+=dt; r.r+=620*dt; } this.rings=this.rings.filter(r=>r.t<r.life);
    // motion trails for anything moving fast
    for(const b of this.bodies){
      const sp=Math.abs(b.vx)+Math.abs(b.vy);
      if(sp>340){ (b.trail??=[]).push({x:b.x,y:b.y}); if(b.trail.length>9) b.trail.shift(); }
      else if(b.trail && b.trail.length) b.trail.shift();
    }
    // rift sparkle stream
    if(this.rifts.length && Math.random()<0.5){ const r=this.rifts[Math.floor(Math.random()*this.rifts.length)]; const a=Math.random()*6.28; this.particles.push({x:r.x+Math.cos(a)*r.radius*0.8,y:r.y+Math.sin(a)*r.radius*0.8,vx:-Math.sin(a)*70,vy:Math.cos(a)*70,life:0.7,t:0,color:'#7ef0ff',size:2.4}); }
    for(const p of this.particles){ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=500*dt; }
    this.particles=this.particles.filter(p=>p.t<p.life);
    for(const f of this.floaters) f.t+=dt; this.floaters=this.floaters.filter(f=>f.t<f.life);
    this.shake=Math.max(0,this.shake-dt*30);
    for(const b of this.bodies) if(!b.isStatic) this.maxHeight=Math.min(this.maxHeight,b.y);
    this.checkBombs();
    // challenges
    if(this.challenge==='demolish' && this.destruction>=600) this.winChallenge('DEMOLITION COMPLETE!');
    // tower: a part must be STACKED above the line (slow, unsupported-by-rift) — orbiting debris must not auto-win it
    if(this.challenge==='tower'){ for(const b of this.bodies){ if(b.isStatic||b.y>=240||!b.sleeping) continue; const inRift=this.rifts.some(r=>Math.hypot(r.x-b.x,r.y-b.y)<r.radius); if(!inRift){ this.winChallenge('SKY TOWER COMPLETE!'); break; } } }
    if(this.challenge==='bridge'){ for(const b of this.bodies) if(b.shape==='wheel'&&b.x>1120&&b.y<this.groundY) this.winChallenge('GAP RUNNER COMPLETE!'); }
    if(this.challenge==='orbit'){ const n=this.bodies.filter(b=>b.orbiting>0.4).length; if(n>=8){ this.orbitTimer+=dt; if(this.orbitTimer>3) this.winChallenge('ORBIT TRAP COMPLETE!'); } else this.orbitTimer=0; }
  }
  winChallenge(text){ if(this.challengeDone) return; this.challengeDone=true; this.score+=500; this.floaters.push({x:640,y:200,text:'🏆 '+text+'  +500',t:0,life:3.5,color:'#7CFC9A'}); this.spawnSparks(640,260,60,'#7CFC9A'); }
}
