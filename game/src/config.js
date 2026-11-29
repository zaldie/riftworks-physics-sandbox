// RIFTWORKS config: materials, tools, colours. Original game, no libraries.
export const W = 1280, H = 720;
export const MATERIALS = {
  wood:  { name:'Wood',  density:0.9, friction:0.55, rest:0.08, hp:60,  fill:'#c98a3d', edge:'#8a5a22', dark:'#a06c2a' },
  stone: { name:'Stone', density:2.2, friction:0.8,  rest:0.02, hp:220, fill:'#9aa3ad', edge:'#626b74', dark:'#7d868f' },
  glass: { name:'Glass', density:1.1, friction:0.25, rest:0.15, hp:18,  fill:'#aee6f5', edge:'#5fb6d6', dark:'#8fd0e8' },
  rubber:{ name:'Rubber',density:0.8, friction:0.9,  rest:0.85, hp:90,  fill:'#ef5d8f', edge:'#b72f5f', dark:'#d94f7e' },
  metal: { name:'Metal', density:3.2, friction:0.45, rest:0.25, hp:400, fill:'#f2b134', edge:'#a8741a', dark:'#d99a26' },
  ice:   { name:'Ice',   density:1.0, friction:0.03, rest:0.1,  hp:30,  fill:'#e8fbff', edge:'#9fd8e8', dark:'#cdeef7' },
};
export const TOOLS = [
  { id:'drag',    label:'Drag',    icon:'✥', key:'1' },
  { id:'box',     label:'Box',     icon:'▣', key:'2' },
  { id:'ball',    label:'Ball',    icon:'●', key:'3' },
  { id:'plank',   label:'Plank',   icon:'▬', key:'4' },
  { id:'tri',     label:'Wedge',   icon:'◢', key:'5' },
  { id:'wheel',   label:'Wheel',   icon:'◎', key:'6' },
  { id:'link',    label:'Link',    icon:'⛓', key:'7' },
  { id:'pin',     label:'Pin',     icon:'◉', key:'8' },
  { id:'bomb',    label:'Bomb',    icon:'✹', key:'9' },
  { id:'rift',    label:'Rift',    icon:'◌', key:'0' },
  { id:'rain',    label:'Rain',    icon:'☂', key:'R' },
  { id:'erase',   label:'Erase',   icon:'✕', key:'E' },
];
export const CHALLENGES = [
  { id:'demolish', name:'DEMOLITION', desc:'Score 600 destruction pts', target:600 },
  { id:'tower',    name:'SKY TOWER',  desc:'Stack a part above y-line 240', target:240 },
  { id:'bridge',   name:'GAP RUNNER', desc:'Get a wheel across the gap to the flag', target:1 },
  { id:'orbit',    name:'ORBIT TRAP', desc:'Keep 8 parts orbiting a Rift for 3s', target:8 },
];
