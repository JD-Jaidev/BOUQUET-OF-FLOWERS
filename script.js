const { PI, sin, cos, exp, sqrt, abs, min, max } = Math;
const data = []; // x,y,z, colour,lit,random, bud x,y,z
const clip = v => min(1, max(0, v));
function turn(p, a, e = 0) {
    const x = p[0] * cos(e) + p[2] * sin(e), z = p[2] * cos(e) - p[0] * sin(e), y = p[1];
    return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
}
function grid(a0, a1, n, b0, b1, m, col, fn, budFn) {
    for (let i = 0; i < n; i++)for (let j = 0; j < m; j++) {
        const u = a0 + (a1 - a0) * i / (n - 1), v = b0 + (b1 - b0) * j / (m - 1);
        const p = fn(u, v), b = budFn ? budFn(u, v) : p;
        const lit = (i == n - 1 || j == 0 || j == m - 1) ? 1 : .7;
        data.push(p[0], p[1], p[2], col, lit, Math.random(), b[0], b[1], b[2]);
    }
}
// roses
for (let k = 0; k < 10; k++) {
    const a = 2.4 * k - 1.2, e = .74 * sqrt(k / 10), size = 1.12 - .035 * k;
    for (let j = 0; j < 24; j++) {
        const f = j / 24;
        const petal = bloom => (s, q) => {
            let R = (.04 + .36 * f * bloom) * (.4 + .6 * s ** .6) + .17 * f * bloom * s ** 5 + .02 * f * s ** 4 * cos(9 * q + j);
            const z = (.56 - .2 * f) * s * (1 - .24 * abs(q) ** 1.6) - .14 * f - .1 * f * bloom * s ** 7;
            const t = 2.4 * j + q * (1.05 - .25 * f);
            return turn([size * R * cos(t), size * R * sin(t), 1.85 + size * z], a, e);
        };
        grid(0, 1, 24, -1, 1, 21, k % 2, petal(1), petal(.15));
    }
}
// leaves
for (let k = 0; k < 16; k++)grid(0, 1, 24, -1, 1, 21, 3, (s, q) => {
    const w = .13 * sin(PI * s ** .8);
    return turn(turn([.5 * s, q * w, 1.75 + .35 * s - .1 * abs(q)], k), 2.4 * k, .55 + .02 * k);
});
// tiny blossoms
for (let k = 0; k < 260; k++) {
    const g = Math.floor(k / 10);
    grid(0, 1, 7, 0, 2 * PI, 7, 4, (m, c) => {
        const r = .016 * sin(PI * m);
        return turn([.13 * sin(4 * k) + r * cos(c), .13 * cos(7 * k) + r * sin(c), 2.3 + .13 * sin(9 * k) + .035 * m], 2.4 * g + .7, .92 * sqrt(g / 26));
    });
}
// paper wrap
grid(-1, 1, 120, 0, 2 * PI, 150, 2, (h, c) => {
    let r = .09 + 1.12 * clip(h) + .36 * clip(-h);
    const lip = 1.22 - .5 * exp(-4 * (1 + sin(c)));
    r *= 1 + .05 * abs(h) * cos(16 * c);
    return [r * cos(c), r * sin(c), h > 0 ? h * lip : 1.15 * h];
});
// bow and ribbon tails
grid(0, 2 * PI, 150, -1, 1, 13, 4, (t, w) => [.68 * sin(t), .1 * w - .24 - .1 * sin(t) ** 2, .27 * sin(2 * t) + .09 * w + .03]);
for (const side of [-1, 1]) grid(0, 2 * PI, 150, -1, 1, 13, 4, (t, w) => {
    const u = t / (2 * PI);
    return [side * (.5 * u + .1 * sin(5 * u)) + .08 * w, -.27 - .12 * sin(4 * u) + .03 * w, -1.05 * u];
});
// fairy lights
grid(0, 1, 420, 0, 1, 2, 3, (t, w) => {
    const a = 5.2 * PI * t, R = 1.18 + .42 * sin(5 * t + .4);
    return [R * cos(a), R * sin(a), -1.15 + 3.75 * t + .004 * w];
});

for (let i = data.length - 840 * 9; i < data.length; i += 9)data[i + 4] = 2; // fairy lights
const lo = [9, 9, 9], hi = [-9, -9, -9];
for (let i = 0; i < data.length; i += 9)for (let d = 0; d < 3; d++) { lo[d] = min(lo[d], data[i + d]); hi[d] = max(hi[d], data[i + d]); }
const mid = lo.map((v, i) => (v + hi[i]) / 2);

const cv = document.getElementById('c');
const gl = cv.getContext('webgl', { antialias: true });
if (!gl) document.querySelector('header p').textContent = 'This browser cannot show WebGL. Try a current version of Chrome, Safari or Firefox.';

const VS = `
attribute vec3 pos; attribute vec3 info; attribute vec3 bud;
uniform float bloom, grow;
uniform vec2 res, mouse; uniform vec3 mid, pal[5];
uniform float yaw, elev, scale, time, size, scatter, lift;
varying vec3 col; varying float tw;
void main(){
  float rnd=info.z;
  vec3 p=mix(bud,pos,bloom)-mid;
  vec3 dir=vec3(sin(rnd*91.),cos(rnd*57.),sin(rnd*133.));
  p+=dir*scatter*(.3+rnd*1.6);
  float g=clamp((grow-(pos.z+1.2)/4.-rnd*.15)*3.,0.,1.);
  p+=dir*(1.-g)*.7; p.z-=(1.-g)*.8;
  float x=p.x*cos(yaw)-p.y*sin(yaw), y=p.x*sin(yaw)+p.y*cos(yaw);
  float up=p.z*cos(elev)+y*sin(elev), dep=y*cos(elev)-p.z*sin(elev);
  float f=10./(10.+dep);
  vec2 s=vec2(x,up)*scale*f+vec2(0.,lift);
  vec2 d=s-mouse; float R=res.y*.09;
  float near=exp(-dot(d,d)/(R*R));
  gl_Position=vec4(s/(res*.5),dep/12.,1.);
  tw=.85+.3*sin(time*(1.5+rnd*3.)+rnd*40.);
  if(rnd>.985) tw+=pow(max(0.,sin(time*2.+rnd*900.)),12.)*1.5;
  vec3 c=info.x<.5?pal[0]:info.x<1.5?pal[1]:info.x<2.5?pal[2]:info.x<3.5?pal[3]:pal[4];
  float comet=info.y>1.5?pow(fract(pos.z*.27-time*.22),10.):0.;
  col=clamp(c*min(info.y,1.)+(info.y>.9?.2:0.)+near*.22+comet,0.,1.)*g;
  gl_PointSize=size*f*(1.+near*.4+comet*2.5)*(rnd>.985?1.8:1.)*g;
}`;
const FS = `
precision mediump float;
uniform float glow; varying vec3 col; varying float tw;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  if(r>1.) discard;
  gl_FragColor=glow>.5?vec4(col,(1.-r)*(1.-r)*.075*tw):vec4(col*tw,1.);
}`;
function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
const pr = gl.createProgram();
gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS));
gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(pr); gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
[['pos', 0], ['info', 12], ['bud', 24]].forEach(([n, off]) => {
    const l = gl.getAttribLocation(pr, n);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, off);
});
const U = {};
['res', 'mouse', 'mid', 'pal', 'yaw', 'elev', 'scale', 'time', 'size', 'scatter', 'lift', 'glow', 'bloom', 'grow'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
gl.uniform3fv(U.mid, mid);

const themes = [
    ['ff4d88', 'ffe8c8', 'c22e68', 'ffc777', 'fff3e0'],
    ['a77bff', 'efe3ff', '6b3fc4', 'ffd48a', 'f6f0ff'],
    ['2fc6ff', 'd6fbff', '1f6fc2', '8fe3b0', 'effcff'],
    ['ff7a45', 'ffd36e', 'c23a3a', 'd9b45c', 'fff1dc']
].map(t => t.flatMap(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)));
let pal = themes[0].slice(), target = themes[0];

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, dpr, yaw = 0, elev = .38, dragYaw = 0, dragElev = 0, zoom = 1, mx = 0, my = 0, hx = 1e5, hy = 1e5, spin = false, burst = calm ? 0 : 1.4, last = 0, moved = 0;
function resize() {
    dpr = min(devicePixelRatio || 1, 2);
    W = cv.width = cv.clientWidth * dpr; H = cv.height = cv.clientHeight * dpr;
    gl.viewport(0, 0, W, H);
}
addEventListener('resize', resize); resize();

const ptr = new Map();
function aim(e) {
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
    hx = e.clientX * dpr - W / 2; hy = H / 2 - e.clientY * dpr;
}
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; aim(e) };
cv.onpointermove = e => {
    aim(e);
    const o = ptr.get(e.pointerId); if (!o) return;
    const dx = e.clientX - o[0], dy = e.clientY - o[1]; moved += abs(dx) + abs(dy);
    if (ptr.size > 1) {
        const b = [...ptr].find(v => v[0] !== e.pointerId)[1];
        const was = Math.hypot(o[0] - b[0], o[1] - b[1]), now = Math.hypot(e.clientX - b[0], e.clientY - b[1]);
        if (was) zoom = min(3, max(.5, zoom * now / was));
    } else { dragYaw += dx * .008; dragElev = min(.9, max(-.6, dragElev + dy * .005)); }
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
};
cv.onpointerup = e => { if (moved < 6 && ptr.size == 1) burst = max(burst, .8); ptr.delete(e.pointerId); if (e.pointerType != 'mouse') { hx = hy = 1e5 } };
cv.onpointercancel = e => ptr.delete(e.pointerId);
cv.onpointerleave = () => { if (!ptr.size) { hx = hy = 1e5; mx = my = 0 } };
cv.addEventListener('wheel', e => { e.preventDefault(); zoom = min(3, max(.5, zoom * exp(-e.deltaY * .001))) }, { passive: false });
document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    target = themes[b.dataset.t];
    document.querySelectorAll('[data-t]').forEach(o => o.setAttribute('aria-pressed', o == b));
});
const spinBtn = document.getElementById('spin');
spinBtn.onclick = () => { spin = !spin; spinBtn.setAttribute('aria-pressed', spin) };
document.getElementById('reset').onclick = () => { dragYaw = dragElev = 0; zoom = 1; spin = false; spinBtn.setAttribute('aria-pressed', false) };

let open = calm ? 1 : 0, grow = calm ? 2 : 0, closed = false;
const budBtn = document.getElementById('bud');
budBtn.onclick = () => { closed = !closed; budBtn.setAttribute('aria-pressed', closed) };
document.getElementById('grow').onclick = () => { grow = 0; open = 0; closed = false; budBtn.setAttribute('aria-pressed', false) };

// butterflies made of light, and the sparkle trail they leave
const bc = document.getElementById('b'), x2 = bc.getContext('2d');
const wing = [];
for (let i = 0; i < 150; i++) {
    const top = i < 95, a = Math.random() * 2 * PI, r = i % 3 ? sqrt(Math.random()) : 1;
    wing.push(top ? [.55 + .5 * r * cos(a), -.35 + .38 * r * sin(a) + .2 * r * cos(a) * -1] : [.34 + .3 * r * cos(a), .28 + .3 * r * sin(a)]);
}
const flies = ['#ffc777', '#ff8fb8', '#bfe9ff'].map((c, i) => ({ c, i, x: 0, y: 0 }));
let sparks = [];
function butterflies(t, dt) {
    if (bc.width != W || bc.height != H) { bc.width = W; bc.height = H }
    x2.clearRect(0, 0, W, H); x2.globalCompositeOperation = 'lighter';
    const unit = min(W, H);
    for (const b of flies) {
        const a = t * (.35 + b.i * .09) + b.i * 2.1, led = hx < 5e4;
        const tx = led ? W / 2 + hx + cos(a * 4) * unit * .07 : W / 2 + sin(a) * W * .32;
        const ty = led ? H / 2 - hy + sin(a * 5) * unit * .05 : H * .4 + sin(a * 1.7) * H * .2;
        if (!b.x) { b.x = tx; b.y = ty }
        const k = 1 - exp(-dt * (1.2 + b.i * .5)), vx = (tx - b.x) * k;
        b.x += vx; b.y += (ty - b.y) * k;
        const flap = .2 + .8 * abs(cos(t * 9 + b.i)), s = unit * .026, tilt = max(-.6, min(.6, vx * .05));
        x2.save(); x2.translate(b.x, b.y); x2.rotate(tilt); x2.fillStyle = b.c;
        for (const [px, py] of wing) for (const side of [-1, 1]) x2.fillRect(side * px * s * flap, py * s, 1.6 * dpr, 1.6 * dpr);
        x2.fillRect(-dpr, -s * .5, 2 * dpr, s); x2.restore();
        if (Math.random() < .4) sparks.push({ x: b.x, y: b.y, c: b.c, l: 1 });
    }
    sparks = sparks.filter(p => (p.l -= dt) > 0);
    for (const p of sparks) { p.y += dt * 18 * dpr; x2.globalAlpha = p.l * .7; x2.fillStyle = p.c; x2.fillRect(p.x, p.y, 1.5 * dpr, 1.5 * dpr) }
    x2.globalAlpha = 1;
}

function frame(ms) {
    const t = ms / 1000, dt = min(.05, t - last); last = t;
    if (spin) dragYaw += dt * .5;
    const k = 1 - exp(-dt * 6);
    const wantYaw = dragYaw + mx * .7 + (calm ? 0 : sin(t * .35) * .12);
    yaw += (wantYaw - yaw) * k;
    elev += (.38 + dragElev + my * .22 - elev) * k;
    burst *= exp(-dt * 2.2);
    pal = pal.map((v, i) => v + (target[i] - v) * k);
    const scale = min(H * .74 / (hi[2] - lo[2]), W * .92 / (hi[0] - lo[0])) * zoom;
    grow = min(2, grow + dt * .45);
    open += ((closed ? 0 : grow < .9 ? 0 : calm ? 1 : .9 + .1 * sin(t * .9)) - open) * (1 - exp(-dt * 1.6));
    gl.uniform1f(U.bloom, open); gl.uniform1f(U.grow, grow);
    if (!calm) butterflies(t, dt);
    gl.uniform2f(U.res, W, H); gl.uniform2f(U.mouse, hx, hy); gl.uniform3fv(U.pal, pal);
    gl.uniform1f(U.yaw, yaw); gl.uniform1f(U.elev, elev); gl.uniform1f(U.scale, scale);
    gl.uniform1f(U.time, calm ? 0 : t); gl.uniform1f(U.scatter, burst);
    gl.uniform1f(U.lift, calm ? 0 : sin(t * 1.1) * H * .012);
    const dot = max(1.2 * dpr, scale * .0078);
    gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.uniform1f(U.glow, 0); gl.uniform1f(U.size, dot); gl.drawArrays(gl.POINTS, 0, data.length / 9);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.uniform1f(U.glow, 1); gl.uniform1f(U.size, dot * 3.6); gl.drawArrays(gl.POINTS, 0, data.length / 9);
    requestAnimationFrame(frame);
}
if (gl) requestAnimationFrame(frame);