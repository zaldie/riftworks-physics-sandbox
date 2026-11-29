// Screenshot scenes: deterministic staged frames using the real engine.
// ?shot=cover | collapse | flight | win
import { stepWorld } from './engine.js';
function banner(t){ const el=document.getElementById('banner'); if(el) el.textContent=t; }
export function stageShot(name, world){
  const step=(secs)=>{ for(let i=0;i<secs*60;i++){ stepWorld(world,1/60); world.update(1/60); } };
  if(name==='collapse'){
    banner('💥 MID-COLLAPSE! — the castle is coming down… hit ⏪ REWIND to undo it!');
    world.sceneCastle(); step(0.5);
    world.explode(330, world.groundY-60, 150); step(0.38);
    return;
  }
  if(name==='flight'){
    banner('🌉 GAP RUNNER — the RIFT ROVER is mid-flight over the gap to the FLAG!');
    world.sceneBridge();
    step(0.3);
    // launch only the rover (its body, wheels, crate, balloon sit at x 180-310, low)
    for(const b of world.bodies){ if(!b.isStatic && b.x>160 && b.x<330 && b.y>world.groundY-140){ b.sleeping=false; b.x+=360; b.y-=215; b.vx=340; b.vy=-170; b.angle=-0.15; } }
    for(let i=0;i<3;i++) world.box(560+i*130, world.groundY-58, 140, 18, 'wood', {angle: i===2?0.22:0.02});
    world.ball(760,230,22,'rubber'); world.box(850,190,40,40,'glass');
    step(0.18);
    world.paused=true; // freeze the mid-flight frame for the screenshot
    return;
  }
  if(name==='win'){
    banner('🏆 Challenge result — DEMOLITION COMPLETE! +500');
    world.sceneCastle(); world.challenge='demolish'; step(0.5);
    world.explode(330, world.groundY-60, 150); step(0.3);
    world.destruction=640; world.winChallenge('DEMOLITION COMPLETE!');
    step(0.1);
    return;
  }
  // cover default
  world.sceneCastle(); step(1.2);
  const ball=world.bodies.find(b=>b.shape==='circle'&&b.r===30); if(ball){ ball.vx=240; }
  step(0.4);
}
