/* The bioelectric worm: interface. Engine in engine.js. */
(function(){
var $=function(id){return document.getElementById(id);};
var cv=$('worm'), ctx=cv.getContext('2d');
var NX=BIO.P.NX, NY=BIO.P.NY;
var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* colour for a voltage: hyperpolarized deep teal, threshold pale celadon, depolarized coral */
var STOPS=[[-1.3,[16,52,52]],[-0.6,[44,104,98]],[0,[178,222,206]],[0.6,[255,150,128]],[1.3,[255,96,80]]];
function col(u){
  if(u<=STOPS[0][0]) return 'rgb('+STOPS[0][1]+')';
  for(var i=1;i<STOPS.length;i++){ if(u<=STOPS[i][0]){ var a=STOPS[i-1],b=STOPS[i],t=(u-a[0])/(b[0]-a[0]);
    return 'rgb('+[0,1,2].map(function(k){return Math.round(a[1][k]+(b[1][k]-a[1][k])*t);}).join(',')+')'; } }
  return 'rgb('+STOPS[STOPS.length-1][1]+')';
}

var S = {mem:BIO.NORMAL, phase:'intact', cuts:[24,48], frags:null, sel:1, bath:'water',
         pc:null, whole:null, result:null, gen:1, lineage:[], hover:null, grow:0, clock:0};

function wholeWorm(mem){ return BIO.piece(mem,0,NX); }
S.whole = wholeWorm(S.mem);

/* ---------- geometry ---------- */
var G={};
function resize(){
  var r=window.devicePixelRatio||1, w=cv.clientWidth, h=cv.clientHeight;
  cv.width=w*r; cv.height=h*r; ctx.setTransform(r,0,0,r,0,0);
  G.w=w; G.h=h; G.gap = Math.max(16, w*0.03);
  G.cs = Math.min((w-60-2*G.gap)/NX, (h-90)/NY);
  G.ox = (w - NX*G.cs)/2; G.oy = (h - NY*G.cs)/2 - 6;
}
window.addEventListener('resize', function(){ resize(); });
if(window.ResizeObserver) new ResizeObserver(function(){ resize(); }).observe(cv);

function fragOffset(i){ return S.frags ? (i - (S.frags.length-1)/2)*G.gap : 0; }
function fragOf(x){ if(!S.frags) return -1; for(var i=0;i<S.frags.length;i++) if(x>=S.frags[i].a&&x<S.frags[i].b) return i; return -1; }

/* ---------- drawing ---------- */
function dot(x,y,r,c){ ctx.fillStyle=c; ctx.beginPath(); ctx.arc(x,y,r,0,6.283); ctx.fill(); }

function drawCells(cells, dx, scaleAbout, scale, t, dim){
  var cs=G.cs, r=cs*0.56;
  for(var i=0;i<cells.length;i++){
    var c=cells[i], x=c.x;
    if(scaleAbout!==undefined) x = scaleAbout + (x-scaleAbout)*scale;
    var px=G.ox+(x+0.5)*cs+(dx||0), py=G.oy+(c.y+0.5)*cs;
    var u=c.u + (t? 0.04*Math.sin(t*1.7+c.x*0.35+c.y*0.6):0);
    ctx.globalAlpha = dim?0.35:1;
    dot(px,py,r,col(u));
  }
  ctx.globalAlpha=1;
}

function drawEyes(shape, dx, scaleAbout, scale){
  var cs=G.cs, cy=G.oy+NY/2*cs, off=(NY-2)/2*0.34*cs;
  function at(x){ if(scaleAbout!==undefined) x=scaleAbout+(x-scaleAbout)*scale; return G.ox+x*cs+(dx||0); }
  function eye(px,py){ dot(px,py,cs*0.95,'rgba(255,255,255,.92)'); dot(px+cs*0.12,py,cs*0.55,'#120C10'); }
  if(shape==='ht'||shape==='hh'){ eye(at(4.2),cy-off); eye(at(4.2),cy+off); }
  if(shape==='hh'){ eye(at(NX-4.2),cy-off); eye(at(NX-4.2),cy+off); }
}

function label(txt,x,y,align,color){
  ctx.font='italic 15px "Libre Caslon Text", Georgia, serif'; ctx.textAlign=align||'center';
  ctx.fillStyle=color||'#CFD8D3'; ctx.fillText(txt,x,y);
}

var t0=performance.now();
function frame(now){
  var t=(now-t0)/1000;
  ctx.clearRect(0,0,G.w,G.h);
  var cs=G.cs;

  if(S.phase==='intact'){
    drawCells(S.whole.cells,0,undefined,1,reduce?0:t);
    drawEyes(S.whole.mem.shape);
    // cut marks
    S.cuts.forEach(function(x){ cutLine(x,'#F4EFE9'); });
    if(S.hover!==null && S.cuts.indexOf(S.hover)<0) cutLine(S.hover,'rgba(244,239,233,.4)');
  }

  if(S.phase==='cut'){
    S.frags.forEach(function(f,i){
      var cells=S.whole.cells.filter(function(c){return c.x>=f.a&&c.x<f.b;});
      drawCells(cells, fragOffset(i), undefined, 1, reduce?0:t, i!==S.sel);
      if(i===S.sel){ var x0=G.ox+f.a*cs+fragOffset(i)-4, x1=G.ox+f.b*cs+fragOffset(i)+4;
        ctx.strokeStyle='rgba(244,239,233,.55)'; ctx.setLineDash([3,5]); ctx.strokeRect(x0,G.oy-8,x1-x0,NY*cs+16); ctx.setLineDash([]); }
    });
    if(S.frags[0].a===0 && S.sel!==0) {} // the head piece keeps its eyes only when drawn whole
  }

  if(S.phase==='running' || S.phase==='decided'){
    var f=S.frags[S.sel], dx=fragOffset(S.sel);
    if(S.phase==='running' && !S.paused){
      var per = reduce? 60 : 1;
      for(var k=0;k<per && S.pc.t < BIO.P.readH-1e-9;k++){ S.tick=(S.tick||0)+1; if(S.tick%2===0||reduce) BIO.step(S.pc,S.bath); }
      $('clock').textContent='Hour '+S.pc.t.toFixed(1);
      if(S.pc.t >= BIO.P.readH-1e-9){ S.phase='decided'; S.result=BIO.outcome(S.pc); S.decidedAt=now; }
    }
    drawCells(S.pc.cells, dx, undefined, 1, 0);
    if(S.phase==='decided'){
      var ya=G.oy-14, ends=S.result.ends;
      var xa=G.ox+f.a*cs+dx, xb=G.ox+f.b*cs+dx;
      label(ends[0]>0?'head':'tail', xa, ya, 'center', ends[0]>0?'#FF9B8C':'#A8D9C8');
      label(ends[1]>0?'head':'tail', xb, ya, 'center', ends[1]>0?'#FF9B8C':'#A8D9C8');
      if(now-S.decidedAt > (reduce?50:1100)){ beginGrow(now); }
    }
  }

  if(S.phase==='growing' || S.phase==='grown'){
    var f2=S.frags[S.sel], about=(f2.a+f2.b)/2, start=(f2.b-f2.a)/NX;
    var p = S.phase==='grown'?1:Math.min(1,(now-S.growAt)/(reduce?1:1600));
    var e = 1-Math.pow(1-p,3), sc = start+(1-start)*e;
    var dxg = fragOffset(S.sel)*(1-e) + (NX/2-about)*cs*e;
    var mid=(NX-1)/2;
    drawCells(S.newWorm.cells, dxg, about, sc, p>=1&&!reduce? t:0);
    if(p>0.6){ ctx.globalAlpha=Math.min(1,(p-0.6)/0.4); drawEyes(S.newWorm.mem.shape, dxg, about, sc); ctx.globalAlpha=1; }
    if(p>=1 && S.phase==='growing'){ S.phase='grown'; finish(); }
  }

  requestAnimationFrame(frame);
}
function cutLine(x,color){
  var px=G.ox+x*G.cs; ctx.strokeStyle=color; ctx.lineWidth=1.2; ctx.setLineDash([4,4]);
  ctx.beginPath(); ctx.moveTo(px,G.oy-14); ctx.lineTo(px,G.oy+NY*G.cs+14); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth=1;
}

/* ---------- interaction ---------- */
function colAt(ev){ var r=cv.getBoundingClientRect(); var x=(ev.clientX-r.left-G.ox)/G.cs; return Math.round(x); }
cv.addEventListener('mousemove',function(ev){ if(S.phase!=='intact') return;
  var x=colAt(ev); S.hover=(x>=6&&x<=NX-6)?x:null; });
cv.addEventListener('mouseleave',function(){ S.hover=null; });
cv.addEventListener('click',function(ev){
  if(S.phase==='intact'){
    var x=colAt(ev); if(x<6||x>NX-6) return;
    var near=S.cuts.filter(function(c){return Math.abs(c-x)<=2;});
    if(near.length){ S.cuts=S.cuts.filter(function(c){return Math.abs(c-x)>2;}); }
    else if(S.cuts.length<2){ S.cuts.push(x); S.cuts.sort(function(a,b){return a-b;}); }
    else { // replace the nearer cut
      var i = Math.abs(S.cuts[0]-x)<Math.abs(S.cuts[1]-x)?0:1; S.cuts[i]=x; S.cuts.sort(function(a,b){return a-b;}); }
    say(S.cuts.length? (S.cuts.length===1?'One cut: two pieces.':'Two cuts: three pieces.')+' Press Cut.' : 'Click the worm to place a cut.');
    sync();
  } else if(S.phase==='cut'){
    var r=cv.getBoundingClientRect(), mx=ev.clientX-r.left;
    S.frags.forEach(function(f,i){ var x0=G.ox+f.a*G.cs+fragOffset(i), x1=G.ox+f.b*G.cs+fragOffset(i); if(mx>=x0-6&&mx<=x1+6) S.sel=i; });
    sync();
  }
});

function doCut(){
  if(!S.cuts.length){ say('Click the worm to place at least one cut.'); return; }
  var xs=[0].concat(S.cuts,[NX]); S.frags=[];
  for(var i=0;i<xs.length-1;i++) S.frags.push({a:xs[i],b:xs[i+1]});
  S.sel = S.frags.length===3?1:(S.frags.length===2?1:0);
  S.phase='cut'; say('Choose a piece to follow (click it), choose a bath, then press Regenerate.'); sync();
}
function doRegen(){
  var f=S.frags[S.sel];
  S.pc=BIO.piece(S.mem,f.a,f.b); BIO.prepare(S.pc, f.a>0, f.b<NX); S.pc.blocked=(S.bath==='octanol');
  S.phase='running'; S.tick=0; say(bathNote()); sync();
}
function beginGrow(now){
  S.newWorm = wholeWorm(S.result.mem);
  S.phase='growing'; S.growAt=now; sync();
}
function finish(){
  var r=S.result, name = r.shape==='hh'?'Two heads.':(r.shape==='tt'?'Two tails.':'One head, one tail.');
  var memNote = r.mem.shape==='hh' ? 'Its pattern memory now reads two-headed: cut it again in plain water and see.'
    : r.mem.shape==='tt' ? 'Its pattern memory now reads two-tailed.'
    : (r.mem.k<1 ? 'It looks normal, but its pattern memory is scrambled: cut it again in plain water and see.'
                  : 'Its pattern memory reads normal.');
  $('result').innerHTML='<b>'+name+'</b> '+memNote;
  S.lineage.push({mem:r.mem, shape:r.shape, bath:S.bath, gen:S.gen});
  drawLineage();
  S.mem=r.mem; S.whole=S.newWorm; S.gen++;
  S.bath='water'; S.cuts=[24,48];
  sync();
}
function reset(){
  S.mem=BIO.NORMAL; S.whole=wholeWorm(S.mem); S.phase='intact'; S.cuts=[24,48]; S.frags=null; S.gen=1;
  S.lineage=[]; S.bath='water'; $('result').textContent=''; $('tally').innerHTML=''; drawLineage(); say('Click the worm to move or add cuts, then press Cut.'); sync();
}

function bathNote(){
  return S.bath==='octanol' ? 'Octanol: gap junctions blocked for the first three hours. Each wound end now decides on its own.'
       : S.bath==='depol' ? 'Depolarizing bath for the first three hours.'
       : 'Plain water. The piece re-establishes its head-to-tail gradient through its gap junctions.';
}
function say(s){ $('status').textContent=s; }

/* ---------- batch ---------- */
function runBatch(){
  if(!S.frags) doCut();
  var f=S.frags[S.sel], N=100, done=0, c={ht:0,hh:0,tt:0}, mem=S.mem, bath=S.bath;
  $('batch').disabled=true; $('tally').innerHTML='<i>Regenerating 100 pieces…</i>';
  (function chunk(){
    var end=Math.min(N,done+5);
    for(;done<end;done++){ var o=BIO.regenerate(mem,f.a,f.b,f.a>0,f.b<NX,bath); c[o.shape]++; }
    if(done<N) setTimeout(chunk,0);
    else { $('batch').disabled=false;
      var rows=[['ht','One head',c.ht],['hh','Two heads',c.hh],['tt','Two tails',c.tt]].filter(function(r){return r[2]>0;});
      $('tally').innerHTML='<p class="tally-h">100 identical pieces, '+(bath==='octanol'?'octanol':bath==='depol'?'depolarizing bath':'plain water')+':</p>'+
        rows.map(function(r){return '<div class="bar"><span class="bl">'+r[1]+'</span><span class="bt"><i class="'+r[0]+'" style="width:'+r[2]+'%"></i></span><span class="bn">'+r[2]+'</span></div>';}).join('');
    }
  })();
}

/* ---------- lineage ---------- */
function drawLineage(){
  var L=$('lineage'); L.innerHTML='';
  var all=[{shape:'ht',mem:BIO.NORMAL,gen:0,bath:null}].concat(S.lineage);
  all.forEach(function(e,i){
    var fig=document.createElement('figure'), c=document.createElement('canvas'), r=window.devicePixelRatio||1, W=120,H=40;
    c.width=W*r;c.height=H*r;c.style.width=W+'px';c.style.height=H+'px';
    var x=c.getContext('2d'); x.setTransform(r,0,0,r,0,0);
    var w=BIO.piece(e.mem,0,NX), s=W/NX*0.95, oy=(H-NY*s)/2, ox=(W-NX*s)/2;
    w.cells.forEach(function(cl){ x.fillStyle=col(cl.u); x.beginPath(); x.arc(ox+(cl.x+.5)*s,oy+(cl.y+.5)*s,s*0.6,0,6.283); x.fill(); });
    fig.appendChild(c);
    var cap=document.createElement('figcaption');
    cap.textContent = i===0?'Start':(e.shape==='hh'?'Two heads':e.shape==='tt'?'Two tails':'One head')+(e.bath&&e.bath!=='water'?' · '+(e.bath==='octanol'?'octanol':'depolarized'):'');
    fig.appendChild(cap); L.appendChild(fig);
    if(i<all.length-1){ var a=document.createElement('span'); a.className='arrow'; a.textContent='›'; L.appendChild(a); }
  });
}

/* ---------- controls state ---------- */
function sync(){
  var p=S.phase;
  $('cut').disabled = p!=='intact';
  $('regen').disabled = p!=='cut';
  $('again').hidden = p!=='grown';
  $('cut').hidden = p==='grown';
  $('regen').hidden = p==='grown';
  document.querySelectorAll('[name=bath]').forEach(function(r){ r.checked = r.value===S.bath; r.disabled = !(p==='cut'||p==='intact'); });
  $('clock').style.visibility = (p==='running'||p==='decided')?'visible':'hidden';
  $('gen').textContent = S.gen;
}
$('cut').onclick=doCut;
$('regen').onclick=doRegen;
$('again').onclick=function(){ S.phase='intact'; S.frags=null; $('result').textContent=''; say('Cut it again. Plain water is already selected.'); sync(); };
$('reset').onclick=reset;
$('batch').onclick=runBatch;
document.querySelectorAll('[name=bath]').forEach(function(r){ r.onchange=function(){ S.bath=r.value; say(bathNote()); }; });

resize(); drawLineage(); sync(); say('Click the worm to move or add cuts, then press Cut.');
requestAnimationFrame(frame);
})();
