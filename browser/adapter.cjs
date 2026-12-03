// Each VL round observes the current page, selects one action and records its effect.
const { chromium } = require('playwright-core');
const { createHash } = require('node:crypto');
const readline = require('node:readline');
const {compile,decide,models}=require('./reason.cjs');
let browser, page, origin;

async function snapshot() {
  await page.locator('body').waitFor({state:'attached'});
  return page.evaluate(() => {
    const clean = s => (s || '').replace(/\s+/g,' ').trim();
    const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
    const links = [...document.querySelectorAll('a[href]')].filter(visible);
    const editors=[...document.querySelectorAll('textarea,[contenteditable=true]')].filter(visible);
    const editor=editors.length===1?editors[0]:null;
    const counts=(document.body?.innerText||'').match(/([\d,]+)\s+words?\s+([\d,]+)\s+characters?\b/i);
    const panels=[...document.querySelectorAll('summary,[role=tab][aria-controls]')].filter(visible).map(el=>({
      label:clean(el.innerText||el.getAttribute('aria-label')),
      kind:el.tagName==='SUMMARY'?'disclosure':'tab'
    }));
    return {panels,editor:editor?{text:editor.value??editor.innerText}:null,
      counts:counts?{words:Number(counts[1].replaceAll(',','')),characters:Number(counts[2].replaceAll(',',''))}:null,
      url:location.href,title:document.title,
      heading:clean(document.querySelector('h1,main h2')?.textContent),
      links:links.map(a=>({text:clean(a.innerText||a.getAttribute('aria-label')),href:a.href,rel:a.rel})).filter(a=>a.text||a.rel).slice(0,1200),
      search:[...document.querySelectorAll('form')].flatMap(form=>{
        const input=form.querySelector('input[type=search],input[name=q],input[name=query],input[name=search]');
        if(!input || !input.name || !visible(input) || form.method.toLowerCase()!=='get')return [];
        return [{action:form.action,name:input.name}];
      })
    };
  });
}
function publicUrl(raw){
  const u=new URL(raw);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password) throw Error('Use a public HTTP(S) page without credentials.');
  return u;
}
async function service({service,url,feature,previous}){
  if(service==='Discover'){
    origin=publicUrl(url).origin;
    browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,timeout:20000});
    page=await browser.newPage({serviceWorkers:'block',acceptDownloads:false});
    page.setDefaultTimeout(12000);
    await page.route('**/*',route=>{
      const req=route.request();
      if(!['GET','HEAD'].includes(req.method()) || (req.isNavigationRequest() && new URL(req.url()).origin!==origin))return route.abort();
      return route.continue();
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    return {question:feature,initial:url,goals:compile(feature),index:0,history:[],artifactHash:createHash('sha256').update(await page.content()).digest('hex')};
  }
  service=service.split('_')[0];
  if(service==='Decide'){
    const state=await snapshot();
    const p={...previous,actionKind:'',choice:null};
    if(p.reason)return p;
    while(p.index<p.goals.length){
      const history=p.history.filter(h=>h.goal===p.index);
      state.results=p.history.filter(h=>h.matches?.length).at(-1)?.matches.filter(m=>state.links.some(l=>l.href===m.href));
      const choice=decide(p.goals[p.index],state,history,origin);
      if(choice.done){p.index++;continue;}
      if(!choice.kind)return {...p,reason:choice.reason};
      return {...p,choice,actionKind:choice.kind};
    }
    return p;
  }
  if(service==='Act'){
    const p=previous,c=p.choice, before=await snapshot();
    const compact=s=>({url:s.url,title:s.title,counts:s.counts,text:s.editor?.text??null});
    const event={goal:p.index,action:c.kind,reason:c.reason,before:compact(before)};
    try{
      if(c.kind==='panel'){
        const el=page.locator(c.panel.kind==='tab'?'[role=tab][aria-controls]:visible':'summary:visible').filter({hasText:c.panel.label}).first();
        const expanded=await el.evaluate(e=>e.tagName==='SUMMARY'?e.parentElement.open:e.getAttribute('aria-selected')==='true');
        if(!expanded)await el.click();
        event.panelVisible=await el.evaluate(e=>e.tagName==='SUMMARY'?e.parentElement.open:!!document.getElementById(e.getAttribute('aria-controls'))?.getClientRects().length);
      }else if(['edit','restoreDraft'].includes(c.kind)){
        const editor=page.locator('textarea:visible,[contenteditable=true]:visible');
        await editor.fill(c.text);event.text=c.text;
        // Wait for DOM changes to settle independently of any predicted value.
        await editor.evaluate(el=>new Promise(resolve=>{
          let timer;const end=()=>{observer.disconnect();clearTimeout(timer);resolve();};
          const settle=()=>{clearTimeout(timer);timer=setTimeout(end,600);};
          const observer=new MutationObserver(settle);
          observer.observe(document.body,{childList:true,characterData:true,subtree:true});settle();setTimeout(end,2400);
        }));
      }else if(c.kind==='settle'){await new Promise(resolve=>setTimeout(resolve,5000));}
      else if(c.kind==='reload'){await page.reload({waitUntil:'load'});}
      else if(c.kind==='back'){await page.goBack({waitUntil:'domcontentloaded'});}
      else if(['link','findSearch'].includes(c.kind)){
        const links=page.locator('a[href]');
        const idx=await links.evaluateAll((ls,href)=>ls.findIndex(a=>a.href===href&&a.getClientRects().length),c.link.href);
        if(idx<0)throw Error('link disappeared');
        await links.nth(idx).click();
      }else if(c.kind==='search'){
        const inputs=page.locator('input:visible');
        const idx=await inputs.evaluateAll((els,f)=>els.findIndex(e=>e.form?.action===f.action&&e.name===f.name),c.form);
        if(idx<0)throw Error('search form disappeared');
        await inputs.nth(idx).fill(c.query);await inputs.nth(idx).press('Enter');
        await page.waitForFunction(({q,old})=>Array.from(document.links).some(l=>!old.includes(l.href)&&l.innerText.toLowerCase().includes(q)),{q:c.query.toLowerCase(),old:before.links.map(l=>l.href)},{timeout:12000}).catch(()=>{});
      }
      const after=await snapshot(); event.after=compact(after);
      const previousNav=p.history.filter(h=>['link','search'].includes(h.action)).at(-1);
      const novel=after.links.filter(l=>!before.links.some(b=>b.href===l.href));
      if(c.kind==='search')event.matches=novel.filter(l=>l.text.toLowerCase().includes(c.query.toLowerCase())).slice(0,10);
      const pass=c.kind==='panel'?event.panelVisible:c.kind==='settle'?true:['edit','restoreDraft'].includes(c.kind)?after.editor?.text===c.text:
        c.kind==='reload'?before.url===after.url&&before.editor?.text===after.editor?.text&&JSON.stringify(before.counts)===JSON.stringify(after.counts):
        c.kind==='back'?after.url===(previousNav?.before.url??p.initial)&&before.url!==after.url:
        c.kind==='search'?event.matches.length>0:after.url===c.link.href&&before.url!==after.url;
      event.pass=pass;
      if(c.kind==='reload')event.preserved=pass;
      const tested=c.kind==='reload' && before.url===after.url && !!after.editor;
      const repeated=p.history.some(h=>h.goal===p.index && h.action==='reload');
      const advanced=!['edit','restoreDraft','settle','findSearch'].includes(c.kind);
      const answered=advanced && (pass||(tested&&repeated));
      return {...p,index:p.index+(answered?1:0),history:[...p.history,event],...(!pass&&!tested?{reason:'操作后观察与预期不符。'}:{})};
    }catch(e){return {...p,history:[...p.history,{...event,pass:false}],reason:e.message.split('\n')[0]};}
  }
  if(service!=='Compare')throw Error('Unknown service');
  const p=previous;
  const complete=p.goals.length>0 && p.index===p.goals.length && !p.reason;
  const edits=p.history.filter(h=>h.action==='edit'&&p.goals[h.goal].kind==='measure'&&h.after);
  return {artifactHash:p.artifactHash,question:feature,goals:p.goals,steps:p.history,observation:p.history.length?{completedGoals:p.index}:null,
    ...(edits.length?{candidateModels:models(edits)}:{}),
    ...(complete?{oracle:'各子目标经界面状态核对。'}:{reason:p.reason||'决策轮数用尽。'}),
    observedAt:new Date().toISOString(),limits:'只描述本次公开界面与样本范围。'};
}
module.exports={service,close:async()=>browser?.close()};
if(require.main===module)(async()=>{
  try{for await(const line of readline.createInterface({input:process.stdin})){
    try{console.log(JSON.stringify({data:await service(JSON.parse(line))}));}
    catch(err){console.log(JSON.stringify({error:err.message}));break;}
  }}finally{await browser?.close();}
})();
