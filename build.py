import subprocess,hashlib
subprocess.run(['npx','esbuild','src/view.js','--bundle','--minify','--format=iife','--global-name=ForPrideView','--outfile=view.js','--log-level=warning'],check=True)
r=lambda p:open(p).read()
h=r('src/page.html')
g=r('src/game.js')
h=h.replace('@@VER@@',hashlib.md5(open('view.js','rb').read()).hexdigest()[:8])
for k,p in dict(CORE='src/core.js',SND='src/snd.js',UI='src/ui.js',NET='src/net.js',GAME='src/game.js').items():h=h.replace('@@'+k+'@@',r(p))
open('index.html','w').write(h)
