/* The electric embryo: voltage painting and eye induction.
   A simplified model after Pai et al. (2012), Development 139:313:
   - in a normal Xenopus embryo, two hyperpolarized spots in the anterior neural
     field mark where the eyes will form;
   - depolarizing those cells gives malformed or missing eyes;
   - hyperpolarizing cells elsewhere (by misexpressing ion channels) can induce
     well-formed ectopic eyes, even far outside the head.
   Here every cell relaxes toward a resting voltage set by its channels and
   shares voltage with neighbours; a connected patch that settles strongly
   hyperpolarized becomes an eye. Outside the head, competence is lower, so a
   patch must be larger to make an eye there (a modelling choice; the paper
   reports ectopic eyes far from the head but at lower rates). */
(function(){
var $=function(id){return document.getElementById(id);};
var cv=$('embryo'); if(!cv) return;
var ctx=cv.getContext('2d');
var W=46, H=58;            // grid: x across, y from anterior (0) to posterior
var cells=[], grid=new Int32Array(W*H).fill(-1);
var STOPS=[[-1.3,[16,52,52]],[-0.6,[44,104,98]],[0,[178,222,206]],[0.6,[255,150,128]],[1.3,[255,96,80]]];
function col(u){ for(var i=1;i<STOPS.length;i++){ if(u<=STOPS[i][0]){ var a=STOPS[i-1],b=STOPS[i],t=Math.max(0,(u-a[0])/(b[0]-a[0]));
  return 'rgb('+[0,1,2].map(function(k){return Math.round(a[1][k]+(b[1][k]-a[1][k])*t);}).join(',')+')'; } } return 'rgb(255,96,80)'; }

// embryo outline: an ellipse, slightly wider at the head
for(var y=0;y<H;y++) for(var x=0;x<W;x++){
  var ny=(y-(H-1)/2)/((H-1)/2), nx=(x-(W-1)/2)/((W-1)/2);
  var widen = 1 - 0.08*ny;
  if(nx*nx/(widen*widen)+ny*ny<=1){ grid[y*W+x]=cells.length; cells.push({x:x,y:y,u:0,paint:0}); }
}
var nb=cells.map(function(c){ return [[1,0],[-1,0],[0,1],[0,-1]].map(function(d){
  var X=c.x+d[0],Y=c.y+d[1]; return (X>=0&&X<W&&Y>=0&&Y<H)?grid[Y*W+X]:-1;}).filter(function(j){return j>=0;}); });

// the native eye fields: two spots in the anterior neural field
var EYES=[{x:W/2-8,y:12},{x:W/2+8,y:12}];
function native(c){ for(var i=0;i<2;i++){ var dx=c.x-EYES[i].x, dy=c.y-EYES[i].y; if(dx*dx+dy*dy<=9) return -1.25; } return 0.05; }
function isHead(c){ return c.y < H*0.38; }

var S={tool:'hyper', brush:3, phase:'paint', t:0, eyes:[], painting:false};
function restOf(c){ return c.paint===0 ? native(c) : (c.paint<0 ? -1.3 : 1.1); }
function resetVoltages(){ cells.forEach(function(c){ c.u=restOf(c)*0.25; }); }
resetVoltages();

var G={};
function resize(){ var r=window.devicePixelRatio||1, w=cv.clientWidth, h=cv.clientHeight;
  cv.width=w*r; cv.height=h*r; ctx.setTransform(r,0,0,r,0,0);
  G.w=w; G.h=h; G.cs=Math.min((w-40)/W,(h-40)/H); G.ox=(w-W*G.cs)/2; G.oy=(h-H*G.cs)/2; }
window.addEventListener('resize',resize);
if(window.ResizeObserver) new ResizeObserver(function(){ resize(); }).observe(cv);

function relax(n){
  for(var k=0;k<n;k++){
    var du=new Float64Array(cells.length);
    for(var i=0;i<cells.length;i++){ var c=cells[i], s=0, a=nb[i];
      for(var j=0;j<a.length;j++) s+=cells[a[j]].u-c.u;
      du[i]=0.12*(restOf(c)-c.u)+0.06*s; }
    for(i=0;i<cells.length;i++) cells[i].u+=du[i];
  }
}

function findEyes(){
  var seen=new Int8Array(cells.length), eyes=[], lost=[];
  for(var i=0;i<cells.length;i++){
    if(seen[i]||cells[i].u>-0.75) continue;
    var q=[i],comp=[]; seen[i]=1;
    while(q.length){ var k=q.pop(); comp.push(k); nb[k].forEach(function(j){ if(!seen[j]&&cells[j].u<=-0.75){seen[j]=1;q.push(j);} }); }
    var cx=0,cy=0,head=0; comp.forEach(function(k){cx+=cells[k].x;cy+=cells[k].y; if(isHead(cells[k]))head++;});
    cx/=comp.length; cy/=comp.length;
    var need = head>comp.length/2 ? 14 : 30;   // lower competence outside the head
    if(comp.length>=need) eyes.push({x:cx,y:cy,n:comp.length,ectopic:!(head>comp.length/2 && EYES.some(function(e){return Math.hypot(e.x-cx,e.y-cy)<6;}))});
  }
  // native eye fields that did not form
  EYES.forEach(function(e,i){ if(!eyes.some(function(f){return Math.hypot(f.x-e.x,f.y-e.y)<6;})) lost.push(i); });
  return {eyes:eyes, lost:lost};
}

function dot(x,y,r,c){ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,6.283); ctx.fill(); }
function P(x,y){ return [G.ox+(x+0.5)*G.cs, G.oy+(y+0.5)*G.cs]; }

function drawEye(e){
  var p=P(e.x,e.y), r=Math.max(G.cs*2.2, Math.sqrt(e.n)*G.cs*0.55);
  dot(p[0],p[1],r*1.15,'rgba(0,0,0,.35)');
  dot(p[0],p[1],r,'#1A1016');
  dot(p[0],p[1],r*0.72,'#2C1C26');
  dot(p[0]-r*0.25,p[1]-r*0.25,r*0.28,'rgba(240,236,228,.85)');
}

var hover=null;
function frame(){
  ctx.clearRect(0,0,G.w,G.h);
  if(S.phase==='develop'){ relax(2); S.t+=2; $('eyeclock').textContent='Stage '+Math.min(45, 17+Math.round(S.t/6));
    if(S.t>=160){ S.phase='done'; var r=findEyes(); S.eyes=r.eyes; report(r); sync(); } }
  var r=G.cs*0.56;
  cells.forEach(function(c){ var p=P(c.x,c.y); dot(p[0],p[1],r,col(c.u)); });
  // painted cells get a faint ring so the brushwork stays visible
  if(S.phase==='paint'){ ctx.lineWidth=1;
    cells.forEach(function(c){ if(c.paint){ var p=P(c.x,c.y); ctx.strokeStyle=c.paint<0?'rgba(255,255,255,.55)':'rgba(30,10,10,.6)'; ctx.beginPath(); ctx.arc(p[0],p[1],r*0.55,0,6.283); ctx.stroke(); } });
    if(hover){ var p=P(hover.x,hover.y); ctx.strokeStyle='rgba(244,239,233,.7)'; ctx.setLineDash([3,4]); ctx.beginPath(); ctx.arc(p[0],p[1],S.brush*G.cs,0,6.283); ctx.stroke(); ctx.setLineDash([]); }
  }
  if(S.phase==='done') S.eyes.forEach(drawEye);
  // anterior label
  ctx.font='italic 13px "Libre Caslon Text", Georgia, serif'; ctx.fillStyle='#8D9A95'; ctx.textAlign='center';
  ctx.fillText('head', G.w/2, G.oy-8); ctx.fillText('tail', G.w/2, G.oy+H*G.cs+18);
  requestAnimationFrame(frame);
}

function cellAt(ev){ var b=cv.getBoundingClientRect(); return {x:(ev.clientX-b.left-G.ox)/G.cs-0.5, y:(ev.clientY-b.top-G.oy)/G.cs-0.5}; }
function paint(at){
  cells.forEach(function(c){ if((c.x-at.x)*(c.x-at.x)+(c.y-at.y)*(c.y-at.y)<=S.brush*S.brush){
    c.paint = S.tool==='hyper'?-1:(S.tool==='depol'?1:0); c.u=restOf(c)*0.6; } });
}
cv.addEventListener('pointerdown',function(ev){ if(S.phase!=='paint') return; S.painting=true; cv.setPointerCapture(ev.pointerId); paint(cellAt(ev)); });
cv.addEventListener('pointermove',function(ev){ hover=cellAt(ev); if(S.painting&&S.phase==='paint') paint(hover); });
cv.addEventListener('pointerup',function(){ S.painting=false; });
cv.addEventListener('pointerleave',function(){ hover=null; S.painting=false; });

function report(r){
  var ect=r.eyes.filter(function(e){return e.ectopic;}).length, nat=r.eyes.length-ect;
  var parts=[];
  parts.push(nat===2?'Both normal eyes formed.':(nat===1?'Only one normal eye formed.':'Neither normal eye formed.'));
  if(ect) parts.push(ect===1?'One extra eye grew where you changed the voltage.':ect+' extra eyes grew where you changed the voltage.');
  if(r.lost.length) parts.push('Depolarizing an eye field stops its eye.');
  if(!ect && cells.some(function(c){return c.paint<0&&!isHead(c);})) parts.push('Outside the head, a patch has to be larger to make an eye.');
  $('eyeresult').innerHTML='<b>'+(r.eyes.length)+(r.eyes.length===1?' eye.':' eyes.')+'</b> '+parts.join(' ');
}
function develop(){ resetVoltages(); S.t=0; S.phase='develop'; $('eyeclock').style.visibility='visible'; sync(); $('eyestatus').textContent='Development under way: each cell settles toward the voltage its channels set.'; }
function clearAll(){ cells.forEach(function(c){c.paint=0;}); resetVoltages(); S.phase='paint'; S.eyes=[]; $('eyeresult').textContent=''; $('eyeclock').style.visibility='hidden'; sync(); $('eyestatus').textContent='Paint on the embryo, then press Develop.'; }
function again(){ S.phase='paint'; S.eyes=[]; resetVoltages(); $('eyeresult').textContent=''; $('eyeclock').style.visibility='hidden'; sync(); $('eyestatus').textContent='Your painting is kept. Change it, then press Develop.'; }
function sync(){ $('develop').hidden=S.phase!=='paint'; $('repaint').hidden=S.phase!=='done';
  document.querySelectorAll('[name=tool]').forEach(function(r){ r.disabled=S.phase!=='paint'; }); }

$('develop').onclick=develop; $('repaint').onclick=again; $('eyeclear').onclick=clearAll;
document.querySelectorAll('[name=tool]').forEach(function(r){ r.onchange=function(){ S.tool=r.value; }; });
$('preset').onclick=function(){ clearAll(); S.tool='hyper';
  document.querySelector('[name=tool][value=hyper]').checked=true;
  paint({x:W/2+9,y:H*0.66}); S.brush=3.4; paint({x:W/2+9,y:H*0.66}); S.brush=3;
  $('eyestatus').textContent='A patch of hyperpolarized cells on the side of the gut. Press Develop.'; };

resize(); sync(); $('eyestatus').textContent='Paint on the embryo, then press Develop.'; requestAnimationFrame(frame);
})();
