// Joint positions are normalized to each original transparent portrait.
(() => {
 const group = document.querySelector('.ensemble');
 const canvas = group.querySelector('canvas');
 const gl = canvas.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:true});
 if (!gl) return;
 const vertex = `
 attribute vec2 uv;
 varying vec2 sampleUV;
 uniform vec4 box;
 uniform vec2 neck, shoulder, elbow, wrist;
 uniform float turn, nod, gesture, response;
 vec2 rotateAround(vec2 p,vec2 pivot,float a){
   vec2 d=(p-pivot)*vec2(.5,1.);
   return pivot+vec2(cos(a)*d.x-sin(a)*d.y,sin(a)*d.x+cos(a)*d.y)/vec2(.5,1.);
 }
 float limb(vec2 p,vec2 a,vec2 b,float radius){
   vec2 metric=vec2(.5,1.); vec2 d=(b-a)*metric;
   float t=clamp(dot((p-a)*metric,d)/dot(d,d),0.,1.);
   return 1.-smoothstep(radius*.58,radius,length((p-mix(a,b,t))*metric));
 }
 void main(){
   sampleUV=uv; vec2 p=uv;
   float head=1.-smoothstep(neck.y-.025,neck.y+.035,uv.y);
   vec2 face=vec2(neck.x,neck.y-.085);
   vec2 h=rotateAround(uv,neck,nod);
   float depth=sqrt(max(0.,1.-pow(clamp((uv.x-face.x)/.15,-1.,1.),2.)));
   h.x=face.x+(h.x-face.x)*cos(turn)+sin(turn)*(.095*depth+.018);
   p+=head*(h-uv);
   float upper=limb(uv,shoulder,elbow,.057);
   float lower=limb(uv,elbow,wrist,.056);
   vec2 arm=rotateAround(uv,elbow,gesture*.32);
   arm=mix(uv,arm,lower);
   arm=rotateAround(arm,shoulder,gesture*-.12);
   p+=max(upper,lower)*(arm-uv);
   p.x+=response*.008*(1.-smoothstep(.32,.68,uv.y));
   vec2 xy=box.xy+p*box.zw;
   gl_Position=vec4(2.*xy.x-1.,1.-2.*xy.y,0.,1.);
 }`;
 const fragment='precision mediump float; varying vec2 sampleUV; uniform sampler2D portrait; void main(){gl_FragColor=texture2D(portrait,sampleUV);}';
 function compile(type,source){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
   return shader;
 }
 const program=gl.createProgram();
 gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
 gl.useProgram(program);
 const points=[];
 for(let y=0;y<80;y++)for(let x=0;x<48;x++){
   for(const [dx,dy] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])points.push((x+dx)/48,(y+dy)/80);
 }
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
 const attr=gl.getAttribLocation(program,'uv');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const u=Object.fromEntries('box neck shoulder elbow wrist turn nod gesture response'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 const joints={1:[.50,.21,.67,.27,.65,.41,.49,.53],2:[.50,.22,.30,.26,.23,.44,.31,.55],3:[.52,.23,.32,.28,.28,.44,.56,.55],4:[.50,.21,.70,.28,.68,.43,.49,.55],5:[.50,.20,.68,.27,.73,.42,.67,.50]};
 const actors=[...group.querySelectorAll('img')];
 const reduced=(window.hhMotionPreference || matchMedia('(prefers-reduced-motion: reduce)'));
 let visible=true,frame=0;
 Promise.all(actors.map(async img=>{
   await img.decode();const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,value);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   return {img,texture};
 })).then(layers=>{
   function paint(ms){
     frame=0;if(!visible||document.hidden||reduced.matches){group.classList.remove('moving');return;}
     const rect=group.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);
     const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
     gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
     for(const {img,texture} of layers){
       const id=Number(img.dataset.actor),j=joints[id],box=img.getBoundingClientRect();
       const beat=ms*.00064+id*1.26,listen=Math.sin(beat),speak=Math.pow(Math.max(0,Math.cos(beat)),2);
       gl.uniform4f(u.box,(box.left-rect.left)/rect.width,(box.top-rect.top)/rect.height,box.width/rect.width,box.height/rect.height);
       ['neck','shoulder','elbow','wrist'].forEach((k,i)=>gl.uniform2f(u[k],j[2*i],j[2*i+1]));
       gl.uniform1f(u.turn,.49*listen);gl.uniform1f(u.nod,.062*listen+.045*speak*Math.sin(beat*5));
       gl.uniform1f(u.gesture,speak*(.68+.30*Math.sin(beat*4)));gl.uniform1f(u.response,listen);
       gl.bindTexture(gl.TEXTURE_2D,texture);gl.drawArrays(gl.TRIANGLES,0,points.length/2);
     }
     group.classList.add('moving');frame=requestAnimationFrame(paint);
   }
   function start(){if(!frame)frame=requestAnimationFrame(paint);}
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start();}).observe(group);
   reduced.addEventListener('change',start);document.addEventListener('visibilitychange',start);paint(performance.now());
 }).catch(()=>group.classList.remove('moving'));
})();
