/* Original isometric voxel portfolio — rendered in a deliberately low-resolution canvas. */
(() => {
 'use strict';
 const canvas=document.getElementById('world-canvas'), ctx=canvas.getContext('2d'), W=canvas.width,H=canvas.height,N=14,SX=18.5,SY=9.1,SZ=17,OX=300,OY=204;
 ctx.imageSmoothingEnabled=false;
 const places=[
 {id:'work',name:'Project Lab',short:'Work',x:1.1,y:1.3,w:3.0,d:2.65,h:2.05,roof:'#a997e1',wall:'#e9dced',trim:'#675697',pos:[2.6,4.55],color:'#c8b2ff',icon:'▥',desc:'Five data, GenAI and engineering projects.',link:'Explore projects'},
 {id:'skills',name:'Skill Library',short:'Skills',x:5.55,y:1.3,w:2.9,d:2.65,h:2.1,roof:'#69c6a5',wall:'#e1efe0',trim:'#448e7d',pos:[7,4.55],color:'#8ee7b6',icon:'⌘',desc:'Python, SQL, machine learning, LLMs and tools.',link:'Explore toolkit'},
 {id:'experience',name:'Studio',short:'Experience',x:10.0,y:1.3,w:2.8,d:2.65,h:2.05,roof:'#eaa277',wall:'#f7e1bf',trim:'#b96e61',pos:[11.4,4.55],color:'#ffb88c',icon:'▣',desc:'My training, data analytics and AI project experience.',link:'View experience'},
 {id:'about',name:'Sneha’s Home',short:'About',x:1.15,y:9.25,w:2.9,d:2.65,h:1.9,roof:'#e49db3',wall:'#f5e2e8',trim:'#ab697d',pos:[2.6,8.5],color:'#f0b4cf',icon:'♡',desc:'Get to know me, my interests and background.',link:'About me'},
 {id:'certificates',name:'Certificate Hall',short:'Certificates',x:5.55,y:9.25,w:2.95,d:2.7,h:2.05,roof:'#e1ba72',wall:'#f4ead0',trim:'#a28a44',pos:[7,8.5],color:'#f3d28e',icon:'✦',desc:'Explore my professional certificates and credentials.',link:'View certificates'},
 {id:'contact',name:'Post Office',short:'Contact',x:10.0,y:9.25,w:2.8,d:2.65,h:1.95,roof:'#80afd3',wall:'#dfedf5',trim:'#517fa5',pos:[11.4,8.5],color:'#a2d0ff',icon:'✉',desc:'Get in touch via email, LinkedIn or GitHub.',link:'Contact me'}
 ];
 const palette={grass:'#80ae78',grass2:'#8db882',grass3:'#79a873',grass4:'#98c189',dirt:'#927562',side:'#765b58',stone:'#655a6f',path:'#d4b995',pathLight:'#e3c9a5',water:'#6dbfbf'};
 let rot=0,night=false,selected=null,player={x:7.1,y:6.5,dir:1},route=[],last=0,keys=new Set(),dirty=true,frame=0,terrainFaces=[],objects=[];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function rng(a,b,c=0){let x=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return x-Math.floor(x)}
 function shade(hex,amt){const n=parseInt(hex.slice(1),16);const r=Math.min(255,Math.max(0,(n>>16)+amt)),g=Math.min(255,Math.max(0,((n>>8)&255)+amt)),b=Math.min(255,Math.max(0,(n&255)+amt));return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
 function nightColor(hex){if(!night)return hex;const n=parseInt(hex.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255;return '#'+((1<<24)+(Math.round(r*.56+22)<<16)+(Math.round(g*.58+23)<<8)+Math.round(b*.69+39)).toString(16).slice(1)}
 function rotate(x,y){for(let i=0;i<rot;i++){[x,y]=[N-y,x]}return [x,y]}
 function inverseDelta(x,y){for(let i=0;i<rot;i++){[x,y]=[y,-x]}return [x,y]}
 function p(x,y,z=0){let [a,b]=rotate(x,y);return [OX+(a-b)*SX,OY+(a+b-N)*SY-z*SZ]}
 function rp(x,y,z=0){return [OX+(x-y)*SX,OY+(x+y-N)*SY-z*SZ]}
 function poly(points,color,edge=false){ctx.beginPath();points.forEach(([x,y],i)=>{x=Math.round(x);y=Math.round(y);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y)});ctx.closePath();ctx.fillStyle=nightColor(color);ctx.fill();if(edge){ctx.strokeStyle=nightColor(shade(color,-18));ctx.lineWidth=.8;ctx.stroke()}}
 function face(points,color,edge=false){poly(points.map(v=>rp(...v)),color,edge)}
 function flat(x,y,w,d,z,color,edge=false){poly([p(x,y,z),p(x+w,y,z),p(x+w,y+d,z),p(x,y+d,z)],color,edge)}
 function box(x,y,w,d,z,h,top,side1=null,side2=null,edge=true){const pts=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(v=>rotate(...v));let a=Math.min(...pts.map(k=>k[0])),b=Math.min(...pts.map(k=>k[1])),c=Math.max(...pts.map(k=>k[0])),e=Math.max(...pts.map(k=>k[1])),t=z+h;face([[c,b,z],[c,e,z],[c,e,t],[c,b,t]],side1||shade(top,-30),edge);face([[a,e,z],[c,e,z],[c,e,t],[a,e,t]],side2||shade(top,-48),edge);face([[a,b,t],[c,b,t],[c,e,t],[a,e,t]],top,edge)}
 function billboard(x,y,z,sprite,w,h){let [px,py]=p(x,y,z);ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,Math.round(px-w/2),Math.round(py-h),w,h)}
 function makeSprite(){
  const c=document.createElement('canvas');c.width=24;c.height=32;let g=c.getContext('2d');
  const tile=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  // Pixel doll: hand-authored silhouette, long dark hair, lilac jacket, tiny computer.
  tile(7,1,10,2,'#342b45');tile(5,3,14,4,'#342b45');tile(4,6,16,10,'#3d304a');tile(3,12,5,9,'#3d304a');tile(16,11,5,10,'#3d304a');
  tile(6,4,12,2,'#765268');tile(5,6,3,9,'#6c495e');tile(17,5,2,13,'#62465a');
  tile(8,6,8,2,'#deb28b');tile(7,8,10,7,'#eac39a');tile(8,15,8,2,'#eac39a');tile(9,5,6,2,'#453346');tile(7,7,2,2,'#453346');tile(15,7,3,3,'#453346');
  tile(8,10,3,2,'#3c3042');tile(14,10,3,2,'#3c3042');tile(9,10,1,1,'#fff9eb');tile(15,10,1,1,'#fff9eb');tile(8,13,2,1,'#e49c95');tile(15,13,2,1,'#e49c95');tile(11,14,3,1,'#a96c77');tile(17,6,2,2,'#f5c3d0');tile(18,5,1,4,'#f4d698');
  tile(8,17,8,2,'#d7c5ef');tile(6,19,12,6,'#9b83ca');tile(6,19,3,6,'#aa92d9');tile(14,19,4,6,'#8169b6');tile(10,19,4,5,'#f5e6c9');tile(4,19,3,5,'#9b83ca');tile(17,19,3,5,'#8b73bd');tile(4,23,3,2,'#eac39a');tile(17,23,3,2,'#eac39a');
  tile(7,24,10,2,'#ae95cf');tile(7,26,5,4,'#f5e3c3');tile(13,26,4,4,'#decbaa');tile(6,30,6,2,'#584355');tile(13,30,6,2,'#584355');tile(5,21,7,5,'#776b9c');tile(6,21,6,4,'#b7b4e5');tile(8,22,2,1,'#e4e2f7');
  return c;
 }
 const sprite=makeSprite(),profile=document.getElementById('profile-sprite');profile.getContext('2d').drawImage(sprite,0,0);
 function add(x,y,fn,z=0){objects.push({x,y,z,fn})}
 // Orthographic voxel terrain with textured grass, paths and strata cutaway.
 function tileType(x,y){if(y>=6&&y<=7)return 'road';if([2,6,7,11].includes(x)&&(y>=4&&y<=5||y===8))return 'walk';if(x>=0&&x<=1&&y>=4&&y<=5)return 'pond';if(x>=12&&x<=13&&y>=8&&y<=9)return 'pond';return 'grass'}
 function terrain(){
  // Island side walls and cutaway blocks.
  box(0,0,N,N,-1.95,1.95,'#84af79','#80695f','#675961',false);
  box(.15,.15,N-.3,N-.3,-2.25,.4,'#716170','#67576b','#594e64',true);
  // Project visible cliff faces on the near side, with block seams and stone seams.
  for(let i=0;i<N;i++){
    const r1=rng(i,5),r2=rng(i,8);
    face([[N,i,-.2],[N,i+1,-.2],[N,i+1,-1.92],[N,i,-1.92]],shade('#9a7860',Math.floor(r1*22-10)));
    face([[i,N,-.2],[i+1,N,-.2],[i+1,N,-1.92],[i,N,-1.92]],shade('#775d57',Math.floor(r2*30-8)));
    face([[N,i+.06,-.72],[N,i+.94,-.72],[N,i+.94,-.82],[N,i+.06,-.82]],'#6b615d');
    face([[i+.06,N,-1.1],[i+.92,N,-1.1],[i+.92,N,-1.19],[i+.06,N,-1.19]],'#554b59');
    if(i%3===1){face([[N,i+.26,-1.15],[N,i+.62,-1.15],[N,i+.62,-1.5],[N,i+.26,-1.5]],'#b2987e');face([[i+.15,N,-.45],[i+.48,N,-.45],[i+.48,N,-.67],[i+.15,N,-.67]],'#a28a76')}
  }
  const t=[];for(let x=0;x<N;x++)for(let y=0;y<N;y++){let [a,b]=rotate(x+.5,y+.5);t.push({x,y,depth:a+b})}t.sort((a,b)=>a.depth-b.depth);
  for(let {x,y} of t){const typ=tileType(x,y);let r=rng(x,y);let color=typ==='road'||typ==='walk'?shade(palette.path,Math.floor(r*20-10)):typ==='pond'?shade(palette.water,Math.floor(r*25-8)):[palette.grass,palette.grass2,palette.grass3,palette.grass4][Math.floor(r*4)];flat(x,y,1.015,1.015,0,color,false);
   if(typ==='road'||typ==='walk'){if(r>.25)flat(x+.13,y+.26,.62,.08,.012,shade(color,15));if(r>.62)flat(x+.24,y+.68,.35,.06,.012,shade(color,-17))}
   else if(typ==='pond'){flat(x+.1,y+.2,.72,.09,.014,'#a5e2dc');if(r>.45)flat(x+.15,y+.62,.43,.09,.015,'#458f98')}
   else{if(r>.5)flat(x+.13,y+.37,.14,.07,.02,shade(color,28));if(r>.66)flat(x+.62,y+.72,.13,.09,.02,shade(color,-26));if(r<.2)flat(x+.25,y+.14,.1,.1,.02,'#c2d9a2')}
  }
  // Border trim and stone stepping points at bridge entrances.
  for(let i=0;i<N;i++){flat(i,0,1,.11,.02,'#628c65');flat(0,i,.11,1,.02,'#628c65');flat(i,N-.1,1,.11,.02,'#a5c68d');flat(N-.1,i,.11,1,.02,'#a5c68d')}
 }
 function windowOnY(x,y,z,w,h,trim,dir=1){const base=dir===1?y:y-.06;box(x-.04,base,w+.08,.06,z-.05,h+.1,trim,null,null,false);box(x,dir===1?y+.04:y-.105,w,.065,z,h,night?'#ffe3a1':'#86bace',null,null,false);box(x+w*.46,dir===1?y+.105:y-.12,.045,.015,z,h,'#eef0e2',null,null,false);box(x,dir===1?y+.105:y-.12,w,.015,z+h*.47,.04,'#eef0e2',null,null,false)}
 function windowOnX(x,y,z,w,h,trim,dir=1){let base=dir===1?x:x-.06;box(base,y-.04,.06,w+.08,z-.05,h+.1,trim,null,null,false);box(dir===1?x+.04:x-.105,y,.065,w,z,h,night?'#ffda8f':'#76a5bf',null,null,false);box(dir===1?x+.1:x-.12,y+w*.46,.015,.045,z,h,'#f4f1e1',null,null,false)}
 function building(q){
  const {x,y,w,d,h,roof,wall,trim,id}=q;
  box(x-.12,y-.12,w+.24,d+.24,0,.17,'#c5b9a6','#a1978d','#a99b8c');box(x,y,w,d,.17,h,wall,shade(wall,-25),shade(wall,-40));
  box(x-.04,y-.04,w+.08,d+.08,.18,.16,trim,shade(trim,-12),shade(trim,-25),false);
  // Draw only visible facade details, so the backs are fully modeled at every quarter turn.
  const sy=rot===0||rot===3?1:-1,sx=rot===0||rot===1?1:-1,wy=sy===1?y+d:y,wx=sx===1?x+w:x;
  windowOnY(x+.28,wy,h*.43,.55,.57,trim,sy);windowOnY(x+w-.83,wy,h*.43,.55,.57,trim,sy);
  windowOnX(wx,y+.4,h*.43,.55,.57,trim,sx);windowOnX(wx,y+d-.93,h*.43,.55,.57,trim,sx);
  const baseY=sy===1?wy:wy-.09,doorY=sy===1?wy+.04:wy-.12,handleY=sy===1?wy+.124:wy-.145,stepY=sy===1?wy+.13:wy-.4;
  box(x+w*.40,baseY,.64,.09,.16,1.09,trim,null,null,false);box(x+w*.40+.1,doorY,.44,.08,.23,.88,'#655973',null,null,false);box(x+w*.40+.37,handleY,.055,.025,.64,.08,'#f9dba0',null,null,false);box(x+w*.40-.06,stepY,.76,.27,0,.14,'#c1aaa1',null,null,false);
  // Layered stepped roofs — voxel geometry, not a flat image.
  if(id==='work'){
   box(x-.19,y-.19,w+.38,d+.38,h+.17,.2,shade(roof,-17),shade(roof,-34),shade(roof,-42));box(x-.12,y-.12,w+.24,d+.24,h+.37,.22,roof,shade(roof,-22),shade(roof,-34));
   box(x+.25,y+.3,1.25,1.15,h+.59,.1,'#525678');box(x+.34,y+.39,1.07,.98,h+.69,.08,'#a7dcdf');
   box(x+w-.6,y+.24,.25,.25,h+.59,.62,'#b1a5d7');box(x+w-.69,y+.15,.42,.42,h+1.14,.12,'#e7d9f7');
  }else if(id==='certificates'){
   box(x-.2,y-.2,w+.4,d+.4,h+.17,.19,roof,shade(roof,-22),shade(roof,-41));
   box(x+.1,y+.1,w-.2,d-.2,h+.36,.2,'#f0d491');box(x+.5,y+.5,w-1,d-1,h+.56,.26,'#ebba67');box(x+.88,y+.85,w-1.76,d-1.7,h+.82,.27,'#e7b060');
   box(x+w*.42,y+d+.10,.18,.25,.17,h-.12,'#c8b38b');box(x+w*.76,y+d+.1,.18,.25,.17,h-.12,'#c8b38b')
  }else{
   const levels=4;
   for(let i=0;i<levels;i++){let k=i*.31;box(x-.22+k,y-.17,w+.44-2*k,d+.34,h+.17+i*.235,.235,shade(roof,i*6),shade(roof,-21+i*5),shade(roof,-38+i*4),true)}
   if(id==='about'||id==='experience'){box(x+w-.78,y+.4,.38,.36,h+.8,.75,'#cbb5ac');box(x+w-.85,y+.33,.52,.5,h+1.55,.12,'#9e817e')}
   if(id==='skills'){box(x+w*.42,y+d+.03,.6,.085,h*.75,.18,'#f6ecc8',null,null,false)}
   if(id==='contact'){box(x+w+.23,y+d-.1,.32,.32,0,.65,'#b06f8d');box(x+w+.19,y+d-.12,.4,.35,.65,.14,'#e3abbd');}
  }
 }
 function tree(x,y,size,type='green'){
  const wood='#9f795e',colors=type==='pink'?['#c688a2','#ebb2c9','#f1cad5']:type==='purple'?['#8578b5','#b4a3d3','#d1c4e5']:['#4d9172','#75b28a','#a2c894'];
  box(x-.13*size,y-.13*size,.26*size,.26*size,0,.83*size,wood,null,null,true);
  box(x-.48*size,y-.43*size,.96*size,.86*size,.55*size,.42*size,colors[0],null,null,true);
  box(x-.61*size,y-.53*size,1.22*size,1.06*size,.92*size,.43*size,colors[1],null,null,true);
  box(x-.4*size,y-.38*size,.8*size,.76*size,1.35*size,.45*size,colors[2],shade(colors[2],-22),shade(colors[2],-35),true);
  box(x-.22*size,y-.19*size,.42*size,.38*size,1.8*size,.22*size,shade(colors[2],9),null,null,false)
 }
 function flower(x,y,c){box(x,y,.08,.08,0,.26,'#4d875f',null,null,false);box(x-.09,y-.07,.25,.23,.24,.15,c,shade(c,-10),shade(c,-24),false);box(x-.02,y-.01,.1,.1,.39,.06,'#f6d18b',null,null,false)}
 function lantern(x,y){box(x-.1,y-.1,.2,.2,0,.09,'#6b6877');box(x-.055,y-.055,.11,.11,.09,.85,'#66556d');box(x-.18,y-.18,.36,.36,.94,.31,night?'#ffe7a2':'#f5d69a','#d9aa73','#c29d7b');box(x-.23,y-.23,.46,.46,1.25,.1,'#645b77');box(x-.16,y-.16,.32,.32,1.35,.1,'#7a638d')}
 function bench(x,y){box(x,y,.12,.45,0,.27,'#706777');box(x+.75,y,.12,.45,0,.27,'#706777');box(x-.1,y,.99,.45,.28,.1,'#c69f76');box(x-.1,y+.38,.99,.10,.39,.26,'#aa865f')}
 function pond(x,y){for(let i=0;i<3;i++){flat(x+.25+i*.3,y+.25+(i%2)*.6,.14,.19,.03,'#86ab75');flat(x+.27+i*.3,y+.32+(i%2)*.6,.09,.07,.04,'#ecd4ac')}}
 function setup(){
  objects=[];places.forEach(q=>add(q.x+q.w/2,q.y+q.d/2,()=>building(q)));
  const trees=[[.48,.72,1.3,'pink'],[4.5,.66,1.22,'green'],[9.2,.65,1.2,'purple'],[13.3,.75,1.1,'green'],[.6,8.4,1.15,'green'],[4.75,10.55,1.05,'pink'],[9.15,11.9,1.16,'purple'],[13.36,12.6,1.2,'pink'],[.7,13.1,1.17,'purple'],[4.35,13.17,.94,'green'],[9.7,13.2,1.02,'green'],[13.37,5.1,1.1,'green']];
  trees.forEach(([x,y,s,t])=>add(x,y,()=>tree(x,y,s,t)));
  [[4.3,4.77],[8.9,4.8],[4.4,8.4],[8.95,8.4],[12.3,6.1],[1.9,6.1]].forEach(([x,y])=>add(x,y,()=>lantern(x,y)));
  [[3.2,5.0],[8.0,8.1],[11.2,5.1]].forEach(([x,y])=>add(x+.4,y+.2,()=>bench(x,y)));
  for(let i=0;i<54;i++){let x=.25+rng(i,70)*13.5,y=.25+rng(i,19)*13.5;if(tileType(Math.floor(x),Math.floor(y))!=='grass'||places.some(q=>x>q.x-.45&&x<q.x+q.w+.45&&y>q.y-.45&&y<q.y+q.d+.45))continue;let c=['#e8b2c5','#fff0bc','#d0bde8','#e3daba'][i%4];add(x,y,()=>flower(x,y,c))}
  add(.65,4.8,()=>pond(0,4));add(12.6,8.8,()=>pond(12,8));
 }
 function sky(t){
  const g=ctx.createLinearGradient(0,0,0,H);if(night){g.addColorStop(0,'#171c39');g.addColorStop(1,'#292744')}else{g.addColorStop(0,'#bed7e8');g.addColorStop(.60,'#cbe4db');g.addColorStop(1,'#afc8d5')}ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // Pixel sky grid and animated clouds, with small pixel stars at night.
  for(let i=0;i<55;i++){let x=(rng(i,5)*W)|0,y=(rng(i,8)*H*.72)|0;if(night){ctx.fillStyle=i%4===0?'#f5d9a6':'#a5b5da';ctx.fillRect(x,y,i%4===0?2:1,i%4===0?2:1)}else if(i%6===0){ctx.fillStyle='#e4f1ee';ctx.fillRect(x,y,3,1);ctx.fillRect(x+1,y-1,1,3)}}
  function cloud(x,y,w){let v=(x+(reduce?0:t*.7))% (W+110)-60;const c=night?'#535271':'#edf4ed',b=night?'#414261':'#d5e9ed';ctx.fillStyle=b;ctx.fillRect(v,y+10,w,5);ctx.fillRect(v+8,y+15,w-16,3);ctx.fillStyle=c;ctx.fillRect(v+8,y+4,w-16,10);ctx.fillRect(v+18,y,w-37,8);ctx.fillRect(v+26,y-4,w-48,8)}
  cloud(90,49,68);cloud(495,72,85);cloud(330,18,61);cloud(25,157,65);
  if(night){ctx.fillStyle='#f7dba1';ctx.fillRect(534,16,15,4);ctx.fillRect(530,20,23,12);ctx.fillRect(534,32,15,5);ctx.fillStyle='#171c39';ctx.fillRect(542,14,13,13)}else{ctx.fillStyle='#f9e5ab';ctx.fillRect(526,21,26,8);ctx.fillRect(518,29,42,24);ctx.fillRect(526,53,26,8)}
 }
 function draw(t=0){
  ctx.imageSmoothingEnabled=false;sky(t);terrain();
  let sorted=objects.map(o=>{let [a,b]=rotate(o.x,o.y);return {...o,depth:a+b}});
  let [a,b]=rotate(player.x,player.y);sorted.push({depth:a+b+.08,fn:()=>{const [px,py]=p(player.x,player.y,0);flat(player.x-.32,player.y-.26,.64,.52,.035,'#5d896e');const jump=(route.length||keys.size)&&!reduce?Math.abs(Math.sin(t*12))*1.7:0;billboard(player.x,player.y,.03+jump/SZ,sprite,36,48);if(selected===null){ctx.fillStyle=night?'#f7deb2':'#514b67';ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillText('YOU',Math.round(px),Math.round(py-51))}}});
  sorted.sort((a,b)=>a.depth-b.depth).forEach(o=>o.fn());
  // Selection cursor and moving destination marker, independent of camera angle.
  if(selected){const q=places.find(v=>v.id===selected);flat(q.pos[0]-.28,q.pos[1]-.28,.56,.56,.055,'#f5df94',true)}
  updateLabels();
 }
 const hotspotLayer=document.getElementById('world-hotspots');
 const labels=places.map(q=>{let button=document.createElement('button');button.className='world-hotspot';button.type='button';button.dataset.place=q.id;button.style.setProperty('--place',q.color);button.innerHTML='<span class="hotspot-dot"></span>'+q.short;button.title=q.name;button.addEventListener('click',()=>choose(q.id));hotspotLayer.appendChild(button);return {q,button}});
 function updateLabels(){labels.forEach(({q,button})=>{let [x,y]=p(q.x+q.w/2,q.y+q.d/2,q.h+1.38);button.style.left=(x/W*100)+'%';button.style.top=(Math.max(14,y)/H*100)+'%'})}
 function choose(id){
  const q=places.find(q=>q.id===id);if(!q)return;selected=id;
  labels.forEach(({q,button})=>button.classList.toggle('selected',q.id===id));document.querySelectorAll('.world-links button').forEach(b=>b.classList.toggle('selected',b.dataset.place===id));
  document.querySelector('#location-icon').textContent=q.icon;document.querySelector('#location-icon').style.background=q.color;document.querySelector('#location-title').textContent=q.name;document.querySelector('#location-description').textContent=q.desc;
  let l=document.querySelector('#location-link');l.textContent=q.link;l.href='#'+id;
  route=[[player.x,6.5],[q.pos[0],6.5],[q.pos[0],q.pos[1]]];if(reduce){player.x=q.pos[0];player.y=q.pos[1];route=[]}dirty=true;
 }
 function valid(x,y){return x>.3&&y>.3&&x<N-.3&&y<N-.3&&!places.some(q=>x>q.x-.2&&x<q.x+q.w+.2&&y>q.y-.2&&y<q.y+q.d+.25)&&tileType(Math.floor(x),Math.floor(y))!=='pond'}
 const keyMap={ArrowUp:[-1,-1],w:[-1,-1],ArrowDown:[1,1],s:[1,1],ArrowLeft:[-1,1],a:[-1,1],ArrowRight:[1,-1],d:[1,-1]};
 const viewport=document.getElementById('world-viewport');viewport.tabIndex=0;
 const moveKey=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;let k=e.key.length===1?e.key.toLowerCase():e.key;if(keyMap[k]&&document.activeElement===viewport){e.preventDefault();keys.add(k);route=[];selected=null;dirty=true}};
 function convexHull(points){const arr=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const lo=[],hi=[];for(const v of arr){while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],v)<=0)lo.pop();lo.push(v)}for(const v of arr.slice().reverse()){while(hi.length>=2&&cross(hi[hi.length-2],hi[hi.length-1],v)<=0)hi.pop();hi.push(v)}return lo.slice(0,-1).concat(hi.slice(0,-1))}
 function pointIn(poly,x,y){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}return inside}
 function pick(e){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;const candidates=places.map(q=>{let [a,b]=rotate(q.x+q.w/2,q.y+q.d/2);return {q,depth:a+b}}).sort((a,b)=>b.depth-a.depth);for(const {q} of candidates){const pts=[];for(const xx of [q.x-.18,q.x+q.w+.18])for(const yy of [q.y-.18,q.y+q.d+.18])for(const z of [0,q.h+.95])pts.push(p(xx,yy,z));if(pointIn(convexHull(pts),x,y)){choose(q.id);return}}}
 canvas.addEventListener('click',pick);
 viewport.addEventListener('keydown',moveKey);window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));viewport.addEventListener('blur',()=>keys.clear());canvas.addEventListener('pointerdown',()=>viewport.focus({preventScroll:true}));
 document.querySelectorAll('.world-links button').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.place)));
 document.querySelector('#rotate-left').addEventListener('click',()=>{rot=(rot+3)%4;dirty=true});
 document.querySelector('#rotate-right').addEventListener('click',()=>{rot=(rot+1)%4;dirty=true});
 document.querySelector('#day-night').addEventListener('click',()=>{night=!night;document.querySelector('#day-night').textContent=night?'☀':'☾';document.querySelector('#day-night').setAttribute('aria-pressed',String(night));document.querySelector('#world-time').innerHTML=night?'<span>☾</span> NIGHT MODE':'<span>☀</span> DAY MODE';viewport.classList.toggle('night',night);dirty=true});
 document.querySelector('#reset-view').addEventListener('click',()=>{rot=0;night=false;selected=null;player={x:7.1,y:6.5,dir:1};route=[];document.querySelector('#day-night').textContent='☾';document.querySelector('#day-night').setAttribute('aria-pressed','false');document.querySelector('#world-time').innerHTML='<span>☀</span> DAY MODE';viewport.classList.remove('night');labels.forEach(({button})=>button.classList.remove('selected'));document.querySelectorAll('.world-links button').forEach(b=>b.classList.remove('selected'));document.querySelector('#location-title').textContent='Welcome to Data Town';document.querySelector('#location-description').textContent='Choose a location to discover my portfolio.';document.querySelector('#location-icon').textContent='✧';document.querySelector('#location-icon').style.background='';let l=document.querySelector('#location-link');l.href='#work';l.textContent='Explore projects';dirty=true});
 function tick(ms){const t=ms/1000,dt=Math.min(.034,(ms-last)/1000||.016);last=ms;
  if(route.length){let [x,y]=route[0],dx=x-player.x,dy=y-player.y,dist=Math.hypot(dx,dy);let speed=4.3*dt;if(dist<=speed){player.x=x;player.y=y;route.shift()}else{player.x+=dx/dist*speed;player.y+=dy/dist*speed}dirty=true}
  if(keys.size){let mx=0,my=0;keys.forEach(k=>{if(keyMap[k]){mx+=keyMap[k][0];my+=keyMap[k][1]}});if(mx||my){let len=Math.hypot(mx,my);let [dx,dy]=inverseDelta(mx/len*3.6*dt,my/len*3.6*dt);if(valid(player.x+dx,player.y+dy)){player.x+=dx;player.y+=dy}else if(valid(player.x+dx,player.y)){player.x+=dx}else if(valid(player.x,player.y+dy)){player.y+=dy}dirty=true}}
  if(dirty||(!reduce&&frame++%12===0)){draw(t);dirty=false}requestAnimationFrame(tick)
 }
 setup();draw();requestAnimationFrame(tick);
})();
