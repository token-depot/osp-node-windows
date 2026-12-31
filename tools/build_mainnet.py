"""Build the Windows x64 single-node candidate from the verified local inputs."""
import os, sys, shutil, hashlib, json, io, zipfile, subprocess, tempfile
from pathlib import Path
import importlib.util

spec=importlib.util.spec_from_file_location("osp",Path(__file__).with_name("build_osp.py"))
b=importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
name="TokenDepot-Mainnet-0.3.0-rc.1-win-x64.exe"

def build(assets,tmp,out):
    src=b.SRC/"windows"
    project=tmp/"win"
    shutil.copytree(src,project)
    stage=tmp/"controller"
    service=stage/"service"
    sdk=stage/"index"
    base=b.NODE+'win-x64'
    suffix,pin,exe,digest=b.RUNTIMES['win-x64']
    with zipfile.ZipFile(io.BytesIO(b.verify((assets/(base+'.'+suffix)).read_bytes(),pin))) as z:
        b.write(stage/exe,b.verify(z.read(base+'/'+exe),digest))
        b.write(stage/'NODE-LICENSE',z.read(base+'/LICENSE'))
    pin=b.PINS['win64']
    with zipfile.ZipFile(io.BytesIO(b.verify((assets/pin['name']).read_bytes(),pin['sha256']))) as z:
        b.write(service/'kaspad.exe',b.verify(z.read(pin['member']),pin['memberSha256']))
    b.write(service/'KASPA-LICENSE',b.verify((assets/'kaspa-license').read_bytes(),
        'fb06b99a835c4cdade7f2f180fd87c0198d552cf1e0cd14c34716411b009a92f'))
    # Only the existing public RPC reader and its licenses. No Indexer or writer.
    with zipfile.ZipFile(io.BytesIO(b.verify((assets/(b.INDEX+'.zip')).read_bytes(),
        'a1a33b91146bb38e42f69ca4d2bc4f256646534f34abdf55b9f7159aecf7b882'))) as z:
        for f in ['LICENSE','packages/td-covenant-index/v11-sdk.mjs']+[
                'vendor/sdk23/'+p for p in ('LICENSE','package.json','kaspa.js','kaspa_bg.wasm')]:
            b.write(sdk/f,z.read(b.INDEX+'/'+f))
    for f in ('mainnet.cjs','lifecycle.cjs','panel.ps1'):
        b.write(stage/f,(project/'pilot'/f).read_bytes())
    for f in ('LICENSE','LICENSE-THIRD-PARTY'):
        if (b.REPO/f).is_file(): b.write(service/f,(b.REPO/f).read_bytes())
    b.write(service/'GO-LICENSE',(Path(os.environ['GOROOT'])/'LICENSE').read_bytes())
    b.write(service/'GO-SYS-LICENSE',(Path(os.environ['GOPATH'])/'pkg/mod/golang.org/x/sys@v0.38.0/LICENSE').read_bytes())
    b.write(service/'NOTICE.txt','Token Depot Mainnet Node 0.3.0-rc.1. Private test build. Unsigned.\r\nKaspa v2.3.0. See the included licenses.\r\n')
    env=dict(os.environ,GOOS='windows',GOARCH='amd64',CGO_ENABLED='0',GOTOOLCHAIN='local',GOPROXY='off')
    def go(*args):subprocess.run(['go',*args],cwd=project,env=env,check=True)
    def compile_go(package,dest,flags):
        go('vet','-mod=readonly','./'+package)
        go('build','-mod=readonly','-buildvcs=false','-trimpath','-ldflags','-s -w -buildid= '+flags,'-o',str(dest),'./'+package)
    compile_go('host',service/'host.exe','-H=windowsgui -X main.edition=mainnet')
    b.seal(service)
    b.write(stage/'manifest.json',json.dumps({p.name:hashlib.sha256(p.read_bytes()).hexdigest()
             for p in sorted(service.iterdir())},indent=2)+'\n')
    with zipfile.ZipFile(project/'pilot/pilot.zip','x') as z:
        for p in sorted(stage.rglob('*')):
            if p.is_file():
                entry=zipfile.ZipInfo(p.relative_to(stage).as_posix())
                entry.external_attr=0o100644 << 16
                z.writestr(entry,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=5)
    target=out/name
    if target.exists():raise FileExistsError(target)
    compile_go('pilot',target,'')
    for f in [stage/'NODE-LICENSE',sdk/'LICENSE',sdk/'vendor/sdk23/LICENSE']:
        b.write(out/'notices'/f.relative_to(stage),f.read_bytes())
    for p in service.iterdir():
        if 'LICENSE' in p.name:b.write(out/'notices'/p.name,p.read_bytes())
    digest=hashlib.sha256(target.read_bytes()).hexdigest()
    b.write(out/(name+'.sha256'),digest+'  '+name+'\n')
    print(digest,name)

if __name__=='__main__':
    out=Path(os.environ['TD_BUILD_OUTPUT']).resolve()
    out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=os.environ['TMPDIR']) as tmp:
        build(Path(sys.argv[1]).resolve(),Path(tmp),out)
