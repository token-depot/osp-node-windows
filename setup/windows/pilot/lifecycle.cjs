'use strict';
const name='osp-node-mainnet', account='NT SERVICE\\'+name;
const actions=['install','pause','resume','uninstall','status'];
function requireSafe(ok,why){if(!ok)throw Error(why)}
function mine(svc,host){
  return svc?.Name===name && svc.PathName==='"'+host+'" '+name &&
    svc.StartName?.toLowerCase()===account.toLowerCase() && svc.ServiceType==='Own Process';
}
function selection(args){
  if(!args.length)return 'gui';
  const [a,flag]=args;
  requireSafe(actions.includes(a) && (a==='status'?args.length===1:
    args.length===2&&flag==='--confirm-mainnet'),'Use the graphical installer or an exact Mainnet command.');
  return a;
}
function classify({svc,files,host}){
  requireSafe(['clean','saved','complete','partial'].includes(files),'Unexpected installation folder. No changes made.');
  if(!svc)return files==='clean'?'absent':files==='saved'?'saved':'interrupted';
  requireSafe(files==='complete'&&mine(svc,host),'Service or files belong to a different installation. No changes made.');
  if(svc.State==='Running')return 'running';
  if(svc.State==='Stopped')return svc.StartMode==='Disabled'?'paused':'stopped';
  return 'busy';
}
function allowed(state){
  if(state==='absent'||state==='saved')return ['install'];
  if(state==='interrupted')return ['uninstall'];
  if(state==='running')return ['pause','uninstall'];
  if(state==='paused'||state==='stopped')return ['resume','uninstall'];
  return [];
}
// Every mutator must recheck the fixed path, service and account while locked.
// No inventory result, command line or saved setting supplies a target.
async function change(action,ops){
  const before=ops.inspect();
  requireSafe(allowed(before).includes(action),'The node state changed. Reopen setup and review its status.');
  if(action==='install'||action==='resume')await ops.preflight(action);
  requireSafe(ops.inspect()===before,'Installation changed during review. Try again.');
  if(action==='pause')return ops.stop();
  if(action==='uninstall'){
    if(before!=='interrupted'){
      await ops.stop();
      requireSafe(ops.inspect()==='paused','Shutdown is unconfirmed. All files retained.');
      await ops.unregister();
    }
    requireSafe(ops.inspect()==='interrupted','Removal pending. Keep the data and reopen setup.');
    await ops.remove();
    return;
  }
  let registered=false;
  try{
    if(action==='install'){
      ops.stage(before);
      ops.register();
      registered=true;
    }
    await ops.start();
    requireSafe(ops.inspect()==='running','Unexpected service state after startup.');
  }catch(err){
    if(registered||action==='resume'){
      try{
        await ops.stop();
        if(registered){
          requireSafe(ops.inspect()==='paused','Stop unconfirmed.');
          await ops.unregister();
          requireSafe(ops.inspect()==='interrupted','Removal pending.');
          await ops.remove();
        }
      }catch{
        throw Error(err.message+' Recovery incomplete. Keep all data. Reopen setup to check status.');
      }
    }
    throw Error(err.message+' Node data retained. Reopen setup to check status.');
  }
}
module.exports={name,account,selection,requireSafe,mine,classify,allowed,change};
