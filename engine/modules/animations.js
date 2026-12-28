import gsap from 'gsap';

function setObjectOpacity(obj, opacity) {
  obj.traverse((child) => {
    if (child.isMesh && child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        m.transparent = true;
        m.opacity = opacity;
      });
    }
  });
}

export function buildAnimations(spec, registry, cameraRig, vfx) {
  const tl = gsap.timeline({ paused: true });

  // Ensure timeline spans full exact duration
  tl.set({}, {}, spec.video.duration);

  // Camera keyframes
  cameraRig.attachKeyframes(tl);

  const fadeInitTargets = new Set();
  const fillInitTargets = new Set();
  // Sort animations chronologically so earliest action wins t=0 initial state
  const sortedAnims = [...spec.animations].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));

  // Declarative JSON animations
  for (const a of sortedAnims) {
    const obj = registry[a.target];
    if (!obj) {
      console.warn(`[animations] Target not found in registry: ${a.target}`);
      continue;
    }
    const start = a.t ?? 0;
    const dur = Math.max(0.001, a.duration ?? 1.0);
    const ease = a.ease || 'power2.inOut';

    switch (a.action) {
      case 'move': {
        const props = { duration: dur, ease };
        if (a.to) {
          props.x = a.to[0];
          props.y = a.to[1];
          props.z = a.to[2];
        }
        if (a.from) {
          tl.set(obj.position, { x: a.from[0], y: a.from[1], z: a.from[2] }, 0);
        }
        tl.to(obj.position, props, start);
        break;
      }
      case 'rotate': {
        const props = { duration: dur, ease };
        if (a.to) {
          props.x = a.to[0];
          props.y = a.to[1];
          props.z = a.to[2];
        }
        tl.to(obj.rotation, props, start);
        break;
      }
      case 'scale': {
        const toArr = Array.isArray(a.to) ? a.to : [a.to ?? 1, a.to ?? 1, a.to ?? 1];
        if (a.from !== undefined) {
          const fromArr = Array.isArray(a.from) ? a.from : [a.from, a.from, a.from];
          tl.set(obj.scale, { x: fromArr[0], y: fromArr[1], z: fromArr[2] }, 0);
        }
        tl.to(obj.scale, { x: toArr[0], y: toArr[1], z: toArr[2], duration: dur, ease }, start);
        break;
      }
      case 'fade': {
        const fromV = a.from ?? 0;
        const toV = a.to ?? 1;
        const state = { v: fromV };
        if (!fadeInitTargets.has(a.target)) {
          fadeInitTargets.add(a.target);
          tl.set(obj, { visible: fromV > 0.005 }, 0);
          setObjectOpacity(obj, fromV);
        }
        tl.fromTo(
          state,
          { v: fromV },
          {
            v: toV,
            duration: dur,
            ease,
            immediateRender: false,
            onUpdate: () => {
              obj.visible = state.v > 0.005;
              setObjectOpacity(obj, state.v);
            },
          },
          start
        );
        break;
      }
      case 'reveal': {
        // Object slides into final position smoothly & appears cleanly
        const targetPos = { x: obj.position.x, y: obj.position.y, z: obj.position.z };
        const offset = a.offset || [0, -2.5, 0];
        tl.set(obj, { visible: false }, 0);
        tl.set(
          obj.position,
          {
            x: targetPos.x + offset[0],
            y: targetPos.y + offset[1],
            z: targetPos.z + offset[2],
          },
          0
        );
        tl.set(obj, { visible: true }, start);
        tl.to(
          obj.position,
          { x: targetPos.x, y: targetPos.y, z: targetPos.z, duration: dur, ease: a.ease || 'back.out(1.2)' },
          start
        );
        break;
      }
      case 'cutaway_open': {
        // Slide earth panel downward or away and fade cleanly near the end
        const dir = a.direction || [0, -3.4, 0];
        const basePos = { x: obj.position.x, y: obj.position.y, z: obj.position.z };
        const fade = { v: 1 };
        tl.to(
          obj.position,
          {
            x: basePos.x + dir[0],
            y: basePos.y + dir[1],
            z: basePos.z + dir[2],
            duration: dur,
            ease: a.ease || 'power2.inOut',
          },
          start
        );
        tl.to(
          fade,
          {
            v: 0,
            duration: dur * 0.55,
            ease: 'power1.in',
            onUpdate: () => {
              obj.visible = fade.v > 0.01;
              setObjectOpacity(obj, fade.v);
            },
          },
          start + dur * 0.45
        );
        break;
      }
      case 'fill': {
        const fromY = a.from ?? 0.001;
        const toY = a.to ?? 1.0;
        if (!fillInitTargets.has(a.target)) {
          fillInitTargets.add(a.target);
          tl.set(obj.scale, { y: fromY }, 0);
        }
        tl.fromTo(
          obj.scale,
          { y: fromY },
          { y: toY, duration: dur, ease, immediateRender: false },
          start
        );
        break;
      }
      case 'outline_pulse': {
        const state = { v: 0 };
        tl.to(
          state,
          {
            v: 0.9,
            duration: dur * 0.35,
            ease: 'power2.out',
            onUpdate: () => setObjectOpacity(obj, state.v),
          },
          start
        );
        tl.to(
          state,
          {
            v: 0,
            duration: dur * 0.45,
            ease: 'power2.in',
            onUpdate: () => setObjectOpacity(obj, state.v),
          },
          start + dur * 0.55
        );
        break;
      }
      case 'spin': {
        const axis = a.axis || 'z';
        const turns = a.turns ?? 10;
        tl.to(
          obj.rotation,
          { [axis]: (obj.rotation[axis] || 0) - Math.PI * 2 * turns, duration: dur, ease: a.ease || 'power1.in' },
          start
        );
        break;
      }
      case 'glow_on': {
        const state = { v: a.from ?? 0 };
        const applyGlow = (val) => {
          obj.traverse((child) => {
            if (child.isMesh && child.userData?.isGlowTarget && child.material) {
              child.material.emissiveIntensity = val;
            }
          });
        };
        applyGlow(state.v);
        tl.to(
          state,
          {
            v: a.to ?? 2.2,
            duration: dur,
            ease: a.ease || 'power2.out',
            onUpdate: () => applyGlow(state.v),
          },
          start
        );
        break;
      }
      default:
        console.warn(`[animations] Unknown action: ${a.action}`);
    }
  }

  // Deterministic cloud drifting update helper
  const updateAmbient = (t) => {
    if (registry.clouds) {
      registry.clouds.children.forEach((cloud) => {
        const baseX = cloud.userData.baseX ?? 0;
        const speed = cloud.userData.speed ?? 0.15;
        cloud.position.x = baseX + t * speed;
      });
    }
    if (vfx) vfx.update(t);
  };

  return { timeline: tl, updateAmbient };
}
