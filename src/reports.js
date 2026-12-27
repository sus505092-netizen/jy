const ratio=(n,d)=>d?round((+n||0)/d*100)+'%':'—'
function miniTable(list,keys){
 if(!list.length)return empty()
 return '<div class="scroll"><table><thead><tr>'+keys.map(k=>'<th>'+h(k)+'</th>').join('')+'</tr></thead><tbody>'+list.map(o=>'<tr>'+keys.map(k=>'<td>'+h(o[k]??'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function groupRows(list,k){
 const bins=new Map()
 for(let a of list){let key=typeof k==='function'?k(a):a[k];key=key||'未填写';if(!bins.has(key))bins.set(key,[]);bins.get(key).push(a)}
 return [...bins.entries()]
}
function balances(id){
 const credit=id===97
 return rows(credit?141:217).map(o=>{
 let name=credit?o.客户简称:o.供应商简称,ledger=rows(credit?80:81).filter(f=>f.结算对象===name),owed=sum(ledger,'未核销原币金额'),bal=round((+o.初始余额||0)-owed)
 return {...o,客户:name,供应商:name,客户代码:o.代码,余额:bal,预估余额:bal,余额RMB:bal,累计欠款:round(owed),未付款账单:rows(99).filter(f=>f.结算对象===name&&f.未核销原币金额).length}
 })
}
function customerReport(id){
 return rows(141).map(o=>{
 let data=rows(12).filter(r=>r.客户名称===o.客户简称&&r.发货时间),m=data.map(w=>[w.发货时间.slice(0,10),sum(rows(80).filter(f=>f.运单号===w.运单号),'原币金额')])
 const period=(start,end)=>round(m.reduce((a,[dt,n])=>a+(dt>=start&&dt<=end?n:0),0))
 let a=period(today(2),today(2)),b=period(today(1),today(1)),v={_id:o._id,客户名称:o.客户简称,客户代码:o.代码,业务员:o.业务员,开户时间:o.开户日期,前天发货金额:a,昨天发货金额:b,降量金额:a-b,降量百分比:ratio(a-b,a),最新走货时间:m.map(r=>r[0]).sort().at(-1),跟进状态:o.跟进状态}
 arr('本周 前一周 前两周 前三周 前四周 前五周').forEach((t,i)=>v[t+'发货金额']=period(today(i*7+6),today(i*7)))
 let d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1)
 v.上月发货金额=period(d.getFullYear()+'-'+pad(d.getMonth()+1)+'-01',d.getFullYear()+'-'+pad(d.getMonth()+1)+'-31');v.本月发货金额=period(today().slice(0,8)+'01',today());v.增量金额=v.本月发货金额-v.上月发货金额;v.增量百分比=ratio(v.增量金额,v.上月发货金额);v.变化金额=v.本周发货金额-v.前一周发货金额;v.变化百分比=ratio(v.变化金额,v.前一周发货金额)
 return v
 }).filter(v=>id===146?v.降量金额>0:id===147?v.变化金额<0:id===149?v.变化金额>0:id===150?v.增量金额>0:!v.最新走货时间||v.最新走货时间<today(7))
}
function inRange(o,id,key){
 const s=state(id),d=String(o[key]||'').slice(0,10)
 return (!s.from||d>=s.from)&&(!s.to||d<=s.to)
}
function aggregate(id){
 const key=reports[id],dt=id===27?'收货时间':id===28?'发货时间':id===119||id>=127&&id<=130?'归属时间':id===126?'核销日期':'创建时间'
 let data=id===67?rows(60):id===119||id===127||id===129?rows(80):id===128||id===130?rows(81):id===123?rows(95):id===124||id===125?rows(106):id===126?[...rows(98),...rows(102)]:id===155?rows(137):id===157?rows(141):rows(groupOf(id))
 data=data.filter(o=>inRange(o,id,dt)&&(![27,28].includes(id)||o[dt]))
 if(id===126)return data.map(o=>({...o,核销本币金额:o.抵扣金额,已用金额:o.抵扣金额}))
 const totals=sum(rows(80),'原币金额')
 const allFees=[80,81,82].map(i=>new Map(groupRows(rows(i),'运单号').map(([no,a])=>[no,sum(a,'原币金额')])))
 return groupRows(data,o=>key==='仓库'?o.收货仓库:id===123?o.结算对象:id===125?o.账户户名:o[key]).map(([name,g],i)=>{
 const count=f=>g.filter(f).length,add=k=>round(sum(g,k)),n=g.length,ck=count(o=>o.查货状态==='完成'),land=count(landed),back=count(o=>o.状态==='退货'),pass=count(o=>o.审单状态==='通过'),ok=count(o=>o.状态==='已转化')
 const [rev,cost,sales]=allFees.map(b=>round(g.reduce((a,r)=>a+(b.get(r.运单号)||0),0))),profit=round(rev-(id===122?sales:cost)),income=add('收'),out=add('支')
 let v={_id:'r'+id+'-'+i,[key]:name,票数:n,次数:n,笔数:n,合计:n,总客户数:n,客户数量:unique(g.map(o=>o.客户)).length,件数:add('件数'),实重:add('实重'),收货重量:add('实重'),重量:add('重量'),方数:add('方数'),材积重:add('材积重'),实收计费重:add('计费重'),应收计费重:add('计费重'),发货方数:add('方数'),发货材积:add('材积重'),查货票数:ck,查货率:ratio(ck,n),签收票数:land,签收率:ratio(land,n),退件票数:back,退件率:ratio(back,n),审单次数:add('审单次数')||pass,审单通过票数:pass,一次通过票数:count(o=>o.审单状态==='通过'&&o.审单次数<=1),审单通过率:ratio(pass,n),未完成数:count(o=>o.状态!=='已完成'),'包/板数':unique(g.map(o=>o['包/板号'])).length,应收合计:rev,客户合计:rev,应付合计:cost,供应商合计:cost,销售合计:sales,毛利:profit,毛利率:ratio(profit,rev),营业额:rev,营业额占比:ratio(rev,totals),收货重量占比:ratio(add('实重'),sum(data,'实重')),账单金额:add('原币金额'),回款金额:add('已核销原币金额'),未回款金额:add('未核销原币金额'),回款率:ratio(add('已核销原币金额'),add('原币金额')),收入:income,支出:out,小计:round(income-out),原币金额:add('原币金额'),金额:add('原币金额'),本币金额:add('维护本币金额'),已核销金额:add('已核销原币金额'),未核销金额:add('未核销原币金额'),已核查金额:sum(g.filter(f=>f.是否核查==='是'),'原币金额'),币别:unique(g.map(f=>f.币别)).join('/'),已转化数量:ok,线索转化率:ratio(ok,n),有效数量:count(o=>o.状态!=='无效'),吨量:round(add('实重')/1000),最新走货时间:g.map(o=>o.发货时间).filter(Boolean).sort().at(-1),期末余额:add('未核销原币金额')}
 v.未核查金额=round(v.金额-v.已核查金额)
 for(let s of meta[137].status)v[s+'数量']=count(o=>o.状态===s)
 let speed=g.filter(o=>o.发货时间&&o.签收时间).map(o=>Math.max(0,(Date.parse(o.签收时间)-Date.parse(o.发货时间))/86400000))
 if(speed.length){v.平均时效=round(speed.reduce((a,b)=>a+b,0)/speed.length)+' 天';for(let num of [3,5,7,10,15,30])v[num+'天内']=speed.filter(t=>t<=num).length}
 return v
 })
}
function statCards(pairs){
 return '<div class="stats">'+pairs.map(([k,v],i)=>'<div class="card '+tones[i%6]+'"><span>'+h(k)+'</span><strong>'+h(v)+'</strong></div>').join('')+'</div>'
}
function reportSummary(id,list){
 const metrics=meta[id].fields.filter(k=>list.some(o=>typeof o[k]==='number')&&!/率|平均/.test(k)).slice(0,3)
 return statCards([['分组数',list.length],...metrics.map(k=>[k,fmt(sum(list,k))])])
}
function plotOrders(data=rows(12)){
 const a=daily(data,'收货时间',7),b=daily(data,'发货时间',7),highest=Math.max(...a,...b,1)
 return card('近七日收发趋势','<div class="bars">'+a.map((v,i)=>'<div><div><b style="height:'+Math.round(v/highest*100)+'%"><span>'+v+'</span></b><b style="height:'+Math.round(b[i]/highest*100)+'%"><span>'+b[i]+'</span></b></div>'+today(6-i).slice(5)+'</div>').join('')+'</div>','<span class="legend">收货　发货</span>')
}
function capacity(data=rows(12)){
 const list=groupRows(data,'目的地').sort((a,b)=>b[1].length-a[1].length).slice(0,5)
 return card('目的地排行','<div class="rank">'+list.map(([k,g],i)=>'<div class="'+tones[i]+'"><i>'+(i+1)+'</i>'+h(k)+'<div><b style="width:'+g.length/list[0][1].length*100+'%"></b></div><span>'+g.length+' 票</span></div>').join('')+'</div>',jump(133,'查看分析',null,'textlink'))
}
function board(id){
 let s=state(),data=rows(12).filter(o=>inRange(o,id,'下单时间')&&(!s.q||[o.业务员,o.渠道,o.产品,o.业务类型,o.客户名称].some(k=>k?.includes(s.q)))),nos=new Set(data.map(o=>o.运单号)),income=sum(rows(80).filter(f=>nos.has(f.运单号)),'原币金额'),cost=sum(rows(81).filter(f=>nos.has(f.运单号)),'原币金额'),count=f=>data.filter(f).length
 let titleBar=id<0?'<div class="heading"><h1>收发统计</h1></div>':headBlock(meta[id],ib('full','','Maximize','全屏'))
 return '<div class="stack">'+titleBar+'<form id="filters" class="card filters">'+input('q',s.q,'输入业务员、渠道、产品或业务类型')+input('from',s.from,'','date')+' 至 '+input('to',s.to,'','date')+submitBtn('查询','Search')+B('reset','','重置')+'</form>'+
 statCards([[id===132?'发货客户':'全部运单',id===132?unique(data.filter(o=>o.发货时间).map(o=>o.客户)).length:data.length],['在仓',count(o=>o.收货时间&&!o.发货时间&&o.状态!=='退货')],['在途',count(live)],['已签收',count(landed)]])+
 statCards([['应收合计','¥ '+fmt(income)],['应付合计','¥ '+fmt(cost)],['毛利','¥ '+fmt(income-cost)],['毛利率',ratio(income-cost,income)]])+
 '<div class="duo">'+plotOrders(data)+capacity(data)+'</div>'+card(id===132?'业务员汇总':'业务汇总',miniTable(groupRows(data,id===132?'业务员':'业务类型').map(([k,g])=>({分组:k,票数:g.length,件数:sum(g,'件数'),实重:fmt(sum(g,'实重')),客户数:unique(g.map(o=>o.客户)).length,异常:g.filter(warn).length,退件:g.filter(o=>o.状态==='退货').length})),arr('分组 票数 件数 实重 客户数 异常 退件')))+'</div>'
}

const reviewKeys=arr('编号 模块 分组 功能 本地范围 核对状态 修改意见 页面说明 操作入口 主要字段')
const reviewMarks=arr('待核对 已核对 需调整 暂不需要')
function localScope(id){
 if(id===50||id===66)return '原目录开发中'
 if(id===222||id===176)return '目录及界面'
 if(id===169||id===189||id===221||id>=179)return '配置界面'
 if(reports[id]||[132,146,147,148,149,150,177,178].includes(id))return '部分统计'
 if([1,2,3,6,7,8,10,12,13,14,15,19,20,68,69,70,71,80,81,95,98,99,102,103,104,137,141,167].includes(id))return '本地流程'
 if([62,63,64,176].includes(id))return '本地登记'
 return '表单或列表'
}
function scopeNote(id){
 return ({原目录开发中:'保留参考页面的开发中提示。',目录及界面:'保留目录和页面，无真实登录日志或外部连接。',配置界面:'可检查配置项，未接入企业账号和服务端执行规则。',部分统计:'使用本地样例汇总。缺少数据或专用公式的列显示为横线。',本地流程:'支持本地操作和数据联动，计价、状态和审批按示例规则。',本地登记:'仅记录测试单据，无法向外部机构申报、投保或获得回执。',表单或列表:'可核对字段与操作入口，部分使用通用表单，专用业务规则仍需确认。'})[localScope(id)]
}
function reviewRows(){
 return meta.slice(1).map(m=>{
 let r=db.review?.[m.id]
 return {编号:String(m.id).padStart(3,'0'),模块:m.mod,分组:m.group,功能:m.name,本地范围:localScope(m.id),核对状态:r?.mark||'待核对',修改意见:r?.msg||'',页面说明:m.tip,操作入口:unique([...(reviewExtraActions[m.id]?arr(reviewExtraActions[m.id]):m.tools),...(m.tools.includes('更多操作')?moreOrder:[])]).join('、'),主要字段:(reviewExtraFields[m.id]?arr(reviewExtraFields[m.id]):m.fields).join('、')}
 })
}
function annotate(n){
 const m=meta[n],r=db.review?.[n]
 modal(String(n).padStart(3,'0')+'　'+m.name,'<p>'+h(m.tip)+'</p>'+note(scopeNote(n))+'<div class="stack"><label>核对状态 '+sel('mark',reviewMarks,r?.mark)+'</label><textarea name="msg" rows="5" placeholder="记录希望保留、改动或补充的内容">'+h(r?.msg)+'</textarea><div class="actions">'+(current===-4?jump(n,'打开功能','ArrowRight','btn'):jump(-4,'查看全部意见','ListChecks','btn'))+'</div></div>',v=>{
 db.review??={};db.review[n]={mark:v.mark,msg:v.msg.trim()}
 if(write())toast('核对意见已保存')
 if(current===-4){const pos=$('.tablewrap').scrollTop;render();$('.tablewrap').scrollTop=pos}
 },'保存意见','',paths(m))
}
function reviewCatalog(){
 const s=state(),all=reviewRows(),q=s.q.toLowerCase()
 const list=all.filter(r=>(!s.module||s.module==='全部模块'||r.模块===s.module)&&(!s.mark||s.mark==='全部状态'||r.核对状态===s.mark)&&(!q||[r.编号,r.模块,r.功能,r.分组,r.修改意见].join(' ').toLowerCase().includes(q)))
 const counter=reviewMarks.map(m=>[m,all.filter(o=>o.核对状态===m).length])
 return '<div class="listpage"><div class="heading"><div><h1>目录核对</h1><div class="path">与功能拆解表的 001 至 222 对应，点击功能名可打开页面。</div></div>'+B('reviewExport','','导出全部意见','Download','primary')+'</div>'+statCards(counter)+'<div class="card listcard"><form class="filters" id="filters"><div class="find">'+I('Search')+input('q',s.q,'查编号、功能或修改意见')+'</div>'+sel('module',['全部模块',...spaces.map(t=>t[2])],s.module)+sel('mark',['全部状态',...reviewMarks],s.mark)+submitBtn('查询','Search')+B('reset','','重置')+'</form><div class="tablewrap"><table class="data review"><thead><tr>'+reviewKeys.slice(0,7).map(t=>'<th>'+t+'</th>').join('')+'<th>操作</th></tr></thead><tbody>'+list.map(r=>'<tr><td>'+r.编号+'</td><td>'+r.模块+'</td><td>'+r.分组+'</td><td>'+jump(+r.编号,r.功能,null,'textlink')+'</td><td>'+r.本地范围+'</td><td>'+badge(r.核对状态)+'</td><td title="'+h(r.修改意见)+'">'+(h(r.修改意见)||'—')+'</td><td>'+button('guide',+r.编号,'填写意见','Pencil','textlink')+'</td></tr>').join('')+'</tbody></table>'+(!list.length?empty():'')+'</div><div class="pager">共 '+list.length+' 项。核对意见保存在当前浏览器，可导出 CSV。</div></div></div>'
}
