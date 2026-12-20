"""Audit Chromium PDFs with an independent reader and 96 dpi raster."""
from pathlib import Path
import re, subprocess, sys, tempfile
from PIL import Image
root=Path(sys.argv[1] if len(sys.argv)>1 else ".test-output")
colors=["#f2e8d0","#d4dcc0","#ded8eb","#f2e8d0","#d4dcc0","#ded8eb","#1c2c29","#1c2c29"]
titles=["Notice the lights","Look down","Look for wings","Start slow","Draw from memory","Take one thing","Home again"]
run=lambda *args:subprocess.check_output(args,text=True)
checks=0
def check(value, detail):
    global checks
    checks+=1
    assert value, detail
def rgb(hexcol):
    return tuple(int(hexcol[i:i+2],16) for i in (1,3,5))
def match(actual, expected, tolerance=4):
    return max(abs(a-b) for a,b in zip(actual,expected))<=tolerance
with tempfile.TemporaryDirectory() as tmp:
    for name,mm in (("a4",(297,210)),("letter",(279.4,215.9))):
        path=str(root/f"night-walk-{name}.pdf")
        info=run("pdfinfo",path)
        check(bool(re.search(r"^Pages:\s+1$",info,re.M)),info)
        size=re.search(r"Page size:\s+([.\d]+)\s+x\s+([.\d]+)\s+pts",info)
        check(bool(size),info)
        for actual,wanted in zip(size.groups(),mm):
            # PDF media box rounds browser CSS pixels/points. 0.4 mm allows this quantization.
            check(abs(float(actual)*25.4/72-wanted)<0.4,(actual,wanted))
        text=run("pdftotext","-layout",path,"-")
        for title in titles+["Night Walk"]: check(title in text,title)
        base=str(Path(tmp)/name)
        subprocess.run(["pdftoppm","-r","96","-png","-singlefile",path,base],check=True)
        pic=Image.open(base+".png").convert("RGB")
        w,h=pic.size
        for i,hexcol in enumerate(colors):
            x=round(w*((i%4)*.25+.119))
            y=round(h*((i//4)*.5+.028))
            check(match(pic.getpixel((x,y)),rgb(hexcol)),(name,i,pic.getpixel((x,y)),hexcol))
        for frac,expect in ((.10,False),(.27,True),(.48,True),(.53,True),(.73,True),(.90,False)):
            x=round(w*frac)
            reds=[(r>110 and r-g>60 and r-b>65) for r,g,b in (pic.getpixel((x,int(h*.5)+dy)) for dy in range(-5,6))]
            check(any(reds)==expect,(name,frac,expect))
print(f"PASS {checks} independent PDF assertions for A4 and US Letter.")
