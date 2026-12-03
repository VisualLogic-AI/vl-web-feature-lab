// Independent WordCounter evaluator. Uses its separate Details panel and a new session.
const {chromium}=require('playwright-core');
const run=require('../examples/wordcounter.json');
const {predict}=require('../browser/reason.cjs');
const assert=require('node:assert/strict');
async function main(){
  const candidates=run.facts.candidateModels;
  assert.equal(candidates.length,1);
  const inputs=['mint pear plum','one-two,three','  pink  sky  ','café déjà','a😀b'];
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
  try{
    const p=await b.newPage();
    await p.goto(run.input.url,{waitUntil:'domcontentloaded'});
    const read=async()=>({words:Number((await p.locator('#word_count').textContent()).trim()),characters:Number((await p.locator('#character_count').textContent()).trim())});
    const checks=[];
    for(const text of inputs){
      await p.locator('#box').fill(text);
      await p.waitForTimeout(1000);
      const actual=await read(),expected=predict(candidates[0],text);
      checks.push({text,expected,actual,words:actual.words===expected.words,characters:actual.characters===expected.characters});
    }
    const persisted=async(delay)=>{
      const input='fresh saved draft '+delay;
      await p.locator('#box').fill(input);
      await p.waitForTimeout(delay);
      const before=await read();
      await p.reload({waitUntil:'load'});
      return {delay,input,restored:await p.locator('#box').inputValue(),before,after:await read()};
    };
    const reloads=[await persisted(600),await persisted(5000)];
    const score=checks.reduce((n,c)=>n+Number(c.words)+Number(c.characters),0);
    console.log(JSON.stringify({url:p.url(),observedAt:new Date().toISOString(),source:'Separate Details panel (#word_count, #character_count), fresh browser, five unseen inputs',model:candidates[0],checks,points:score,possible:2*inputs.length,reloads},null,2));
  }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
