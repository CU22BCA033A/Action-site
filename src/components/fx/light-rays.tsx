"use client";

import { useEffect, useRef } from "react";

/**
 * Volumetric "stage light" rays behind the hero, drawn by a tiny WebGL
 * fragment shader through OGL (portfolio site LightRays). The beam falls
 * from the top centre, sways slowly and leans toward the mouse. It stops
 * drawing when off-screen or in a hidden tab, and holds still under
 * reduced motion. Without WebGL nothing is drawn and the page is unchanged.
 */
const frag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uGain;
varying vec2 vUv;

float hash(float n){ return fract(sin(n)*43758.5453); }
float noise(float x){ float i=floor(x); float f=fract(x); return mix(hash(i),hash(i+1.0),f*f*(3.0-2.0*f)); }

void main(){
  vec2 p = vUv * uRes;
  vec2 origin = vec2(uRes.x*0.5 + (uMouse.x-0.5)*uRes.x*0.12, uRes.y*1.08);
  vec2 d = p - origin;
  float dist = length(d);
  float ang = atan(d.x, -d.y);
  float lean = (uMouse.x-0.5)*0.25 + sin(uTime*0.25)*0.05;
  float a = ang - lean;
  float cone = smoothstep(0.55, 0.0, abs(a));
  float streak = 0.55 + 0.45*noise(a*28.0 + uTime*0.6) * noise(a*9.0 - uTime*0.35);
  float fall = exp(-dist / (uRes.y*0.75));
  float intensity = cone * streak * fall;
  vec3 col = mix(uColA, uColB, smoothstep(-0.4, 0.4, a));
  float alpha = clamp(intensity*uGain, 0.0, 1.0);
  gl_FragColor = vec4(col*alpha, alpha);
}`;

const vert = /* glsl */ `
attribute vec2 position;
varying vec2 vUv;
void main(){ vUv = position*0.5+0.5; gl_Position = vec4(position,0.0,1.0); }`;

export function LightRays({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};
    void (async () => {
      const { Renderer, Program, Mesh, Triangle } = await import("ogl");
      if (disposed) return;
      let renderer: InstanceType<typeof Renderer>;
      try {
        renderer = new Renderer({ alpha: true, premultipliedAlpha: true, dpr: Math.min(window.devicePixelRatio || 1, 1.5) });
      } catch {
        return;
      }
      const gl = renderer.gl;
      if (!gl) return;
      const canvas = gl.canvas as HTMLCanvasElement;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.setAttribute("aria-hidden", "true");
      el.appendChild(canvas);
      const light = () => document.documentElement.getAttribute("data-theme") === "light";
      const colours = () =>
        light()
          ? { a: [0.04, 0.58, 0.5], b: [0.33, 0.34, 0.88], gain: 0.55 }
          : { a: [0.25, 0.95, 0.8], b: [0.45, 0.45, 1.0], gain: 1.1 };
      const c = colours();
      const program = new Program(gl, {
        vertex: vert,
        fragment: frag,
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uRes: { value: [1, 1] },
          uMouse: { value: [0.5, 0.5] },
          uColA: { value: c.a },
          uColB: { value: c.b },
          uGain: { value: c.gain },
        },
      });
      const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
      const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let visible = true;
      let raf = 0;
      const frame = (t: number) => {
        mouse.x += (mouse.tx - mouse.x) * 0.05;
        mouse.y += (mouse.ty - mouse.y) * 0.05;
        program.uniforms.uTime.value = reduce ? 0 : t * 0.001;
        program.uniforms.uMouse.value = [mouse.x, mouse.y];
        renderer.render({ scene: mesh });
      };
      const loop = (t: number) => {
        raf = 0;
        if (!visible || document.hidden) return;
        frame(t);
        if (!reduce) raf = requestAnimationFrame(loop);
      };
      const start = () => {
        if (!raf) raf = requestAnimationFrame(loop);
      };
      const resize = () => {
        const w = el.clientWidth || 1;
        const h = el.clientHeight || 1;
        renderer.setSize(w, h);
        program.uniforms.uRes.value = [w * renderer.dpr, h * renderer.dpr];
        start();
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        mouse.tx = e.clientX / window.innerWidth;
        mouse.ty = e.clientY / window.innerHeight;
      };
      const onTheme = () => {
        const n = colours();
        program.uniforms.uColA.value = n.a;
        program.uniforms.uColB.value = n.b;
        program.uniforms.uGain.value = n.gain;
        start();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      const io = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
      });
      io.observe(el);
      const mo = new MutationObserver(onTheme);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("visibilitychange", start);
      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        mo.disconnect();
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("visibilitychange", start);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        canvas.remove();
      };
    })();
    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={host} className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-[85vh] ${className}`} aria-hidden="true" />;
}
