// Browser test client. The VL host sends Discover, Plan, Observe and Compare.
const { chromium } = require('playwright-core');
const { createHash } = require('node:crypto');
const readline = require('node:readline');
let browser, page, origin;

async function snapshot() {
  return page.evaluate(() => {
    const clean = s => (s || '').replace(/\s+/g,' ').trim();
    const visible = el => el.getClientRects().length > 0;
    const links = [...document.querySelectorAll('a[href]')].filter(visible);
    return {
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
function choosePlan(snapshot,goal){
  const local = snapshot.links.filter(l=>{try{return new URL(l.href).origin===origin}catch{return false}});
  const quoted = goal.match(/["“「]([^"”」]+)["”」]/)?.[1];
  if (/搜索|检索|search/i.test(goal) && quoted && snapshot.search.length) {
    const form=snapshot.search.find(f=>new URL(f.action).origin===origin);
    if(form)return {kind:'search',form,query:quoted,steps:['记录搜索表单与基线','在可见搜索框输入关键词并提交','检查结果中的关键词与页面变化']};
  }
  if (/分页|下一页|翻页|pagination|next page/i.test(goal)){
    const link=local.find(l=>l.rel.split(/\s+/).includes('next')) || local.find(l=>/^(more|next( page)?|下一页|下页|›|»|older( posts)?)\s*[›»→]?$/i.test(l.text));
    if(link)return {kind:'pagination',link,steps:['记录起始页链接','点击页面自己的下一页控件','比较前后内容并返回基线页']};
  }
  if (quoted && /打开|导航|进入|跳转|navigate|open/i.test(goal)){
    const link=local.find(l=>l.text.toLowerCase()===quoted.toLowerCase());
    if(link)return {kind:'navigation',link,steps:['定位指定的可见站内链接','点击并记录落点','回退验证起始页']};
  }
  return {kind:'unsupported',steps:[],reason:'公开页面控件与当前任务类型未匹配。支持分页、带引号关键词的搜索、带引号链接名的导航。'};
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
    const before=await snapshot();
    return {question:feature,before,artifactHash:createHash('sha256').update(await page.content()).digest('hex')};
  }
  if(service==='Plan')return {...previous,plan:choosePlan(previous.before,feature)};
  if(service==='Observe'){
    const {plan,before}=previous;
    if(plan.kind==='unsupported')return previous;
    if(plan.kind==='search'){
      const form=page.locator('form').filter({has:page.locator('input[name='+JSON.stringify(plan.form.name)+']')});
      const matching=await form.evaluateAll((fs,chosen)=>fs.findIndex(f=>f.action===chosen.action && [...f.elements].some(el=>el.name===chosen.name && el.getClientRects().length)),plan.form);
      if(matching<0)throw Error('Search form changed since discovery');
      const box=form.nth(matching).locator('input[name='+JSON.stringify(plan.form.name)+']:visible').first();
      await box.fill(plan.query);await box.press('Enter');
    } else {
      const anchors=page.locator('a[href]');
      const idx=await anchors.evaluateAll((as,href)=>as.findIndex(a=>a.href===href && a.getClientRects().length),plan.link.href);
      if(idx<0)throw Error('Control changed since discovery');
      await anchors.nth(idx).click();
    }
    await page.waitForURL(u=>u.href!==before.url,{timeout:4000}).catch(()=>{});
    await page.waitForLoadState('domcontentloaded');
    if(plan.kind==='search')await page.waitForFunction(({query,old})=>{
      const known=new Set(old);
      return [...document.links].some(a=>a.getClientRects().length && !known.has(a.href) && a.innerText.toLowerCase().includes(query));
    },{query:plan.query.toLowerCase(),old:before.links.map(l=>l.href)},{timeout:12000}).catch(()=>{});
    const after=await snapshot();
    const queryVisible=plan.kind==='search' && (await page.locator('body').innerText()).toLowerCase().includes(plan.query.toLowerCase());
    let returned=false;
    if(after.url!==before.url){await page.goBack({waitUntil:'domcontentloaded'});returned=page.url()===before.url;}
    return {...previous,after,returned,queryVisible};
  }
  if(service!=='Compare')throw Error('Unknown service');
  const {before,after,plan}=previous;
  const base={question:feature,artifactHash:previous.artifactHash,plan,observedAt:new Date().toISOString(),limits:'单次公开界面观察。无法由此确定后台实现或因果机制。'};
  if(!after)return {...base,reason:plan.reason};
  const old=new Set(before.links.map(l=>l.href));
  const added=after.links.filter(l=>!old.has(l.href));
  const reached=plan.kind==='search'?previous.queryVisible:after.url===plan.link.href;
  const matches=plan.kind==='search'?added.filter(l=>l.text.toLowerCase().includes(plan.query.toLowerCase())):[];
  const passed=reached && (plan.kind==='search' ? matches.length>0 : previous.returned) && (plan.kind!=='pagination'||added.length>0);
  return {...base,observation:{before:before.url,after:after.url,beforeTitle:before.title,afterTitle:after.title,
    visibleLinksBefore:before.links.length,visibleLinksAfter:after.links.length,newLinkCount:added.length,
    matchingLinks:matches.slice(0,10),novelLinks:added.slice(0,10),returned:previous.returned,queryVisible:previous.queryVisible},
    ...(passed?{oracle:'观察到了预期落点或关键词，并验证了相应的内容变化或回退。'}:{reason:'行为断言未全部满足。'})};
}
module.exports={service,close:async()=>browser?.close()};
if(require.main===module)(async()=>{
  try{for await(const line of readline.createInterface({input:process.stdin})){
    try{console.log(JSON.stringify({data:await service(JSON.parse(line))}));}
    catch(err){console.log(JSON.stringify({error:err.message}));break;}
  }}finally{await browser?.close();}
})();
