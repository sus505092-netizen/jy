function download(name,href){
 const a=document.createElement('a');a.href=href;a.download=name;a.click()
}
function downloadText(name,text,mime='text/csv'){
 const href=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'}))
 download(name,href);setTimeout(()=>URL.revokeObjectURL(href),5000)
}
function exportRows(list,keys,name){
 const escape=v=>{let s=String(v??'');if(typeof v==='string'&&/^\s*[+=@-]/.test(v))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 const csv=[keys,...list.map(o=>keys.map(k=>val(o,k)))].map(r=>r.map(escape).join(',')).join('\r\n')
 downloadText('JY-'+name+'-'+today()+'.csv','\ufeff'+csv)
}
function parseCSV(text){
 let rows=[],row=[],v='',q=false
 for(let i=0;i<text.length;i++){
 const c=text[i]
 if(c==='"'){if(q&&text[i+1]==='"'){v+='"';i++}else q=!q}
 else if(!q&&(c===','||c==='\n'||c==='\r')){
 row.push(v.trim());v=''
 if(c!==','){if(row.some(Boolean))rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}
 }else v+=c
 }
 if(q)throw Error('引号不完整')
 row.push(v.trim());if(row.some(Boolean))rows.push(row)
 return rows
}
function importFile(id,t){
 const track=[19,46].includes(id),ord=id===12,weight=t==='导入重量',cols=track?arr('运单号 轨迹状态 位置 发生时间 轨迹描述 是否公开'):weight?arr('运单号 实重'):ord?arr('客户单号 客户 产品 目的地 件数 实重 渠道 业务类型 收货仓库 业务员 报关方式 税金支付 货物描述 收件人姓名 收件人电话 城市 邮编 收件地址'):meta[id].fields.filter(k=>!operational.includes(k))
 modal(t+' · '+meta[id].name,note('选择 UTF-8 CSV 文件，首行使用模板字段名。单次最多 500 条。')+B('template','','下载导入模板','Download')+'<p><input type="file" name="file" accept=".csv" required></p>',async(v,fd)=>{
 let data;try{data=parseCSV((await fd.get('file').text()).replace(/^\ufeff/,''))}catch{return fail('无法解析 CSV 文件')}
 let header=data.shift()||[]
 if(!data.length||data.length>500||!header.some(k=>cols.includes(k)))return fail('请检查表头和行数')
 const list=data.map(r=>clean(Object.fromEntries(header.map((k,i)=>[k,r[i]||'']).filter(([k])=>cols.includes(k)))))
 const used=new Set()
 for(let [i,r] of list.entries()){
 const err='第 '+(i+2)+' 行，请检查'
 if(track||weight){if(!getWay(r.运单号,groupOf(id))||(track?!r.轨迹状态:!(r.实重>0)))return fail(err+'单号或内容')}
 else if(ord){
 if(!r.客户||!r.产品||!r.目的地||!(r.件数>0)||!Number.isInteger(r.件数)||r.客户单号&&(used.has(r.客户单号)||getWay(r.客户单号)))return fail(err+'客户单号、客户、产品、目的地、件数')
 used.add(r.客户单号)
 }else if(!Object.values(r).some(Boolean))return fail(err+'数据')
 }
 for(let r of list){
 if(track)addTrack(getWay(r.运单号,groupOf(id)),r)
 else if(weight){const w=getWay(r.运单号,groupOf(id));Object.assign(w,calcWeight({...w,...r,计费重:0}))}
 else if(ord)newWay(r)
 else{
 let rec={...defaults(id),...Object.fromEntries(Object.entries(r).filter(([k,x])=>x!==''))}
 if(prefixes[id]&&!rec[idKey(id)])rec[idKey(id)]=newNo(prefixes[id])
 if(fees.includes(id))initFee(rec)
 insert(id,rec)
 }
 }
 saveAct('导入',list.length+' 条',id)
 },'导入','sm')
 $('[data-a=template]').onclick=()=>exportRows([],cols,meta[id].name+'模板')
}
function fileModal(id,t,target=null){
 modal(t,note('附件仅保存在本机浏览器。单次不超过 500 KB，请使用测试文件。')+'<input type="file" name="file" '+(target?'':'multiple')+' required>'+(target?'':fg(id===209?'场景':'单号 文件类型 客户可见 备注')),async(v,fd)=>{
 const files=fd.getAll('file');if(files.reduce((n,f)=>n+f.size,0)>512000)return fail('文件过大')
 const links=await Promise.all(files.map(f=>new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve('data:application/octet-stream;base64,'+reader.result.split(',')[1]);reader.onerror=()=>resolve(null);reader.readAsDataURL(f)})))
 if(links.includes(null))return fail('读取文件失败')
 delete v.file
 if(target){Object.assign(target,{文件名:files[0].name,_file:links[0],状态:'已开票',上传时间:time()});return saveAct(t,target.开票单据号)}
 files.forEach((f,i)=>insert(id,{...v,文件名:f.name,模板名:f.name,上传时间:time(),_file:links[i]}))
 saveAct(t,files.length+' 个文件')
 },'上传')
}
function printRows(list,v={}){
 const count=o=>Math.max(1,Number(v.份数)||1)*(v.是否按件打印==='是'?Math.max(1,+o.件数||1):1)
 if(list.reduce((n,o)=>n+count(o),0)>200)return fail('单次打印最多 200 页')
 const type=v.打印类型||'入仓标签'
 const keys=type.includes('发票')?arr('客户名称 收件人姓名 收件地址 中文品名 英文品名 单价 申报数量 申报价值 申报币别'):arr('客户名称 客户单号 转单号 产品 渠道 目的地 城市 收件人姓名 收件地址 件数 实重 计费重 状态 签收时间 收货仓库')
 $('#paper').innerHTML=list.flatMap(o=>Array.from({length:count(o)},(_,i)=>'<article><h2>'+title+'　'+h(type)+'</h2><h1>'+h(o.运单号||o['包/板号']||o.集报单号)+'</h1><svg class="barcode"></svg><div class="kv">'+keys.filter(k=>o[k]).map(k=>'<div><span>'+h(k)+'</span><b>'+h(o[k])+'</b></div>').join('')+'</div><p>'+h(time())+'　'+(i+1)+' / '+count(o)+'　演示单据</p></article>')).join('')
 const pages=splitNos(v.页码).map(Number)
 const articles=$$('#paper article');if(pages.length&&!pages.some(p=>p>=1&&p<=articles.length&&Number.isInteger(p)))return fail('请填写有效页码，多个页码用逗号分隔')
 articles.forEach((a,i)=>{if(pages.length&&!pages.includes(i+1)){a.remove();return}
 const code=a.querySelector('h1').textContent;if(/^[\x20-\x7e]+$/.test(code)&&code.length<=70)JsBarcode(a.querySelector('svg'),code,{format:'CODE128',displayValue:false,height:63,width:2,margin:6})})
 window.print()
}
function manage(){
 const saved=JSON.stringify(db)
 return '<div class="heading"><h1>本地数据管理</h1></div><div class="stack">'+note('本地演示版。数据仅存于当前浏览器和打开地址，移动文件或更换浏览器前请备份。请勿录入真实客户、财务数据或服务密钥。')+
 statCards([['功能入口',222],['运单记录',rows(12).length],['客户资料',rows(141).length],['数据大小',Math.ceil(new Blob([saved]).size/1024)+' KB']])+
 sectionForm('备份与恢复','<div class="actions">'+B('backup','','下载备份','DatabaseBackup','primary')+B('restore','','恢复备份','Upload')+B('resetData','sample','恢复示例数据','RefreshCw')+B('resetData','empty','清空本地业务数据','Trash2','danger')+'</div>')+
 card('最近操作',miniTable(db.history.slice(0,25).map(r=>({操作:r.act,模块:detailOf(r.id)?.name,摘要:r.ref,时间:r.at})),arr('操作 模块 摘要 时间')),jump(175,'查看全部','','textlink'))+
 sectionForm('使用说明',jump(-4,'目录核对与修改意见','ListChecks','btn')+'<p>从左侧业务菜单打开具体功能，也可以按 Ctrl + F 搜索名称、编号或单号。点击星标可加入常用功能。右键页签可关闭其他页。</p><p>工作台的金额和线路均以本地样例为基础，地图为示意图，非实时定位。外部制单、承运商、报关、支付、消息及身份认证服务未接入。</p><p>图标使用 Lucide，地图轮廓数据来自 Natural Earth。版本 1.0 · 本地演示</p>')+'</div>'
}
function restoreBackup(){
 modal('恢复备份',note('仅选择本系统导出的 JSON 备份，恢复会覆盖当前本地数据。')+'<input type="file" name="file" accept=".json" required>',async(v,fd)=>{
 let newDb
 try{
 const data=JSON.parse(await fd.get('file').text(),(k,v)=>{if(['constructor','prototype','__proto__'].includes(k))throw Error();return v})
 if(data.version!==1||!Array.isArray(data.favs)||!data.favs.every(i=>Number.isInteger(i)&&meta[i])||!data.settings?.操作||!data.cols||!Number.isInteger(data.seq)||!Array.isArray(data.history)||!Array.isArray(data.read))throw Error()
 for(let i=1;i<=222;i++){
 if(!Array.isArray(data.rows[i])||!data.rows[i].every(o=>/^[a-z\d_-]+$/i.test(o._id)&&(!o._file||/^data:application\/octet-stream;base64,[a-z0-9+/=]*$/i.test(o._file))))throw Error()
 if(data.cols[i]&&(!Array.isArray(data.cols[i])||!data.cols[i].every(k=>meta[i].fields.includes(k))))throw Error()
 }
 newDb=data
 }catch{return fail('备份不完整或格式不正确')}
 replaceDb(newDb)
 },'确认覆盖','sm')
}
function replaceDb(next){
 const old=db;db=next;if(!write()){db=old;return false}
 states={};opened=[0];openPage(0);toast('本地数据已更新')
}
function clearQuery(){
 const s=state();Object.assign(s,{q:'',filter:{},status:'全部',from:'',to:'',pg:1,checked:new Set()})
}
function updatePick(){
 const s=state();$('#picked').textContent='已选 '+s.checked.size+' 条'
 const inputs=$$('input[name=pick]')
 for(let x of inputs){x.checked=s.checked.has(x.value);x.closest('tr').classList.toggle('picked',x.checked)}
 $('#checkAll').checked=inputs.length>0&&inputs.every(x=>x.checked)
 $('#checkAll').indeterminate=!$('#checkAll').checked&&inputs.some(x=>x.checked)
}
function doFav(id){
 const idx=db.favs.indexOf(id);if(idx>=0)db.favs.splice(idx,1);else db.favs.push(id)
 write();shell()
}
function newsView(k){
 let o=getRow(k,166);if(!o)return
 if(!db.read.includes(k))db.read.push(k);write();shell()
 modal(o.标题,'<p class="pre">'+h(o.内容)+'</p>',null,'','sm',o.类别+'　'+o.创建时间)
}
function closeTab(id){
 opened=opened.filter(i=>i!==id);delete states[id];if(id===current)openPage(opened.at(-1));else shell()
}

document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target,v=Object.fromEntries(new FormData(form))
 if(form.id==='filters'){
 const s=state();s.q=v.q||'';s.module=v.module||'';s.mark=v.mark||'';s.from=v.from||'';s.to=v.to||''
 if(form.querySelector('#moreFilters'))s.filter=Object.fromEntries(Object.entries(v).filter(([k,x])=>k.startsWith('f:')&&x).map(([k,x])=>[k.slice(2),x]))
 s.pg=1;s.checked.clear();render()
 }
 if(form.id==='workForm')workSubmit(v)
})
document.addEventListener('change',e=>{
 const el=e.target,s=state()
 if(el.name==='size'){s.size=+el.value;s.pg=1;render()}
 if(el.id==='checkAll'||el.name==='pick'){
 let list=el.id==='checkAll'?s.shown.map(o=>o._id):[el.value]
 for(let id of list)el.checked?s.checked.add(id):s.checked.delete(id)
 updatePick()
 }
 if(el.closest('#workForm')&&el.name==='产品'&&[2,6,10].includes(current)){
 let form=el.form.elements,n=products.indexOf(el.value)
 const prod=rows(197).find(p=>p.产品名称===el.value),rule=rows(179).find(o=>o.产品名称===el.value)
 if(prod){form.渠道.value=rule?.渠道||'';form.业务类型.value=prod.业务类型||'';form.材重系数.value=prod.材重系数||6000}
 if(n>=0){form.目的地.value=destinations[n];form.城市.value=cities[n]}
 }
})
document.addEventListener('input',e=>{
 if(!e.target.closest('#workForm')||!$('#weigh'))return
 let data=Object.fromEntries(new FormData(e.target.form)),w=calcWeight(data)
 $('#weigh').textContent='材积重 '+fmt(w.材积重)+' kg　　建议计费重 '+fmt(w.计费重)+' kg　　体积 '+w.方数+' m³'
})
document.addEventListener('contextmenu',e=>{
 let el=e.target.closest('.tab');if(!el)return;e.preventDefault()
 let id=+el.querySelector('button').dataset.v
 pop(button('closeOthers',id,'关闭其他页签')+button('closeAll','','关闭全部页签'),el)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if($('#popup').innerHTML)closePop()
  else if($('.modal'))closeModal()
  else hideMenu()
 }
 if(e.key==='Tab'&&$('.modal'))trapDialogTab(e)
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'&&!$('#dialogForm')){e.preventDefault();searchBox()}
 if(e.ctrlKey&&e.key==='Enter')e.target.closest('form')?.requestSubmit()
 if(['Enter',' '].includes(e.key)&&e.target.matches('.maplink')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
})
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-a]'),s=state(),id=current
 if(e.target.matches('.shade')){closeModal();return}
 if(!e.target.closest('#popup')&&!e.target.closest('[data-a=nav]'))closePop()
 if(!el)return
 let {a,v,x}=el.dataset,n=+v
 switch(a){
 case 'goto':return openPage(n,x)
 case 'collapse':
  if(innerWidth<=1080)document.body.classList.toggle('expanded')
  else collapsed=!collapsed
  shell()
  if(innerWidth<=690&&document.body.classList.contains('expanded'))$('.navrow')?.focus()
  else $('#top [data-a=collapse]').focus()
  return
 case 'looks':return appearanceMenu(el)
 case 'appearance':setAppearance(v,true);closePop();return $('#top [data-a=looks]').focus()
 case 'close':return closeTab(n)
 case 'closeAll':case 'closeOthers':{
  const target=a==='closeAll'?0:n
  for(const tab of opened)if(tab&&tab!==target)delete states[tab]
  opened=target?[0,target]:[0];closePop()
  return target===current?shell():openPage(target)
 }
 case 'nav':return fly===n?closePop():navMenu(n)
 case 'sub':return navMenu(0,n)
 case 'dismiss':return closePop()
 case 'favorites':return searchBox(true)
 case 'chooseFav':doFav(n);return $('#dialogForm [name=search]').oninput()
 case 'fav':{let z=flyZone,f=fly;doFav(n);if(f!==-1)navMenu(f,z);else el.classList.toggle('starred',db.favs.includes(n));return toast(db.favs.includes(n)?'已加入常用功能':'已取消收藏')}
 case 'search':return searchBox()
 case 'notice':return pop('<h3>消息中心</h3>'+rows(166).slice(0,6).map(o=>button('news',o._id,h(o.标题)+(db.read.includes(o._id)?'':'　· 未读'),'Bell')).join('')+jump(166,'查看全部','ChevronRight'),el)
 case 'user':return pop(jump(-4,'目录核对','ListChecks')+jump(-2,'本地数据管理','Database')+jump(221,'系统设置','Settings')+jump(175,'操作日志','History'),el)
 case 'full':return (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>toast('当前浏览器未允许全屏'))
 case 'cancel':return closeModal()
 case 'guide':return annotate(n)
 case 'reviewExport':return exportRows(reviewRows(),reviewKeys,'功能核对与修改意见')
 case 'route':case 'latest':
  s[a]=v;render()
  return document.querySelector('[data-a="'+a+'"].on')?.focus({preventScroll:true})
 case 'roadList':case 'city':return openPage(12,'在途',{filter:{...(a==='city'?{目的地:destinations[n]}:{}),...(s.route&&s.route!=='全部'?{业务类型:s.route}:{})}})
 case 'order':return details(getRow(v,12),12)
 case 'lookup':return details(getWay(v),12)
 case 'news':return newsView(v)
 case 'section':s.section=v;return render()
 case 'status':s.status=v;s.pg=1;s.checked.clear();return render()
 case 'expand':
  s.expand=!s.expand
  $('#moreFilters').hidden=!s.expand
  el.setAttribute('aria-expanded',s.expand)
  el.classList.toggle('tint',s.expand)
  return
 case 'reset':s.module='';s.mark='';clearQuery();s.expand=false;s.sort='';return render()
 case 'sort':s.dir=s.sort===v?-s.dir:1;s.sort=v;return render()
 case 'page':s.pg=n;return render()
 case 'chooseAll':s.checked=s.checked.size===s.match.length?new Set():new Set(s.match.map(o=>o._id));return updatePick()
 case 'tool':return tool(v)
 case 'more':return showMore(el)
 case 'columns':return showCols()
 case 'allcols':case 'nocols':return $$('#dialogForm input[type=checkbox]').forEach(i=>i.checked=a==='allcols')
 case 'refresh':render();return toast('已刷新')
 case 'detail':return details(getRow(v))
 case 'edit':return editRecord(+x||id,getRow(v,+x||id))
 case 'attachment':{let o=getRow(v,+x);return download(o.文件名||o.模板名,o._file)}
 case 'scanWay':return openPage(+x===43?36:1,'收货入库',{way:v})
 case 'track':return openPage(+x===43?46:19,'手动',{way:v})
 case 'ticket':return openPage(167,'全部',{q:v})
 case 'cost':return openPage(80,'全部',{q:v})
 case 'print':return printRows([getWay(v,+x)])
 case 'reply':return reply(getRow(v,167))
 case 'clear':s.draft=null;s.way='';return render()
 case 'config':return setupItem(v,x)
 case 'fillWay':{let o=getWay($('#workForm [name=运单号]').value.trim());if(!o)return fail('未找到该运单');s.way=o.运单号;s.draft={...o};return render()}
 case 'appendWay':{let t=$('#workForm [name=单号列表]');t.value=unique([...splitNos(t.value),v]).join('\n');t.focus();return}
 case 'external':return external(v)
 case 'importWay':return importFile(12,'导入运单')
 case 'trackImport':return importFile(id,'导入轨迹')
 case 'printCSV':{let list=findWays(Object.fromEntries(new FormData($('#workForm'))));if(list)return exportRows(list,meta[groupOf(id)].fields,'打印明细');return}
 case 'backup':return downloadText('JY-本地备份-'+today()+'.json',JSON.stringify(db),'application/json')
 case 'restore':return restoreBackup()
 case 'resetData':return confirmIt(v==='empty'?'清空本地业务数据':'恢复示例数据','将覆盖当前本地记录和设置。建议先下载备份，确认继续？',()=>replaceDb(seed(v==='empty')),'确认覆盖')
 }
})
openPage(0)
if(!storageOK)toast('无法读取本地存储，请备份后再关闭页面。')

