// Tous les calculs d'éclairage se font dans le repère de l'astre : rayon équatorial = 1, pôle nord = +Y.
export const BRUIT = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+3.1;a*=.5;}return s;}`;

export const SURF_V = `uniform vec3 uAx;varying vec3 vP;varying vec2 vUv;
void main(){vP=position*uAx;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const SURF_F = `
uniform vec3 uAx,uCam,uSun,uTeinte,uAtC,uAtS;uniform float uAtK,uNk,uLit,uRoche,uGaz,uDet,uBos;uniform vec2 uTex;
uniform sampler2D tMap,tNor,tFx,tRing,tSol,tNua;uniform vec3 uRing;uniform vec4 uOcc[4];
varying vec3 vP;varying vec2 vUv;
// Agrandissement bicubique (Catmull-Rom) : pas de carrés visibles quand on s'approche
vec3 fin(sampler2D t,vec2 uv,vec2 sz){
 vec2 p=uv*sz,c=floor(p-.5)+.5,f=p-c;
 vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;
 vec2 a=(c-1.)/sz,b=(c+w2/w)/sz,d=(c+2.)/sz;
 vec4 o=vec4(textureLod(t,vec2(b.x,a.y),0.).rgb,1.)*(w.x*w0.y)+vec4(textureLod(t,vec2(a.x,b.y),0.).rgb,1.)*(w0.x*w.y)+vec4(textureLod(t,b,0.).rgb,1.)*(w.x*w.y)
 +vec4(textureLod(t,vec2(d.x,b.y),0.).rgb,1.)*(w3.x*w.y)+vec4(textureLod(t,vec2(b.x,d.y),0.).rgb,1.)*(w.x*w3.y);
 return max(o.rgb/o.a,0.);}
// Grain de surface sur trois plans : xyz = pente, w = teinte
vec4 sol(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;
 vec3 a=texture2D(tSol,p.zy).rgb*2.-1.,b=texture2D(tSol,p.xz+.37).rgb*2.-1.,c=texture2D(tSol,p.xy+.71).rgb*2.-1.;
 return vec4(vec3(0.,a.g,a.r)*w.x+vec3(b.r,0.,b.g)*w.y+vec3(c.r,c.g,0.)*w.z,a.b*w.x+b.b*w.y+c.b*w.z);}
void main(){
 vec3 N0=normalize(vP/(uAx*uAx)),V=normalize(uCam-vP),L=uSun;
 vec3 T=normalize(vec3(N0.z,1e-5,-N0.x)),B=cross(N0,T),N=N0;
 vec2 dv=fwidth(vUv)*uTex;float mg=max(dv.x*max(.15,sqrt(1.-N0.y*N0.y)),dv.y);
 float gros=1.-smoothstep(.65,1.05,mg);
 vec3 col=texture2D(tMap,vUv).rgb,nt=texture2D(tNor,vUv).xyz;
 if(gros>0.){col=mix(col,fin(tMap,vUv,uTex),gros);nt=mix(nt,fin(tNor,vUv,vec2(textureSize(tNor,0))),gros);}
 nt=nt*2.-1.;
 if(uBos>0.){ // relief déduit des ombres de la photo, quand aucune altimétrie n'existe
  vec2 e=vec2(max(1.,mg*.8))/uTex;const vec3 l=vec3(.3,.59,.11);
  float gx=dot(texture2D(tMap,vUv+vec2(e.x,0.)).rgb-texture2D(tMap,vUv-vec2(e.x,0.)).rgb,l),gy=dot(texture2D(tMap,vUv+vec2(0.,e.y)).rgb-texture2D(tMap,vUv-vec2(0.,e.y)).rgb,l);
  nt.xy-=clamp(vec2(gx,gy)*uBos*5.,-.7,.7);}
 col*=uTeinte;
 float d0=dot(N0,L);
 // Finesse à l'échelle de l'écran, indépendante de la définition de la carte
 float pas=length(fwidth(vP)),k1=smoothstep(.0042,.0011,pas)*uDet,k2=smoothstep(.0012,.0003,pas)*uDet;
 N=normalize(T*nt.x*uNk+B*nt.y*uNk+N0*max(nt.z,.2));
#ifndef TERRE
 if(uGaz<.5&&k1>.01){vec4 g=sol(vP*4.6,N0)*k1;if(k2>.01)g+=sol(vP*19.+.3,N0)*k2*.8;col*=max(.3,1.+g.w*.34);N=normalize(N+g.xyz*.42);}
 if(uGaz>.5){float kg=smoothstep(.006,.0012,pas)*(1.-smoothstep(.75,.95,abs(N0.y)))*uDet;if(kg>.01){float y0=dot(col,vec3(.4));
  float t=texture2D(tNua,vUv*vec2(17.,44.)+y0*.35).r*.6+texture2D(tNua,vUv*vec2(53.,120.)+y0*.6).r*.4;col*=1.+(t-.5)*.17*kg;}}
#endif
 float nl=max(dot(N,L),0.)*smoothstep(-.03,.08,d0),nv=max(dot(N0,V),0.);
 float ls=1.65*nl/(nl+nv+.12);
 float lam=mix(nl,ls,uRoche*.55);
 lam*=mix(1.,.35+.65*pow(nv,.45),uGaz);
 float vis=uLit;
 if(uRing.x>0.&&abs(L.y)>1e-4){float t=-vP.y/L.y;if(t>0.){float r=length((vP+L*t).xz),u=(r-uRing.x)/(uRing.y-uRing.x);
  if(u>0.&&u<1.)vis*=1.-min(1.,texture2D(tRing,vec2(u,.5)).a*uRing.z)*.86;}}
 for(int i=0;i<4;i++){if(uOcc[i].w<=0.)continue;vec3 c=uOcc[i].xyz-vP;float d=dot(c,L);if(d>0.){float pr=length(c-L*d);vis*=smoothstep(uOcc[i].w*.62,uOcc[i].w*1.12,pr);}}
 vec3 o;
#ifdef TERRE
 vec2 fs=vec2(textureSize(tFx,0));vec3 fx=texture2D(tFx,vUv).rgb;if(gros>0.)fx=mix(fx,min(fin(tFx,vUv,fs),1.),gros);
 vec2 dec=vec2(dot(L,T),dot(L,B))*vec2(.0014,.0028);
 float omb=texture2D(tFx,vUv+dec).g;
 // Volutes fines dans les nuages, seulement de près
 float kn=smoothstep(.0045,.0009,pas)*(1.-smoothstep(.86,.97,abs(N0.y)));
 if(kn>.01){vec2 q=vUv*vec2(34.,17.);float t=texture2D(tNua,q+fx.g*.12).r*.62+texture2D(tNua,q*3.3+.2).r*.38,t2=texture2D(tNua,q+dec*34.+fx.g*.12).r*.62+.19;
  float bord=fx.g*(1.-fx.g)*4.;fx.g=clamp(fx.g+(t-.5)*bord*1.25*kn,0.,1.);omb=clamp(omb+(t2-.5)*bord*1.25*kn,0.,1.);}
 float nua=smoothstep(.03,.95,fx.g),eau=smoothstep(.45,.9,fx.b);
 vec4 g=vec4(0.);if(k1>.01&&eau<.99){g=sol(vP*7.,N0)*k1*(1.-eau);col*=max(.4,1.+g.w*.22);}
 col=mix(col,col*vec3(.55,.8,1.12)+vec3(.0,.003,.011),eau);
 vec3 H=normalize(L+V);float nh=max(dot(N0,H),0.),sp=pow(nh,700.)*.34+pow(nh,110.)*.13+pow(nh,22.)*.022;
 sp*=eau*(1.-nua)*smoothstep(0.,.2,d0);
 vec3 jour=col*lam*(1.-.62*omb)+vec3(1.,.86,.66)*sp;
 float rel=clamp(1.+(fx.g-omb)*2.4,.5,1.4);
 float nn=max(d0,0.);
 vec3 cn=mix(vec3(1.,.66,.44),vec3(1.),smoothstep(0.,.2,d0))*pow(nn,.8)*rel*.92;
 o=mix(jour,cn,nua*.95)*vis;
 float nuit=smoothstep(.06,-.12,d0);
 o+=vec3(1.,.66,.31)*pow(max(fx.r-.05,0.),1.6)*2.6*nuit*(1.-nua*.8);
 o+=vec3(.012,.02,.04)*(nua*.5+.12)*nuit;
#else
 o=col*lam*vis+col*.0035;
#endif
 float jr=smoothstep(-.12,.35,d0);
 vec3 ac=mix(uAtS,uAtC,smoothstep(-.02,.32,d0));
 float f=pow(1.-nv,3.2)*uAtK;
 o=mix(o,ac*jr*vis*1.05,clamp(f*.66+uAtK*.012*jr,0.,.92));
 gl_FragColor=vec4(o*1.35,1.);
}`;

export const ATM_F = `
uniform vec3 uAx,uCam,uSun,uAtC,uAtS;uniform float uAtK,uH,uExt,uLit;varying vec3 vP;varying vec2 vUv;
void main(){
 vec3 o=uCam/uAx,d=normalize(vP*uExt/uAx-o);float b=-dot(o,d);vec3 p=o+d*b;float a=length(p)-1.;
 float dens=exp(-max(a,0.)/uH)*(1.-smoothstep(.55,1.,a/(uExt-1.)));
 float nd=dot(normalize(p),uSun),av=pow(max(dot(d,uSun),0.),6.);
 float jr=smoothstep(-.28-.3*av,.3,nd);
 vec3 c=mix(uAtS,uAtC,smoothstep(-.16,.26,nd));
 gl_FragColor=vec4(c*dens*jr*uAtK*uLit*(.95+av*1.6),1.);
}`;

export const RING_V = `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const RING_F = `
uniform vec3 uAx,uCam,uSun,uRing;uniform sampler2D tRing;varying vec3 vP;${BRUIT}
void main(){
 float r=length(vP.xz),u=(r-uRing.x)/(uRing.y-uRing.x);if(u<0.||u>1.)discard;
 vec4 t=texture2D(tRing,vec2(u,.5));float a=min(1.,t.a*uRing.z);
 float pr=smoothstep(4.5,1.5,length(uCam-vP));
 float g=vn(vec3(r*900.,0.,0.))*.6+vn(vec3(r*2600.,3.,0.))*.4;a*=1.-pr*.28*(1.-g);
 vec3 V=normalize(uCam-vP);float cote=sign(uSun.y)*sign(V.y);
 float av=pow(max(dot(-V,uSun),0.),5.);
 float lum=cote>0.?.95+.35*pow(max(dot(V,uSun),0.),4.):(1.-a)*.75*(.35+av*2.2)+.03;
 vec3 o=vP/uAx,d=normalize(uSun/uAx);float b=dot(o,d);
 float omb=b<0.?smoothstep(.975,1.02,sqrt(max(dot(o,o)-b*b,0.))):1.;
 vec3 c=pow(t.rgb,vec3(1.5))*vec3(1.12,1.,.86)*lum*(omb*.985+.015)*1.25;
 gl_FragColor=vec4(c,a);
}`;

export const SOL_F = `
uniform vec3 uCam;uniform float uT;uniform sampler2D tMap;varying vec3 vP;varying vec2 vUv;${BRUIT}
void main(){
 vec3 N=normalize(vP),V=normalize(uCam-vP);float mu=max(dot(N,V),0.);
 float pas=length(fwidth(vP));vec3 q=N*5.+vec3(0.,uT*.012,0.);float w=fbm(q+fbm(q*1.7+uT*.02)*1.8);
 vec3 dq=vec3(fbm(N*24.+uT*.05),fbm(N*24.+9.-uT*.05),fbm(N*24.+21.))-.5;
 float g1=vn(N*95.+dq*9.+uT*.10),g2=vn(N*230.+dq*20.-uT*.16),g3=vn(N*560.+dq*34.+uT*.22);
 float gr=g1*.45+g2*.33*smoothstep(.012,.004,pas)+g3*.3*smoothstep(.005,.0015,pas)+.22*(1.-smoothstep(.0015,.012,pas));
 float t=dot(texture2D(tMap,vUv+(dq.xy)*.0035).rgb,vec3(.22,.62,.16));
 float e=clamp(.06+pow(t,1.25)*1.25+(w-.47)*.42+(gr-.5)*.55,0.,1.5);
 vec3 c=mix(vec3(.30,.028,.001),vec3(.95,.23,.018),smoothstep(.0,.42,e));c=mix(c,vec3(1.,.55,.13),smoothstep(.3,.78,e));c=mix(c,vec3(1.15,.9,.55),smoothstep(.75,1.35,e));
 float bord=.26+.74*pow(mu,.62);
 gl_FragColor=vec4(c*bord*1.45+vec3(1.,.28,.04)*pow(1.-mu,4.)*.7,1.);
}`;

// Panneau face caméra centré sur le Soleil
export const HALO_V = `uniform float uS;varying vec2 vQ;void main(){vQ=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*uS;gl_Position=projectionMatrix*m;}`;
export const HALO_F = `uniform float uR,uT,uK,uE;varying vec2 vQ;${BRUIT}
void main(){
 float d=length(vQ),r=d/uR;if(d>1.)discard;vec2 a=vQ/max(d,1e-4);
 float ray=fbm(vec3(a*3.2,uT*.02+r*.12))*.75+fbm(vec3(a*9.,uT*.03-r*.2))*.45;
 float cor=pow(max(r,1.),-2.6)*(.25+ray*1.25);
 float fin=smoothstep(1.,.35,d);
 vec3 c=mix(vec3(1.,.5,.17),vec3(1.,.8,.55),clamp(2.-r,0.,1.))*cor*uK*fin;
 float g=exp(-d*13.)*.4+exp(-d*30.)*1.6;
 float st=pow(max(0.,1.-abs(vQ.y)*46.),3.)*exp(-abs(vQ.x)*6.)*.3;
 c+=vec3(1.,.86,.66)*(g+st)*uE*fin;
 gl_FragColor=vec4(c,1.);
}`;

export const LIG_V = `attribute float t;varying float vT;varying vec3 vM;void main(){vT=t;vec4 m=modelViewMatrix*vec4(position,1.);vM=m.xyz;gl_Position=projectionMatrix*m;}`;
export const LIG_F = `uniform vec3 uC,uP;uniform float uT,uR,uA;varying float vT;varying vec3 vM;
void main(){float f=1.-fract(uT-vT);float a=.13+.62*pow(f,4.);float d=length(vM-uP);
 a*=smoothstep(uR*1.6,uR*9.,d)*uA;gl_FragColor=vec4(uC*a,1.);}`;

export const CEI_V = `attribute vec4 q;uniform float uE,uJ,uPx,uH;varying float vA;
void main(){float n=6.2831853/(365.25*pow(q.x,1.5));float th=q.y+n*uJ;
 float r=exp(mix(log(62.)+.6*log(q.x),log(23481.)+log(q.x),uE));
 float y=sin(th*1.0+q.y*7.)*q.z;vec3 p=vec3(cos(th),y,-sin(th))*r;
 vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
 float s=q.w*uH/max(-m.z,1e-3)*mix(1.,40.,uE);gl_PointSize=clamp(s,1.,3.2)*uPx;vA=clamp(s,.0,1.)*(.55+.45*fract(q.y*91.));}`;
export const CEI_F = `uniform vec3 uC;varying float vA;void main(){vec2 k=gl_PointCoord*2.-1.;float d=dot(k,k);if(d>1.)discard;gl_FragColor=vec4(uC*vA*(1.-d*.7),1.);}`;

// Ciel calculé, sans image : étoiles du catalogue, dessinées comme des points nets avec un léger halo pour les plus brillantes
export const ETO_V = `attribute float mag;attribute vec3 col;uniform float uPx;varying vec3 vC;varying float vH;
void main(){vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*10.,1.);p.z=p.w*.999999;gl_Position=p;
 float b=clamp((2.6-mag)/4.,0.,1.);vH=b;gl_PointSize=(mix(2.6,3.6,clamp((5.6-mag)/3.,0.,1.))+b*22.)*uPx;
 vC=col*min(pow(10.,-.26*(mag-3.6)),3.2)*.8;}`;
export const ETO_F = `uniform float uPx;varying vec3 vC;varying float vH;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);if(d>1.)discard;
 float t=(3.6+vH*22.)*.5,r=d*t,c=exp(-r*r*(vH>0.?.85:1.5)),h=vH*(.085*exp(-r*.42)+.05*exp(-r*.95))*(1.-smoothstep(.6,1.,d));
 gl_FragColor=vec4(vC*(c+h),1.);}`;
// Lueurs : bande diffuse de la Voie lactée et quelques nébuleuses, calculées une seule fois dans un cube
export const LUEUR_V = `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}`;
export const LUEUR_F = `uniform mat3 uG;uniform vec3 uN[5];uniform vec4 uK[5];varying vec3 vD;${BRUIT}
void main(){vec3 d=normalize(vD),g=d*uG;float b=asin(clamp(g.z,-1.,1.)),c=g.x*.5+.5;
 vec3 q=g*2.3;float w=fbm(q+3.),n=fbm(q*1.9+w*1.7),f=fbm(q*4.6+n*2.2);
 float l=mix(.13,.24,c*c)*(.75+w*.7),bande=exp(-pow((b+(w-.5)*.12)/l,2.));
 float pous=smoothstep(.42,.72,fbm(vec3(g.xy*4.2,g.z*11.)+n))*exp(-pow(b/.11,2.));
 float i=bande*(.25+.95*n)*(.45+f*.9)*mix(.42,1.,c*c)*(1.-pous*.72);
 vec3 o=mix(vec3(.36,.5,.86),vec3(1.,.8,.58),smoothstep(.45,1.,c)*smoothstep(.25,.75,bande))*i*.085;
 o+=vec3(.25,.36,.7)*pow(n,3.)*.02;
 for(int k=0;k<5;k++){float a=1.-dot(d,uN[k]);o+=uK[k].rgb*exp(-a/uK[k].w)*smoothstep(.3,.78,fbm(d*13.+n*2.4)*.75+f*.35)*1.15;}
 gl_FragColor=vec4(o,1.);}`;
export const CIEL_V = `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*10.,1.);p.z=p.w*.9999995;gl_Position=p;}`;
export const CIEL_F = `uniform samplerCube tC;varying vec3 vD;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=textureCube(tC,normalize(vD)).rgb;float n=h2(gl_FragCoord.xy)+h2(gl_FragCoord.xy+57.)-1.;
 gl_FragColor=vec4(max(c+n*(.0007+c*.05),0.),1.);}`;
