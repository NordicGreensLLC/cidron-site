/* Cidron Mouse Lab: every Cidron cursor effect on one page, with a picker.
   Standalone file. The existing effects are copied unchanged from fx.js (fx.js itself is not loaded or modified).
   Backgrounds live in mouse-lab-bg.js (loaded first); this file holds the picker (Mouse / Backgrounds tabs) and the shareable URL state. */
(function(){
'use strict';
var body=document.body,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var TAU=Math.PI*2,PI=Math.PI,sin=Math.sin,cos=Math.cos,R=Math.random,hyp=Math.hypot;
function rr(a,b){return a+R()*(b-a)}
function mod(a,n){return((a%n)+n)%n}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function hexA(h,a){var n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+a+')'}
function hash(n,m){var s=sin(n*12.9898+m*78.233)*43758.5453;return s-Math.floor(s)}
var PAL=(body.dataset.pal||'#ff2e93,#22e6ff,#ffd166,#8f5bff').split(',');
function C(i){return PAL[i%PAL.length]}
var EMOJI=(body.dataset.emoji||'⭐,✨,🌟').split(',');

/* ---------- offscreen helpers ---------- */
var S=1; /* background render scale, lowered automatically on slow devices */
function mk(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*S));c.height=Math.max(1,Math.round(h*S));var x=c.getContext('2d');x.scale(S,S);return{c:c,x:x}}
function pat(g,c,m){var p=g.createPattern(c,m||'repeat-x');if(p.setTransform)p.setTransform(new DOMMatrix().scale(1/S));return p}
/* draw a seamless horizontally repeating strip; sh = how far content has travelled (px) */
function strip(g,p,pw,sh,y,h,W){g.save();g.translate(mod(sh,pw),y);g.fillStyle=p;g.fillRect(-pw,0,W+pw,h);g.restore()}
function vgrad(g,h,stops){var gr=g.createLinearGradient(0,0,0,h);for(var i=0;i<stops.length;i++)gr.addColorStop(stops[i][0],stops[i][1]);return gr}
function glow(g,x,y,r,col,a){var gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,hexA(col,a));gr.addColorStop(1,hexA(col,0));g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
/* periodic ridge: sum of sines with whole numbers of cycles across width pw, so the tile wraps with no seam */
function ridge(x,pw,ph,ks,as){var v=0;for(var i=0;i<ks.length;i++)v+=as[i]*sin(TAU*ks[i]*x/pw+ph[i]);return v}


/* =====================  CURSOR EFFECTS  ===================== */
var P={x:-999,y:-999,tx:-999,ty:-999,dx:0,dy:0,d:0,sp:0,ready:false,down:false,hit:0};
function stepper(step){var acc=0;return function(cb){var d=P.d;acc+=d;while(acc>=step){acc-=step;var f=d?acc/d:0;cb(P.x-P.dx*f,P.y-P.dy*f)}}}
function purge(a,test){for(var i=a.length-1;i>=0;i--)if(test(a[i]))a.splice(i,1)}
function star(g,x,y,r,rot,pts,inner){g.beginPath();for(var i=0;i<pts*2;i++){var a=rot+i*PI/pts,rad=i%2?r*inner:r;g.lineTo(x+cos(a)*rad,y+sin(a)*rad)}g.closePath();g.fill()}
function flake(g,x,y,r,rot){g.beginPath();for(var i=0;i<3;i++){var a=rot+i*PI/3;g.moveTo(x+cos(a)*r,y+sin(a)*r);g.lineTo(x-cos(a)*r,y-sin(a)*r);
  for(var s=-1;s<=1;s+=2){var bx=x+cos(a)*r*.55*s,by=y+sin(a)*r*.55*s;g.moveTo(bx,by);g.lineTo(bx+cos(a+.9)*r*.28*s,by+sin(a+.9)*r*.28*s);g.moveTo(bx,by);g.lineTo(bx+cos(a-.9)*r*.28*s,by+sin(a-.9)*r*.28*s)}}g.stroke()}
function emojiFont(g,s){g.font=s+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle'}
function burstAt(arr,mkp,n){for(var i=0;i<n;i++)arr.push(mkp(i))}

var TR={};
TR.comet={label:'Comet Trail',make:function(){var pts=[],sparks=[];return{draw:function(g,dt,t){
  pts.push({x:P.x,y:P.y,a:0});for(var i=0;i<pts.length;i++)pts[i].a+=dt;while(pts.length&&pts[0].a>.75)pts.shift();
  g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
  for(var i2=1;i2<pts.length;i2++){var a=pts[i2],b=pts[i2-1],k=1-a.a/.75;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(a.x,a.y);g.lineWidth=22*k;g.strokeStyle=hexA(C(0),.16*k);g.stroke();g.lineWidth=6*k+1;g.strokeStyle=hexA(C(1),.85*k);g.stroke()}
  if(P.sp>30)for(var s=0;s<2;s++)sparks.push({x:P.x,y:P.y,vx:rr(-60,60)-P.dx*3,vy:rr(-60,60)-P.dy*3,l:1});
  for(var j=0;j<sparks.length;j++){var q=sparks[j];q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt*1.6;g.fillStyle=hexA(C(2),Math.max(0,q.l));g.beginPath();g.arc(q.x,q.y,1.8*q.l+.4,0,TAU);g.fill()}purge(sparks,function(q){return q.l<=0});
  glow(g,P.x,P.y,34,C(1),.9);g.fillStyle='#fff';g.beginPath();g.arc(P.x,P.y,5,0,TAU);g.fill()}}}};

TR.sparkles={label:'Sparkle Dust',make:function(){var ps=[],st=stepper(16);return{draw:function(g,dt,t){
  st(function(x,y){ps.push({x:x+rr(-6,6),y:y+rr(-6,6),vx:rr(-30,30),vy:rr(-40,10),r:rr(5,12),rot:rr(0,PI),l:1,c:C(Math.floor(R()*4))})});
  if(R()<.25)ps.push({x:P.x+rr(-14,14),y:P.y+rr(-14,14),vx:0,vy:-12,r:rr(4,9),rot:0,l:1,c:C(2)});
  g.globalCompositeOperation='lighter';for(var i=0;i<ps.length;i++){var p=ps[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=40*dt;p.l-=dt*1.1;p.rot+=dt*2;var s=Math.max(0,p.l);g.fillStyle=hexA(p.c,s);star(g,p.x,p.y,p.r*s+1,p.rot,4,.25);}
  purge(ps,function(p){return p.l<=0});glow(g,P.x,P.y,18,C(2),.5)}}}};

TR.ripple={label:'Ripple Rings',make:function(){var rs=[],st=stepper(46),i0=0;return{draw:function(g,dt,t){
  st(function(x,y){rs.push({x:x,y:y,r:4,mr:rr(70,110),c:C(i0++)})});if(P.hit){rs.push({x:P.x,y:P.y,r:4,mr:200,c:C(2)});P.hit=0}
  g.lineWidth=2.4;for(var i=0;i<rs.length;i++){var r=rs[i];r.r+=(r.mr-r.r)*dt*2.2+dt*14;var k=1-r.r/r.mr;g.strokeStyle=hexA(r.c,Math.max(0,k)*.9);g.beginPath();g.arc(r.x,r.y,r.r,0,TAU);g.stroke();g.strokeStyle=hexA(r.c,Math.max(0,k)*.4);g.beginPath();g.arc(r.x,r.y,r.r*.62,0,TAU);g.stroke()}
  purge(rs,function(r){return r.mr-r.r<1.5});g.fillStyle=C(0);g.beginPath();g.arc(P.x,P.y,4,0,TAU);g.fill()}}}};

TR.magnetic={label:'Magnetic Dots',make:function(){var cx=P.x,cy=P.y;return{draw:function(g,dt,t){
  cx+=(P.x-cx)*Math.min(1,dt*9);cy+=(P.y-cy)*Math.min(1,dt*9);var W=innerWidth,H=innerHeight,sp=W<600?30:36,Rr=190;
  var x0=Math.max(0,Math.floor((cx-Rr)/sp)),x1=Math.ceil((cx+Rr)/sp),y0=Math.max(0,Math.floor((cy-Rr)/sp)),y1=Math.ceil((cy+Rr)/sp);
  for(var gy=y0;gy<=y1;gy++)for(var gx=x0;gx<=x1;gx++){var x=gx*sp+sp/2,y=gy*sp+sp/2,dx=cx-x,dy=cy-y,d=hyp(dx,dy);if(d>Rr)continue;var f=1-d/Rr,f2=f*f,px=x+dx*f2*.55,py=y+dy*f2*.55;
    g.fillStyle=hexA(f>.6?C(2):f>.3?C(1):C(0),.25+.75*f);g.beginPath();g.arc(px,py,1.5+f2*8,0,TAU);g.fill()}
  g.strokeStyle=hexA(C(1),.6);g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,22+sin(t*3)*3,0,TAU);g.stroke()}}}};

TR.orb={label:'Glowing Orb',make:function(){var x=P.x,y=P.y,h=[];return{draw:function(g,dt,t){
  x+=(P.x-x)*Math.min(1,dt*7);y+=(P.y-y)*Math.min(1,dt*7);h.push({x:x,y:y});if(h.length>16)h.shift();g.globalCompositeOperation='lighter';
  for(var i=0;i<h.length;i++){var k=i/h.length;glow(g,h[i].x,h[i].y,40*k+8,C(i%2?1:3),.12*k)}
  var pr=1+.12*sin(t*4);glow(g,x,y,90*pr,C(1),.4);glow(g,x,y,48*pr,C(3),.6);glow(g,x,y,22,'#ffffff',.95);
  g.strokeStyle=hexA(C(2),.5);g.lineWidth=1.5;g.beginPath();g.arc(x,y,30+sin(t*2)*4,0,TAU);g.stroke()}}}};

TR.constellation={label:'Constellation',make:function(){var ns=[];for(var i=0;i<30;i++)ns.push({x:P.x+rr(-200,200),y:P.y+rr(-200,200),vx:rr(-20,20),vy:rr(-20,20)});return{draw:function(g,dt,t){
  g.lineWidth=1;for(var i=0;i<ns.length;i++){var n=ns[i];n.x+=n.vx*dt;n.y+=n.vy*dt;var dx=P.x-n.x,dy=P.y-n.y,d=hyp(dx,dy)||1;n.vx+=dx/d*40*dt+rr(-30,30)*dt;n.vy+=dy/d*40*dt+rr(-30,30)*dt;n.vx*=.985;n.vy*=.985;
    if(d>280){n.x=P.x+rr(-160,160);n.y=P.y+rr(-160,160);n.vx=n.vy=0}}
  for(var a=0;a<ns.length;a++){for(var b=a+1;b<ns.length;b++){var d2=hyp(ns[a].x-ns[b].x,ns[a].y-ns[b].y);if(d2<120){g.strokeStyle=hexA(C(1),(1-d2/120)*.6);g.beginPath();g.moveTo(ns[a].x,ns[a].y);g.lineTo(ns[b].x,ns[b].y);g.stroke()}}
    var dc=hyp(ns[a].x-P.x,ns[a].y-P.y);if(dc<170){g.strokeStyle=hexA(C(2),(1-dc/170)*.8);g.beginPath();g.moveTo(ns[a].x,ns[a].y);g.lineTo(P.x,P.y);g.stroke()}
    g.fillStyle='#fff';g.beginPath();g.arc(ns[a].x,ns[a].y,2+(a%3)*.6,0,TAU);g.fill()}
  glow(g,P.x,P.y,26,C(2),.8)}}}};

TR.ink={label:'Ink Trail',make:function(){var pts=[];return{draw:function(g,dt,t){
  pts.push({x:P.x,y:P.y,w:clamp(16-P.sp*.012,2.5,14),a:0});for(var i=0;i<pts.length;i++)pts[i].a+=dt;while(pts.length&&pts[0].a>1.5)pts.shift();
  g.lineCap='round';g.lineJoin='round';for(var i2=1;i2<pts.length;i2++){var a=pts[i2],b=pts[i2-1],k=1-a.a/1.5;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(a.x,a.y);g.lineWidth=a.w*(.35+.65*k);g.strokeStyle=hexA(k>.5?C(0):C(3),.9*k);g.stroke()}
  g.fillStyle=C(0);g.beginPath();g.arc(P.x,P.y,6,0,TAU);g.fill();g.fillStyle=hexA('#ffffff',.7);g.beginPath();g.arc(P.x-1.5,P.y-1.5,2,0,TAU);g.fill()}}}};

TR.fireflies={label:'Firefly Swarm',make:function(){var cx=P.x,cy=P.y,f=[];for(var i=0;i<22;i++)f.push({a:rr(0,TAU),r:rr(20,110),s:rr(.5,1.6)*(R()<.5?-1:1),p:rr(0,6),x:P.x,y:P.y});return{draw:function(g,dt,t){
  cx+=(P.x-cx)*Math.min(1,dt*5);cy+=(P.y-cy)*Math.min(1,dt*5);g.globalCompositeOperation='lighter';
  for(var i=0;i<f.length;i++){var q=f[i];q.a+=q.s*dt;var tx=cx+cos(q.a)*q.r*(1+.3*sin(t+q.p)),ty=cy+sin(q.a*1.3)*q.r*.8;q.x+=(tx-q.x)*Math.min(1,dt*3);q.y+=(ty-q.y)*Math.min(1,dt*3);
    var fl=.35+.65*Math.max(0,sin(t*2.2+q.p*3));glow(g,q.x,q.y,20,i%3?C(2):C(1),.8*fl);g.fillStyle=hexA('#ffffff',fl);g.beginPath();g.arc(q.x,q.y,1.8,0,TAU);g.fill()}}}}};

TR.emoji={label:'Emoji Parade',make:function(){var ch=[];for(var i=0;i<6;i++)ch.push({x:P.x,y:P.y,a:0});return{draw:function(g,dt,t){
  emojiFont(g,34);var tx=P.x,ty=P.y;for(var i=0;i<ch.length;i++){var c=ch[i],k=Math.min(1,dt*(12-i*1.4));c.x+=(tx-c.x)*k;c.y+=(ty-c.y)*k;c.a=Math.atan2(ty-c.y,tx-c.x);
    var s=1-i*.1;g.save();g.translate(c.x,c.y+sin(t*6-i)*3);g.scale(s,s);g.globalAlpha=1-i*.1;g.fillText(EMOJI[i%EMOJI.length],0,0);g.restore();tx=c.x-cos(c.a)*8;ty=c.y-sin(c.a)*8}
  g.globalAlpha=1}}}};

TR.bubbles={label:'Soap Bubbles',make:function(){var bs=[],st=stepper(22);return{draw:function(g,dt,t){
  st(function(x,y){bs.push({x:x+rr(-8,8),y:y,r:rr(5,18),vy:-rr(30,70),w:rr(0,6),l:1,c:C(Math.floor(R()*3))})});
  for(var i=0;i<bs.length;i++){var b=bs[i];b.y+=b.vy*dt;b.w+=dt*3;b.x+=sin(b.w)*18*dt;b.l-=dt*.45;var a=Math.max(0,Math.min(1,b.l*1.5));
    g.fillStyle=hexA(b.c,.12*a);g.beginPath();g.arc(b.x,b.y,b.r,0,TAU);g.fill();g.strokeStyle=hexA(b.c,.85*a);g.lineWidth=1.6;g.stroke();
    g.fillStyle='rgba(255,255,255,'+.9*a+')';g.beginPath();g.arc(b.x-b.r*.35,b.y-b.r*.35,b.r*.2,0,TAU);g.fill()}
  purge(bs,function(b){return b.l<=0});g.strokeStyle=hexA(C(1),.7);g.lineWidth=2;g.beginPath();g.arc(P.x,P.y,10,0,TAU);g.stroke()}}}};

TR.confetti={label:'Confetti Cannon',make:function(){var cs=[],st=stepper(10);function add(x,y,n,sp){for(var i=0;i<n;i++)cs.push({x:x,y:y,vx:rr(-sp,sp)+P.dx*4,vy:rr(-sp,sp*.3)-60,r:rr(0,TAU),vr:rr(-9,9),w:rr(5,10),h:rr(3,6),l:1,c:C(Math.floor(R()*5))})}
  return{draw:function(g,dt,t){st(function(x,y){add(x,y,1,90)});if(P.hit){add(P.x,P.y,40,380);P.hit=0}
  for(var i=0;i<cs.length;i++){var c=cs[i];c.vy+=520*dt;c.vx*=.99;c.x+=c.vx*dt;c.y+=c.vy*dt;c.r+=c.vr*dt;c.l-=dt*.55;g.save();g.translate(c.x,c.y);g.rotate(c.r);g.scale(1,Math.abs(sin(c.r*1.3))*.8+.2);g.fillStyle=hexA(c.c,Math.max(0,Math.min(1,c.l*2)));g.fillRect(-c.w/2,-c.h/2,c.w,c.h);g.restore()}
  purge(cs,function(c){return c.l<=0||c.y>innerHeight+20});g.fillStyle=C(2);g.beginPath();g.arc(P.x,P.y,5,0,TAU);g.fill()}}}};

TR.rainbow={label:'Rainbow Ribbon',make:function(){var pts=[];return{draw:function(g,dt,t){
  pts.push({x:P.x,y:P.y});if(pts.length>34)pts.shift();var cols=['#ff4d6d','#ffa94d','#ffe066','#69db7c','#4dabf7','#9775fa'];g.lineCap='round';g.lineJoin='round';
  for(var j=0;j<cols.length;j++){g.beginPath();for(var i=0;i<pts.length;i++){var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],nx=-(b.y-a.y),ny=b.x-a.x,l=hyp(nx,ny)||1,k=i/pts.length,o=(j-2.5)*5*k+sin(t*8+i*.5)*3*k*(j%2?1:-1);
      var x=pts[i].x+nx/l*o,y=pts[i].y+ny/l*o;i?g.lineTo(x,y):g.moveTo(x,y)}g.lineWidth=4;g.strokeStyle=cols[j];g.globalAlpha=.9;g.stroke()}
  g.globalAlpha=1;g.fillStyle='#fff';g.beginPath();g.arc(P.x,P.y,5,0,TAU);g.fill()}}}};

TR.electric={label:'Electric Arc',make:function(){var anchors=[],ft=0,paths=[];for(var i=0;i<4;i++)anchors.push({x:P.x,y:P.y});return{draw:function(g,dt,t){
  var tx=P.x,ty=P.y;for(var i=0;i<anchors.length;i++){var a=anchors[i],k=Math.min(1,dt*(9-i*1.7));a.x+=(tx-a.x)*k;a.y+=(ty-a.y)*k;tx=a.x;ty=a.y}
  ft-=dt;if(ft<=0){ft=.04;paths=[];var prev={x:P.x,y:P.y};for(var j=0;j<anchors.length;j++){var q=anchors[j],pts=[[prev.x,prev.y]],n=7;for(var s=1;s<n;s++){var f=s/n;pts.push([prev.x+(q.x-prev.x)*f+rr(-18,18),prev.y+(q.y-prev.y)*f+rr(-18,18)])}pts.push([q.x,q.y]);paths.push(pts);prev=q}
    for(var b=0;b<2;b++){var an=anchors[Math.floor(R()*anchors.length)],bp=[[an.x,an.y]];var ang=rr(0,TAU);for(var s2=1;s2<5;s2++)bp.push([an.x+cos(ang+rr(-.5,.5))*s2*14,an.y+sin(ang+rr(-.5,.5))*s2*14]);paths.push(bp)}}
  g.globalCompositeOperation='lighter';g.lineJoin='round';for(var pass=0;pass<2;pass++){g.lineWidth=pass?1.6:7;g.strokeStyle=pass?'#ffffff':hexA(C(1),.3);for(var p=0;p<paths.length;p++){g.beginPath();paths[p].forEach(function(pt,i){i?g.lineTo(pt[0],pt[1]):g.moveTo(pt[0],pt[1])});g.stroke()}}
  glow(g,P.x,P.y,40,C(1),.9);for(var a2=0;a2<anchors.length;a2++)glow(g,anchors[a2].x,anchors[a2].y,14,C(0),.8)}}}};

TR.pixel={label:'Pixel Trail',make:function(){var cells={},list=[],cs=16;return{draw:function(g,dt,t){
  var gx=Math.floor(P.x/cs),gy=Math.floor(P.y/cs),key=gx+','+gy;var steps=Math.max(1,Math.ceil(P.d/cs));
  for(var s=0;s<=steps;s++){var px=P.x-P.dx*(1-s/steps),py=P.y-P.dy*(1-s/steps),k2=Math.floor(px/cs)+','+Math.floor(py/cs);if(!cells[k2]){var c={x:Math.floor(px/cs)*cs,y:Math.floor(py/cs)*cs,l:1,c:C(Math.floor(t*3+s)%4)};cells[k2]=c;list.push({k:k2,c:c})}else cells[k2].l=1}
  for(var i=0;i<list.length;i++){var c2=list[i].c;c2.l-=dt*.9;var l=Math.floor(c2.l*5)/5;if(l>0){g.fillStyle=hexA(c2.c,l);var sz=cs*(.4+.6*l);g.fillRect(c2.x+(cs-sz)/2,c2.y+(cs-sz)/2,sz,sz)}}
  for(var j=list.length-1;j>=0;j--)if(list[j].c.l<=0){delete cells[list[j].k];list.splice(j,1)}
  g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(gx*cs,gy*cs,cs,cs)}}}};

TR.satellites={label:'Orbiting Moons',make:function(){var cx=P.x,cy=P.y,m=[{r:30,s:4,c:0,h:[]},{r:52,s:-2.8,c:1,h:[]},{r:78,s:2,c:2,h:[]}];return{draw:function(g,dt,t){
  cx+=(P.x-cx)*Math.min(1,dt*10);cy+=(P.y-cy)*Math.min(1,dt*10);g.globalCompositeOperation='lighter';glow(g,cx,cy,30,C(3),.6);
  for(var i=0;i<m.length;i++){var o=m[i],a=t*o.s+i*2,x=cx+cos(a)*o.r,y=cy+sin(a)*o.r*.9;o.h.push({x:x,y:y});if(o.h.length>14)o.h.shift();
    g.strokeStyle=hexA(C(o.c),.18);g.lineWidth=1;g.beginPath();g.arc(cx,cy,o.r,0,TAU);g.stroke();
    for(var j=1;j<o.h.length;j++){var k=j/o.h.length;g.strokeStyle=hexA(C(o.c),k*.7);g.lineWidth=5*k;g.lineCap='round';g.beginPath();g.moveTo(o.h[j-1].x,o.h[j-1].y);g.lineTo(o.h[j].x,o.h[j].y);g.stroke()}
    glow(g,x,y,16,C(o.c),.9);g.fillStyle='#fff';g.beginPath();g.arc(x,y,3.2,0,TAU);g.fill()}}}}};

TR.ember={label:'Ember Trail',make:function(){var ps=[],st=stepper(7);return{draw:function(g,dt,t){
  st(function(x,y){ps.push({x:x+rr(-5,5),y:y+rr(-5,5),vx:rr(-25,25)-P.dx,vy:-rr(40,110),l:1,r:rr(2,5)})});if(R()<.5)ps.push({x:P.x+rr(-6,6),y:P.y,vx:rr(-10,10),vy:-rr(30,80),l:1,r:rr(2,4)});
  g.globalCompositeOperation='lighter';for(var i=0;i<ps.length;i++){var p=ps[i];p.x+=p.vx*dt+sin(t*5+i)*.4;p.y+=p.vy*dt;p.l-=dt*.9;var l=Math.max(0,p.l),col=l>.65?'#fff1a8':l>.35?'#ff9f43':'#e0443a';glow(g,p.x,p.y,p.r*4*l+3,col,.55*l);g.fillStyle=hexA(col,l);g.beginPath();g.arc(p.x,p.y,p.r*l,0,TAU);g.fill()}
  purge(ps,function(p){return p.l<=0});glow(g,P.x,P.y,30,'#ff9f43',.8);glow(g,P.x,P.y,12,'#fff1a8',1)}}}};

TR.lens={label:'Targeting Lens',make:function(){var r=30,rot=0,x=P.x,y=P.y;return{draw:function(g,dt,t){
  x+=(P.x-x)*Math.min(1,dt*14);y+=(P.y-y)*Math.min(1,dt*14);var tr=34+Math.min(26,P.sp*.03)+(P.down?-8:0);r+=(tr-r)*Math.min(1,dt*10);rot+=dt*(.8+P.sp*.004);
  g.strokeStyle=C(2);g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();g.strokeStyle=hexA(C(2),.35);g.beginPath();g.arc(x,y,r+12,0,TAU);g.stroke();
  g.strokeStyle=C(0);g.lineWidth=3;for(var i=0;i<4;i++){var a=rot+i*PI/2;g.beginPath();g.arc(x,y,r+6,a,a+.5);g.stroke()}
  g.strokeStyle=C(2);g.lineWidth=1.5;g.beginPath();g.moveTo(x-r-16,y);g.lineTo(x-6,y);g.moveTo(x+6,y);g.lineTo(x+r+16,y);g.moveTo(x,y-r-16);g.lineTo(x,y-6);g.moveTo(x,y+6);g.lineTo(x,y+r+16);g.stroke();
  g.fillStyle=C(2);g.font='11px ui-monospace,Menlo,Consolas,monospace';g.textAlign='left';g.textBaseline='alphabetic';g.fillText('x:'+Math.round(x)+' y:'+Math.round(y),x+r+10,y-r-6);
  g.fillStyle=hexA(C(0),.9);g.beginPath();g.arc(x,y,3,0,TAU);g.fill()}}}};

TR.chevrons={label:'Chevron Trail',make:function(){var hd=0,tr=[],st=stepper(26);return{draw:function(g,dt,t){
  if(P.d>.5){var a=Math.atan2(P.dy,P.dx),da=Math.atan2(sin(a-hd),cos(a-hd));hd+=da*Math.min(1,dt*10)}
  st(function(x,y){tr.push({x:x,y:y,a:hd,l:1})});g.lineCap='round';g.lineJoin='round';
  for(var i=0;i<tr.length;i++){var c=tr[i];c.l-=dt*.9;var l=Math.max(0,c.l);g.save();g.translate(c.x,c.y);g.rotate(c.a);g.strokeStyle=hexA(i%2?C(0):C(2),l);g.lineWidth=3;g.beginPath();g.moveTo(-6*l-2,-8*l-1);g.lineTo(4,0);g.lineTo(-6*l-2,8*l+1);g.stroke();g.restore()}
  purge(tr,function(c){return c.l<=0});g.save();g.translate(P.x,P.y);g.rotate(hd);g.fillStyle=C(2);g.beginPath();g.moveTo(16,0);g.lineTo(-10,-11);g.lineTo(-4,0);g.lineTo(-10,11);g.closePath();g.fill();g.strokeStyle=C(0);g.lineWidth=2;g.stroke();g.restore()}}}};

TR.splats={label:'Paint Splats',make:function(){var sp=[],st=stepper(70),i0=0;return{draw:function(g,dt,t){
  function add(x,y,s){var c=C(i0++),drops=[];for(var i=0;i<9;i++){var a=rr(0,TAU),d=rr(.8,2.2)*s;drops.push({x:cos(a)*d*18,y:sin(a)*d*18,r:rr(2,7)*s})}sp.push({x:x,y:y,s:s,c:c,l:0,life:1,drops:drops})}
  st(function(x,y){add(x,y,rr(.8,1.3))});if(P.hit){add(P.x,P.y,2);P.hit=0}
  for(var i=0;i<sp.length;i++){var q=sp[i];q.l=Math.min(1,q.l+dt*6);q.life-=dt*.4;var a=Math.max(0,Math.min(1,q.life*1.6)),e=1-Math.pow(1-q.l,3);g.fillStyle=hexA(q.c,.9*a);g.beginPath();g.arc(q.x,q.y,16*q.s*e,0,TAU);g.fill();
    for(var d=0;d<q.drops.length;d++){var dr=q.drops[d];g.beginPath();g.arc(q.x+dr.x*e,q.y+dr.y*e,dr.r*e,0,TAU);g.fill()}}
  purge(sp,function(q){return q.life<=0});g.fillStyle='#fff';g.strokeStyle=C(0);g.lineWidth=3;g.beginPath();g.arc(P.x,P.y,7,0,TAU);g.fill();g.stroke()}}}};

TR.leaves={label:'Falling Leaves',make:function(){var ls=[],st=stepper(26),cols=['#ff8a5b','#ffb347','#d6452a','#e9b23f'];return{draw:function(g,dt,t){
  st(function(x,y){ls.push({x:x,y:y,vx:rr(-30,30),vy:rr(10,50),r:rr(0,TAU),vr:rr(-3,3),s:rr(8,15),w:rr(0,6),l:1,c:cols[Math.floor(R()*4)]})});
  for(var i=0;i<ls.length;i++){var l=ls[i];l.w+=dt*3;l.x+=(l.vx+sin(l.w)*50)*dt;l.y+=l.vy*dt;l.vy+=22*dt;l.r+=l.vr*dt;l.l-=dt*.4;g.save();g.translate(l.x,l.y);g.rotate(l.r);g.fillStyle=hexA(l.c,Math.max(0,Math.min(1,l.l*2)));
    g.beginPath();g.moveTo(-l.s,0);g.quadraticCurveTo(0,-l.s*.7,l.s,0);g.quadraticCurveTo(0,l.s*.7,-l.s,0);g.fill();g.strokeStyle='rgba(60,20,10,.4)';g.lineWidth=1;g.beginPath();g.moveTo(-l.s,0);g.lineTo(l.s,0);g.stroke();g.restore()}
  purge(ls,function(l){return l.l<=0||l.y>innerHeight+30});g.fillStyle=cols[0];g.beginPath();g.arc(P.x,P.y,6,0,TAU);g.fill()}}}};

TR.snow={label:'Snowflake Flurry',make:function(){var fs=[],st=stepper(14);return{draw:function(g,dt,t){
  st(function(x,y){fs.push({x:x+rr(-8,8),y:y,vx:rr(-20,20),vy:rr(15,45),r:rr(4,10),a:rr(0,PI),va:rr(-1.5,1.5),w:rr(0,6),l:1})});
  g.lineCap='round';for(var i=0;i<fs.length;i++){var f=fs[i];f.w+=dt*2;f.x+=(f.vx+sin(f.w)*25)*dt;f.y+=f.vy*dt;f.a+=f.va*dt;f.l-=dt*.35;g.strokeStyle='rgba(235,248,255,'+Math.max(0,Math.min(1,f.l*2))+')';g.lineWidth=1.4;flake(g,f.x,f.y,f.r,f.a)}
  purge(fs,function(f){return f.l<=0});g.strokeStyle='#fff';g.lineWidth=2;flake(g,P.x,P.y,13,t)}}}};

TR.starshower={label:'Star Shower',make:function(){var ss=[],st=stepper(18);return{draw:function(g,dt,t){
  st(function(x,y){ss.push({x:x+rr(-10,10),y:y,vx:rr(-20,20),vy:rr(40,120),r:rr(5,11),rot:rr(0,PI),l:1})});g.globalCompositeOperation='lighter';
  for(var i=0;i<ss.length;i++){var s=ss[i];s.vy+=160*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=dt*3;s.l-=dt*.8;var l=Math.max(0,s.l);var gr=g.createLinearGradient(s.x,s.y-s.vy*.12,s.x,s.y);gr.addColorStop(0,hexA(C(0),0));gr.addColorStop(1,hexA(C(0),.7*l));g.strokeStyle=gr;g.lineWidth=2;g.beginPath();g.moveTo(s.x-s.vx*.05,s.y-s.vy*.12);g.lineTo(s.x,s.y);g.stroke();
    g.fillStyle=hexA(C(0),l);star(g,s.x,s.y,s.r*(.5+l*.5),s.rot,5,.45)}
  purge(ss,function(s){return s.l<=0});glow(g,P.x,P.y,28,C(0),.7);g.fillStyle='#fff7d6';star(g,P.x,P.y,12,t*2,5,.45)}}}};

TR.holly={label:'Holly Wreath',make:function(){var cx=P.x,cy=P.y;return{draw:function(g,dt,t){
  cx+=(P.x-cx)*Math.min(1,dt*9);cy+=(P.y-cy)*Math.min(1,dt*9);var n=8,r=34+sin(t*2)*3;g.lineWidth=2;
  for(var i=0;i<n;i++){var a=t*1.1+i*TAU/n,x=cx+cos(a)*r,y=cy+sin(a)*r;g.save();g.translate(x,y);g.rotate(a+PI/2);g.fillStyle=i%2?'#2f8f4e':'#3fae63';g.beginPath();g.moveTo(0,-11);g.quadraticCurveTo(10,0,0,11);g.quadraticCurveTo(-10,0,0,-11);g.fill();g.restore()}
  for(var j=0;j<3;j++){var b=-t*1.6+j*TAU/3,bx=cx+cos(b)*(r+1),by=cy+sin(b)*(r+1);g.fillStyle='#d61f3d';g.beginPath();g.arc(bx,by,5.5,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(bx-1.6,by-1.6,1.6,0,TAU);g.fill()}
  glow(g,cx,cy,22,'#e9b23f',.55);g.fillStyle='#e9b23f';star(g,cx,cy,8,-t,5,.45)}}}};

TR.peppermint={label:'Peppermint Pops',make:function(){var ps=[],st=stepper(36);return{draw:function(g,dt,t){
  function add(x,y){ps.push({x:x,y:y,vx:rr(-60,60)+P.dx*2,vy:rr(-120,-20),r:rr(0,TAU),vr:rr(-5,5),s:rr(9,17),l:1})}
  st(function(x,y){add(x,y)});if(P.hit){for(var i=0;i<14;i++)add(P.x,P.y);P.hit=0}
  for(var i2=0;i2<ps.length;i2++){var p=ps[i2];p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;p.l-=dt*.6;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.globalAlpha=Math.max(0,Math.min(1,p.l*2));
    g.fillStyle='#fff6e6';g.beginPath();g.arc(0,0,p.s,0,TAU);g.fill();g.fillStyle='#d61f3d';for(var k=0;k<6;k++){g.beginPath();g.moveTo(0,0);g.arc(0,0,p.s,k*PI/3,k*PI/3+PI/6);g.closePath();g.fill()}
    g.strokeStyle='rgba(120,10,30,.5)';g.lineWidth=1;g.beginPath();g.arc(0,0,p.s,0,TAU);g.stroke();g.restore()}
  g.globalAlpha=1;purge(ps,function(p){return p.l<=0||p.y>innerHeight+30});
  g.save();g.translate(P.x,P.y);g.rotate(t*2);g.fillStyle='#fff6e6';g.beginPath();g.arc(0,0,11,0,TAU);g.fill();g.fillStyle='#d61f3d';for(var k2=0;k2<6;k2++){g.beginPath();g.moveTo(0,0);g.arc(0,0,11,k2*PI/3,k2*PI/3+PI/6);g.closePath();g.fill()}g.restore()}}}};

TR.calm={label:'Soft Glow (calm mode)',make:function(){var x=P.x,y=P.y;return{draw:function(g,dt,t){x+=(P.x-x)*Math.min(1,dt*5);y+=(P.y-y)*Math.min(1,dt*5);glow(g,x,y,46,C(1),.35);g.fillStyle=hexA(C(1),.9);g.beginPath();g.arc(x,y,5,0,TAU);g.fill()}}}};


/* =====================  NEW EFFECTS (Mouse Lab)  ===================== */
var TW=innerWidth,TH=innerHeight;
var SABERS={blue:'#3fa9ff',green:'#47ff6a',red:'#ff3b3b',purple:'#b45bff'},saberCol='blue';

TR.saber={label:'Lightsaber',make:function(){var ang=-PI/2,vx=0,trail=[],sparks=[];return{draw:function(g,dt,t){
  var col=SABERS[saberCol]||SABERS.blue,L=Math.min(170,Math.max(110,TW*.22));
  vx+=((dt?P.dx/dt:0)-vx)*Math.min(1,dt*10);var ta=-PI/2+clamp(vx*.0022,-1.15,1.15);ang+=(ta-ang)*Math.min(1,dt*12);
  var hx=P.x,hy=P.y,ex=cos(ang),ey=sin(ang),tx=hx+ex*L,ty=hy+ey*L;
  trail.push({bx:hx,by:hy,tx:tx,ty:ty,a:0});for(var i=0;i<trail.length;i++)trail[i].a+=dt;while(trail.length&&trail[0].a>.16)trail.shift();
  g.globalCompositeOperation='lighter';
  for(var j=1;j<trail.length;j++){var a=trail[j-1],b=trail[j],k=1-b.a/.16;g.fillStyle=hexA(col,.22*k*k);g.beginPath();g.moveTo(a.bx,a.by);g.lineTo(a.tx,a.ty);g.lineTo(b.tx,b.ty);g.lineTo(b.bx,b.by);g.closePath();g.fill()}
  var f=1+.07*sin(t*95)+.05*R();g.lineCap='round';
  var ws=[[30,.10],[17,.22],[9,.55]];for(var w=0;w<ws.length;w++){g.lineWidth=ws[w][0]*f;g.strokeStyle=hexA(col,ws[w][1]);g.beginPath();g.moveTo(hx,hy);g.lineTo(tx,ty);g.stroke()}
  g.lineWidth=3.6;g.strokeStyle='rgba(255,255,255,.95)';g.beginPath();g.moveTo(hx,hy);g.lineTo(tx,ty);g.stroke();
  glow(g,tx,ty,26*f,col,.35);
  if(P.hit){for(var s=0;s<22;s++){var sa=rr(0,TAU),sv=rr(80,320);sparks.push({x:tx,y:ty,vx:cos(sa)*sv,vy:sin(sa)*sv,l:1})}glow(g,tx,ty,90,col,.6);P.hit=0}
  if(P.sp>900&&sparks.length<60)sparks.push({x:tx,y:ty,vx:rr(-90,90),vy:rr(-90,40),l:.7});
  for(var q=0;q<sparks.length;q++){var p=sparks[q];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;p.l-=dt*1.8;g.fillStyle=hexA(p.l>.5?'#ffffff':col,Math.max(0,p.l));g.fillRect(p.x-1.2,p.y-1.2,2.4,2.4)}purge(sparks,function(p){return p.l<=0});
  g.globalCompositeOperation='source-over';g.save();g.translate(hx,hy);g.rotate(ang);
  var hg=g.createLinearGradient(0,-6,0,6);hg.addColorStop(0,'#e8ecf2');hg.addColorStop(.5,'#8a93a3');hg.addColorStop(1,'#3a404b');g.fillStyle=hg;g.fillRect(-36,-5.5,38,11);
  g.fillStyle='#1d2027';for(var r=0;r<4;r++)g.fillRect(-30+r*6,-5.5,2.5,11);g.fillStyle='#c9ced8';g.fillRect(0,-7,4,14);g.fillStyle=hexA(col,.9);g.fillRect(-24,4.5,6,2.5);g.restore()}}}};

TR.seeds={label:'Seed Garden',make:function(){var seeds=[],plants=[],st=stepper(74),k0=0,MAXP=64;
  function drop(x,y){if(seeds.length<40)seeds.push({x:x,y:y,vx:rr(-40,40)+P.dx*1.5,vy:rr(-60,10),r:rr(0,TAU),vr:rr(-6,6),ph:rr(0,TAU)})}
  return{draw:function(g,dt,t){var gy=TH-3-(TW<=480?74:0); /* on phones the picker spans the bottom, so the garden grows just above it */
  st(function(x,y){drop(x,y)});if(P.hit){for(var i=0;i<6;i++)drop(P.x+rr(-8,8),P.y);P.hit=0}
  for(var i2=0;i2<seeds.length;i2++){var s=seeds[i2];s.vy+=520*dt;s.vx*=1-dt*1.2;s.x+=(s.vx+sin(t*3+s.ph)*18)*dt;s.y+=s.vy*dt;s.r+=s.vr*dt;
    if(s.y>=gy-3){s.dead=1;plants.push({x:clamp(s.x,6,TW-6),h:rr(30,82)*(TH<640?.75:1),g:0,b:0,c:C(k0++),n:4+Math.floor(R()*4),lean:rr(-.22,.22),ls:R()<.5?1:-1,f:1,ph:rr(0,TAU),old:0})}}
  purge(seeds,function(s){return s.dead||s.x<-40||s.x>TW+40});
  var live=0;for(var c=plants.length-1;c>=0;c--){if(!plants[c].old){live++;if(live>MAXP)plants[c].old=1}}
  if(plants.length){var sg=g.createLinearGradient(0,gy-43,0,gy+3);sg.addColorStop(0,'rgba(60,160,90,0)');sg.addColorStop(1,'rgba(60,160,90,.18)');g.fillStyle=sg;g.fillRect(0,gy-43,TW,46)}
  for(var j=0;j<plants.length;j++){var p=plants[j];p.g=Math.min(1,p.g+dt*.9);if(p.g>.65)p.b=Math.min(1,p.b+dt*1.4);if(p.old)p.f-=dt*.8;
    var e=1-Math.pow(1-p.g,3),h=p.h*e,sw=sin(t*1.4+p.ph)*.06+p.lean,topX=p.x+sin(sw)*h,topY=gy-cos(sw)*h;
    g.globalAlpha=Math.max(0,p.f);g.strokeStyle='#4fbf6a';g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.moveTo(p.x,gy);g.quadraticCurveTo(p.x+sin(sw)*h*.2,gy-h*.55,topX,topY);g.stroke();
    if(p.g>.35){var lf=Math.min(1,(p.g-.35)/.4),ly=gy-h*.42,lx=p.x+sin(sw)*h*.3;g.fillStyle='#5fd07a';g.save();g.translate(lx,ly);g.rotate(p.ls*(.9+sin(t*1.4+p.ph)*.1));g.beginPath();g.ellipse(p.ls*7*lf,0,8*lf,3.4*lf,0,0,TAU);g.fill();g.restore()}
    if(p.b>0){var bb=1-Math.pow(1-p.b,2),pr=(7+p.h*.06)*bb;g.fillStyle=p.c;for(var k=0;k<p.n;k++){var pa=k*TAU/p.n+t*.15+p.ph;g.beginPath();g.ellipse(topX+cos(pa)*pr*.9,topY+sin(pa)*pr*.9,pr*.75,pr*.42,pa,0,TAU);g.fill()}
      g.fillStyle='#ffd166';g.beginPath();g.arc(topX,topY,pr*.45+.5,0,TAU);g.fill()}}
  g.globalAlpha=1;purge(plants,function(p){return p.f<=0});
  for(var q=0;q<seeds.length;q++){var d=seeds[q];g.save();g.translate(d.x,d.y);g.rotate(d.r);g.fillStyle='#c79a5b';g.beginPath();g.ellipse(0,0,4.2,2.4,0,0,TAU);g.fill();g.fillStyle='rgba(255,240,200,.6)';g.beginPath();g.ellipse(-1,-.6,1.6,.8,0,0,TAU);g.fill();g.restore()}
  g.save();g.translate(P.x,P.y);g.rotate(sin(t*2)*.3);g.fillStyle='#e8c98f';g.beginPath();g.ellipse(0,0,6,3.5,0,0,TAU);g.fill();g.restore();glow(g,P.x,P.y,22,'#7dffa0',.25)}}}};

TR.steam={label:'Coffee Steam',make:function(){var ps=[],hs=[],acc=0;return{draw:function(g,dt,t){
  var cx=P.x,cy=P.y-12;acc+=dt*(18+Math.min(60,P.sp*.06));while(acc>=1){acc-=1;if(ps.length<150)ps.push({x:cx+rr(-6,6),y:cy,a:0,life:rr(1.6,2.6),ph:rr(0,TAU),w:rr(8,16),vy:rr(36,60)})}
  if(P.hit){hs.push({x:P.x,y:P.y-30,a:0});P.hit=0}
  for(var i=0;i<ps.length;i++){var p=ps[i];p.a+=dt;p.y-=p.vy*dt;var k=p.a/p.life,x=p.x+sin(p.a*2.1+p.ph)*p.w*k*1.6,r=6+k*28,al=.2*(1-k)*Math.min(1,p.a*5);if(al>0)glow(g,x,p.y,r,'#f3e6d0',al)}
  purge(ps,function(p){return p.a>=p.life});
  for(var j=0;j<hs.length;j++){var h=hs[j];h.a+=dt;var s=10+h.a*16,y=h.y-h.a*50,al2=Math.max(0,1-h.a/1.6);g.fillStyle=hexA('#f6dcc0',al2*.85);g.beginPath();g.moveTo(h.x,y+s*.35);g.bezierCurveTo(h.x-s*1.1,y-s*.4,h.x-s*.45,y-s*1.05,h.x,y-s*.45);g.bezierCurveTo(h.x+s*.45,y-s*1.05,h.x+s*1.1,y-s*.4,h.x,y+s*.35);g.fill()}
  purge(hs,function(h){return h.a>1.6});
  g.save();g.translate(P.x,P.y);g.fillStyle='#f4efe6';g.beginPath();g.moveTo(-13,-8);g.lineTo(13,-8);g.lineTo(10,11);g.quadraticCurveTo(0,15,-10,11);g.closePath();g.fill();
  g.strokeStyle='#f4efe6';g.lineWidth=3;g.beginPath();g.arc(14,1,5,-PI/2,PI/2);g.stroke();g.fillStyle='#6b3e1f';g.beginPath();g.ellipse(0,-8,12.5,3,0,0,TAU);g.fill();
  g.strokeStyle='rgba(246,220,192,.9)';g.lineWidth=1.2;g.beginPath();g.ellipse(0,-8,5,1.4,0,0,TAU);g.stroke();g.restore()}}}};

TR.paws={label:'Paw Prints',make:function(){var pr=[],st=stepper(36),side=1,i0=0;return{draw:function(g,dt,t){
  st(function(x,y){var l=P.d||1,nx=-P.dy/l,ny=P.dx/l;side=-side;if(pr.length<70)pr.push({x:x+nx*side*9,y:y+ny*side*9,a:Math.atan2(P.dy,P.dx),l:2.4,c:C(i0++)})});
  if(P.hit){for(var b=0;b<6;b++){var ba=b*TAU/6;pr.push({x:P.x+cos(ba)*26,y:P.y+sin(ba)*26,a:ba,l:1.4,c:C(i0++)})}P.hit=0}
  for(var i=0;i<pr.length;i++){var p=pr[i];p.l-=dt;var al=Math.max(0,Math.min(1,p.l));g.save();g.translate(p.x,p.y);g.rotate(p.a+PI/2);g.fillStyle=hexA(p.c,.85*al);
    g.beginPath();g.ellipse(0,3,6.2,5.2,0,0,TAU);g.fill();var toes=[[-6.5,-4,2.6],[-2.3,-8,2.8],[2.3,-8,2.8],[6.5,-4,2.6]];for(var k=0;k<4;k++){g.beginPath();g.ellipse(toes[k][0],toes[k][1],toes[k][2],toes[k][2]*1.25,toes[k][0]*.06,0,TAU);g.fill()}g.restore()}
  purge(pr,function(p){return p.l<=0});
  g.save();g.translate(P.x,P.y);g.rotate(sin(t*3)*.25);g.fillStyle='#fff6e6';g.fillRect(-9,-2.5,18,5);[[-9,-3],[-9,3],[9,-3],[9,3]].forEach(function(o){g.beginPath();g.arc(o[0],o[1],3.6,0,TAU);g.fill()});g.restore();glow(g,P.x,P.y,24,C(0),.3)}}}};

TR.tattoo={label:'Tattoo Gun',make:function(){
  /* ink stays solid 12s, then fades over 10s (22s total). Age is wall-clock (t), not capped frame dt.
     Line is ~40% of the original width (jitter/radius/step * .4). Solid #000 only. Gun drawn at .7. */
  var ink=[],i0=0,lx,ly,MAX=9000,HOLD=12,FADE=10,LIFE=22;
  function overLab(){if(!panel)return false;var r=panel.getBoundingClientRect();return P.x>=r.left&&P.x<=r.right&&P.y>=r.top&&P.y<=r.bottom}
  function stamp(x,y,n,t){for(var i=0;i<n;i++)ink.push({x:x+rr(-.68,.68),y:y+rr(-.68,.68),r:rr(.28,.86),born:t});if(ink.length-i0>MAX)i0=ink.length-MAX}
  function lay(x,y,t){if(lx==null){stamp(x,y,3,t);lx=x;ly=y;return}var dx=x-lx,dy=y-ly,d=hyp(dx,dy);if(d>140){lx=x;ly=y;stamp(x,y,3,t);return}if(d<.28)return;var n=Math.ceil(d/.48);for(var i=1;i<=n;i++)stamp(lx+dx*(i/n),ly+dy*(i/n),i===n||R()<.7?2:1,t);lx=x;ly=y}
  return{draw:function(g,dt,t){
    function dump(arr){if(!arr.length)return;g.fillStyle='#000';for(var i=0;i<arr.length;i++){var p=arr[i];g.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}}
    var nx=P.x+sin(t*92)*.55+sin(t*151)*.22,ny=P.y+cos(t*118)*.4+sin(t*80)*.15;
    var idleNow=!touching&&(t-lastIn>3||!P.ready);
    if(!idleNow&&!overLab()){lay(nx,ny,t);if(P.hit){for(var b=0;b<12;b++)stamp(nx+rr(-1.28,1.28),ny+rr(-1.28,1.28),1,t);P.hit=0}}else{lx=ly=null}
    while(i0<ink.length&&t-ink[i0].born>=LIFE)i0++;
    if(i0>2500){ink=ink.slice(i0);i0=0}
    var hold=[],fade=[];
    for(var j=i0;j<ink.length;j++){var p=ink[j],age=t-p.born;if(age<=HOLD)hold.push(p);else if(age<LIFE&&hash(p.x,p.y)<=1-(age-HOLD)/FADE)fade.push(p)}
    dump(hold);dump(fade);
    g.save();g.translate(nx,ny);g.rotate(.42+sin(t*68)*.018);g.scale(.7,.7);
    var pump=sin(t*96)*1.1;
    g.strokeStyle='#111';g.lineWidth=2.1;g.lineCap='round';g.beginPath();g.moveTo(13,-48);g.quadraticCurveTo(28,-44,30,-22);g.quadraticCurveTo(32,-8,24,6);g.stroke();
    g.strokeStyle='#d5d8de';g.lineWidth=1.2;g.beginPath();g.moveTo(0,-18);g.lineTo(0,2+pump);g.stroke();
    g.strokeStyle='#8a8e96';g.lineWidth=.7;g.beginPath();g.moveTo(1.3,-16);g.lineTo(1.3,-2);g.stroke();
    g.fillStyle='#0a0a0a';g.beginPath();g.moveTo(-1.15,1.2+pump);g.lineTo(0,3.1+pump);g.lineTo(1.15,1.2+pump);g.closePath();g.fill();
    g.fillStyle='rgba(10,10,12,.5)';g.beginPath();g.arc(0,1.4+pump,1.35,0,TAU);g.fill();
    var tg=g.createLinearGradient(-7,0,7,0);tg.addColorStop(0,'#2a2d33');tg.addColorStop(.35,'#c5cad2');tg.addColorStop(.7,'#8b9098');tg.addColorStop(1,'#23262c');
    g.fillStyle=tg;g.fillRect(-5.4,-44,10.8,27);g.fillStyle='rgba(0,0,0,.28)';for(var r=0;r<5;r++)g.fillRect(-5.4,-40+r*4.6,10.8,1.15);
    g.fillStyle='#d0d4dc';g.fillRect(-6,-19,12,3);g.fillStyle='#4a4e56';g.fillRect(-6,-17.4,12,1);
    g.lineJoin='round';g.lineCap='round';g.strokeStyle='#3e444e';g.lineWidth=4.2;
    g.beginPath();g.moveTo(6,-45);g.lineTo(13,-45);g.lineTo(13,-84);g.lineTo(-9,-84);g.lineTo(-9,-72);g.stroke();
    g.strokeStyle='#6a717c';g.lineWidth=1.4;g.beginPath();g.moveTo(6,-45);g.lineTo(13,-45);g.lineTo(13,-84);g.lineTo(-9,-84);g.lineTo(-9,-72);g.stroke();
    function coil(cx,cy){var cg=g.createLinearGradient(cx-8,cy,cx+8,cy);cg.addColorStop(0,'#6a3310');cg.addColorStop(.4,'#e2a45a');cg.addColorStop(.7,'#c47a2e');cg.addColorStop(1,'#5a2a0c');
      g.fillStyle=cg;g.beginPath();g.ellipse(cx,cy,7.4,7.8,0,0,TAU);g.fill();g.strokeStyle='rgba(90,40,10,.55)';g.lineWidth=.8;
      for(var c=-3;c<=3;c++){g.beginPath();g.ellipse(cx,cy+c*1.7,6.6,2.1,0,0,TAU);g.stroke()}g.fillStyle='#3a3e46';g.beginPath();g.arc(cx,cy,1.6,0,TAU);g.fill()}
    coil(1.5,-54);coil(1.5,-70);
    var ag=g.createLinearGradient(0,-90,0,-80);ag.addColorStop(0,'#e6e9ef');ag.addColorStop(1,'#8a909a');
    g.fillStyle=ag;g.fillRect(-11,-88,22,5.5);g.fillStyle='#5a6068';g.fillRect(-2,-91,4,4);
    g.fillStyle='#c8ccd4';g.beginPath();g.arc(0,-90,2.3,0,TAU);g.fill();
    g.fillStyle='#9aa0a8';g.fillRect(11,-50,3.2,8);
    g.restore()}}}};

/* Gaming cursors live in mouse-lab-gamefx.js (loaded first); install them here so they share the pointer + idle autopilot */
var GFX=window.CidronLabFX;if(GFX){var gapi={P:P,idle:function(t){return !touching&&(t-lastIn>3||!P.ready)}};
  Object.keys(GFX).forEach(function(k){var d=GFX[k];TR[k]={label:d.label,hint:d.hint,make:function(){return d.make(gapi)}}})}

/* =====================  LAB ENGINE  ===================== */
var LIST=[
 ['Gaming',['chomper','blaster','disc','combopad','blade']],
 ['New',['tattoo','saber','seeds','steam','paws']],
 ['Midnight Skyline',['comet','magnetic','electric','pixel','satellites']],
 ['Aurora Lounge',['orb','sparkles','constellation','ink','fireflies']],
 ['Sunny Side',['emoji','bubbles','confetti','ripple','rainbow']],
 ['Summit Club',['ember','lens','chevrons','splats','leaves']],
 ['Lantern Parade',['snow','starshower','holly','peppermint']],
 ['Calm',['calm']]];
var ORDER=[];LIST.forEach(function(gp){gp[1].forEach(function(n){if(TR[n])ORDER.push(n)})});
/* backgrounds, grouped by the showcase page they come from */
var BLIST=[
 ['Basics',['plain','night']],
 ['Gaming',['blockdrop','plains','gamestore']],
 ['Small Business',['marble','steam','blueprint','caustics','grass','bokeh','wood','embers','bubbles','paws']],
 ['Midnight Skyline',['skyline','neongrid']],
 ['Aurora Lounge',['aurora','starfield']],
 ['Sunny Side',['clouds','waves']],
 ['Summit Club',['mountains','tiles']],
 ['Lantern Parade',['lanterns','candy']],
 ['Home page',['snow']]];

var bgC=document.getElementById('lab-bg'),fxC=document.getElementById('fx');if(!bgC||!fxC)return;
var gb=bgC.getContext('2d'),gT=fxC.getContext('2d'),DPR=Math.min(window.devicePixelRatio||1,2),BDPR=Math.min(DPR,1.25);
var stars=[],blobs=[{x:.2,y:.3,r:.7,c:'#16306e',a:.55,s:.021,p:0},{x:.8,y:.6,r:.6,c:'#0d4a5e',a:.42,s:.017,p:2},{x:.5,y:.9,r:.65,c:'#34206a',a:.42,s:.013,p:4}];
function seedStars(){stars=[];var n=Math.round(Math.min(220,TW*TH/7000));for(var i=0;i<n;i++)stars.push({x:R(),y:R(),z:rr(.2,1),p:rr(0,TAU),f:rr(.3,1.1)})}
/* backgrounds: Plain, Night Sky (this page's original sky) and the engine ones from mouse-lab-bg.js */
var LB=window.CidronLabBG||{BG:{},getS:function(){return 1},setS:function(){}},BGL={},bgName='',bgDef=null,bgInst=null,bgW=0,bgH=0,qf=0,qsl=0,hiQ=1;LB.P=P;
BGL.plain={label:'Plain',kind:'plain'};BGL.night={label:'Night Sky',kind:'night'};
Object.keys(LB.BG).forEach(function(k){BGL[k]={label:LB.BG[k].label,hint:LB.BG[k].hint,kind:'eng',def:LB.BG[k]}});
/* art-based backgrounds call this when an image finishes loading, so the first frame (and the reduced-motion still) fills in */
LB.redraw=function(){if(bgDef&&bgDef.kind==='eng')drawBG(reduce?6:(performance.now()-now0)/1000)};
function bgScale(){return bgDef&&bgDef.def&&bgDef.def.hi?Math.min(DPR,1.5)*hiQ:LB.getS()}
function sizeBG(force){var eng=bgDef&&bgDef.kind==='eng';
  if(eng){var nw=innerWidth,nh=Math.max(bgC.clientHeight||innerHeight,innerHeight);if(!force&&nw===bgW&&Math.abs(nh-bgH)<140)return;
    var sc=bgScale();bgW=nw;bgH=nh;bgC.width=Math.round(nw*sc);bgC.height=Math.round(nh*sc);gb.setTransform(sc,0,0,sc,0,0);bgInst.resize(nw,nh)}
  else{bgC.width=Math.round(TW*BDPR);bgC.height=Math.round(TH*BDPR);gb.setTransform(BDPR,0,0,BDPR,0,0)}
  drawBG(reduce?(eng?6:0):(performance.now()-now0)/1000)}
function resize(){TW=innerWidth;TH=innerHeight;
  fxC.width=Math.round(TW*DPR);fxC.height=Math.round(TH*DPR);gT.setTransform(DPR,0,0,DPR,0,0);
  if(!stars.length||Math.abs(stars._a-TW*TH)>TW*TH*.3){seedStars();stars._a=TW*TH}sizeBG(false)}
function drawBG(t){var k=bgDef&&bgDef.kind;gb.globalAlpha=1;gb.globalCompositeOperation='source-over';
  if(k==='eng')bgInst.draw(gb,bgW,bgH,t);else if(k==='plain'){gb.fillStyle='#05060f';gb.fillRect(0,0,TW,TH)}else drawNight(t)}
function drawNight(t){var g=gb,W=TW,H=TH,sy=window.scrollY||0;g.fillStyle='#05060f';g.fillRect(0,0,W,H);
  for(var i=0;i<blobs.length;i++){var b=blobs[i],x=W*(b.x+.12*sin(t*b.s*6+b.p)),y=H*(b.y+.1*cos(t*b.s*5+b.p))-sy*.02*(i+1)%H,r=Math.max(W,H)*b.r;glow(g,x,y,r,b.c,b.a)}
  var ld=mod(t*.004,1);for(var j=0;j<stars.length;j++){var s=stars[j],x2=mod(s.x+ld*s.z*.3,1)*W,y2=mod(s.y*H-sy*s.z*.12,H),a=reduce?.55*s.z:(.25+.35*s.z)*(.65+.35*sin(t*s.f+s.p));
    g.fillStyle='rgba(220,230,255,'+a.toFixed(3)+')';var rs=s.z>.85?1.6:s.z>.5?1.1:.8;g.fillRect(x2,y2,rs,rs)}
  var vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=vg;g.fillRect(0,0,W,H)}
var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(resize,100)},{passive:true});
if(reduce)addEventListener('scroll',function(){if(bgDef&&bgDef.kind==='night')drawBG(0)},{passive:true});

/* pointer: mouse/pen via pointer events, touch via touch events so it keeps tracking while the page scrolls */
var panel=document.getElementById('lab-panel'),lastIn=-99,touching=false,now0=performance.now();
function inPanel(e){return panel&&e.target&&panel.contains(e.target)}
function inp(x,y){P.tx=x;P.ty=y;lastIn=(performance.now()-now0)/1000;P.ready=true}
addEventListener('pointermove',function(e){if(e.pointerType!=='touch')inp(e.clientX,e.clientY)},{passive:true});
addEventListener('pointerdown',function(e){if(e.pointerType!=='touch'&&!inPanel(e)){inp(e.clientX,e.clientY);P.hit=1}},{passive:true});
addEventListener('touchstart',function(e){if(inPanel(e))return;touching=true;var t=e.touches[0];inp(t.clientX,t.clientY);P.hit=1},{passive:true});
addEventListener('touchmove',function(e){if(!touching)return;var t=e.touches[0];inp(t.clientX,t.clientY)},{passive:true});
addEventListener('touchend',function(){touching=false;lastIn=(performance.now()-now0)/1000},{passive:true});
addEventListener('touchcancel',function(){touching=false},{passive:true});

/* picker: Mouse tab + Backgrounds tab */
var cur=null,curName='',nameEl=document.getElementById('lab-name'),kindEl=document.getElementById('lab-kind'),grid=document.getElementById('lab-list'),bggrid=document.getElementById('lab-bglist'),saberRow=document.getElementById('lab-saber'),toggle=document.getElementById('lab-toggle'),
    tab='fx',tabs={fx:document.getElementById('tab-fx'),bg:document.getElementById('tab-bg')},panes={fx:document.getElementById('lab-pane-fx'),bg:document.getElementById('lab-pane-bg')},prevB=document.getElementById('lab-prev'),nextB=document.getElementById('lab-next');
function fxLabel(n){return TR[n].label.replace(' (calm mode)','')}
function chips(host,list,defs,name,idp,label,onPick){list.forEach(function(gp){var names=gp[1].filter(function(n){return defs[n]});if(!names.length)return;var h=document.createElement('p');h.className='lab-grp';h.textContent=gp[0];host.appendChild(h);
  var wrap=document.createElement('div');wrap.className='lab-chips';names.forEach(function(n){var lb=document.createElement('label'),ip=document.createElement('input');ip.type='radio';ip.name=name;ip.value=n;ip.id=idp+n;
    var sp=document.createElement('span');sp.textContent=label(n);if(defs[n]&&defs[n].hint)lb.title=defs[n].hint;lb.appendChild(ip);lb.appendChild(sp);wrap.appendChild(lb);ip.addEventListener('change',function(){if(ip.checked){onPick(n);syncURL()}})});host.appendChild(wrap)})}
chips(grid,LIST,TR,'lab-fx','fx-',fxLabel,function(n){setFX(n)});
chips(bggrid,BLIST,BGL,'lab-bg','bg-',function(n){return BGL[n].label},function(n){setBG(n)});
function setFX(n){if(!TR[n])n=ORDER[0];curName=n;cur=TR[n].make();gT.clearRect(0,0,TW,TH);
  var ip=document.getElementById('fx-'+n);if(ip&&!ip.checked)ip.checked=true;if(saberRow)saberRow.hidden=n!=='saber';document.documentElement.dataset.fx=n;refreshBar()}
function setBG(n){if(!BGL[n])n='night';var d=BGL[n];bgName=n;bgDef=d;bgInst=d.kind==='eng'?d.def.make():null;qf=0;qsl=0;
  var ip=document.getElementById('bg-'+n);if(ip&&!ip.checked)ip.checked=true;document.documentElement.dataset.bg=n;
  sizeBG(true);if(!reduce){bgC.classList.remove('swap');void bgC.offsetWidth;bgC.classList.add('swap')}refreshBar()}
function refreshBar(){var f=tab==='fx';if(kindEl)kindEl.textContent=f?'Mouse':'Background';if(nameEl&&curName&&bgName)nameEl.textContent=f?fxLabel(curName):BGL[bgName].label;
  prevB.setAttribute('aria-label',f?'Previous effect':'Previous background');nextB.setAttribute('aria-label',f?'Next effect':'Next background')}
function setTab(t,focus){tab=t;['fx','bg'].forEach(function(k){var on=k===t;tabs[k].setAttribute('aria-selected',String(on));tabs[k].tabIndex=on?0:-1;panes[k].hidden=!on});if(focus)tabs[t].focus();refreshBar()}
tabs.fx.addEventListener('click',function(){setTab('fx')});tabs.bg.addEventListener('click',function(){setTab('bg')});
[tabs.fx,tabs.bg].forEach(function(b){b.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='Home'||e.key==='End'){e.preventDefault();setTab(e.key==='ArrowLeft'||e.key==='Home'?'fx':'bg',true)}})});
/* share link: ?fx=...&bg=... (plus &saber=... for the lightsaber) so any combo can be shared; old ?fx= links still work */
function syncURL(){try{var q=new URLSearchParams(location.search);q.set('fx',curName);q.set('bg',bgName);if(curName==='saber')q.set('saber',saberCol);else q.delete('saber');history.replaceState(null,'',location.pathname+'?'+q.toString()+location.hash)}catch(e){}}
function step(d){if(tab==='fx'){var i=ORDER.indexOf(curName);setFX(ORDER[mod(i+d,ORDER.length)])}else{var bo=[];BLIST.forEach(function(g){g[1].forEach(function(n){if(BGL[n])bo.push(n)})});setBG(bo[mod(bo.indexOf(bgName)+d,bo.length)])}syncURL()}
prevB.addEventListener('click',function(){step(-1)});
nextB.addEventListener('click',function(){step(1)});
toggle.addEventListener('click',function(){var o=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(o));panel.classList.toggle('open',o)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&panel.classList.contains('open')){panel.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.focus()}});
Array.prototype.forEach.call(document.querySelectorAll('input[name="lab-saber"]'),function(ip){ip.addEventListener('change',function(){if(ip.checked){saberCol=ip.value;syncURL()}})});
var uq=new URLSearchParams(location.search),qs=[0,uq.get('fx')],qc=[0,uq.get('saber')],qb=uq.get('bg');
if(qc[1]&&SABERS[qc[1]]){saberCol=qc[1];var sc=document.querySelector('input[name="lab-saber"][value="'+qc[1]+'"]');if(sc)sc.checked=true}

resize();setBG(qb&&BGL[qb]?qb:'night');setFX(qs[1]&&TR[qs[1]]?qs[1]:(reduce?'calm':'saber'));setTab('fx');

/* loop, paused while the tab is hidden */
var raf=0,last=0;
function frame(now){raf=requestAnimationFrame(frame);var dt=Math.min(.05,(now-last)/1000);last=now;if(dt<=0)return;var t=(now-now0)/1000;
  var idle=!touching&&(t-lastIn>3||!P.ready),ox=P.x,oy=P.y;
  if(idle&&!reduce){var ax=TW*.5+cos(t*.55)*TW*.3,ay=TH*.5+sin(t*.83)*TH*.24+sin(t*2.1)*TH*.04;if(P.x<-100){P.x=ax;P.y=ay}else{var k=1-Math.exp(-dt*3.2);P.x+=(ax-P.x)*k;P.y+=(ay-P.y)*k}}
  else if(P.ready){if(P.x<-100){P.x=P.tx;P.y=P.ty}else{var k2=1-Math.exp(-dt*45);P.x+=(P.tx-P.x)*k2;P.y+=(P.ty-P.y)*k2}}
  P.dx=P.x>-100&&ox>-100?P.x-ox:0;P.dy=P.x>-100&&ox>-100?P.y-oy:0;P.d=hyp(P.dx,P.dy);P.sp+=((P.d/dt)-P.sp)*Math.min(1,dt*8);
  if(!reduce&&bgDef.kind!=='plain'){drawBG(t);
    if(bgDef.kind==='eng'){qf++;if(qf>60&&qf<=150)qsl+=dt;else if(qf===151&&qsl/90>.027&&(bgDef.def.hi?hiQ>.7:LB.getS()>.7)){if(bgDef.def.hi)hiQ=.7;else LB.setS(.7);sizeBG(true)}}}
  gT.clearRect(0,0,TW,TH);
  if(P.x>-100&&cur){gT.save();gT.globalCompositeOperation='source-over';gT.globalAlpha=1;gT.lineCap='butt';cur.draw(gT,dt,t);gT.restore()}
  P.hit=0}
function start(){if(raf)return;last=performance.now();raf=requestAnimationFrame(frame)}
function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
document.addEventListener('visibilitychange',function(){document.hidden?stop():start()});
if(!document.hidden)start();
document.documentElement.classList.add('fx-ready');
})();
