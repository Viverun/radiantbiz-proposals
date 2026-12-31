# One self-contained HTML file: open it in a browser, no install, no internet
import re,os
R=os.path.dirname(os.path.abspath(__file__))+'/../'
A=R+'app/';h=open(A+'index.html').read()
h=h.replace('<link rel="stylesheet" href="style.css">','<style>'+open(A+'style.css').read()+'</style>')
def js(m):
    s=open(A+m.group(1)).read();s=re.sub(r'</(script)',r'<\\/\1',s,flags=re.I);s=s.replace('<!--','<\\!--');return '<script>'+s+'</script>'
h=re.sub(r'<script src="([^"]+)"></script>',js,h);h=re.sub(r'//# sourceMappingURL=\S+','',h)
open(R+'out/standalone.html','w').write(h);print(len(h)>>10,'KB')
