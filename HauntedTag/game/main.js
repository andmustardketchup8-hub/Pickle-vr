// Haunted Tag: standalone Quest WebXR horror prototype.
// Hand-push locomotion is a JavaScript/WebXR recreation inspired by Gorilla-style movement.
// The Unity-only GorillaLocomotion.Player C# script cannot execute inside this native WebXR runtime.
const canvas = document.createElement("canvas");
canvas.width = 1600;
canvas.height = 900;
canvas.style.cssText = "display:block;width:100%;height:100%;";
document.body.appendChild(canvas);
const gl = canvas.getContext("webgl2", {xrCompatible:true, alpha:false, antialias:true, depth:true, powerPreference:"high-performance"});
if (!gl) throw new Error("WebGL 2 is required.");

const vs = "#version 300 es\nin vec3 aPosition; in vec3 aNormal; uniform mat4 uMVP; uniform mat4 uModel; out vec3 vNormal; void main(){gl_Position=uMVP*vec4(aPosition,1.0);vNormal=mat3(uModel)*aNormal;}";
const fs = "#version 300 es\nprecision highp float; in vec3 vNormal; uniform vec4 uColor; out vec4 outColor; void main(){vec3 n=normalize(vNormal);float d=max(dot(n,normalize(vec3(-0.35,0.8,0.45))),0.0);outColor=vec4(uColor.rgb*(0.34+d*0.66),uColor.a);}";
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
const L={p:gl.getAttribLocation(program,"aPosition"),n:gl.getAttribLocation(program,"aNormal"),m:gl.getUniformLocation(program,"uMVP"),model:gl.getUniformLocation(program,"uModel"),c:gl.getUniformLocation(program,"uColor")};
gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);

function mesh(P,N,I){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const pb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(P),gl.STATIC_DRAW);gl.enableVertexAttribArray(L.p);gl.vertexAttribPointer(L.p,3,gl.FLOAT,false,0,0);const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(N),gl.STATIC_DRAW);gl.enableVertexAttribArray(L.n);gl.vertexAttribPointer(L.n,3,gl.FLOAT,false,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,count:I.length};}
function sphere(rows=12,cols=16){const p=[],n=[],ix=[];for(let y=0;y<=rows;y++){const ph=y/rows*Math.PI;for(let x=0;x<=cols;x++){const th=x/cols*Math.PI*2;const a=Math.sin(ph)*Math.cos(th),b=Math.cos(ph),c=Math.sin(ph)*Math.sin(th);p.push(a,b,c);n.push(a,b,c);}}for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const a=y*(cols+1)+x,b=a+cols+1;ix.push(a,b,a+1,b,b+1,a+1);}return mesh(p,n,ix);}
function cube(){const F=[[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]];const p=[],n=[],ix=[];for(const f of F){const b=p.length/3;for(let i=1;i<5;i++){p.push(...f[i]);n.push(...f[0]);}ix.push(b,b+1,b+2,b,b+2,b+3);}return mesh(p,n,ix);}
function cylinder(rt=.05,rb=.5,seg=14){const p=[],n=[],ix=[];for(let y=0;y<=1;y++){const r=rb+(rt-rb)*y;for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2,x=Math.cos(a),z=Math.sin(a);p.push(x*r,y-.5,z*r);n.push(x,(rb-rt)*.5,z);}}for(let i=0;i<seg;i++){const a=i,b=i+seg+1;ix.push(a,b,a+1,b,b+1,a+1);}return mesh(p,n,ix);}
const M={sphere:sphere(),cube:cube(),trunk:cylinder(.26,.34),cone:cylinder(.02,.62)};
const I=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function trans(x,y,z){const m=I();m[12]=x;m[13]=y;m[14]=z;return m;}
function model(pos,sc,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw);return new Float32Array([c*sc[0],0,-s*sc[0],0,0,sc[1],0,0,s*sc[2],0,c*sc[2],0,pos[0],pos[1],pos[2],1]);}
function draw(name,pos,sc,col,vp,yaw=0){const mo=model(pos,sc,yaw);gl.uniformMatrix4fv(L.m,false,mul(vp,mo));gl.uniformMatrix4fv(L.model,false,mo);gl.uniform4fv(L.c,col);gl.bindVertexArray(M[name].vao);gl.drawElements(gl.TRIANGLES,M[name].count,gl.UNSIGNED_SHORT,0);}
const scene=[], solids=[];
function box(pos,sc,col,solid=true){scene.push({n:"cube",p:pos,s:sc,c:col});if(solid)solids.push({min:[pos[0]-sc[0],pos[1]-sc[1],pos[2]-sc[2]],max:[pos[0]+sc[0],pos[1]+sc[1],pos[2]+sc[2]]});}
function tree(x,z,k=1){scene.push({n:"trunk",p:[x,1.15*k,z],s:[k,2.3*k,k],c:[.16,.075,.035,1]},{n:"cone",p:[x,2.25*k,z],s:[1.35*k,2*k,1.35*k],c:[.025,.12,.085,1]},{n:"cone",p:[x,2.95*k,z],s:[1.05*k,1.65*k,1.05*k],c:[.025,.16,.10,1]});solids.push({sphere:[x,1*k,z,.36*k]});}
function rock(x,y,z,s=.5){scene.push({n:"sphere",p:[x,y,z],s:[s*1.4,s,s],c:[.10,.13,.14,1]});solids.push({min:[x-s*1.3,y-s,z-s],max:[x+s*1.3,y+s,z+s]});}
scene.push({n:"cube",p:[0,-.16,0],s:[70,.16,70],c:[.018,.055,.045,1]});
scene.push({n:"sphere",p:[-16,17,-34],s:[3.5,3.5,3.5],c:[.34,.39,.42,1]});
box([5,1.45,-8],[2.7,1.45,2.2],[.12,.075,.055,1]);box([5,3.15,-8],[2.9,.2,2.4],[.045,.035,.035,1]);box([5,1.25,-5.77],[.42,1.25,.08],[.035,.045,.047,1]);box([2.25,1.35,-8],[.1,1.35,2.2],[.10,.06,.04,1]);box([7.75,1.35,-8],[.1,1.35,2.2],[.10,.06,.04,1]);
for(const t of [[-8,-5,1.2],[-11,-12,1.4],[-6,-17,1.1],[0,-22,1.35],[8,-20,1.25],[13,-13,1.3],[11,-4,1.2],[16,4,1.4],[8,10,1.15],[-1,11,1.3],[-10,8,1.4],[-17,1,1.25],[-18,-8,1.3],[-15,-20,1.4],[3,-11,1],[-4,-10,.9],[9,-9,.9],[-13,-3,.95],[14,-19,1.1]])tree(...t);
rock(-3,.45,-5,.65);rock(3,.4,-2,.55);rock(-7,.35,2,.48);rock(9,.35,3,.55);

const R=.13;
let offset=[0,0,0],velocity=[0,0,0];
let hands={left:[-.25,1.15,-.45],right:[.25,1.15,-.45]};
let monster={x:.5,z:-19,y:.95,yaw:0,bob:0,speed:1.28};
let cooldown=0,session=null,space=null,layer=null,lastTime=0;
function add(a,b){return[a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function len(a){return Math.hypot(a[0],a[1],a[2]);}
function norm(a){const d=len(a)||1;return[a[0]/d,a[1]/d,a[2]/d];}
function resolve(p0){let p=p0.slice(),hit=false;if(p[1]<R){p[1]=R;hit=true;}for(const c of solids){if(c.min){const q=[Math.max(c.min[0],Math.min(c.max[0],p[0])),Math.max(c.min[1],Math.min(c.max[1],p[1])),Math.max(c.min[2],Math.min(c.max[2],p[2]))];const d=sub(p,q),l=len(d);if(l<R){const n=l>.0001?norm(d):[0,1,0],v=R-l;p=add(p,n.map(x=>x*v));hit=true;}}else{const d=sub(p,c.sphere.slice(0,3)),min=R+c.sphere[3],l=len(d);if(l<min){const n=l>.0001?norm(d):[0,1,0],v=min-l;p=add(p,n.map(x=>x*v));hit=true;}}}return{p,hit};}
function locomotion(dt,frame){const push=[];for(const side of ["left","right"]){const input=session.inputSources.find(s=>s.handedness===side);if(!input)continue;const ps=input.gripSpace?frame.getPose(input.gripSpace,space):input.targetRaySpace?frame.getPose(input.targetRaySpace,space):null;if(!ps)continue;const q=ps.transform.position;const resolved=resolve(add([q.x,q.y,q.z],offset));hands[side]=resolved.p;if(resolved.hit)push.push(sub(resolved.p,add([q.x,q.y,q.z],offset)));}if(push.length){let m=[0,0,0];for(const p of push)m=add(m,p);m=m.map(v=>v/push.length);offset=add(offset,m);if(dt>0)velocity=m.map(v=>v/dt);}else{velocity[1]-=4.8*dt;offset=add(offset,velocity.map(v=>v*dt));}const vp=frame.getViewerPose(space);if(vp&&vp.views.length){const q=vp.views[0].transform.position,hy=q.y+offset[1];if(hy<1.15){offset[1]+=1.15-hy;if(velocity[1]<0)velocity[1]=0;}}}
function chase(dt,head){cooldown=Math.max(0,cooldown-dt);const dx=head[0]-monster.x,dz=head[2]-monster.z,d=Math.hypot(dx,dz);monster.yaw=Math.atan2(dx,dz);if(d>.001){const s=Math.min(d,monster.speed*dt);monster.x+=dx/d*s;monster.z+=dz/d*s;}monster.bob+=dt*5.2;if(d<1.05&&cooldown===0){offset=[0,0,0];velocity=[0,0,0];monster.x=-8+Math.random()*16;monster.z=-22-Math.random()*8;cooldown=2;}}
function world(proj,view){const vp=mul(mul(proj,view),trans(-offset[0],-offset[1],-offset[2]));gl.clearColor(.008,.014,.021,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(const o of scene)draw(o.n,o.p,o.s,o.c,vp);const b=Math.sin(monster.bob)*.055,base=[monster.x,monster.y+b,monster.z],y=monster.yaw;draw("sphere",add(base,[0,.68,0]),[.55,.78,.42],[.018,.022,.025,1],vp,y);draw("sphere",add(base,[0,1.53,0]),[.42,.48,.39],[.012,.016,.020,1],vp,y);draw("sphere",add(base,[-.17,1.58,.32]),[.07,.08,.055],[.9,.035,.025,1],vp,y);draw("sphere",add(base,[.17,1.58,.32]),[.07,.08,.055],[.9,.035,.025,1],vp,y);draw("sphere",add(base,[-.42,.63,0]),[.20,.65,.20],[.015,.02,.022,1],vp,y);draw("sphere",add(base,[.42,.63,0]),[.20,.65,.20],[.015,.02,.022,1],vp,y);draw("sphere",add(base,[-.2,-.02,.02]),[.22,.38,.22],[.012,.018,.021,1],vp,y);draw("sphere",add(base,[.2,-.02,.02]),[.22,.38,.22],[.012,.018,.021,1],vp,y);draw("sphere",hands.left,[R,R,R],[.16,.48,.57,1],vp);draw("sphere",hands.right,[R,R,R],[.16,.48,.57,1],vp);}
function frame(t,f){session.requestAnimationFrame(frame);const dt=lastTime?Math.min((t-lastTime)/1000,.04):.016;lastTime=t;locomotion(dt,f);const p=f.getViewerPose(space);if(!p)return;const h=p.views[0].transform.position,head=[h.x+offset[0],h.y+offset[1],h.z+offset[2]];chase(dt,head);gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);for(const v of p.views){const r=layer.getViewport(v);gl.viewport(r.x,r.y,r.width,r.height);world(v.projectionMatrix,v.transform.inverse.matrix);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
async function boot(){if(!navigator.xr)throw new Error("Quest OpenXR runtime not detected.");if(navigator.xr.isSessionSupported&&!await navigator.xr.isSessionSupported("immersive-vr"))throw new Error("Immersive VR is not supported.");const opts={optionalFeatures:["local-floor","bounded-floor","hand-tracking"]};session=typeof navigator.xr.offerSession==="function"?await navigator.xr.offerSession("immersive-vr",opts):await navigator.xr.requestSession("immersive-vr",opts);await gl.makeXRCompatible();layer=new XRWebGLLayer(session,gl,{alpha:false,depth:true,antialias:true});await session.updateRenderState({baseLayer:layer});space=await session.requestReferenceSpace("local-floor").catch(()=>session.requestReferenceSpace("local"));session.addEventListener("end",()=>{session=null;});session.requestAnimationFrame(frame);}
boot().catch(e=>{console.error("Haunted Tag startup:",e);gl.clearColor(.008,.014,.021,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);});
