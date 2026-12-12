// The guide cards are ordinary saved HTML anchors so the hub works without JavaScript.
// Add future cards in index.html; search and counts adapt automatically.
const search = document.querySelector('#guide-search');
const cards = [...document.querySelectorAll('.guide-card')];
const groups = [...document.querySelectorAll('.guide-group')];
const results = document.querySelector('#results');
const empty = document.querySelector('#empty');
document.querySelector('.search').hidden = false;
results.hidden = false;
function filterGuides(){
 const words = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
 let count = 0;
 for(const card of cards){const haystack = (card.textContent+' '+card.dataset.search).toLocaleLowerCase(); card.hidden = !words.every(word=>haystack.includes(word)); if(!card.hidden) count++;}
 for(const group of groups) group.hidden = ![...group.querySelectorAll('.guide-card')].some(card=>!card.hidden);
 results.textContent = words.length ? count+' of '+cards.length+' guides match your search' : cards.length+' guides · Browse by topic below';
 empty.hidden = count !== 0;
}
search.addEventListener('input',filterGuides);
filterGuides();

// Sky City scene
// Flight waypoints use the same reference frame as the pavilions and cloud cards.
const route = [
  [-.32,-.60,27], [-.23,-.51,23], [-.07,-.54,25], [-.02,-.49,38],
  [-.28,-.36,53], [-.33,-.26,65], [-.28,-.14,77], [-.11,-.06,90],
  [ .05,-.07,96], [ .10,-.29,81], [-.10,-.49,65], [-.30,-.59,51],
  [-.47,-.66,37],
];

function createSkyCar(THREE) {
  const group = new THREE.Group();
  group.name = 'Sky car';
  const airframe = new THREE.Group();
  group.add(airframe);
  const geometry = new Set();
  const materials = new Set();

  function finish(options) {
    const material = new THREE.MeshStandardMaterial(options);
    materials.add(material);
    return material;
  }

  function mesh(parent, shape, material, x = 0, y = 0, z = 0) {
    geometry.add(shape);
    const part = new THREE.Mesh(shape, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  // Cross sections along the car's length, with a rounder top than underside.
  function loft(sections, segments = 24) {
    const coordinates = [];
    const indices = [];
    for (const [z, width, center, top, bottom] of sections) {
      for (let i = 0; i < segments; i++) {
        const angle = i * 2 * Math.PI / segments;
        const s = Math.sin(angle);
        coordinates.push(width * Math.cos(angle), center + (s >= 0 ? top : bottom) * s, z);
      }
    }
    for (let row = 0; row < sections.length - 1; row++) {
      for (let i = 0; i < segments; i++) {
        const a = row * segments + i;
        const b = row * segments + (i + 1) % segments;
        indices.push(a, b, a + segments, b, b + segments, a + segments);
      }
    }
    const shell = new THREE.BufferGeometry();
    shell.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3));
    shell.setIndex(indices);
    shell.computeVertexNormals();
    return shell;
  }

  const pearl = new THREE.MeshPhysicalMaterial({ color: 0x83b7bf, metalness: .43, roughness: .28, clearcoat: .69, clearcoatRoughness: .18 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x142734, metalness: .28, roughness: .16, clearcoat: 1, clearcoatRoughness: .12 });
  materials.add(pearl).add(glass);
  const belly = finish({ color: 0x16323a, metalness: .50, roughness: .36 });
  const brass = finish({ color: 0xbe8738, metalness: .59, roughness: .31 });
  const vent = finish({ color: 0x141d20, metalness: .34, roughness: .43 });
  const glow = finish({ color: 0xffce72, emissive: 0xff990c, emissiveIntensity: 1.45, roughness: .37 });
  const tail = finish({ color: 0xee5c30, emissive: 0xb92a10, emissiveIntensity: 1.1 });
  const oval = new THREE.SphereGeometry(1, 18, 10);

  const shell = [
    [-1.62, .02, .03, .03, .02], [-1.49, .35, .05, .14, .13],
    [-1.22, .65, .09, .22, .24], [-.82, .79, .09, .31, .29],
    [-.33, .85, .08, .35, .31], [ .18, .86, .05, .33, .32],
    [ .66, .80, .01, .27, .31], [1.08, .67,-.06, .23, .23],
    [1.38, .48,-.10, .18, .15], [1.58, .26,-.13, .11, .09],
    [1.66, .02,-.13, .02, .02],
  ];
  mesh(airframe, loft(shell), pearl);
  mesh(airframe, loft(shell.map(([z,w,y,t,b]) => [z * .965, w * .94, y - .14, t * .52, b * .73])), belly);
  mesh(airframe, oval, brass, 0, .28, -.20).scale.set(.65, .229, .88);
  const canopy = mesh(airframe, oval, glass, 0, .35, -.20);
  canopy.scale.set(.566, .50, .775);
  canopy.rotation.x = -.105;

  // Gold hairlines follow the chine and the rear arch of the canopy.
  function molding(points, radius) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    mesh(airframe, new THREE.TubeGeometry(curve, 24, radius, 5, false), brass);
  }
  for (const side of [-1, 1]) {
    molding(shell.slice(1, -1).map(([z,w,y]) => [side * w * .994, y - .037, z]), .019);
    molding([[side * .068,.831,-.33],[side * .16,.806,-.52],[side * .28,.73,-.61],
      [side * .40,.60,-.63],[side * .47,.44,-.61],[side * .49,.33,-.58]], .018);
  }

  const casing = loft([
    [-.66,.06,.01,.04,.04],[-.57,.20,.01,.17,.16],[-.34,.30,.01,.26,.24],
    [ .08,.37,.02,.30,.27],[ .37,.35,.01,.28,.27],[ .52,.29,.00,.25,.25],
    [ .57,.06,.00,.06,.06],
  ], 20);
  const flange = new THREE.TorusGeometry(.245,.034,7,20);
  const throat = new THREE.CylinderGeometry(.218,.195,.068,20);
  const coil = new THREE.TorusGeometry(.175,.014,6,18);
  const rotor = new THREE.ConeGeometry(.081,.105,14);
  const tailCollar = new THREE.TorusGeometry(.139,.021,6,16);
  const arm = loft([[-.80,.04,0,.02,.02],[-.60,.23,0,.094,.067],[.04,.24,0,.12,.087],[.40,.18,0,.098,.064],[.52,.02,0,.02,.02]], 16);
  for (const side of [-1, 1]) {
    for (const front of [true, false]) {
      const x = front ? 1.27 : 1.12;
      const z = front ? .68 : -.91;
      const mount = mesh(airframe, arm, pearl, side * (x - .39), -.073, z - .09);
      mount.rotation.y = side * (front ? .97 : 1.11);
      const pod = new THREE.Group();
      pod.position.set(side * x, -.052, z);
      pod.rotation.y = side * (front ? .12 : .19);
      if (!front) pod.scale.setScalar(.84);
      airframe.add(pod);
      mesh(pod, casing, pearl);
      mesh(pod, flange, brass, 0, 0, .523);
      mesh(pod, throat, vent, 0, 0, .535).rotation.x = Math.PI / 2;
      mesh(pod, coil, glow, 0, 0, .572);
      mesh(pod, rotor, brass, 0, 0, .565).rotation.x = Math.PI / 2;
      mesh(pod, tailCollar, brass, 0, 0, -.587);
      mesh(pod, oval, tail, 0, 0, -.619).scale.set(.104,.104,.042);
    }
    mesh(airframe, oval, glow, side * .32, .002, 1.48).scale.set(.079,.039,.066);
  }
  mesh(airframe, oval, brass, 0, .172, 1.128).scale.set(.072,.017,.105);

  const position = new THREE.Vector3();
  const heading = new THREE.Vector3();
  const behind = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const sightline = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const pickSphere = new THREE.Sphere(new THREE.Vector3(), 2.04);
  const hitPoint = new THREE.Vector3();
  let track;
  let elapsed = 0;
  let bank = 0;
  const lapSeconds = 41;
  const wrap = fraction => (fraction + 1) % 1;

  function pose(dt = 0) {
    const u = elapsed / lapSeconds % 1;
    track.getPointAt(u, position);
    track.getPointAt(wrap(u - .012), behind);
    track.getPointAt(wrap(u + .014), ahead);
    heading.copy(ahead).sub(behind).normalize();
    position.y += .075 * Math.sin(elapsed * 1.85);
    group.position.copy(position);
    group.rotation.set(-Math.asin(THREE.MathUtils.clamp(heading.y, -1, 1)), Math.atan2(heading.x, heading.z), 0, 'YXZ');

    // Anticipate the turn and ease into the lean instead of snapping to the spline curvature.
    track.getTangentAt(wrap(u - .016), behind);
    track.getTangentAt(wrap(u + .024), ahead);
    const turn = Math.atan2(behind.x * ahead.z - behind.z * ahead.x,
      behind.x * ahead.x + behind.z * ahead.z);
    const targetBank = .49 * Math.tanh(turn * 1.65);
    bank = THREE.MathUtils.damp(bank, targetBank, 2.35, dt);
    airframe.rotation.z = bank;
  }

  function follow(camera) {
    const u = elapsed / lapSeconds % 1;
    // Put the camera back on the route, so the view takes the same smooth turns as the car.
    track.getPointAt(wrap(u - .043), eye);
    sightline.copy(position).sub(eye);
    const horizontal = Math.hypot(sightline.x, sightline.z) || 1;
    eye.x += .90 * sightline.z / horizontal;
    eye.z -= .90 * sightline.x / horizontal;
    eye.y += 2.25;
    aim.copy(position).addScaledVector(heading, .66);
    aim.y += .91;
    camera.position.copy(eye);
    camera.lookAt(aim);
  }

  function hitDistance(ray) {
    group.getWorldPosition(pickSphere.center);
    pickSphere.center.y += .18;
    return ray.intersectSphere(pickSphere, hitPoint) ? ray.origin.distanceTo(hitPoint) : Infinity;
  }

  return {
    group,
    fit(place) {
      track = new THREE.CatmullRomCurve3(route.map(([x,y,depth]) => place({x,y,depth})), true, 'centripetal');
      track.arcLengthDivisions = 240;
      pose();
    },
    advance(dt) { elapsed += dt; pose(dt); },
    follow, hitDistance,
    dispose() {
      for (const item of geometry) item.dispose();
      for (const item of materials) item.dispose();
    },
  };
}

const pavilionWidth = 20.32;

async function createSkyCity(THREE, pavilion, interactions) {
  const group = new THREE.Group();
  const camera = new THREE.PerspectiveCamera(35, 2, .1, 360);
  const chaseCamera = new THREE.PerspectiveCamera(54, 2, .1, 360);
  camera.position.set(0, 5.1, 54);
  camera.lookAt(0, .3, 0);
  camera.updateMatrixWorld();
  const home = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  const cloudOrientation = camera.quaternion.clone();
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  // Horizontal position, vertical position of the terrace, depth and frame width.
  const pavilions = [
    { x: .37, y: -.27, depth: 57, width: .53, yaw: -.45 },
    { x: -.55, y: -.12, depth: 83, width: .164, yaw: -.24, distant: true },
    { x: -.275, y: .24, depth: 112, width: .175, yaw: -.30, distant: true },
    { x: .90, y: .36, depth: 140, width: .11, yaw: -.32, distant: true },
    { x: .055, y: .52, depth: 176, width: .065, yaw: -.02, distant: true },
    { x: -1.095, y: -.79, depth: 24, width: .48, yaw: .76, open: true },
  ].map((spec, index) => {
    const model = pavilion.clone(true);
    model.rotation.y = spec.yaw;
    model.traverse(node => {
      const name = node.name.replaceAll('_', ' ');
      if (spec.open && /crown facade|Midom lettering|Creative Domain lettering/i.test(name)) node.visible = false;
      if (spec.distant && /Cafe|Terrace visitors|Visitors heads|Visitors legs|Planter earth|Garden planters|Gallery lamps/i.test(name)) node.visible = false;
    });
    group.add(model);
    const motion = interactions.attach(model, { open: spec.open, population: spec.distant ? 11 : 29, seed: index });
    return { ...spec, model, motion };
  });

  const atlasURL = new URL('../assets/midom-cloud-billboards.png', import.meta.url);
  const atlas = await new THREE.TextureLoader().loadAsync(atlasURL.href);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  const cloudPlanes = [0, 1, 2, 3].map(index => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (index % 2) * .5 + .003 + uv.getX(i) * .494,
        (index < 2 ? .5 : 0) + .003 + uv.getY(i) * .494);
    }
    return geometry;
  });
  const cream = new THREE.Color().setRGB(2.22, 2.45, 2.80);
  const cool = new THREE.Color().setRGB(1.74, 2.06, 2.55);
  const cloudMaterials = [
    new THREE.MeshBasicMaterial({ map: atlas, color: cream, transparent: true, depthWrite: false, alphaTest: .012, opacity: .86 }),
    new THREE.MeshBasicMaterial({ map: atlas, color: cream, transparent: true, depthWrite: false, alphaTest: .012, opacity: .99 }),
    new THREE.MeshBasicMaterial({ map: atlas, color: cool, transparent: true, depthWrite: false, alphaTest: .012, opacity: .87 }),
    new THREE.MeshBasicMaterial({ map: atlas, color: cool, transparent: true, depthWrite: false, alphaTest: .012, opacity: .56 }),
  ];
  // Place each card at a different depth so the cloud bank surrounds the buildings.
  // The last two are thin foreground wisps below the main terrace.
  const cards = [
    [-.98,-.09,151,.35,.29,3,0], [-.66,.01,166,.43,.29,2,0],
    [-.30,.02,171,.46,.24,3,0], [ .10,.04,180,.39,.30,0,0],
    [ .49,.05,159,.46,.25,3,0], [ .85,.01,156,.39,.29,2,0],
    [-.97,-.28,112,.39,.39,0,1],[-.57,-.33,104,.44,.38,1,1],
    [-.22,-.30,92,.37,.30,2,1], [ .18,-.26,97,.43,.30,0,1],
    [ .57,-.25,101,.42,.48,1,1],[ .97,-.30,94,.38,.34,2,1],
    [-.90,-.66,71,.47,.46,2,1], [-.48,-.66,70,.49,.49,0,1],
    [-.08,-.64,68,.46,.53,1,1], [ .38,-.67,73,.50,.45,2,1],
    [ .85,-.63,74,.50,.48,0,2],
    [-.52,-.97,40,.49,.31,3,3],[ .06,-.94,34,.55,.35,3,2],
    [ .65,-.99,39,.50,.34,0,3],[ 1.02,-.96,43,.35,.28,3,3],
    // The cloud bank continues beyond the opening view for limited camera pans.
    [-1.53,-.14,143,.56,.43,3,0],[-2.16,-.19,141,.63,.54,0,0],
    [ 1.50,-.12,148,.55,.42,0,0],[ 2.14,-.18,153,.66,.50,2,0],
    [-1.50,-.59, 96,.61,.57,0,1],[-2.20,-.67, 94,.69,.61,2,1],
    [ 1.48,-.62, 95,.63,.59,1,1],[ 2.19,-.62, 96,.69,.63,0,1],
    [-1.58,-1.19, 59,.70,.56,1,2],[-.80,-1.19,58,.64,.59,3,2],
    [ .00,-1.23, 60,.68,.57,0,2],[ .80,-1.21,62,.71,.58,2,2],
    [ 1.60,-1.23, 58,.74,.63,3,2],
  ].map(([x,y,depth,width,height,shape,style]) => {
    const plane = new THREE.Mesh(cloudPlanes[shape], cloudMaterials[style]);
    plane.quaternion.copy(camera.quaternion);
    group.add(plane);
    return { x,y,depth,width,height,plane };
  });

  const skyCar = createSkyCar(THREE);
  group.add(skyCar.group);

  function positionAtFrame(position, spec, aspect) {
    const height = halfFov * spec.depth;
    position.copy(camera.position)
      .addScaledVector(forward, spec.depth)
      .addScaledVector(right, spec.x * height * aspect)
      .addScaledVector(up, spec.y * height);
    return height;
  }

  function fit(aspect) {
    camera.aspect = chaseCamera.aspect = aspect;
    camera.updateProjectionMatrix();
    chaseCamera.updateProjectionMatrix();
    for (const spec of pavilions) {
      const height = positionAtFrame(spec.model.position, spec, aspect);
      spec.model.scale.setScalar(spec.width * 2 * height * aspect / pavilionWidth);
    }
    for (const spec of cards) {
      const height = positionAtFrame(spec.plane.position, spec, aspect);
      spec.plane.scale.set(spec.width * 2 * height * aspect, spec.height * 2 * height, 1);
    }
    skyCar.fit(spec => {
      const point = new THREE.Vector3();
      positionAtFrame(point, spec, aspect);
      return point;
    });
  }

  return {
    group, camera, chaseCamera, fit, pavilions: pavilions.map(spec => spec.motion),
    carHitDistance: skyCar.hitDistance,
    follow() {
      skyCar.follow(chaseCamera);
      for (const card of cards) card.plane.quaternion.copy(chaseCamera.quaternion);
    },
    restoreClouds() {
      for (const card of cards) card.plane.quaternion.copy(cloudOrientation);
    },
    look(yaw, pitch) { camera.rotation.set(home.x + pitch, home.y + yaw, home.z, 'YXZ'); },
    advance(dt) { skyCar.advance(dt); },
    fog: new THREE.FogExp2(0xb0c1bb, .0053),
    dispose() {
      skyCar.dispose();
      cloudPlanes.forEach(plane => plane.dispose());
      cloudMaterials.forEach(material => material.dispose());
      atlas.dispose();
    },
  };
}

const doors = [4.57, 4.76, 5.34];
const edgeWalk = 9.56;
const shelterRadius = 7.12;
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const stepToward = (from, to, distance) => from + Math.sign(to - from) * Math.min(Math.abs(to - from), distance);

function createPeople(THREE) {
  const torso = new THREE.SphereGeometry(1, 7, 5);
  const head = new THREE.SphereGeometry(1, 7, 5);
  const limb = new THREE.CylinderGeometry(1, .72, 1, 5);
  const material = new THREE.MeshStandardMaterial({ roughness: .89 });
  const colors = [0xb04b36, 0x3f7480, 0xce9749, 0x526651, 0x924b61, 0x326274, 0xd9bd8e];
  const complexions = [0x8b5639, 0xcf9470, 0x603b2d, 0xb78262, 0xe0ad89];
  const joint = new THREE.Object3D();
  const body = new THREE.Object3D();

  function makeInstances(geometry, count, root) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .45, 0), 10.1);
    root.add(mesh);
    return mesh;
  }

  function place(mesh, index, x, y, z, bend, sx, sy, sz) {
    joint.position.set(x, y, z);
    joint.rotation.x = bend;
    joint.scale.set(sx, sy, sz);
    joint.updateMatrix();
    joint.matrix.premultiply(body.matrix);
    mesh.setMatrixAt(index, joint.matrix);
  }

  function attach(root, count, seed) {
    const shirts = makeInstances(torso, count, root);
    const heads = makeInstances(head, count, root);
    const limbs = makeInstances(limb, count * 4, root);
    const color = new THREE.Color();
    const people = Array.from({ length: count }, (_, index) => {
      const phase = index * 2.39996 + seed * 1.41;
      const lane = .5 + .5 * Math.sin(phase * 2.7);
      const home = index < count * .76 ? 2.94 + 3.64 * (index / (count * .76)) : .6 + 2.36 * lane;
      const hue = colors[(index + seed) % colors.length];
      const stroll = 4.3 + 1.9 * lane;
      const pause = 5.8 + 3.6 * (.5 + .5 * Math.cos(phase * 1.8));
      const person = {
        home, angle: home, radius: 9.51 + .23 * lane, lane, phase,
        size: .90 + .23 * lane, speed: .30 + .25 * lane, gait: phase, facing: home - Math.PI / 2,
        stroll, cycle: stroll + pause, rhythm: phase * 2.81, walkingTime: 0,
        state: 'walk', door: doors[0], delay: lane * .22, patient: .8 + lane * .85,
      };
      shirts.setColorAt(index, color.setHex(hue));
      heads.setColorAt(index, color.setHex(complexions[index % complexions.length]));
      for (let part = 0; part < 4; part++) limbs.setColorAt(index * 4 + part, color.setHex(part < 2 ? 0x363b39 : hue));
      return person;
    });
    let time = 0;
    let alarm = 0;

    function retreat() {
      alarm = 6.5;
      for (const person of people) {
        if (person.state === 'inside' || person.state === 'retreat') continue;
        person.door = doors.reduce((nearest, door) => Math.abs(turnTo(person.angle, door)) < Math.abs(turnTo(person.angle, nearest)) ? door : nearest);
        person.state = 'retreat';
        person.wait = person.delay;
      }
    }

    function update(dt) {
      time += dt;
      alarm = Math.max(0, alarm - dt);
      people.forEach((person, index) => {
        const { size, lane, phase } = person;
        const formerX = person.radius * Math.cos(person.angle);
        const formerZ = -person.radius * Math.sin(person.angle);
        let running = false;
        let lookingAround = false;
        if (person.state === 'walk') {
          const beat = (time + person.rhythm) % person.cycle;
          if (beat < person.stroll) {
            // Ease into a short stroll, then pause to look into the pavilion or toward a neighbor.
            const motion = Math.min(1, beat / .8, (person.stroll - beat) / .8);
            person.walkingTime += dt * motion;
            const pace = person.walkingTime * (.32 + lane * .20) + phase;
            const across = person.home + .13 * Math.sin(pace) + .047 * Math.sin(pace * 1.7 + phase);
            person.angle += stepToward(0, turnTo(person.angle, across), dt * motion * person.speed / edgeWalk);
            person.radius = stepToward(person.radius, 9.64 + .11 * Math.sin(pace * .8 + phase), dt * motion * .19);
          } else {
            lookingAround = true;
          }
        } else if (person.state === 'retreat') {
          person.wait = Math.max(0, person.wait - dt);
          if (!person.wait) {
            running = true;
            const offset = turnTo(person.angle, person.door);
            const speed = 4.1 + lane * 1.3;
            if (Math.abs(offset) > .017) {
              person.angle += stepToward(0, offset, dt * speed / edgeWalk);
              person.radius = stepToward(person.radius, edgeWalk, dt * speed);
            } else {
              person.radius = stepToward(person.radius, shelterRadius + lane * .27, dt * speed);
              if (person.radius <= shelterRadius + lane * .27) {
                person.state = 'inside';
                person.wait = person.patient;
              }
            }
          }
        } else if (person.state === 'inside') {
          if (!alarm) {
            person.wait = Math.max(0, person.wait - dt);
            if (!person.wait) person.state = 'return';
          }
        } else {
          person.radius = stepToward(person.radius, edgeWalk, dt * .88);
          if (person.radius >= edgeWalk) person.state = 'walk';
        }
        const x = person.radius * Math.cos(person.angle);
        const z = -person.radius * Math.sin(person.angle);
        const distance = Math.hypot(x - formerX, z - formerZ);
        if (distance > .0001) {
          const desired = Math.atan2(x - formerX, z - formerZ);
          person.facing += stepToward(0, turnTo(person.facing, desired), dt * (running ? 13 : 2.65));
        } else if (lookingAround) {
          const inward = person.angle - Math.PI / 2;
          const glance = .92 * Math.sin(phase) + .17 * Math.sin(time * .58 + phase);
          person.facing += stepToward(0, turnTo(person.facing, inward + glance), dt * .8);
        }
        const speed = dt ? distance / dt : 0;
        const effort = Math.min(1, speed / (running ? 3.3 : 1.05));
        person.gait += distance * (running ? 2.1 : 5.8);
        const swing = Math.sin(person.gait) * effort;
        const lift = Math.abs(Math.cos(person.gait)) * effort;
        body.position.set(x, .055 + lift * (running ? .052 : .023), z);
        body.rotation.y = person.facing;
        body.scale.setScalar(size);
        body.updateMatrix();
        const lean = running ? .22 * effort : .02 * effort;
        place(shirts, index, 0, .51, lean * .27, lean, .115, .158, .074);
        place(heads, index, 0, .704, lean * .48, 0, .063, .079, .063);
        for (let side = 0; side < 2; side++) {
          const sign = side * 2 - 1;
          const stride = sign * swing * (running ? .74 : .45);
          place(limbs, index * 4 + side, sign * .061, .199 + Math.max(0, -stride) * .06, stride * .14, -stride, .031, .35, .031);
          place(limbs, index * 4 + 2 + side, sign * .119, .461, -stride * .12, stride + lean, .03, .249, .03);
        }
      });
      for (const mesh of [shirts, heads, limbs]) mesh.instanceMatrix.needsUpdate = true;
    }

    update(0);
    return { update, retreat };
  }

  return { attach, dispose() { [torso, head, limb, material].forEach(resource => resource.dispose()); } };
}

const roofTravel = [0, -Math.PI / 2, -Math.PI, Math.PI / 2];
const wobbleDuration = 2.45;

function createPavilions(THREE) {
  const crowds = createPeople(THREE);
  const ray = new THREE.Raycaster();
  const bounds = new THREE.Sphere(new THREE.Vector3(0, 2.4, 0), 11.55);
  const worldBounds = new THREE.Sphere();
  const hits = [];

  function attach(model, { open = false, population, seed }) {
    const root = model.getObjectByName('Midom_Garden_Dome');
    const assembly = root.getObjectByName('Roof_Assembly');
    const panels = roofTravel.map((_, index) => assembly.getObjectByName('Roof_Panel_' + (index + 1)));
    const pickable = [];
    const hull = new Set();
    root.traverse(node => {
      if (!node.isMesh) return;
      const name = node.name.replaceAll('_', ' ');
      if (/Terrace visitors|Visitors heads|Visitors legs/i.test(name)) node.visible = false;
      if (/^Lower hull plates/i.test(name)) {
        hull.add(node);
        pickable.push(node);
      }
      if (/^(Roof [1-4] |Gold Midom crown|Ground gallery windows|Terrace stonework|Garden foliage|Garden tree trunks)/i.test(name)) pickable.push(node);
    });
    const crowd = crowds.attach(root, population, seed);
    const baseHeight = root.position.y;
    let openness = open ? 1 : 0;
    let requestedOpen = open;
    let roof;
    let wobble;

    function poseRoof(progress) {
      openness = progress;
      panels.forEach((panel, index) => {
        panel.rotation.y = roofTravel[index] * progress;
        panel.scale.setScalar(1 + index * .009 * progress);
      });
    }

    function setRoof(open, animated, done) {
      requestedOpen = open;
      const end = open ? 1 : 0;
      if (!animated || end === openness) {
        roof = undefined;
        poseRoof(end);
        done?.();
        return;
      }
      roof = { start: openness, end, elapsed: 0, duration: 1.15 * Math.abs(end - openness), done };
    }

    function sway(done) {
      crowd.retreat();
      wobble = { elapsed: wobble?.elapsed ?? 0, done };
    }

    function steady() {
      root.rotation.x = 0;
      root.rotation.z = 0;
      root.position.y = baseHeight;
    }

    function advance(dt) {
      if (roof) {
        roof.elapsed += dt;
        const t = Math.min(1, roof.elapsed / roof.duration);
        poseRoof(roof.start + (roof.end - roof.start) * t * t * (3 - 2 * t));
        if (t === 1) {
          const { done } = roof;
          roof = undefined;
          done?.();
        }
      }
      if (wobble) {
        wobble.elapsed += dt;
        const t = wobble.elapsed;
        if (t >= wobbleDuration) {
          steady();
          const { done } = wobble;
          wobble = undefined;
          done?.();
        } else {
          const envelope = Math.min(1, t * 5) * (1 - t / wobbleDuration) ** 1.45;
          root.rotation.z = .125 * Math.sin(t * 8.2) * envelope;
          root.rotation.x = .057 * Math.sin(t * 9.3) * envelope;
          root.position.y = baseHeight + .15 * Math.sin(t * 9.7) * envelope;
        }
      }
      crowd.update(dt);
    }

    function finishMotion() {
      if (roof) setRoof(requestedOpen, false, roof.done);
      if (wobble) {
        const { done } = wobble;
        wobble = undefined;
        steady();
        done?.();
      }
    }

    poseRoof(openness);
    return { root, pickable, hull, get open() { return requestedOpen; }, get openness() { return openness; }, setRoof, sway, advance, finishMotion };
  }

  function pick(pointer, camera, pavilions) {
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    let selected;
    let distance = Infinity;
    for (const pavilion of pavilions) {
      worldBounds.copy(bounds).applyMatrix4(pavilion.root.matrixWorld);
      if (!ray.ray.intersectsSphere(worldBounds)) continue;
      hits.length = 0;
      ray.intersectObjects(pavilion.pickable.filter(node => node.visible), false, hits);
      const hit = hits[0];
      if (hit && hit.distance < distance) {
        distance = hit.distance;
        selected = { pavilion, distance, part: pavilion.hull.has(hit.object) ? 'hull' : 'roof' };
      }
    }
    return selected;
  }

  return { attach, pick, dispose: crowds.dispose };
}

const path = '../libraries/three-0.180.0-assets-v1/';
const modelURL = new URL('../assets/midom-garden-dome-sliding-roof.glb', import.meta.url).href;
const yawLimit = 30;
const pitchLimit = 15;
const radians = Math.PI / 180;
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

async function loadMidomEngine() {
  const [THREE, { createAssetSession }] = await Promise.all([
    import(path + 'three.module.min.js'), import(path + 'MidomAssets.js'),
  ]);
  return { THREE, createAssetSession };
}

// The enclosing element supplies the poster and canvas. The full showcase also supplies controls.
function mountSkyCity(root, { embedded = false, loadEngine = loadMidomEngine } = {}) {
  const stage = root.querySelector('[data-sky-stage], #stage');
  const canvas = root.querySelector('[data-sky-canvas], #dome-canvas');
  const photo = root.querySelector('[data-sky-poster], #still');
  const loadButton = root.querySelector('#load-model');
  const controls = root.querySelector('#controls');
  const roofButton = root.querySelector('#roof');
  const swayButton = root.querySelector('#sway');
  const angle = root.querySelector('#angle');
  const reset = root.querySelector('#reset');
  const status = root.querySelector('#status');
  const cityButton = root.querySelector('#city-view');
  const detailButton = root.querySelector('#dome-view');
  const followButton = root.querySelector('#follow-car');
  const domeControls = root.querySelector('#dome-controls');
  const help = root.querySelector('#interaction-help');
  const panoramaHelp = help?.textContent;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = navigator.connection;
  const setStatus = text => { if (status) status.textContent = text; };
  let destroyed = false;
  let cleanupViewer;
  let stopWaiting = () => {};

  function restorePoster() {
    photo.hidden = false;
    canvas.hidden = true;
    canvas.tabIndex = -1;
    canvas.setAttribute('aria-hidden', 'true');
    if (embedded) root.dataset.skyCity = 'poster';
  }

  async function initializeViewer() {
    let renderer, assets, observer, visibility, city, pavilions, frame;
    const events = new AbortController();
    const listeners = { signal: events.signal };
    try {
      const { THREE, createAssetSession } = await loadEngine();
      if (destroyed) return;
      renderer = new THREE.WebGLRenderer({
        canvas, alpha: true, antialias: true, failIfMajorPerformanceCaveat: embedded,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, embedded ? 1.25 : 1.6));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      const scene = new THREE.Scene();
      const detailCamera = new THREE.OrthographicCamera(-12, 12, 8, -8, .1, 120);
      const target = new THREE.Vector3(0, 2.45, 0);
      scene.add(new THREE.HemisphereLight(0xc9e3f5, 0x777364, 2.05));
      const key = new THREE.DirectionalLight(0xffd9a1, 2.8);
      key.position.set(-13, 12, 10);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xa3d2ec, 1.15);
      fill.position.set(11, 7, -13);
      scene.add(fill);

      assets = createAssetSession({ assets: [modelURL], draco: false });
      const loaded = await assets.loadGLB(modelURL);
      const model = loaded.scene ?? loaded;
      pavilions = createPavilions(THREE);
      city = await createSkyCity(THREE, model, pavilions);
      const detail = pavilions.attach(model, { population: 37, seed: 6 });
      const detailPavilions = [detail];
      if (destroyed) { release(); return; }
      cleanupViewer = release;
      scene.add(city.group, model);
      model.visible = false;
      scene.fog = city.fog;
      const views = { city: { yaw: 0, pitch: 0 }, detail: { yaw: 0, pitch: 0 } };
      const pointer = new THREE.Vector2();
      const carRay = new THREE.Raycaster();
      let view = 'city';
      let drag, action = 0;
      let revealed = false, onScreen = true, lastFrame = 0;
      let lastWidth = 0, lastHeight = 0;
      let sampleAt = 0, renderedFrames = 0, slowWindows = 0;

      function currentCamera() {
        if (view === 'follow') return city.chaseCamera;
        return view === 'city' ? city.camera : detailCamera;
      }
      function currentPavilions() { return view === 'detail' ? detailPavilions : city.pavilions; }

      function render() {
        const width = stage.clientWidth;
        const height = stage.clientHeight;
        if (!width || !height) return;
        if (width !== lastWidth || height !== lastHeight) {
          const aspect = width / height;
          const horizontal = Math.max(23.1, 14.9 * aspect);
          detailCamera.left = -horizontal / 2;
          detailCamera.right = horizontal / 2;
          detailCamera.top = horizontal / aspect / 2;
          detailCamera.bottom = -detailCamera.top;
          detailCamera.updateProjectionMatrix();
          city.fit(aspect);
          renderer.setSize(width, height, false);
          lastWidth = width;
          lastHeight = height;
        }
        if (view === 'city') {
          city.look(views.city.yaw * radians, views.city.pitch * radians);
        } else if (view === 'follow') {
          city.follow();
        } else {
          const azimuth = Math.atan2(11, 31) - views.detail.yaw * radians;
          const baseElevation = Math.atan2(7.7 + 6.5 * detail.openness - target.y, 33);
          const elevation = baseElevation + views.detail.pitch * radians;
          const radius = 33 / Math.cos(baseElevation);
          const span = radius * Math.cos(elevation);
          detailCamera.position.set(Math.sin(azimuth) * span, target.y + radius * Math.sin(elevation), Math.cos(azimuth) * span);
          detailCamera.lookAt(target);
        }
        renderer.render(scene, currentCamera());
      }

      function shouldAnimate() {
        return revealed && onScreen && !document.hidden && (view === 'follow' || !reducedMotion.matches);
      }

      function syncAnimation() {
        if (shouldAnimate()) {
          if (!frame) frame = requestAnimationFrame(tick);
        } else {
          cancelAnimationFrame(frame);
          frame = 0;
          lastFrame = 0;
          sampleAt = renderedFrames = slowWindows = 0;
        }
      }

      function tick(now) {
        frame = 0;
        if (!shouldAnimate()) return;
        const elapsed = now - lastFrame;
        if (!lastFrame || elapsed >= 31) {
          const dt = lastFrame ? Math.min(.12, elapsed / 1000) : 0;
          lastFrame = now;
          if (!reducedMotion.matches) {
            for (const pavilion of currentPavilions()) pavilion.advance(dt);
          }
          if (view !== 'detail') city.advance(dt);
          render();
          if (embedded) {
            if (!sampleAt) sampleAt = now;
            renderedFrames++;
            const sampleLength = now - sampleAt;
            if (sampleLength >= 2500) {
              slowWindows = renderedFrames * 1000 / sampleLength < 14 ? slowWindows + 1 : 0;
              sampleAt = now;
              renderedFrames = 0;
              if (slowWindows >= 2) { usePoster(); return; }
            }
          }
        }
        frame = requestAnimationFrame(tick);
      }

      function aim(yaw, pitch) {
        views[view].yaw = clamp(yaw, yawLimit);
        views[view].pitch = clamp(pitch, pitchLimit);
        if (view === 'detail' && angle) angle.value = String(Math.round(-views.detail.yaw));
        render();
      }

      function roofStatus(pavilion) {
        return pavilion.open ? 'Roof open · Four sections stacked over one quarter' : 'Roof closed · Glass pavilion';
      }

      function updateRoofButton() {
        if (!roofButton) return;
        roofButton.textContent = detail.open ? 'Close roof' : 'Open roof';
        roofButton.setAttribute('aria-pressed', String(detail.open));
      }

      function toggleRoof(pavilion) {
        const notice = ++action;
        setStatus(pavilion.open ? 'Sliding roof sections closed…' : 'Sliding roof sections open…');
        pavilion.setRoof(!pavilion.open, !reducedMotion.matches, () => {
          if (notice === action) setStatus(roofStatus(pavilion));
        });
        updateRoofButton();
        render();
      }

      function sway(pavilion) {
        const notice = ++action;
        if (reducedMotion.matches) {
          setStatus('Pavilion movement is paused while reduced motion is enabled.');
          return;
        }
        setStatus('The pavilion is wobbling · Visitors are moving toward shelter');
        pavilion.sway(() => {
          if (notice === action) setStatus('The pavilion has steadied · Visitors return to the terrace shortly');
        });
      }

      function showView(next) {
        if (view === next) return;
        action++;
        const wasFollowing = view === 'follow';
        view = next;
        root.dataset.skyView = view;
        const following = next === 'follow';
        const closeUp = next === 'detail';
        if (wasFollowing) city.restoreClouds();
        stage.classList.toggle('city', !closeUp);
        canvas.classList.toggle('following', following);
        canvas.classList.remove('car-target');
        city.group.visible = !closeUp;
        model.visible = closeUp;
        scene.fog = closeUp ? null : city.fog;
        if (cityButton) cityButton.textContent = following ? 'Back to panorama' : 'Sky City';
        cityButton?.setAttribute('aria-pressed', String(next === 'city'));
        detailButton?.setAttribute('aria-pressed', String(closeUp));
        followButton?.setAttribute('aria-pressed', String(following));
        if (domeControls) domeControls.hidden = !closeUp;
        if (reset) reset.hidden = following;
        if (help) help.textContent = following
          ? 'Choose Back to panorama or press Esc to return.'
          : closeUp ? 'Drag or use the arrow keys to look around. Select the roof to slide it, or the underside to make the dome sway.' : panoramaHelp;
        updateRoofButton();
        setStatus(following ? 'Following the sky car' : closeUp ? roofStatus(detail) : 'Sky City panorama');
        render();
        syncAnimation();
      }

      function startFollowing() {
        if (view === 'follow') return;
        showView('follow');
        cityButton?.focus({ preventScroll: true });
      }

      function placePointer(event) {
        const box = canvas.getBoundingClientRect();
        pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
      }

      function distanceToCar() {
        const camera = currentCamera();
        camera.updateMatrixWorld();
        carRay.setFromCamera(pointer, camera);
        return city.carHitDistance(carRay.ray);
      }

      canvas.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary || drag) return;
        canvas.classList.remove('car-target');
        const { yaw, pitch } = views[view] ?? views.city;
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch, moved: false };
        canvas.setPointerCapture(event.pointerId);
        canvas.focus({ preventScroll: true });
      }, listeners);

      canvas.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) {
          if (view !== 'detail' && !drag && event.pointerType === 'mouse') {
            placePointer(event);
            canvas.classList.toggle('car-target', Number.isFinite(distanceToCar()));
          }
          return;
        }
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        if (view === 'follow') return;
        canvas.classList.add('dragging');
        aim(drag.yaw + dx * .16, drag.pitch + dy * .16);
      }, listeners);

      function clearDrag(event) {
        if (drag?.id !== event.pointerId) return;
        drag = undefined;
        canvas.classList.remove('dragging');
      }
      canvas.addEventListener('pointerleave', () => canvas.classList.remove('car-target'), listeners);
      canvas.addEventListener('pointercancel', clearDrag, listeners);
      canvas.addEventListener('lostpointercapture', clearDrag, listeners);
      canvas.addEventListener('pointerup', event => {
        if (drag?.id !== event.pointerId) return;
        const wasDrag = drag.moved || Math.hypot(event.clientX - drag.x, event.clientY - drag.y) >= 5;
        clearDrag(event);
        if (wasDrag) return;
        placePointer(event);
        if (view === 'follow') {
          if (Number.isFinite(distanceToCar())) showView('city');
          return;
        }
        const hit = pavilions.pick(pointer, currentCamera(), currentPavilions());
        if (view === 'city' && distanceToCar() < (hit?.distance ?? Infinity)) {
          startFollowing();
          return;
        }
        if (hit?.part === 'hull') sway(hit.pavilion);
        if (hit?.part === 'roof') toggleRoof(hit.pavilion);
      }, listeners);

      const stepKeys = { ArrowLeft: [5, 0], ArrowRight: [-5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] };
      canvas.addEventListener('keydown', event => {
        if (embedded && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          if (view === 'follow') showView('city');
          else startFollowing();
          return;
        }
        if (view === 'follow') return;
        if (event.key === 'Home') {
          event.preventDefault();
          aim(0, 0);
        } else if (Object.hasOwn(stepKeys, event.key)) {
          event.preventDefault();
          const [dx, dy] = stepKeys[event.key];
          aim(views[view].yaw + dx, views[view].pitch + dy);
        }
      }, listeners);

      // Prepare a frame under the poster without running the animation loop.
      canvas.hidden = false;
      render();
      observer = new ResizeObserver(render);
      observer.observe(stage);
      visibility = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        syncAnimation();
      });
      visibility.observe(stage);
      document.addEventListener('visibilitychange', syncAnimation, listeners);
      reducedMotion.addEventListener('change', () => {
        if (reducedMotion.matches) {
          for (const pavilion of [...city.pavilions, detail]) pavilion.finishMotion();
          render();
        }
        syncAnimation();
      }, listeners);
      cityButton?.addEventListener('click', () => showView('city'), listeners);
      detailButton?.addEventListener('click', () => showView('detail'), listeners);
      followButton?.addEventListener('click', startFollowing, listeners);
      document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || view !== 'follow') return;
        if (embedded && document.activeElement !== canvas) return;
        event.preventDefault();
        showView('city');
        followButton?.focus({ preventScroll: true });
      }, listeners);
      angle?.addEventListener('input', () => aim(-Number(angle.value), views.detail.pitch), listeners);
      roofButton?.addEventListener('click', () => toggleRoof(detail), listeners);
      swayButton?.addEventListener('click', () => sway(detail), listeners);
      reset?.addEventListener('click', () => aim(0, 0), listeners);
      if (embedded) {
        canvas.addEventListener('webglcontextlost', usePoster, listeners);
        reducedMotion.addEventListener('change', event => { if (event.matches) usePoster(); }, listeners);
        saveData?.addEventListener('change', () => { if (saveData.saveData) usePoster(); }, listeners);
      }
      window.addEventListener('pagehide', event => { if (!event.persisted) release(); }, listeners);
      return {
        reveal() {
          render();
          revealed = true;
          photo.hidden = true;
          canvas.removeAttribute('aria-hidden');
          canvas.tabIndex = 0;
          if (loadButton) loadButton.hidden = true;
          if (controls) controls.hidden = false;
          if (help) help.hidden = false;
          setStatus('Sky City panorama');
          root.dataset.skyView = 'city';
          if (embedded) root.dataset.skyCity = 'interactive';
          else cityButton?.focus();
          syncAnimation();
        },
      };
    } catch (error) {
      release();
      restorePoster();
      throw error;
    }

    function release() {
      events.abort();
      cancelAnimationFrame(frame);
      observer?.disconnect();
      visibility?.disconnect();
      city?.dispose();
      pavilions?.dispose();
      assets?.dispose();
      renderer?.dispose();
      if (embedded) renderer?.forceContextLoss();
    }
  }

  let preparingViewer;
  let viewerReady = false;

  function prepareViewer() {
    if (!preparingViewer) {
      preparingViewer = initializeViewer().then(viewer => {
        viewerReady = Boolean(viewer);
        return viewer;
      }).catch(error => {
        preparingViewer = undefined;
        throw error;
      });
    }
    return preparingViewer;
  }

  function usePoster() {
    if (destroyed) return;
    destroyed = true;
    stopWaiting();
    cleanupViewer?.();
    restorePoster();
  }

  function warmAtIdle(warm) {
    photo.decode().catch(() => {}).then(() => {
      if (destroyed) return;
      if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 900 });
      else window.requestAnimationFrame(() => window.requestAnimationFrame(warm));
    });
  }

  if (embedded) {
    restorePoster();
    const canAnimate = () => !reducedMotion.matches && !saveData?.saveData &&
      !(navigator.deviceMemory <= 2) && typeof WebGL2RenderingContext !== 'undefined';
    if (!canAnimate()) return usePoster;
    let inView = false;
    const startWhenVisible = () => {
      if (!inView || document.hidden || destroyed) return;
      stopWaiting();
      warmAtIdle(async () => {
        if (!canAnimate() || destroyed) return;
        try {
          const viewer = await prepareViewer();
          if (!destroyed && canAnimate()) viewer?.reveal();
          else usePoster();
        } catch {
          usePoster();
        }
      });
    };
    const waiting = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      startWhenVisible();
    });
    stopWaiting = () => {
      waiting.disconnect();
      document.removeEventListener('visibilitychange', startWhenVisible);
    };
    document.addEventListener('visibilitychange', startWhenVisible);
    waiting.observe(stage);
  } else {
    loadButton.addEventListener('click', async () => {
      loadButton.disabled = true;
      if (!viewerReady) setStatus('Loading Sky City…');
      try {
        (await prepareViewer())?.reveal();
      } catch (error) {
        console.error(error);
        loadButton.disabled = false;
        setStatus('The 3D view could not load. The Blender render is shown above.');
      }
    });
    warmAtIdle(() => {
      prepareViewer().then(() => {
        if (!loadButton.disabled && !photo.hidden) setStatus('3D view ready');
      }).catch(() => {
        // The still remains visible and the button can retry after a failed preload.
      });
    });
  }

  return usePoster;
}

mountSkyCity(document.querySelector('[data-sky-embed]'), { embedded: true });
