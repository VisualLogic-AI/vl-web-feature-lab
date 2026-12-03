// Optional integration check for users with an installed VisualLogic workflow engine.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {Engine,buildVflowFileMap,validateVflowFileMap}=require(process.env.VL_ENGINE);
const adapter=require('../browser/adapter.cjs');
const workflow=require('../main.workflow.json');
const root=path.resolve(__dirname,'..');
async function main(){
  const engine=new Engine(workflow);
  assert.deepEqual(engine.validate(),[]);
  const input=require('../examples/python-docs.json').input;
  try {
    const ctx=await engine.execute(input,{service:{call:async(name,args)=>({data:await adapter.service({service:name,...args})})}});
    assert.equal(ctx.variables.$result.status,'observed');
    assert.equal(ctx.variables.$facts.steps.find(s=>s.action==="link").after.url,require('../examples/python-docs.json').facts.observation.after);
  } finally {await adapter.close();}
  const file='Services/ReaReview.vs';
  const files=buildVflowFileMap(workflow,{name:'vl-web-feature-lab',supportFiles:{vl:[{path:file,content:fs.readFileSync(path.join(root,file),'utf8')}]}});
  assert.equal(validateVflowFileMap(files).valid,true);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'web-feature-'));
  try{
    for(const [key,value] of files){
      fs.mkdirSync(path.dirname(path.join(tmp,key)),{recursive:true});
      fs.writeFileSync(path.join(tmp,key),value);
    }
    execFileSync('zip',['-q','bundle.zip',...files.keys()],{cwd:tmp});
    fs.copyFileSync(path.join(tmp,'bundle.zip'),path.join(root,'WebFeatureLab.vflow'));
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
