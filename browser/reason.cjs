// Each proposed experiment must distinguish at least two surviving explanations.
const wordModels={
  whitespace:s=>s.trim().split(/\s+/).filter(Boolean).length,
  letters:s=>(s.match(/[a-z0-9]+/gi)||[]).length,
  hyphenated:s=>(s.match(/[a-z0-9]+(?:-[a-z0-9]+)*/gi)||[]).length
};
const characterModels={
  all:s=>Array.from(s).length,
  trim:s=>Array.from(s.trim()).length,
  nonspace:s=>Array.from(s.replace(/\s/g,'')).length
};
const samples=['red fox','red-blue','red,blue',' red fox ','red  fox','blue'];
function predict(model,s){
  return {words:wordModels[model.words](s),characters:characterModels[model.characters](s)};
}
function models(history){
  const pairs=Object.keys(wordModels).flatMap(words=>Object.keys(characterModels).map(characters=>({words,characters})));
  return pairs.filter(m=>history.filter(h=>h.action==='edit').every(h=>{
    const e=predict(m,h.text);return e.words===h.after.counts?.words && e.characters===h.after.counts?.characters;
  }));
}
function probe(history){
  const current=models(history);
  if(!history.some(h=>h.action==='edit'))return {kind:'edit',text:samples[0],reason:'建立非空基线，检验编辑是否驱动两个计数。'};
  let best,score=0;
  for(const text of samples.filter(s=>!history.some(h=>h.text===s))){
    const buckets=new Map();
    for(const m of current){const key=JSON.stringify(predict(m,text));buckets.set(key,(buckets.get(key)||0)+1);}
    const gain=current.length-Math.max(0,...buckets.values());
    if(gain>score){score=gain;best=text;}
  }
  return best?{kind:'edit',text:best,reason:`剩余 ${current.length} 种解释，这个输入可排除至少 ${score} 种。`}:null;
}
function compile(goal){
  const parts=goal.split(/[；;。]|然后|接着|随后|\bthen\b/i).map(x=>x.trim()).filter(Boolean);
  const tasks=[];
  for(const part of parts){
    const query=part.match(/["“「]([^"”」]+)["”」]/)?.[1];
    let matched=false;
    for(const [kind,re] of [['search',/搜索|检索|search/i],['open',/打开|进入|导航|navigate|open/i],['next',/翻页|分页|下一页|next page/i],['measure',/字数|词数|字符数|计数|word count|character count/i],['reload',/刷新|reload|refresh/i],['back',/回到起始页|返回上一页|go back/i]]){
      if(re.test(part) && (!['search','open'].includes(kind)||query)){
        if(!tasks.some(t=>t.part===part && t.kind===kind))tasks.push({kind,query,part});
        matched=true;
      }
    }
    if(!matched)tasks.push({kind:/结果|result/i.test(part)?'followResult':'explore',query,part});
  }
  return tasks;
}
function decide(task,state,history,origin){
  if(!task)return {done:true};
  if(task.kind==='explore'){
    const labelMatch=s=>s && (task.query?s.toLowerCase()===task.query.toLowerCase():task.part.toLowerCase().includes(s.toLowerCase()));
    const panel=state.panels?.find(e=>labelMatch(e.label));
    if(panel)return {kind:'panel',panel,reason:'功能名与可见页签或折叠区匹配，切换并检查对应面板是否显示。'};
  }
  if(task.kind==='followResult'){
    const match=state.results?.[0];
    if(match)return {kind:'link',link:match,reason:'使用上一步实际出现的匹配结果，验证详情页落点。'};
  }
  if(task.kind==='measure'){
    if(!state.editor||!state.counts)return {reason:'当前页面缺少可见编辑器或词数与字符数读数。'};
    if(!history.length && state.editor.text)return {reason:'编辑器已有内容，当前实验需要空白草稿。'};
    if(!models(history).length)return {reason:'已测数据超出候选解释，保留原始结果。'};
    return probe(history)||{done:true};
  }
  if(task.kind==='reload'){
    if(!state.editor)return {reason:'没有可比较的文本状态。'};
    const mismatch=history.find(e=>e.action==='reload'&&e.preserved===false);
    if(mismatch && !history.some(e=>e.action==='restoreDraft'))return {kind:'restoreDraft',text:mismatch.before.text,reason:'首次刷新没有恢复最新文本；重新输入同一文本，再做延迟对照。'};
    if(mismatch && !history.some(e=>e.action==='settle'))return {kind:'settle',reason:'为延迟保存留出 5 秒后再测一次。'};
    if(!state.editor.text && !history.length)return {kind:'edit',text:'red fox',reason:'先建立非空状态，以区分恢复与重置。'};
    return {kind:'reload',reason:'记录刷新前状态，再从新页面读取相同字段。'};
  }
  if(task.kind==='back')return {kind:'back',reason:'回退并核对上一个实际 URL。'};
  const safe=state.links.filter(l=>l.href.startsWith(origin+'/'));
  if(task.kind==='search' && !state.search.length && !history.some(h=>h.action==='findSearch')){
    const link=safe.find(l=>/^(search|搜索)$/i.test(l.text));
    if(link)return {kind:'findSearch',link,reason:'此页没有搜索框，先进入可见的站内搜索入口。'};
  }
  if(task.kind==='search' && state.search.length)return {kind:'search',form:state.search[0],query:task.query,reason:'当前页面有可见搜索表单。'};
  const link=task.kind==='next'?(safe.find(l=>l.rel.split(/\s+/).includes('next'))||safe.find(l=>/^(more|next( page)?|下一页|›|»)$/i.test(l.text))):task.kind==='open'?safe.find(l=>l.text.toLowerCase()===task.query.toLowerCase()):null;
  if(link)return {kind:'link',link,reason:'从当前页面找到与目标匹配的可见站内链接。'};
  return {reason:'当前观察中没有能验证该子目标的控件。'};
}
module.exports={compile,decide,models,predict};
