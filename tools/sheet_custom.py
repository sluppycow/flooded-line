# Builds notes/shots/customize-all-options.jpg from the tools/custom.cjs renders (/tmp/t/mA, mB, mC)
import itertools, sys
from PIL import Image, ImageDraw, ImageFont
W,H=320,240; COLS=6; PAD=4; HEAD=34
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12); FB=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
except: F=FB=ImageFont.load_default()
sections=[]
MN={'gp5':'GP-5','m50':'M50 twin','full':'Full visor'}; HN={'cap':'cap','none':'no cap'}; JN={'raid':'raid jkt','vest':'vest','parka':'rain shell'}
FN=['black','olive','tan','yellow','red']
a=[(m,h,j) for m,h,j in itertools.product(['gp5','m50','full'],['cap','none'],['raid','vest','parka'])]
sections.append(('MASK x HEAD x JACKET  (head, 3/4 view; filter colour cycles through all five)',[(f'/tmp/t/mA/A_{m}_{h}_{j}__0.jpg',f'{MN[m]} | {HN[h]} | {JN[j]} | {FN[i%5]} filter') for i,(m,h,j) in enumerate(a)]))
sections.append(('SAME 18 COMBINATIONS  (upper body, in-game pose)',[(f'/tmp/t/mA/A_{m}_{h}_{j}__1.jpg',f'{MN[m]} | {HN[h]} | {JN[j]}') for (m,h,j) in a]))
GN={'black':'Black gloves','tan':'Coyote gloves','olive':'Olive gloves','none':'Bare hands'}
b=[(g,s) for g in ['black','tan','olive','none'] for s in range(6)]
sections.append(('GLOVES x SKIN TONE  (hands on the pistol; tones 1-6 left to right)',[(f'/tmp/t/mB/B_{g}_{s}__0.jpg',f'{GN[g]} | tone {s+1}') for g,s in b]))
sections.append(('FILTER COLOUR x GAS MASK  (black, olive, tan, yellow, red)',[(f'/tmp/t/mC/C_{m}_{f}__0.jpg',f'{MN[m]} | {f}') for m in ['gp5','m50','full'] for f in FN]))
rows=sum((len(t)+COLS-1)//COLS for _,t in sections); Hh=rows*(H+PAD)+len(sections)*HEAD+10
S=Image.new('RGB',(COLS*(W+PAD),Hh),(8,10,12)); d=ImageDraw.Draw(S); y=6
for title,tiles in sections:
  d.text((8,y+4),title,fill=(232,176,74),font=FB); y+=HEAD
  for i,(f,lab) in enumerate(tiles):
    x=(i%COLS)*(W+PAD); yy=y+(i//COLS)*(H+PAD)
    try: im=Image.open(f).resize((W,H))
    except Exception as e: im=Image.new('RGB',(W,H),(60,0,0)); print('missing',f)
    S.paste(im,(x,yy)); d.rectangle([x,yy+H-20,x+W,yy+H],fill=(0,0,0)); d.text((x+4,yy+H-18),lab,fill=(220,225,228),font=F)
  y+=((len(tiles)+COLS-1)//COLS)*(H+PAD)
S.save(sys.argv[1] if len(sys.argv)>1 else 'notes/shots/customize-all-options.jpg',quality=84)
print(S.size)
