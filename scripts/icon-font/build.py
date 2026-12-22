# Dựng phông TiziaIcon: gắn biểu tượng Lucide (ISC) vào mã Unicode của emoji.
import json,sys
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.colorLib.builder import buildCOLR,buildCPAL
M='''
⚠ triangle-alert|🕰 clock|💫 sparkles|🆘 life-buoy|📭 mailbox|👛 wallet|🎗 award|🏟 land-plot|🙌 party-popper|🕶 glasses|🖇 paperclip|🗒 notebook|🧐 search|🏹 target|🎯 target|✅ circle-check|❌ circle-x|❎ square-x|💡 lightbulb|🎯 target|📚 library|⭐ star|🌟 sparkle|🏆 trophy|📖 book-open|🎉 party-popper|🎊 party-popper|🔥 flame|🎓 graduation-cap|🧪 test-tube|🎨 palette|📋 clipboard-list|💊 pill|✨ sparkles|🔒 lock|🔐 lock-keyhole|🔓 lock-open|🌸 flower-2|⚡ zap|🚫 ban|⛔ ban|🧠 brain|💧 droplet|💦 droplets|📊 chart-column|📦 package|🏛 landmark|🗺 map|💻 laptop|⚖ scale|🔬 microscope|✏ pencil|📝 notebook-pen|⏳ hourglass|⌛ hourglass|🎒 backpack|🤖 bot|⚙ settings|🌐 globe|🌍 earth|🌏 earth|🌎 earth|🌳 trees|🎮 gamepad-2|🕹 joystick|📐 triangle-right|🔍 search|🔎 search|🌱 sprout|🌿 leaf|🍃 leaf|📈 trending-up|📉 trending-down|👑 crown|⏱ timer|⏲ timer|⏰ alarm-clock|🕐 clock|❤ heart|💖 heart|💝 gift|🗑 trash-2|🔄 refresh-cw|🔁 repeat|🤝 handshake|👤 user|👥 users|🏫 school|🎤 mic|🎙 mic|🔢 hash|🧩 puzzle|🛡 shield|🔤 case-sensitive|💬 message-circle|🗨 message-square|💭 message-circle-more|🩺 stethoscope|☀ sun|🌞 sun|🧭 compass|🔊 volume-2|🔉 volume-1|🔇 volume-x|📘 book|📗 book|📕 book|📙 book|📒 notebook|📓 notebook|📔 notebook|🚀 rocket|✋ hand|🖐 hand|👋 hand|🥽 glasses|👓 glasses|🪙 coins|💪 biceps-flexed|🌡 thermometer|🏠 house|🏡 house|⚔ swords|🗡 sword|🗣 speech|🎵 music|🎶 music-4|🎼 music-3|📜 scroll-text|💉 syringe|♻ recycle|🗄 archive|🗃 archive|🔗 link|👀 eye|👁 eye|📄 file-text|📃 file-text|📑 files|🌈 rainbow|💰 hand-coins|💵 banknote|💴 banknote|💳 credit-card|💸 banknote|➕ plus|➖ minus|➗ divide|🦠 bug|🔌 plug|📱 smartphone|📲 smartphone|🚪 door-open|🧮 calculator|📏 ruler|🏭 factory|⚗ flask-conical|🖱 mouse-pointer-click|✍ pen-line|🖊 pen|🖋 pen-tool|🖌 paintbrush|🖍 highlighter|🧼 spray-can|🚦 traffic-cone|🚧 construction|💾 save|🗂 folder-open|📁 folder|📂 folder-open|🩸 droplet|🚩 flag|🏁 flag|🏳 flag|🧬 dna|🏥 hospital|❄ snowflake|🛠 wrench|🔧 wrench|🔨 hammer|🔩 bolt|🧰 briefcase-business|🏅 medal|🎖 medal|💎 gem|💠 gem|✈ plane|🛫 plane-takeoff|🛬 plane-landing|🌾 wheat|🧱 brick-wall|🖥 monitor|☁ cloud|🌤 cloud-sun|⛅ cloud-sun|🌧 cloud-rain|⛈ cloud-lightning|🌩 cloud-lightning|🌬 wind|💨 wind|🌀 tornado|🌙 moon|🚚 truck|🚛 truck|🎁 gift|📎 paperclip|📌 pin|📍 map-pin|🪑 armchair|🏷 tag|💼 briefcase|🎭 drama|🔑 key-round|🗝 key-round|📅 calendar-days|📆 calendar|🗓 calendar-days|⬇ arrow-down|⬆ arrow-up|➡ arrow-right|⬅ arrow-left|↩ undo-2|↪ redo-2|📞 phone|☎ phone|👆 pointer|👉 arrow-right|👇 arrow-down|👈 arrow-left|☝ pointer|👍 thumbs-up|👎 thumbs-down|🎲 dices|🃏 spade|🎴 gallery-horizontal-end|👂 ear|🖼 image|📥 inbox|📤 upload|⚕ cross|📨 mail-open|✉ mail|📧 mail|📩 mail|📬 mailbox|📮 mailbox|🧫 circle-dot|🧴 milk|❓ circle-help|❔ circle-help|❗ circle-alert|❕ circle-alert|ℹ info|🏢 building-2|🏬 building-2|🏗 construction|🏘 house-plus|🏪 store|🛒 shopping-cart|🛍 shopping-bag|🏦 landmark|🥁 drum|🌌 orbit|🪐 orbit|🔔 bell|🔕 bell-off|⬜ square|⬛ square|🚑 ambulance|📷 camera|📸 camera|📹 video|🎥 video|🎬 clapperboard|📺 tv|📻 radio|🎧 headphones|🧾 receipt|🩹 bandage|🧹 brush-cleaning|🛏 bed|🍽 utensils|🔀 shuffle|📢 megaphone|📣 megaphone|📰 newspaper|🚨 siren|⚛ atom|🆕 badge-plus|✂ scissors|🤲 hand-helping|🙏 hand-helping|🔪 slice|🏯 castle|🏰 castle|🌊 waves|☕ coffee|🔋 battery-full|🪫 battery-low|🧲 magnet|🛑 octagon-x|🔦 flashlight|🛢 cylinder|🗜 cylinder|🧯 fire-extinguisher|🎪 tent|⛺ tent|⏩ fast-forward|⏪ rewind|⏸ pause|⏹ square|⏺ circle-dot|⏭ skip-forward|⏮ skip-back|🔮 wand-sparkles|🪄 wand-sparkles|♾ infinity|✖ x|🧷 paperclip|🩻 bone|🦴 bone|🫁 wind|🫀 heart-pulse|💓 heart-pulse|💗 heart|💛 heart|💚 heart|💙 heart|💜 heart|💔 heart-crack|🎹 piano|🎸 guitar|📡 satellite-dish|🛰 satellite|🔭 telescope|🧑 user-round|👨 user-round|👩 user-round|👮 shield-user|🧒 baby|👶 baby|🗳 vote|📇 contact|🪪 id-card|🎫 ticket|🎟 ticket|🔖 bookmark|🧵 spool|🪜 fence|⛏ pickaxe|⛰ mountain|🏔 mountain-snow|🌋 mountain|🏝 tree-palm|🌴 tree-palm|🌲 tree-pine|🎄 tree-pine|🌵 sprout|🛣 route|🛤 route|🧗 mountain|🛋 sofa|🚿 shower-head|🛁 bath|🚻 toilet|⚓ anchor|🛟 life-buoy|⛵ sailboat|⚒ hammer|🔆 sun|🔅 sun-dim|🌅 sunrise|🌄 sunrise|🌇 sunset|🌆 building|🏙 building|🌃 building|📴 power-off|⏻ power|🖨 printer|⌨ keyboard|🖲 mouse|💿 disc-3|📀 disc-3|💽 hard-drive|🗞 newspaper|🎞 film|📽 projector|🏋 dumbbell|🧘 flower-2|🚮 trash|☠ skull|💀 skull|👻 ghost|💣 bomb|💥 zap|🎆 sparkles|🎇 sparkles|🪩 sparkles|🧿 circle-dot|🕸 network|🕵 user-search|🪖 hard-hat|⛑ hard-hat|👷 hard-hat|🏃 footprints|🚶 footprints|👣 footprints|🔬 microscope|🧤 hand|🥼 shirt|👔 shirt|👕 shirt|😊 smile|😀 smile|😃 smile|😄 smile|🙂 smile|😁 laugh|😆 laugh|😂 laugh|🤣 laugh|😢 frown|😞 frown|😔 frown|🙁 frown|☹ frown|😐 meh|😑 meh|😕 annoyed|😡 angry|😠 angry|🤔 circle-help|🔱 anchor|🚸 user-round|🥄 utensils|🧊 snowflake|🫧 droplets|🪣 paint-bucket|🧽 eraser|🪤 crosshair|🎈 party-popper|🔰 shield-check|⚜ flower|🏮 lamp|🕯 flame|🔛 toggle-right|🈁 map-pin|🧧 gift|📛 id-card|🪧 signpost|🛎 concierge-bell|💺 armchair|🎛 sliders-horizontal|🎚 sliders-vertical|📊 chart-column|🥇 medal|🥈 medal|🥉 medal
'''
DISC={'🔴':'#e5484d','🟠':'#f0803c','🟡':'#eab308','🟢':'#30a46c','🔵':'#3b82f6','🟣':'#8b5cf6','🟤':'#8b5e3c','⚫':'#3b4048','⚪':'#d9dde2','🟥':'#e5484d','🟧':'#f0803c','🟨':'#eab308','🟩':'#30a46c','🟦':'#3b82f6','🟪':'#8b5cf6'}
MEDAL={'🥇':'#d9a514','🥈':'#98a2ad','🥉':'#b9743b','⭐':'#eab308','🏆':'#d9a514','❤':'#e5484d','💚':'#30a46c','💙':'#3b82f6','💛':'#eab308','💜':'#8b5cf6'}
SEQ={'🏫':'school','⚕':'stethoscope','💻':'laptop','🔬':'microscope','🎓':'graduation-cap','🍳':'chef-hat','🌾':'wheat','🎨':'palette','🚀':'rocket','⚖':'scale','🔧':'wrench','🏭':'factory','💼':'briefcase','✈':'plane','🚒':'fire-extinguisher'}
src=TTFont('lucide-static/font/lucide.ttf'); gs=src.getGlyphSet(); cp=json.load(open('lucide-static/font/codepoints.json')); cmap=src.getBestCmap()
name=lambda n:cmap[cp[n]]
upm=src['head'].unitsPerEm; print('upm',upm,'asc',src['hhea'].ascent,src['hhea'].descent)
pairs=[x.split(' ') for x in M.replace('\n','').split('|') if x.strip()]; miss=sorted({n for _,n in pairs if n not in cp}|{n for n in SEQ.values() if n not in cp}); print('missing',miss)
if miss: 
    import difflib
    for m in miss: print(m,difflib.get_close_matches(m,cp,6,0.5))
    sys.exit()
U=1000; S=1.06*U/upm; ADV=1130; DY=-0.17*U
glyphs={'.notdef':TTGlyphPen(None).glyph(),'vs16':TTGlyphPen(None).glyph(),'zwj':TTGlyphPen(None).glyph(),'tone':TTGlyphPen(None).glyph()}; adv={'.notdef':500,'vs16':0,'zwj':0,'tone':0}; cm={0xFE0F:'vs16',0x200D:'zwj',**{0x1F3FB+i:'tone' for i in range(5)}}
from fontTools.pens.boundsPen import BoundsPen
def draw(gn,n):
    g=gs[name(n)]; p=TTGlyphPen(None); lx=(ADV-1.06*U)/2; g.draw(TransformPen(p,(S,0,0,S,lx-(g.width-upm)/2*S,DY-src['hhea'].descent*S*0))); glyphs[gn]=p.glyph(); adv[gn]=ADV
bp=BoundsPen(gs); gs[name('square')].draw(bp); print('square bounds',bp.bounds,gs[name('square')].width)
Y0=bp.bounds[1]-3/24*upm; DY-=Y0*S
for n in {n for _,n in pairs}|set(SEQ.values()): draw('i_'+n.replace('-','_'),n)
ink={}
for e,n in pairs:
    c=ord(e[0]); g='i_'+n.replace('-','_')
    if e[0] in MEDAL: b=f'c{c:X}'; glyphs[b]=glyphs[g]; adv[b]=ADV; ink[b]=(g,MEDAL[e[0]]); g=b
    cm[c]=g
def disc(gn,sq):
    p=TTGlyphPen(None); cx,cy,r=ADV/2,360,400
    if sq: r=370; p.moveTo((cx-r,cy-r)); p.lineTo((cx-r,cy+r)); p.lineTo((cx+r,cy+r)); p.lineTo((cx+r,cy-r)); p.closePath()
    else:
        q=Cu2QuPen(p,1,reverse_direction=False); k=.5523*r; q.moveTo((cx,cy+r)); q.curveTo((cx+k,cy+r),(cx+r,cy+k),(cx+r,cy)); q.curveTo((cx+r,cy-k),(cx+k,cy-r),(cx,cy-r)); q.curveTo((cx-k,cy-r),(cx-r,cy-k),(cx-r,cy)); q.curveTo((cx-r,cy+k),(cx-k,cy+r),(cx,cy+r)); q.closePath()
    glyphs[gn]=p.glyph(); adv[gn]=ADV
disc('dot',0); disc('sq',1)
for e,h in DISC.items(): b=f'c{ord(e):X}'; s='sq' if ord(e)>=0x1F7E5 else 'dot'; glyphs[b]=glyphs[s]; adv[b]=ADV; ink[b]=(s,h); cm[ord(e)]=b
order=['.notdef']+[g for g in glyphs if g!='.notdef']; fb=FontBuilder(U,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cm); fb.setupGlyf(glyphs); gl=fb.font['glyf']
fb.setupHorizontalMetrics({g:(adv[g],getattr(gl[g],'xMin',0) or 0) for g in order}); fb.setupHorizontalHeader(ascent=960,descent=-240); fb.setupNameTable({'familyName':'TiziaIcon','styleName':'Regular','licenseDescription':'Icons: Lucide, ISC License (c) Lucide Contributors'}); fb.setupOS2(sTypoAscender=960,sTypoDescender=-240,sTypoLineGap=0,usWinAscent=960,usWinDescent=240); fb.setupPost()
pal=sorted({h for _,h in ink.values()}); rgb=lambda h:tuple(int(h[i:i+2],16)/255 for i in(1,3,5))+(1.0,)
fb.font['COLR']=buildCOLR({b:[(g,pal.index(h))] for b,(g,h) in ink.items()},version=0); fb.font['CPAL']=buildCPAL([[rgb(h) for h in pal]])
P=['👨','👩','🧑']; fea='feature ccmp {\n'
for e,n in SEQ.items():
    if ord(e) in cm:
        for p in dict.fromkeys(cm[ord(x)] for x in P):
            for t in ('',' tone'):
                for v in ('',' vs16'): fea+=f'  sub {p}{t} zwj {cm[ord(e)]}{v} by i_{n.replace("-","_")};\n'
fea+='} ccmp;'; fb.addOpenTypeFeatures('\n'.join(dict.fromkeys(fea.split('\n'))))
fb.save('tizia-icons.ttf'); f=TTFont('tizia-icons.ttf'); f.flavor='woff'; f.save('tizia-icons.woff')
cs=sorted(cm); r=[]; 
for c in cs:
    if r and c==r[-1][1]+1: r[-1][1]=c
    else: r.append([c,c])
open('range.txt','w').write(','.join(f'U+{a:X}' if a==b else f'U+{a:X}-{b:X}' for a,b in r)); print(len(cm),'mã,',len(glyphs),'hình'); json.dump(sorted(cm),open('codes.json','w'))
