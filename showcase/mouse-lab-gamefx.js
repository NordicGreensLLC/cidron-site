/* Cidron Mouse Lab: Gaming cursor effects (original art, no third-party characters or names).
   Chomper, Light Blaster, Disc Shine, Combo Pad, Pixel Blade. Each is make(api) -> {draw(g,dt,t)},
   installed into the picker by mouse-lab.js. api.P is the smoothed pointer (touch on phones), api.idle(t)
   is true while the demo autopilot is driving. Pure canvas on the pointer-events:none #fx layer. */
(function(){
'use strict';
var TAU=Math.PI*2,PI=Math.PI,sin=Math.sin,cos=Math.cos,R=Math.random,hyp=Math.hypot,fl=Math.floor,abs=Math.abs,min=Math.min,max=Math.max;
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function rr(a,b){return a+R()*(b-a)}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function mod(a,n){return((a%n)+n)%n}
function eo(x){x=clamp(x,0,1);return 1-Math.pow(1-x,3)}
function hs(n,m){var s=sin(n*12.9898+(m||0)*78.233)*43758.5453;return s-fl(s)}
function adiff(a,b){return mod(a-b+PI,TAU)-PI}
function purge(a,f){for(var i=a.length-1;i>=0;i--)if(f(a[i]))a.splice(i,1)}
function glow(g,x,y,r,rgb,a){var gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba('+rgb+','+a+')');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
function img(n){var L=window.CidronLabBG;return L&&L.img?L.img(n):null}
function ok(i){return i&&i._ok&&i.naturalWidth>0}
function small(){return innerWidth<700}
var FX={};

/* ---------- Chomper: glossy chomping ball, maze pellets around it, four jelly spirits on its trail ---------- */
FX.chomper={label:'Chomper',hint:'Arcades, retro game stores, birthday parties',make:function(api){var P=api.P;
  var gi=[0,1,2,3].map(function(i){return img('ghost'+i)}),fright=null,x=P.x,y=P.y,ang=0,hist=[],eaten={},pops=[],still=0,frightT=-99,munch=0;
  var gs=[0,1,2,3].map(function(i){return{x:P.x-40*(i+1),y:P.y+20,vx:0,vy:0,d:.32+i*.26,k:5.2-i*.75,face:1}});
  function blueSprites(){if(fright||!gi.every(ok))return;fright=gi.map(function(im){var c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;var x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(38,58,255,.9)';x.fillRect(0,0,c.width,c.height);
      var w=c.width,h=c.height;x.globalCompositeOperation='source-over';x.fillStyle='#ffe3f0';x.fillRect(w*.36,h*.38,w*.08,h*.09);x.fillRect(w*.56,h*.38,w*.08,h*.09);x.strokeStyle='#ffe3f0';x.lineWidth=w*.035;x.beginPath();for(var i=0;i<=6;i++){var px=w*(.3+i*.067),py=h*(.62+(i%2?-.04:.03));i?x.lineTo(px,py):x.moveTo(px,py)}x.stroke();
      var w2=document.createElement('canvas');w2.width=w;w2.height=h;var y=w2.getContext('2d');y.drawImage(im,0,0);y.globalCompositeOperation='source-atop';y.fillStyle='rgba(245,245,255,.88)';y.fillRect(0,0,w,h);return[c,w2]})}
  return{draw:function(g,dt,t){var S=small()?.85:1,r=17*S;
    x+=(P.x-x)*min(1,dt*20);y+=(P.y-y)*min(1,dt*20);var spd=P.sp;
    if(spd>40){var ta=Math.atan2(P.dy,P.dx);ang+=adiff(ta,ang)*min(1,dt*16);still=0}else still+=dt;
    hist.push({x:x,y:y,t:t});while(hist.length&&t-hist[0].t>2.4)hist.shift();
    /* pellets on a fixed maze lattice around the chomper; eaten ones come back after 7s */
    var sp=30*S,R0=165*S,i0=fl((x-R0)/sp),i1=fl((x+R0)/sp),j0=fl((y-R0)/sp),j1=fl((y+R0)/sp),fr=t-frightT<4;
    for(var i=i0;i<=i1;i++)for(var j=j0;j<=j1;j++){var px=i*sp+sp/2,py=j*sp+sp/2,d=hyp(px-x,py-y);if(d>R0)continue;var key=i+','+j,e=eaten[key];
      if(e!==undefined&&t-e<7)continue;var big=hs(i,j)<.035;
      if(d<r*.9){eaten[key]=t;munch=t;if(big){frightT=t;pops.push({x:px,y:py,t:t,s:'200'})}else pops.push({x:px,y:py,t:t})
        continue}
      var a=(1-d/R0);a=a*a*(e!==undefined?clamp((t-e-7)/.6,0,1):1);
      if(big){var pr=(5+sin(t*8)*1.4)*S;glow(g,px,py,pr*3.2,'255,214,170',.45*a);g.fillStyle='rgba(255,228,196,'+a+')';g.beginPath();g.arc(px,py,pr,0,TAU);g.fill()}
      else{g.fillStyle='rgba(255,214,170,'+a+')';g.fillRect(px-2.2*S,py-2.2*S,4.4*S,4.4*S);g.fillStyle='rgba(255,255,255,'+(a*.7)+')';g.fillRect(px-2.2*S,py-2.2*S,2*S,2*S)}}
    if(Object.keys(eaten).length>900){for(var k in eaten)if(t-eaten[k]>8)delete eaten[k]}
    /* spirits: follow the trail at staggered delays and speeds; when the chomper rests they huddle in close */
    blueSprites();
    for(var n=0;n<4;n++){var G=gs[n],tx,ty;
      if(still>.7){var a2=n/4*TAU+t*.9,rad=(r+20*S)+sin(t*3+n)*3;tx=x+cos(a2)*rad;ty=y+sin(a2)*rad*.8}
      else{var tt=t-G.d,h=hist[0];for(var q=hist.length-1;q>=0;q--)if(hist[q].t<=tt){h=hist[q];break}tx=h.x;ty=h.y}
      if(fr){var ax=G.x-x,ay=G.y-y,dd=hyp(ax,ay)||1;tx=G.x+ax/dd*120;ty=G.y+ay/dd*120}
      var kk=fr?2.2:G.k;var nvx=(tx-G.x)*kk,nvy=(ty-G.y)*kk;G.vx+=(nvx-G.vx)*min(1,dt*6);G.vy+=(nvy-G.vy)*min(1,dt*6);G.x+=G.vx*dt;G.y+=G.vy*dt;
      if(abs(G.vx)>14)G.face=G.vx>0?1:-1;else if(still>.7)G.face=x>G.x?1:-1;
      var im=gi[n];if(!ok(im))continue;var w=40*S,hh=w*im.naturalHeight/im.naturalWidth,wob=sin(t*9+n*1.3);
      g.save();g.translate(G.x,G.y+wob*1.5);g.scale(G.face*(1+wob*.03),1-wob*.03);
      var src=im;if(fr&&fright){var left=4-(t-frightT);src=left<1.2&&fl(t*8)%2?fright[n][1]:fright[n][0]}
      g.globalAlpha=.9;g.drawImage(src,-w/2,-hh/2,w,hh);g.restore();g.globalAlpha=1}
    if(still>.9){g.globalCompositeOperation='lighter';for(var hb=0;hb<3;hb++){var ph=mod(t*.7+hb/3,1),hx=x+sin(hb*2.1+t)*22*S,hy=y-r-8-ph*36*S;g.fillStyle='rgba(255,120,190,'+(1-ph)*.85+')';g.font=fl(12*S)+'px sans-serif';g.textAlign='center';g.fillText('\u2665',hx,hy)}g.globalCompositeOperation='source-over'}
    /* the chomper */
    var open=(spd>40||t-munch<.25)?abs(sin(t*15))*.42+.04:.14+.1*abs(sin(t*3));
    g.save();g.translate(x,y);g.rotate(ang);
    glow(g,0,0,r*2.4,'255,214,40',.28);
    var bd=g.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r);bd.addColorStop(0,'#fffbd0');bd.addColorStop(.35,'#ffe45a');bd.addColorStop(.85,'#ffb800');bd.addColorStop(1,'#d88a00');
    g.fillStyle=bd;g.beginPath();g.moveTo(r*.18,0);g.arc(0,0,r,open*PI,TAU-open*PI);g.closePath();g.fill();
    g.strokeStyle='rgba(140,70,0,.55)';g.lineWidth=1.2;g.stroke();
    g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-r*.28,-r*.5,r*.32,r*.16,-.5,0,TAU);g.fill();
    var ey=ang>PI/2||ang<-PI/2?r*.45:-r*.45;g.fillStyle='#2a1400';g.beginPath();g.arc(r*.12,ey,r*.13,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(r*.16,ey-r*.04,r*.05,0,TAU);g.fill();
    g.restore();
    /* score pops */
    purge(pops,function(p){return t-p.t>(p.s?.9:.25)});pops.forEach(function(p){var e=t-p.t;if(p.s){g.font='900 '+fl(14*S)+'px "Courier New",monospace';g.textAlign='center';g.fillStyle='rgba(120,230,255,'+(1-e/.9)+')';g.fillText(p.s,p.x,p.y-12-e*24)}else{g.fillStyle='rgba(255,240,200,'+(1-e/.25)+')';g.beginPath();g.arc(p.x,p.y,2+e*30,0,TAU);g.fill()}})}}}};

/* ---------- Light Blaster: arcade light-gun reticle, muzzle flash, bullet holes with sparks and shells ---------- */
FX.blaster={label:'Light Blaster',hint:'Arcades, laser tag, retro game stores',make:function(api){var P=api.P;
  var holes=[],sparks=[],shells=[],flashT=-9,kick=0,spread=0,lastAuto=0,rot=0;
  function shoot(t){flashT=t;kick=1;var x=P.x,y=P.y,cr=[];for(var i=0;i<6;i++){var a=rr(0,TAU),pts=[[0,0]],l=0,aa=a;for(var s=0;s<3;s++){l+=rr(5,11);aa+=rr(-.5,.5);pts.push([cos(aa)*l,sin(aa)*l])}cr.push(pts)}
    holes.push({x:x,y:y,t:t,cr:cr,rot:rr(0,TAU)});if(holes.length>14)holes.shift();
    for(var k=0;k<(reduce?6:18);k++){var a2=rr(0,TAU),v=rr(120,420);sparks.push({x:x,y:y,vx:cos(a2)*v,vy:sin(a2)*v-80,l:rr(.3,.6),m:0})}
    shells.push({x:x+16,y:y-6,vx:rr(140,220),vy:rr(-320,-240),r:0,vr:rr(10,18),t:t})}
  return{draw:function(g,dt,t){var x=P.x,y=P.y;
    if(P.hit){shoot(t);P.hit=0}else if(api.idle(t)&&t-lastAuto>1.3&&!reduce){lastAuto=t;shoot(t)}
    /* holes */
    purge(holes,function(h){return t-h.t>6});holes.forEach(function(h){var e=t-h.t,a=e<4.5?1:1-(e-4.5)/1.5;g.save();g.translate(h.x,h.y);g.rotate(h.rot);g.globalAlpha=a;
      g.strokeStyle='rgba(220,235,255,.55)';g.lineWidth=1;h.cr.forEach(function(c){g.beginPath();c.forEach(function(p,i){i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke()});
      var hg=g.createRadialGradient(0,0,0,0,0,6);hg.addColorStop(0,'#000');hg.addColorStop(.6,'#151515');hg.addColorStop(1,'rgba(60,60,60,0)');g.fillStyle=hg;g.beginPath();g.arc(0,0,6,0,TAU);g.fill();
      if(e<1.2){g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,140,40,'+(1-e/1.2)+')';g.lineWidth=2;g.beginPath();g.arc(0,0,4,0,TAU);g.stroke()}g.restore()});g.globalAlpha=1;
    /* sparks + shells */
    g.globalCompositeOperation='lighter';sparks.forEach(function(s){s.m+=dt;s.vy+=600*dt;var ox=s.x,oy=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;var a=max(0,1-s.m/s.l);g.strokeStyle='rgba(255,'+fl(180+a*70)+',90,'+a+')';g.lineWidth=1.6;g.beginPath();g.moveTo(ox-s.vx*.02,oy-s.vy*.02);g.lineTo(s.x,s.y);g.stroke()});purge(sparks,function(s){return s.m>s.l});
    g.globalCompositeOperation='source-over';
    shells.forEach(function(s){s.vy+=900*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=s.vr*dt;var a=clamp(1.2-(t-s.t),0,1);g.save();g.translate(s.x,s.y);g.rotate(s.r);g.globalAlpha=a;var sg=g.createLinearGradient(-4,0,4,0);sg.addColorStop(0,'#8a5a12');sg.addColorStop(.5,'#ffd77a');sg.addColorStop(1,'#a86d14');g.fillStyle=sg;g.fillRect(-2.5,-6,5,12);g.fillStyle='#6a4410';g.fillRect(-2.5,4,5,2);g.restore()});purge(shells,function(s){return t-s.t>1.2});g.globalAlpha=1;
    /* muzzle flash */
    var fe=t-flashT;if(fe<.12){g.globalCompositeOperation='lighter';glow(g,x,y,90*(1-fe/.12)+20,'255,240,200',.9*(1-fe/.12));g.fillStyle='rgba(255,255,255,'+(1-fe/.12)+')';for(var i=0;i<8;i++){var a=i/8*TAU+t*3,l=i%2?22:40;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(a-.12)*8,y+sin(a-.12)*8);g.lineTo(x+cos(a)*l,y+sin(a)*l);g.lineTo(x+cos(a+.12)*8,y+sin(a+.12)*8);g.fill()}g.globalCompositeOperation='source-over'}
    /* reticle */
    kick*=Math.exp(-dt*10);spread+=((clamp(P.sp/900,0,1))-spread)*min(1,dt*8);rot+=dt*(.6+spread*3);var S=small()?.9:1,R1=(20+spread*14+kick*8)*S,ky=-kick*7,cx=x,cy=y+ky,lock=spread<.08;
    g.save();g.translate(cx,cy);g.shadowColor='#ff3b2f';g.shadowBlur=10;g.lineCap='round';
    g.strokeStyle='rgba(255,70,50,.95)';g.lineWidth=2.4;for(var q=0;q<4;q++){var a0=rot+q*PI/2;g.beginPath();g.arc(0,0,R1,a0+.22,a0+PI/2-.22);g.stroke()}
    g.lineWidth=2;for(var q2=0;q2<4;q2++){var a3=q2*PI/2;g.beginPath();g.moveTo(cos(a3)*(R1-7),sin(a3)*(R1-7));g.lineTo(cos(a3)*(R1+9),sin(a3)*(R1+9));g.stroke()}
    var lb=lock?eo(clamp((t%1.2)/.25,0,1)):0,bs=R1+14-lb*6;g.strokeStyle='rgba(255,210,90,'+(.35+lb*.6)+')';g.lineWidth=1.8;for(var q3=0;q3<4;q3++){g.save();g.rotate(q3*PI/2+PI/4);g.beginPath();g.moveTo(bs,-6);g.lineTo(bs,0);g.lineTo(bs-6,0);g.stroke();g.restore()}
    g.shadowBlur=0;g.fillStyle='#fff';g.beginPath();g.arc(0,0,2.2,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1;g.beginPath();g.arc(0,0,R1,0,TAU);g.globalAlpha=.25;g.stroke();g.globalAlpha=1;
    if(lock){g.font='800 9px "Courier New",monospace';g.textAlign='left';g.fillStyle='rgba(255,210,90,'+(.5+.5*sin(t*10))+')';g.fillText('LOCK',R1+10,-R1+2)}
    g.restore()}}}};

/* ---------- Disc Shine: a spinning game disc with a moving rainbow sheen and a prism trail ---------- */
FX.disc={label:'Disc Shine',hint:'Game stores, music and movie shops, collectibles',make:function(api){var P=api.P;
  var di=img('disc'),x=P.x,y=P.y,pts=[],gl=[],rings=[],spin=0,tilt=0;
  return{draw:function(g,dt,t){x+=(P.x-x)*min(1,dt*14);y+=(P.y-y)*min(1,dt*14);spin+=dt*(3+P.sp*.012);tilt+=((clamp(P.dx*.06,-.5,.5))-tilt)*min(1,dt*6);
    var S=small()?.85:1;pts.push({x:x,y:y,t:t});while(pts.length&&t-pts[0].t>.55)pts.shift();
    if(P.hit){rings.push({x:x,y:y,t:t});P.hit=0}
    g.globalCompositeOperation='lighter';g.lineCap='round';
    for(var i=1;i<pts.length;i++){var a=pts[i],b=pts[i-1],k=1-(t-a.t)/.55,hue=fl(a.t*360+i*9)%360;g.strokeStyle='hsla('+hue+',100%,65%,'+(k*.55)+')';g.lineWidth=22*k*S;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(a.x,a.y);g.stroke();g.strokeStyle='hsla('+hue+',100%,88%,'+(k*.8)+')';g.lineWidth=4*k*S;g.stroke()}
    if(P.sp>60&&!reduce)for(var s=0;s<2;s++)gl.push({x:x+rr(-24,24)*S,y:y+rr(-18,18)*S,t:t,h:fl(rr(0,360)),r:rr(4,9)});
    purge(gl,function(p){return t-p.t>.8});gl.forEach(function(p){var e=(t-p.t)/.8,r=p.r*(1-e)*S,al=1-e;g.fillStyle='hsla('+p.h+',100%,80%,'+al+')';g.beginPath();g.moveTo(p.x,p.y-r*2);g.quadraticCurveTo(p.x,p.y,p.x+r*2,p.y);g.quadraticCurveTo(p.x,p.y,p.x,p.y+r*2);g.quadraticCurveTo(p.x,p.y,p.x-r*2,p.y);g.quadraticCurveTo(p.x,p.y,p.x,p.y-r*2);g.fill()});
    purge(rings,function(r){return t-r.t>.9});rings.forEach(function(r){var e=(t-r.t)/.9;for(var c=0;c<6;c++){g.strokeStyle='hsla('+(c*60)+',100%,65%,'+(1-e)*.8+')';g.lineWidth=3;g.beginPath();g.arc(r.x,r.y,(20+e*110)*S+c*4,0,TAU);g.stroke()}});
    glow(g,x,y,60*S,'200,230,255',.25);g.globalCompositeOperation='source-over';
    if(!ok(di))return;var w=74*S,h=w*di.naturalHeight/di.naturalWidth;
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(1,.92+.08*sin(t*2.3));g.drawImage(di,-w/2,-h/2,w,h);
    /* rotating rainbow sheen clipped to the disc face (spins = reflections sweep round) */
    g.beginPath();g.ellipse(0,0,w*.485,h*.485,0,0,TAU);g.ellipse(0,0,w*.13,h*.13,0,0,TAU);g.clip('evenodd');g.globalCompositeOperation='lighter';
    if(g.createConicGradient){var cg=g.createConicGradient(spin,0,0);for(var c2=0;c2<=12;c2++){var hh=(c2*60)%360;cg.addColorStop(c2/12,c2%2?'hsla('+hh+',100%,70%,.42)':'rgba(255,255,255,0)')}g.fillStyle=cg;g.fillRect(-w/2,-h/2,w,h)}
    var sw=g.createLinearGradient(-w/2,-h/2,w/2,h/2),p0=mod(spin*.15,1.6)-.3;sw.addColorStop(clamp(p0,0,1),'rgba(255,255,255,0)');sw.addColorStop(clamp(p0+.08,0,1),'rgba(255,255,255,.55)');sw.addColorStop(clamp(p0+.16,0,1),'rgba(255,255,255,0)');g.fillStyle=sw;g.fillRect(-w/2,-h/2,w,h);
    g.restore()}}}};

/* ---------- Combo Pad: controller that follows you, D-pad lights in the move direction, input chips float up ---------- */
FX.combopad={label:'Combo Pad',hint:'Game stores, esports cafes, fighting-game nights',make:function(api){var P=api.P;
  var pi=img('pad'),x=P.x,y=P.y,vx=0,vy=0,rot=0,dir=-1,lastDir=-1,dirT=0,chips=[],press=[],combo=[],comboT=-9,comboN=0,btn=0;
  var ARW=['\u2192','\u2198','\u2193','\u2199','\u2190','\u2196','\u2191','\u2197'],BC=[['#ff4a4a',157,63],['#ffd23f',186,49],['#3d7bff',200,74],['#3ddc6a',171,89]],BL=['A','B','X','Y'];
  return{draw:function(g,dt,t){var S=small()?.82:1,PW=104*S,sc=PW/240,PH=190*sc;
    var ax=(P.x-x)*120-vx*14,ay=(P.y-y)*120-vy*14;vx+=ax*dt;vy+=ay*dt;x+=vx*dt;y+=vy*dt;rot+=((clamp(vx*.0009,-.35,.35))-rot)*min(1,dt*10);
    if(P.sp>90){var a=Math.atan2(P.dy,P.dx);dir=mod(Math.round(a/(PI/4)),8);if(dir!==lastDir&&t-dirT>.09){chips.push({x:x,y:y-PH*.5,s:ARW[dir],t:t,c:'34,230,255'});combo.push(t);lastDir=dir;dirT=t}}else if(P.sp<25){dir=-1;lastDir=-1}
    if(P.hit){btn=(btn+1)%4;press.push({b:btn,t:t});chips.push({x:x,y:y-PH*.5,s:BL[btn],t:t,c:'255,210,63',btn:BC[btn][0]});P.hit=0;combo.push(t)}
    purge(combo,function(c){return t-c>1.1});if(combo.length>=5&&t-comboT>1.4){comboT=t;comboN=combo.length}
    purge(chips,function(c){return t-c.t>1.3});purge(press,function(p){return t-p.t>.35});
    /* input chips */
    chips.forEach(function(c,i){var e=(t-c.t)/1.3,cy=c.y-eo(e)*70-10,cx=c.x+sin(c.t*7)*20,al=1-e*e,s=20*S;g.globalAlpha=al;g.fillStyle='rgba(8,10,30,.82)';g.beginPath();g.arc(cx,cy,s*.62,0,TAU);g.fill();g.strokeStyle='rgb('+c.c+')';g.shadowColor='rgb('+c.c+')';g.shadowBlur=10;g.lineWidth=2;g.stroke();g.shadowBlur=0;
      g.fillStyle=c.btn||'#fff';g.font='900 '+fl(s*.8)+'px "Segoe UI",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(c.s,cx,cy+1)});g.globalAlpha=1;
    var ce=t-comboT;if(ce<1.1){var cs=eo(ce/.2)*(1-max(0,ce-.8)/.3);g.save();g.translate(x,y-PH*.9-30);g.rotate(-.08);g.scale(cs,cs);g.font='italic 900 '+fl(26*S)+'px "Trebuchet MS","Segoe UI",sans-serif';g.textAlign='center';g.textBaseline='middle';
      var tg=g.createLinearGradient(0,-14,0,14);tg.addColorStop(0,'#fff6a0');tg.addColorStop(.5,'#ffb020');tg.addColorStop(1,'#ff3a6a');g.lineWidth=5;g.strokeStyle='#1a0830';g.strokeText(comboN+' HIT COMBO!',0,0);g.fillStyle=tg;g.fillText(comboN+' HIT COMBO!',0,0);g.restore()}
    if(!ok(pi))return;
    g.save();g.translate(x,y);g.rotate(rot);g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=14;g.shadowOffsetY=6;g.drawImage(pi,-PW/2,-PH/2,PW,PH);g.shadowColor='transparent';
    var ox=-PW/2,oy=-PH/2;g.globalCompositeOperation='lighter';
    if(dir>=0){var dcx=ox+58*sc,dcy=oy+55*sc,da=dir*PI/4;g.save();g.translate(dcx,dcy);g.rotate(da);var grd=g.createLinearGradient(0,0,24*sc,0);grd.addColorStop(0,'rgba(34,230,255,.2)');grd.addColorStop(1,'rgba(160,250,255,.95)');g.fillStyle=grd;g.fillRect(4*sc,-7*sc,20*sc,14*sc);g.restore();glow(g,dcx+cos(da)*16*sc,dcy+sin(da)*16*sc,20*sc,'34,230,255',.7)}
    press.forEach(function(p){var e=(t-p.t)/.35,b=BC[p.b],bx=ox+b[1]*sc,by=oy+b[2]*sc,c=parseInt(b[0].slice(1),16),rgb=(c>>16)+','+((c>>8)&255)+','+(c&255);glow(g,bx,by,26*sc*(1+e),rgb,1-e);g.strokeStyle='rgba(255,255,255,'+(1-e)+')';g.lineWidth=2;g.beginPath();g.arc(bx,by,12*sc+e*22*sc,0,TAU);g.stroke()});
    g.restore()}}}};

/* ---------- Pixel Blade: a pixel-art sword that swings with your motion, leaving a slash arc and pixel sparks ---------- */
FX.blade={label:'Pixel Blade',hint:'Game stores, RPG and tabletop shops, arcades',make:function(api){var P=api.P;
  var si=img('sword'),x=P.x,y=P.y,ang=-1.05,trail=[],px=[],spinT=-9;
  /* sprite geometry (fractions of the image): tip, crossguard gem, pommel; native blade angle */
  var TIP=[.988,.007],GEM=[.362,.667],NAT=Math.atan2(-(.667-.007)*199,(.988-.362)*180);
  return{draw:function(g,dt,t){var S=small()?.82:1,H=92*S,W=H*180/199;
    x+=(P.x-x)*min(1,dt*22);y+=(P.y-y)*min(1,dt*22);
    var want=P.sp>70?Math.atan2(P.dy,P.dx)-.9:-1.05+sin(t*1.6)*.12;ang+=adiff(want,ang)*min(1,dt*(P.sp>70?10:3));
    if(P.hit){spinT=t;P.hit=0}var se=(t-spinT)/.42,spin=se>=0&&se<1?eo(se)*TAU:0,A=ang+spin;
    var rot=A-NAT,cr=cos(rot),sr=sin(rot);function wp(fx,fy){var lx=(fx-GEM[0])*W,ly=(fy-GEM[1])*H;return[x+lx*cr-ly*sr,y+lx*sr+ly*cr]}
    var tip=wp(TIP[0],TIP[1]),mid=wp(.68,.34);trail.push({a:tip,b:mid,t:t});while(trail.length&&t-trail[0].t>.2)trail.shift();
    /* slash arc ribbon */
    g.globalCompositeOperation='lighter';
    for(var i=1;i<trail.length;i++){var p=trail[i],q=trail[i-1],k=1-(t-p.t)/.2;var mv=hyp(p.a[0]-q.a[0],p.a[1]-q.a[1]);if(mv<.6)continue;
      g.fillStyle='rgba(150,230,255,'+(k*.55)+')';g.beginPath();g.moveTo(q.a[0],q.a[1]);g.lineTo(p.a[0],p.a[1]);g.lineTo(p.b[0],p.b[1]);g.lineTo(q.b[0],q.b[1]);g.closePath();g.fill();
      g.strokeStyle='rgba(255,255,255,'+k+')';g.lineWidth=2.5*k;g.beginPath();g.moveTo(q.a[0],q.a[1]);g.lineTo(p.a[0],p.a[1]);g.stroke()}
    if((P.sp>160||spin)&&!reduce)for(var s=0;s<2;s++)px.push({x:tip[0],y:tip[1],vx:rr(-80,80),vy:rr(-120,30),t:t,c:R()<.5?'255,240,150':'140,220,255',z:fl(rr(2,4))});
    if(se>=0&&se<1){var rr2=hyp(tip[0]-x,tip[1]-y);g.strokeStyle='rgba(170,235,255,'+(1-se)*.8+')';g.lineWidth=10*(1-se);g.beginPath();g.arc(x,y,rr2,A-2.4,A);g.stroke();g.strokeStyle='rgba(255,255,255,'+(1-se)+')';g.lineWidth=2;g.stroke()}
    purge(px,function(p){return t-p.t>.6});px.forEach(function(p){var e=t-p.t;p.vy+=260*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;var s2=p.z*S*1.4;g.fillStyle='rgba('+p.c+','+(1-e/.6)+')';g.fillRect(Math.round(p.x/s2)*s2,Math.round(p.y/s2)*s2,s2,s2)});
    g.globalCompositeOperation='source-over';
    if(!ok(si))return;g.save();g.translate(x,y);g.rotate(rot);g.imageSmoothingEnabled=true;g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=8;g.shadowOffsetY=4;g.drawImage(si,-GEM[0]*W,-GEM[1]*H,W,H);g.shadowColor='transparent';
    var gp=.5+.5*sin(t*4);g.globalCompositeOperation='lighter';var gg=g.createRadialGradient(0,0,0,0,0,10*S);gg.addColorStop(0,'rgba(90,170,255,'+(.6*gp)+')');gg.addColorStop(1,'rgba(90,170,255,0)');g.fillStyle=gg;g.fillRect(-10*S,-10*S,20*S,20*S);g.restore()}}}};

window.CidronLabFX=FX;
})();
