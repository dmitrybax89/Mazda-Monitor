(function(){
'use strict';
/* Lightweight layered Canvas 2D renderer for the 2016 Mazda6 Grand Touring (GT)
 * in Liquid Silver Metallic across two three-quarter studio views.
 * Uses pre-rendered lights-off base sprites, separate 19-inch gunmetal wheel
 * sprites, and opacity-toggled vector/gradient lighting layers (no ctx.filter). */

var TURN=Math.PI*2;
var GT_VIEWS=['rear34','front34'];
var GT_CAR_BOX={x:336.9,y:177,w:376.2,h:162};
var GT_VIEW_BOXES={
 rear34:GT_CAR_BOX,
 front34:{x:347,y:168,w:356,h:179.5}
};

// Normalized coordinates [0..1] relative to public/mazda6-gt/base.png (540x232)
var REAR_WHEEL={cx:0.5040,cy:0.7349,rx:0.0486,ry:0.1679};
var FRONT_WHEEL={cx:0.9210,cy:0.6367,rx:0.0318,ry:0.1372};
// Normalized coordinates [0..1] relative to public/mazda6-gt/front34.png (460x232)
var F34_FRONT_WHEEL={cx:0.6761,cy:0.7306,rx:0.0409,ry:0.1789};
var F34_REAR_WHEEL={cx:0.9435,cy:0.6293,rx:0.0239,ry:0.1422};


function normalizeGTView(view){
 return GT_VIEWS.indexOf(view)>=0?view:'rear34';
}

function px(box,nx){return box.x+nx*box.w;}
function py(box,ny){return box.y+ny*box.h;}

function tracePoly(c,box,pts,close){
 c.beginPath();
 c.moveTo(px(box,pts[0]),py(box,pts[1]));
 for(var i=2;i<pts.length;i+=2)c.lineTo(px(box,pts[i]),py(box,pts[i+1]));
 if(close)c.closePath();
}

function radialGlow(c,x,y,rx,ry,stops){
 c.save();
 c.translate(x,y);
 c.scale(1,ry/rx);
 var g=c.createRadialGradient(0,0,0,0,0,rx);
 for(var i=0;i<stops.length;i++)g.addColorStop(stops[i][0],stops[i][1]);
 c.fillStyle=g;
 c.beginPath();c.arc(0,0,rx,0,TURN);c.fill();
 c.restore();
}

function opacityLayer(c,alpha,composite,render){
 if(alpha<=0)return;
 c.save();
 c.globalAlpha*=alpha;
 if(composite)c.globalCompositeOperation=composite;
 render();
 c.restore();
}

// Lightweight fallback 10-spoke gunmetal alloy wheel if sprite hasn't loaded yet
function drawFallbackWheel(c,r){
 var rim=c.createLinearGradient(0,-r,0,r);
 rim.addColorStop(0,'#cfd6dd');rim.addColorStop(0.5,'#5e6873');rim.addColorStop(1,'#9ea7b0');
 c.beginPath();c.arc(0,0,r,0,TURN);c.fillStyle='#191d23';c.fill();
 c.lineWidth=3;c.strokeStyle=rim;c.stroke();
 c.beginPath();
 for(var i=0;i<10;i++){
  var a=i*TURN/10,dx=Math.cos(a),dy=Math.sin(a);
  c.moveTo(dx*16-dy*3,dy*16+dx*3);
  c.lineTo(dx*(r-4)-dy*5,dy*(r-4)+dx*5);
  c.lineTo(dx*(r-4)+dy*4,dy*(r-4)-dx*4);
  c.lineTo(dx*16+dy*3,dy*16-dx*3);
  c.closePath();
 }
 c.fillStyle=rim;c.fill();
 c.beginPath();c.arc(0,0,13,0,TURN);c.fillStyle='#212730';c.fill();
 c.beginPath();c.arc(0,0,5,0,TURN);c.fillStyle='#c4ccd4';c.fill();
}

// Fixed 2016 GT 19-inch gunmetal wheels in both camera views.
function drawWheelLayer(c,box,wheelImg,spec,steer){
 var cx=px(box,spec.cx)+steer*1.7;
 var cy=py(box,spec.cy);
 var rx=spec.rx*box.w*(1+steer*0.045);
 var ry=spec.ry*box.h;
 c.save();
 c.translate(cx,cy);
 // Cheap perspective ellipse + subtle steering angle shear
 c.transform(rx/77,0,steer*0.075,ry/77,0,0);
 if(wheelImg&&(wheelImg.naturalWidth||wheelImg.width)){
  c.drawImage(wheelImg,-80,-80,160,160);
 }else{
  drawFallbackWheel(c,76);
 }
 c.restore();
}

function drawStudioFloor(c,box,lowBeam,highBeam,fogLights,brakeLights,parking){
 // Soft dark studio floor surface beneath the vehicle
 radialGlow(c,box.x+box.w*0.54,box.y+box.h*0.92,box.w*0.64,box.h*0.28,[
  [0,'rgba(72,78,89,0.28)'],[0.52,'rgba(44,48,56,0.16)'],[1,'rgba(5,6,8,0)']
 ]);
 // Grounded contact shadows under chassis and tires
 radialGlow(c,px(box,0.52),py(box,0.90),box.w*0.44,box.h*0.14,[
  [0,'rgba(0,0,0,0.88)'],[0.65,'rgba(0,0,0,0.56)'],[1,'rgba(0,0,0,0)']
 ]);
 radialGlow(c,px(box,0.49),py(box,0.96),box.w*0.14,box.h*0.06,[
  [0,'rgba(0,0,0,0.92)'],[1,'rgba(0,0,0,0)']
 ]);
 radialGlow(c,px(box,0.90),py(box,0.82),box.w*0.10,box.h*0.05,[
  [0,'rgba(0,0,0,0.86)'],[1,'rgba(0,0,0,0)']
 ]);
 // Subtle rear floor red light reflection (dim for running lights, vivid for brake)
 opacityLayer(c,brakeLights?1:(lowBeam||highBeam)?0.62:parking?0.38:0,'lighter',function(){
  radialGlow(c,px(box,0.10),py(box,0.94),box.w*0.31,box.h*0.21,[
   [0,'rgba(255,34,46,0.34)'],[0.5,'rgba(195,20,34,0.14)'],[1,'rgba(160,10,20,0)']
  ]);
 });
 // Subtle front floor cool-white light spill ahead of front wheel
 var frontSpill=highBeam?0.92:lowBeam&&fogLights?0.80:fogLights?0.62:lowBeam?0.52:0;
 opacityLayer(c,frontSpill,'lighter',function(){
  radialGlow(c,px(box,.97),py(box,.86),box.w*.28,box.h*.19,[
   [0,'rgba(198,230,255,0.30)'],[0.52,'rgba(130,184,235,0.13)'],[1,'rgba(90,140,200,0)']
  ]);
 });
}

function drawHeadlightBeams(c,box,lowBeam,highBeam,fogLights){
 var hx=px(box,0.975),hy=py(box,0.415);
 // Low beam: crisp cool-white forward cone + U-shaped halo DRL edge glint
 opacityLayer(c,lowBeam?1:0,'lighter',function(){
  var cone=c.createLinearGradient(hx-4,hy,hx+92,hy+10);
  cone.addColorStop(0,'rgba(225,244,255,0.72)');
  cone.addColorStop(0.28,'rgba(176,218,255,0.36)');
  cone.addColorStop(0.68,'rgba(135,186,240,0.11)');
  cone.addColorStop(1,'rgba(110,165,225,0)');
  c.beginPath();
  c.moveTo(hx-4,hy-5);
  c.lineTo(hx+88,hy-20);
  c.lineTo(hx+94,hy+34);
  c.lineTo(hx-2,hy+8);
  c.closePath();
  c.fillStyle=cone;c.fill();

  // Inner brighter beam core
  var core=c.createLinearGradient(hx-2,hy,hx+58,hy+4);
  core.addColorStop(0,'rgba(246,252,255,0.84)');
  core.addColorStop(0.45,'rgba(196,232,255,0.26)');
  core.addColorStop(1,'rgba(155,205,255,0)');
  c.beginPath();
  c.moveTo(hx-2,hy-2.5);
  c.lineTo(hx+56,hy-8);
  c.lineTo(hx+58,hy+16);
  c.lineTo(hx-1,hy+4.5);
  c.closePath();
  c.fillStyle=core;c.fill();

  // Crisp LED headlamp lens glow & U-halo edge highlight
  radialGlow(c,hx+1,hy,16,13,[
   [0,'rgba(255,255,255,0.92)'],[0.32,'rgba(202,235,255,0.55)'],[1,'rgba(130,190,255,0)']
  ]);
  c.beginPath();
  c.moveTo(px(box,0.955),py(box,0.392));
  c.quadraticCurveTo(px(box,0.971),py(box,0.402),px(box,0.976),py(box,0.422));
  c.quadraticCurveTo(px(box,0.975),py(box,0.436),px(box,0.968),py(box,0.434));
  c.strokeStyle='#eef9ff';c.lineWidth=1.8;c.lineCap='round';c.stroke();
 });

 // High beam: stronger, longer, wider beam + illuminated inner projector
 opacityLayer(c,highBeam?1:0,'lighter',function(){
  var longCone=c.createLinearGradient(hx-4,hy,hx+122,hy+2);
  longCone.addColorStop(0,'rgba(235,248,255,0.88)');
  longCone.addColorStop(0.26,'rgba(182,224,255,0.56)');
  longCone.addColorStop(0.62,'rgba(132,192,255,0.22)');
  longCone.addColorStop(1,'rgba(100,165,245,0)');
  c.beginPath();
  c.moveTo(hx-4,hy-6);
  c.lineTo(hx+118,hy-34);
  c.lineTo(hx+122,hy+44);
  c.lineTo(hx-2,hy+9);
  c.closePath();
  c.fillStyle=longCone;c.fill();

  // High-intensity center shaft
  var shaft=c.createLinearGradient(hx-2,hy,hx+96,hy);
  shaft.addColorStop(0,'rgba(255,255,255,0.95)');
  shaft.addColorStop(0.38,'rgba(206,238,255,0.48)');
  shaft.addColorStop(1,'rgba(140,200,255,0)');
  c.beginPath();
  c.moveTo(hx-2,hy-3);
  c.lineTo(hx+94,hy-15);
  c.lineTo(hx+96,hy+21);
  c.lineTo(hx-1,hy+5);
  c.closePath();
  c.fillStyle=shaft;c.fill();

  // Illuminated inner projector core + broader optical bloom
  radialGlow(c,hx+1,hy,26,20,[
   [0,'rgba(255,255,255,0.98)'],[0.24,'rgba(205,236,255,0.72)'],[0.58,'rgba(138,196,255,0.26)'],[1,'rgba(100,165,255,0)']
  ]);
  c.beginPath();c.arc(px(box,0.971),py(box,0.413),3.2,0,TURN);
  c.fillStyle='#ffffff';c.fill();
 });

 // Fog lights: lower front bumper LED fog glow + wide low road-hugging beam
 opacityLayer(c,fogLights?1:0,'lighter',function(){
  var fx=px(box,0.980),fy=py(box,0.614);
  var fogCone=c.createLinearGradient(fx-2,fy,fx+80,fy+16);
  fogCone.addColorStop(0,'rgba(232,245,255,0.70)');
  fogCone.addColorStop(0.38,'rgba(190,224,252,0.30)');
  fogCone.addColorStop(0.75,'rgba(155,202,242,0.09)');
  fogCone.addColorStop(1,'rgba(130,180,230,0)');
  c.beginPath();
  c.moveTo(fx-2,fy-3.5);
  c.lineTo(fx+76,fy-4);
  c.lineTo(fx+82,fy+34);
  c.lineTo(fx-2,fy+8);
  c.closePath();
  c.fillStyle=fogCone;c.fill();

  radialGlow(c,fx,fy,13,10,[
   [0,'rgba(255,255,255,0.95)'],[0.36,'rgba(204,234,255,0.58)'],[1,'rgba(140,198,255,0)']
  ]);
  c.beginPath();c.arc(fx-0.5,fy,2.1,0,TURN);
  c.fillStyle='#ffffff';c.fill();
 });
}

function drawRearLighting(c,box,runningOn,brakeLights){
 // Dim red tail running lights (horizontal LED light-guide signature, NO 3rd brake light)
 opacityLayer(c,runningOn?1:0,'lighter',function(){
  // Right taillight subtle ambient glow
  radialGlow(c,px(box,0.312),py(box,0.352),26,12,[
   [0,'rgba(255,44,54,0.36)'],[0.55,'rgba(220,24,36,0.14)'],[1,'rgba(180,12,24,0)']
  ]);
  // Left taillight subtle ambient glow
  radialGlow(c,px(box,0.036),py(box,0.352),15,11,[
   [0,'rgba(255,44,54,0.34)'],[0.55,'rgba(210,20,34,0.13)'],[1,'rgba(170,12,24,0)']
  ]);
  // Right horizontal LED signature bar + dim ring
  c.lineCap='round';c.lineJoin='round';
  tracePoly(c,box,[0.220,0.351, 0.278,0.337, 0.340,0.330, 0.382,0.331],false);
  c.strokeStyle='rgba(255,66,72,0.72)';c.lineWidth=2.0;c.stroke();
  c.beginPath();
  c.save();c.translate(px(box,0.308),py(box,0.356));c.rotate(-0.08);c.scale(7.5,4.2);c.arc(0,0,1,0,TURN);c.restore();
  c.strokeStyle='rgba(255,62,68,0.52)';c.lineWidth=1.5;c.stroke();
  // Left horizontal LED signature bar
  tracePoly(c,box,[0.032,0.338, 0.048,0.348, 0.074,0.356],false);
  c.strokeStyle='rgba(255,66,72,0.72)';c.lineWidth=2.0;c.stroke();
 });

 // Vivid red brake lights + high-mount third brake light at top of rear window
 opacityLayer(c,brakeLights?1:0,'lighter',function(){
  // Rich outer crimson brake bloom (left & right clearly vivid and unmistakable)
  radialGlow(c,px(box,0.308),py(box,0.355),40,22,[
   [0,'rgba(255,34,42,0.88)'],[0.28,'rgba(255,22,36,0.52)'],[0.64,'rgba(220,12,28,0.18)'],[1,'rgba(180,0,18,0)']
  ]);
  radialGlow(c,px(box,0.030),py(box,0.352),28,22,[
   [0,'rgba(255,34,42,0.86)'],[0.32,'rgba(245,20,34,0.50)'],[0.68,'rgba(200,10,24,0.17)'],[1,'rgba(160,0,16,0)']
  ]);

  // Right taillight bright filled LED optics & hot core
  c.lineCap='round';c.lineJoin='round';
  tracePoly(c,box,[0.218,0.351, 0.278,0.335, 0.344,0.328, 0.386,0.330, 0.362,0.366, 0.296,0.382, 0.280,0.362],true);
  c.fillStyle='rgba(255,24,34,0.58)';c.fill();
  tracePoly(c,box,[0.220,0.351, 0.282,0.336, 0.345,0.329, 0.382,0.331],false);
  c.strokeStyle='#ff3b42';c.lineWidth=3.4;c.stroke();
  c.strokeStyle='#ffb3aa';c.lineWidth=1.2;c.stroke();
  // Inner round brake projector core
  radialGlow(c,px(box,0.308),py(box,0.356),10.5,6.8,[
   [0,'rgba(255,224,205,0.96)'],[0.38,'rgba(255,72,62,0.86)'],[0.78,'rgba(255,20,32,0.40)'],[1,'rgba(255,15,28,0)']
  ]);

  // Left taillight bright filled LED optics & hot core
  tracePoly(c,box,[0.028,0.345, 0.036,0.326, 0.078,0.352, 0.068,0.380, 0.031,0.376],true);
  c.fillStyle='rgba(255,26,36,0.68)';c.fill();
  tracePoly(c,box,[0.031,0.338, 0.048,0.348, 0.073,0.356],false);
  c.strokeStyle='#ff4349';c.lineWidth=3.2;c.stroke();
  c.strokeStyle='#ffc0b8';c.lineWidth=1.1;c.stroke();

  // High-mount third brake light at the TOP center of the rear window
  var bx1=px(box,0.312),by1=py(box,0.088);
  var bx2=px(box,0.342),by2=py(box,0.081);
  var bx3=px(box,0.372),by3=py(box,0.082);
  radialGlow(c,bx2,by2,22,10,[
   [0,'rgba(255,34,42,0.85)'],[0.42,'rgba(255,22,34,0.38)'],[1,'rgba(200,10,20,0)']
  ]);
  c.beginPath();c.moveTo(bx1,by1);c.quadraticCurveTo(bx2,by2,bx3,by3);
  c.strokeStyle='#ff1f2d';c.lineWidth=4.2;c.stroke();
  c.strokeStyle='#ff9f96';c.lineWidth=1.7;c.stroke();
 });
}

function drawStatusPill(c,x,y,text,color){
 c.save();
 c.font='bold 10px "Liberation Sans", Arial, sans-serif';
 var tw=c.measureText(text).width;
 var pw=tw+16,ph=19,rx=x-pw;
 c.beginPath();
 c.roundRect?c.roundRect(rx,y,pw,ph,5):c.rect(rx,y,pw,ph);
 c.fillStyle='rgba(15,17,22,0.88)';c.fill();
 c.strokeStyle=color;c.lineWidth=1;c.stroke();
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
 c.fillText(text,rx+pw/2,y+ph/2+0.5);
 c.restore();
}

function drawBodyStatusOverlays(c,box,s){
 if(s.missing)return;
 var ru=s.lang==='ru';
 var pillX=782,pillY=140;

 var steer=s.steering||0;
 if(steer!==0){
  var fx=px(box,FRONT_WHEEL.cx),fy=py(box,FRONT_WHEEL.cy+FRONT_WHEEL.ry)+7;
  c.save();c.lineCap='round';
  c.beginPath();
  c.moveTo(fx-10,fy);c.lineTo(fx+10,fy);
  var tip=fx+steer*13;
  c.moveTo(tip-steer*4,fy-3);c.lineTo(tip,fy);c.lineTo(tip-steer*4,fy+3);
  c.strokeStyle='#38bdf8';c.lineWidth=1.6;c.stroke();
  c.restore();
  drawStatusPill(c,pillX,pillY,steer<0?(s.lang==='uk'?'КЕРМО ЛІВОРУЧ':ru?'РУЛЬ ВЛЕВО':'STEER LEFT'):(s.lang==='uk'?'КЕРМО ПРАВОРУЧ':ru?'РУЛЬ ВПРАВО':'STEER RIGHT'),'#38bdf8');
 }
}

function drawFront34Lighting(c,box,runningOn,highBeam,fogLights,brakeLights,parking){
 // Left (far) & Right (near) LED headlights in front34.png (460x232)
 var lx=px(box,0.068),ly=py(box,0.464);
 var rx=px(box,0.536),ry=py(box,0.491);

 opacityLayer(c,runningOn?1:0,'lighter',function(){
  // Subtle forward-left studio beam cones
  var lCone=c.createLinearGradient(lx,ly,lx-64,ly+26);
  lCone.addColorStop(0,'rgba(220,242,255,0.54)');
  lCone.addColorStop(0.42,'rgba(165,212,252,0.22)');
  lCone.addColorStop(1,'rgba(120,175,235,0)');
  c.beginPath();c.moveTo(lx+2,ly-4);c.lineTo(lx-62,ly+6);c.lineTo(lx-54,ly+44);c.lineTo(lx+4,ly+9);c.closePath();
  c.fillStyle=lCone;c.fill();

  var rCone=c.createLinearGradient(rx,ry,rx-82,ry+38);
  rCone.addColorStop(0,'rgba(228,246,255,0.62)');
  rCone.addColorStop(0.36,'rgba(174,218,255,0.26)');
  rCone.addColorStop(1,'rgba(120,175,235,0)');
  c.beginPath();c.moveTo(rx-4,ry-5);c.lineTo(rx-84,ry+12);c.lineTo(rx-66,ly+62);c.lineTo(rx+6,ry+10);c.closePath();
  c.fillStyle=rCone;c.fill();

  // Crisp cool-white LED projector glows
  radialGlow(c,rx,ry,18,12,[
   [0,'rgba(255,255,255,0.95)'],[0.34,'rgba(202,235,255,0.58)'],[1,'rgba(130,190,255,0)']
  ]);
  radialGlow(c,lx,ly,13,10,[
   [0,'rgba(255,255,255,0.90)'],[0.36,'rgba(196,232,255,0.52)'],[1,'rgba(130,190,255,0)']
  ]);
  // Signature U-shaped halo DRL rings
  c.lineCap='round';c.lineJoin='round';
  c.beginPath();
  c.moveTo(px(box,0.478),py(box,0.494));
  c.quadraticCurveTo(px(box,0.538),py(box,0.530),px(box,0.600),py(box,0.456));
  c.strokeStyle='#eef9ff';c.lineWidth=1.7;c.stroke();
  c.beginPath();c.arc(rx,ry,4.5,0.2,Math.PI*0.95);
  c.strokeStyle='#ffffff';c.lineWidth=1.4;c.stroke();
  // Subtle 2016 GT illuminated grille surround wings
  tracePoly(c,box,[0.106,0.484, 0.144,0.610, 0.242,0.665, 0.368,0.614, 0.448,0.494],false);
  c.strokeStyle='rgba(220,242,255,0.48)';c.lineWidth=1.5;c.stroke();
 });

 opacityLayer(c,highBeam?1:0,'lighter',function(){
  // Stronger, longer high-beam cones + illuminated inner projectors
  var rLong=c.createLinearGradient(rx,ry,rx-108,ry+32);
  rLong.addColorStop(0,'rgba(242,250,255,0.82)');
  rLong.addColorStop(0.35,'rgba(186,226,255,0.42)');
  rLong.addColorStop(1,'rgba(120,180,245,0)');
  c.beginPath();c.moveTo(rx-4,ry-7);c.lineTo(rx-108,ry-6);c.lineTo(rx-96,ry+64);c.lineTo(rx+6,ry+11);c.closePath();
  c.fillStyle=rLong;c.fill();

  radialGlow(c,rx-4,ry+1,28,19,[
   [0,'rgba(255,255,255,0.98)'],[0.25,'rgba(206,238,255,0.74)'],[0.62,'rgba(136,196,255,0.26)'],[1,'rgba(100,165,255,0)']
  ]);
  radialGlow(c,lx,ly,20,15,[
   [0,'rgba(255,255,255,0.96)'],[0.28,'rgba(200,234,255,0.66)'],[1,'rgba(100,165,255,0)']
  ]);
  c.beginPath();c.arc(rx-4,ry+1,3.3,0,TURN);c.arc(lx+1,ly,2.6,0,TURN);
  c.fillStyle='#ffffff';c.fill();
 });

 opacityLayer(c,fogLights?1:0,'lighter',function(){
  var flx=px(box,0.048),fly=py(box,0.740);
  var frx=px(box,0.534),fry=py(box,0.768);
  radialGlow(c,frx,fry,15,10,[
   [0,'rgba(255,255,255,0.96)'],[0.36,'rgba(204,234,255,0.60)'],[1,'rgba(140,198,255,0)']
  ]);
  radialGlow(c,flx,fly,12,9,[
   [0,'rgba(255,255,255,0.92)'],[0.38,'rgba(200,232,255,0.54)'],[1,'rgba(140,198,255,0)']
  ]);
  c.beginPath();c.arc(frx,fry,2.3,0,TURN);c.arc(flx,fly,2.0,0,TURN);
  c.fillStyle='#ffffff';c.fill();
 });

 // Visible far-right corner of rear taillight
 opacityLayer(c,brakeLights?1:(runningOn||parking)?0.45:0,'lighter',function(){
  var tx=px(box,0.962),ty=py(box,0.306);
  radialGlow(c,tx,ty,brakeLights?14:8,brakeLights?10:6,[
   [0,'rgba(255,40,48,0.88)'],[0.5,'rgba(235,20,34,0.36)'],[1,'rgba(180,0,18,0)']
  ]);
 });
}

function drawFront34Overlays(c,box,s){
 if(s.missing)return;
 var ru=s.lang==='ru';
 var pillX=782,pillY=140;
 var steer=s.steering||0;
 if(steer!==0){
  var fx=px(box,F34_FRONT_WHEEL.cx),fy=py(box,F34_FRONT_WHEEL.cy+F34_FRONT_WHEEL.ry)+7;
  c.save();c.lineCap='round';
  c.beginPath();c.moveTo(fx-10,fy);c.lineTo(fx+10,fy);
  var tip=fx+steer*13;
  c.moveTo(tip-steer*4,fy-3);c.lineTo(tip,fy);c.lineTo(tip-steer*4,fy+3);
  c.strokeStyle='#38bdf8';c.lineWidth=1.6;c.stroke();c.restore();
  drawStatusPill(c,pillX,pillY,steer<0?(s.lang==='uk'?'КЕРМО ЛІВОРУЧ':ru?'РУЛЬ ВЛЕВО':'STEER LEFT'):(s.lang==='uk'?'КЕРМО ПРАВОРУЧ':ru?'РУЛЬ ВПРАВО':'STEER RIGHT'),'#38bdf8');
 }
}

function drawFront34Floor(c,box,lowBeam,highBeam,fogLights){
 radialGlow(c,box.x+box.w*0.5,box.y+box.h*0.92,box.w*0.72,box.h*0.28,[
  [0,'rgba(72,78,89,0.28)'],[0.52,'rgba(44,48,56,0.16)'],[1,'rgba(5,6,8,0)']
 ]);
 radialGlow(c,box.x+box.w*0.5,box.y+box.h*0.93,box.w*0.46,box.h*0.12,[
  [0,'rgba(0,0,0,0.90)'],[0.65,'rgba(0,0,0,0.58)'],[1,'rgba(0,0,0,0)']
 ]);
 var spill=highBeam?0.92:lowBeam&&fogLights?0.80:fogLights?0.64:lowBeam?0.52:0;
 opacityLayer(c,spill,'lighter',function(){
  radialGlow(c,box.x+box.w*0.5,box.y+box.h*0.96,box.w*0.58,box.h*0.20,[
   [0,'rgba(198,230,255,0.48)'],[0.52,'rgba(130,184,235,0.24)'],[1,'rgba(90,140,200,0)']
  ]);
 });
}

function drawMazda6GT(c,s,images,mode){
 var view=normalizeGTView(s.gtView);
 var box=GT_VIEW_BOXES[view];
 var lowBeam=!s.missing&&s.light==='low';
 var highBeam=!s.missing&&s.light==='high';
 var runningOn=lowBeam||highBeam;
 var fogLights=!s.missing&&s.fog&&!highBeam;
 var brakeLights=!s.missing&&s.brake;
 var steer=s.missing?0:(s.steering||0);
 var wheelImg=images&&images.gtWheel;

 c.save();
 if(view==='rear34'){
  var baseImg=images&&images.gtBase;
  drawStudioFloor(c,box,lowBeam,highBeam,fogLights,brakeLights,s.light==='parking'&&!s.missing);
  if(mode==='night')c.globalAlpha=.61;
  if(baseImg&&(baseImg.naturalWidth||baseImg.width))c.drawImage(baseImg,box.x,box.y,box.w,box.h);
  drawWheelLayer(c,box,wheelImg,REAR_WHEEL,0);
  drawWheelLayer(c,box,wheelImg,FRONT_WHEEL,steer);
  c.globalAlpha=1;
  drawHeadlightBeams(c,box,runningOn,highBeam,fogLights);
  drawRearLighting(c,box,runningOn||s.light==='parking',brakeLights);
  drawBodyStatusOverlays(c,box,s);
 }else{
  var f34Img=images&&images.gtFront34;
  drawFront34Floor(c,box,lowBeam,highBeam,fogLights);
  if(mode==='night')c.globalAlpha=.61;
  if(f34Img&&(f34Img.naturalWidth||f34Img.width))c.drawImage(f34Img,box.x,box.y,box.w,box.h);
  drawWheelLayer(c,box,wheelImg,F34_REAR_WHEEL,0);
  drawWheelLayer(c,box,wheelImg,F34_FRONT_WHEEL,steer);
  c.globalAlpha=1;
  drawFront34Lighting(c,box,runningOn,highBeam,fogLights,brakeLights,s.light==='parking');
  drawFront34Overlays(c,box,s);
 }
 c.restore();
}

// Use the main dashboard coordinates. Do not clear or translate the instrument cluster.
function drawMazda6GTWipers(c,phase,view){
 var v=normalizeGTView(view);
 var box=GT_VIEW_BOXES[v];
 c.save();
 c.lineCap='round';c.lineJoin='round';

 var blades=v==='rear34'?[
  {x0:0.796,y0:0.246, rx:0.752,ry:0.236, tx:0.712,ty:0.118},
  {x0:0.816,y0:0.260, rx:0.774,ry:0.248, tx:0.736,ty:0.138}
 ]:[
  {x0:0.460,y0:0.278, rx:0.305,ry:0.268, tx:0.372,ty:0.088},
  {x0:0.655,y0:0.282, rx:0.500,ry:0.272, tx:0.580,ty:0.082}
 ];
 // Subtle translucent sky-blue windshield wipe wedge behind each sweeping blade
 if(phase>0.04){
  for(var t=0;t<blades.length;t++){
   var tb=blades[t];
   var bx0=px(box,tb.x0),by0=py(box,tb.y0);
   var rx1=px(box,tb.rx),ry1=py(box,tb.ry);
   var cx1=px(box,tb.rx+(tb.tx-tb.rx)*phase),cy1=py(box,tb.ry+(tb.ty-tb.ry)*phase);
   c.beginPath();c.moveTo(bx0,by0);c.lineTo(rx1,ry1);c.lineTo(cx1,cy1);c.closePath();
   c.fillStyle='rgba(56,189,248,'+(0.10+0.14*phase).toFixed(2)+')';
   c.fill();
  }
 }
 // Two sleek dark wiper blades with bright metallic edge highlight
 for(var i=0;i<blades.length;i++){
  var b=blades[i];
  var x0=px(box,b.x0),y0=py(box,b.y0);
  var x1=px(box,b.rx+(b.tx-b.rx)*phase),y1=py(box,b.ry+(b.ty-b.ry)*phase);
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);
  c.strokeStyle='#0d1218';c.lineWidth=2.8;c.stroke();
  c.beginPath();c.moveTo(x0+(x1-x0)*0.22,y0+(y1-y0)*0.22);c.lineTo(x1,y1);
  c.strokeStyle='#bae6fd';c.lineWidth=1.15;c.stroke();
 }
 c.restore();
}
var COLD_ENGINE_LIMIT_C=50;
var COOLANT_WARNING_LIMIT_C=105;
var OVERHEAT_LIMIT_C=110;
var GT_DIAL_OFFSET_Y=25;
var COOLANT_ICON_POSITION={x:267,y:143+GT_DIAL_OFFSET_Y};
var OUTSIDE_ALERT_BOX={x:548,y:78,w:114,h:52};
function outsideIceState(celsius){
 // Allow conversion roundoff at the inclusive 4°C / 39.2°F boundary.
 return celsius==null||!isFinite(celsius)||celsius>4+1e-9?'normal':celsius<=0?'freezing':'frost';
}

(function(root){
'use strict';
var PI=Math.PI, W=800,H=480;
var designs=[
 ['01','Grand Touring II','Premium / asymmetric','Премиум / асимметрия','#ff7578','#050608','mid','gt'],
 ['14','Powertrain X','Cutaway powertrain dashboard','Полупрозрачный кузов и силовая установка','#cba7ff','#241d3a','ghost','xray'],
 ['15','Minimal','Minimal','Минимальный','#ff4358','#050608','mid','minimal']
].map(function(d){return {id:d[0],name:d[1],en:d[2],ru:d[3],accent:d[4],bg:d[5],art:d[6],layout:d[7]};});
var lamps={
 ghost0:[[.021,.546],[.279,.666],[.971,.236]],ghost1:[[.022,.54],[.272,.674],[.969,.242]],ghost2:[[.021,.54],[.305,.666],[.971,.25]],
 cutback0:[[.713,.368],[.964,.375]],cutback1:[[.709,.365],[.962,.373]],cutback2:[[.715,.377],[.965,.37]]
};
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function rgba(hex,a){ var n=parseInt(hex.slice(1),16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'; }
function tx(c,s,x,y,size,color,align,weight,max,min){
 s=String(s);var f=size, low=min||size; c.fillStyle=color;c.textAlign=align||'left';c.textBaseline='middle';
 function font(){c.font=(weight?'bold ':'')+f+'px "Liberation Sans", Arial, sans-serif';}
 font();if(max){while(f>low&&c.measureText(s).width>max){f--;font();}if(c.measureText(s).width>max){var t=s;while(t.length&&c.measureText(t+'…').width>max){t=t.slice(0,-1);}s=t+'…';}}
 c.fillText(s,x,y);
}
function path(c,coords,col,width){c.beginPath();c.moveTo(coords[0],coords[1]);for(var i=2;i<coords.length;i+=2){c.lineTo(coords[i],coords[i+1]);}c.strokeStyle=col;c.lineWidth=width||1;c.stroke();}
function rect(c,x,y,w,h,fill,stroke,r){
 r=Math.min(r||0,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
function arc(c,x,y,r,start,end,col,w){if(end<=start)return;c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=col;c.lineWidth=w;c.lineCap='butt';c.stroke();}
function glow(c,x,y,r,col,a){var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,a));g.addColorStop(.35,rgba(col,a*.60));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
function tr(s,ru,en,uk){return s.lang==='uk'?uk:s.lang==='ru'?ru:en;}
function val(v,suffix){return v==null?'—':String(v)+(suffix||'');}
function speed(s){return s.missing?null:s.speed;}
function unit(s){return s.metric?tr(s,'км/ч','km/h','км/год'):'mph';}
function rpm(s){return s.missing?null:s.displayRpm;}
function gear(s){return s.missing?'—':(s.gear||'—');}
function temp(s,v){return v==null||s.missing?'—':Math.round(s.fahrenheit?v*1.8+32:v)+(s.fahrenheit?'°F':'°C');}
function fuel(s){return s.fuel==null||s.missing?'—':'≈ '+s.fuel+'%';}
function distance(s){return s.trip;}
function coolantColor(s){return s.missing||s.cool==null?'#8493a4':s.cool<50?'#6ebcff':s.cool>110?'#ff646e':s.cool>=105?'#ffd475':'#edf5fa';}
function data(s){return [
 [tr(s,'ОЖ','Coolant','ОР'),temp(s,s.cool),coolantColor(s),'cool'],
 [tr(s,'Впуск','Intake','Впуск'),temp(s,s.intake),'#e7eef4','air'],
 [tr(s,'За бортом','Outside','Зовні'),temp(s,s.outside),'#e7eef4','outside'],
 [tr(s,'Топливо','Fuel','Пальне'),fuel(s),'#e7eef4','fuel']
];}
function metric(c,t,s,row,x,y,w,h,mode){
 var a=t.accent, pad=12, compact=h<45, r=mode==='card'?10:0;
 if(mode==='card'){rect(c,x,y,w,h,rgba(a,.055),rgba(a,.19),r);}
 if(mode==='line'){path(c,[x,y+h-1,x+w,y+h-1],rgba(a,.27),1);}
 if(mode==='bar'){rect(c,x,y,w,h,rgba(a,.075),null,4);rect(c,x,y,3,h,a,null,1);}
 if(compact){
   tx(c,row[0],x+pad,y+h/2,14,'#bac9d7','left',false,w*.50-14,12);
   tx(c,row[1],x+w-pad,y+h/2,19,row[2]||'#eef4fa','right',true,w*.50-12,15);
 }else{
   tx(c,row[0],x+pad,y+16,14,'#bac9d7','left',false,w-24,12);
   tx(c,row[1],x+pad,y+h*.64,Math.min(31,Math.max(19,h*.38)),row[2]||'#eff4f9','left',true,w-24,17);
 }
 if(row[3]==='fuel'&&h>=65){var f=s.missing?0:s.fuel/100;rect(c,x+pad,y+h-9,w-24,3,rgba(a,.15));if(f)rect(c,x+pad,y+h-9,(w-24)*f,3,a);}
}
function metrics(c,t,s,x,y,w,h,cols,mode){
 var arr=data(s), gap=8, rows=Math.ceil(4/cols), cw=(w-(cols-1)*gap)/cols,ch=(h-(rows-1)*gap)/rows;
 arr.forEach(function(row,i){metric(c,t,s,row,x+(i%cols)*(cw+gap),y+Math.floor(i/cols)*(ch+gap),cw,ch,mode);});
}
function number(c,t,s,x,y,w,h,which,sz,align){
 var a=align||'center', xx=a==='left'?x:a==='right'?x+w:x+w/2, label=which==='speed'?unit(s):'RPM';
 var v=which==='speed'?speed(s):rpm(s), col=which==='rpm'?t.accent:'#f3f7fb';
 tx(c,val(v),xx,y+h*.43,sz||Math.min(h*.7,w*.55),col,a,true,w,24);
 tx(c,label,xx,y+h*.86,Math.max(13,Math.min(19,h*.13)),'#a4b3c5',a,false,w,11);
}
function gearBox(c,t,s,x,y,w,h,sz,outline){
 if(outline)rect(c,x,y,w,h,rgba(t.accent,.06),rgba(t.accent,.42),8);
 tx(c,gear(s),x+w/2,y+h*.55,sz||Math.min(h*.67,w*.65),t.accent,'center',true,w-12,20);
}
function tach(c,t,s,x,y,w,h,style){
 var noText=style==='scale';if(noText){style='line';}var a=t.accent,v=rpm(s),f=v===null?0:clamp(s.scaleRpm/8000,0,1),n=style==='segments'?40:32;
 if(!noText){tx(c,'RPM',x,y+10,13,'#a8b6c6','left',true);tx(c,val(v),x+w,y+10,20,a,'right',true,w/2,14);}
 var top=y+(noText?4:26),bh=Math.max(6,h-(noText?20:42));
 if(style==='line'){
  rect(c,x,top,w,bh,rgba(a,.12),null,3);if(f)rect(c,x,top,w*f,bh,a,null,3);
  rect(c,x+w*.8125,top,2,bh,'#ff6973');
 }else{
  var step=w/n;
  for(var i=0;i<n;i++){var on=v!==null&&i/n<f,col=i/n>=.8125?'#ff6873':a,hh=style==='ramp'?bh*(.4+.6*i/(n-1)):bh;rect(c,x+i*step,top+bh-hh,step-2,hh,on?col:rgba(col,.18),null,1);}
 }
 [0,2,4,6,8].forEach(function(k){tx(c,String(k),x+8+(w-16)*k/8,y+h-5,11,'#9aabbc','center');});
}
function parkingIcon(c,x,y,color){
 c.save();c.translate(x,y);c.strokeStyle=color;c.lineWidth=1.7;c.lineCap='round';
 for(var i=0;i<2;i++){
  c.beginPath();c.moveTo(8,-7);c.bezierCurveTo(0,-7,0,7,8,7);c.closePath();c.stroke();
  for(var j=-1;j<=1;j++){path(c,[11,j*4,15,j*6],color,1.6);}
  c.scale(-1,1);
 }
 c.restore();
}
function icon(c,kind,x,y,color){
 if(kind==='parking'){parkingIcon(c,x,y,color);return;}
 c.save();c.translate(x,y);
 if(kind==='brake'){arc(c,0,0,9,0,PI*2,color,1.8);arc(c,0,0,13,PI*.75,PI*1.25,color,1.5);arc(c,0,0,13,-PI*.25,PI*.25,color,1.5);path(c,[0,-4,0,2],color,2);rect(c,-1,4,2,2,color);}
 else if(kind==='wiper'){path(c,[-12,5,-10,-7,10,-7,12,5,-12,5],color,1.6);path(c,[-5,5,5,-5],color,2);}
 else {path(c,[-12,-6,-5,-9,0,-6,0,6,-5,9,-12,6,-12,-6],color,1.6);for(var i=0;i<3;i++){var yy=-5+i*5;path(c,[4,yy,12,yy+(kind==='low'?3:0)],color,1.6);}if(kind==='fog'){path(c,[8,-8,6,-4,9,0,7,4,9,8],color,1);}}
 c.restore();
}
function lightStrip(c,t,s,x,y,w,h,style){
 var names=[['low',lampLabel(s),!s.missing&&(s.light==='low'||s.light==='parking')],['high',tr(s,'Дальний','High beam','Дальнє'),!s.missing&&s.light==='high'],['fog',tr(s,'ПТФ','Fog','ПТФ'),!s.missing&&s.fog&&s.light!=='high'],['brake',tr(s,'Тормоз','Brake','Гальмо'),!s.missing&&s.brake],['wiper',tr(s,'Дворники','Wipers','Двірники'),!s.missing&&s.wiper]],gap=4,cw=(w-4*gap)/5;
 names.forEach(function(n,i){var xx=x+i*(cw+gap),col=n[2]?(n[0]==='brake'?'#ff737e':n[0]==='high'?'#89baff':n[0]==='fog'?'#b4e7cc':t.accent):'#788899';if(style==='tile')rect(c,xx,y,cw,h,n[2]?rgba(col,.12):'rgba(255,255,255,.025)',rgba(col,.19),6);icon(c,i===0&&s.light==='parking'?'parking':n[0],xx+cw/2,y+Math.min(16,h*.34),col);if(h>=42)tx(c,s.missing||s.unknown[n[0]]?'—':(cw<55?[tr(s,'Ближ.','Low','Ближ.'),tr(s,'Дальн.','High','Дальн.'),tr(s,'ПТФ','Fog','ПТФ'),tr(s,'Стоп','Brake','Стоп'),tr(s,'Дворн.','Wipe','Двірн.')][i]:n[1]),xx+cw/2,y+h-11,11,col,'center',true,cw-6,10);});
}
function drawPowertrainCar(c,t,s,images,x,y,w,h){
 var asset=(s.rear?'cutback':'ghost')+(s.model||0);
 var im=images[asset];if(!im||!(im.width||im.naturalWidth)){tx(c,tr(s,'Изображение недоступно','Vehicle artwork unavailable','Зображення недоступне'),x+w/2,y+h/2,15,'#bac9d7','center',false,w-16);return;}
 var iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,k=Math.min(w/iw,h/ih),ww=iw*k,hh=ih*k,xx=x+(w-ww)/2,yy=y+(h-hh)/2;
 c.save();
 var g=c.createRadialGradient(x+w/2,y+h*.80,4,x+w/2,y+h*.80,w*.44);g.addColorStop(0,rgba(t.accent,.13));g.addColorStop(1,rgba(t.accent,0));c.fillStyle=g;c.fillRect(x,y,w,h);
 c.globalAlpha=.82;c.drawImage(im,xx,yy,ww,hh);c.globalAlpha=1;
 var pts=lamps[asset]||[];
 if(!s.missing){pts.forEach(function(p,i){var rear=s.rear||i>=2,active=rear?(s.brake||!!s.light):!!s.light;if(!active)return;var color=rear?'#ff364e':s.light==='high'?'#a4d1ff':'#e6f6ff';glow(c,xx+p[0]*ww,yy+p[1]*hh,Math.max(10,ww*(rear?.037:.044)),color,rear&&s.brake?.95:.76);});}
 c.restore();
}
function background(c,t){
 if(t.layout==='minimal'){c.fillStyle='#050608';c.fillRect(0,0,800,480);return;}
 if(t.layout==='gt'){
  c.fillStyle='#050608';c.fillRect(0,0,800,480);
  var spotlight=c.createRadialGradient(550,245,12,550,245,246);
  spotlight.addColorStop(0,'rgba(65,71,81,.40)');
  spotlight.addColorStop(.48,'rgba(52,57,66,.23)');
  spotlight.addColorStop(1,'rgba(52,57,66,0)');
  c.fillStyle=spotlight;c.fillRect(0,48,800,388);
  return;
 }
 c.fillStyle='#090f17';c.fillRect(0,0,800,480);
 var g=c.createRadialGradient(560,152,3,560,152,540);g.addColorStop(0,rgba(t.accent,.12));g.addColorStop(1,rgba(t.accent,0));c.fillStyle=g;c.fillRect(0,48,800,390);
}
var tabRu=['Обзор','Динамика','Системы','Сервис','SMDB'],tabUk=['Огляд','Динаміка','Системи','Сервіс','SMDB'],tabEn=['Overview','Dynamics','Systems','Service','SMDB'];
function musicDisplay(c,track){
 var x=146,y=24,textX=x+39,textLimit=400;
 var title=track.trim(),divider=title.indexOf('·'),artist='';
 if(divider>0&&title.slice(divider+1).trim()){
  artist=' · '+title.slice(divider+1).trim();
  title=title.slice(0,divider).trim();
 }
 c.save();
 c.font='14px "Liberation Sans", Arial, sans-serif';
 var artistWidth=Math.min(156,c.measureText(artist).width);
 c.font='bold 14px "Liberation Sans", Arial, sans-serif';
 var titleWidth=Math.min(textLimit-artistWidth,c.measureText(title).width);
 c.beginPath();c.lineCap='round';c.lineWidth=2.6;c.strokeStyle='#ff505b';
 var bars=[7,17,11,15,5];
 for(var i=0;i<bars.length;i++){
  var barX=x+14+i*4,half=bars[i]/2;
  c.moveTo(barX,y-half);c.lineTo(barX,y+half);
 }
 c.stroke();
 tx(c,title,textX,y,14,'#eaeaea','left',true,titleWidth,14);
 if(artist)tx(c,artist,textX+titleWidth,y,14,'#8a8e95','left',false,artistWidth,14);
 c.restore();
}
function settingsGear(c,x,y){
 c.save();c.translate(x,y);
 c.beginPath();
 var pitch=PI/4;
 for(var i=0;i<8;i++){
  var a=i*pitch,steps=[[-.29,8.5],[-.16,11.75],[.16,11.75],[.29,8.5]];
  for(var j=0;j<steps.length;j++){
   var angle=a+steps[j][0],radius=steps[j][1];
   if(i===0&&j===0)c.moveTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
   else c.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
  }
 }
 c.closePath();
 c.moveTo(3.4,0);c.arc(0,0,3.4,0,PI*2);
 c.strokeStyle='#a5a8b1';c.lineWidth=1.85;c.lineJoin='round';c.stroke();
 c.restore();
}
function chrome(c,t,s){
 var night=t.layout!=='xray';
 var overview=night&&!s.tab,tabY=overview?362:436;
 rect(c,0,0,800,48,night?'#08090c':'#080d15');path(c,[0,47,800,47],night?'#252931':rgba(t.accent,.34));
 path(c,[28,15,18,24,28,33],'#e3ebf3',2.5);
 tx(c,'MAZDA6',48,24,18,'#edf4fa','left',true);
 if(s.missing||!s.music){tx(c,s.status,158,24,15,s.missing?'#ffc6a8':'#bfc0c8','left',true,360);}
 else if(s.music){
  if(night)musicDisplay(c,s.track||'');
  else{tx(c,'♫',158,24,17,t.accent,'left',true);tx(c,s.track,184,24,15,'#e0e8ef','left',true,360,13);}
 }
 if(night){
  var stamp=String(s.clock||'').split(/\s*·\s*/);
  if(stamp.length===2)tx(c,stamp[0],670,24,13,'#bfc0c8','right',false,78,12);
  tx(c,stamp[stamp.length-1],stamp.length===2?681:666,24,18,'#f3f5fa',stamp.length===2?'left':'center',true,stamp.length===2?56:145,13);
 }
 if(night)settingsGear(c,770,24);
 else{
  rect(c,640,12,97,24,rgba(t.accent,.10),rgba(t.accent,.28),5);
  tx(c,s.clock,688.5,24,12,t.accent,'center',true);
  c.save();c.translate(770,24);arc(c,0,0,8,0,PI*2,t.accent,2);arc(c,0,0,3,0,PI*2,t.accent,1.5);for(var i=0;i<8;i++){var a=i*PI/4;path(c,[Math.cos(a)*8,Math.sin(a)*8,Math.cos(a)*12,Math.sin(a)*12],t.accent,2);}c.restore();
 }
 rect(c,0,overview?406:436,800,overview?74:44,night?(overview||s.showTabs&&!s.settings?'#08090c':'#050608'):'#0b111b');
 if(overview&&!s.settings){
  path(c,[0,406,800,406],'#252931');
  grandTouringStatus(c,s,t.layout==='minimal');
 }
 if(night&&!s.settings){
  var ink=s.showTabs?t.accent:'#e7e8ee';
  var iconY=overview?438:458;
  rect(c,755,iconY-18,40,36,s.showTabs?rgba(t.accent,.12):'#17181e',s.showTabs?rgba(t.accent,.48):'#41424a',7);
  for(var k=0;k<3;k++){
   var y=iconY-6+k*6;
   rect(c,765,y-1,2,2,ink,null,1);path(c,[771,y,784,y],ink,1.6);
  }
 }
 if(night&&(!s.showTabs||s.settings))return;
 if(overview)rect(c,0,tabY,800,44,'#0e0e12');
 path(c,[0,tabY,800,tabY],night?'#252931':'#263746');
 var tabWidth=night&&!overview?150:160;
 for(var j=0;j<5;j++){
  var xx=j*tabWidth,mid=xx+tabWidth/2,sel=(s.tab||0)===j;
  if(sel){rect(c,xx+6,tabY+5,tabWidth-12,34,rgba(t.accent,.11),null,6);rect(c,mid-21,tabY,42,2,t.accent,null,1);}
  tx(c,(s.lang==='en'?tabEn:s.lang==='uk'?tabUk:tabRu)[j],mid,tabY+22,15,sel?t.accent:'#bac9d7','center',sel,tabWidth-10,14);
 }
}
function coolantDialIcon(c,x,y,color){
 c.save();c.translate(x,y);
 rect(c,-11,-11,22,22,'#212126','#383940',5);
 c.beginPath();
  c.moveTo(0,3);c.lineTo(0,-7);
  c.moveTo(-4,-4);c.lineTo(-4,3);
  c.moveTo(4,-4);c.lineTo(4,3);
  c.moveTo(-7,2);c.quadraticCurveTo(-4,6,-1,4);c.quadraticCurveTo(2,2,5,4);c.lineTo(7,5);
  c.moveTo(-7,6);c.quadraticCurveTo(-4,8,-1,6.5);c.quadraticCurveTo(2,5,5,7);
 c.strokeStyle=color;c.lineWidth=1.35;c.lineCap='round';c.lineJoin='round';c.stroke();c.restore();
}
function telemetryIcon(c,kind,x,y,color,warning){
 c.save();c.translate(x,y);
 c.strokeStyle=color;c.lineWidth=1.85;c.lineCap='round';c.lineJoin='round';
 if(warning){c.shadowColor=rgba(color,.46);c.shadowBlur=4;}
 c.beginPath();
 if(kind==='cool'){
  c.moveTo(-2,0);c.lineTo(-2,-8);c.quadraticCurveTo(0,-12,2,-8);c.lineTo(2,0);
  c.moveTo(-11,5);c.quadraticCurveTo(-8,2,-5,5);c.quadraticCurveTo(-2,8,1,5);c.quadraticCurveTo(4,2,7,5);c.quadraticCurveTo(9,7,11,5);
  c.moveTo(-10,10);c.quadraticCurveTo(-8,8,-5,10);c.quadraticCurveTo(-2,13,1,10);c.quadraticCurveTo(4,7,7,10);c.quadraticCurveTo(9,12,10,10);
 }else if(kind==='air'){
  c.moveTo(-11,-5);c.lineTo(5,-5);c.quadraticCurveTo(9,-5,9,-9);
  c.moveTo(-11,0);c.lineTo(11,0);
  c.moveTo(-11,5);c.lineTo(5,5);c.quadraticCurveTo(9,5,9,9);
 }else if(kind==='outside'){
  c.moveTo(-5,2);c.lineTo(-5,-7);c.quadraticCurveTo(-2,-13,1,-7);c.lineTo(1,2);
  c.bezierCurveTo(7,7,0,15,-5,9);c.quadraticCurveTo(-8,6,-5,2);c.closePath();
  c.moveTo(-2,-2);c.lineTo(-2,6);
  c.moveTo(6,-6);c.lineTo(10,-6);c.moveTo(6,-1);c.lineTo(9,-1);
 }else if(kind==='fuel'){
  c.moveTo(-11,10);c.lineTo(3,10);
  c.moveTo(-9,10);c.lineTo(-9,-9);c.lineTo(1,-9);c.lineTo(1,10);
  c.moveTo(-9,-2);c.lineTo(1,-2);
  c.moveTo(1,3);c.lineTo(4,3);c.lineTo(4,6);c.quadraticCurveTo(8,11,10,6);c.lineTo(10,-3);c.lineTo(6,-7);
 }
 c.stroke();c.restore();
}
// Appearance only. Never derive drive mode from RPM or selector position.
var gtColors={
 normal:{rim:'#e0d1c6',band:'#383338',hub:'#171b24',accent:'#ff394c',text:'#f3f8fc',gear:'#212229'},
 cold:{rim:'#a2e1ff',band:'#124371',hub:'#0b3454',accent:'#43c8ff',text:'#effbff',gear:'#103b5b'},
 sport:{rim:'#ff4851',band:'#781223',hub:'#520c1b',accent:'#ff303e',text:'#fff7f6',gear:'#a11021'},
 night:{rim:'#586881',band:'#192031',hub:'#101728',accent:'#d56963',text:'#c1cee2',gear:'#1a2233'}
};
function gtAppearance(s){
 if(s.appearance==='normal'||s.appearance==='night')return s.appearance;
 if(s.missing)return 'normal';
 if(typeof s.cool==='number'&&isFinite(s.cool)&&s.cool<COLD_ENGINE_LIMIT_C&&s.rpm>0)return 'cold';
 if(s.sport===true)return 'sport';
 return s.light==='low'||s.light==='high'?'night':'normal';
}
function gtAtmosphere(c,s,mode){
 if(mode==='normal')return;
 var sport=mode==='sport',cold=mode==='cold';
 var color=sport?'#ff122c':cold?'#208eda':'#395094';
 radialGlow(c,147,230,178,182,[[0,rgba(color,.27)],[.7,rgba(color,.12)],[1,rgba(color,0)]]);
 radialGlow(c,525,307,234,51,[[0,rgba(color,sport ? .62:.3)],[.65,rgba(color,sport ? .3:.12)],[1,rgba(color,0)]]);
 if(sport){
  for(var i=0;i<3;i++){
   var x=35+i*10;
   path(c,[x,95,x+10,77],rgba(color,.35+i*.3),6);
  }
 }
}
function coldExhaust(c,s){
 if(!s.rear||s.speed!==0||typeof s.outside!=='number'||!isFinite(s.outside)||s.outside>4)return;
 // Reuse the current paint cadence. Never request an extra dashboard frame.
 var phase=s.motion?Math.sin((s.time||0)/650):0;
 function plume(x,y){
  var tint='#cee5f6';
  radialGlow(c,x-9,y+2,17,6,[[0,rgba(tint,.54)],[1,rgba(tint,0)]]);
  radialGlow(c,x-25,y+4+phase*2,23,11,[[0,rgba(tint,.31)],[1,rgba(tint,0)]]);
  radialGlow(c,x-40,y+phase*4,24,15,[[0,rgba(tint,.18)],[1,rgba(tint,0)]]);
 }
 plume(350,302);plume(441,306);
}

var dialFace=null,dialMode=null;
function grandTouringDial(c,s,mode){
 var colors=gtColors[mode],sport=mode==='sport',cold=mode==='cold',dim=mode==='night';
 if(dialMode!==mode){dialFace=null;dialMode=mode;}
 c.save();c.translate(0,GT_DIAL_OFFSET_Y);
 var silver='#e7e8ee',muted='#bfc0c8',cx=149,cy=216,r=124,start=PI*.75,span=PI*1.5,redline=.8125,rev=rpm(s);
 var progress=rev===null?0:clamp(s.scaleRpm/8000,0,1);
 if(!dialFace&&typeof document!=='undefined'){
  try{
   var tile=document.createElement('canvas');
   tile.width=tile.height=264;
   var face=tile.getContext('2d');
   if(face&&face!==c){
    face.translate(-17,-84);
    paintDialFace(face);
    dialFace=tile;
   }
  }catch(ignore){dialFace=null;}
 }
 if(dialFace)c.drawImage(dialFace,17,84);
 else paintDialFace(c);
 function paintDialFace(c){
 var bezel=c.createLinearGradient(0,cy-r,0,cy+r);
 bezel.addColorStop(0,colors.rim);bezel.addColorStop(.46,mode==='normal'?'#978783':colors.band);bezel.addColorStop(1,mode==='normal'?'#5c5357':colors.hub);
 var band=c.createLinearGradient(0,cy-r,0,cy+r);
 band.addColorStop(0,colors.band);band.addColorStop(.34,mode==='normal'?'#3c373c':colors.band);band.addColorStop(.72,mode==='normal'?'#28262c':colors.hub);band.addColorStop(1,'#141319');
 var redBand=c.createRadialGradient(cx,cy,77,cx,cy,124);
 redBand.addColorStop(0,'#6a101b');redBand.addColorStop(.65,'#a61e29');redBand.addColorStop(1,'#c52b31');
 arc(c,cx,cy,r+3,start,start+span,'#19171d',4);
 arc(c,cx,cy,100,start,start+span,band,46);
 arc(c,cx,cy,100,start+span*redline,start+span,redBand,46);
 arc(c,cx,cy,r-3,start,start+span,'#151419',1.5);
 arc(c,cx,cy,r-3,start+span*redline,start+span,'#ff575a',2);
 arc(c,cx,cy,r,start,start+span,bezel,2.8);

 var hub=c.createLinearGradient(0,cy-77,0,cy+77);
 hub.addColorStop(0,colors.hub);hub.addColorStop(1,'#09090d');
 c.beginPath();c.arc(cx,cy,76,0,PI*2);c.fillStyle=hub;c.fill();
 arc(c,cx,cy,76,0,PI*2,'#121217',4);
 arc(c,cx,cy,74,0,PI*2,bezel,1.7);
 for(var tick=0;tick<=80;tick++){
  var fraction=tick/80,at=start+span*fraction,dx=Math.cos(at),dy=Math.sin(at);
  if(tick%5!==0)path(c,[cx+dx*115,cy+dy*115,cx+dx*118,cy+dy*118],fraction>=redline?'#ff9a9a':'#b4a9a9',1.1);
 }
 for(var mark=0;mark<=80;mark+=5){
  var angle=start+span*mark/80,major=mark%10===0,inner=r-(major?15:9);
  var mx=Math.cos(angle),my=Math.sin(angle);
  path(c,[cx+mx*inner,cy+my*inner,cx+mx*120,cy+my*120],major?'#f3ebe4':'#c9bdbc',major?2.5:1.5);
  if(major){
   c.save();c.font='italic bold 22px "Liberation Sans", Arial, sans-serif';
   c.fillStyle=dim?'#a1adc2':cold?'#e8f7ff':'#fff3e8';c.textAlign='center';c.textBaseline='middle';
   c.fillText(String(mark/10),cx+mx*94,cy+my*94);c.restore();
  }
 }
 }
 if(rev!==null){
  var needle=start+span*progress,nx=Math.cos(needle),ny=Math.sin(needle);
  // Two short strokes for the halo, without a canvas blur or extra frame loop.
  arc(c,cx,cy,119,start,needle,rgba(colors.accent,.28),sport?10:7);
  if(sport){
   for(var n=0;n<64&&n/64<progress;n++)arc(c,cx,cy,81,start+span*n/64,start+span*(n+.67)/64,'#ff5661',5);
  }
  arc(c,cx,cy,119,start,needle,progress>=redline?'#ff9c8b':colors.accent,sport?4:2);
  var needleLine=[cx+nx*77,cy+ny*77,cx+nx*122,cy+ny*122];
  path(c,needleLine,'#341218',7);path(c,needleLine,cold&&progress<redline?'#75e1ff':'#ff4d55',sport?5:3.5);
  path(c,[cx+nx*114,cy+ny*114,cx+nx*122,cy+ny*122],cold&&progress<redline?'#ebfaff':'#ffafb0',1.5);
 }
 if(cold||dim){
  var caption=cold?tr(s,'ПРОГРЕВ','COLD START','ПРОГРІВ'):tr(s,'НОЧЬ','NIGHT','НІЧ');
  tx(c,caption,cx,49,14,cold?'#71d3ff':'#99abce','center',true);
 }
 tx(c,'×1000',cx,cy-r-17,12,muted,'center');
 tx(c,unit(s).toUpperCase(),cx,171.625,12,muted,'center',true);
 tx(c,val(speed(s)),cx,211.625,68,colors.text,'center',true,135,53);
 rect(c,cx-29,242.625,58,34,s.gearFlash?'#701522':colors.gear,s.gearFlash?'#ff5562':'#32333c',5);
 tx(c,gear(s),cx,259.625,28,silver,'center',true,50,22);
 var formattedRev=rev===null?'—':String(rev).replace(/\B(?=(\d{3})+(?!\d))/g,s.lang!=='en'?'\u00a0':',');
 var revUnit=tr(s,'об/мин','RPM','об/хв'),revFont='bold 20px "Liberation Sans", Arial, sans-serif',unitFont='12px "Liberation Sans", Arial, sans-serif';
 c.save();
 c.font=revFont;var digitsWidth=c.measureText(formattedRev).width;
 c.font=unitFont;var revX=cx-(digitsWidth+5+c.measureText(revUnit).width)/2;
 c.textAlign='left';c.textBaseline='alphabetic';
 c.fillStyle=muted;c.fillText(revUnit,revX+digitsWidth+5,316);
 c.font=revFont;c.fillStyle=progress>=redline?'#ff9a93':silver;c.fillText(formattedRev,revX,316);
 c.restore();
 if(sport){
  var sportY=337;
  tx(c,'SPORT',cx,sportY,13,'#ff5963','center',true);
  path(c,[cx-46,sportY,cx-29,sportY],'#ec243d',2);path(c,[cx+29,sportY,cx+46,sportY],'#ec243d',2);
 }
 if(progress>=redline)tx(c,tr(s,'Высокие обороты','High RPM','Високі оберти'),cx,sport?360:329,14,'#ff9a93','center',true);
 c.restore();
}
function grandTouringSignalIcon(c,kind,x,y,color,bold,glowing){
 c.save();c.translate(x,y);
 c.strokeStyle=color;c.lineWidth=bold?2.25:1.45;c.lineCap='round';c.lineJoin='round';
 if(glowing){

   c.shadowColor=rgba(color,.55);c.shadowBlur=5;
 }
 c.beginPath();
 if(kind==='low'||kind==='high'||kind==='fog'){
  c.moveTo(3,-8.3);c.bezierCurveTo(8,-8.2,14,-4.9,14,0);
  c.bezierCurveTo(14,4.9,8,8.2,3,8.3);
  c.quadraticCurveTo(1.6,8.3,1.1,6.7);
  c.quadraticCurveTo(-.8,0,1.1,-6.7);
  c.quadraticCurveTo(1.6,-8.3,3,-8.3);c.closePath();
  if(kind==='fog'){
   c.moveTo(-13.3,-2);c.lineTo(-3.1,-4.4);
   c.moveTo(-13.3,4.4);c.lineTo(-3.1,2);
   c.moveTo(-10.2,-8);c.bezierCurveTo(-13,-2.9,-13,2.9,-10.2,8);
   c.moveTo(-4.4,-8);c.bezierCurveTo(-7.2,-2.9,-7.2,2.9,-4.4,8);
  }else{
   var count=kind==='low'?4:5;
   for(var i=0;i<count;i++){
    var beamY=(i-(count-1)/2)*3.55;
    c.moveTo(-13.6,beamY+(kind==='low'?2.4:0));
    c.lineTo(-4.1,beamY-(kind==='low'?2.4:0));
   }
  }
 }else if(kind==='brake'){
  c.arc(-.8,0,9.6,PI*.23,PI*1.58);
  c.moveTo(4.5,0);c.arc(-.8,0,5.3,0,PI*2);
  c.moveTo(1.4,0);c.arc(-.8,0,2.2,0,PI*2);
  c.stroke();
  c.beginPath();c.moveTo(2,-10);
  c.bezierCurveTo(10,-8.5,13,1.7,8,7);
  c.lineTo(5,4.8);c.quadraticCurveTo(8.6,0,5,-4.5);
  c.lineTo(2,-6);c.closePath();c.fillStyle=color;c.fill();
  c.restore();return;
 }else if(kind==='wiper'){
  c.moveTo(-8,-6);c.quadraticCurveTo(0,-9,8,-6);
  c.moveTo(-10,-5);c.lineTo(-14,-2);c.lineTo(-7.3,6);c.lineTo(-5,5);
  c.moveTo(10,-5);c.lineTo(14,-2);c.lineTo(7.3,6);c.lineTo(5,5);
  c.moveTo(-4.7,4.2);c.quadraticCurveTo(0,2.8,4.7,4.2);
  c.stroke();
  c.beginPath();c.moveTo(-4,8);c.lineTo(-12.4,-9.5);c.moveTo(4,8);c.lineTo(12.4,-9.5);
  c.lineWidth=2.25;c.stroke();
  rect(c,-5.5,8,3,2.3,null,color,.25);rect(c,2.5,8,3,2.3,null,color,.25);
  c.restore();return;
 }
 c.stroke();c.restore();
}
function lampLabel(s){
 return s.light==='parking'?tr(s,'Габариты','Parking','Габарити'):tr(s,'Ближний','Low beam','Ближнє');
}
function grandTouringStatus(c,s,compact){
 var signals=[
  ['low',lampLabel(s),s.light==='low'||s.light==='parking','#22c55e'],
  ['high',tr(s,'Дальний','High beam','Дальнє'),s.light==='high','#a4d1ff'],
  ['fog',tr(s,'ПТФ','Fog','ПТФ'),s.fog&&s.light!=='high','#f59e0b'],
  ['brake',tr(s,'Тормоз','Brake','Гальмо'),s.brake,'#ef4444'],
  ['wiper',tr(s,'Дворники','Wipers','Двірники'),s.wiper,'#38bdf8']
 ];
 var slot=0;
 signals.forEach(function(signal,i){
  if(compact){
   if(s.missing||!signal[2]||s.unknown[signal[0]])return;
   i=slot++;
  }
  var x=20+i*110,y=411,w=102,cx=x+w/2;
  var active=!s.missing&&signal[2],accent=signal[3];
  var highBeamOn=active&&signal[0]==='high';
  var ink=active?(highBeamOn?'#f4f3f5':'#ffffff'):'#bfc0c8';
  if(s.missing||s.unknown[signal[0]])tx(c,'—',cx,y+19,16,ink,'center');
  else {
   if(highBeamOn){
    var lamp=c.createLinearGradient(0,y+1,0,y+53);
    lamp.addColorStop(0,'#4b66ff');lamp.addColorStop(1,'#2944d5');
    c.fillStyle=lamp;c.fillRect(cx-44,y+1,88,52);
   }
   if(signal[0]==='low'&&s.light==='parking')parkingIcon(c,cx,y+19,accent);
   else grandTouringSignalIcon(c,signal[0],cx,y+19,highBeamOn?'#ffffff':active?accent:'#a5a8b1',highBeamOn,active&&!highBeamOn);
  }
  tx(c,signal[1],cx,y+42,14,ink,'center',false,w-4,14);
 });
 path(c,[582,414,582,462],'#2d2e34');
 tx(c,tr(s,'За поездку','Trip distance','За поїздку'),726,427,14,'#bfc0c8','right',false,126,14);
 tx(c,distance(s),726,450,20,'#f4f3f5','right',true,126,20);
}
function coolantScale(c,level,color,tone){
 var cx=149,cy=216+GT_DIAL_OFFSET_Y,r=130,start=-.43,end=.27;
 var track=tone==='critical'?'#4f201f':tone==='warm'?'#52361b':'#183653';
 var tick=tone==='critical'?'#b9524a':tone==='warm'?'#b48345':'#487eaa';
 arc(c,cx,cy,r,start,end,track,2);
 for(var i=0;i<=5;i++){
  var a=start+(end-start)*i/5,dx=Math.cos(a),dy=Math.sin(a);
  path(c,[cx+dx*132,cy+dy*132,cx+dx*135,cy+dy*135],i===0||i===5?color:tick,1);
 }
 var fillStart=end-(end-start)*level;
 var strokeScale=1.5;
 arc(c,cx,cy,r,fillStart,end,rgba(color,.14),10*strokeScale);
 arc(c,cx,cy,r,fillStart,end,rgba(color,.36),6*strokeScale);
 arc(c,cx,cy,r,fillStart,end,color,5.3125*strokeScale);
 coolantDialIcon(c,COOLANT_ICON_POSITION.x,COOLANT_ICON_POSITION.y,color);
}
var coldBlue='#38bdf8',temperatureAlerts={
 cold:{color:coldBlue,blur:5,opacity:.28},
 freezing:{color:coldBlue,blur:8,opacity:.48},
 warm:{color:'#f59e0b',blur:5,opacity:.28},
 critical:{color:'#ef4444',blur:8,opacity:.48}
};
// Native sprite pixels. Rear camera sees vehicle right, front sees left.
var bodyContours={
 rear34:{
  frontRight:[342,20,363,23,391,32,421,51,446,72,462,93,465,121,460,160,378,166,381,119,378,86,370,69],
  rearRight:[258,48,278,34,308,24,337,20,365,69,374,88,377,121,374,166,333,169,325,165,311,126,293,95,277,64],
  trunk:[22,65,61,60,134,61,161,64,150,75,146,98,128,119,114,124,40,122,25,116,19,96,34,77]
 },
 front34:{
  frontLeft:[331,72,345,26,355,18,364,19,384,69,389,95,389,160,338,176,340,149,337,108],
  rearLeft:[368,19,385,25,401,39,414,59,429,79,431,106,425,143,416,158,392,160,392,94,388,69]
 }
};
function bodyPanel(c,box,points){
 c.save();c.translate(box.x,box.y);c.scale(box.w/(box===GT_CAR_BOX?540:460),box.h/232);
 c.beginPath();c.moveTo(points[0],points[1]);
 for(var i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();c.lineJoin='round';
 c.fillStyle='rgba(255,12,43,.39)';c.fill();
 c.strokeStyle='rgba(97,0,15,.64)';c.lineWidth=5;c.stroke();
 c.strokeStyle='#ff344b';c.lineWidth=2.6;c.stroke();c.restore();
}
function bodyMap(c,b){
 // Fixed nose-up orientation. Keep the far side readable against headlight spill.
 c.save();c.translate(752,236);
 c.lineJoin='round';c.lineCap='round';
 rect(c,-41,-76,82,152,'rgba(6,8,13,.84)',null,38);
 var metal=c.createLinearGradient(-23,0,23,0);
 metal.addColorStop(0,'#5f6976');metal.addColorStop(.13,'#eef2f7');
 metal.addColorStop(.32,'#9ba5b0');metal.addColorStop(.76,'#cad1da');
 metal.addColorStop(.91,'#fafbff');metal.addColorStop(1,'#66717d');
 c.beginPath();c.moveTo(0,-60);
 c.bezierCurveTo(21,-60,23,-52,23,-31);
 c.bezierCurveTo(21,-6,22,13,23,28);
 c.bezierCurveTo(23,55,21,58,0,58);
 c.bezierCurveTo(-21,58,-23,55,-23,28);
 c.bezierCurveTo(-22,13,-21,-6,-23,-31);
 c.bezierCurveTo(-23,-52,-21,-60,0,-60);
 c.closePath();c.fillStyle=metal;c.fill();
 c.strokeStyle='#c5cedb';c.lineWidth=1;c.stroke();
 // Swept glass, roof and rear window.
 c.beginPath();c.moveTo(-19,-21);c.quadraticCurveTo(0,-32,19,-21);
 c.lineTo(19,22);c.lineTo(14,41);c.quadraticCurveTo(0,45,-14,41);c.lineTo(-19,22);c.closePath();
 c.fillStyle='#101722';c.fill();
 c.beginPath();c.moveTo(-14,-7);c.quadraticCurveTo(0,-12,14,-7);
 c.lineTo(14,25);c.quadraticCurveTo(0,28,-14,25);c.closePath();
 c.fillStyle=metal;c.fill();
 rect(c,-10,-5,20,13,'#283341','#75808e',3);
 path(c,[-15,48,0,50,15,48],'#778190',1);
 function side(sign,front,rear){
  c.save();c.scale(sign,1);
  path(c,[19,-21,14,-7,14,25,17,33],'#bdc7d1',1.3);
  path(c,[14,7,20,7],'#aab4bf',1.7);
  path(c,[14,-47,11,-28],'#edf1f7',1);
  path(c,[18,-45,16,-51,8,-54],'#3d4756',3.8);
  path(c,[18,-46,16,-50,10,-53],'#f5fcff',1.8);
  path(c,[19,45,16,49,9,50],'#522530',2.8);
  path(c,[21,-17,26,-14],'#bec7d3',2.6);
  function leaf(y,open){
   if(open!==true)return;
   c.save();c.translate(0,y);
   c.fillStyle='rgba(255,26,57,.36)';
   c.beginPath();c.moveTo(21,0);c.lineTo(39,13);c.lineTo(36,20);c.lineTo(21,22);c.fill();
   path(c,[22,0,38,12,38,17],'#ff3049',4);
   path(c,[22,-1,38,11],'#ff9ba4',1);
   c.restore();
  }
  leaf(-17,front);leaf(7,rear);c.restore();
 }
 side(-1,b.frontLeft,b.rearLeft);side(1,b.frontRight,b.rearRight);
 if(b.trunk===true){
  rect(c,-16,51,32,12,'rgba(255,26,57,.44)',null,4);
  path(c,[-17,57,-13,64,0,66,13,64,17,57],'#ff3049',4);
  path(c,[-13,63,0,65,13,63],'#ff9ba4',1);
 }
 c.restore();
}
function bodyAlert(c,s){
 if(s.missing)return;
 var b=s.openings;
 // Earlier previews could report an unlocated opening only.
 if(b===undefined&&(s.doorOpen===true||s.trunkOpen===true))b={anyDoor:s.doorOpen,trunk:s.trunkOpen};
 if(!b||(b.stale!==undefined&&b.stale!==false))return;
 var view=normalizeGTView(s.gtView),box=GT_VIEW_BOXES[view];
 var count=0,last='',contours=bodyContours[view];
 function door(key){
  if(b[key]!==true)return;
  count++;last=key;
  if(contours[key])bodyPanel(c,box,contours[key]);
 }
 door('frontLeft');door('frontRight');door('rearLeft');door('rearRight');
 var trunk=b.trunk===true,any=count>0||b.anyDoor===true;
 if(!any&&!trunk)return;
 if(trunk&&contours.trunk)bodyPanel(c,box,contours.trunk);
 var title;
 if(trunk&&count===1)title=tr(s,'Открыты дверь и багажник','Door and trunk open','Відчинено двері й багажник');
 else if(any&&trunk)title=tr(s,'Открыты двери и багажник','Doors and trunk open','Відчинено двері й багажник');
 else if(trunk)title=tr(s,'Открыт багажник','Trunk open','Багажник відчинено');
 else if(count>1)title=tr(s,'Открыто дверей','Doors open','Відчинено дверей')+' · '+count;
 else if(last==='frontLeft')title=tr(s,'Открыта передняя левая дверь','Front left door open','Передні ліві двері відчинено');
 else if(last==='frontRight')title=tr(s,'Открыта передняя правая дверь','Front right door open','Передні праві двері відчинено');
 else if(last==='rearLeft')title=tr(s,'Открыта задняя левая дверь','Rear left door open','Задні ліві двері відчинено');
 else if(last==='rearRight')title=tr(s,'Открыта задняя правая дверь','Rear right door open','Задні праві двері відчинено');
 else title=tr(s,'Открыта дверь','Door open','Двері відчинено');
 if(count||trunk)bodyMap(c,b);
 return title;
}

// Shared by the dashboard and offline preview. One timer, one entry per event.
// Persistent overlays mask timed events without replaying expired messages.
var noticeSpec={
 offline:[0,'#ffb647','Нет данных автомобиля','Vehicle data unavailable','Немає даних авто'],
 fuel:[5000,'#ffb647','Мало топлива','Low fuel','Мало пального'],
 ice:[5000,'#78caff','Возможен гололёд','Ice possible','Можлива ожеледиця'],
 high:[2000,'#719eff','Дальний свет включён','High beam on','Дальнє світло ввімкнено'],
 fog:[2000,'#57dfab','ПТФ включены','Fog lights on','ПТФ увімкнено'],
 sport:[3000,'#ff5159','Режим SPORT включён','Sport mode activated','Режим SPORT увімкнено']
};
function createNotices(redraw){
 var pending=[],seen={},remaining={},timer=null,deadline=0;
 function stop(){
  if(timer!==null)clearTimeout(timer);
  timer=null;deadline=0;
 }
 function reset(){
  stop();pending=[];seen={};
 }
 function expireNotice(){
  timer=null;
  if(pending.length)pending.shift();
  deadline=0;redraw();
 }
 function observe(id,on,priority,now){
  if(on&&!seen[id]){
   remaining[id]=noticeSpec[id][0];
   // Show light changes immediately. Resume interrupted warnings only if still valid.
   if(priority){
    if(deadline){remaining[pending[0]]=deadline-now;stop();}
    pending.unshift(id);
   }else pending.push(id);
  }
  if(!on&&seen[id]){
   var index=pending.indexOf(id);
   if(index===0)stop();
   if(index>=0)pending.splice(index,1);
  }
  seen[id]=on;
 }
 function update(s){
  if(s.missing){reset();return s.unavailable?'offline':null;}
  var now=+new Date(),unknown=s.unknown||{};
  if(deadline&&(now>=deadline||deadline-now>noticeSpec[pending[0]][0])){
   stop();pending.shift();
  }
  observe('fuel',typeof s.fuel==='number'&&s.fuel>=0&&Math.round(s.fuel)<15);
  observe('ice',typeof s.outside==='number'&&outsideIceState(s.outside)!=='normal');
  observe('high',!unknown.high&&s.light==='high',true,now);
  observe('fog',!unknown.fog&&s.light==='low'&&s.fog===true,true,now);
  observe('sport',s.sport===true);
  var id=pending[0];
  if(id&&timer===null){
   var ms=remaining[id];
   deadline=now+ms;timer=setTimeout(expireNotice,ms);
  }
  return id||null;
 }
 return {update:update,reset:reset};
}

// One notification slot below the car. The right edge stays clear of the view control.
function vehicleNotice(c,s,opening){
 var label=opening,ink='#ff5159',spec=noticeSpec[s.notice];
 if(s.missing){
  if(s.notice!=='offline')return;
  label=null;
 }
 if(!s.missing&&!label&&s.epbOn===true){
  label=tr(s,'Стояночный тормоз включён','Parking brake applied','Стоянкове гальмо ввімкнено');
 }else if(!s.missing&&!label&&s.epbOn===false&&s.releaseNotice===true){
  label=tr(s,'Стояночный тормоз отпущен','Parking brake released','Стоянкове гальмо відпущено');
  ink='#c0c6ce';
 }
 if(!label&&spec){
  ink=spec[1];label=tr(s,spec[2],spec[3],spec[4]);
 }
 if(!label)return;
 c.save();c.font='600 20px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=ink;c.fillText(label,500,351,324);c.restore();
}

function grandTouring(c,t,s,images){
 var white='#ffffff',muted='#bfc0c8',iconGray='#a5a8b1';
 var mode=gtAppearance(s);
 gtAtmosphere(c,s,mode);
 grandTouringDial(c,s,mode);
 if(mode==='night'){white='#c0c9d7';muted='#929fb2';iconGray='#8995a6';}
 var readings=data(s);
 var cold=!s.missing&&s.cool!=null&&s.cool<COLD_ENGINE_LIMIT_C;
 var overheat=!s.missing&&s.cool>OVERHEAT_LIMIT_C;
 var coolantWarning=!s.missing&&s.cool>=COOLANT_WARNING_LIMIT_C;
 var coolantAlert=cold?temperatureAlerts.cold:overheat?temperatureAlerts.critical:coolantWarning?temperatureAlerts.warm:null;
 var columns=[298,434,548,662,778];
 if(cold){
  readings[0][0]=tr(s,'ДВС холоден','Cold Engine','Холодний');
  coolantScale(c,clamp(s.cool/COLD_ENGINE_LIMIT_C,0,1),coolantAlert.color,'cold');
 }else if(overheat){
  readings[0][0]=tr(s,'Перегрев','Overheat','Перегрів');
  coolantScale(c,1,coolantAlert.color,'critical');
 }else if(coolantWarning){
  readings[0][0]=tr(s,'Нагрев ОЖ','Coolant warm','Нагрів ОР');
  var warmLevel=clamp((s.cool-COOLANT_WARNING_LIMIT_C)/(OVERHEAT_LIMIT_C-COOLANT_WARNING_LIMIT_C),0,1);
  coolantScale(c,.65+.35*warmLevel,coolantAlert.color,'warm');
 }
 var fuelLevel=s.fuel==null||s.missing?null:clamp(Math.round(s.fuel),0,100);
 var fuelWarning=fuelLevel!==null&&fuelLevel<15;
 var fuelInk='#ffb647';
 var outsideState=s.missing?'normal':outsideIceState(s.outside);
 readings.forEach(function(reading,i){
  var x=columns[i],textX=x+38;
  var activeInk=i===3&&fuelWarning?fuelInk:null;
  if(i)path(c,[x+.5,78,x+.5,119],'rgba(255,255,255,0.08)',1);
  tx(c,reading[0],textX,83,14,muted,'left',false,columns[i+1]-textX-5,14);
  if(i===2&&outsideState!=='normal')outsideAlert(c,s,outsideState);
  else if(i===0&&coolantAlert)drawTemperatureAlert(c,'cool',x+19,textX,reading[1],coolantAlert);
  else{
   telemetryIcon(c,reading[3],x+19,96,activeInk||iconGray,!!activeInk);
   if(i===3&&fuelLevel!==null){
    tx(c,'≈',textX,104,15,muted,'left',true);
    telemetryValue(c,fuelLevel+'%',textX+12,104,white);
   }else telemetryValue(c,reading[1],textX,104,s.missing?muted:white);
  }
  if(i===0&&!s.missing&&s.cool!=null&&isFinite(s.cool)){
   // Decorative Celsius scale, independent of display units.
   rect(c,textX,118,75,3,'#393e48',null,1.5);
   rect(c,textX,118,75*clamp((s.cool+40)/160,0,1),3,coolantAlert?coolantAlert.color:'#b8c5d5',null,1.5);
  }
  if(i===3&&fuelLevel!==null){
   rect(c,textX,118,62,3,'#393e48',null,1.5);
   if(fuelLevel>0)rect(c,textX,118,62*fuelLevel/100,3,activeInk||iconGray,null,1.5);
  }
 });

 drawMazda6GT(c,s,images,mode);
 if(mode==='cold')coldExhaust(c,s);
 if(s.wiper&&s.motion)drawMazda6GTWipers(c,s.wiperPhase,s.gtView);
 var opening=bodyAlert(c,s);
 // Only a known EPB state may produce a parking brake indication.
 if(!s.missing&&(s.epbOn===true||s.epbOn===false))drawParkingBrake(c,s);
 vehicleNotice(c,s,opening);
 c.save();c.translate(725,351);c.scale(.35,.6);vehicleRotateHint(c,0,0,80,s.viewFlash);c.restore();
}
function drawParkingBrake(c,s){
 if(s.epb>0&&s.epb<=1){
  var box=GT_VIEW_BOXES[normalizeGTView(s.gtView)],wheel=s.rear?REAR_WHEEL:F34_REAR_WHEEL;
  c.save();c.translate(px(box,wheel.cx),py(box,wheel.cy));c.scale(wheel.rx*box.w,wheel.ry*box.h);
  c.globalAlpha=s.epb;c.globalCompositeOperation='screen';
  var g=c.createRadialGradient(.39,0,.05,.39,0,1.22);
  g.addColorStop(0,'rgba(255,17,20,.48)');g.addColorStop(.51,'rgba(255,0,15,.21)');g.addColorStop(1,'rgba(240,0,10,0)');
  c.fillStyle=g;c.fillRect(-1.6,-1.6,3.4,3.2);
  c.beginPath();c.arc(0,0,.65,-.69,.69);c.lineWidth=.27;c.strokeStyle='#ff1724';c.lineCap='round';c.stroke();
  c.lineWidth=.065;c.strokeStyle='#ff826c';c.stroke();c.restore();
  c.save();c.translate(box.x+box.w/2+(s.rear?25:-9),s.rear?225:220);c.translate(-17.1,-8.1);c.scale(1.2,1.2);
  c.globalAlpha=s.epb*(s.opacity==null ? .491 : s.opacity);
  c.lineCap='round';c.lineJoin='round';
  c.shadowColor='rgba(30,0,4,.65)';c.shadowBlur=6;c.shadowOffsetY=2;
  c.beginPath();c.arc(0,0,40,0,2*PI);c.fillStyle='rgba(24,0,5,.36)';c.fill();
  c.strokeStyle='#ff0812';c.lineWidth=7.5;c.stroke();
  for(var j=0;j<2;j++){c.beginPath();c.arc(0,0,54,j*PI-.77,j*PI+.77);c.stroke();}
  c.lineWidth=10;c.beginPath();c.moveTo(-10,21);c.lineTo(-10,-20);c.lineTo(4,-20);c.bezierCurveTo(22,-20,22,3,4,3);c.lineTo(-10,3);c.stroke();c.restore();
 }
}
function vehicleRotateHint(c,x,y,r,pressed){
 var widthScale=1.36,color=pressed?'#ff495c':'#bcc3cf';
 r*=widthScale;
 c.save();c.translate(x,y);c.globalAlpha*=pressed?1:.77;
 c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';
 c.beginPath();
 c.moveTo(-r*.57,-8);
 c.bezierCurveTo(-r*1.28,-3,-r*1.18,12,-7*widthScale,12);
 c.moveTo(r*.57,-8);
 c.bezierCurveTo(r*1.28,-3,r*1.18,11,12*widthScale,12);
 c.stroke();
 c.beginPath();c.moveTo(-8*widthScale,4);c.lineTo(4*widthScale,12);c.lineTo(-8*widthScale,20);c.closePath();
 c.fillStyle=color;c.fill();c.restore();
}
function telemetryValue(c,value,x,y,ink){
 // Canvas font strings do not support font-variant-numeric. Give each
 // digit the same advance and anchor the unit after three figure slots.
 var parts=/^(-?)(\d+)(.*)$/.exec(value);
 if(!parts){tx(c,value,x,y,20,ink,'left',true);return;}
 c.font='bold 20px "Liberation Sans", Arial, sans-serif';
 c.fillStyle=ink;c.textBaseline='middle';
 var advance=c.measureText('0').width,start=x+(3-parts[2].length)*advance;
 if(parts[1]){c.textAlign='right';c.fillText(parts[1],start,y);}
 c.textAlign='center';
 for(var i=0;i<parts[2].length;i++)c.fillText(parts[2][i],start+(i+.5)*advance,y);
 c.textAlign='left';c.fillText(parts[3],x+3*advance+1,y);
}
function drawTemperatureAlert(c,kind,iconX,textX,value,style,snowflakeX){
 c.save();
 c.shadowColor=rgba(style.color,style.opacity);
 c.shadowBlur=style.blur;
 telemetryIcon(c,kind,iconX,96,style.color,false);
 telemetryValue(c,value,textX,104,style.color);
 if(snowflakeX!==undefined){
  c.translate(snowflakeX,114);
  c.beginPath();
  c.moveTo(0,-5);c.lineTo(0,5);
  c.moveTo(-4.33,-2.5);c.lineTo(4.33,2.5);
  c.moveTo(-4.33,2.5);c.lineTo(4.33,-2.5);
  c.lineCap='round';c.lineJoin='round';c.lineWidth=1.75;c.strokeStyle=style.color;c.stroke();
 }
 c.restore();
}
function outsideAlert(c,s,stage){
 var x=OUTSIDE_ALERT_BOX.x;
 c.save();
 if(stage==='freezing'&&s.motion)c.globalAlpha=.82+.18*Math.cos(s.time/330);
 drawTemperatureAlert(c,'outside',x+19,x+38,temp(s,s.outside),temperatureAlerts[stage==='freezing'?'freezing':'cold'],x+30);
 c.restore();
}
// A separate unnumbered instrument test. Never write a sweep into live data.
function welcome(c,s,images,p){
 var start=PI*.75,span=1.5*PI,sweep=Math.pow(Math.sin(PI*clamp(p/.85,0,1)),2);
 var lit=p>.27&&p<.68,angle=start+span*sweep;
 c.save();
 rect(c,0,0,800,480,'#050608');
 glow(c,509,228,260,'#70829c',.20);
 glow(c,184,237,151,'#ed1534',.14);
 for(var i=0;i<=48;i++){
  var a=start+i*span/48,x=Math.cos(a),y=Math.sin(a),d=i%6?103:93;
  path(c,[184+x*d,237+y*d,184+x*111,237+y*111],
       i>p*110?'#22242b':i>38?'#ff3046':'#dbe4ef',i%6?2:4);
 }
 arc(c,184,237,116,start,angle,'#ff334d',3);
 path(c,[184,237,184+100*Math.cos(angle),237+100*Math.sin(angle)],'#ff3952',4);
 arc(c,184,237,7,0,2*PI,'#ff3952',8);
 tx(c,tr(s,'ЗАПУСК','STARTUP','ЗАПУСК'),184,301,14,'#b7bfcd','center',true);
 drawMazda6GT(c,{rear:s.rear,gtView:s.gtView,light:lit?'low':null},images,'normal');
 rect(c,303,140,485,235,rgba('#050608',1-clamp(p*3.5,0,1)));
 tx(c,'MAZDA6',524,114,27,'#fafaff','center',true);
 path(c,[320,396,480,396],'#282932',2);
 path(c,[320,396,320+160*p,396],'#fa3349',2);
 c.restore();
}
function minimal(c,s,images){
 var mode=gtAppearance(s),dim=mode==='night',ink=dim?'#bccce1':'#f6f8fb';
 var accent=mode==='cold'?'#54caff':'#ff364c',muted=dim?'#8491a4':'#a5afbf';
 var rev=rpm(s),progress=rev===null?0:clamp(s.scaleRpm/8000,0,1);
 var left=36,w=728,litBars=Math.round(progress*64);
 for(var i=0;i<=8;i++){
  tx(c,i,left+w*i/8,83,15,i>=7?'#ff5869':muted,'center',true);
 }
 for(i=0;i<64;i++){
  var red=i>=52,active=i<litBars;
  rect(c,left+i*w/64,100,w/64-3,12,active?(red?'#ff233a':accent):red?'#60202c':'#2b2e36');
 }
 tx(c,val(speed(s)),221,210,176,ink,'center',true,371,145);
 tx(c,unit(s).toUpperCase(),221,288,19,muted,'center',true);
 path(c,[416,150,416,380],'#282e37',1);
 var position=gear(s);
 if(position.charAt(0)==='D'){
  tx(c,'D',558,188,61,muted,'center',true);
  tx(c,position.slice(1)||'—',627,184,100,s.gearFlash?'#ff5360':ink,'center',true);
 }else tx(c,position,596,188,94,ink,'center',true,230,72);
 tx(c,val(rev)+' '+tr(s,'об/мин','RPM','об/хв'),596,251,21,progress>=.8125?'#ff5969':muted,'center',true);
 c.save();c.translate(596,320);c.scale(.56,.56);c.translate(-525,-258);
 drawMazda6GT(c,s,images,mode);
 var opening=bodyAlert(c,s);
 if(!s.missing&&s.epbOn===true)drawParkingBrake(c,s);
 c.restore();
 c.save();c.translate(743,282);c.scale(.32,.55);vehicleRotateHint(c,0,0,80,s.viewFlash);c.restore();
 if(!s.showTabs){
  c.save();c.translate(96,34);vehicleNotice(c,s,opening);c.restore();
 }
 var readings=data(s),y=s.showTabs?318:341;
 for(i=0;i<3;i++){
  var row=readings[i],x=85+132*i,color=ink;
  if(i===0&&row[2]!=='#edf5fa')color=row[2];
  if(i===2&&!s.missing&&s.outside!=null&&s.outside<=4)color=coldBlue;
  c.font='15px "Liberation Sans", Arial, sans-serif';
  var offset=Math.min(42,c.measureText(row[0]).width/2);
  c.save();c.translate(x-offset-6,y);c.scale(.77,.77);
  telemetryIcon(c,row[3],0,0,color===ink?muted:color);c.restore();
  tx(c,row[0],x+10,y,15,muted,'center',false,84,13);
  tx(c,row[1],x,y+27,24,color,'center',true,118,19);
 }
}
// Render only while the application owns the canvas. Never delay OS suspension.
function shutdown(c,images,rear,p){
 c.save();
 var remaining=1-clamp(p,0,1),width=160*remaining;
 c.fillStyle='#050608';c.fillRect(0,0,800,480);
 var img=rear?images.gtBase:images.gtFront34;
 if(img&&(img.naturalWidth||img.width)){
  c.save();c.translate(-125,-25);
  drawMazda6GT(c,{gtView:rear?'rear34':'front34',rear:rear,light:p<.34?'low':null},images,'normal');
  c.restore();
  rect(c,0,0,800,480,rgba('#050608',p*p));
 }
 tx(c,'MAZDA6',400,img?111:221,29,rgba('#f5f7ff',Math.min(1,remaining*3)),'center',true);
 glow(c,400,365,75,'#d90b34',remaining*.22);
 path(c,[400-width,365,400+width,365],rgba('#ff3952',Math.min(1,remaining*4)),3);
 c.restore();
}
function main(c,t,s,images){
 if(t.layout==='minimal'){minimal(c,s,images);return;}
 if(t.layout==='gt'){
  grandTouring(c,t,s,images);
 }else if(t.layout==='xray'){
  number(c,t,s,22,63,184,128,'speed',77,'left');gearBox(c,t,s,22,207,90,84,55,true);
  number(c,t,s,118,207,95,80,'rpm',26,'center');drawPowertrainCar(c,t,s,images,223,114,554,258);
  metrics(c,t,s,22,304,194,122,2,'line');lightStrip(c,t,s,284,61,478,48,'tile');tach(c,t,s,241,377,536,50,'ramp');
 }
}
function draw(c,t,s,images){
 if(s.intro!=null&&s.intro<.82){
  welcome(c,s,images,s.intro);
  if(s.intro>.70)rect(c,0,0,800,480,rgba('#050608',(s.intro-.70)/.12));
  return;
 }
 c.save();background(c,t);c.save();c.beginPath();c.rect(0,48,800,388);c.clip();
 main(c,t,s,images);
 c.restore();chrome(c,t,s);
 if(t.layout!=='xray'&&gtAppearance(s)==='night'){
  c.fillStyle='rgba(0,3,12,.22)';c.fillRect(0,0,800,48);c.fillRect(0,406,800,74);
 }

 c.restore();
 if(s.intro!=null&&s.intro<1){
  rect(c,0,0,800,480,rgba('#050608',(1-s.intro)/.18));
 }
}
// Hit rectangles in the dashboard's 800 x 480 coordinate system.
function speedTarget(layout){
 if(layout==='gt')return [79,188,140,82];
 if(layout==='minimal')return [35,124,372,175];
 return null;
}
function fadeTheme(canvas,animated){
 canvas.className=!animated?'':canvas.className==='themeA'?'themeB':'themeA';
}
root.MazdaThemeRenderer={speedTarget:speedTarget,fadeTheme:fadeTheme,draw:draw,shutdown:shutdown,designs:designs,createNotices:createNotices,gtAppearance:gtAppearance};
}(window));
}());
