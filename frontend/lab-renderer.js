/* Shared by the dedicated rendering worker and the main-thread fallback.
   Local Three.js r180 subset, MIT (vendor/three-LICENSE.txt). */
'use strict';

function createLabRenderer(T, canvas, publish) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-6, 6, 3, -3, 0.1, 60);
  const sky = new T.HemisphereLight(0xf6faff, 0xc2cdeb, 1.92);
  const sun = new T.DirectionalLight(0xfff7ee, 2.35);
  sun.position.set(-4, 10, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 25 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 2;
  scene.add(sky, sun);

  const white = 0xfff6dc, sage = 0x648E70, navy = 0x263c34, steel = 0x86988d;
  const materials = new Map();
  const shapes = new Map();
  const batches = new Map();
  const pose = new T.Object3D();
  const screens = [];
  const chairs = [];
  const lamps = [];
  let swivel = null;
  // Batch repeated components (chairs, keys, window frames) into shared draws.
  function part(key, geometry, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!shapes.has(key)) shapes.set(key, geometry());
    if (!materials.has(color)) {
      materials.set(color, typeof color === 'number'
        ? new T.MeshStandardMaterial({ color, roughness: 0.62 })
        : color);
    }
    const material = materials.get(color);
    const id = key + ':' + material.id;
    if (!batches.has(id)) batches.set(id, { shape: shapes.get(key), material, poses: [] });
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    if (swivel) {
      const mesh = new T.Mesh(shapes.get(key), material);
      mesh.position.copy(pose.position).sub(swivel.position);
      mesh.rotation.copy(pose.rotation);
      mesh.scale.copy(pose.scale);
      mesh.castShadow = mesh.receiveShadow = true;
      swivel.add(mesh);
      return;
    }
    batches.get(id).poses.push(pose.matrix.clone());
  }
  function box(c, x, y, z, w, h, d, radius = 0, ry = 0) {
    if (radius) {
      part([w,h,d,radius].join('/'), () => new T.RoundedBoxGeometry(w,h,d,2,radius),
        c,x,y,z,1,1,1,0,ry);
    } else {
      part('cube', () => new T.BoxGeometry(), c,x,y,z,w,h,d,0,ry);
    }
  }
  function cylinder(c,x,y,z,r,h) {
    part('cylinder', () => new T.CylinderGeometry(1,1,1,16), c,x,y,z,r,h,r);
  }
  function display(x,y,z,w,h,paint) {
    const sheet = typeof document === 'undefined' ? new OffscreenCanvas(512, 1) : document.createElement('canvas');
    sheet.width = 512;
    sheet.height = Math.round(512*h/w);
    paint(sheet.getContext('2d'), sheet.width, sheet.height);
    const map = new T.CanvasTexture(sheet);
    map.colorSpace = T.SRGBColorSpace;
    part('panel', () => new T.PlaneGeometry(), new T.MeshBasicMaterial({ map, transparent:true }), x,y,z,w,h,1);
    return map;
  }

  // Layered cutaway base and rear partition with a run of frosted windows.
  box(sage,0,-0.22,0,11.5,0.22,3.95,0.1);
  box(white,0,-0.08,0,11.6,0.2,4,0.09);
  box(0xd6e3cc,0,1.55,-1.88,11.58,3.16,0.18,0.05);
  box(sage,-4.01,1.56,-1.73,3.45,3.1,0.16,0.04);
  display(-4.12,2.65,-1.63,2.56,0.68,(ctx,w,h) => {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 98px Arial';
    ctx.fillText('LabSpace', 8, h*0.79);
  });
  for (let i=0; i<6; i++) {
    const x = -1.56 + i*1.3;
    box(0xaed3c8,x,2.1,-1.76,1.22,1.57,0.09);
    box(white,x,2.55,-1.69,1.27,0.045,0.08);
    box(white,x-0.64,2.1,-1.68,0.065,1.65,0.14);
  }
  box(white,1.66,1.27,-1.62,7.94,0.11,0.38,0.035);
  box(white,1.66,2.98,-1.69,7.94,0.12,0.25,0.035);
  box(0x7c9886,0,0.14,-1.64,11.48,0.22,0.1);
  box(0xf4d1a4,0,1.02,-0.58,9.05,0.15,1.68,0.055);
  box(navy,0,0.89,-1.12,8.86,0.16,0.52);
  for (const x of [-4.33,0,4.33]) box(white,x,0.51,-0.58,0.17,0.99,1.48,0.03);

  for (let i=0; i<4; i++) {
    const x = (i-1.5)*2.19;
    box(steel,x,1.13,-0.93,0.65,0.055,0.39,0.02);
    box(navy,x,1.37,-0.94,0.12,0.49,0.115);
    box(navy,x,1.87,-0.9,1.65,0.98,0.12,0.058);
    const screen = display(x,1.89,-0.835,1.51,0.8,(ctx,w,h) => {
      ctx.fillStyle = ['#223c34','#4d795c','#253d36','#4f755b'][i];
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = '#9bc89e';
      ctx.fillRect(0,0,w,25);
      if (i%2) {
        ctx.fillStyle='#eaf6ff';
        ctx.font='bold 135px monospace';
        ctx.fillText(i===1 ? '</>' : '>_', i===1 ? 130 : 170, 190);
      } else {
        for (let j=0;j<8;j++) {
          ctx.fillStyle=['#55ebde','#a8c9a4','#ffcc88'][(j+i)%3];
          ctx.fillRect(34+26*(j%3),48+26*j,85+((j*87+i*44)%260),12);
        }
      }
    });
    screens.push({ map: screen, original: screen.image.getContext('2d').getImageData(0,0,512,screen.image.height) });
    box(navy,x,1.128,-0.14,1.06,0.058,0.36,0.025);
    for (let row=0;row<3;row++) {
      for (let k=0;k<10;k++) box(steel,x-0.44+k*0.098,1.163,-0.25+row*0.102,0.075,0.015,0.067);
    }
    part('sphere', () => new T.SphereGeometry(1,12,8),navy,x+0.76,1.135,-0.14,0.092,0.062,0.16);
    const cx = x + (i%2 ? 0.14 : -0.14);
    const cz = i%2 ? 0.95 : 1.14;
    cylinder(steel,cx,0.34,cz,0.065,0.52);
    for (let k=0;k<5;k++) {
      const a = k*Math.PI*0.4;
      box(navy,cx+Math.sin(a)*0.24,0.154,cz+Math.cos(a)*0.24,0.078,0.08,0.53,0,a);
      cylinder(navy,cx+Math.sin(a)*0.46,0.078,cz+Math.cos(a)*0.46,0.079,0.11);
    }
    const turn = i%2 ? -0.24 : 0.17;
    swivel = new T.Group();
    swivel.position.set(cx,0.67,cz);
    chairs.push(swivel);
    scene.add(swivel);
    box(sage,cx,0.67,cz,1.02,0.23,0.94,0.11,turn);
    box(navy,cx+Math.sin(turn)*0.47,0.94,cz+0.46,0.12,0.68,0.1,0.028,turn);
    box(sage,cx+Math.sin(turn)*0.46,1.38,cz+0.45,1,0.68,0.19,0.09,turn);
    swivel = null;
  }

  // Floor planter and a rack with vent slats and power lights.
  cylinder(white,-5.1,0.38,-0.56,0.4,0.74);
  cylinder(navy,-5.1,0.75,-0.56,0.36,0.03);
  for (let i=0;i<11;i++) {
    const angle=i*2.4, tilt=0.25+(i%4)*0.25;
    part('sphere', () => new T.SphereGeometry(1,12,8),[0x168166,0x2eaf83,0x14765d][i%3],
      -5.1+Math.cos(angle)*0.27,1.14+(i%3)*0.073,-0.56+Math.sin(angle)*0.27,
      0.14,0.62,0.08,tilt*Math.sin(angle),0,-tilt*Math.cos(angle));
  }
  box(navy,5.06,0.94,-0.64,0.95,1.87,1.42,0.07);
  for (let i=0;i<7;i++) {
    box(steel,5.06,0.23+i*0.22,0.082,0.79,0.15,0.04);
    const lamp = new T.MeshBasicMaterial({color:0x4cf6bf});
    lamps.push(lamp);
    box(lamp,5.34,0.23+i*0.22,0.11,0.09,0.05,0.02);
  }

  for (const {shape,material,poses} of batches.values()) {
    if (!poses.length) continue;
    const mesh = new T.InstancedMesh(shape,material,poses.length);
    poses.forEach((matrix,i) => mesh.setMatrixAt(i,matrix));
    mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial;
    scene.add(mesh);
  }


  let state;
  let yaw = 0.77, pitch = 0.55, center = 0, zoom = 1;
  let frame = 0, last = 0, aspect = 1, bootTime = 0;
  let firstFrame = true;
  let activeLamp = -1;

  // Reveal each display once on entry, then only upload changed textures.
  function updateScreen(screen, i, progress) {
    const { selected, codes } = state;
    const code = codes[i];
    const step = Math.round(16*progress);
    const focused = selected === i && code;
    const label = focused || (state.open && step===16 && code);
    const key = label ? (focused ? 'active-' : '') + code : step;
    if (screen.key === key) return;
    screen.key = key;
    const sheet = screen.map.image;
    const ctx = sheet.getContext('2d');
    const {width:w, height:h} = sheet;
    if (label) {
      ctx.fillStyle = focused ? '#d4ffe2' : '#25483b';
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = focused ? '#143c31' : '#f6fff2';
      ctx.textAlign = 'center';
      ctx.font = 'bold 140px monospace';
      ctx.fillText(code,w/2,h*0.68,w*0.94);
    } else {
      ctx.fillStyle = '#12251e';
      ctx.fillRect(0,0,w,h);
      if (step) ctx.putImageData(screen.original,0,0,0,0,w,h*step/16);
    }
    screen.map.needsUpdate = true;
  }

  function draw(time) {
    frame = 0;
    if (!state.visible) return;
    const { targetYaw, targetPitch, selected } = state;
    const dt = Math.min(50, time - last || 16);
    last = time;
    bootTime = state.reduced ? 1800 : Math.min(1800,bootTime+dt);
    const step = state.reduced ? 1 : 1-Math.exp(-dt/120);
    const focus = selected >= 0;
    const targetZoom = focus ? (state.open ? (aspect>1.5 ? 1.76 : 2.15) : 1.01) : 1;
    const targetCenter = focus && state.open ? (selected-1.5)*2.19 : 0;
    yaw += (targetYaw-yaw)*step;
    pitch += (targetPitch-pitch)*step;
    center += (targetCenter-center)*step;
    zoom += (targetZoom-zoom)*step;

    let moving = false;
    chairs.forEach((chair,i) => {
      const progress = Math.min(1,Math.max(0,(bootTime-i*170)/760));
      const turn = (i%2 ? -1 : 1) * ((1-progress)**3*1.05 + (selected===i ? 0.88 : 0));
      const delta = turn-chair.rotation.y;
      if (Math.abs(delta)>0.003) {
        chair.rotation.y += delta*step;
        moving = true;
      }
      updateScreen(screens[i],i,progress);
    });
    // The sun is fixed. Rebuild shadows once the seats reach their positions.
    if (!moving && renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = true;
    renderer.shadowMap.autoUpdate = moving;
    const lit = bootTime < 1600 ? Math.floor(bootTime/110)%lamps.length : selected;
    if (lit !== activeLamp) {
      activeLamp = lit;
      lamps.forEach((lamp,i) => lamp.color.setHex(i===lit ? 0xffdf87 : 0x4cf6bf));
    }

    const depth = 5.8*Math.abs(Math.sin(yaw)) + 2*Math.cos(yaw);
    const halfHeight = Math.max(3.04,6.36/aspect,1.82*Math.cos(pitch)+depth*Math.sin(pitch)+0.12)/zoom;
    camera.left = -halfHeight*aspect;
    camera.right = halfHeight*aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    const radius = 18*Math.cos(pitch);
    camera.position.set(center+radius*Math.sin(yaw),1.4+18*Math.sin(pitch),radius*Math.cos(yaw));
    camera.lookAt(center,1.4,0);
    renderer.render(scene,camera);
    if (firstFrame) {
      firstFrame = false;
      publish(null);
    }
    const difference = Math.abs(targetYaw-yaw)+Math.abs(targetPitch-pitch)
      + Math.abs(targetCenter-center)+Math.abs(targetZoom-zoom);
    if (state.open) publish(pickingPlane());
    if (bootTime<1800 || moving || difference>0.0006) refresh();
  }

  // The mapping onto the display plane is affine with an orthographic camera.
  // Send three corners only in the tour so pointer hit tests stay synchronous.
  const point = camera.position.clone();
  const direction = point.clone();
  function pickingPlane() {
    camera.getWorldDirection(direction);
    function at(x,y) {
      point.set(x,y,0).unproject(camera);
      point.addScaledVector(direction,(-0.835-point.z)/direction.z);
      return [point.x,point.y];
    }
    return [at(-1,1),at(1,1),at(-1,-1)];
  }

  function refresh() {
    if (!frame && state?.visible) frame = requestAnimationFrame(draw);
  }
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true;
    refresh();
  });

  return function update(next) {
    if (next.open && !state?.open) bootTime = 0;
    if (next.width && next.height &&
        (state?.width !== next.width || state?.height !== next.height || state?.ratio !== next.ratio)) {
      aspect = next.width/next.height;
      if (renderer.getPixelRatio() !== next.ratio) renderer.setPixelRatio(next.ratio);
      renderer.setSize(next.width,next.height,false);
    }
    state = next;
    refresh();
  };
}

if (typeof document === 'undefined') {
  if (!self.requestAnimationFrame) throw new Error('Worker rendering unavailable');
  importScripts('vendor/lab-three.min.js');
  self.onmessage = ({ data }) => {
    const update = createLabRenderer(self.LabThree, data, plane => self.postMessage({ plane }));
    self.onmessage = event => update(event.data);
    self.postMessage({ ready: true });
  };
}
