// Escena 3D (three.js): árbol personalizable, regalos y vista previa con animación de apertura
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
import {COLORS,RIBS,describe,shade,fullStyle,SKIES,TREE_COLORS,ORN_COLORS,LIGHT_COLORS,GARLAND_COLORS,TOP_LIGHT} from "./common.js";

const probe=document.createElement("canvas");
export const ok=!!(probe.getContext("webgl2")||probe.getContext("webgl"));
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

function rng(seed){let s=0;for(const c of String(seed))s=(s*31+c.charCodeAt(0))>>>0;s=s||1;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)}
const col=h=>new THREE.Color(h);

// ---------- regalos ----------
const MAT=new Map();
function dotsTex(hex){
  const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");
  x.fillStyle=hex;x.fillRect(0,0,128,128);x.fillStyle=shade(hex,.7);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.beginPath();x.arc(16+i*32+(j%2)*16,16+j*32,6,0,7);x.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t;
}
function giftMat(mat,c){
  const k=mat+c;if(MAT.has(k))return MAT.get(k);
  const hex=COLORS[c]?.[1]||"#b3261e",color=col(hex);let m;
  if(mat==="terciopelo")m=new THREE.MeshPhysicalMaterial({color,roughness:.95,sheen:1,sheenRoughness:.5,sheenColor:col(shade(hex,.4))});
  else if(mat==="ceramica")m=new THREE.MeshPhysicalMaterial({color,roughness:.25,clearcoat:1,clearcoatRoughness:.05});
  else if(mat==="laton")m=new THREE.MeshStandardMaterial({color:col(shade(hex,.15)),metalness:1,roughness:.22});
  else if(mat==="holografico")m=new THREE.MeshPhysicalMaterial({color:col(shade(hex,.35)),metalness:.55,roughness:.12,iridescence:1,iridescenceIOR:1.7,iridescenceThicknessRange:[150,900]});
  else if(mat==="estampado")m=new THREE.MeshStandardMaterial({map:dotsTex(hex),roughness:.75});
  else m=new THREE.MeshPhysicalMaterial({color,roughness:.04,transmission:.92,thickness:.6,ior:1.5,transparent:true});
  MAT.set(k,m);return m;
}
function ribMat(r){const k="rib"+r;if(!MAT.has(k))MAT.set(k,new THREE.MeshStandardMaterial({color:col(RIBS[r]?.[1]||"#d8b04a"),metalness:.35,roughness:.3}));return MAT.get(k)}

export function makeGift(g,w){
  const grp=new THREE.Group(),m=giftMat(g.mat,g.color),rm=ribMat(g.ribbon),lid=new THREE.Group(),bow=new THREE.Group();
  const [sx,sy,sz]=({cubo:[1,1,1],alta:[.8,1.45,.8],plana:[1.35,.5,1],sombrerera:[1,.85,1]}[g.shape]||[1,1,1]).map(v=>v*w);
  const round=g.shape==="sombrerera",bodyH=sy*.8,lidH=sy*.22,rw=w*.13;
  const add=(parent,geo,mat,y)=>{const o=new THREE.Mesh(geo,mat);o.position.y=y;o.castShadow=o.receiveShadow=true;parent.add(o);return o};
  add(grp,round?new THREE.CylinderGeometry(sx/2,sx/2,bodyH,40):new THREE.BoxGeometry(sx,bodyH,sz),m,bodyH/2);
  add(grp,new THREE.BoxGeometry(sx*1.02+.002,bodyH,rw),rm,bodyH/2);add(grp,new THREE.BoxGeometry(rw,bodyH,sz*1.02+.002),rm,bodyH/2);
  // tapa con su cinta y el lazo (se mueven juntos al abrir)
  lid.position.y=sy-lidH;grp.add(lid);
  add(lid,round?new THREE.CylinderGeometry(sx/2*1.06,sx/2*1.06,lidH,40):new THREE.BoxGeometry(sx*1.06,lidH,sz*1.06),m,lidH/2);
  add(lid,new THREE.BoxGeometry(sx*1.08,lidH*1.02,rw),rm,lidH/2);add(lid,new THREE.BoxGeometry(rw,lidH*1.02,sz*1.08),rm,lidH/2);
  bow.position.y=lidH;lid.add(bow);
  const loop=new THREE.TorusGeometry(w*.17,w*.05,10,28);
  for(const s of[-1,1]){const o=add(bow,loop,rm,w*.13);o.position.x=s*w*.16;o.rotation.set(0,s*.35,s*-.55);o.scale.set(1.25,1,1)}
  add(bow,new THREE.SphereGeometry(w*.075,16,12),rm,w*.03);
  grp.userData={id:g.id,lid,bow,lidY:lid.position.y};
  return grp;
}

// ---------- utilidades de escena ----------
function makeRenderer(){
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true});
  r.setPixelRatio(Math.min(devicePixelRatio,2));r.toneMapping=THREE.ACESFilmicToneMapping;r.outputColorSpace=THREE.SRGBColorSpace;return r;
}
function envFor(renderer,scene){const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.55}
function groundTex(kind){
  const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");
  if(kind==="madera"){
    x.save();x.beginPath();x.arc(256,256,256,0,7);x.clip();
    for(let i=0;i<16;i++){x.fillStyle=i%2?"#8a5a34":"#7a4c2a";x.fillRect(0,i*32,512,32);x.fillStyle="rgba(0,0,0,.18)";x.fillRect(0,i*32,512,2);
      for(let j=0;j<3;j++){x.fillStyle="rgba(0,0,0,.12)";x.fillRect(((i*137+j*173)%512),i*32,2,32)}}
    x.restore();
  }else if(kind==="alfombra"){
    x.fillStyle="#8e1f24";x.beginPath();x.arc(256,256,150,0,7);x.fill();
    x.strokeStyle="#e2b43c";x.lineWidth=8;x.beginPath();x.arc(256,256,140,0,7);x.stroke();
    x.lineWidth=3;x.beginPath();x.arc(256,256,118,0,7);x.stroke();
    for(let i=0;i<24;i++){const a=i/24*Math.PI*2;x.fillStyle="#e2b43c";x.beginPath();x.arc(256+Math.cos(a)*129,256+Math.sin(a)*129,3.5,0,7);x.fill()}
  }
  // borde que se desvanece (nieve: todo es nieve con borde suave)
  const fade=x.createRadialGradient(256,256,0,256,256,256);
  if(kind==="nieve"){fade.addColorStop(0,"rgba(240,245,241,1)");fade.addColorStop(.55,"rgba(232,239,234,.95)");fade.addColorStop(1,"rgba(232,239,234,0)");x.fillStyle=fade;x.fillRect(0,0,512,512)}
  else if(kind==="madera"){x.globalCompositeOperation="destination-in";fade.addColorStop(0,"#000");fade.addColorStop(.6,"#000");fade.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=fade;x.fillRect(0,0,512,512)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function topper(kind){
  const g=new THREE.Group(),glow=col(TOP_LIGHT[kind]||"#ffd27a");
  const shapeGeo=(sh,d=.12)=>{const geo=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:2});geo.center();return geo};
  if(kind==="corazon"){
    const s=new THREE.Shape();s.moveTo(0,-.42);s.bezierCurveTo(-.55,-.05,-.5,.38,-.22,.38);s.bezierCurveTo(-.08,.38,0,.27,0,.18);s.bezierCurveTo(0,.27,.08,.38,.22,.38);s.bezierCurveTo(.5,.38,.55,-.05,0,-.42);
    g.add(new THREE.Mesh(shapeGeo(s),new THREE.MeshStandardMaterial({color:0xe0446f,emissive:0xff4f82,emissiveIntensity:.9,metalness:.3,roughness:.3})));
  }else if(kind==="copo"){
    const m=new THREE.MeshStandardMaterial({color:0xf2f8ff,emissive:0xbfe0ff,emissiveIntensity:1.1,metalness:.2,roughness:.25});
    for(let i=0;i<6;i++){const arm=new THREE.Group();arm.rotation.z=i*Math.PI/3;
      const a=new THREE.Mesh(new THREE.BoxGeometry(.06,.52,.05),m);a.position.y=.26;arm.add(a);
      for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.16,.04),m);b.position.set(s*.06,.34,0);b.rotation.z=-s*.7;arm.add(b)}
      g.add(arm)}
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.06,6).rotateX(Math.PI/2),m));
  }else if(kind==="lazo"){
    const m=new THREE.MeshStandardMaterial({color:0xc0392b,emissive:0x5a0f0a,emissiveIntensity:.4,metalness:.3,roughness:.3});
    const loop=new THREE.TorusGeometry(.2,.065,12,30);
    for(const s of[-1,1]){const o=new THREE.Mesh(loop,m);o.position.x=s*.2;o.scale.set(1.3,1,1);o.rotation.z=s*-.25;g.add(o);
      const tail=new THREE.Mesh(new THREE.BoxGeometry(.1,.45,.03),m);tail.position.set(s*.12,-.28,0);tail.rotation.z=s*.35;g.add(tail)}
    g.add(new THREE.Mesh(new THREE.SphereGeometry(.09,16,12),m));
  }else{
    const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.2:.48;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
    g.add(new THREE.Mesh(shapeGeo(s),new THREE.MeshStandardMaterial({color:0xf2b84b,emissive:0xffb627,emissiveIntensity:1.6,metalness:.6,roughness:.3})));
  }
  g.userData.glow=glow;return g;
}

// ---------- escena principal ----------
export function createScene(container,{onPick=()=>{},style,distance=10.8}={}){
  const renderer=makeRenderer();renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  container.replaceChildren(renderer.domElement);
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x0f241b,16,34);envFor(renderer,scene);
  const cam=new THREE.PerspectiveCamera(38,1,.1,100);cam.position.set(0,3.9*distance/10.8,distance);
  const ctr=new OrbitControls(cam,renderer.domElement);
  Object.assign(ctr,{enableDamping:true,enablePan:false,minDistance:6,maxDistance:17,minPolarAngle:.55,maxPolarAngle:1.48,autoRotate:!reduce,autoRotateSpeed:.55});
  ctr.target.set(0,2.2,0);
  const hemi=new THREE.HemisphereLight(0xfff4e0,0x1d3b2f,.7);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff0d8,1.7);sun.position.set(5,10,7);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:30});sun.shadow.bias=-.0005;scene.add(sun);

  let deco=new THREE.Group(),bulbMats=[],topObj=null,topLight=null,snow=null,festive=false,cur=null;
  scene.add(deco);
  const disposeTree=o=>o.traverse(n=>{n.geometry?.dispose();if(n.material&&!n.material.userData.keep){n.material.map?.dispose();n.material.dispose()}});
  const rAt=y=>Math.max(.12,2.45*(1-(y-1)/4.75));

  function build(st){
    scene.remove(deco);disposeTree(deco);deco=new THREE.Group();scene.add(deco);bulbMats=[];
    const R=rng("arbol"),sky=SKIES[st.sky];
    scene.fog.color.setHex(sky.fog);
    hemi.intensity=st.sky==="dia"?1.05:.7;sun.intensity=st.sky==="dia"?2.1:1.7;
    // suelo
    const ground=new THREE.Mesh(new THREE.CircleGeometry(9,72),new THREE.MeshStandardMaterial({map:groundTex(st.ground),transparent:true,roughness:st.ground==="madera"?.6:.95,depthWrite:false}));
    ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;deco.add(ground);
    if(st.ground==="alfombra"){const snowRing=new THREE.Mesh(new THREE.CircleGeometry(9,72),new THREE.MeshStandardMaterial({map:groundTex("nieve"),transparent:true,depthWrite:false,roughness:.95}));snowRing.rotation.x=-Math.PI/2;snowRing.position.y=-.01;snowRing.receiveShadow=true;deco.add(snowRing);ground.position.y=.005}
    // tronco
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,1.1,14),new THREE.MeshStandardMaterial({color:0x6b4226,roughness:.9}));
    trunk.position.y=.55;trunk.castShadow=true;deco.add(trunk);
    // copa: caras con color propio (más vida) y nieve arriba si toca
    const base=col(TREE_COLORS[st.tree]),white=col("#f4f8f6"),gold=st.tree==="dorado";
    const treeMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:gold?.4:.85,metalness:gold?.55:0,flatShading:true,side:THREE.DoubleSide});
    for(let i=0;i<6;i++){
      const r=2.55-i*.39,h=1.55;let geo=new THREE.ConeGeometry(r,h,28,3,true);const p=geo.attributes.position;
      for(let v=0;v<p.count;v++){const y=p.getY(v);if(y<h/2-.01){const k=1+(R()-.5)*.16;p.setX(v,p.getX(v)*k);p.setZ(v,p.getZ(v)*k);p.setY(v,y+(R()-.5)*.12)}}
      geo=geo.toNonIndexed();geo.computeVertexNormals();
      const pos=geo.attributes.position,nor=geo.attributes.normal,cols=new Float32Array(pos.count*3),c=new THREE.Color();
      for(let f=0;f<pos.count;f+=3){
        const fy=(pos.getY(f)+pos.getY(f+1)+pos.getY(f+2))/3;
        c.copy(base).offsetHSL((R()-.5)*.03,(R()-.5)*.08,(R()-.5)*.07+(i*.012));
        // nieve en las puntas de las ramas (parte baja de cada piso) y algo arriba
        if(st.tree==="nevado"&&((fy<-h*.2&&R()<.38)||(fy>h*.3&&R()<.12)))c.lerp(white,.75);
        for(let k=0;k<3;k++)c.toArray(cols,(f+k)*3);
      }
      geo.setAttribute("color",new THREE.BufferAttribute(cols,3));
      const cone=new THREE.Mesh(geo,treeMat);cone.position.y=1.15+i*.72;cone.castShadow=cone.receiveShadow=true;deco.add(cone);
    }
    // punta
    topObj=topper(st.top);topObj.position.y=5.95;deco.add(topObj);
    topLight=new THREE.PointLight(topObj.userData.glow,8,9,1.6);topLight.position.y=5.9;deco.add(topLight);
    // guirnalda
    if(st.garland!=="ninguna"){
      const [gc,met,rough]=GARLAND_COLORS[st.garland],pts=[];
      for(let i=0;i<=240;i++){const t=i/240,y=1.25+t*4.2,a=t*Math.PI*2*4.2;pts.push(new THREE.Vector3(Math.cos(a)*(rAt(y)+.06),y,Math.sin(a)*(rAt(y)+.06)))}
      deco.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),480,.028,6),new THREE.MeshStandardMaterial({color:col(gc),metalness:met,roughness:rough})));
    }
    // bolas
    const oc=ORN_COLORS[st.orn],ballGeo=new THREE.SphereGeometry(1,20,14),ballMats=oc.map(h=>new THREE.MeshStandardMaterial({color:col(h),metalness:.85,roughness:.18}));
    for(let i=0;i<30;i++){
      const y=1.3+R()*4,a=R()*Math.PI*2,r=rAt(y)*.97,s=.09+R()*.07;
      const o=new THREE.Mesh(ballGeo,ballMats[i%ballMats.length]);o.scale.setScalar(s);o.position.set(Math.cos(a)*r,y-.05,Math.sin(a)*r);o.castShadow=true;deco.add(o);
    }
    // luces
    const lc=LIGHT_COLORS[st.lights];
    if(lc.length){
      bulbMats=[0,1,2].flatMap(j=>lc.map(h=>new THREE.MeshStandardMaterial({color:col(shade(h,.5)),emissive:col(h),emissiveIntensity:2})));
      const bg=new THREE.SphereGeometry(.045,10,8);
      for(let i=0;i<90;i++){const t=i/90,y=1.2+t*4.3,a=t*Math.PI*2*7+R()*.4,r=rAt(y)+.02;const b=new THREE.Mesh(bg,bulbMats[i%bulbMats.length]);b.position.set(Math.cos(a)*r,y,Math.sin(a)*r);deco.add(b)}
    }
    // nieve cayendo
    if(snow){scene.remove(snow);snow.geometry.dispose();snow=null}
    if(st.snow==="si"&&!reduce){
      const n=700,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*18;pos[i*3+1]=Math.random()*12;pos[i*3+2]=(Math.random()-.5)*18}
      const sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.BufferAttribute(pos,3));
      snow=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:.06,transparent:true,opacity:st.sky==="dia"?.95:.85,depthWrite:false}));scene.add(snow);
    }
  }

  // regalos bajo el árbol
  const giftsG=new THREE.Group();scene.add(giftsG);
  const SLOT=[];[[2.05,8,.72],[3.05,11,.62],[4,15,.54],[4.9,18,.46]].forEach(([r,n,w],k)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2+k*.5;SLOT.push([Math.cos(a)*r,Math.sin(a)*r,w])}});
  function setGifts(list){
    for(const c of[...giftsG.children]){giftsG.remove(c);c.traverse(o=>o.geometry?.dispose())}
    list.slice(0,SLOT.length).forEach((g,i)=>{
      const [x,z,w]=SLOT[i],r=rng(g.id),o=makeGift(g,w*(.9+r()*.25));
      o.position.set(x+(r()-.5)*.25,0,z+(r()-.5)*.25);o.rotation.y=r()*Math.PI*2;giftsG.add(o);
    });
  }
  // tocar regalos
  const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),el=renderer.domElement;let down=null,hover=null,resume=null;
  const hit=e=>{const b=el.getBoundingClientRect();ptr.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(ptr,cam);
    let o=ray.intersectObjects(giftsG.children,true)[0]?.object;while(o&&!o.userData.id)o=o.parent;return o||null};
  el.addEventListener("pointerdown",e=>{down=[e.clientX,e.clientY];ctr.autoRotate=false;clearTimeout(resume)});
  el.addEventListener("pointerup",e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<6){const o=hit(e);if(o)onPick(o.userData.id)}down=null;if(!reduce)resume=setTimeout(()=>ctr.autoRotate=true,4000)});
  el.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;const o=hit(e);if(o!==hover){if(hover)hover.position.y=0;hover=o;if(o)o.position.y=.12;el.style.cursor=o?"pointer":"grab"}});
  const ro=new ResizeObserver(()=>{const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<500?44:36;cam.updateProjectionMatrix()});ro.observe(container);

  const clock=new THREE.Clock();
  renderer.setAnimationLoop(()=>{
    const t=clock.getElapsedTime(),boost=festive?1.8:1;
    bulbMats.forEach((m,i)=>m.emissiveIntensity=(reduce?1.8:1.2+Math.sin(t*2.2+i*2.1)*.9)*boost);
    if(topObj){if(!reduce)topObj.rotation.y=t*.6;topLight.intensity=8*boost+(festive&&!reduce?Math.sin(t*3)*3:0);
      if(festive&&!reduce)topObj.scale.setScalar(1+Math.sin(t*3)*.08)}
    if(snow){const p=snow.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-.012;if(y<0)y=12;p.setY(i,y);p.setX(i,p.getX(i)+Math.sin(t+i)*.0015)}p.needsUpdate=true}
    ctr.update();renderer.render(scene,cam);
  });
  function setStyle(s){const st=fullStyle(s),k=JSON.stringify(st);if(k===cur)return;cur=k;build(st)}
  setStyle(style);
  return{setGifts,setStyle,setFestive:v=>{festive=!!v}};
}

// ---------- vista previa (una sola, reutilizada por todos los diálogos) ----------
let PV=null;
function pv(){
  if(PV)return PV;
  const renderer=makeRenderer(),scene=new THREE.Scene();envFor(renderer,scene);
  scene.add(new THREE.HemisphereLight(0xffffff,0x334433,.8));const d=new THREE.DirectionalLight(0xffffff,1.6);d.position.set(3,5,4);scene.add(d);
  const glow=new THREE.PointLight(0xffe2a0,0,6,1.5);glow.position.set(0,.8,0);scene.add(glow);
  const cam=new THREE.PerspectiveCamera(32,2,.1,50);cam.position.set(0,1.6,4.2);cam.lookAt(0,.55,0);
  PV={renderer,scene,cam,obj:null,glow,anim:null};
  renderer.setAnimationLoop(now=>{const c=renderer.domElement;if(!c.isConnected||!c.closest("dialog[open]"))return;
    const w=c.parentElement.clientWidth,h=c.parentElement.clientHeight;
    if(w&&h&&c.width!==Math.round(w*renderer.getPixelRatio())){renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    if(PV.obj&&!reduce&&!PV.anim)PV.obj.rotation.y+=.012;
    if(PV.anim)PV.anim(now);
    renderer.render(scene,cam)});
  return PV;
}
export function preview(container,g){
  const P=pv();P.anim=null;P.glow.intensity=0;
  if(P.obj){P.scene.remove(P.obj);P.obj.traverse(o=>o.geometry?.dispose())}
  P.obj=makeGift(g,1);P.obj.rotation.y=.6;
  const b=new THREE.Box3().setFromObject(P.obj),s=1.25/Math.max(...b.getSize(new THREE.Vector3()).toArray());P.obj.scale.setScalar(s);
  P.scene.add(P.obj);
  P.renderer.domElement.setAttribute("role","img");P.renderer.domElement.setAttribute("aria-label",describe(g));
  container.replaceChildren(P.renderer.domElement);
}
// Abrir: el lazo se deshace, la tapa sale volando y brilla el interior
export function openPreview(){
  const P=pv(),o=P.obj;if(!o)return Promise.resolve();
  const {lid,bow,lidY}=o.userData,dur=reduce?300:1700;
  const mats=new Set();lid.traverse(n=>{if(n.material){n.material=n.material.clone();n.material.transparent=true;mats.add(n.material)}});
  return new Promise(res=>{let t0=null;
    P.anim=now=>{t0??=now;const t=Math.min(1,(now-t0)/dur),e=t*t*(3-2*t);
      const b1=Math.min(1,t/.35);bow.scale.setScalar(1-b1);bow.rotation.y=b1*4;
      const l=Math.max(0,(t-.3)/.7),le=l*l;
      lid.position.y=lidY+le*2.2;lid.rotation.z=le*1.1;lid.rotation.x=le*.5;mats.forEach(m=>m.opacity=1-Math.max(0,(l-.5)*2));
      o.rotation.y+=reduce?0:.01*(1-e);P.glow.intensity=l*14;
      if(t>=1){P.anim=null;res()}};
  });
}
