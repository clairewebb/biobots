/* Bioelectric worm engine.
   A simplified model built on published findings from the Levin lab:
   - every cell holds a resting voltage (Vmem) with two stable states,
     hyperpolarized and depolarized (bistable bioelectric networks);
   - gap junctions let neighbouring cells share voltage;
   - a cut depolarizes the wound;
   - a wound end that settles depolarized regenerates a head, one that
     settles hyperpolarized regenerates a tail (anterior = depolarized);
   - rescaling the head-to-tail gradient across a fragment needs gap-junction
     communication; blocking it (octanol) leaves each wound end on its own;
   - the regenerated worm stores its gradient as a pattern memory, which the
     next cut reads (Durant et al. 2017).
   Voltages are handled in a scaled unit u = (V + 35 mV) / 25 mV, so u = +1 is
   about -10 mV (depolarized), u = -1 about -60 mV (hyperpolarized), and u = 0
   (-35 mV) is the threshold between the two stable states. */

var BIO = (function(){
  var P = {NX:72, NY:20, k:1.4, D:1.1, beta:0.455, sigma:0.85, inj:3.2, injH:1.2,
           treatH:3, readH:3, dt:0.05, octanol:0.04, depol:1.6};

  function toMV(u){ return u*25-35; }

  /* worm outline: half-width at column x (0 = head end), in cells */
  function headW(s,H){ return H*(0.55+0.45*Math.sin(Math.min(1,s/0.10)*Math.PI/2)); }
  function tailW(s,H){ return s>=0.28? H : Math.max(0.9, H*(1-(0.28-s)/0.30*0.92)); }
  function halfWidth(x, NX, NY, shape){
    var s = x/(NX-1), H=(NY-2)/2, r=1-s;
    shape = shape||'ht';
    var front = shape==='tt' ? tailW(s,H) : (s<0.10? headW(s,H) : H);
    var back  = shape==='hh' ? (r<0.10? headW(r,H) : H) : tailW(r,H);
    return Math.min(front, back);
  }

  /* a memory: shape 'ht' (head at s=0, tail at s=1), 'hh' (head both ends),
     'tt' (tail both ends); amplitude A in u-units; centre m */
  function memProfile(mem, s){
    var sh;
    if (mem.shape==='ht') sh = Math.cos(Math.PI*s);          // +1 .. -1
    else if (mem.shape==='hh') sh = Math.cos(2*Math.PI*s);   // +1, -1 mid, +1
    else sh = -Math.cos(2*Math.PI*s);
    return mem.m + mem.A*sh;
  }
  var NORMAL = {shape:'ht', A:1.0, m:-0.2, k:1};

  /* build the cells of a piece spanning columns [a,b) of a worm with memory mem */
  function piece(mem, a, b, NX, NY){
    NX=NX||P.NX; NY=NY||P.NY;
    var cells=[], idx={};
    for (var x=a; x<b; x++){
      var hw=halfWidth(x,NX,NY,mem.shape), cy=(NY-1)/2;
      for (var y=0; y<NY; y++){
        if (Math.abs(y-cy) <= hw){
          var s=x/(NX-1);
          idx[x+','+y]=cells.length;
          cells.push({x:x,y:y,s:s,u:memProfile(mem,s),old:memProfile(mem,s)});
        }
      }
    }
    var nb=cells.map(function(c){
      return [[1,0],[-1,0],[0,1],[0,-1]].map(function(d){return idx[(c.x+d[0])+','+(c.y+d[1])];})
        .filter(function(j){return j!==undefined;});
    });
    return {cells:cells, nb:nb, a:a, b:b, mem:mem, NX:NX, NY:NY};
  }

  /* set up regeneration of piece: targets = the memory rescaled onto the piece */
  function prepare(pc, cutA, cutB){
    var L=pc.b-pc.a-1||1;
    pc.cells.forEach(function(c){
      var r=(c.x-pc.a)/L;                     // 0 at piece's anterior edge, 1 posterior
      c.rescaled=memProfile(pc.mem, r);       // where the gradient should go
      c.woundA = cutA && (c.x-pc.a) < 2.5;     // fresh wound at anterior edge
      c.woundB = cutB && (pc.b-1-c.x) < 2.5;   // fresh wound at posterior edge
    });
    pc.t=0;
  }

  function gauss(){ var u=0,v=0; while(!u)u=Math.random(); while(!v)v=Math.random();
    return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }

  /* one step; bath: 'water' | 'octanol' | 'depol' */
  function step(pc, bath){
    var t=pc.t, dt=P.dt, cs=pc.cells, n=cs.length, i, j;
    var treat = t < P.treatH;
    var gj = (bath==='octanol'&&treat) ? P.octanol : 1;
    // a destabilized memory (left by an earlier gap-junction block) propagates the
    // stored gradient as poorly as a blocked network does (Durant et al. 2017)
    if (treat) gj = Math.min(gj, pc.mem.k===undefined?1:pc.mem.k);
    var du=new Float64Array(n);
    for (i=0;i<n;i++){
      var c=cs[i], u=c.u;
      // the target this cell relaxes toward: rescaling needs communication
      var T = gj*c.rescaled + (1-gj)*c.old;
      var f = P.k*(u-u*u*u) + P.beta*(T-u);
      var s=0, nb=pc.nb[i]; for (j=0;j<nb.length;j++) s+=cs[nb[j]].u-u;
      f += P.D*gj*s;
      if ((c.woundA||c.woundB) && t<P.injH) f += P.inj*(1-t/P.injH);
      if (bath==='depol'&&treat) f += P.depol;
      du[i]=f*dt + ((c.woundA||c.woundB)? P.sigma*Math.sqrt(dt)*gauss() : 0.12*Math.sqrt(dt)*gauss());
    }
    for (i=0;i<n;i++){ cs[i].u=Math.max(-1.6,Math.min(1.6,cs[i].u+du[i])); }
    pc.t+=dt;
  }

  function endValue(pc, which){
    var s=0,k=0; pc.cells.forEach(function(c){ if(which==='A'?c.woundA:c.woundB){s+=c.u;k++;} });
    if(!k){ // uncut end: read the outermost columns
      var x = which==='A'?pc.a:pc.b-1;
      pc.cells.forEach(function(c){ if(Math.abs(c.x-x)<2){s+=c.u;k++;} });
    }
    return s/k;
  }

  /* decide the anatomy and write the new memory */
  function outcome(pc){
    var A=endValue(pc,'A'), B=endValue(pc,'B');
    var hA=A>0, hB=B>0, shape = hA&&hB?'hh':(!hA&&!hB?'tt':(hA?'ht':'th'));
    // measured gradient across the tissue (excluding the wound bands)
    var front=0,nf=0,back=0,nk=0,L=pc.b-pc.a-1||1;
    pc.cells.forEach(function(c){ var r=(c.x-pc.a)/L;
      if(!c.woundA&&!c.woundB){ if(r<0.35){front+=c.u;nf++;} else if(r>0.65){back+=c.u;nk++;} }});
    var span = nf&&nk ? Math.abs(front/nf-back/nk) : 2;
    var mem;
    if (shape==='hh') mem={shape:'hh',A:0.9,m:-0.2,k:1};
    else if (shape==='tt') mem={shape:'tt',A:0.9,m:-0.2,k:1};
    else {
      // amplitude: how far the fragment re-established its gradient (capped at normal)
      mem={shape:'ht',A:1.0,m:-0.2,k:pc.blocked?P.octanol:(pc.mem.k===undefined?1:pc.mem.k)};
    }
    // a 'th' fragment simply regenerates reversed: same anatomy, flipped
    if (shape==='th') mem.shape='ht';
    return {shape: shape==='th'?'ht':shape, flipped: shape==='th', mem:mem, ends:[A,B], span:span};
  }

  /* run a full regeneration headlessly */
  function regenerate(mem, a, b, cutA, cutB, bath, NX){
    var pc=piece(mem,a,b,NX); prepare(pc,cutA,cutB); pc.blocked=(bath==='octanol');
    var n=Math.round(P.readH/P.dt); for(var i=0;i<n;i++) step(pc,bath);
    return outcome(pc);
  }

  return {P:P, NORMAL:NORMAL, toMV:toMV, halfWidth:halfWidth, memProfile:memProfile,
          piece:piece, prepare:prepare, step:step, outcome:outcome, regenerate:regenerate};
})();
if (typeof module!=='undefined') module.exports=BIO;
