/* Cidron Mouse Lab: Small Business backgrounds (pitch demos).
   Ten moving backgrounds, each aimed at a kind of local business. Same interface as mouse-lab-bg.js
   (make() -> {resize(W,H), draw(g,W,H,t)}), registered into window.CidronLabBG.BG. Every frame is a pure
   function of time t, so the reduced-motion still frame (t=6) is a complete picture.
   Marble, Water Caustics and Wood Grain use a small WebGL shader (free, built into the browser) copied
   into the 2D canvas; everything else is plain 2D canvas. */
(function(){
'use strict';
var LB=window.CidronLabBG;if(!LB)return;
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var BG=LB.BG,TAU=Math.PI*2,PI=Math.PI,sin=Math.sin,cos=Math.cos,R=Math.random,hyp=Math.hypot,fl=Math.floor;
function rr(a,b){return a+R()*(b-a)}
function mod(a,n){return((a%n)+n)%n}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function sstep(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
function eo(x){x=clamp(x,0,1);return 1-Math.pow(1-x,3)}
function eio(x){x=clamp(x,0,1);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
function hs(n,m){var s=sin(n*12.9898+(m||0)*78.233)*43758.5453;return s-fl(s)}
function lerp(a,b,k){return a+(b-a)*k}
function vgrad(g,h,stops){var gr=g.createLinearGradient(0,0,0,h);for(var i=0;i<stops.length;i++)gr.addColorStop(stops[i][0],stops[i][1]);return gr}
function rc(){return Math.min(window.devicePixelRatio||1,1.5)}
function off(w,h,sc){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*sc));c.height=Math.max(1,Math.round(h*sc));var x=c.getContext('2d');x.scale(sc,sc);return{c:c,x:x}}
function sparkle(g,x,y,r,a){g.save();g.translate(x,y);g.globalAlpha=a;g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.12,-r*.12,r,0);g.quadraticCurveTo(r*.12,r*.12,0,r);g.quadraticCurveTo(-r*.12,r*.12,-r,0);g.quadraticCurveTo(-r*.12,-r*.12,0,-r);g.fill();g.restore()}

/* ---------- tiny WebGL helper: one shared hidden canvas, shader copied into the page canvas ---------- */
var glc=null,gl=null,glTried=false,progs={};
var VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
var FH='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
function getGL(){if(glTried)return gl;glTried=true;
  try{glc=document.createElement('canvas');glc.width=glc.height=4;gl=glc.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
    if(!gl)return null;var vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    glc.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null;glTried=false;progs={}})}catch(e){gl=null}
  return gl}
function glBuild(fs){var g=gl,mk=function(t,s){var h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);return g.getShaderParameter(h,g.COMPILE_STATUS)?h:null},v=mk(g.VERTEX_SHADER,VS),f=mk(g.FRAGMENT_SHADER,FH+fs);
  if(!v||!f)return{bad:1};var p=g.createProgram();g.attachShader(p,v);g.attachShader(p,f);g.bindAttribLocation(p,0,'a');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return{bad:1};return{p:p,u:{}}}
/* run a fragment shader at w x h; u = {name: number | [x,y] | flat [x,y,z,...] for vec3 arrays}. Returns the GL canvas or null. */
function glRun(key,fs,w,h,u){var g=getGL();if(!g)return null;if(glc.width!==w||glc.height!==h){glc.width=w;glc.height=h}g.viewport(0,0,w,h);
  var pr=progs[key]||(progs[key]=glBuild(fs));if(pr.bad)return null;g.useProgram(pr.p);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  for(var k in u){var loc=pr.u[k];if(loc===undefined)loc=pr.u[k]=g.getUniformLocation(pr.p,k);if(loc===null)continue;var v=u[k];
    if(typeof v==='number')g.uniform1f(loc,v);else if(v.length===2)g.uniform2fv(loc,v);else g.uniform3fv(loc,v)}
  g.drawArrays(g.TRIANGLES,0,3);return glc}
var NOISE='float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n'+
 'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}\n'+
 'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}\n';

/* =====================  1. SLOW MARBLE FLOW  (remodelers, kitchen & bath, countertops)  ===================== */
var MARBLE='uniform vec2 R;uniform float T;\n'+NOISE+
'float sstep(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\n'+
'float line(float f,float w){return 1.-smoothstep(0.,w,abs(2.*f-1.));}\n'+
'void main(){vec2 uv=gl_FragCoord.xy/R.y;vec2 p=uv*1.05+vec2(.3,.7);float t=T*.009;\n'+
' vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-vec2(t,0.)));\n'+
' vec2 r=vec2(fbm(p+2.2*q+vec2(1.7,9.2)+t*.8),fbm(p+2.2*q+vec2(8.3,2.8)-t*.6));\n'+
' float f=fbm(p*.9+2.4*r);\n'+
' float g1=line(f,.04),g1h=line(f,.22);\n'+
' float f2=fbm(p*1.15+2.0*r+vec2(3.,7.));float g2=line(f2,.035),g2h=line(f2,.2);\n'+
' float f3=fbm(p*2.3+1.6*q+vec2(9.,1.));float g3=line(f3,.05);\n'+
' float f4=fbm(p*.8+vec2(11.,4.)+1.8*r);float au=line(f4,.022),auh=line(f4,.12);\n'+
' float f5=fbm(p*1.0+vec2(4.,17.)+2.2*r);float au2=line(f5,.016),au2h=line(f5,.1);\n'+
' float cl=fbm(p*.6+r*1.2);\n'+
' vec3 col=mix(vec3(.975,.972,.965),vec3(.90,.903,.91),sstep(.35,.8,cl)*.7);\n'+
' col=mix(col,vec3(.80,.81,.835),g1h*g1h*.22);\n'+
' col=mix(col,vec3(.50,.515,.55),g1*.7);\n'+
' col=mix(col,vec3(.72,.73,.76),g2h*.22+g2*.4);\n'+
' col=mix(col,vec3(.68,.70,.73),g3*.22*sstep(.3,.7,cl));\n'+
' col=mix(col,vec3(.93,.87,.74),auh*.4);col=mix(col,vec3(.78,.62,.30),au*.9);col=mix(col,vec3(.93,.87,.74),au2h*.28);col=mix(col,vec3(.82,.66,.34),au2*.75);\n'+
' float sh=.5+.5*sin((uv.x*.7+uv.y*.5)*3.-T*.05);col+=.014*sh;\n'+
' vec2 c=gl_FragCoord.xy/R-.5;col*=1.-.12*dot(c,c)*2.;\n'+
' gl_FragColor=vec4(col,1.);}\n';
BG.marble={label:'Slow Marble Flow',hint:'Remodelers, kitchen & bath shops, countertops',dir:1,make:function(){
  return{resize:function(){},
  draw:function(g,W,H,t){var gw=Math.round(clamp(W*.55,200,700)),gh=Math.max(2,Math.round(gw*H/W)),c=glRun('marble',MARBLE,gw,gh,{R:[gw,gh],T:t});
    if(c){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(c,0,0,W,H)}else{g.fillStyle=vgrad(g,H,[[0,'#f8f7f4'],[1,'#e4e3e1']]);g.fillRect(0,0,W,H)}}}
}};

/* =====================  4. WATER CAUSTICS  (pools, plumbers, pressure washing)  ===================== */
var CAUS='uniform vec2 R;uniform float T;uniform vec3 RP[6];\n'+
'float caustic(vec2 uv,float time){vec2 p=mod(uv*6.28318530718,6.28318530718)-250.;vec2 i=p;float c=1.;float inten=.005;\n'+
' for(int n=0;n<5;n++){float t=time*(1.-(3.5/float(n+1)));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/inten),p.y/(cos(i.y+t)/inten)));}\n'+
' c/=5.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}\n'+
'void main(){vec2 fc=gl_FragCoord.xy;vec2 uv=fc/R;float asp=R.x/R.y;vec2 w=vec2(0.);float ring=0.;\n'+
' for(int i=0;i<6;i++){float age=T-RP[i].z;if(age>0.&&age<4.5){vec2 dv=(fc-RP[i].xy*R)/R.y;float d=length(dv);float rad=age*.30;float env=exp(-age*1.0);\n'+
'  float k=sin((d-rad)*42.)*exp(-abs(d-rad)*8.)*env;w+=dv/(d+.001)*k*.035;ring+=k;}}\n'+
' vec2 p=(uv+w)*vec2(asp,1.)*1.25;\n'+
' float c=caustic(p,T*.55+23.);float c2=caustic(p*1.7+vec2(.3,.8),T*.42+11.);float cc=c*.9+c2*.5;\n'+
' vec3 top=vec3(.10,.62,.78),bot=vec3(.01,.27,.45);vec3 base=mix(bot,top,smoothstep(0.,1.,uv.y*.85+.12*sin(uv.x*3.+T*.2)));\n'+
' vec3 col=base+cc*vec3(.62,.95,1.)*.95;\n'+
' float sun=exp(-pow(length((uv-vec2(.72,.95))*vec2(asp,1.))*1.4,2.));col+=sun*vec3(.18,.28,.22);\n'+
' col+=ring*vec3(.10,.18,.2);\n'+
' vec2 cv=uv-.5;col*=1.-.35*dot(cv,cv);\n'+
' gl_FragColor=vec4(col,1.);}\n';
BG.caustics={label:'Water Caustics',hint:'Pool companies, plumbers, pressure washing',dir:1,make:function(){
  var rp=[],ri=0,lx=-999,ly=-999,lastT=-9;for(var i=0;i<6;i++)rp.push([0,0,-99]);
  function spawn(x,y,t,W,H){rp[ri]=[x/W,1-y/H,t];ri=(ri+1)%6}
  return{resize:function(){},
  draw:function(g,W,H,t){var P=LB.P,u;
    if(P&&P.x>-100&&!reduce){var moved=hyp(P.x-lx,P.y-ly);if((moved>64&&t-lastT>.12)||(P.hit&&t-lastT>.05)){spawn(P.x,P.y,t,W,H);lx=P.x;ly=P.y;lastT=t}}
    var gw=Math.round(clamp(W*.5,180,640)),gh=Math.max(2,Math.round(gw*H/W)),flat=[];for(var i=0;i<6;i++)flat.push(rp[i][0],rp[i][1],rp[i][2]);
    var c=glRun('caus',CAUS,gw,gh,{R:[gw,gh],T:t,RP:flat});
    if(c){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(c,0,0,W,H)}else{g.fillStyle=vgrad(g,H,[[0,'#1aa0c4'],[1,'#03406b']]);g.fillRect(0,0,W,H)}}}
}};

/* =====================  7. WOOD GRAIN & SAWDUST  (carpenters, flooring, furniture)  ===================== */
var WOOD='uniform vec2 R;\n'+NOISE+
'void main(){vec2 fc=gl_FragCoord.xy;float ph=max(70.,R.y/6.5);float row=floor(fc.y/ph);float fy=fract(fc.y/ph);float rnd=h(vec2(row,3.1));float rnd2=h(vec2(row,9.7));\n'+
' float len=R.x*(.55+.35*rnd2);float joint=floor((fc.x+rnd*len)/len);float jx=fract((fc.x+rnd*len)/len);float seed=h(vec2(row,joint))*40.;\n'+
' vec2 p=vec2(fc.x/ph*.28+seed,fc.y/ph);\n'+
' float warp=fbm(vec2(p.x*.22,p.y*.8+seed))*1.5;\n'+
' float rings=fract((p.y*.8+warp+fbm(vec2(p.x*.12,p.y*.6))*1.1)*4.5);\n'+
' float ring=smoothstep(.0,.12,rings)*(1.-smoothstep(.55,1.,rings));\n'+
' float fine=fbm(vec2(p.x*1.6,p.y*26.+seed));float fine2=n(vec2(p.x*3.,p.y*70.+seed));\n'+
' vec3 lt=vec3(.82,.62,.40),dk=vec3(.58,.40,.22);\n'+
' vec3 col=mix(lt,dk,ring*.34+fine*.55);col*=.92+.16*fine2;\n'+
' col*=.9+.2*rnd;col=mix(col,col*vec3(1.05,.96,.88),rnd2*.6);\n'+
' float knot=smoothstep(.16,.0,length(vec2((fract(p.x*.07+seed*.13)-.5)*7.,fy-.5)*vec2(1.,2.2)-vec2(.0,(h(vec2(row,joint+4.))-.5)*.5)))*step(.72,h(vec2(row,joint+2.)));col=mix(col,dk*.7,knot*.55);\n'+
' float seam=smoothstep(.0,.018,fy)*smoothstep(.0,.018,1.-fy);col*=mix(.42,1.,seam);col+=.06*smoothstep(.06,.0,fy)*step(.0,fy);\n'+
' float js=smoothstep(.0,.004,jx)*smoothstep(.0,.004,1.-jx);col*=mix(.55,1.,js);\n'+
' vec2 c=fc/R-.5;col*=1.-.25*dot(c,c)*2.;\n'+
' gl_FragColor=vec4(col,1.);}\n';
BG.wood={label:'Wood Grain & Sawdust',hint:'Carpenters, flooring installers, furniture makers',dir:1,make:function(){
  var tex=null,beam=null,dust=[],W0=0,H0=0,B=[];
  function bi(x,y){var s=0;for(var i=0;i<B.length;i++){var b=B[i],rx=x-b.sx,ry=y-b.sy,al=rx*b.dx+ry*b.dy,pp=-rx*b.dy+ry*b.dx;if(al<0)continue;var hw=b.w0+al*b.sp,f=Math.exp(-(pp*pp)/(hw*hw)*1.1)*Math.pow(1-clamp(al/b.L,0,1),1.1)*sstep(0,b.L*.1,al);s+=f*b.k}return Math.min(1,s)}
  return{resize:function(W,H){W0=W;H0=H;var L=hyp(W,H)*1.15,a1=1.0,a2=1.12;
    B=[{sx:W*.12,sy:-H*.12,dx:cos(a1),dy:sin(a1),w0:W*.05,sp:.15,L:L,k:1},{sx:W*.30,sy:-H*.15,dx:cos(a2),dy:sin(a2),w0:W*.025,sp:.1,L:L,k:.8}];
    var gw=Math.min(1400,Math.round(W)),gh=Math.round(gw*H/W),c=glRun('wood',WOOD,gw,gh,{R:[gw,gh]});tex=off(W,H,1);
    if(c){tex.x.drawImage(c,0,0,W,H)}else{tex.x.fillStyle=vgrad(tex.x,H,[[0,'#c98f55'],[1,'#8f5a2c']]);tex.x.fillRect(0,0,W,H)}
    var bw=Math.max(2,Math.round(W/3)),bh=Math.max(2,Math.round(H/3)),bs=off(bw,bh,1),id=bs.x.createImageData(bw,bh),d=id.data;
    for(var y=0;y<bh;y++)for(var x=0;x<bw;x++){var v=bi(x*3,y*3),o=(y*bw+x)*4;d[o]=255;d[o+1]=224;d[o+2]=170;d[o+3]=Math.round(v*255)}
    bs.x.putImageData(id,0,0);beam=bs.c;
    var n=Math.round(clamp(W*H/16000,40,150));dust=[];for(var i=0;i<n;i++)dust.push({x:R()*W,y:R()*H,vx:rr(-5,5),vy:rr(-10,-2),r:rr(1,3),p:rr(0,TAU),f:rr(.6,2.2),a:rr(8,26)})},
  draw:function(g,W,H,t){g.drawImage(tex.c,0,0,W,H);
    g.globalCompositeOperation='lighter';
    g.globalAlpha=.2+.06*sin(t*.35);g.drawImage(beam,0,0,W,H);
    g.globalAlpha=.07+.04*sin(t*.5+2);g.drawImage(beam,W*.04,0,W,H);g.globalAlpha=1;
    for(var i=0;i<dust.length;i++){var d=dust[i],x=mod(d.x+d.vx*t+sin(t*d.f*.5+d.p)*d.a,W+20)-10,y=mod(d.y+d.vy*t+cos(t*d.f*.4+d.p)*d.a*.6,H+20)-10,k=bi(x,y);
      var tw=.55+.45*sin(t*d.f*1.7+d.p),al=Math.min(1,(k*1.25+.03)*tw);if(al<.02)continue;g.fillStyle='rgba(255,238,200,'+al.toFixed(3)+')';g.beginPath();g.arc(x,y,d.r*(.8+k*.6),0,TAU);g.fill();
      if(k>.45&&d.r>1.6){g.fillStyle='rgba(255,228,170,'+(al*.22).toFixed(3)+')';g.beginPath();g.arc(x,y,d.r*3.4,0,TAU);g.fill()}}
    g.globalCompositeOperation='source-over';
    var vg=g.createRadialGradient(W*.5,H*.5,Math.min(W,H)*.3,W*.5,H*.5,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(40,20,5,0)');vg.addColorStop(1,'rgba(40,20,5,.35)');g.fillStyle=vg;g.fillRect(0,0,W,H)}}
}};

/* =====================  8. SPARKS & EMBERS  (welders, auto shops, fabrication)  ===================== */
BG.embers={label:'Sparks & Embers',hint:'Welders, auto shops, fabrication',dir:1,make:function(){
  var steel=null,glowS=null,em=[],N=0;
  function mkGlow(){var s=off(64,64,1),gr=s.x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,240,200,1)');gr.addColorStop(.25,'rgba(255,170,60,.7)');gr.addColorStop(.6,'rgba(255,90,20,.22)');gr.addColorStop(1,'rgba(255,60,10,0)');s.x.fillStyle=gr;s.x.fillRect(0,0,64,64);return s.c}
  return{resize:function(W,H){glowS=mkGlow();var s=off(W,H,1),g=s.x;g.fillStyle=vgrad(g,H,[[0,'#14161b'],[.55,'#23272e'],[1,'#0e0f12']]);g.fillRect(0,0,W,H);
    var n=Math.round(W*H/180);for(var i=0;i<n;i++){var y=R()*H,x=R()*W,l=rr(60,420);g.fillStyle=R()<.5?'rgba(255,255,255,'+rr(.012,.055).toFixed(3)+')':'rgba(0,0,0,'+rr(.05,.16).toFixed(3)+')';g.fillRect(x,y,l,rr(.6,1.4))}
    for(var b=0;b<5;b++){var by=rr(0,H),bg=g.createLinearGradient(0,by-60,0,by+60);bg.addColorStop(0,'rgba(190,205,230,0)');bg.addColorStop(.5,'rgba(190,205,230,.055)');bg.addColorStop(1,'rgba(190,205,230,0)');g.fillStyle=bg;g.fillRect(0,by-60,W,120)}
    var seam=Math.max(160,H/4);g.fillStyle='rgba(0,0,0,.35)';for(var y2=seam;y2<H;y2+=seam){g.fillRect(0,y2,W,2);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(0,y2+2,W,1);g.fillStyle='rgba(0,0,0,.35)'}
    var vg=g.createRadialGradient(W/2,H*.55,H*.2,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(0,0,W,H);steel=s.c;
    N=Math.round(clamp(W/7,44,190));em=[];for(var j=0;j<N;j++)em.push({x:R(),sw:rr(8,38),f:rr(.6,2.2),p:rr(0,TAU),P:rr(5,12),ph:rr(0,12),s:rr(3,9),sd:R()*99})},
  draw:function(g,W,H,t){g.drawImage(steel,0,0,W,H);
    var pulse=.75+.25*sin(t*1.7)*sin(t*.6+1);
    var gl=g.createLinearGradient(0,H,0,H*.35);gl.addColorStop(0,'rgba(255,100,20,'+(.62*pulse).toFixed(3)+')');gl.addColorStop(.35,'rgba(210,60,10,'+(.24*pulse).toFixed(3)+')');gl.addColorStop(1,'rgba(120,20,0,0)');g.globalCompositeOperation='lighter';g.fillStyle=gl;g.fillRect(0,H*.35,W,H*.65);
    for(var i=0;i<em.length;i++){var e=em[i],u=(t+e.ph)/e.P,c=fl(u),f=u-c,x=(hs(c*7.3+e.sd,1)*1.1-.05)*W+sin(t*e.f+e.p)*e.sw*(.3+f)+f*e.sw*2,y=H*(1.04-f*(.85+.25*hs(c+e.sd,2)));
      var a=sstep(0,.08,f)*(1-sstep(.55,1,f))*(.55+.45*sin(t*e.f*5+e.p)),s=e.s*(1-f*.55)*(.6+.4*hs(c,e.sd));if(a<.02)continue;
      g.globalAlpha=a;g.drawImage(glowS,x-s*3,y-s*3,s*6,s*6)}
    var BP=3.2;for(var k=fl(t/BP)-1;k<=fl(t/BP);k++){var tk=k*BP+hs(k,5)*BP*.7,age=t-tk;if(age<0||age>2.4)continue;var ox=(.08+hs(k,3)*.84)*W,oy=H*(.66+hs(k,4)*.28);
      var fa=Math.max(0,1-age/.22);if(fa>0){g.globalAlpha=fa*.8;g.drawImage(glowS,ox-90,oy-90,180,180)}
      g.lineCap='round';var cnt=38;for(var j2=0;j2<cnt;j2++){var an=-PI/2+(hs(k*31+j2,6)-.5)*3.0,sp=rr0(k,j2,120,560),life=rr0(k,j2+50,.9,2.2);if(age>life)continue;
        var vx=cos(an)*sp,vy=sin(an)*sp,px=ox+vx*age,py=oy+vy*age+.5*520*age*age,ppx=ox+vx*(age-.045),ppy=oy+vy*(age-.045)+.5*520*(age-.045)*(age-.045),al=1-age/life;
        g.globalAlpha=al;g.strokeStyle=al>.6?'rgb(255,236,170)':'rgb(255,140,40)';g.lineWidth=1+al*1.3;g.beginPath();g.moveTo(ppx,ppy);g.lineTo(px,py);g.stroke()}}
    g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
}};
function rr0(k,j,a,b){return a+hs(k*17.7+j,8)*(b-a)}

/* =====================  2. STEAM & COFFEE SWIRL  (cafes, bakeries, coffee carts)  ===================== */
BG.steam={label:'Steam & Coffee Swirl',hint:'Cafes, bakeries, coffee carts',dir:1,make:function(){
  var back=null,soft=null,shade=null,cx=0,cy=0,u=0,wisps=[];
  function mkSoft(){var s=off(64,64,1),gr=s.x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');s.x.fillStyle=gr;s.x.fillRect(0,0,64,64);return s.c}
  function mkShade(){var s=off(64,64,1),gr=s.x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(150,100,60,.5)');gr.addColorStop(1,'rgba(150,100,60,0)');s.x.fillStyle=gr;s.x.fillRect(0,0,64,64);return s.c}
  var NR=9;
  function ringPts(r,pull,w,N){var pts=[];for(var i=0;i<N;i++){var a=i/N*TAU,x=cos(a)*r,y=sin(a)*r;y-=pull*r*Math.exp(-Math.pow(x/(u*.1),2))*(.5+.5*(y/(r+1e-3)));pts.push([x,y])}return pts}
  function poly(g,pts){g.beginPath();for(var i=0;i<pts.length;i++)i?g.lineTo(cx+pts[i][0],cy+pts[i][1]):g.moveTo(cx+pts[i][0],cy+pts[i][1]);g.closePath()}
  return{resize:function(W,H){soft=mkSoft();shade=mkShade();var wide=W>H*.9;u=Math.min(H*.3,W*(wide?.2:.34));cx=W*(wide?.72:.5);cy=H*(wide?.5:.4);
    var s=off(W,H,1),g=s.x;g.fillStyle=vgrad(g,H,[[0,'#fbf1e0'],[.6,'#f3dfc2'],[1,'#e9cda6']]);g.fillRect(0,0,W,H);
    var gr=g.createRadialGradient(cx,cy,u*.4,cx,cy,Math.max(W,H)*.7);gr.addColorStop(0,'rgba(255,250,238,.9)');gr.addColorStop(1,'rgba(180,120,70,.18)');g.fillStyle=gr;g.fillRect(0,0,W,H);
    /* saucer + cup, drawn once */
    g.save();g.shadowColor='rgba(80,45,20,.35)';g.shadowBlur=u*.25;g.shadowOffsetY=u*.1;var sg=g.createRadialGradient(cx-u*.3,cy-u*.3,u*.2,cx,cy,u*1.4);sg.addColorStop(0,'#fffdf8');sg.addColorStop(1,'#eadfce');g.fillStyle=sg;g.beginPath();g.arc(cx,cy,u*1.38,0,TAU);g.fill();g.restore();
    g.strokeStyle='rgba(120,80,40,.12)';g.lineWidth=2;g.beginPath();g.arc(cx,cy,u*1.2,0,TAU);g.stroke();
    var cg=g.createRadialGradient(cx-u*.25,cy-u*.3,u*.3,cx,cy,u*1.02);cg.addColorStop(0,'#ffffff');cg.addColorStop(1,'#efe4d2');g.fillStyle=cg;g.beginPath();g.arc(cx,cy,u*1.02,0,TAU);g.fill();
    g.strokeStyle='rgba(120,80,40,.18)';g.lineWidth=2;g.beginPath();g.arc(cx,cy,u*1.02,0,TAU);g.stroke();
    var ig=g.createRadialGradient(cx,cy,u*.5,cx,cy,u*.9);ig.addColorStop(0,'rgba(0,0,0,0)');ig.addColorStop(1,'rgba(90,60,30,.22)');g.fillStyle=ig;g.beginPath();g.arc(cx,cy,u*.92,0,TAU);g.fill();back=s.c;
    wisps=[];for(var i=0;i<7;i++)wisps.push({ox:cx+(i-3)*u*.2+rr(-8,8),oy:cy-u*.1,ph:rr(0,TAU),P:rr(7,10),amp:rr(26,60),len:H*rr(.62,.9),n:15,sd:rr(0,50)})},
  draw:function(g,W,H,t){g.drawImage(back,0,0,W,H);
    /* coffee + latte art: pour (rings spread), pull (heart cusp), hold, fade, repeat */
    var PER=16,ph=mod(t,PER),pour=clamp(ph/5,0,1),pull=eio(clamp((ph-5)/3.2,0,1)),fade=1-sstep(13,15.2,ph),a=fade;
    var cg=g.createRadialGradient(cx-u*.2,cy-u*.25,u*.1,cx,cy,u*.9);cg.addColorStop(0,'#8a5a36');cg.addColorStop(.7,'#5b3520');cg.addColorStop(1,'#3a2013');g.fillStyle=cg;g.beginPath();g.arc(cx,cy,u*.86,0,TAU);g.fill();
    g.save();g.beginPath();g.arc(cx,cy,u*.86,0,TAU);g.clip();
    g.globalAlpha=a;
    for(var k=0;k<NR;k++){var rad=u*.84*(1-k/NR),sc=eo((pour*1.7-k*.11)/.5);if(sc<=0)continue;var pts=ringPts(rad*sc,pull*(.18+.55*k/NR),0,72);
      poly(g,pts);g.fillStyle=k%2?'#4a2a18':(k===0?'#d9b88e':'#f1deba');g.fill()}
    g.restore();g.globalAlpha=1;
    var hl=g.createRadialGradient(cx-u*.35,cy-u*.4,0,cx-u*.35,cy-u*.4,u*.7);hl.addColorStop(0,'rgba(255,255,255,.22)');hl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hl;g.beginPath();g.arc(cx,cy,u*.86,0,TAU);g.fill();
    /* steam */
    for(var w=0;w<wisps.length;w++){var wp=wisps[w];for(var j=0;j<wp.n;j++){var s=mod(t/wp.P+j/wp.n+wp.sd,1),x=wp.ox+sin(s*5.2+wp.ph+t*.35)*wp.amp*s+sin(s*11+t*.6+wp.ph*2)*wp.amp*.18*s+(w-3)*s*18,y=wp.oy-s*wp.len,sz=(34+s*120)*(1+.2*sin(t+j)),al=Math.pow(sin(PI*s),1.3)*.5;
      g.globalAlpha=al*.5;g.drawImage(shade,x-sz/2+8,y-sz/2+10,sz,sz);g.globalAlpha=al;g.drawImage(soft,x-sz/2,y-sz/2,sz,sz)}}
    g.globalAlpha=1}}
}};

/* =====================  3. BLUEPRINT LINES  (contractors, builders, architects)  ===================== */
(function(){
  /* floor plan in a 1000 x 640 unit sheet. groups draw in parallel windows of the cycle */
  function arc(cx,cy,r,a0,a1,n){var p=[];n=n||12;for(var i=0;i<=n;i++){var a=a0+(a1-a0)*i/n;p.push([cx+cos(a)*r,cy+sin(a)*r])}return p}
  function rect(x,y,w,h){return[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]}
  function circ(cx,cy,r){return arc(cx,cy,r,0,TAU,20)}
  var G=[
   {a:0,b:.34,w:2.4,al:1,P:[rect(40,40,920,560),rect(54,54,892,532)]},
   {a:.18,b:.50,w:1.9,al:.95,P:[[[430,54],[430,170]],[[430,250],[430,330]],[[54,330],[150,330]],[[230,330],[340,330]],[[410,330],[600,330]],[[680,330],[946,330]],[[520,330],[520,586]],[[290,330],[290,480]],[[290,540],[290,586]],[[740,330],[740,440]],[[740,510],[740,586]]]},
   {a:.40,b:.62,w:1.3,al:.9,P:[[[150,40],[150,54]],[[300,40],[300,54]],[[610,40],[610,54]],[[760,40],[760,54]],[[40,400],[54,400]],[[40,500],[54,500]],[[946,120],[960,120]],[[946,240],[960,240]],[[200,586],[200,600]],[[350,586],[350,600]],[[800,586],[800,600]],[[900,586],[900,600]],
     [[150,47],[300,47]],[[610,47],[760,47]],[[47,400],[47,500]],[[953,120],[953,240]],[[200,593],[350,593]],[[800,593],[900,593]]]},
   {a:.48,b:.70,w:1.2,al:.85,P:[arc(430,170,80,PI/2,0,10).concat([[430,170]]),arc(150,330,80,0,PI/2,10).concat([[150,330]]),arc(340,330,70,0,PI/2,10).concat([[340,330]]),arc(680,330,80,PI,PI/2,10).concat([[680,330]]),arc(290,480,60,PI/2,0,10).concat([[290,480]]),arc(740,440,70,PI/2,0,10).concat([[740,440]])]},
   {a:.55,b:.88,w:1.2,al:.8,P:[
     rect(80,70,210,54),rect(80,145,54,84),rect(170,165,100,56),
     rect(450,70,486,46),rect(450,70,46,90),rect(600,170,200,70),circ(630,266,12),circ(700,266,12),circ(770,266,12),circ(560,95,0.1),circ(700,93,13),circ(745,93,13),circ(790,93,13),circ(835,93,13),
     rect(60,342,80,36),rect(100,440,140,126),rect(110,450,50,30),rect(180,450,50,30),rect(246,520,36,36),
     rect(450,345,60,36),circ(480,363,9),rect(380,525,130,50),rect(480,430,28,18),circ(494,462,11),
     rect(530,345,60,40),rect(540,450,160,120),rect(550,460,50,30),rect(640,460,50,30),rect(706,530,28,40),
     rect(840,350,90,44),circ(885,416,14),rect(905,450,34,120)]},
   {a:.72,b:1,w:1,al:.8,P:[[[40,16],[960,16]],[[40,8],[40,24]],[[960,8],[960,24]],[[40,10],[52,22]],[[960,10],[972,22]],[[990,40],[990,600]],[[982,40],[998,52]],[[982,590],[998,602]]]}
  ];
  var LAB=[['LIVING',350,282],['KITCHEN',870,200],['BED 1',105,418],['BATH',405,480],['BED 2',565,420],['STUDY',835,540],['46\'-0"',500,0],['28\'-0"',1010,320]];
  function build(W,H,flip){var port=H>W*1.05,sw=port?640:1000,sh=port?1000:640,s=Math.min(W*.9/sw,H*.74/sh),ox=(W-sw*s)/2,oy=(H-sh*s)/2+(port?-H*.05:H*.02);
    function T(p){var x=p[0],y=p[1];if(flip)x=1000-x;if(port){var nx=640-y,ny=x;x=nx;y=ny}return[ox+x*s,oy+y*s]}
    var gs=G.map(function(gp){var polys=[],tot=0;gp.P.forEach(function(pl){if(!pl||pl.length<2)return;var pts=pl.map(T),len=0;for(var i=1;i<pts.length;i++)len+=hyp(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(len<1)return;polys.push({pts:pts,len:len});tot+=len});return{a:gp.a,b:gp.b,w:gp.w,al:gp.al,polys:polys,tot:tot}});
    var lb=LAB.map(function(l){var p=T([l[1],l[2]]);return{t:l[0],x:p[0],y:p[1]}});return{gs:gs,lb:lb,s:s}}
  BG.blueprint={label:'Blueprint Lines',hint:'Contractors, builders, architects',hi:true,dir:1,make:function(){
    var back=null,pl=[null,null],W0=0,H0=0;
    function partial(g,P,dist){var run=0;for(var i=0;i<P.length;i++){var po=P[i],pts=po.pts;if(run>=dist)break;var rem=dist-run;g.moveTo(pts[0][0],pts[0][1]);
        if(rem>=po.len){for(var j=1;j<pts.length;j++)g.lineTo(pts[j][0],pts[j][1])}else{var acc=0;for(var k=1;k<pts.length;k++){var sl=hyp(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);if(acc+sl<=rem){g.lineTo(pts[k][0],pts[k][1]);acc+=sl}else{var f=(rem-acc)/sl;g.lineTo(pts[k-1][0]+(pts[k][0]-pts[k-1][0])*f,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*f);break}}}
        run+=po.len}}
    function tip(P,dist){var run=0,last=null;for(var i=0;i<P.length;i++){var po=P[i],pts=po.pts;if(run>=dist)break;var rem=dist-run;if(rem>=po.len){last=pts[pts.length-1]}else{var acc=0;for(var k=1;k<pts.length;k++){var sl=hyp(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);if(acc+sl<=rem){acc+=sl;last=pts[k]}else{var f=(rem-acc)/sl;last=[pts[k-1][0]+(pts[k][0]-pts[k-1][0])*f,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*f];break}}}run+=po.len}return last}
    return{resize:function(W,H){W0=W;H0=H;var sc=rc(),s=off(W,H,sc),g=s.x;g.fillStyle=vgrad(g,H,[[0,'#10407a'],[1,'#071c42']]);g.fillRect(0,0,W,H);
      var rg=g.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.7);rg.addColorStop(0,'rgba(90,150,255,.16)');rg.addColorStop(1,'rgba(0,0,20,.35)');g.fillStyle=rg;g.fillRect(0,0,W,H);
      var m=W<600?16:24;g.lineWidth=1;g.strokeStyle='rgba(150,195,255,.09)';g.beginPath();for(var x=0;x<=W;x+=m){g.moveTo(x+.5,0);g.lineTo(x+.5,H)}for(var y=0;y<=H;y+=m){g.moveTo(0,y+.5);g.lineTo(W,y+.5)}g.stroke();
      g.strokeStyle='rgba(170,210,255,.2)';g.beginPath();for(var x2=0;x2<=W;x2+=m*5){g.moveTo(x2+.5,0);g.lineTo(x2+.5,H)}for(var y2=0;y2<=H;y2+=m*5){g.moveTo(0,y2+.5);g.lineTo(W,y2+.5)}g.stroke();
      back=s.c;pl=[build(W,H,false),build(W,H,true)]},
    draw:function(g,W,H,t){g.drawImage(back,0,0,W,H);var D=10.5,PER=D+3.2+1.4+.6,c=fl(t/PER),ph=mod(t,PER),pn=pl[c%2],p=clamp(ph/D,0,1),fa=1-sstep(D+3.2,D+4.6,ph);if(fa<=0)return;
      g.lineCap='round';g.lineJoin='round';
      for(var i=0;i<pn.gs.length;i++){var gp=pn.gs[i],gpP=clamp((p-gp.a)/(gp.b-gp.a),0,1);if(gpP<=0)continue;var dist=eio(gpP)*gp.tot;
        g.globalAlpha=fa*gp.al*.16;g.strokeStyle='#9cc8ff';g.lineWidth=gp.w+4;g.beginPath();partial(g,gp.polys,dist);g.stroke();
        g.globalAlpha=fa*gp.al;g.strokeStyle='#f4f9ff';g.lineWidth=gp.w;g.beginPath();partial(g,gp.polys,dist);g.stroke();
        if(gpP<1&&fa>.5){var tp=tip(gp.polys,dist);if(tp){g.globalAlpha=.9;g.fillStyle='#fff';g.beginPath();g.arc(tp[0],tp[1],2.4,0,TAU);g.fill();g.globalAlpha=.25;g.beginPath();g.arc(tp[0],tp[1],8,0,TAU);g.fill()}}}
      var ta=sstep(.82,.97,p)*fa;if(ta>0){g.globalAlpha=ta*.85;g.fillStyle='#e9f3ff';var fs=clamp(pn.s*20,8,15);g.font=fs+'px "Courier New",monospace';g.textAlign='center';g.textBaseline='middle';
        for(var k=0;k<pn.lb.length;k++){var l=pn.lb[k];g.fillText(l.t,l.x,l.y)}}
      g.globalAlpha=1}}
  }};
})();

/* =====================  5. GRASS & DRIFTING LEAVES  (landscapers, lawn care, tree services)  ===================== */
BG.grass={label:'Grass & Drifting Leaves',hint:'Landscapers, lawn care, tree services',hi:true,dir:1,make:function(){
  var back=null,layers=[],leaves=[],spr=[],flowers=[],W0=0,H0=0;
  var LEAFC=[['#7cc04a','#3f8a2c'],['#e5b73b','#b9801c'],['#f08a3a','#b84d1b'],['#9ccf5a','#4d9a35'],['#d9613a','#9c3015']];
  function mkLeaf(c){var s=off(72,72,2),g=s.x;g.translate(36,36);var gr=g.createLinearGradient(-24,-10,24,10);gr.addColorStop(0,c[0]);gr.addColorStop(1,c[1]);g.fillStyle=gr;
    g.beginPath();g.moveTo(-28,0);g.bezierCurveTo(-14,-24,16,-24,30,0);g.bezierCurveTo(16,24,-14,24,-28,0);g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.4;g.beginPath();g.moveTo(-30,0);g.lineTo(26,0);g.stroke();
    g.lineWidth=.9;g.globalAlpha=.55;for(var i=-3;i<=3;i++){if(!i)continue;var x=i*7;g.beginPath();g.moveTo(x,0);g.lineTo(x+9,i>0?10-Math.abs(i):-(10-Math.abs(i)));g.stroke()}return s.c}
  function blades(W,H,step,hmin,hmax,wmin,wmax,seed){var a=[];for(var x=-10;x<W+10;x+=step){var r1=hs(x,seed),r2=hs(x,seed+1),r3=hs(x,seed+2);a.push({x:x+r1*step,h:hmin+r2*(hmax-hmin),w:wmin+r3*(wmax-wmin),l:(r3-.5)*.5,c:Math.floor(hs(x,seed+3)*3),ph:r1*TAU})}return a}
  return{resize:function(W,H){W0=W;H0=H;var sc=rc(),s=off(W,H,sc),g=s.x;g.fillStyle=vgrad(g,H,[[0,'#8fd3f4'],[.55,'#d4f0e8'],[.8,'#f3f7d6'],[1,'#d8eca5']]);g.fillRect(0,0,W,H);
    var sg=g.createRadialGradient(W*.8,H*.14,0,W*.8,H*.14,H*.6);sg.addColorStop(0,'rgba(255,248,200,.95)');sg.addColorStop(.25,'rgba(255,240,170,.35)');sg.addColorStop(1,'rgba(255,240,170,0)');g.fillStyle=sg;g.fillRect(0,0,W,H);
    g.fillStyle='rgba(255,246,190,1)';g.beginPath();g.arc(W*.8,H*.14,Math.min(W,H)*.05,0,TAU);g.fill();
    for(var c=0;c<5;c++){var cx=rr(0,W),cy=rr(H*.08,H*.38),cw=rr(120,260);g.fillStyle='rgba(255,255,255,.35)';for(var q=0;q<5;q++){g.beginPath();g.ellipse(cx+q*cw*.18,cy+(q%2)*8,cw*.22,cw*.09,0,0,TAU);g.fill()}}
    [[.72,'#9bd08a',.05,3,0],[.8,'#6fb96a',.06,5,2]].forEach(function(h){g.fillStyle=h[1];g.beginPath();g.moveTo(0,H);for(var x=0;x<=W;x+=6)g.lineTo(x,H*h[0]+sin(x/W*TAU*h[3]+h[4])*H*h[2]+sin(x/W*TAU*h[3]*2.7+h[4])*H*h[2]*.3);g.lineTo(W,H);g.fill()});
    g.fillStyle=vgrad(g,H,[[0,'rgba(0,0,0,0)']]);back=s.c;
    var f=Math.min(1,H/800),step=W<600?5:4;
    layers=[{bl:blades(W,H,step*1.8,H*.08*f+16,H*.16*f+30,4,8,10),col:['#8fd05a','#7bc24a','#9bd866'],sway:.9,sp:1},
            {bl:blades(W,H,step*2.1,H*.11*f+22,H*.23*f+46,4.6,9,20),col:['#5eb23f','#4ea336','#6cc04a'],sway:1.15,sp:1.15},
            {bl:blades(W,H,step*3.0,H*.16*f+34,H*.34*f+66,5.4,11,30),col:['#3b8f2f','#2f7d2a','#459e35'],sway:1.4,sp:1.3}];
    spr=LEAFC.map(mkLeaf);leaves=[];var n=Math.round(clamp(W/230,4,9));for(var i=0;i<n;i++)leaves.push({s:i%spr.length,x:rr(0,W+200),y:rr(H*.12,H*.7),v:rr(18,44),sz:rr(.55,1.1)*(W<600?.8:1),r:rr(.4,1.2),p:rr(0,TAU),f:rr(.8,1.6),amp:rr(14,40),front:i%3===0});
    flowers=[];var nf=Math.round(W/170);for(var j=0;j<nf;j++)flowers.push({x:rr(10,W-10),h:rr(.1,.2)*H+30,c:j%3?'#ffffff':'#ffd54a',ph:rr(0,TAU)})},
  draw:function(g,W,H,t){g.drawImage(back,0,0,W,H);
    function wind(x,sp){return sin(t*1.1*sp+x*.004)*.6+sin(t*2.3*sp+x*.011)*.4+sin(t*.4+x*.0015)*.5}
    function drawLeaf(l){var x=mod(l.x+t*l.v,W+240)-120,y=l.y+sin(t*l.f*.6+l.p)*l.amp,fl=cos(t*l.f+l.p),rot=sin(t*l.r+l.p)*.9+t*.05;g.save();g.translate(x,y);g.rotate(rot);g.scale(l.sz*(.25+.75*Math.abs(fl)),l.sz);g.globalAlpha=.95;g.drawImage(spr[l.s],-36,-36,72,72);g.restore()}
    for(var i=0;i<leaves.length;i++)if(!leaves[i].front)drawLeaf(leaves[i]);
    for(var L=0;L<layers.length;L++){var ly=layers[L];
      if(L===2){/* flowers stand among the mid grass */
        for(var j=0;j<flowers.length;j++){var fo=flowers[j],sw=wind(fo.x,1.15)*fo.h*.12,tx=fo.x+sw,ty=H-fo.h;g.strokeStyle='#3f8f33';g.lineWidth=2;g.beginPath();g.moveTo(fo.x,H);g.quadraticCurveTo(fo.x+sw*.2,H-fo.h*.5,tx,ty);g.stroke();
          g.fillStyle=fo.c;for(var q=0;q<7;q++){var a=q/7*TAU+fo.ph;g.beginPath();g.ellipse(tx+cos(a)*6,ty+sin(a)*6,4.5,2.4,a,0,TAU);g.fill()}g.fillStyle=fo.c==='#ffffff'?'#f6b73c':'#c97a12';g.beginPath();g.arc(tx,ty,3.2,0,TAU);g.fill()}}
      for(var c=0;c<3;c++){g.fillStyle=ly.col[c];g.beginPath();for(var b=0;b<ly.bl.length;b++){var bl=ly.bl[b];if(bl.c!==c)continue;var sw2=wind(bl.x+bl.ph*20,ly.sp)*bl.h*.17*ly.sway,tx2=bl.x+bl.l*bl.h+sw2,ty2=H-bl.h+Math.abs(sw2)*.12;
        g.moveTo(bl.x-bl.w,H+2);g.quadraticCurveTo(bl.x-bl.w*.3+sw2*.35+bl.l*bl.h*.3,H-bl.h*.55,tx2,ty2);g.quadraticCurveTo(bl.x+bl.w*.4+sw2*.35+bl.l*bl.h*.3,H-bl.h*.55,bl.x+bl.w,H+2)}g.fill()}
      if(L===1)for(var k=0;k<leaves.length;k++)if(leaves[k].front)drawLeaf(leaves[k]);
      }
    g.globalAlpha=1}}
}};

/* =====================  6. BOKEH SHIMMER  (salons, nails, med spas, boutiques)  ===================== */
BG.bokeh={label:'Bokeh Shimmer',hint:'Salons, nail studios, med spas, boutiques',dir:1,make:function(){
  var back=null,spr=[],orbs=[],gl=[],COL=[[255,208,222],[255,226,160],[246,170,205],[255,255,255],[214,194,255],[255,216,176],[200,238,225]];
  function mkSpr(c){var s=off(128,128,1),g=s.x,gr=g.createRadialGradient(64,64,0,64,64,62);gr.addColorStop(0,'rgba('+c+',.42)');gr.addColorStop(.72,'rgba('+c+',.52)');gr.addColorStop(.9,'rgba('+c+',.82)');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.beginPath();g.arc(64,64,62,0,TAU);g.fill();return s.c}
  return{resize:function(W,H){var s=off(W,H,1),g=s.x;g.fillStyle=vgrad(g,H,[[0,'#f6c7d3'],[.5,'#e19cb7'],[1,'#a56a96']]);g.fillRect(0,0,W,H);
    var a=g.createRadialGradient(W*.2,H*.15,0,W*.2,H*.15,Math.max(W,H)*.7);a.addColorStop(0,'rgba(255,236,200,.4)');a.addColorStop(1,'rgba(255,236,200,0)');g.fillStyle=a;g.fillRect(0,0,W,H);
    var b=g.createRadialGradient(W*.85,H*.9,0,W*.85,H*.9,Math.max(W,H)*.6);b.addColorStop(0,'rgba(120,60,130,.45)');b.addColorStop(1,'rgba(120,60,130,0)');g.fillStyle=b;g.fillRect(0,0,W,H);back=s.c;
    spr=COL.map(function(c){return mkSpr(c.join(','))});orbs=[];var n=Math.round(clamp(W*H/22000,22,60)),sc=Math.min(W,H)/700+.5;
    for(var i=0;i<n;i++){var d=R();orbs.push({s:i%spr.length,r:(14+d*d*92)*Math.max(.7,sc),x:R()*W,y:R()*H,vx:rr(-5,5)*(1-d*.5),vy:-rr(4,15)*(1-d*.55),a:rr(.2,.5)*(1-d*.62),f:rr(.4,1.3),p:rr(0,TAU),wb:rr(10,40)})}
    orbs.sort(function(p,q){return q.r-p.r});gl=[];for(var j=0;j<14;j++)gl.push({x:R()*W,y:R()*H*.9,r:rr(6,14),P:rr(3.5,7),ph:rr(0,7)})},
  draw:function(g,W,H,t){g.drawImage(back,0,0,W,H);g.globalCompositeOperation='lighter';
    for(var i=0;i<orbs.length;i++){var o=orbs[i],pad=o.r*1.2,x=mod(o.x+o.vx*t+sin(t*o.f*.4+o.p)*o.wb+pad,W+pad*2)-pad,y=mod(o.y+o.vy*t+pad,H+pad*2)-pad,tw=.62+.38*sin(t*o.f+o.p);g.globalAlpha=o.a*tw;g.drawImage(spr[o.s],x-o.r,y-o.r,o.r*2,o.r*2)}
    g.globalAlpha=1;g.fillStyle='#fff7df';for(var j=0;j<gl.length;j++){var q=gl[j],u=mod(t/q.P+q.ph,1),a=Math.pow(sin(PI*u),6);if(a<.03)continue;sparkle(g,q.x,q.y,q.r*(.6+.5*a),a*.9)}
    g.globalAlpha=1;g.globalCompositeOperation='source-over'}}
}};

/* =====================  9. BUBBLES & SHINE  (cleaning, car wash, laundromat)  ===================== */
BG.bubbles={label:'Bubbles & Shine',hint:'Cleaning services, car washes, laundromats',hi:true,dir:1,make:function(){
  var back=null,bub=null,slots=[];
  function mkBub(){var S=256,s=off(S,S,1),g=s.x,c=S/2,r=S/2-6;var gr=g.createRadialGradient(c,c,r*.2,c,c,r);gr.addColorStop(0,'rgba(255,255,255,.03)');gr.addColorStop(.7,'rgba(210,240,255,.12)');gr.addColorStop(.92,'rgba(190,230,255,.38)');gr.addColorStop(1,'rgba(255,255,255,.6)');g.fillStyle=gr;g.beginPath();g.arc(c,c,r,0,TAU);g.fill();
    g.lineWidth=r*.05;g.strokeStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(c,c,r-1,0,TAU);g.stroke();
    g.lineWidth=r*.07;g.strokeStyle='rgba(255,140,220,.32)';g.beginPath();g.arc(c,c,r*.86,PI*.95,PI*1.65);g.stroke();g.strokeStyle='rgba(110,230,255,.38)';g.beginPath();g.arc(c,c,r*.86,-PI*.05,PI*.6);g.stroke();g.strokeStyle='rgba(255,240,150,.25)';g.beginPath();g.arc(c,c,r*.8,PI*.65,PI*.9);g.stroke();
    g.save();g.translate(c-r*.38,c-r*.42);g.rotate(-.7);g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(0,0,r*.22,r*.1,0,0,TAU);g.fill();g.restore();
    g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(c+r*.42,c+r*.4,r*.045,0,TAU);g.fill();
    var sh=g.createRadialGradient(c+r*.3,c+r*.35,0,c+r*.3,c+r*.35,r*.7);sh.addColorStop(0,'rgba(120,200,255,.0)');sh.addColorStop(1,'rgba(255,255,255,.12)');g.fillStyle=sh;g.beginPath();g.arc(c,c,r,0,TAU);g.fill();return s.c}
  return{resize:function(W,H){var sc=rc(),s=off(W,H,sc),g=s.x;g.fillStyle=vgrad(g,H,[[0,'#3aa3e0'],[.6,'#74ccf0'],[1,'#c6efff']]);g.fillRect(0,0,W,H);
    var a=g.createRadialGradient(W*.25,H*.1,0,W*.25,H*.1,Math.max(W,H)*.7);a.addColorStop(0,'rgba(255,255,255,.55)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,W,H);
    g.save();g.transform(1,0,-.4,1,0,0);for(var i=0;i<4;i++){var x=W*(.12+i*.26)+H*.2,w=W*.05*(1+(i%2)),gg=g.createLinearGradient(x,0,x+w,0);gg.addColorStop(0,'rgba(255,255,255,0)');gg.addColorStop(.5,'rgba(255,255,255,.1)');gg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gg;g.fillRect(x,0,w,H)}g.restore();
    back=s.c;bub=mkBub();slots=[];var n=Math.round(clamp(W*H/26000,14,34));for(var j=0;j<n;j++)slots.push({P:rr(7,15),ph:rr(0,15),sd:R()*99,k:rr(.6,1)})},
  draw:function(g,W,H,t){g.drawImage(back,0,0,W,H);var sc=Math.min(W,H)/700+.55;
    for(var i=0;i<slots.length;i++){var o=slots[i],u=(t+o.ph)/o.P,c=fl(u),f=u-c,x0=(.04+.92*hs(c*3.1+o.sd,1))*W,r=(10+Math.pow(hs(c+o.sd,2),1.6)*42)*Math.max(.75,sc)*o.k,top=H*(.12+.7*hs(c+o.sd,3)),RISE=.86,sw=hs(c,o.sd)*TAU;
      function X(e){return x0+sin(e*9+sw)*r*.9}
      function Y(e){return H+r-(H+r-top)*(1-Math.pow(1-e,1.6))}
      if(f<RISE){var e=f/RISE,wob=1+.05*sin(t*5+i);g.globalAlpha=sstep(0,.05,e);g.drawImage(bub,X(e)-r*wob,Y(e)-r/wob,r*2*wob,r*2/wob)}
      else if(f<RISE+.06){var e2=(f-RISE)/.06,xx=X(1),yy=Y(1);
        g.globalAlpha=(1-e2)*.9;g.strokeStyle='#fff';g.lineWidth=2.2*(1-e2)+.5;g.beginPath();g.arc(xx,yy,r*(1+e2*.6),0,TAU);g.stroke();
        g.fillStyle='#fff';for(var d=0;d<7;d++){var an=d/7*TAU+hs(c,d)*2,dd=r*(.9+e2*1.4);g.beginPath();g.arc(xx+cos(an)*dd,yy+sin(an)*dd,Math.max(.1,r*.09*(1-e2)),0,TAU);g.fill()}}}
    g.globalAlpha=1;
    var SP=7,ph=mod(t,SP)/1.5;if(ph<1){var pe=eio(ph),bx=-W*.25+W*1.5*pe,wide=Math.max(70,W*.1),nar=Math.max(14,W*.022);g.save();g.translate(bx,0);g.transform(1,0,-.36,1,0,0);
      var gr=g.createLinearGradient(-wide,0,wide,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.34)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(-wide,-10,wide*2,H+20);
      var g2=g.createLinearGradient(wide*.9-nar,0,wide*.9+nar,0);g2.addColorStop(0,'rgba(255,255,255,0)');g2.addColorStop(.5,'rgba(255,255,255,.6)');g2.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=g2;g.fillRect(wide*.9-nar,-10,nar*2,H+20);g.restore();
      g.fillStyle='#fff';var env=Math.sin(PI*ph);for(var k=0;k<3;k++){var sy=H*(.2+k*.28);sparkle(g,bx-.36*sy+wide*.9+(k-1)*nar*2,sy,10+7*(k%2),env)}}
    g.globalAlpha=1}}
}};

/* =====================  10. PAW PRINTS  (groomers, pet sitters, vets)  ===================== */
BG.paws={label:'Paw Prints',hint:'Groomers, pet sitters, vets',hi:true,dir:1,make:function(){
  var back=null,W0=0,H0=0,sizeK=1;
  function paw(g,x,y,sz,rot,col,al,pop){g.save();g.translate(x,y);g.rotate(rot);var k=sz*pop;g.scale(k,k);g.globalAlpha=al;g.fillStyle=col;
    g.beginPath();g.moveTo(0,-.34);g.bezierCurveTo(.5,-.34,.62,.12,.4,.34);g.bezierCurveTo(.22,.52,-.22,.52,-.4,.34);g.bezierCurveTo(-.62,.12,-.5,-.34,0,-.34);g.fill();
    var T=[[-.58,-.2,-.35,.32,.4],[-.2,-.6,-.1,.3,.42],[.2,-.6,.1,.3,.42],[.58,-.2,.35,.32,.4]];
    for(var i=0;i<4;i++){g.beginPath();g.ellipse(T[i][0]*.95,T[i][1]-.18,T[i][3]*.72,T[i][4]*.62,T[i][2]*1.2,0,TAU);g.fill()}g.restore()}
  var TR=[{dir:1,y:.26,sp:150,st:78,sz:50,col:'#7a4a30',life:5.2,off:0,amp:.07,fq:2.1},{dir:-1,y:.8,sp:135,st:74,sz:46,col:'#8a5a3a',life:5.2,off:9,amp:.06,fq:1.7},{dir:1,y:.56,sp:100,st:48,sz:30,col:'#5f6d7a',life:5,off:4,amp:.05,fq:2.6}];
  function trail(g,W,H,t,tr){var k0=sizeK,sz=tr.sz*k0,st=tr.st*k0,sp=tr.sp*k0,Lc=W+360,Td=Lc/sp,
      head=(t+tr.off)*sp/st,kmax=fl(head),kmin=kmax-Math.ceil(tr.life*sp/st)-1;
    for(var k=kmin;k<=kmax;k++){if(k<0)continue;var born=k*st/sp-tr.off,age=t-born;if(age<0||age>tr.life)continue;
      var uAll=k*st,cyc=fl(uAll/Lc),s=uAll-cyc*Lc-180,yb=H*(tr.y+(hs(cyc,tr.dir+3)-.5)*.2),ph=hs(cyc,9)*TAU,
          px=tr.dir>0?s:W-s,py=yb+sin(s/W*TAU*tr.fq*.5+ph)*H*tr.amp,
          s2=s+8,py2=yb+sin(s2/W*TAU*tr.fq*.5+ph)*H*tr.amp,hd=Math.atan2(py2-py,tr.dir*8),
          side=(k%2?1:-1)*sz*.3,nx=-Math.sin(hd),ny=Math.cos(hd);
      var rot=hd+PI/2+(tr.dir<0?0:0),pop=age<.28?.5+.7*eo(age/.28)-(age>.14?.2*(age-.14)/.14:0):1,al=(1-sstep(tr.life*.55,tr.life,age))*.62;
      paw(g,px+nx*side*tr.dir,py+ny*side*tr.dir,sz,hd+PI/2,tr.col,al,Math.min(1.1,pop))}}
  function dog(g,x,y,e,t,k){var hw=96*k,hh=76*k;g.save();g.translate(x,y+(1-e)*230*k-hh*.95);
    var gr=g.createRadialGradient(-hw*.25,-hh*.5,hw*.1,0,0,hw*1.2);gr.addColorStop(0,'#f0bd72');gr.addColorStop(1,'#d9964a');g.fillStyle=gr;g.beginPath();g.ellipse(0,0,hw,hh*1.05,0,0,TAU);g.fill();
    g.fillStyle='#f8e3bd';g.beginPath();g.ellipse(0,hh*.42,hw*.46,hh*.5,0,0,TAU);g.fill();
    g.fillStyle='rgba(255,246,222,.9)';g.beginPath();g.moveTo(-8*k,-hh*1.0);g.quadraticCurveTo(0,-hh*.45,8*k,-hh*1.0);g.quadraticCurveTo(0,-hh*.9,-8*k,-hh*1.0);g.fill();
    var fl=sin(t*3.1)*.06+Math.pow(Math.max(0,sin(t*1.1)),10)*.28;
    function ear(sg,tw){g.save();g.translate(sg*hw*.82,-hh*.62);g.rotate(sg*(.35+tw));var eg=g.createLinearGradient(0,-10*k,0,80*k);eg.addColorStop(0,'#9a5e2c');eg.addColorStop(1,'#6e3f1a');g.fillStyle=eg;g.beginPath();g.moveTo(-20*k,-6*k);g.bezierCurveTo(-44*k,24*k,-34*k,86*k,-2*k,92*k);g.bezierCurveTo(30*k,92*k,40*k,34*k,22*k,-6*k);g.bezierCurveTo(10*k,-18*k,-8*k,-18*k,-20*k,-6*k);g.fill();g.restore()}
    ear(-1,fl);ear(1,-fl*.6);
    var blink=mod(t,5.1)>4.95?.1:1;for(var s=-1;s<=1;s+=2){g.save();g.translate(s*hw*.36,-hh*.05);g.scale(1,blink);g.fillStyle='#3a2414';g.beginPath();g.ellipse(0,0,10.5*k,11.5*k,0,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-3.2*k,-4*k,3.2*k,0,TAU);g.fill();g.beginPath();g.arc(3*k,3*k,1.5*k,0,TAU);g.fill();g.restore()}
    g.fillStyle='#2a1a10';g.beginPath();g.ellipse(0,hh*.3,17*k,12*k,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(-5*k,hh*.3-4*k,5*k,2.6*k,-.2,0,TAU);g.fill();
    g.strokeStyle='#2a1a10';g.lineWidth=3*k;g.lineCap='round';g.beginPath();g.moveTo(0,hh*.3+10*k);g.lineTo(0,hh*.62);g.moveTo(-26*k,hh*.6);g.quadraticCurveTo(-12*k,hh*.8,0,hh*.62);g.quadraticCurveTo(12*k,hh*.8,26*k,hh*.6);g.stroke();
    var tg=Math.max(0,sin(t*4.2))*.5+.5;g.fillStyle='#f27d8e';g.beginPath();g.ellipse(0,hh*.82+tg*4*k,10*k,(12+tg*5)*k,0,0,TAU);g.fill();
    g.restore()}
  function cat(g,x,y,e,t,k){g.save();g.translate(x,y+(1-e)*170*k-70*k*.3);var hw=88*k,hh=70*k;
    function ear(sg,tw){g.save();g.translate(sg*hw*.62,-hh*.55);g.rotate(sg*(.32+tw));g.fillStyle='#e58a35';g.beginPath();g.moveTo(-26*k,16*k);g.quadraticCurveTo(-22*k,-46*k,0,-60*k);g.quadraticCurveTo(24*k,-44*k,28*k,16*k);g.closePath();g.fill();
      g.fillStyle='#f6b4b0';g.beginPath();g.moveTo(-14*k,12*k);g.quadraticCurveTo(-12*k,-30*k,0,-42*k);g.quadraticCurveTo(14*k,-30*k,16*k,12*k);g.closePath();g.fill();g.restore()}
    var tw=Math.max(0,sin(t*1.3))*Math.pow(Math.max(0,sin(t*.7)),8)*.22;ear(-1,0);ear(1,-tw);
    var gr=g.createRadialGradient(-hw*.3,-hh*.5,hw*.1,0,0,hw*1.2);gr.addColorStop(0,'#f2a14b');gr.addColorStop(1,'#d9772b');g.fillStyle=gr;g.beginPath();g.ellipse(0,0,hw,hh*1.05,0,0,TAU);g.fill();
    g.strokeStyle='rgba(150,70,20,.55)';g.lineCap='round';g.lineWidth=5*k;for(var i=-1;i<=1;i++){g.beginPath();g.moveTo(i*18*k,-hh*.98);g.lineTo(i*14*k,-hh*.62);g.stroke()}
    if(e>.7){var blink=mod(t,4.3)>4.15?.12:1;for(var s=-1;s<=1;s+=2){g.save();g.translate(s*hw*.4,-hh*.1);g.scale(1,blink);g.fillStyle='#fff7d6';g.beginPath();g.ellipse(0,0,14*k,13*k,0,0,TAU);g.fill();g.fillStyle='#7fbf4a';g.beginPath();g.ellipse(0,0,10*k,11*k,0,0,TAU);g.fill();g.fillStyle='#1b1b1b';g.beginPath();g.ellipse(0,0,3.4*k,9*k,0,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-3*k,-4*k,2.2*k,0,TAU);g.fill();g.restore()}
      g.fillStyle='#f08a8a';g.beginPath();g.moveTo(-6*k,hh*.3);g.lineTo(6*k,hh*.3);g.lineTo(0,hh*.42);g.closePath();g.fill()}
    g.restore()}
  return{resize:function(W,H){W0=W;H0=H;sizeK=clamp(Math.min(W,H*1.3)/900,.55,1.1);var sc=rc(),s=off(W,H,sc),g=s.x;g.fillStyle=vgrad(g,H,[[0,'#fff5e8'],[1,'#ffe1c2']]);g.fillRect(0,0,W,H);
      var a=g.createRadialGradient(W*.3,H*.2,0,W*.3,H*.2,Math.max(W,H)*.7);a.addColorStop(0,'rgba(255,255,255,.7)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,W,H);
      g.fillStyle='rgba(224,160,110,.10)';for(var i=0;i<18;i++){g.beginPath();g.arc(rr(0,W),rr(0,H),rr(30,90)*sizeK,0,TAU);g.fill()}
      var fg=g.createLinearGradient(0,H*.85,0,H);fg.addColorStop(0,'rgba(210,150,100,0)');fg.addColorStop(1,'rgba(210,150,100,.25)');g.fillStyle=fg;g.fillRect(0,H*.85,W,H*.15);back=s.c},
  draw:function(g,W,H,t){g.drawImage(back,0,0,W,H);
    for(var i=0;i<TR.length;i++)trail(g,W,H,t,TR[i]);
    var PER=13,c=fl(t/PER),ph=mod(t,PER)/PER,e=eio(ph/.12)*(1-eio((ph-.5)/.1));
    if(ph<.6&&e>0){var x=W*(.12+.76*hs(c,4)),k=sizeK*1.05;g.globalAlpha=1;if(c%2===0)dog(g,x,H,e,t,k);else cat(g,x,H,e,t,k)}
    g.globalAlpha=1}}
}};
})();
