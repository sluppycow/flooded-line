# freesound search (public HTML) -> CC0 candidates; download HQ previews
import re,sys,json,urllib.parse,subprocess,html
def search(q,dmax=10,dmin=0,n=8,lic='Creative Commons 0'):
    f=f'license:"{lic}" duration:[{dmin} TO {dmax}]'
    url='https://freesound.org/search/?'+urllib.parse.urlencode({'q':q,'f':f,'s':'Downloads (most first)'})
    s=subprocess.run(['curl','-sL','-A','Mozilla/5.0',url],capture_output=True,text=True).stdout
    out=[]
    for m in re.finditer(r'data-sound-id="(\d+)"\s+data-username="([^"]+)"\s+data-user-id="(\d+)".*?data-title="([^"]*)"\s+data-duration="([\d.]+)".*?data-num-downloads="(\d+)"',s,re.S):
        out.append(dict(id=int(m[1]),user=m[2],uid=m[3],title=html.unescape(m[4]),dur=float(m[5]),dl=int(m[6])))
    return out[:n]
if __name__=='__main__':
    for q in sys.argv[1:]:
        print('##',q)
        for r in search(q): print(r['id'],r['user'],repr(r['title']),round(r['dur'],2),r['dl'])
