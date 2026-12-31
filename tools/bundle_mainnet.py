"""Bundle the exact tested EXE with the GitHub guide and a portable HTML copy."""
import html
import hashlib
import os
from pathlib import Path
import re
import sys
import zipfile

GUIDE = Path(__file__).resolve().parents[1]/'docs/windows-mainnet'
PRODUCT = 'TokenDepot-Mainnet-0.3.0-rc.1-win-x64'
EXE = PRODUCT+'.exe'

def inline(line):
    text=html.escape(line)
    text=re.sub(r'\[([^\]]+)\]\((https://github.com/[\w./-]+)\)',r'<a href="\2">\1</a>',text)
    text=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',text)
    return re.sub(r'\x60([^\x60]+)\x60',r'<code>\1</code>',text)

def guide(md):
    # Deliberately restricted to the syntax in this guide. Reject unexpected
    # links or files instead of fetching anything during packaging.
    page=['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self' file:">
<title>Token Depot | Windows 11 Mainnet Node</title>
<style>
body{margin:0;background:#f2f6f8;color:#142d40;font:17px/1.58 "Segoe UI",Arial,sans-serif}
main{max-width:880px;margin:auto;padding:38px clamp(20px,5vw,66px);background:white}
h1,h2{line-height:1.2;letter-spacing:-.025em}h1{font-size:2.1em;margin-top:0}
h2{margin-top:1.65em}h2,a{color:#05645c}img{display:block;width:100%;height:auto;margin:1.5em 0}
blockquote{border-left:5px solid #bd7415;background:#fff4dc;margin:1.4em 0;padding:1em}
table{border-collapse:collapse;width:100%}tr:nth-child(even){background:#f3f7f8}
th{background:#14334b;color:white}td,th{vertical-align:top;text-align:left;padding:.74em}
td:first-child{width:27%}code,pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#edf3f5}
pre{padding:14px}strong{overflow-wrap:anywhere}img,table,tr{break-inside:avoid}
@media print{body{font-size:11pt}main{padding:0}h2{break-after:avoid}}
</style><main>''']
    for block in md.strip().split('\n\n'):
        if block.startswith('!['):
            m=re.fullmatch(r'!\[([^\]]+)\]\((start|manage|saved)\.svg\)',block)
            if not m:raise ValueError('unknown image')
            page.append(f'<img alt="{html.escape(m[1])}" src="guide/{m[2]}.svg">')
        elif block.startswith('#'):
            tag='h2' if block.startswith('## ') else 'h1'
            page.append(f'<{tag}>'+inline(block.lstrip('# '))+f'</{tag}>')
        elif block.startswith('> '): page.append('<blockquote>'+inline(block[2:])+'</blockquote>')
        elif block.startswith('- '): page.append('<ul>'+''.join('<li>'+inline(row[2:])+'</li>' for row in block.splitlines())+'</ul>')
        elif block.startswith('|'):
            page.append('<table>')
            for i,row in enumerate(block.splitlines()):
                if i==1:continue
                tag='td' if i else 'th'
                page.append('<tr>'+''.join(f'<{tag}>'+inline(v.strip())+f'</{tag}>' for v in row.strip('|').split('|'))+'</tr>')
            page.append('</table>')
        elif block.startswith('\x60\x60\x60'):
            page.append('<pre>'+html.escape('\n'.join(block.splitlines()[1:-1]))+'</pre>')
        else:page.append('<p>'+inline(block)+'</p>')
    page.append('</main></html>')
    return '\n'.join(page).encode()

def package(src,target,expected):
    digest=lambda b:hashlib.sha256(b).hexdigest()
    exe=(src/EXE).read_bytes()
    if not exe.startswith(b'MZ') or digest(exe)!=expected:raise ValueError('Wrong installer')
    contents={EXE:exe, EXE+'.sha256':(expected+'  '+EXE+'\n').encode()}
    for f in ['README.md','start.svg','manage.svg','saved.svg']:
        contents['guide/'+f]=(GUIDE/f).read_bytes()
    contents['START-HERE.html']=guide(contents['guide/README.md'].decode())
    for rel in ['GO-LICENSE','GO-SYS-LICENSE','KASPA-LICENSE','NODE-LICENSE','index/LICENSE','index/vendor/sdk23/LICENSE']:
        contents['notices/'+rel]=(src/'notices'/rel).read_bytes()
    out=target/'TokenDepot-Mainnet-0.3.0-rc.1-Windows-11-x64.zip'
    with zipfile.ZipFile(out,'x') as z:
        for key,data in sorted(contents.items()):
            info=zipfile.ZipInfo(key)
            info.external_attr=0o100644<<16
            z.writestr(info,data,compress_type=zipfile.ZIP_STORED if key==EXE else zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(out) as z:
        if z.testzip() or set(z.namelist())!=set(contents) or any(z.read(k)!=v for k,v in contents.items()):
            raise ValueError('ZIP failed verification')
    stamp=digest(out.read_bytes())+'  '+out.name+'\n'
    with Path(str(out)+'.sha256').open('x') as f:f.write(stamp)
    print(stamp,end='')

if __name__=='__main__':
    package(Path(sys.argv[1]),Path(os.environ['TD_BUILD_OUTPUT']),sys.argv[2])
