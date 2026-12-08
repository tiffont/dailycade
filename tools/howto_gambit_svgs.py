import os
K='#0b0b0b'; W='#fdfbf6'
MINT='#9deba8'; SKY='#7cc8ff'; ORG='#ff9f5a'; VIO='#c49bff'; CYAN='#2bd6ff'; STEEL='#a9bccf'; AMB='#f2c14e'; PINK='#ff8ad8'; RED='#e5484d'
S=f'stroke="{K}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"'
def svg(bg,body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320"><rect width="400" height="320" fill="{bg}"/>{body}</svg>'
# power icons drawn in a 40x40 box centred at 0,0
ICON={
 'split':lambda c:f'<path d="M0 14V2M0 2L-10-12M0 2L10-12M-10-12h-0M-14-8l4-4 4 4M6-8l4-4 4 4" fill="none" stroke="{c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
 'firework':lambda c:f'<g stroke="{c}" stroke-width="4" stroke-linecap="round"><path d="M0-14V-6M0 6V14M-14 0H-6M6 0H14M-10-10l5 5M5 5l5 5M10-10l-5 5M-5 5l-5 5"/></g>',
 'magnet':lambda c:f'<path d="M-10-12V2a10 10 0 0 0 20 0V-12" fill="none" stroke="{c}" stroke-width="6" stroke-linecap="butt"/><path d="M-13-12h6M7-12h6" stroke="{K}" stroke-width="4"/>',
 'pierce':lambda c:f'<path d="M-12 12L10-10M10-10H-2M10-10V2" fill="none" stroke="{c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
 'shield':lambda c:f'<path d="M0-14l12 5v7c0 8-6 13-12 16-6-3-12-8-12-16v-7z" fill="{c}" stroke="{K}" stroke-width="3" stroke-linejoin="round"/>',
}
def card(x,y,rot,kind,col,w=64,h=92,glow=False,fill=W):
    g=f'<g transform="translate({x} {y}) rotate({rot})">'
    if glow: g+=f'<rect x="{-w/2-10}" y="{-h/2-10}" width="{w+20}" height="{h+20}" rx="16" fill="{col}" opacity=".45"/>'
    g+=f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="9" fill="{fill}" {S}/>'
    g+=f'<rect x="{-w/2+7}" y="{-h/2+7}" width="{w-14}" height="{h-14}" rx="5" fill="none" stroke="{col}" stroke-width="3"/>'
    sc=w/64; g+=f'<g transform="translate(0 {-h*0.18:.1f}) scale({sc:.2f})">{ICON[kind](col)}</g>'
    if w>=50: g+=f'<path d="M{-w/2+16} {h/2-22}h{w-32}M{-w/2+16} {h/2-14}h{(w-32)*.6:.0f}" stroke="{K}" stroke-width="3" stroke-linecap="round" opacity=".25"/>'
    return g+'</g>'
def stone(x,y,r=22,fill=STEEL,crack=False):
    s=f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {S}/><path d="M{x-r*.45} {y-r*.35}a{r*.6} {r*.6} 0 0 1 {r*.5}-{r*.25}" fill="none" stroke="{W}" stroke-width="3" stroke-linecap="round"/>'
    if crack: s+=f'<path d="M{x-4} {y-r}l6 10-8 8 10 9" fill="none" {S}/>'
    return s
def hand_bottom(x,y,sleeve,rot=0):
    # an arm coming up from the bottom edge with a pointing finger at (x,y)
    return (f'<g transform="rotate({rot} {x} {y})">'
      f'<path d="M{x-30} 330 L{x-26} {y+92} Q{x-24} {y+70} {x-6} {y+66} L{x+26} {y+66} Q{x+36} {y+70} {x+34} {y+92} L{x+38} 330Z" fill="{sleeve}" {S}/>'
      f'<path d="M{x-18} {y+70} Q{x-22} {y+40} {x-10} {y+34} L{x-8} {y+8} Q{x-8} {y-2} {x} {y-2} Q{x+8} {y-2} {x+8} {y+8} L{x+8} {y+30} Q{x+26} {y+30} {x+26} {y+46} L{x+26} {y+70}Z" fill="{W}" {S}/>'
      f'<path d="M{x+8} {y+38}q8 0 8 8M{x-10} {y+48}q-10 2-12 12" fill="none" {S}/></g>')
def phone(x,y,w,h,rot=0,screen='#1c1e1e',inner=''):
    return (f'<g transform="translate({x} {y}) rotate({rot})"><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="22" fill="{K}"/>'
            f'<rect x="{-w/2+9}" y="{-h/2+9}" width="{w-18}" height="{h-18}" rx="14" fill="{screen}"/>{inner}</g>')
def sparks(x,y,r,col=K,n=6,l=10):
    import math
    out=''
    for k in range(n):
        a=k*2*math.pi/n-math.pi/2
        out+=f'<path d="M{x+math.cos(a)*r:.1f} {y+math.sin(a)*r:.1f}L{x+math.cos(a)*(r+l):.1f} {y+math.sin(a)*(r+l):.1f}" stroke="{col}" stroke-width="4" stroke-linecap="round"/>'
    return out
def squiggle(x,y,w): return f'<path d="M{x} {y}q{w/8} -10 {w/4} 0t{w/4} 0t{w/4} 0t{w/4} 0" fill="none" {S}/>'
HAND=[('split',SKY),('firework',ORG),('magnet',STEEL),('pierce',VIO),('shield',CYAN)]

def g1():
    b=''
    import math
    for k,(kind,col) in enumerate(HAND):
        a=-44+k*22; r=math.radians(a)
        b+=card(200+math.sin(r)*120, 262-math.cos(r)*120, a, kind, col, w=68, h=98)
    # hand holding the fan from below
    b+=f'<path d="M150 330 L160 262 Q168 236 196 236 L222 236 Q246 238 248 262 L256 330Z" fill="{SKY}" {S}/>'
    b+=f'<path d="M170 250 Q168 216 190 212 L214 210 Q236 212 236 232 L238 258 Q220 268 196 266Z" fill="{W}" {S}/>'
    b+=f'<path d="M190 214 Q176 196 186 184 Q196 178 204 196 L210 212" fill="{W}" {S}/>'
    b+=sparks(330,70,12,K,6,9)+sparks(70,90,8,K,5,8)
    b+=f'<circle cx="345" cy="230" r="9" fill="{PINK}" {S}/><circle cx="60" cy="210" r="6" fill="{AMB}" {S}/>'
    return svg(MINT,b)

def screen_stones(extra=''):
    return extra
def g2():
    inner=(stone(-38,-92,16)+stone(34,-70,22,VIO)+
      f'<path d="M-4 120 C -40 60, 40 10, 26 -42" fill="none" stroke="{W}" stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round"/>'+
      card(24,-38,20,'split',SKY,w=40,h=56)+
      f'<path d="M-76 84h152" stroke="{RED}" stroke-width="3" stroke-dasharray="8 8"/>')
    b=phone(196,150,170,270,-6,'#1c1e1e',inner)
    b+=hand_bottom(196,232,AMB,-8)
    b+=f'<path d="M290 250 q16-30 10-62M310 262 q22-34 16-76" fill="none" {S}/>'
    b+=f'<path d="M300 178l2-14 12 8" fill="none" {S}/>'
    b+=sparks(70,70,10)+f'<circle cx="80" cy="250" r="10" fill="{PINK}" {S}/>'
    return svg(SKY,b)

def g3():
    inner=''
    xs=[-56,-28,0,28,56]
    for k,(kind,col) in enumerate(HAND):
        gl=(k==1)
        inner+=card(xs[k],92,0,kind,col,w=24,h=36,glow=gl,fill=(col if gl else W))
    inner+=stone(-30,-80,18,ORG)+stone(40,-40,16)
    inner+=f'<path d="M-76 52h152" stroke="{RED}" stroke-width="3" stroke-dasharray="8 8"/>'
    b=phone(200,145,170,262,0,'#1c1e1e',inner)
    b+=hand_bottom(172,244,PINK,6)
    b+=sparks(172,244,22,W,7,9)
    b+=f'<circle cx="335" cy="90" r="20" fill="{ORG}" {S}/>'+sparks(335,90,26,K,8,9)
    b+=f'<circle cx="60" cy="230" r="8" fill="{W}" {S}/>'
    return svg(AMB,b)

def g4():
    b=card(120,150,-10,'firework',ORG,w=96,h=136)
    b+=card(280,150,10,'split',SKY,w=96,h=136)
    b+=f'<circle cx="200" cy="150" r="26" fill="{W}" {S}/><path d="M200 136v28M186 150h28" {S}/>'
    b+=f'<path d="M150 255 q50 30 100 0" fill="none" {S}/><path d="M238 246l12 9-14 6" fill="none" {S}/>'
    b+=f'<rect x="150" y="270" width="100" height="0" />'
    b+=sparks(200,60,14,K,8,10)+f'<circle cx="200" cy="60" r="8" fill="{PINK}" {S}/>'
    b+=f'<circle cx="52" cy="70" r="7" fill="{AMB}" {S}/><circle cx="352" cy="262" r="9" fill="{MINT}" {S}/>'
    return svg(VIO,b)

def g5():
    b=stone(110,70,26,STEEL)+stone(260,120,30,ORG,crack=True)+stone(330,46,18,VIO)+stone(170,190,22)
    b+=f'<path d="M262 78 l-8 -14M300 108l14-6M228 130l-14 4" {S}/>'
    b+=card(230,255,-14,'pierce',VIO,w=46,h=66)
    b+=f'<path d="M20 238h360" stroke="{RED}" stroke-width="5" stroke-dasharray="14 12" stroke-linecap="round"/>'
    b+=f'<path d="M30 292h140" stroke="{K}" stroke-width="14" stroke-linecap="round"/><path d="M30 292h100" stroke="{MINT}" stroke-width="7" stroke-linecap="round"/>'
    b+=f'<path d="M190 280c-6-8-18-2-12 8l12 10 12-10c6-10-6-16-12-8z" fill="{RED}" {S}/>'
    b+=f'<path d="M110 100 v26M170 222v8" stroke="{K}" stroke-width="3" stroke-dasharray="3 8" stroke-linecap="round"/>'
    return svg(PINK,b)

OUT=os.path.join(os.path.dirname(__file__),'..','howto')
for k,f in enumerate([g1,g2,g3,g4,g5],1):
    open(os.path.join(OUT,f'gambit-{k}.svg'),'w').write(f())
