/* Cidron Mouse Lab: Gaming backgrounds (pitch demos for a retro video game store).
   Neon Block Drop (falling-block game that plays itself, drawn in code), Pixel Plains (self-playing platformer)
   and Game Store '96 (layered 90s store scene). All art is original (generated for Cidron); no third-party
   characters, names or logos. Same interface as mouse-lab-bg.js: make() -> {resize(W,H), draw(g,W,H,t)},
   registered into window.CidronLabBG.BG. Plains and Store are pure functions of t; Block Drop is a seeded,
   fixed-step simulation that warms up 6s on start, so the reduced-motion still frame is a full picture. */
(function(){
'use strict';
var LB=window.CidronLabBG;if(!LB)return;
var BG=LB.BG,TAU=Math.PI*2,PI=Math.PI,sin=Math.sin,cos=Math.cos,fl=Math.floor,abs=Math.abs,min=Math.min,max=Math.max;
function mod(a,n){return((a%n)+n)%n}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function hs(n,m){var s=sin(n*12.9898+(m||0)*78.233)*43758.5453;return s-fl(s)}
function eo(x){x=clamp(x,0,1);return 1-Math.pow(1-x,3)}
function hexA(h,a){var n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+a+')'}
function rc(){return min(window.devicePixelRatio||1,1.5)}
function off(w,h,sc){sc=sc||rc();var c=document.createElement('canvas');c.width=max(1,Math.round(w*sc));c.height=max(1,Math.round(h*sc));var x=c.getContext('2d');x.scale(sc,sc);return{c:c,x:x}}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* art lives in ./gaming/ next to this file; loaded only when a gaming background or cursor is picked */
var BASE=((document.currentScript&&document.currentScript.src)||location.href).replace(/[^\/]*$/,'')+'gaming/',AV='?v=1',IMG={};
function img(n){var i=IMG[n];if(i)return i;i=new Image();i.decoding='async';i.onload=function(){i._ok=1;if(LB.redraw)LB.redraw()};i.src=BASE+n+'.webp'+AV;IMG[n]=i;return i}
function ok(i){return i&&i._ok&&i.naturalWidth>0}
LB.img=img;LB.ok=ok;

/* =====================  NEON BLOCK DROP  ===================== */
var SH=[[[0,1],[1,1],[2,1],[3,1]],[[0,0],[1,0],[0,1],[1,1]],[[1,0],[0,1],[1,1],[2,1]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[1,0],[1,1],[2,1]],[[0,0],[0,1],[1,1],[2,1]],[[2,0],[0,1],[1,1],[2,1]]];
var NC=['#22e6ff','#ffd23f','#ff2ea6','#3dff8a','#ff4d6a','#4d7dff','#ff9a2e'];
function rots(cells){var out=[],seen={},c=cells;for(var r=0;r<4;r++){var mx=99,my=99;c.forEach(function(p){mx=min(mx,p[0]);my=min(my,p[1])});
  var n=c.map(function(p){return[p[0]-mx,p[1]-my]}).sort(function(a,b){return a[1]-b[1]||a[0]-b[0]}),k=JSON.stringify(n);
  if(!seen[k]){seen[k]=1;var w=0,h=0;n.forEach(function(p){w=max(w,p[0]+1);h=max(h,p[1]+1)});out.push({c:n,w:w,h:h})}c=c.map(function(p){return[p[1],-p[0]]})}return out}
var ROT=SH.map(rots),W8=[3,.51,3.5,.25,1];
function Game(cols,rows,seed){
  var R=rng(seed),G=new Int8Array(cols*rows),act=[],bag=[],q=[],parts=[],flash=[],self=this,cool=0,maxA=3;
  this.cols=cols;this.rows=rows;this.G=G;this.act=act;this.parts=parts;this.flash=flash;this.q=q;this.lines=0;this.T=0;this.clr=null;this.wipe=null;
  function draw7(){if(!bag.length){bag=[0,1,2,3,4,5,6];for(var i=6;i>0;i--){var j=fl(R()*(i+1)),t=bag[i];bag[i]=bag[j];bag[j]=t}}return bag.pop()}
  while(q.length<4)q.push(draw7());
  function at(c,r){return r<0?0:G[r*cols+c]}
  function fits(p,x,y){for(var i=0;i<4;i++){var c=x+p.c[i][0],r=y+p.c[i][1];if(c<0||c>=cols||r>=rows)return false;if(r>=0&&G[r*cols+c])return false}return true}
  function land(p,x,y0){var y=y0;while(fits(p,x,y+1))y++;return y}
  function prefill(n){for(var r=rows-n;r<rows;r++){var h1=fl(R()*cols),h2=R()<.5?fl(R()*cols):h1;for(var c=0;c<cols;c++)G[r*cols+c]=(c===h1||c===h2)?0:1+fl(R()*7)}}
  prefill(min(5,fl(rows*.25)));
  function score(p,x,y){/* classic placement heuristic: lines, height, holes, bumpiness */
    var tmp=[];for(var i=0;i<4;i++){var c=x+p.c[i][0],r=y+p.c[i][1];if(r<0)return -1e9;tmp.push(r*cols+c);G[r*cols+c]=9}
    var lines=0,agg=0,holes=0,bump=0,prev=-1,maxh=0;
    for(var r2=0;r2<rows;r2++){var full=1;for(var c2=0;c2<cols;c2++)if(!G[r2*cols+c2]){full=0;break}lines+=full}
    for(var c3=0;c3<cols;c3++){var h=0,seen=0;for(var r3=0;r3<rows;r3++){if(G[r3*cols+c3]){if(!seen){h=rows-r3;seen=1}}else if(seen)holes++}agg+=h;maxh=max(maxh,h);if(prev>=0)bump+=abs(h-prev);prev=h}
    for(var j=0;j<4;j++)G[tmp[j]]=0;
    return lines*W8[0]-agg*W8[1]-holes*W8[2]-bump*W8[3]-max(0,maxh-rows*.6)*W8[4]+R()*.05}
  function spawn(){var span=act.map(function(a){return[a.x,a.x+a.p.w-1]});var type=q[0],best=null,bs=-1e18;
    ROT[type].forEach(function(p,ri){for(var x=0;x<=cols-p.w;x++){var bad=false;for(var s=0;s<span.length;s++)if(x<=span[s][1]&&x+p.w-1>=span[s][0]){bad=true;break}if(bad)continue;
      var y=land(p,x,-p.h);if(y<-p.h+1&&!fits(p,x,-p.h+1))continue;var sc=score(p,x,y);if(sc>bs){bs=sc;best={p:p,x:x,ly:y,ri:ri}}}});
    if(!best)return false;q.shift();q.push(draw7());
    var v=rows/(2.3+R()*1.2);act.push({p:best.p,x:best.x,ly:best.ly,y:-best.p.h-R()*1.5,v:v,col:type+1,born:self.T});return true}
  function lock(a){var top=false;for(var i=0;i<4;i++){var c=a.x+a.p.c[i][0],r=a.ly+a.p.c[i][1];if(r<0){top=true;continue}G[r*cols+c]=a.col}
    flash.push({x:a.x,y:a.ly,p:a.p,t0:self.T,col:a.col});
    if(top){self.wipe=self.T;return}
    var full=[];for(var r2=0;r2<rows;r2++){var f=1;for(var c2=0;c2<cols;c2++)if(!G[r2*cols+c2]){f=0;break}if(f)full.push(r2)}
    if(full.length)self.clr={rows:full,t0:self.T};
    var mh=0;for(var c3=0;c3<cols;c3++)for(var r3=0;r3<rows;r3++)if(G[r3*cols+c3]){mh=max(mh,rows-r3);break}
    if(mh>rows-3&&!full.length)self.wipe=self.T;
    maxA=cols<14?3:3+fl(R()*3)}
  this.step=function(dt){self.T+=dt;var T=self.T;
    for(var i=parts.length-1;i>=0;i--)if(T-parts[i].t0>1.4)parts.splice(i,1);
    for(var j=flash.length-1;j>=0;j--)if(T-flash[j].t0>.5)flash.splice(j,1);
    if(self.wipe!==null){if(T-self.wipe>1.25){G.fill(0);act.length=0;self.wipe=null;prefill(3);self.lines=0}return}
    if(self.clr){if(T-self.clr.t0<.62)return;
      var rs=self.clr.rows,keep=[];for(var r=0;r<rows;r++)if(rs.indexOf(r)<0)keep.push(r);
      rs.forEach(function(r){for(var c=0;c<cols;c++)if(R()<.7)parts.push({x:c+.5,y:r+.5,vx:(R()-.5)*14,vy:-R()*9-2,t0:T,col:G[r*cols+c]||1})});
      var NG=new Int8Array(cols*rows),d=rows-1;for(var k=keep.length-1;k>=0;k--,d--)for(var c4=0;c4<cols;c4++)NG[d*cols+c4]=G[keep[k]*cols+c4];G.set(NG);
      self.lines+=rs.length;self.total=(self.total||0)+rs.length;self.clr=null;self.shake={t0:T,n:rs.length};
      act.forEach(function(a){a.ly=land(a.p,a.x,fl(max(a.y,-a.p.h)))});return}
    for(var a=act.length-1;a>=0;a--){var A=act[a];A.y+=A.v*dt;if(A.y>=A.ly){act.splice(a,1);lock(A);if(self.clr||self.wipe!==null)return}}
    cool-=dt;if(act.length<maxA&&cool<=0){if(spawn())cool=.18+R()*.5;else cool=.15}}
}
LB.Game=Game;LB.W8=W8;
BG.blockdrop={label:'Neon Block Drop',hint:'Game stores, arcades, esports cafes',dir:1,hi:true,make:function(){
  var W0=0,H0=0,cs=30,cols=10,rows=20,bx=0,by=0,game=null,back=null,spr=[],lt=null,sideHud=false;
  function cellSprite(col,cs){var pad=cs*.55,s=off(cs+pad*2,cs+pad*2),g=s.x,x=pad+1.5,y=pad+1.5,w=cs-3,r=cs*.16;
    g.shadowColor=col;g.shadowBlur=cs*.55;g.strokeStyle=col;g.lineWidth=2.2;rrect(g,x,y,w,w,r);g.stroke();g.shadowBlur=0;
    var gr=g.createLinearGradient(0,y,0,y+w);gr.addColorStop(0,hexA(col,.46));gr.addColorStop(.55,hexA(col,.2));gr.addColorStop(1,hexA(col,.34));g.fillStyle=gr;rrect(g,x,y,w,w,r);g.fill();
    g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.1;rrect(g,x+1.2,y+1.2,w-2.4,w-2.4,r*.8);g.stroke();
    g.strokeStyle=hexA(col,.9);g.lineWidth=1;rrect(g,x+w*.24,y+w*.24,w*.52,w*.52,r*.5);g.stroke();
    var hl=g.createLinearGradient(x,y,x+w*.6,y+w*.6);hl.addColorStop(0,'rgba(255,255,255,.55)');hl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hl;rrect(g,x+2,y+2,w*.55,w*.2,r*.5);g.fill();
    return{c:s.c,p:pad}}
  function build(W,H){var s=off(W,H),g=s.x;
    var bgG=g.createRadialGradient(W/2,H*.35,0,W/2,H*.35,max(W,H)*.85);bgG.addColorStop(0,'#0c1230');bgG.addColorStop(.6,'#050818');bgG.addColorStop(1,'#020208');g.fillStyle=bgG;g.fillRect(0,0,W,H);
    /* horizon + perspective floor on the sides */
    var hy=H*.62;var hz=g.createLinearGradient(0,hy-H*.25,0,hy+H*.05);hz.addColorStop(0,'rgba(255,46,166,0)');hz.addColorStop(.8,'rgba(255,46,166,.22)');hz.addColorStop(1,'rgba(34,230,255,.08)');g.fillStyle=hz;g.fillRect(0,hy-H*.25,W,H*.3);
    g.strokeStyle='rgba(255,90,200,.75)';g.lineWidth=1.5;g.shadowColor='#ff2ea6';g.shadowBlur=14;g.beginPath();g.moveTo(0,hy);g.lineTo(W,hy);g.stroke();g.shadowBlur=0;
    g.strokeStyle='rgba(34,230,255,.28)';g.lineWidth=1;for(var i=-24;i<=24;i++){g.beginPath();g.moveTo(W/2+i*W*.012,hy);g.lineTo(W/2+i*W*.16,H*1.05);g.stroke()}
    /* distant neon city on the horizon */
    g.fillStyle='#0a0f2a';for(var k=0;k<60;k++){var bw=W*(.01+hs(k,1)*.03),bh=H*(.03+hs(k,2)*.12),bxx=hs(k,3)*W;g.fillRect(bxx,hy-bh,bw,bh)}
    g.fillStyle='rgba(34,230,255,.35)';for(var k2=0;k2<120;k2++){g.fillRect(hs(k2,4)*W,hy-hs(k2,5)*H*.14,1.5,1.5)}
    /* the well */
    var ww=cols*cs,wh=rows*cs;g.fillStyle='rgba(3,6,20,.82)';g.fillRect(bx,by,ww,wh);
    g.strokeStyle='rgba(34,230,255,.07)';g.lineWidth=1;g.beginPath();for(var c=1;c<cols;c++){g.moveTo(bx+c*cs,by);g.lineTo(bx+c*cs,by+wh)}for(var r=1;r<rows;r++){g.moveTo(bx,by+r*cs);g.lineTo(bx+ww,by+r*cs)}g.stroke();
    g.fillStyle='rgba(34,230,255,.18)';for(var c5=1;c5<cols;c5++)for(var r5=1;r5<rows;r5++)g.fillRect(bx+c5*cs-1,by+r5*cs-1,2,2);
    var ed=[['#22e6ff',bx-3,by-cs*2,3,wh+cs*2+3],['#22e6ff',bx+ww,by-cs*2,3,wh+cs*2+3],['#ff2ea6',bx-3,by+wh,ww+6,3]];
    ed.forEach(function(e){g.shadowColor=e[0];g.shadowBlur=22;g.fillStyle=e[0];g.fillRect(e[1],e[2],e[3],e[4]);g.fillRect(e[1],e[2],e[3],e[4]);g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.8)';g.fillRect(e[1]+(e[3]>3?0:1),e[2]+(e[3]>3?1:0),e[3]>3?e[3]:1,e[3]>3?1:e[4])});
    var fade=g.createLinearGradient(0,by-cs*2,0,by+cs*3);fade.addColorStop(0,'rgba(2,2,8,1)');fade.addColorStop(1,'rgba(2,2,8,0)');g.fillStyle=fade;g.fillRect(bx-30,by-cs*2,ww+60,cs*5);
    back=s.c}
  function hudText(g,txt,x,y,sz,col,al){g.font='800 '+sz+'px "Trebuchet MS","Segoe UI",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.shadowColor=col;g.shadowBlur=12;g.globalAlpha=al||1;g.fillText(txt,x,y);g.shadowBlur=0;g.globalAlpha=1}
  return{resize:function(W,H){W0=W;H0=H;cs=clamp(fl(H/24),20,36);if(W<700)cs=clamp(fl(min(H/22,(W-20)/11)),20,34);
      cols=clamp(fl(W*(W<700?.96:.56)/cs),10,22);rows=fl((H-cs*.6)/cs);bx=fl((W-cols*cs)/2);by=H-rows*cs-fl(cs*.3);sideHud=bx>190;
      spr=NC.map(function(c){return cellSprite(c,cs)});spr.unshift(cellSprite('#ffffff',cs));
      build(W,H);if(!game||game.cols!==cols||game.rows!==rows){game=new Game(cols,rows,1234+cols*7);for(var i=0;i<360;i++)game.step(1/60);lt=null}},
  draw:function(g,W,H,t){if(!game)return;
    if(lt!==null&&t>lt){var d=min(t-lt,.25);while(d>1e-4){var s=min(d,1/60);game.step(s);d-=s}}lt=t;
    var T=game.T,G=game.G,sx=0,sy=0;
    if(game.shake){var e=T-game.shake.t0;if(e<.35){var a=(1-e/.35)*cs*.12*game.shake.n;sx=sin(e*90)*a;sy=cos(e*70)*a*.6}}
    g.drawImage(back,0,0,W,H);
    /* moving floor lines */
    var hy=H*.62;g.strokeStyle='rgba(34,230,255,.32)';g.lineWidth=1;g.beginPath();for(var i=0;i<12;i++){var z=mod(i/12+T*.09,1),y=hy+(H*1.05-hy)*z*z;g.moveTo(0,y);g.lineTo(bx-6,y);g.moveTo(bx+cols*cs+6,y);g.lineTo(W,y)}g.stroke();
    g.save();g.translate(sx,sy);
    /* sweeping scan beam over the well */
    var bmx=bx+mod(T*.18,1.4)*cols*cs*1.2-cols*cs*.2,bg2=g.createLinearGradient(bmx-cs*3,0,bmx+cs*3,0);bg2.addColorStop(0,'rgba(34,230,255,0)');bg2.addColorStop(.5,'rgba(34,230,255,.07)');bg2.addColorStop(1,'rgba(34,230,255,0)');g.fillStyle=bg2;g.fillRect(bx,by,cols*cs,rows*cs);
    var clr=game.clr,blinkOn=clr?fl((T-clr.t0)/.078)%2===0:false,wipeK=game.wipe!==null?(T-game.wipe)/1.1:-1;
    /* locked cells */
    for(var r=0;r<rows;r++){var isC=clr&&clr.rows.indexOf(r)>=0;if(wipeK>=0&&r<wipeK*rows*1.05)continue;
      for(var c=0;c<cols;c++){var v=G[r*cols+c];if(!v)continue;var sp=spr[isC&&blinkOn?0:v];g.drawImage(sp.c,bx+c*cs-sp.p,by+r*cs-sp.p,cs+sp.p*2,cs+sp.p*2)}}
    if(wipeK>=0){var wy=by+clamp(wipeK*1.05,0,1)*rows*cs;g.globalCompositeOperation='lighter';var wg=g.createLinearGradient(0,wy-cs*2,0,wy+cs*.5);wg.addColorStop(0,'rgba(255,46,166,0)');wg.addColorStop(1,'rgba(255,46,166,.75)');g.fillStyle=wg;g.fillRect(bx,wy-cs*2,cols*cs,cs*2.5);g.globalCompositeOperation='source-over'}
    /* row-clear glow */
    if(clr){g.globalCompositeOperation='lighter';clr.rows.forEach(function(r){var yy=by+r*cs+cs/2,a=blinkOn?.9:.35,lg=g.createLinearGradient(0,yy-cs,0,yy+cs);lg.addColorStop(0,'rgba(34,230,255,0)');lg.addColorStop(.5,'rgba(190,250,255,'+a+')');lg.addColorStop(1,'rgba(34,230,255,0)');g.fillStyle=lg;g.fillRect(0,yy-cs,W,cs*2)});g.globalCompositeOperation='source-over'}
    /* falling pieces: landing ghost, light trail, cells */
    var act=game.act;for(var k=0;k<act.length;k++){var A=act[k],col=NC[A.col-1],px=bx+A.x*cs,py=by+A.y*cs;
      g.strokeStyle=hexA(col,.28);g.lineWidth=1.2;g.setLineDash([4,4]);for(var m=0;m<4;m++){var gx=px+A.p.c[m][0]*cs,gy=by+(A.ly+A.p.c[m][1])*cs;if(gy>=by)g.strokeRect(gx+3,gy+3,cs-6,cs-6)}g.setLineDash([]);
      g.globalCompositeOperation='lighter';for(var m2=0;m2<4;m2++){var cx=A.p.c[m2][0],cy=A.p.c[m2][1],topMost=true;for(var m3=0;m3<4;m3++)if(A.p.c[m3][0]===cx&&A.p.c[m3][1]<cy)topMost=false;if(!topMost)continue;
        var tx=px+cx*cs,ty=py+cy*cs,tl=cs*3.2,tg=g.createLinearGradient(0,ty-tl,0,ty);tg.addColorStop(0,hexA(col,0));tg.addColorStop(1,hexA(col,.32));g.fillStyle=tg;g.fillRect(tx+cs*.18,ty-tl,cs*.64,tl)}
      g.globalCompositeOperation='source-over';
      for(var m4=0;m4<4;m4++){var cyy=py+A.p.c[m4][1]*cs;if(cyy<by-cs)continue;var s2=spr[A.col];g.drawImage(s2.c,px+A.p.c[m4][0]*cs-s2.p,cyy-s2.p,cs+s2.p*2,cs+s2.p*2)}}
    /* lock flashes + particles */
    g.globalCompositeOperation='lighter';
    game.flash.forEach(function(f){var e=(T-f.t0)/.5,a=(1-e)*.6;for(var i=0;i<4;i++){var fx=bx+(f.x+f.p.c[i][0])*cs,fy=by+(f.y+f.p.c[i][1])*cs;if(fy<by)continue;g.fillStyle='rgba(255,255,255,'+a.toFixed(3)+')';g.fillRect(fx+2,fy+2,cs-4,cs-4)}});
    game.parts.forEach(function(p){var e=T-p.t0,x=bx+(p.x+p.vx*e)*cs*.35+p.x*cs*.65,y=by+(p.y+p.vy*e+9*e*e)*cs,a=max(0,1-e/1.4),c=NC[(p.col-1+7)%7],s=cs*.22*(1-e*.4);
      g.fillStyle=hexA(c,a);g.fillRect(x-s/2,y-s/2,s,s);g.fillStyle='rgba(255,255,255,'+(a*.8).toFixed(3)+')';g.fillRect(x-s/5,y-s/5,s/2.5,s/2.5)});
    g.globalCompositeOperation='source-over';g.restore();
    /* HUD */
    if(sideHud){var lx=bx/2,rx=bx+cols*cs+bx/2,y0=H*.2;hudText(g,'LINES',lx,y0,14,'#22e6ff',.8);hudText(g,String(game.lines).padStart(3,'0'),lx,y0+34,34,'#ffffff');
      hudText(g,'LEVEL',lx,y0+90,14,'#ff2ea6',.8);hudText(g,String(1+fl(game.lines/10)).padStart(2,'0'),lx,y0+124,34,'#ffffff');
      hudText(g,'NEXT',rx,y0,14,'#22e6ff',.8);var ps=cs*.62;for(var n=0;n<3;n++){var P=ROT[game.q[n]][0],sp3=spr[game.q[n]+1],ox=rx-P.w*ps/2,oy=y0+30+n*ps*3.1;for(var i=0;i<4;i++)g.drawImage(sp3.c,ox+P.c[i][0]*ps-sp3.p*ps/cs,oy+P.c[i][1]*ps-sp3.p*ps/cs,ps+sp3.p*2*ps/cs,ps+sp3.p*2*ps/cs)}}
    else{hudText(g,'LINES '+String(game.lines).padStart(3,'0'),W/2,max(16,by-cs*.2)+12,13,'#22e6ff',.85)}
    var vg=g.createRadialGradient(W/2,H/2,min(W,H)*.4,W/2,H/2,max(W,H)*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=vg;g.fillRect(0,0,W,H)}}
}};

/* =====================  PIXEL PLAINS  ===================== */
BG.plains={label:'Pixel Plains',hint:'Retro game stores, kids parties, arcades',dir:1,make:function(){
  var W0=0,H0=0,TS=48,GY=0,v=150,HO=0,CW=18,cache={},sky=img('plains-sky'),I={};
  ['p-brick','p-gem','p-used','p-ground','p-coin','p-pipe','p-bush','p-cloud','hero0','hero1','hero2','hero3','hero4','en0','en1','en2','en3'].forEach(function(n){I[n]=img(n)});
  function chunk(i){if(cache[i])return cache[i];var c={i:i,x0:i*CW*TS,j:[],f:[],coins:[],stomps:0,gems:0},X=function(tile){return c.x0+tile*TS},h=hs(i,7);
    var type=i<1?'run':['pipe','blocks','enemy','coins','pipe2','beetle','run'][fl(h*7)];c.type=type;
    if(type==='pipe'||type==='pipe2'){var ph=type==='pipe'?2:3;c.f.push({k:'pipe',x:X(9),h:ph});c.j.push([X(9)-2.55*TS,6.1*TS,(ph+.55)*TS]);
      if(type==='pipe2'){for(var q=0;q<3;q++)c.coins.push({x:X(9)-1.05*TS+q*TS*1.05,y:(ph+1.35)*TS})}}
    else if(type==='blocks'){for(var b=0;b<5;b++)c.f.push({k:b===2?'gem':'brick',x:X(6+b),y:3.3*TS,hit:b===2?X(8.5):0});c.j.push([X(8.5)-1.6*TS,3.2*TS,1.86*TS]);c.gems=1}
    else if(type==='enemy'||type==='beetle'){var xm=X(11),tm=(xm-HO)/v;c.f.push({k:'en',x:xm,tm:tm,b:type==='beetle'});c.j.push([xm-3.6*TS,3.6*TS,1.7*TS]);c.j.push([xm,2.6*TS,1.15*TS]);c.stomps=1}
    else if(type==='coins'){var x0=X(6.4),L=5.2*TS,Hh=2.7*TS;c.j.push([x0,L,Hh]);for(var k=0;k<5;k++){var s=(k+1)/6;c.coins.push({x:x0+L*s,y:4*Hh*s*(1-s)+TS*.7})}}
    else{for(var k2=0;k2<4;k2++)c.coins.push({x:X(7+k2*1.2),y:TS*.7})}
    c.bush=X(1+fl(hs(i,9)*3));c.cloud=hs(i,11)<.6?{x:X(3+hs(i,12)*10),y:(4.3+hs(i,13)*1.1)*TS}:null;
    cache[i]=c;return c}
  function jumpY(hx){var ci=fl(hx/(CW*TS)),y=0;for(var d=-1;d<=0;d++){var c=chunk(ci+d);for(var k=0;k<c.j.length;k++){var J=c.j[k],s=(hx-J[0])/J[1];if(s>0&&s<1)y=max(y,4*J[2]*s*(1-s))}}return y}
  function tally(hx){var ci=fl(hx/(CW*TS)),coins=0,score=0;for(var i=0;i<ci;i++){var c=chunk(i);coins+=c.coins.length+c.gems;score+=c.coins.length*100+c.gems*200+c.stomps*500}
    var cc=chunk(ci);cc.coins.forEach(function(o){if(hx>=o.x){coins++;score+=100}});cc.f.forEach(function(f){if(f.k==='gem'&&hx>=f.hit){coins++;score+=200}if(f.k==='en'&&hx>=f.x){score+=500}});
    for(var k in cache)if(k<ci-3)delete cache[k];return[coins,score]}
  function drawImg(g,im,x,y,w,h){if(ok(im))g.drawImage(im,x,y,w,h)}
  function lowpoly(g,W,cx,t){/* N64-style flat-shaded low-poly hills in two depth rows, with distance fog */
    [[.2,1,[70,150,200],.5,3.6],[.38,0,[52,168,58],0,4.6]].forEach(function(L){var sp=L[0],ox=cx*sp,hw=TS*L[4],i0=fl((ox-hw*2)/hw),base=GY+TS*.15,c=L[2],fogA=L[3],sd=L[1]*50;
      for(var i=i0;i<i0+W/hw+4;i++){var x0=i*hw-ox+hs(i,1+sd)*hw*.4,w=hw*(1.2+hs(i,3+sd)*.6),hh=TS*(L[1]?.9+hs(i,2+sd)*.9:.8+hs(i,2+sd)*1.1),n=5,r=[];
        for(var k=0;k<=n;k++){var f=k/n,e=sin(f*PI),j=k&&k<n?(hs(i*7+k,4+sd)-.5)*.35:0;r.push([x0+w*f,base-hh*Math.pow(e,.8)*(1+j)])}
        for(var k2=0;k2<n;k2++){var A=r[k2],B=r[k2+1],mx=(A[0]+B[0])/2,slope=(B[1]-A[1])/(B[0]-A[0]),lit=clamp(.5-slope*1.3,0,1),tone=.62+lit*.75;
          function col(m){return'rgb('+fl(clamp(c[0]*tone*m,0,255))+','+fl(clamp(c[1]*tone*m,0,255))+','+fl(clamp(c[2]*tone*m,0,255))+')'}
          g.fillStyle=col(1);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.lineTo(mx,base);g.closePath();g.fill();
          g.fillStyle=col(.86);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(A[0],base);g.lineTo(mx+.5,base);g.closePath();g.fill();
          g.fillStyle=col(.8);g.beginPath();g.moveTo(B[0],B[1]);g.lineTo(B[0],base);g.lineTo(mx-.5,base);g.closePath();g.fill()}
        if(!L[1]&&hs(i,9)<.55){var tx=x0+w*(.3+hs(i,10)*.4),th=TS*.9,ty=base-hh*.55;g.fillStyle='#6b4423';g.fillRect(tx-TS*.06,ty-th*.2,TS*.12,th*.35);g.fillStyle='#2f8f3a';g.beginPath();g.moveTo(tx,ty-th);g.lineTo(tx+th*.32,ty-th*.15);g.lineTo(tx-th*.32,ty-th*.15);g.closePath();g.fill();g.fillStyle='#46b04a';g.beginPath();g.moveTo(tx,ty-th);g.lineTo(tx-th*.32,ty-th*.15);g.lineTo(tx,ty-th*.3);g.closePath();g.fill()}}
      if(fogA){var fg=g.createLinearGradient(0,base-TS*3,0,base);fg.addColorStop(0,'rgba(205,235,255,0)');fg.addColorStop(1,'rgba(205,235,255,'+fogA+')');g.fillStyle=fg;g.fillRect(0,base-TS*3,W,TS*3)}});
    var fog=g.createLinearGradient(0,GY-TS*1.6,0,GY+TS*.2);fog.addColorStop(0,'rgba(210,238,255,0)');fog.addColorStop(1,'rgba(210,238,255,.35)');g.fillStyle=fog;g.fillRect(0,GY-TS*1.6,W,TS*1.8)}
  function hud(g,W,coins,score){var f=clamp(TS*.42,15,24);g.font='900 '+f+'px "Courier New",monospace';g.textBaseline='middle';g.textAlign='left';
    var y=f*1.4,x=f*.9;drawImg(g,I['p-coin'],x,y-f*.62,f*1.1,f*1.05);function tx(s,X,al){g.textAlign=al;g.lineWidth=f*.22;g.strokeStyle='#1a1440';g.lineJoin='round';g.strokeText(s,X,y);g.fillStyle='#fff';g.fillText(s,X,y)}
    tx('\u00d7'+String(coins).padStart(2,'0'),x+f*1.35,'left');tx(String(score).padStart(6,'0'),W-f*.9,'right')}
  return{resize:function(W,H){W0=W;H0=H;TS=clamp(Math.round(H/12.5),34,64);GY=H-fl(TS*2.25);v=TS*3.1;HO=W*(W<700?.3:.32);cache={}},
  draw:function(g,W,H,t){var cx=v*t,hx=cx+HO;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    /* sky + far mountains (mirrored tiles = seamless) */
    var sg=g.createLinearGradient(0,0,0,GY);sg.addColorStop(0,'#1a66ff');sg.addColorStop(1,'#bfe6ff');g.fillStyle=sg;g.fillRect(0,0,W,GY+2);
    if(ok(sky)){var k=(GY-TS*.1)/420,sw=1280*k,o=mod(cx*.1,sw*2);for(var x=-o,n=0;x<W;x+=sw,n++){if(n%2===0)g.drawImage(sky,x,0,sw+1,420*k);else{g.save();g.translate(x+sw,0);g.scale(-1,1);g.drawImage(sky,0,0,sw+1,420*k);g.restore()}}}
    /* drifting extra clouds (parallax) */
    lowpoly(g,W,cx,t);
    /* floating cloud platforms */
    var ci=fl(cx/(CW*TS));for(var i=ci-1;i<ci+4;i++){var c=chunk(i);if(c.cloud){var px=c.x0*.25+ (c.cloud.x-c.x0)-cx*.75;if(px>-200&&px<W+200)drawImg(g,I['p-cloud'],px,GY-c.cloud.y,TS*1.9,TS*1.45)}}
    /* bushes + ground */
    for(var i2=ci-1;i2<ci+3;i2++){var c2=chunk(i2),bxp=c2.bush-cx;if(bxp>-TS*3&&bxp<W+TS)drawImg(g,I['p-bush'],bxp,GY-TS*1.05+2,TS*1.4,TS*1.1)}
    var gt=I['p-ground'],o2=mod(cx,TS);if(ok(gt)){for(var gx=-o2;gx<W+TS;gx+=TS){g.drawImage(gt,gx,GY,TS+.6,TS*.92);for(var gy=GY+TS*.92;gy<H;gy+=TS*.62)g.drawImage(gt,0,46,107,50,gx,gy,TS+.6,TS*.64)}}
    else{g.fillStyle='#7a4a24';g.fillRect(0,GY,W,H-GY)}
    var sh=g.createLinearGradient(0,GY,0,H);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(20,8,30,.35)');g.fillStyle=sh;g.fillRect(0,GY+TS*.5,W,H);
    /* features */
    for(var i3=ci-1;i3<ci+3;i3++){var c3=chunk(i3);
      c3.f.forEach(function(f){var x=f.x-cx;if(x<-TS*3||x>W+TS*3)return;
        if(f.k==='pipe'){var pi=I['p-pipe'];if(!ok(pi))return;var pw=TS*2,rh=pw*36/94,ph=f.h*TS,top=GY-ph;g.drawImage(pi,0,40,94,62,x,top+rh-2,pw,ph-rh+4);g.drawImage(pi,0,0,94,38,x-1,top,pw+2,rh)}
        else if(f.k==='brick'||f.k==='gem'){var used=f.k==='gem'&&hx>=f.hit,bump=0;if(f.k==='gem'){var e=(hx-f.hit)/v;if(e>0&&e<.22)bump=sin(e/.22*PI)*TS*.28;
            if(e>0&&e<.75){var cy=GY-f.y-TS-eo(e/.45)*TS*1.6+max(0,e-.45)*TS*3,sc=abs(cos(e*22));g.save();g.globalAlpha=clamp((.75-e)/.2,0,1);drawImg(g,I['p-coin'],x+TS*(.5-.42*sc),cy,TS*.84*max(.15,sc),TS*.8);g.restore()}}
          drawImg(g,I[f.k==='brick'?'p-brick':used?'p-used':'p-gem'],x,GY-f.y-TS-bump,TS,TS);
          if(f.k==='gem'&&!used){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.25+.2*sin(t*5);drawImg(g,I['p-gem'],x,GY-f.y-TS,TS,TS);g.restore()}}
        else if(f.k==='en'){var tm=f.tm,dt=t-tm,ve=v*.22,ex,fr;if(dt<0){ex=f.x+ve*(-dt)-cx}else ex=f.x-cx;
          var nm=f.b?'en'+(2+fl(t*6)%2):'en'+(fl(t*3)%2),ew=TS*(f.b?1.05:1.15),eh=TS*(f.b?1.25:.92);
          if(dt<0)drawImg(g,I[nm],ex-ew/2,GY-eh+2,ew,eh);
          else if(dt<.45){var sq=.35;drawImg(g,I[nm],ex-ew*.6,GY-eh*sq+2,ew*1.2,eh*sq)}
          else if(dt<.9){var e2=(dt-.45)/.45;g.fillStyle='rgba(255,255,255,'+(1-e2)*.9+')';for(var p=0;p<7;p++){var a=p/7*TAU;g.beginPath();g.arc(ex+cos(a)*TS*.7*eo(e2),GY-TS*.3+sin(a)*TS*.45*eo(e2),TS*.16*(1-e2)+1,0,TAU);g.fill()}
            g.font='900 '+fl(TS*.42)+'px "Courier New",monospace';g.textAlign='center';g.fillStyle='rgba(255,255,255,'+(1-e2)+')';g.strokeStyle='rgba(26,20,64,'+(1-e2)+')';g.lineWidth=3;g.strokeText('500',ex,GY-TS*1.4-e2*TS);g.fillText('500',ex,GY-TS*1.4-e2*TS)}}});
      c3.coins.forEach(function(o){var x=o.x-cx,e=(hx-o.x)/v;if(x<-TS||x>W+TS)return;if(e<0){var sc=abs(cos(t*4+o.x*.01));drawImg(g,I['p-coin'],x-TS*.36*max(.18,sc),GY-o.y-TS*.36,TS*.72*max(.18,sc),TS*.7)}
        else if(e<.4){g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,240,150,'+(1-e/.4)+')';for(var p=0;p<4;p++){var a=p*PI/2+e*6,r=TS*.5*eo(e/.4);g.fillRect(x+cos(a)*r-2,GY-o.y+sin(a)*r-2,4,4)}g.restore()}})}
    /* hero */
    var jy=jumpY(hx),air=jy>1,hh=TS*1.45,hw=hh*112/128,fr=air?4:fl(hx/(TS*.42))%4,bob=air?0:abs(sin(hx/(TS*.42)*PI/2))*TS*.05;
    g.fillStyle='rgba(20,30,10,'+(.28*clamp(1-jy/(TS*4),.2,1))+')';g.beginPath();g.ellipse(HO,GY+TS*.04,hw*.32*(1-jy/(TS*8)),TS*.09,0,0,TAU);g.fill();
    drawImg(g,I['hero'+fr],HO-hw/2,GY-hh-jy-bob+TS*.04,hw,hh);
    var tl=tally(hx);hud(g,W,tl[0],tl[1]);
    var vg=g.createRadialGradient(W/2,H/2,min(W,H)*.45,W/2,H/2,max(W,H)*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,20,60,.28)');g.fillStyle=vg;g.fillRect(0,0,W,H)}}
}};

/* =====================  GAME STORE '96  ===================== */
BG.gamestore={label:"Game Store '96",hint:'Retro game stores, collectibles, trading card shops',dir:1,make:function(){
  var W0=0,H0=0,bgI=img('store'),items=['cart','disc','pad'].map(function(n){return img(n)}),fx=null,signs=null,tvs=[],noise=[],scan=null,lastK=0;
  var TVR=[{x:188,y:193,w:86,h:63,kind:0},{x:1000,y:193,w:90,h:62,kind:2},{x:580,y:357,w:117,h:84,kind:1}];
  function mkTV(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');x.imageSmoothingEnabled=false;return{c:c,x:x}}
  var INV=['..x.....x..','...x...x...','..xxxxxxx..','.xx.xxx.xx.','xxxxxxxxxxx','x.xxxxxxx.x','x.x.....x.x','...xx.xx...'],SHIP=['.....x.....','....xxx....','....xxx....','.xxxxxxxxx.','xxxxxxxxxxx','xx.xxxxx.xx'];
  function spr(g,pat,x,y,col,s){g.fillStyle=col;for(var r=0;r<pat.length;r++)for(var c=0;c<pat[r].length;c++)if(pat[r][c]==='x')g.fillRect(x+c*s,y+r*s,s,s)}
  function shooter(g,w,h,t){g.fillStyle='#02030c';g.fillRect(0,0,w,h);for(var i=0;i<30;i++){var y=mod(hs(i,1)*h+t*(10+hs(i,2)*30),h);g.fillStyle=i%3?'#556':'#fff';g.fillRect(fl(hs(i,3)*w),fl(y),1,1)}
    var step=fl(t*2)%2,ox=fl(sin(t*.8)*8);for(var r=0;r<3;r++)for(var c=0;c<5;c++){if(hs(c+r*5,fl(t/6))<.15)continue;spr(g,INV.slice(0,step?8:7),8+ox+c*14,6+r*10,['#ff4dd2','#3dff8a','#22e6ff'][r],1)}
    var sx=fl(w/2+sin(t*1.7)*w*.32);spr(g,SHIP,sx-5,h-9,'#ffd23f',1);g.fillStyle='#fff';for(var b=0;b<3;b++){var by=h-10-mod(t*70+b*18,h);g.fillRect(sx,fl(by),1,3)}
    if(mod(t,1.3)<.15){g.fillStyle='#ff9a2e';var ex=20+fl(hs(fl(t/1.3),4)*50);g.fillRect(ex-2,14,5,1);g.fillRect(ex,12,1,5)}
    g.fillStyle='#fff';g.font='6px monospace';g.textBaseline='top';g.fillText('1UP '+String(fl(t*37)%9999*10).padStart(5,'0'),2,0)}
  function racer(g,w,h,t){var hz=fl(h*.42),sg=g.createLinearGradient(0,0,0,hz);sg.addColorStop(0,'#2a0a5e');sg.addColorStop(1,'#ff5e7e');g.fillStyle=sg;g.fillRect(0,0,w,hz);
    g.fillStyle='#ffd23f';g.beginPath();g.arc(w/2,hz,14,PI,0);g.fill();g.fillStyle='#ff5e7e';for(var s=0;s<4;s++)g.fillRect(w/2-15,hz-3-s*3.5,30,1);
    g.fillStyle='#1b0f3a';g.beginPath();g.moveTo(0,hz);for(var x=0;x<=w;x+=6)g.lineTo(x,hz-4-abs(sin(x*.09+2))*8);g.lineTo(w,hz);g.fill();
    g.fillStyle='#0b3a2a';g.fillRect(0,hz,w,h-hz);var curve=sin(t*.45)*.9;
    for(var y=hz;y<h;y++){var z=(y-hz)/(h-hz),rw=6+z*w*.9,cxr=w/2+curve*(1-z)*(1-z)*w*.35,band=fl(1/(z+.05)*3-t*14)%2===0;
      g.fillStyle=band?'#1d6b4a':'#155a3d';g.fillRect(0,y,w,1);g.fillStyle=band?'#ff2ea6':'#fff';g.fillRect(cxr-rw/2-2-z*4,y,2+z*4,1);g.fillRect(cxr+rw/2,y,2+z*4,1);g.fillStyle=band?'#3a3a4a':'#333344';g.fillRect(cxr-rw/2,y,rw,1);if(band&&z>.1){g.fillStyle='#ffe';g.fillRect(cxr-.5-z,y,1+z*2,1)}}
    var cxp=w/2+fl(sin(t*1.1)*6);g.fillStyle='#22e6ff';g.fillRect(cxp-9,h-12,18,6);g.fillStyle='#0b2a6a';g.fillRect(cxp-6,h-15,12,4);g.fillStyle='#111';g.fillRect(cxp-10,h-7,5,4);g.fillRect(cxp+5,h-7,5,4);g.fillStyle='#ff3b3b';g.fillRect(cxp-8,h-8,3,1);g.fillRect(cxp+5,h-8,3,1);
    if(mod(t,1)<.6){g.font='bold 8px monospace';g.textAlign='center';g.textBaseline='top';g.fillStyle='#000';g.fillText('INSERT COIN',w/2+1,4);g.fillStyle='#ffd23f';g.fillText('INSERT COIN',w/2,3);g.textAlign='left'}}
  function title(g,w,h,t){for(var y=0;y<h;y+=4)for(var x=0;x<w;x+=4){var v=sin(x*.08+t)+sin(y*.1-t*1.3)+sin((x+y)*.05+t*.7);g.fillStyle='hsl('+fl(250+v*30)+',70%,'+fl(14+v*4)+'%)';g.fillRect(x,y,4,4)}
    var bx=w/2+sin(t*2.2)*w*.3,by=h*.38+abs(sin(t*3.4))*-h*.22;g.fillStyle='#ffd23f';g.beginPath();g.arc(bx,by+8,6,0,TAU);g.fill();g.fillStyle='#fff';g.fillRect(bx-3,by+4,2,2);
    g.font='bold 9px monospace';g.textAlign='center';g.textBaseline='top';var hue=fl(t*120)%360;g.fillStyle='#000';g.fillText('HI-SCORE',w/2+1,4);g.fillStyle='hsl('+hue+',100%,65%)';g.fillText('HI-SCORE',w/2,3);
    if(mod(t,.9)<.55){g.fillStyle='#000';g.fillText('PRESS START',w/2+1,h-13);g.fillStyle='#fff';g.fillText('PRESS START',w/2,h-14)}g.textAlign='left'}
  var LOOPS=[shooter,racer,title];
  function buildSigns(k){/* neon letters: on + off versions per letter */
    function sign(text,size,col,font,spacing){var m=off(10,10).x;m.font=font.replace('{s}',size);var ls=[],tw=0;for(var i=0;i<text.length;i++){var w=m.measureText(text[i]).width;ls.push({ch:text[i],w:w});tw+=w+(i?spacing:0)}
      var pad=size*.7,s={w:tw+pad*2,h:size*1.6+pad,letters:[]},x=pad;
      ls.forEach(function(L){var cw=L.w+pad*2,ch=s.h;function one(on){var o=off(cw,ch),g=o.x;g.font=font.replace('{s}',size);g.textBaseline='middle';g.lineJoin='round';
          if(on){g.shadowColor=col;g.shadowBlur=size*.45;g.strokeStyle=col;g.lineWidth=size*.12;g.strokeText(L.ch,pad,ch/2);g.shadowBlur=size*.2;g.strokeText(L.ch,pad,ch/2);g.shadowBlur=0;g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=size*.035;g.strokeText(L.ch,pad,ch/2)}
          else{g.strokeStyle='rgba(120,90,130,.55)';g.lineWidth=size*.1;g.strokeText(L.ch,pad,ch/2);g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=size*.03;g.strokeText(L.ch,pad,ch/2)}return o.c}
        s.letters.push({x:x-pad,w:cw,h:ch,on:one(true),off:one(false)});x+=L.w+spacing});
      return s}
    var F='italic 900 {s}px "Arial Rounded MT Bold","Trebuchet MS","Segoe UI",system-ui,sans-serif';
    return{games:sign('GAMES',70*k,'#ff3fd0',F,6*k),open:sign('OPEN',30*k,'#ff4040','900 {s}px "Trebuchet MS","Segoe UI",system-ui,sans-serif',3*k),bst:sign('BUY \u2022 SELL \u2022 TRADE',17*k,'#ffd23f','800 {s}px "Trebuchet MS","Segoe UI",system-ui,sans-serif',2*k)}}
  function flick(t,seed,i){var b=1,f=fl(t*14);if(hs(f,seed*13+i)<.025)b=.15;var c=mod(t+seed*4.7,9.5);if(c<.5&&(i===2||seed===2))b=hs(fl(t*22),i)<.55?.1:1;return b}
  function drawSign(g,s,cx,cy,t,seed){var x0=cx-s.w/2,y0=cy-s.h/2;for(var i=0;i<s.letters.length;i++){var L=s.letters[i],b=flick(t,seed,i);g.globalAlpha=1;g.drawImage(L.off,x0+L.x,y0,L.w,L.h);if(b>.5){g.globalAlpha=b*(.93+.07*sin(t*60+i));g.drawImage(L.on,x0+L.x,y0,L.w,L.h)}}g.globalAlpha=1}
  function buildItems(){/* glow-rimmed + depth-blurred copies of the floating props */
    if(fx||!items.every(ok))return;fx=items.map(function(im){var w=180,h=w*im.naturalHeight/im.naturalWidth,o=off(w+40,h+40,1),g=o.x;g.shadowColor='rgba(120,200,255,.55)';g.shadowBlur=16;g.drawImage(im,20,20,w,h);
      var b=off(w+40,h+40,.5),gb=b.x;if('filter' in gb)gb.filter='blur(3px)';gb.drawImage(im,20,20,w,h);return{s:o.c,b:b.c,w:w+40,h:h+40}})}
  function build(W,H){var k=max(W/1280,H/720)*1.08;lastK=k;signs=buildSigns(k*min(1,W/(430*k)));
    tvs=TVR.map(function(r){var sc=r.kind===1?1:.95;return mkTV(fl(r.w*sc),fl(r.h*sc))});
    noise=[0,1,2].map(function(n){var c=mkTV(96,72),x=c.x,d=x.createImageData(96,72);for(var i=0;i<d.data.length;i+=4){var v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);return c.c});
    var s=off(4,4,1);s.x.fillStyle='rgba(0,0,0,.22)';s.x.fillRect(0,0,4,1);s.x.fillRect(0,2,4,1);scan=s.c}
  return{resize:function(W,H){W0=W;H0=H;build(W,H)},
  draw:function(g,W,H,t){var k=lastK,iw=1280*k,ih=720*k,ow=iw-W,oh=ih-H,ox=W/2-640*k+sin(t*.06)*min(ow*.32,max(0,(iw-W)/2-10),W<760?24:9e9),oy=-oh*.5+cos(t*.045)*oh*.3;
    function X(x){return ox+x*k}function Y(y){return oy+y*k}
    g.fillStyle='#07040e';g.fillRect(0,0,W,H);
    if(ok(bgI))g.drawImage(bgI,ox,oy,iw,ih);
    /* store spotlights */
    g.globalCompositeOperation='lighter';[[310,.0],[640,1.7],[970,3.1]].forEach(function(s,i){var sx=X(s[0]+sin(t*.25+s[1])*40),bw=200*k,gr=g.createLinearGradient(0,Y(0),0,Y(560));gr.addColorStop(0,'rgba(255,220,170,.10)');gr.addColorStop(1,'rgba(255,220,170,0)');g.fillStyle=gr;g.beginPath();g.moveTo(sx-20*k,Y(-10));g.lineTo(sx+20*k,Y(-10));g.lineTo(sx+bw,Y(560));g.lineTo(sx-bw,Y(560));g.closePath();g.fill()});
    /* sign wall glow */
    var gA=.5+.5*flick(t,1,2),wg=g.createRadialGradient(X(640),Y(70),0,X(640),Y(70),260*k);wg.addColorStop(0,'rgba(255,63,208,'+(.32*gA)+')');wg.addColorStop(1,'rgba(255,63,208,0)');g.fillStyle=wg;g.fillRect(X(380),Y(-190),520*k,520*k);
    g.globalCompositeOperation='source-over';
    /* TVs: attract-mode loops */
    TVR.forEach(function(r,i){var tv=tvs[i],tg=tv.x,lt=t+i*3.3+1,stat=mod(lt,9+i*1.7)<.32;
      if(stat){tg.drawImage(noise[fl(t*30)%3],0,0,tv.c.width,tv.c.height)}else LOOPS[r.kind](tg,tv.c.width,tv.c.height,lt);
      var x=X(r.x),y=Y(r.y),w=r.w*k,h=r.h*k;if(x>W||x+w<0)return;
      g.save();rrect(g,x,y,w,h,7*k);g.clip();g.imageSmoothingEnabled=false;g.globalAlpha=.92+.08*sin(t*50+i);g.drawImage(tv.c,x,y,w,h);g.imageSmoothingEnabled=true;g.globalAlpha=1;
      g.fillStyle=g.createPattern(scan,'repeat');g.fillRect(x,y,w,h);var rb=mod(t*.35+i*.3,1.3)*h*1.3-h*.15,rg=g.createLinearGradient(0,y+rb-h*.12,0,y+rb+h*.12);rg.addColorStop(0,'rgba(255,255,255,0)');rg.addColorStop(.5,'rgba(255,255,255,.07)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(x,y,w,h);
      var gl=g.createRadialGradient(x+w*.3,y+h*.2,0,x+w*.5,y+h*.5,w*.75);gl.addColorStop(0,'rgba(255,255,255,.13)');gl.addColorStop(.5,'rgba(255,255,255,0)');gl.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=gl;g.fillRect(x,y,w,h);g.restore();
      g.globalCompositeOperation='lighter';var col=['80,120,255','255,110,150','150,90,255'][r.kind],sp=g.createRadialGradient(x+w/2,y+h/2,w*.3,x+w/2,y+h/2,w*1.5);sp.addColorStop(0,'rgba('+col+','+(stat?.22:.16)+')');sp.addColorStop(1,'rgba('+col+',0)');g.fillStyle=sp;g.fillRect(x-w,y-h*1.3,w*3,h*3.6);g.globalCompositeOperation='source-over'});
    /* neon signs */
    var narrow=W<760;drawSign(g,signs.games,X(640),Y(narrow?62:68),t,1);drawSign(g,signs.bst,X(640),Y(narrow?118:124),t,3);
    if(narrow)drawSign(g,signs.open,X(640),Y(158),t,2);else{var oxs=X(880),oys=Y(80);g.strokeStyle='#22e6ff';g.shadowColor='#22e6ff';g.shadowBlur=14*k;g.lineWidth=3*k;var ob=signs.open,ofl=flick(t,2,1);g.globalAlpha=ofl>.5?1:.25;rrect(g,oxs-ob.w*.42,oys-ob.h*.32,ob.w*.84,ob.h*.64,10*k);g.stroke();g.shadowBlur=0;g.globalAlpha=1;drawSign(g,ob,oxs,oys,t,2)}
    /* blacklight carpet confetti glints */
    g.globalCompositeOperation='lighter';for(var i=0;i<46;i++){var gx=hs(i,21)*1280,gy=560+hs(i,22)*160;if(gx>190&&gx<1100&&gy>566)gy=548+hs(i,23)*16;var tw=sin(t*(1.5+hs(i,24)*2)+i*2.1);if(tw<.55)continue;var a=(tw-.55)/.45,cc=['34,230,255','255,63,208','255,210,63'][i%3],px=X(gx),py=Y(gy),s=(3+a*5)*k;
      g.fillStyle='rgba('+cc+','+(a*.9)+')';g.fillRect(px-s,py-.6*k,s*2,1.2*k);g.fillRect(px-.6*k,py-s,1.2*k,s*2)}
    /* dust motes in the light */
    for(var d=0;d<40;d++){var dx=mod(hs(d,31)*W+sin(t*.2+d)*30+t*4*(hs(d,32)-.5),W),dy=mod(hs(d,33)*H-t*(4+hs(d,34)*8),H),da=.25+.25*sin(t*2+d);g.fillStyle='rgba(255,230,200,'+da.toFixed(3)+')';g.fillRect(dx,dy,1.6,1.6)}
    g.globalCompositeOperation='source-over';
    /* floating cartridges, discs and controllers with depth */
    buildItems();if(fx){var N=W<700?3:5;for(var j=0;j<N;j++){var z=.62+hs(j,41)*.38,o=fx[j%3],sz=min(W,H)*(W<700?.2:.14)*z,sp=14+22*z,span=H+sz*2.4,y=H+sz-mod(t*sp+hs(j,42)*span,span),x=(j%2?.9-.1*hs(j,43):.06+.1*hs(j,43))*W+sin(t*.4+j)*18*z,rot=sin(t*.35+j*1.7)*.35;
      var sc=sz/o.w*1.25;g.save();g.translate(x,y);g.rotate(rot);if(j%3===1)g.scale(1,.75+.25*cos(t*1.2+j));g.globalAlpha=.95;g.drawImage(o.s,-o.w*sc/2,-o.h*sc/2,o.w*sc,o.h*sc);
      if(j%3===1){g.globalCompositeOperation='lighter';g.globalAlpha=.35+.25*sin(t*3+j);var sh=g.createLinearGradient(-o.w*sc/2,0,o.w*sc/2,0),p0=mod(t*.6+j,2)-.5;sh.addColorStop(clamp(p0-.15,0,1),'rgba(255,255,255,0)');sh.addColorStop(clamp(p0,0,1),'rgba(180,255,240,.6)');sh.addColorStop(clamp(p0+.15,0,1),'rgba(255,255,255,0)');g.fillStyle=sh;g.beginPath();g.ellipse(0,0,o.w*sc*.36,o.h*sc*.36,0,0,TAU);g.fill()}
      g.restore()}g.globalAlpha=1}
    /* VHS: scanlines, tracking band, on-screen display */
    g.fillStyle=g.createPattern(scan,'repeat');g.globalAlpha=.35;g.fillRect(0,0,W,H);g.globalAlpha=1;
    var tb=mod(t,8.5);if(tb<1.4){var ty=(tb/1.4)*(H+80)-40;g.globalAlpha=.12;g.drawImage(noise[fl(t*24)%3],0,0,96,8,0,ty,W,26);g.globalAlpha=.08;g.fillStyle='#fff';g.fillRect(0,ty+10,W,2);g.globalAlpha=1}
    var f=clamp(W/48,13,22);g.font='700 '+f+'px "Courier New",monospace';g.textBaseline='top';g.textAlign='left';g.fillStyle='rgba(0,0,0,.6)';var pl='PLAY '+(mod(t,1.2)<.75?'\u25B6':' ');g.fillText(pl,f*1.1+2,f*1.1+2);g.fillStyle='#f4f4ff';g.fillText(pl,f*1.1,f*1.1);
    var secs=fl(t+3*3600+27*60),cl='SP  '+fl(secs/3600)+':'+String(fl(secs/60)%60).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');g.textAlign='right';g.fillStyle='rgba(0,0,0,.6)';g.fillText(cl,W-f*1.1+2,f*1.1+2);g.fillStyle='#f4f4ff';g.fillText(cl,W-f*1.1,f*1.1);
    var vg=g.createRadialGradient(W/2,H*.45,min(W,H)*.35,W/2,H*.45,max(W,H)*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,W,H)}}
}};
})();
