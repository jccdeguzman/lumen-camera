import { FILTERS, GROUPS } from "./filters.js";

const $ = (id) => document.getElementById(id);

// ---------- WebGL renderer ----------
const VS = `attribute vec2 p;varying vec2 uv;varying vec2 sc;uniform vec4 crop;uniform float flipX;
void main(){vec2 t=p*.5+.5;sc=t;t.y=1.-t.y;if(flipX>.5)t.x=1.-t.x;uv=crop.xy+t*crop.zw;gl_Position=vec4(p,0,1);}`;

const FS = `precision highp float;
varying vec2 uv;varying vec2 sc;uniform sampler2D tex;uniform sampler2D lut;uniform sampler2D mask;uniform float portrait;
uniform vec2 res;uniform vec2 texel;uniform float seed;uniform float amount;
uniform float exposure,temp,tint,contrast,sat,vib,mono,halation,bloom,softness,edgeBlur,vignette,grain,grainSize,fringe;
uniform vec3 monoMix,shTint,hiTint,leak,bandShift,bandSat;uniform float bands,snow;
const vec3 L=vec3(.2126,.7152,.0722);
float hash(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));
 vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);float e=1e-10;
 return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}
vec3 hsv2rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
float bandW(float h,float ctr){float d=abs(fract(h-ctr+.5)-.5);return 1.-smoothstep(0.,.21,d);}
float curve(float x){return texture2D(lut,vec2(clamp(x,0.,1.)*(255./256.)+.5/256.,.5)).r;}
void main(){
 float asp=res.x/res.y;vec2 dc=(sc-.5)*vec2(asp,1.);float er=length(dc)/length(vec2(asp,1.)*.5);
 vec3 o=texture2D(tex,uv).rgb;vec3 c=o;
 if(fringe>0.){vec2 off=(sc-.5)*2.*fringe*texel*res.y/1080.;
  c=vec3(texture2D(tex,uv+off).r,o.g,texture2D(tex,uv-off).b);}
 if(portrait>0.){float m=smoothstep(.25,.75,texture2D(mask,uv).r);
  if(m<.99){float R=portrait*res.y*.03;vec3 acc=vec3(0);float wsum=0.;
   for(int i=0;i<32;i++){float fi=float(i);float rr=sqrt((fi+.5)/32.)*R;float a=fi*2.39996;
    vec2 q=uv+vec2(cos(a),sin(a))*rr*texel;float mq=texture2D(mask,q).r;
    vec3 s=texture2D(tex,q).rgb;float w=(1.+4.*pow(dot(s,L),4.))*(1.-mq*.9);acc+=s*w;wsum+=w;}
   c=mix(acc/max(wsum,1e-3),c,m);}}
 float soft=clamp(softness+edgeBlur*smoothstep(.3,1.,er)*1.6,0.,1.);
 float glowAmt=halation+bloom;vec3 glow=vec3(0);
 if(soft>0.||glowAmt>0.){
  float r=res.y/1080.*(5.+10.*soft);vec3 b=vec3(0);float g=0.;
  for(int i=0;i<12;i++){float a=float(i)*.5236+(i>5?.26:0.);float rr=i>5?r*2.4:r;
   vec3 s=texture2D(tex,uv+vec2(cos(a),sin(a))*rr*texel).rgb;b+=s;
   g+=max(dot(s,L)*exp2(exposure)-.72,0.);}
  c=mix(c,b/12.,soft);glow=vec3(g/12.);}
 c*=exp2(exposure);
 c.r*=1.+temp*.15;c.b*=1.-temp*.15;c.g*=1.-tint*.1;
 if(bands>.5&&mono<.5){vec3 h=rgb2hsv(clamp(c,0.,1.));vec3 w=vec3(bandW(h.x,0.),bandW(h.x,1./3.),bandW(h.x,2./3.));
  h.x=fract(h.x+dot(w,bandShift));h.y=clamp(h.y*(1.+dot(w,bandSat)),0.,1.);c=hsv2rgb(h);}
 if(mono>.5)c=vec3(dot(c,monoMix));
 c=vec3(curve(c.r),curve(c.g),curve(c.b));
 vec3 s3=c*c*(3.-2.*c);
 c=contrast>0.?mix(c,s3,min(contrast*1.4,1.)):mix(c,vec3(.5),-contrast*.6);
 float l=dot(c,L);float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
 c=mix(vec3(l),c,max(0.,1.+sat+vib*(1.-clamp((mx-mn)*2.,0.,1.))));
 l=clamp(dot(c,L),0.,1.);
 c+=shTint*(1.-smoothstep(0.,.65,l))+hiTint*smoothstep(.35,1.,l);
 c+=glow*(vec3(1.,.32,.12)*halation*2.2+vec3(1.,.97,.92)*bloom*1.6);
 c*=1.-vignette*.85*smoothstep(.35,1.15,er);
 if(leak.z>0.){vec2 lv=(sc-leak.xy)*vec2(asp,1.);float m=exp(-dot(lv,lv)*2.5)*leak.z;
  c=1.-(1.-clamp(c,0.,1.))*(1.-vec3(1.,.42,.12)*m);}
 if(snow>0.){float fl=0.;
  for(int i=0;i<3;i++){float fi=float(i);float sc2=7.+fi*6.;
   vec2 p=sc*vec2(asp,1.)*sc2;p.y+=seed*(.35+fi*.25)*sc2*.12;p.x+=sin(p.y*.6+fi*2.1+seed*.5)*.25;
   vec2 cl=floor(p),fp=fract(p)-.5;float h=hash(cl+fi*17.3);
   vec2 off=(vec2(hash(cl+1.7),hash(cl+3.9))-.5)*.6;float r=(.06+.08*hash(cl+7.7))*(1.-fi*.18);
   fl=max(fl,step(1.-snow*.6,h)*smoothstep(r,r*.35,length(fp-off))*(1.-fi*.25));}
  c=mix(c,vec3(.97,.98,1.),fl*.92);}
 if(grain>0.){vec2 q=gl_FragCoord.xy/(grainSize*res.y/1440.);
  float n=noise(q+seed*91.7)*.6+noise(q*2.1-seed*37.3)*.4;
  float lm=clamp(dot(c,L),0.,1.);c+=(n-.5)*grain*.3*(1.-pow(abs(lm-.5)*2.,2.)*.6);}
 c=clamp(c,0.,1.);
 gl_FragColor=vec4(mix(o,c,amount),1.);
}`;

// hue in degrees -> RGB (full saturation), centred on zero so it can be added as a tint
function hueTint([h, s] = [0, 0], k) {
  const f = (n) => { const x = (n + h / 60) % 6; return 1 - Math.max(0, Math.min(x, 4 - x, 1)); };
  const rgb = [f(5), f(3), f(1)]; const m = (rgb[0] + rgb[1] + rgb[2]) / 3;
  return rgb.map((v) => (v - m) * (s / 100) * k);
}
// 256-entry tone curve through black point, curve points and white point (monotone cubic)
function buildLut(f) {
  const pts = [[0, f.black ?? 0], ...(f.curve ?? []), [255, f.white ?? 255]].map(([x, y]) => [x / 255, y / 255]);
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  const out = new Uint8Array(256);
  for (let j = 0, i = 0; j < 256; j++) {
    const x = j / 255; while (i < n - 2 && x > pts[i + 1][0]) i++;
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = x1 - x0, t = (x - x0) / h;
    const t2 = t * t, t3 = t2 * t;
    const y = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m[i + 1];
    out[j] = Math.round(Math.max(0, Math.min(1, y)) * 255);
  }
  return out;
}

class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
    if (!gl) throw new Error("WebGL is not available on this device.");
    this.gl = gl; this.canvas = canvas;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr); this.pr = pr;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const mk = (unit) => { gl.activeTexture(gl.TEXTURE0 + unit); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.maskTex = mk(2); this.lutTex = mk(1); this.srcTex = mk(0);
    gl.uniform1i(gl.getUniformLocation(pr, "tex"), 0); gl.uniform1i(gl.getUniformLocation(pr, "lut"), 1); gl.uniform1i(gl.getUniformLocation(pr, "mask"), 2);
    this.u = {}; this.lutFor = null;
  }
  loc(n) { return this.u[n] ??= this.gl.getUniformLocation(this.pr, n); }
  // src: video/image/canvas; sw,sh: source size; crop: [x,y,w,h] in 0..1
  draw(src, sw, sh, crop, f, { amount = 1, flip = false, seed = 0, leak = [0, 0, 0], blur = 0, mask = null } = {}) {
    const gl = this.gl, u = (n, v) => gl.uniform1f(this.loc(n), v);
    if (mask && this.maskVer !== mask.ver) {
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, mask.w, mask.h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, mask.data);
      gl.activeTexture(gl.TEXTURE0); this.maskVer = mask.ver;
    }
    u("portrait", mask ? blur : 0);
    if (this.lutFor !== f) {
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, f._lut ??= buildLut(f));
      gl.activeTexture(gl.TEXTURE0); this.lutFor = f;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform4f(this.loc("crop"), ...crop);
    u("flipX", flip ? 1 : 0);
    gl.uniform2f(this.loc("res"), this.canvas.width, this.canvas.height);
    gl.uniform2f(this.loc("texel"), 1 / sw, 1 / sh);
    u("seed", seed); u("amount", amount);
    u("exposure", f.exposure ?? 0); u("temp", (f.temp ?? 0) / 100); u("tint", (f.tint ?? 0) / 100);
    u("contrast", (f.contrast ?? 0) / 100); u("sat", (f.sat ?? 0) / 100); u("vib", (f.vibrance ?? 0) / 100);
    u("mono", f.mono ? 1 : 0); gl.uniform3fv(this.loc("monoMix"), f.mono ?? [0.3, 0.59, 0.11]);
    gl.uniform3fv(this.loc("shTint"), hueTint(f.shadows, 0.55));
    gl.uniform3fv(this.loc("hiTint"), hueTint(f.highs, 0.45));
    for (const k of ["halation", "bloom", "softness", "edgeBlur", "vignette", "grain"]) u(k, (f[k] ?? 0) / 100);
    u("grainSize", 1 + (f.grainSize ?? 1.5) * 0.6); u("snow", (f.snow ?? 0) / 100); u("fringe", f.fringe ?? 0);
    gl.uniform3fv(this.loc("leak"), f.leak ? leak : [0, 0, 0]);
    const b = f.bands || {}, band = (k, i) => (b[k]?.[i] ?? 0);
    u("bands", f.bands ? 1 : 0);
    gl.uniform3f(this.loc("bandShift"), band("red", 0) / 360, band("green", 0) / 360, band("blue", 0) / 360);
    gl.uniform3f(this.loc("bandSat"), band("red", 1) / 100, band("green", 1) / 100, band("blue", 1) / 100);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
const randLeak = () => { const e = Math.floor(Math.random() * 4); const t = Math.random();
  const xy = [[t, -0.05], [1.05, t], [t, 1.05], [-0.05, t]][e]; return [...xy, 0.35 + Math.random() * 0.45]; };

// ---------- state ----------
const RATIOS = [["3:4", 3 / 4], ["1:1", 1], ["9:16", 9 / 16]];
const TIMERS = [0, 3, 10];
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem("cam." + k)); localStorage.setItem("cam." + k, JSON.stringify(v)); } catch { return null; } };
const st = {
  look: Math.max(0, FILTERS.findIndex((f) => f.id === store("lookId"))),
  amounts: store("amounts") ?? {},
  ratio: store("ratio") ?? 0,
  timer: store("timer") ?? 0,
  grid: store("grid") ?? false,
  facing: store("facing") ?? "environment",
  zoom: 1, digital: 1, portrait: false, mask: null, depth: 0,
  frameSel: store("frameSel") ?? "auto", paper: store("paper") ?? "auto",
  stream: null, still: null, live: false, compare: false, busy: false, leak: randLeak(),
};

const video = document.createElement("video");
video.playsInline = true; video.muted = true; video.setAttribute("playsinline", "");
const cv = $("cv");
let R;
try { R = new Renderer(cv); } catch (e) { showMsg("This device can't run the filters", e.message); }
const thumbCv = document.createElement("canvas"); thumbCv.width = thumbCv.height = 104;
let TR; try { TR = new Renderer(thumbCv); } catch {}

function srcSize() {
  if (st.still) return [st.still.width, st.still.height];
  return [video.videoWidth, video.videoHeight];
}
function cropFor(sw, sh, ratio) {
  const want = ratio, have = sw / sh;
  if (have > want) { const w = want / have; return [(1 - w) / 2, 0, w, 1]; }
  const h = have / want; return [0, (1 - h) / 2, 1, h];
}
// Instant-print frames. Sizes are fractions of the picture's width; aspect is the picture's width/height.
const FRAMES = {
  instant: { aspect: 1, side: 0.057, top: 0.07, bottom: 0.285, paper: "#f3efe6" },      // classic square print
  mini: { aspect: 46 / 62, side: 0.087, top: 0.15, bottom: 0.39, paper: "#f6f4ef" },     // credit-card size print
  wide: { aspect: 99 / 62, side: 0.045, top: 0.07, bottom: 0.17, paper: "#f4f2ec" },     // landscape print
  peel: { aspect: 3 / 4, side: 0.05, top: 0.05, bottom: 0.08, paper: "#1d1916" },        // peel-apart, dark border
};
const FRAME_NAMES = { auto: "Look's own", none: "None", instant: "Square", mini: "Mini", wide: "Wide", peel: "Peel-Apart" };
const PAPERS = { auto: ["Default", null], cream: ["Cream", "#f3efe6"], white: ["White", "#fbfbf9"], black: ["Black", "#141312"], kraft: ["Kraft", "#c9b08a"], sage: ["Sage", "#c9d3c1"], blush: ["Blush", "#efd6d2"] };
// the frame in use: the person's pick wins over the look's own frame
function frameOf(f) {
  const sel = st.frameSel ?? "auto", key = sel === "auto" ? f.frame : sel === "none" ? null : sel;
  const fr = FRAMES[key]; if (!fr) return null;
  const p = PAPERS[st.paper]?.[1]; return p ? { ...fr, paper: p } : fr;
}
function placeFrame() {
  const fr = frameOf(FILTERS[st.look]), box = $("frame"), c = cv.style;
  if (!fr) { box.style.background = ""; c.left = c.top = "0"; c.width = c.height = "100%"; box.style.aspectRatio = `${cv.width}/${cv.height}`; fitFrame(); return; }
  const ih = 1 / fr.aspect, W = 1 + 2 * fr.side, H = ih + fr.top + fr.bottom;
  box.style.aspectRatio = `${W}/${H}`; box.style.background = fr.paper; fitFrame();
  c.left = (fr.side / W) * 100 + "%"; c.width = (1 / W) * 100 + "%";
  c.top = (fr.top / H) * 100 + "%"; c.height = (ih / H) * 100 + "%";
}
// size the viewfinder box to fit the space at its aspect ratio
function fitFrame() {
  const v = $("view"), box = $("frame"), [w, h] = (box.style.aspectRatio || "3/4").split("/").map(Number);
  const r = w / h, vw = v.clientWidth, vh = v.clientHeight; if (!vw || !vh) return;
  box.style.width = Math.min(vw, vh * r) + "px";
}
addEventListener("resize", fitFrame);
function layout() {
  const [sw, sh] = srcSize(); if (!sw) return;
  let r = RATIOS[st.ratio][1];
  if (sw > sh) r = 1 / r; // landscape source (e.g. imported photo)
  const fr = frameOf(FILTERS[st.look]); if (fr) r = fr.aspect;
  const crop = cropFor(sw, sh, r);
  // cap preview to ~1440 px tall for speed; capture renders full size
  const scale = Math.min(1, 1440 / (sh * crop[3]));
  cv.width = Math.round(sw * crop[2] * scale); cv.height = Math.round(sh * crop[3] * scale);
  st.crop = crop; placeFrame();
}

// ---------- camera ----------
async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) return noCamera();
  st.stream?.getTracks().forEach((t) => t.stop());
  try {
    st.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: st.facing, width: { ideal: 4032 }, height: { ideal: 3024 } },
    });
  } catch (e) {
    return noCamera(e.name === "NotAllowedError" ? "Camera access was declined. Allow it in Settings, or take a photo instead." : null);
  }
  video.srcObject = st.stream;
  await video.play().catch(() => {});
  st.live = true; st.still = null;
  $("msg").classList.remove("on");
  await new Promise((r) => video.videoWidth ? r() : video.addEventListener("loadedmetadata", r, { once: true }));
  await pickMultiLens();
  setupZoom();
  layout(); setTimeout(makeThumbs, 600);
}
// On iPhones with several back lenses, the combined "triple / dual wide" camera lets zoom slide
// from the ultra-wide (0.5x) to the telephoto like the built-in Camera app.
async function pickMultiLens() {
  if (st.facing !== "environment" || st.triedMulti) return;
  st.triedMulti = true;
  try {
    const track = st.stream.getVideoTracks()[0];
    if (/triple|dual/i.test(track.label)) return;
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
    const multi = devs.find((d) => /triple/i.test(d.label)) || devs.find((d) => /dual wide/i.test(d.label)) || devs.find((d) => /dual/i.test(d.label) && !/front/i.test(d.label));
    if (!multi) return;
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { deviceId: { exact: multi.deviceId }, width: { ideal: 4032 }, height: { ideal: 3024 } } });
    st.stream.getTracks().forEach((t) => t.stop());
    st.stream = s; video.srcObject = s; await video.play().catch(() => {});
    await new Promise((r) => (video.videoWidth ? r() : video.addEventListener("loadedmetadata", r, { once: true })));
  } catch {}
}
function setupZoom() {
  const track = st.stream?.getVideoTracks()[0];
  const cap = track?.getCapabilities?.().zoom;
  // ultra-wide is part of the triple / dual-wide camera, where hardware zoom 1 = the 0.5x view
  const scale = /triple|dual wide/i.test(track?.label || "") ? 2 : 1;
  st.hw = cap && cap.max > cap.min ? { track, min: cap.min / scale, max: Math.min(cap.max / scale, 15), scale } : null;
  st.zoomMin = st.hw ? Math.min(1, st.hw.min) : 1;
  st.zoomMax = st.hw ? st.hw.max : 5;
  st.digital = 1;
  setZoom(1, true);
}
let zoomQ = null, zoomBusy = false;
function setZoom(z, quiet) {
  z = Math.max(st.zoomMin ?? 1, Math.min(st.zoomMax ?? 5, z));
  st.zoom = z;
  if (st.hw && st.live) {
    st.digital = 1; zoomQ = z * st.hw.scale;
    if (!zoomBusy) (async function run() { zoomBusy = true; while (zoomQ !== null) { const q = zoomQ; zoomQ = null;
      await st.hw.track.applyConstraints({ advanced: [{ zoom: q }] }).catch(() => {}); } zoomBusy = false; })();
  } else st.digital = Math.max(1, z);
  renderZoom(quiet);
}
function renderZoom(quiet) {
  const stops = [st.zoomMin < 0.95 ? 0.5 : null, 1, 2, st.zoomMax >= 3 ? 3 : null].filter((v) => v !== null);
  const near = stops.reduce((b, v) => (Math.abs(Math.log(v / st.zoom)) < Math.abs(Math.log(b / st.zoom)) ? v : b), stops[0]);
  const fmt = (v) => (v < 1 ? "." + Math.round(v * 10) : Number.isInteger(v) ? String(v) : v.toFixed(1)) ;
  $("zoom").innerHTML = stops.map((v) => `<button data-z="${v}" class="${v === near ? "sel" : ""}">${v === near ? fmt(+st.zoom.toFixed(1)) + "×" : fmt(v)}</button>`).join("");
  if (!quiet) { const lb = $("label"); lb.textContent = fmt(+st.zoom.toFixed(1)) + "×"; lb.classList.add("on"); clearTimeout(selectLook.t); selectLook.t = setTimeout(() => lb.classList.remove("on"), 700); }
}
// crop after digital zoom, centred
function effCrop() {
  const c = st.crop, d = st.digital || 1; if (d === 1) return c;
  return [c[0] + (c[2] * (1 - 1 / d)) / 2, c[1] + (c[3] * (1 - 1 / d)) / 2, c[2] / d, c[3] / d];
}
function noCamera(why) {
  st.live = false;
  showMsg("Camera isn't available here", why || "This page can't open the live camera. Take a photo with your phone's camera and apply the filters to it.", true);
}
function showMsg(t, p, btn) {
  $("msgT").textContent = t; $("msgP").textContent = p; $("msgB").hidden = !btn; $("msg").classList.add("on");
}

// ---------- portrait mode ----------
// Finds people in the frame (on-device, no upload) and blurs everything else.
let seg = null, segLoading = null, segBusy = false, segT = 0;
async function loadSeg() {
  segLoading ??= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import("./vendor/mediapipe/vision_bundle.mjs");
    const files = await FilesetResolver.forVisionTasks(new URL("vendor/mediapipe", location.href).href);
    const opts = (delegate) => ({ baseOptions: { modelAssetPath: "vendor/mediapipe/selfie_segmenter.tflite", delegate },
      runningMode: "VIDEO", outputConfidenceMasks: true, outputCategoryMask: false });
    seg = await ImageSegmenter.createFromOptions(files, opts("GPU")).catch(() => ImageSegmenter.createFromOptions(files, opts("CPU")));
  })();
  return segLoading;
}
function segment() {
  if (!seg || segBusy) return;
  const now = performance.now(); if (now - segT < 60 && !st.still) return; // ~15 updates a second is plenty
  segBusy = true; segT = Math.max(now, segT + 1);
  try {
    seg.segmentForVideo(st.still || video, segT, (r) => {
      const m = r.confidenceMasks?.[0]; if (!m) return;
      const f = m.getAsFloat32Array(), d = st.mask?.data?.length === f.length ? st.mask.data : new Uint8Array(f.length);
      for (let i = 0; i < f.length; i++) d[i] = f[i] * 255;
      st.mask = { data: d, w: m.width, h: m.height, ver: (st.mask?.ver || 0) + 1 };
    });
  } catch {}
  segBusy = false;
}
async function setMode(p) {
  st.portrait = p; store("portrait", p);
  document.querySelectorAll("#modes button[data-m]").forEach((b) => b.classList.toggle("sel", (b.dataset.m === "portrait") === p));
  $("depthRow").hidden = !p;
  if (p && !seg) { toast("Loading portrait mode…"); try { await loadSeg(); toast("Portrait mode works best with a person 1–2 m away."); } catch { toast("Portrait mode couldn't start on this device."); st.portrait = false; setMode(false); } }
}
$("modes").addEventListener("click", (e) => { const b = e.target.closest("button[data-m]"); if (b) { setMode(b.dataset.m === "portrait"); if (b.dataset.m === "portrait") toggleAdjust(true); } });
$("depth").oninput = (e) => { st.depth = depthFromF(+e.target.value); $("depthV").textContent = "f/" + (+e.target.value).toFixed(1); store("fstop", +e.target.value); };
const depthFromF = (f) => Math.max(0, Math.min(1, (16 - f) / (16 - 1.4))) ** 1.5;

// ---------- render loop ----------
const frameMeta = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
function tick() {
  if (R && (st.still || (st.live && video.readyState >= 2))) {
    const [sw, sh] = srcSize();
    const look = st.compare ? FILTERS[0] : FILTERS[st.look];
    if (st.portrait) segment();
    R.draw(st.still || video, sw, sh, effCrop(), look, {
      amount: st.compare ? 0 : amount() / 100, flip: st.live && st.facing === "user", seed: (performance.now() / 1000) % 10, leak: st.leak,
      blur: st.compare ? 0 : st.depth, mask: st.portrait ? st.mask : null,
    });
  }
  if (frameMeta && st.live && !st.still) video.requestVideoFrameCallback(tick); else requestAnimationFrame(tick);
}

// ---------- looks strip ----------
function renderLooks() {
  $("looks").innerHTML = FILTERS.map((f, i) =>
    `<button role="option" data-i="${i}" class="${i === st.look ? "sel" : ""}" aria-selected="${i === st.look}"${i === 0 || FILTERS[i - 1].group !== f.group ? ` data-g="${GROUPS[f.group]}"` : ""}><i></i><span></span></button>`).join("");
  [...$("looks").children].forEach((b, i) => (b.lastChild.textContent = FILTERS[i].name));
}
function makeThumbs() {
  if (!TR) return;
  const [sw, sh] = srcSize(); if (!sw) return;
  const crop = cropFor(sw, sh, 1);
  [...$("looks").children].forEach((b, i) => {
    TR.draw(st.still || video, sw, sh, crop, FILTERS[i], { flip: st.live && st.facing === "user", seed: 1, leak: [0.85, -0.05, 0.6] });
    b.firstChild.style.backgroundImage = `url(${thumbCv.toDataURL("image/jpeg", 0.7)})`;
  });
}
function selectLook(i, scroll = true) {
  i = Math.max(0, Math.min(FILTERS.length - 1, i));
  if (i === st.look && !scroll) return;
  st.look = i; store("lookId", FILTERS[i].id); syncControls();
  [...$("looks").children].forEach((b, j) => { b.classList.toggle("sel", j === i); b.setAttribute("aria-selected", j === i); });
  if (frameOf(FILTERS[i]) || st.framed) layout();
  st.framed = !!frameOf(FILTERS[i]);
  if (FILTERS[i].leak) st.leak = randLeak();
  if (scroll) $("looks").children[i].scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  const lb = $("label"); lb.textContent = FILTERS[i].name; lb.classList.add("on");
  clearTimeout(selectLook.t); selectLook.t = setTimeout(() => lb.classList.remove("on"), 900);
}
$("looks").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return;
  if (+b.dataset.i === st.look) toggleAdjust(); else selectLook(+b.dataset.i); });
// strength / depth sliders float over the viewfinder only when wanted, to keep the picture large
function toggleAdjust(on = !$("adjust").classList.contains("on")) {
  $("adjust").classList.toggle("on", on); $("adjBtn").setAttribute("aria-expanded", on);
}
$("adjBtn").onclick = () => toggleAdjust();
let scrollT;
$("looks").addEventListener("scroll", () => {
  clearTimeout(scrollT);
  scrollT = setTimeout(() => {
    const box = $("looks"), mid = box.scrollLeft + box.clientWidth / 2;
    let best = 0, bd = 1e9;
    [...box.children].forEach((b, i) => { const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
    selectLook(best, false);
  }, 90);
}, { passive: true });

// swipe on the viewfinder to change look, hold to compare with original
let tx = null, holdT;
$("frame").addEventListener("pointerdown", (e) => { if (pinch) return; tx = e.clientX; holdT = setTimeout(() => (st.compare = true), 350); });
let pinch = null;
$("frame").addEventListener("touchstart", (e) => {
  if (e.touches.length === 2) { clearTimeout(holdT); tx = null; st.compare = false;
    const [a, b] = e.touches; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: st.zoom || 1 }; }
}, { passive: true });
$("frame").addEventListener("touchmove", (e) => {
  if (!pinch || e.touches.length !== 2) return; e.preventDefault();
  const [a, b] = e.touches; setZoom(pinch.z * (Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d));
}, { passive: false });
$("frame").addEventListener("touchend", (e) => { if (e.touches.length < 2) setTimeout(() => (pinch = null), 50); });
$("zoom").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setZoom(+b.dataset.z); });
const endPress = (e) => {
  clearTimeout(holdT);
  if (!st.compare && !pinch && tx !== null && e.clientX !== undefined) {
    const dx = e.clientX - tx; if (Math.abs(dx) > 40) selectLook(st.look + (dx < 0 ? 1 : -1));
  }
  st.compare = false; tx = null;
};
$("frame").addEventListener("pointerup", endPress);
$("frame").addEventListener("pointercancel", endPress);
$("frame").addEventListener("contextmenu", (e) => e.preventDefault());

// ---------- controls ----------
const amount = () => st.amounts[FILTERS[st.look].id] ?? 100;
function syncControls() {
  const fon = !!frameOf(FILTERS[st.look]);
  $("frameBtn").textContent = st.frameSel === "auto" ? "Frame" : FRAME_NAMES[st.frameSel];
  $("frameBtn").classList.toggle("on", st.frameSel !== "auto");
  $("ratio").disabled = fon; $("ratio").style.opacity = fon ? 0.35 : 1;
  $("ratio").textContent = RATIOS[st.ratio][0];
  $("timer").textContent = st.timer ? `${TIMERS[st.timer]}s` : "Timer off";
  $("timer").classList.toggle("on", !!st.timer);
  $("gridBtn").classList.toggle("on", st.grid);
  $("grid").classList.toggle("on", st.grid);
  $("amt").value = amount(); $("amtV").textContent = amount();
}
$("ratio").onclick = () => { st.ratio = (st.ratio + 1) % RATIOS.length; store("ratio", st.ratio); syncControls(); layout(); };
$("timer").onclick = () => { st.timer = (st.timer + 1) % TIMERS.length; store("timer", st.timer); syncControls(); };
$("gridBtn").onclick = () => { st.grid = !st.grid; store("grid", st.grid); syncControls(); };
// frame picker
function renderSheet() {
  $("frameChips").innerHTML = Object.entries(FRAME_NAMES).map(([k, n]) => `<button data-k="${k}" class="${st.frameSel === k ? "sel" : ""}">${n}</button>`).join("");
  $("paperChips").innerHTML = Object.entries(PAPERS).map(([k, [n, c]]) => `<button data-k="${k}" class="${st.paper === k ? "sel" : ""}">${c ? `<i style="background:${c}"></i>` : ""}${n}</button>`).join("");
  $("sheetNote").textContent = st.frameSel === "auto" ? "Instant looks bring their own border. Pick one here to put any look on any border." : "This border is used with every look until you set it back to Look's own.";
}
$("frameBtn").onclick = () => { renderSheet(); $("sheet").classList.add("on"); };
$("sheetDone").onclick = () => $("sheet").classList.remove("on");
$("frameChips").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.frameSel = b.dataset.k; store("frameSel", st.frameSel); applyFrame(); };
$("paperChips").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; st.paper = b.dataset.k; store("paper", st.paper); applyFrame(); };
function applyFrame() { renderSheet(); st.framed = !!frameOf(FILTERS[st.look]); layout(); syncControls(); }
$("amt").oninput = (e) => { const v = +e.target.value; st.amounts[FILTERS[st.look].id] = v; $("amtV").textContent = v; store("amounts", st.amounts); };
$("flip").onclick = () => {
  if (st.still && !st.live) return toast("Switching cameras needs the live camera.");
  st.facing = st.facing === "user" ? "environment" : "user"; store("facing", st.facing); st.triedMulti = false;
  if (st.still) { st.still = null; }
  startCamera();
};
$("import").onclick = () => $("file").click();
$("msgB").onclick = () => $("snap").click();
for (const id of ["file", "snap"]) $(id).onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    const bmp = await loadImage(f);
    st.still = bmp; $("msg").classList.remove("on"); layout(); makeThumbs();
    toast(st.live ? "Editing a photo. Tap the shutter to save this look, or switch camera to go back." : "Pick a look, then tap the shutter to keep it.");
    requestAnimationFrame(tick);
  } catch { toast("That photo couldn't be opened."); }
};
async function loadImage(file) {
  // downscale very large photos to stay inside GPU texture limits
  const max = Math.min(R.gl.getParameter(R.gl.MAX_TEXTURE_SIZE), 4096);
  const img = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(async () => {
    const i = new Image(); i.src = URL.createObjectURL(file); await i.decode(); return i;
  });
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c;
}

// ---------- capture ----------
$("shutter").onclick = async () => {
  if (st.busy || !R) return;
  if (!st.live && !st.still) return $("snap").click();
  st.busy = true;
  for (let n = TIMERS[st.timer]; n > 0 && !st.still; n--) { $("count").textContent = n; await sleep(1000); }
  $("count").textContent = "";
  $("flash").classList.remove("go"); void $("flash").offsetWidth; $("flash").classList.add("go");
  navigator.vibrate?.(15);
  try { await capture(); } catch (e) { toast("Couldn't save that photo: " + e.message); }
  st.busy = false;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function capture() {
  const [sw, sh] = srcSize(); const crop = effCrop();
  const max = R.gl.getParameter(R.gl.MAX_TEXTURE_SIZE);
  const s = Math.min(1, max / Math.max(sw * crop[2], sh * crop[3]));
  const out = document.createElement("canvas");
  out.width = Math.round(sw * crop[2] * s); out.height = Math.round(sh * crop[3] * s);
  const OR = new Renderer(out);
  OR.draw(st.still || video, sw, sh, crop, FILTERS[st.look], { amount: amount() / 100, flip: st.live && !st.still && st.facing === "user", seed: Math.random() * 10, leak: st.leak, blur: st.depth, mask: st.portrait ? st.mask : null });
  st.leak = randLeak();
  let final = out;
  const fr = frameOf(FILTERS[st.look]); if (fr) final = printFrame(out, fr);
  const blob = await new Promise((r) => final.toBlob(r, "image/jpeg", 0.93));
  if (!blob) throw new Error("the image was empty");
  const thumb = await makeSmall(final);
  OR.gl.getExtension("WEBGL_lose_context")?.loseContext();
  const item = { id: Date.now(), look: FILTERS[st.look].name, w: final.width, h: final.height, blob, thumb };
  await db.put(item);
  shots.unshift(item); setThumb();
}
// draw the picture onto its print card
function printFrame(img, fr) {
  const w = img.width, c = document.createElement("canvas");
  c.width = Math.round(w * (1 + 2 * fr.side)); c.height = Math.round(img.height + w * (fr.top + fr.bottom));
  const x = c.getContext("2d"); x.fillStyle = fr.paper; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, Math.round(w * fr.side), Math.round(w * fr.top));
  x.fillStyle = "rgba(0,0,0,.08)"; x.fillRect(Math.round(w * fr.side), Math.round(w * fr.top), img.width, 2); // slight inset edge
  return c;
}
async function makeSmall(src) {
  const c = document.createElement("canvas"); const s = 240 / Math.max(src.width, src.height);
  c.width = Math.round(src.width * s); c.height = Math.round(src.height * s);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7);
}

// ---------- roll (kept in this browser with IndexedDB) ----------
const db = {
  open() { return this.p ??= new Promise((res, rej) => { const r = indexedDB.open("camroll", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("shots", { keyPath: "id" });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async tx(mode, fn) { const d = await this.open(); return new Promise((res, rej) => {
    const t = d.transaction("shots", mode); const q = fn(t.objectStore("shots")); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); }); },
  put(x) { return this.tx("readwrite", (s) => s.put(x)).catch(() => {}); },
  del(id) { return this.tx("readwrite", (s) => s.delete(id)).catch(() => {}); },
  all() { return this.tx("readonly", (s) => s.getAll()).catch(() => []); },
};
let shots = [], cur = 0;
function setThumb() { $("thumb").style.backgroundImage = shots[0] ? `url(${shots[0].thumb})` : ""; }
$("thumb").onclick = () => { if (!shots.length) return toast("No photos yet."); cur = 0; openRoll(); };
let objUrl;
function openRoll() {
  $("roll").classList.add("on");
  $("strip").innerHTML = shots.map((s, i) => `<button data-i="${i}" aria-label="Photo ${i + 1}" style="background-image:url(${s.thumb})"></button>`).join("");
  showShot(cur);
}
function showShot(i) {
  cur = i; const s = shots[i]; if (!s) return closeRoll();
  if (objUrl) URL.revokeObjectURL(objUrl);
  objUrl = URL.createObjectURL(s.blob); $("rollImg").src = objUrl;
  $("rollInfo").textContent = s.look;
  [...$("strip").children].forEach((b, j) => b.classList.toggle("sel", j === i));
}
function closeRoll() { $("roll").classList.remove("on"); }
$("strip").onclick = (e) => { const b = e.target.closest("button"); if (b) showShot(+b.dataset.i); };
$("rollClose").onclick = closeRoll;
$("rollDel").onclick = async () => {
  const s = shots[cur]; if (!s) return;
  if ($("rollDel").dataset.arm !== String(s.id)) { $("rollDel").dataset.arm = s.id; $("rollDel").textContent = "Tap to confirm"; setTimeout(() => { $("rollDel").dataset.arm = ""; $("rollDel").textContent = "Delete"; }, 2500); return; }
  $("rollDel").dataset.arm = ""; $("rollDel").textContent = "Delete";
  await db.del(s.id); shots.splice(cur, 1); setThumb();
  if (!shots.length) return closeRoll();
  openRoll(); showShot(Math.min(cur, shots.length - 1));
};
$("rollSave").onclick = async () => {
  const s = shots[cur]; if (!s) return;
  const name = `IMG_${new Date(s.id).toISOString().slice(0, 19).replace(/\D/g, "")}.jpg`;
  const file = new File([s.blob], name, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const dl = await window.claude?.use?.("downloads").catch(() => null);
  if (dl) { try { await dl.save({ filename: name, data: s.blob }); return; } catch { return toast("Save was cancelled."); } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(s.blob); a.download = name; a.click();
  toast("If nothing downloaded, press and hold the photo to save it.");
};

function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 3200); }

// ---------- boot ----------
renderLooks(); syncControls();
{ const f = store("fstop") ?? 2.8; $("depth").value = f; $("depthV").textContent = "f/" + f.toFixed(1); st.depth = depthFromF(f); }
if (store("portrait")) setMode(true);
st.zoomMin = 1; st.zoomMax = 5; renderZoom(true); st.framed = !!frameOf(FILTERS[st.look]);
requestAnimationFrame(() => $("looks").children[st.look]?.scrollIntoView({ inline: "center", block: "nearest" }));
db.all().then((a) => { shots = (a || []).sort((x, y) => y.id - x.id); setThumb(); });
if (R) { startCamera().then(() => requestAnimationFrame(tick)); }
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { st.stream?.getTracks().forEach((t) => t.stop()); st.live = false; }
  else if (!st.still) startCamera().then(() => requestAnimationFrame(tick));
});
if ("serviceWorker" in navigator) {
  // when a new version takes over, reload once so the new looks appear straight away
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
}
