#!/usr/bin/env python3
"""Generates css/envelope-anim.css: dense (40 ms) keyframes for the envelope-opening
sequence. Only transform / opacity / filter / z-index / clip-path of the supplied PNG
layers are animated; nothing is drawn with CSS. Run:  python3 tools/build-envelope-keyframes.py

Coordinate system: "frame units" (u) = the closed-envelope PNG (354 x 246 px).
CSS multiplies by --u (= rendered envelope width / 354) so everything scales responsively."""
import math, pathlib

T   = 4.4     # total CSS animation length (s). JS hands over to the site shortly before the end.
DT  = 0.04    # keyframe spacing (s) -> 110 stops per layer
N   = round(T / DT)

def clamp(x): return max(0.0, min(1.0, x))
def prog(t, a, b): return clamp((t - a) / (b - a))
def smooth(x): return x * x * (3 - 2 * x)
def io_cubic(x): return 4*x*x*x if x < .5 else 1 - (-2*x + 2) ** 3 / 2
def io_sine(x): return -(math.cos(math.pi * x) - 1) / 2
def out_cubic(x): return 1 - (1 - x) ** 3
def lerp(a, b, k): return a + (b - a) * k
def u(v): return f"calc(var(--u)*{v:.3f})"

# ---- geometry measured from the PNG alpha channels (frame units) -------------------------
BODY_TOP, BODY_BOTTOM = 84.4, 235.0     # open body (pose after tilting back)
CLOSED_SQUASH = 147 * 1.024 / 224       # 01 squashed to the body's foreshortened height
SEAL_CLOSED = (174.0, 137.5)            # seal centre on 01-envelope-closed
SEAL_OPEN   = (179.0, 118.7)            # seal centre baked into 02-envelope-body-open
FLAP_SY0    = (118.7 - BODY_TOP) / 83.4 # closed-flap foreshortening so its tip meets the seal
CARD_START, CARD_CLEAR = 130.0, -222.0  # card image top (frame y): hidden in pocket -> fully above it
FOCUS_DY = 192.0                        # camera pan so the cleared card sits at frame centre

# ---- timeline (seconds) -------------------------------------------------------------------
PRESS = (0.00, 0.22)
COMP_IN = (0.12, 0.45)      # body + flap fade in over the closed art
CLOSED_OUT = (0.45, 0.90)   # closed art tilts back (squash) and fades
SEAL_MOVE = (0.50, 1.00)
SEAL_LIFT = (0.30, 1.00)
SEAL_SETTLE = (2.00, 2.60)
FLAP = (0.90, 2.10)
FLAP_SY = (0.90, 1.50)
CARD_RISE = (1.90, 3.20)
FOCUS = (3.20, 4.20)

def env_fade(t):            # envelope recedes (but stays) behind the card
    return lerp(1.0, 0.32, smooth(prog(t, *FOCUS)))

def frames(fn):
    return [(i * DT, fn(i * DT)) for i in range(N + 1)]

def keyframes(name, fn):
    out = [f"@keyframes {name}{{"]
    for t, decl in frames(fn):
        out.append(f"{t / T * 100:.3f}%{{{decl}}}")
    out.append("}")
    return "\n".join(out)

def r3(x): return f"{x:.3f}"

# ---- layers --------------------------------------------------------------------------------
def closed(t):
    o = (1 - smooth(prog(t, *CLOSED_OUT))) * env_fade(t)
    sy = lerp(1, CLOSED_SQUASH, io_cubic(prog(t, *CLOSED_OUT)))
    return f"opacity:{r3(o)};transform:scaleY({r3(sy)})"

def body(t):
    o = smooth(prog(t, *COMP_IN)) * env_fade(t)
    return f"opacity:{r3(o)}"

def flap(t):
    o = smooth(prog(t, *COMP_IN)) * env_fade(t)
    th = 180 * io_cubic(prog(t, *FLAP))
    sy = lerp(FLAP_SY0, 1.0, smooth(prog(t, *FLAP_SY)))
    back = smooth(prog(th, 82, 104))                       # reverse (inside) face of the flap
    br, se, sa = lerp(1, .80, back), lerp(0, .38, back), lerp(1, 1.25, back)
    sh = math.sin(math.radians(min(th, 180))) * 5          # shadow while it swings
    z = 6 if th < 90 else 2
    return (f"opacity:{r3(o)};z-index:{z};"
            f"transform:perspective(900px) rotateX({r3(th)}deg) scaleY({r3(sy)});"
            f"filter:brightness({r3(br)}) sepia({r3(se)}) saturate({r3(sa)}) "
            f"drop-shadow(0 {u(sh)} {u(sh*1.4)} rgba(53,51,47,.28))")

def seal(t):
    mv = io_cubic(prog(t, *SEAL_MOVE))
    dx, dy = (SEAL_OPEN[0] - SEAL_CLOSED[0]) * mv, (SEAL_OPEN[1] - SEAL_CLOSED[1]) * mv
    lift = io_sine(prog(t, *SEAL_LIFT)) * (1 - io_sine(prog(t, *SEAL_SETTLE)))
    press = math.sin(math.pi * prog(t, *PRESS)) * 0.07
    sc = (1.04 + 0.12 * lift) * (1 - press)
    rot = -8 * lift
    sh = lift
    o = env_fade(t)
    return (f"opacity:{r3(o)};"
            f"transform:translate({u(dx)},{u(dy)}) rotate({r3(rot)}deg) scale({r3(sc)});"
            f"filter:drop-shadow(0 {u(1 + 7*sh)} {u(2 + 7*sh)} rgba(40,30,12,{r3(.30 + .15*sh)}))")

def card(t):
    k = io_sine(prog(t, *CARD_RISE))
    d = (CARD_CLEAR - CARD_START) * k
    f = io_cubic(prog(t, *FOCUS))
    sc = f"calc(1 + (var(--fs,1.3) - 1)*{r3(f)})"
    rot = -1.6 * math.sin(math.pi * prog(t, *CARD_RISE))
    z = 3 if t < CARD_RISE[1] else 9
    vis = 0 if t < CARD_RISE[0] - 0.05 else 1
    sh_y, sh_b, sh_a = lerp(2, 11, f), lerp(4, 22, f), lerp(.22, .34, f)
    clip = f"inset(0 0 {u(665 if t < CARD_RISE[1] else 0)} 0)"
    return (f"visibility:{'hidden' if not vis else 'visible'};z-index:{z};clip-path:{clip}")

def card_img(t):
    k = io_sine(prog(t, *CARD_RISE))
    d = (CARD_CLEAR - CARD_START) * k
    f = io_cubic(prog(t, *FOCUS))
    sc = f"calc(1 + (var(--fs,1.3) - 1)*{r3(f)})"
    rot = -1.6 * math.sin(math.pi * prog(t, *CARD_RISE))
    sh_y, sh_b, sh_a = lerp(2, 11, f), lerp(4, 22, f), lerp(.22, .34, f)
    return (f"transform:translateY({u(d)}) rotate({r3(rot)}deg) scale({sc});"
            f"filter:drop-shadow(0 {u(sh_y)} {u(sh_b)} rgba(53,51,47,{r3(sh_a)}))")

def rig(t):
    # Camera: pans down while the card rises (JS sets --pan, in frame units, only when the viewport is too short
    # for the card to stay on screen), then glides to put the cleared card in the centre of the screen.
    f = io_cubic(prog(t, *FOCUS))
    bump = io_sine(prog(t, *CARD_RISE)) * (1 - io_cubic(prog(t, *FOCUS)))
    return f"transform:translateY(calc(var(--u)*({FOCUS_DY * f:.3f} + {bump:.4f}*var(--pan,0))))"

css = f"""/* GENERATED by tools/build-envelope-keyframes.py - do not edit by hand.
   {N+1} keyframes per layer ({DT*1000:.0f} ms spacing) over {T}s. */
.env.play .l-closed{{animation:env-closed {T}s linear both}}
.env.play .l-body{{animation:env-body {T}s linear both}}
.env.play .l-flap{{animation:env-flap {T}s linear both}}
.env.play .l-cardwin{{animation:env-cardwin {T}s linear both}}
.env.play .l-card{{animation:env-card {T}s linear both}}
.env.play .l-seal{{animation:env-seal {T}s linear both}}
.env.play .rig{{animation:env-rig {T}s linear both}}
"""
for name, fn in [("env-closed", closed), ("env-body", body), ("env-flap", flap),
                 ("env-cardwin", card), ("env-card", card_img), ("env-seal", seal), ("env-rig", rig)]:
    css += keyframes(name, fn) + "\n"
pathlib.Path(__file__).resolve().parent.parent.joinpath("css/envelope-anim.css").write_text(css)
print("wrote css/envelope-anim.css", len(css), "bytes")
