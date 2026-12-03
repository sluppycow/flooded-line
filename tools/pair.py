import sys
from PIL import Image
pfx,gid=sys.argv[1:3]; box=None
if len(sys.argv)>3: box=tuple(map(int,sys.argv[3].split(',')))
ims=[]
for s in 'RL':
    im=Image.open(f'notes/shots/v6-d-{pfx}-{gid}-{s}.jpg')
    if box: im=im.crop(box)
    ims.append(im)
w,h=ims[0].size; sc=min(1.0,900/w); ims=[i.resize((int(w*sc),int(h*sc))) for i in ims]
c=Image.new('RGB',(ims[0].width,ims[0].height*2)); c.paste(ims[0],(0,0)); c.paste(ims[1],(0,ims[0].height)); c.save(f'/tmp/t/pair_{pfx}_{gid}.png')
