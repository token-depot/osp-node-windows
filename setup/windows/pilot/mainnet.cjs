'use strict';
const fs=require('node:fs'), os=require('node:os'), net=require('node:net');
const {createHash}=require('node:crypto');
const {join,dirname,basename}=require('node:path');
const {execFileSync}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');
const {requireSafe:need,name,account,selection,mine,classify,allowed,change}=require('./lifecycle.cjs');
const scratch=__dirname,base=process.env.ProgramFiles;
const root=join(base,'Token Depot Mainnet'),state=join(root,'state'),home=join(state,name);
const bin=join(root,'service'),host=join(bin,'host.exe'),worker=join(bin,'kaspad.exe');
const stamp=join(root,'owner.json');
const source=join(scratch,'service');
const sys=join(process.env.SystemRoot,'System32'),ps=join(sys,'WindowsPowerShell','v1.0','powershell.exe');
const gui=process.argv.length===2;
const run=(exe,args,env={})=>execFileSync(exe,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],
    env:{...process.env,...env},timeout:env.TD_TEXT||env.TD_STATUS?0:90000,windowsHide:!(env.TD_TEXT||env.TD_STATUS)}).trim();
const shell=(text,env={})=>run(ps,['-NoProfile','-NonInteractive','-STA','-Command',"$ErrorActionPreference='Stop';"+text],env);
const sc=(verb,...args)=>run(join(sys,'sc.exe'),[verb,name,...args]);
const pins=JSON.parse(fs.readFileSync(join(scratch,'manifest.json'),'utf8'));
const receipt=JSON.stringify({product:name,version:'0.3.0-rc.1',files:pins});
const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();
function exists(p){return fs.lstatSync(p,{throwIfNoEntry:false})!==undefined}
function checkPath(path,dir=false){
  const st=fs.lstatSync(path);
  need((dir?st.isDirectory():st.isFile()&&st.nlink===1)&&same(fs.realpathSync.native(path),path),
    'Unexpected link or path. Keep all files and review '+path);
}
function verify(path,hash){
  checkPath(path);
  need(createHash('sha256').update(fs.readFileSync(path)).digest('hex')===hash,'Changed file. Left in place: '+basename(path));
}
function folder(path,keys){
  checkPath(path,true);
  for(const f of fs.readdirSync(path))need(keys.includes(f),'Unexpected contents in '+path+'. No files removed.');
}
function inventory(){
  if(!exists(root))return 'clean';
  folder(root,['owner.json','state','service']);
  checkPath(stamp);
  need(fs.readFileSync(stamp,'utf8')===receipt,'Unknown installation. Do not replace or move its files.');
  folder(state,[name]);checkPath(home,true);
  if(!exists(bin))return 'saved';
  folder(bin,Object.keys(pins));
  let complete=true;
  for(const [f,h] of Object.entries(pins)){
    const p=join(bin,f);
    if(!exists(p)){complete=false;continue}
    verify(p,h);
  }
  return complete?'complete':'partial';
}
function service(){
  return JSON.parse(shell(" $s=Get-CimInstance Win32_Service -Filter \"Name='"+name+
    "'\"; if($null -eq $s){'null'}else{$s|Select-Object Name,State,StartMode,PathName,StartName,ServiceType,ProcessId,ExitCode|ConvertTo-Json -Compress}"));
}
const inspect=()=>classify({svc:service(),host,files:inventory()});
function ours(){
  const s=service();need(mine(s,host),'Service ownership changed. Stopping setup.');return s;
}
function detect(){
  return shell(String.raw`
    $apps=@(foreach($k in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall',
     'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall')){
       if(Test-Path -LiteralPath $k){Get-ChildItem -LiteralPath $k|ForEach-Object{$_.GetValue('DisplayName')}}
    })
    $procs=Get-CimInstance Win32_Process -Property Name,ExecutablePath
    if(($apps -match 'mykai') -or ($procs|Where-Object{$_.Name -match 'mykai' -or $_.ExecutablePath -match 'mykai'})){'MyKAI detected. '}
  `);
}
async function free(port){
  const s=net.createServer();
  await new Promise((ok,fail)=>{
    s.on('error',()=>fail(Error('Local port '+port+' is in use. Leave the existing application running.')));
    s.listen({host:'127.0.0.1',port,exclusive:true},()=>s.close(ok));
  });
}
async function preflight(action){
  const freeSpace=fs.statfsSync(base,{bigint:true});
  const min=action==='install'&&inspect()==='absent'?120:20;
  need(freeSpace.bavail*freeSpace.bsize>=BigInt(min)*2n**30n,'Keep at least '+min+' GiB free on the Windows installation drive.');
  need(os.totalmem()>=8*2**30,'At least 8 GiB of RAM is required for this preview.');
  await free(38110);await free(38111);
}
function stage(before){
  // Never merge with an existing folder. Move only newly created, verified files.
  if(before==='absent'){
    const fresh=join(scratch,'fresh');
    fs.mkdirSync(join(fresh,'state',name),{recursive:true});
    fs.writeFileSync(join(fresh,'owner.json'),receipt,{flag:'wx'});
    need(!exists(root),'Existing folder. No replacement.');
    fs.renameSync(fresh,root);
  }
  need(inventory()==='saved'&&!service(),'Existing node or recovery data changed.');
  const dir=join(scratch,'ready');
  fs.mkdirSync(dir);
  for(const [f,h] of Object.entries(pins)){
    fs.copyFileSync(join(source,f),join(dir,f),fs.constants.COPYFILE_EXCL);
    verify(join(dir,f),h);
  }
  fs.renameSync(dir,bin);
}
function register(){
  need(inspect()==='interrupted'&&inventory()==='complete','Unexpected installation state.');
  sc('create','binPath=','"'+host+'" '+name,'start=','demand','obj=',account,'DisplayName=','Token Depot Mainnet Node');
}
async function stop(){
  const svc=ours();
  if(svc.StartMode!=='Disabled')sc('config','start=','disabled');
  let sent=false;
  for(let t=Date.now()+150000;Date.now()<t;){
    const s=ours();
    if(s.State==='Stopped'){
      need(s.StartMode==='Disabled','Could not disable startup.');
      return;
    }
    if(s.State==='Running'&&!sent){sc('stop');sent=true}
    await delay(1300);
  }
  throw Error('Windows is still stopping the node. Recheck later. Do not force quit.');
}
async function unregister(){
  const s=ours();
  need(s.State==='Stopped'&&s.StartMode==='Disabled','Service still active.');
  await free(38110);await free(38111);
  sc('delete');
  for(let i=0;i<10;i++){if(!service())return;await delay(750)}
  throw Error('Windows has removal pending. Close Services, then reopen Setup.');
}
async function remove(){
  need(!service()&&['partial','complete'].includes(inventory()),'Unexpected files or active service.');
  need(shell("if(Get-CimInstance Win32_Process -Filter \"Name='kaspad.exe' OR Name='host.exe'\" | Where-Object { $_.ExecutablePath -eq $env:TD_BIN -or $_.ExecutablePath -eq $env:TD_HOST }){'busy'}",
    {TD_BIN:worker,TD_HOST:host})!=='busy','A worker is still closing. Try again shortly.');
  // No recursive delete, user-selected paths or cleanup inside state.
  for(const [f,h] of Object.entries(pins)){
    const p=join(bin,f);
    if(exists(p)){verify(p,h);fs.unlinkSync(p)}
  }
  fs.rmdirSync(bin);
  need(inspect()==='saved','Review the remaining installation.');
}
function listener(){
  const s=ours();
  if(s.State!=='Running'||!s.ProcessId)return false;
  return shell(String.raw`
    $listen=@(Get-NetTCPConnection -LocalPort 38110 -State Listen -ErrorAction SilentlyContinue)
    if($listen.Count -eq 1 -and $listen[0].LocalAddress -eq '127.0.0.1'){
      $w=Get-CimInstance Win32_Process -Filter ("ProcessId="+$listen[0].OwningProcess)
      if($w.ExecutablePath -eq $env:TD_BIN -and $w.ParentProcessId -eq [int]$env:TD_PARENT){'owned'}
    }`,{TD_BIN:worker,TD_PARENT:String(s.ProcessId)})==='owned';
}
async function progress(){
  if(!listener())return null;
  const {comparisonSdk}=await import('./index/packages/td-covenant-index/v11-sdk.mjs');
  const k=await comparisonSdk();
  const c=new k.RpcClient({networkId:'mainnet',url:'ws://127.0.0.1:38110/',encoding:k.Encoding.Borsh});
  try{
    await c.connect({strategy:'fallback',blockAsyncConnect:true,timeoutDuration:1600});
    const info=await c.getServerInfo(),peers=(await c.getConnectedPeerInfo()).peerInfo.length;
    need(info.networkId==='mainnet'&&info.serverVersion==='2.3.0'&&info.hasUtxoIndex===true,'Unexpected node on the local port.');
    return (peers?(info.isSynced?'Synced':'Syncing'):'Finding peers')+'   /   '+peers+' peers   /   DAA '+info.virtualDaaScore;
  }finally{await c.disconnect().catch(()=>{});c.free()}
}
async function start(){
  need(inventory()==='complete'&&ours().State==='Stopped','Service is starting or already running.');
  run(join(sys,'icacls.exe'),[home,'/inheritance:r','/grant:r','*S-1-5-18:(OI)(CI)F','*S-1-5-32-544:(OI)(CI)F',account+':(OI)(CI)M']);
  ours();sc('config','start=','demand');
  ours();sc('failure','reset=','86400','actions=','restart/30000/restart/120000/none/0');
  ours();sc('failureflag','1');
  ours();sc('start');
  for(let t=Date.now()+90000;Date.now()<t;){
    await delay(1200);
    const s=ours();
    need(s.State!=='Stopped','The service stopped during startup. Windows exit code '+s.ExitCode+'.');
    if(s.State==='Running'&&await progress()){
      ours();sc('config','start=','delayed-auto');return;
    }
  }
  throw Error('Could not confirm a local Mainnet response.');
}
const ops={inspect,preflight,stage,register,stop,unregister,remove,start};
const labels={install:'Review setup',pause:'Pause node',resume:'Resume node'};
const states={absent:'Ready to install',saved:'Uninstalled. Your Token Depot data is saved.',
  running:'Running',stopped:'Stopped',paused:'Paused. Automatic startup is off.',
  busy:'Windows is changing the service. Reopen setup shortly.',
  interrupted:'Setup incomplete. Uninstall to clear the remaining program files.'};
function message(text,confirm=false){
  return shell("Add-Type -AssemblyName System.Windows.Forms;[Windows.Forms.MessageBox]::Show($env:TD_TEXT,'Token Depot | Mainnet Node',"+
    (confirm?"'YesNo','Warning','Button2'":"'OK','Information','Button1'")+
    ").ToString()",{TD_TEXT:text})==='Yes';
}
async function display(st){
  if(st!=='running')return states[st];
  const line=await progress();
  return (line||'Running. Local node identity is unconfirmed.')+'\n'+
    (ours().StartMode==='Auto'?'Automatic startup is on.':'Automatic startup is off. Pause and resume to enable it.');
}
async function main(){
  if(gui)console.log("Reading Windows edition and processor...");
  const command=selection(process.argv.slice(2));
  need(process.platform==='win32'&&process.arch==='x64'&&Number(os.release().split('.')[2])>=22000&&
    shell('if((Get-CimInstance Win32_OperatingSystem).ProductType -eq 1 -and (Get-CimInstance Win32_Processor|Select-Object -First 1).Architecture -eq 9){"ok"}')==='ok',
    'Windows 11 x64 is required.');
  checkPath(base,true);
  need(same(dirname(scratch),base)&&/^TD-Mainnet-Setup-[0-9]+$/.test(basename(scratch)),'Use the original setup executable.');
  for(const [f,h] of Object.entries(pins)){
    need(/^[A-Za-z0-9.-]+$/.test(f)&&f!=='.'&&f!=='..','Invalid package name.');
    verify(join(source,f),h);
  }
  if(gui)console.log("Checking Mainnet service ownership and installed files...");
  const before=inspect();
  let action=command;
  const info='MyKAI keeps its own node, settings and data. This separate Windows service uses its own disk space and connects to Mainnet automatically. No wallet or account is needed.';
  if(command==='status'){console.log(await display(before));return}
  if(gui){
    const choices=allowed(before),primary=choices.find(k=>k!=='uninstall');
    const current=await display(before),detail=detect()+info;
    console.log("Opening Mainnet controls...");
    const selected=shell(fs.readFileSync(join(scratch,'panel.ps1'),'utf8'),
      {TD_STATUS:current,TD_INFO:detail,TD_ACTION:labels[primary]||'',TD_REMOVE:choices.includes('uninstall')?'yes':'no'});
    if(!selected)return;
    action=selected==='primary'?primary:selected;
    need(choices.includes(action),'Refresh node status.');
    const confirm={
      install:(before==='saved'?'Reuse your saved Token Depot data?':'Install a separate Mainnet node and start a fresh sync?')+
        '\n\nStarts automatically at boot. Uses extra RAM, disk and bandwidth.\n\n'+home,
      pause:'Stop the Token Depot node and turn off automatic startup? Your data stays here.',
      resume:'Resume the Token Depot node and enable automatic startup?',
      uninstall:'Remove the Token Depot service and program files?\n\nKeep the local chain data and recovery receipt for reinstall.\n\n'+home};
    console.log("Review the confirmation window.");
    if(!message(confirm[action]+'\n\nMyKAI will stay unchanged.',true))return;
  }
  need(inspect()===before,'Service changed while reviewing. Reopen setup.');
  if(gui)console.log("Working on "+action+"... Keep this window open until Windows finishes.");
  await change(action,ops);
  const text=await display(inspect());
  console.log(text);
  if(gui)message(text+'\n\nReopen this setup file to check status or manage the node.');
}
main().then(()=>process.exit(0),err=>{
  const msg=err.message||'Setup stopped.';
  console.error(msg);
  if(gui)message(msg.slice(0,800));
  process.exit(1);
});
