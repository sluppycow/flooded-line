import sys
from PIL import Image
out=sys.argv[1]; fs=sys.argv[2:]; cols=3 if len(fs)>4 else 2
w,h=640,360; rows=(len(fs)+cols-1)//cols
s=Image.new('RGB',(w*cols,h*rows))
for i,f in enumerate(fs): s.paste(Image.open(f).resize((w,h)),((i%cols)*w,(i//cols)*h))
s.save(out)
