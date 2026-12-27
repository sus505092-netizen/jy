const editableKeys=id=>unique([...meta[id].fields,'备注']).filter(k=>!operational.includes(k)&&!arr('状态 审核状态 账单号 运单号 原币金额 计费重').includes(k))
const splitNos=s=>unique(String(s||'').trim().split(/[\n,，;；\s]+/))
const external=name=>modal(name,note('此操作需要接入第三方服务或服务端。当前为本地演示版，未向外部发送数据。'),null,'','sm')
function findWays(v,id=groupOf(current),allowMissing=false){
 const nos=splitNos(v.单号列表||v.单号),key=v.单号类型,all=nos.map(t=>key&&key!=='自动识别'?rows(id).find(o=>o[key]===t):getWay(t,id))
 if(!nos.length)return fail('请输入单号')
 if(!allowMissing&&all.some(o=>!o))return fail('未找到单号 '+nos.filter((n,i)=>!all[i]).join('，').slice(0,100))
 return unique(all.filter(Boolean))
}
function calcWeight(v){
 let w=+(v.实重||v.重量)||0,c=+v['长(cm)']*+v['宽(cm)']*+v['高(cm)']||0,vol=round(c/(+v.材重系数||6000))
 return {实重:w,方数:Math.round(c/1000)/1000,材积重:vol,计费重:Math.max(Math.ceil(Math.max(w,vol)),+v.计费重||0)}
}
function checkPrice(i,v,base=69){
 const who=['客户','尾程供应商','业务员'][i],user=v[who]||v.供应商||'',dt=v.报价日期||today()
 const list=rows(base+i).filter(q=>q.状态==='生效中'&&(!q.生效时间||q.生效时间<=dt)&&(!q.失效时间||q.失效时间>=dt)&&q.目的地===v.目的地&&(!user||!q[who]||q[who]==='通用'||q[who]===user)&&(!v.货物类型||!q.货物类型||q.货物类型===v.货物类型)&&(i===1?!v.渠道||v.渠道===q.渠道名称:!v.产品||v.产品===q.产品名称))
 const weight=calcWeight(v).计费重
 return list.map(q=>{let base=+q.首重价格+Math.ceil(Math.max(0,weight-q.首重))*q.续重单价,oil=q.加收燃油==='是'?round(base*(+q.燃油比例||0)/100):0
 return {报价代码:q.报价代码,产品或渠道:i===1?q.渠道名称:q.产品名称,适用对象:q[who]||'通用',计费重:weight,首重价格:q.首重价格,续重单价:q.续重单价,燃油费:oil,附加费:+q.附加费||0,合计:round(base+oil+(+q.附加费||0)),币别:q.币别}}).sort((a,b)=>a.合计-b.合计)
}
function initFee(r){
 const total=round(+r.原币金额||0)
 Object.assign(r,{原币金额:total,未核销原币金额:total,已核销原币金额:0,维护本币金额:round(total*(+r.维护汇率||1)),是否核查:'否',是否结转:'否',归属时间:r.归属时间||time()})
 return r
}
function registerExtra(r){
 const id=80+Math.max(meta[21].status.indexOf(r.费用类别),0)
 if(r.运单号&&r.金额)insert(id,initFee({...r,原币金额:r.金额,状态:meta[id].status[0],_extra:r._id}))
}
function rateOrder(o,force=false,which=[80,81,82]){
 let n=0
 if(!o.计费重)return n
 for(let id of which){
 const q=checkPrice(id-80,o)[0],exists=rows(id).find(f=>f.运单号===o.运单号&&f.科目==='运费')
 if(!q||exists&&(!force||exists._bill||exists.已核销原币金额||exists.是否结转==='是'))continue
 let fee=initFee({运单号:o.运单号,客户单号:o.客户单号,转单号:o.转单号,结算对象:id===81?q.适用对象:o.客户名称,科目:'运费',原币金额:q.合计,币别:q.币别,状态:meta[id].status[0],维护汇率:1,价格编号:q.报价代码,公式:'首重 + 续重 × 单价 + 燃油费 + 附加费'})
 if(exists)Object.assign(exists,fee);else insert(id,fee)
 n++
 }
 return n
}
function confirmWeight(o){
 o.收货状态='已确认';o.状态='待出库';o.审单状态=db.settings.操作.审单?'待审核':'通过';o.实收计费重=o.计费重
 eventFor(o,'重量已确认',o.收货仓库);rateOrder(o)
}
function receive(o,v,zone=12){
 o.收货时间=time();o.收货仓库=v.仓库||v.收货仓库||o.收货仓库;o.收货批次号=v.批次号||'IN'+today().replaceAll('-','')
 if(zone===12&&!rows(5).find(t=>t.批次号===o.收货批次号))insert(5,{批次号:o.收货批次号,批次类型:'收货批次',所属仓库:o.收货仓库})
 eventFor(o,'收货入库',o.收货仓库)
 if(zone===12&&db.settings.操作.收货确认){o.状态='待确认';o.收货状态='待确认'}
 else if(zone===12)confirmWeight(o)
 else o.状态='待出库'
}
function scanLog(o,v,label,zone=12){
 insert(zone===12?3:37,{场景:label,扫描单号类型:'运单号',扫描单号:o.运单号,客户单号:o.客户单号,转单号:o.转单号,仓库:v.仓库||o.收货仓库,操作人:USER,操作时间:time(),上传时间:time(),分拣码:v.分拣码,详情:v.备注||o.状态})
}
function newWay(v,rec=false){
 if(!v.客户&&!v.无主)return fail('请输入客户，或选择无主入库')
 if(v.客户单号&&getWay(v.客户单号))return fail('客户单号已存在')
 if(rec&&!(+v.实重>0))return fail('收货实重须大于零')
 if(v.无主)return insert(22,{...v,编号:newNo('UN'),状态:'待认领',仓库:v.收货仓库,产品名称:v.产品})
 const idx=products.indexOf(v.产品),link=rows(179).find(l=>l.产品名称===v.产品)
 const o=insert(12,{...v,...calcWeight(v),客户名称:v.客户,客户代码:rows(141).find(c=>c.客户简称===v.客户)?.代码,运单号:newNo('JY'),下单时间:time(),渠道:v.渠道||link?.渠道||channels[idx],城市:v.城市||cities[destinations.indexOf(v.目的地)],业务类型:v.业务类型||modes[idx]||'空运',起运地:'深圳',状态:'下单',是否扣件:'否',查货状态:v.查货完成?'完成':'未查货'})
 delete o.打印;delete o.查货完成
 eventFor(o,'已下单')
 if(rec){receive(o,v);scanLog(o,v,'收货入库')}
 return o
}
function addTrack(o,v){
 let t=v.轨迹状态,at=v.发生时间||time(),label=t+(v.轨迹描述?' · '+v.轨迹描述:'')
 eventFor(o,label,v.位置||o.城市,at,v.是否公开)
 if(at!==o.轨迹时间)return
 if(t==='已签收'||t==='签收'){
 o.状态='已签收';o.签收时间=at
 if(db.settings.操作.签收后关闭工单)for(let r of rows(167).filter(t=>t.单据号===o.运单号))Object.assign(r,{状态:'已关闭',关闭人:USER,关闭时间:time()})
 }else if(['待签收','派送中'].includes(t))o.状态='待签收'
 else if(t==='已出库'){o.状态='已出库';o.发货时间=at}
 else if(t==='退货')returnWay(o,v)
}
function returnWay(o,v){
 o._prior=o.状态;Object.assign(o,{状态:'退货',退件进度:'待入库',退件原因:v.退件原因||'退货',退件备注:v.退件备注,退件码:newNo('RT')});eventFor(o,'退件登记',o.收货仓库)
}
function dispatchIssue(o){
 if(o.锁单==='是')return '运单已锁定'
 if(o.是否扣件==='是')return '需先取消扣件'
 if(!['待出库','预出库'].includes(o.状态))return '需为已收货确认的待出库或预出库运单'
 if(['待审核','不通过'].includes(o.审单状态))return '请先通过单证审核'
}
function dispatch(o){
 Object.assign(o,{状态:'已出库',发货时间:time(),发货批次号:o.发货批次号||'OUT'+today().replaceAll('-','')});eventFor(o,'已出库',o.收货仓库)
}
function scanWork(v){
 const id=current,s=state(),zone=groupOf(id),t=scanName(id).includes(s.section)?s.section:'收货入库',set=db.settings['扫描'+id+t]||{}
 const list=findWays(v,zone);if(!list)return
 if(set.必填重量==='是'&&!v.实重||set.必填尺寸==='是'&&(!v['长(cm)']||!v['宽(cm)']||!v['高(cm)']))return fail('请补充重量或尺寸')
 for(const o of list){
 if(o.锁单==='是')return fail('运单已锁定')
 if(t==='出库'&&dispatchIssue(o))return fail(o.运单号+' '+dispatchIssue(o))
 if(t==='收货入库'&&o.状态!=='下单'&&o.收货状态!=='已拒绝')return fail(o.运单号+' 不在待收货状态')
 if(t==='收货入库'&&!(v.实重||o.实重))return fail('请输入实重')
 if(set.允许重复扫描==='否'&&rows(id===1?3:37).some(x=>x.场景===t&&x.扫描单号===o.运单号))return fail('该场景不允许重复扫描')
 if(t==='打包/板'&&(o['包/板号']||rows(id===1?4:38).find(x=>x['包/板号']===v['包/板号']&&x.是否封包==='是')))return fail('运单已有包板或目标包板已封包')
 if(t==='绑单'&&!v.转单号)return fail('请填写转单号')
 }
 const pack=v['包/板号']||'PK'+(db.seq+1)
 for(let o of list){
 if(['收货入库','修改重量'].includes(t)){
 const update=Object.fromEntries(Object.entries(v).filter(([k,x])=>x!==''&&arr(dims).includes(k)))
 Object.assign(o,update,calcWeight({...o,...update,计费重:v.计费重||0}))
 if(t==='修改重量'&&o.收货状态==='已确认')rateOrder(o,true)
 }
 if(t==='收货入库')receive(o,v,zone)
 else if(t==='出库')dispatch(o)
 else if(t==='退返客户')returnWay(o,v)
 else if(t==='签收')addTrack(o,{轨迹状态:'已签收',位置:o.城市})
 else{
 if(t==='退件入库'){if(o.状态!=='退货')returnWay(o,v);o.退件进度='待处理'}
 if(t==='查货')o.查货状态='完成'
 if(t==='分拣')o.分拣码=v.分拣码
 if(t==='绑单')o.转单号=v.转单号
 if(t==='滞留')Object.assign(o,{滞留原因:v.滞留原因||'正常滞留',最新滞留扫描时间:time()})
 if(t==='扣件')hold(o,{扣件来源:'操作扣件',扣件内容:v.扣件内容})
 if(t==='装柜清点')Object.assign(o,{柜号:v.柜号||o.柜号,配柜状态:'已装柜'})
 if(t==='装舱清点')Object.assign(o,{订舱号:v.订舱号||o.订舱号,配舱状态:'已装舱'})
 if(t==='打包/板'){
 let pid=zone===12?4:38,b=rows(pid).find(x=>x['包/板号']===pack)
 if(!b){db.seq++;b=insert(pid,{'包/板号':pack,是否封包:'否',是否出库:'否',票数:0,件数:0,实重:0,所属仓库:v.仓库,'打包/板时间':time()})}
 b.票数++;b.件数+=+o.件数;b.实重=round(b.实重+ +o.实重);o['包/板号']=pack
 }
 eventFor(o,t,v.仓库)
 }
 scanLog(o,v,t,zone)
 }
 s.scan={仓库:v.仓库,批次号:v.批次号};s.way=''
 saveAct(t,list.length+' 票')
 if(t==='打印')printRows(list)
}

function workSubmit(raw){
 const v=clean(raw),s=state(),id=current,zone=groupOf(id)
 if([1,36].includes(id))return scanWork(v)
 if(id===221){
 let key=s.section||'基本';db.settings[key]=v;$$('#workForm [type=checkbox]').forEach(x=>v[x.name]=x.checked);return saveAct('保存系统设置',key)
 }
 if(id===2||id===10){
 const o=newWay(v,id===2);if(!o)return
 s.draft=null
 if(v.无主){saveAct('无主入库',o.编号);return openPage(22,'全部',{q:o.编号})}
 saveAct(id===2?'收货入库':'下单',o.运单号)
 if(v.打印)return printRows([o])
 details(o,12);return
 }
 if(id===6){
 let o=getWay(v.运单号)
 if(!o||o.锁单==='是'||!s.draft||s.way!==o.运单号)return fail('请先加载有效且未锁定的运单')
 delete v.运单号
 Object.assign(o,v,calcWeight(v),{客户名称:v.客户,制单状态:'已制单',制单时间:time(),制单总申报:v.申报价值||round(v.单价*v.申报数量)||0,审单状态:'待审核'})
 eventFor(o,'制单已保存',USER);s.way='';s.draft=null;return saveAct('制单',o.运单号)
 }
 if(id===49){let o=insert(51,{...v,委托单号:newNo('WT'),状态:'待受理'});saveAct('新建委托',o.委托单号);return openPage(51,'全部',{q:o.委托单号})}
 if(id===68){
 let n=['客户查价','供应商查价','销售查价'].indexOf(s.section)
 let r=checkPrice(Math.max(0,n),v)
 $('#result').innerHTML=card('查价结果',r.length?miniTable(r,Object.keys(r[0])):empty('无匹配的生效报价，请检查目的地、产品和报价日期'))
 return
 }
 let query=[20,47].includes(id),list=findWays(v,zone,query)
 if(!list)return
 if(query){
 let missing=splitNos(v.单号列表).filter(q=>!list.some(o=>[o.运单号,o.客户单号,o.转单号].includes(q)))
 $('#result').innerHTML=(missing.length?note('未找到 '+missing.join('，')):'')+list.map(o=>card(o.运单号+'　'+o.目的地,timeline(o),badge(o.状态))).join('<br>');return
 }
 if([8,39,55].includes(id))return printRows(list,v)
 if(list.some(o=>o.锁单==='是'))return fail('选中运单含锁单，请先解锁')
 if([19,46].includes(id)){
 if(Number.isNaN(Date.parse(v.发生时间)))return fail('请输入正确时间')
 list.forEach(o=>addTrack(o,v));return saveAct('添加轨迹',list.length+' 票')
 }
 let k=v.修改字段
 if(!editableKeys(zone).includes(k))return fail('该字段不可修改')
 if(k==='客户单号'&&(list.length>1||rows(zone).some(t=>!list.includes(t)&&t.客户单号===v.修改值)))return fail('客户单号不能重复')
 if(numbers.includes(k)&&(!Number.isFinite(+v.修改值)||+v.修改值<=0||v.修改方式==='追加'))return fail('数量或重量须覆盖为正数')
 list.forEach(o=>{o[k]=v.修改方式==='追加'?(o[k]||'')+v.修改值:v.修改值;if(k==='客户名称')o.客户=o[k];o.修改时间=time()})
 saveAct('修改'+k,list.length+' 票')
}
function hold(o,v){
 Object.assign(o,{是否扣件:'是',扣件来源:v.扣件来源||'客服扣件',扣件内容:v.扣件内容||'',扣件人:USER,扣件时间:time()})
}
function batchApply(t,list,fn,ask=false){
 const apply=()=>{for(let o of list){fn(o);o.修改时间=time();o.修改人=USER}saveAct(t,list.length+' 条')}
 if(ask)confirmIt(t,'确认对选中的 '+list.length+' 条记录执行“'+t+'”？',apply)
 else apply()
}
function modify(t,list,keys,preset={},after=null,req=[]){
 simpleForm(t,keys,preset,req,v=>{
 if(!Object.values(v).some(x=>String(x)))return fail('请填写修改内容')
 batchApply(t,list,o=>{Object.assign(o,Object.fromEntries(Object.entries(v).filter(([k,x])=>x!=='')));if(after)after(o,v)})
 })
}
function moveOrder(t,list,id){
 let o=list[0],zone=groupOf(id)
 if(t==='登记工单')return editRecord(167,null,{客户:o.客户名称||o.客户,单据号:o.运单号,单据类型:'运单',跟进人:o.业务员},t)
 if(t==='单票议价')return editRecord(135,null,{运单号:o.运单号,客户名称:o.客户名称,客户单号:o.客户单号,产品名称:o.产品},t)
 if(t==='添加轨迹'&&orderPages.includes(id))return openPage(zone===43?46:19,'手动',{way:list.map(o=>o.运单号).join('\n')})
 if(t==='扣件日志'||t==='滞留日志')return details(o,id)
 if(t==='锁单'||t==='解锁')return batchApply(t,list,o=>o.锁单=t==='锁单'?'是':'否',true)
 if(list.some(o=>o.锁单==='是'))return fail('选中运单已锁定，请先解锁')
 if(t==='批量审核')return modal(t,fg('审核意见')+sel('结果',['通过','不通过']),v=>batchApply(t,list,o=>{o.审单次数=(+o.审单次数||0)+1;o.审单状态=v.结果;o.审核意见=v.审核意见;eventFor(o,'单证审核'+v.结果,USER)}))
 if(t==='重量确认'){
 if(list.some(o=>o.收货状态==='已确认'||!o.实重))return fail('请勾选有实重且尚未确认的运单')
 return batchApply(t,list,confirmWeight,true)
 }
 if(t==='拒绝')return modify(t,list,'收货确认拒绝原因',{},o=>{o.收货状态='已拒绝';o.状态='下单';eventFor(o,'收货确认已拒绝',USER)},['收货确认拒绝原因'])
 if(t==='扣件')return modify(t,list,'扣件来源 扣件内容',{扣件来源:'客服扣件'},(o,v)=>{hold(o,v);eventFor(o,'扣件 · '+v.扣件内容,USER)},['扣件内容'])
 if(t==='退件登记')return modify(t,list,'退件原因 退件备注',{},returnWay,['退件原因'])
 if(t==='退件处理')return modify(t,list,'处理方式 退货方式 退件备注',{},o=>{o.退件进度='已处理';o.处理时间=time();eventFor(o,'退件已处理',USER)})
 if(t==='出库'||t==='预出库'){
 let bad=list.find(dispatchIssue);if(bad)return fail(bad.运单号+' '+dispatchIssue(bad))
 return batchApply(t,list,t==='出库'?dispatch:o=>o.状态='预出库',true)
 }
 if(t==='拆单'){
 if(list.length>1||o.件数<2||o.发货时间||rows(80).some(f=>f.运单号===o.运单号))return fail('请选择一票未计费、未发货且至少两件的运单')
 return simpleForm('拆单','件数 客户单号',{件数:1},['件数'],v=>{
 if(v.件数>=o.件数||v.客户单号&&getWay(v.客户单号))return fail('请检查件数和客户单号')
 let w=round(o.实重*v.件数/o.件数),r=insert(id,{...o,...v,运单号:newNo('JY'),实重:w,计费重:Math.ceil(w),_events:[]});o.实重=round(o.实重-w);o.计费重=Math.ceil(o.实重);o.件数-=v.件数;eventFor(r,'拆自 '+o.运单号);saveAct(t,r.运单号)
 })
 }
 if(t==='合单'){
 if(list.length<2||list.some(a=>a.客户名称!==o.客户名称||a.目的地!==o.目的地||a.状态!=='下单'))return fail('请选择两票以上同客户同目的地的下单状态运单')
 return confirmIt('合单','将合入 '+o.运单号+'，其余原单会从本地运单列表中移除。',()=>{o.件数=sum(list,'件数');o.实重=round(sum(list,'实重'));o.计费重=Math.ceil(o.实重);eventFor(o,'合并 '+list.slice(1).map(w=>w.运单号).join('、'));db.rows[id]=rows(id).filter(x=>x===o||!list.includes(x));saveAct(t,o.运单号)})
 }
 if(t==='渠道路由')return modify(t,list,'渠道',{渠道:rows(179).find(c=>c.产品名称===o.产品)?.渠道||o.渠道},null,['渠道'])
 if(t==='集报')return batchApply(t,[list],a=>{const n=newNo('JB');insert(65,{集报单号:n,票数:a.length,总件数:sum(a,'件数'),收件人目的地代码:o.目的地代码});a.forEach(b=>b.集报单号=n)},true)
 const ops={'发票确认':o=>o.发票状态='已确认','发票状态回退':o=>o.发票状态='未确认','取消扣件':o=>{o.是否扣件='否';eventFor(o,t,USER)},'取消转单':o=>o.转单号='','取消预出库':o=>{if(o.状态==='预出库')o.状态='待出库'},'撤销退件':o=>{o.状态=o._prior||'待出库';o.退件进度='';eventFor(o,t,USER)},'删除轨迹':o=>{o._events=[];o.最新轨迹=o.轨迹时间=''},'生成批次号':o=>o.发货批次号=newNo('OUT'),'重刷重量':o=>Object.assign(o,calcWeight({...o,计费重:0})),'供应商交货确认':o=>o.交货状态='已确认','确认取消':o=>o.状态='已取消'}
 if(ops[t])return batchApply(t,list,ops[t],true)
 return null
}

const billIds=[95,99]
function createBill(list,id){
 if(!list.length)return fail('请勾选未出账的费用')
 if(list.some(f=>f._bill||f.已核销原币金额||f.原币金额<=0))return fail('请仅勾选未出账、未核销的正数费用')
 let groups=new Map()
 for(let f of list){const k=JSON.stringify([f.结算对象,f.币别]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f)}
 const dest=isPay(id)?99:95
 confirmIt('制作账单','将按结算对象和币别生成 '+groups.size+' 张本地账单。',()=>{
 for(let g of groups.values()){
 let total=round(sum(g,'原币金额')),no=newNo(prefixes[dest])
 insert(dest,{账单号:no,结算对象:g[0].结算对象,状态:'待核销',原币金额:total,币别:g[0].币别,本币金额:round(sum(g,'维护本币金额')),已核销原币金额:0,未核销原币金额:total,归属时间:time(),对账时间:time(),是否确认:'否',_lines:g.map(f=>({id,key:f._id,no:f.运单号||f.主提单号,amount:f.原币金额}))})
 g.forEach(f=>{f._bill=no;f.账单号=no;f.状态='待核销'})
 }
 saveAct('制作账单',groups.size+' 张');openPage(dest,'待核销')
 })
}
function linkCash(o,id){
 let pay=id===104,amt=pay?+o.申请金额:+o.登记金额
 if(o._cash)return
 let n=newNo('LS')
 let data={交易日期:today(),收支编号:n,交易号:o.交易号,结算对象:o.结算对象,关联单据号:o.收款单号||o.付款单号,类别:o.类别,币别:o.登记币别||o.申请币别,状态:'待核查',收入:pay?0:amt,支出:pay?amt:0,类型:pay?'付款':'收款',未抵扣金额:amt,已抵扣金额:0}
 insert(105,data);insert(108,{...data,流水号:n,户名:o.收款账户});o._cash=n;o.未核销金额=amt;o.已核销金额=0
 if(pay)Object.assign(o,{状态:'已支付',未支付金额:0,已支付金额:amt,支付时间:time()})
 else Object.assign(o,{状态:'已确认',到账金额:amt,到账时间:time()})
}
function changeAllocation(b,p,delta){
 let amount=round(b.已核销原币金额+delta)
 b.已核销原币金额=amount;b.未核销原币金额=round(b.原币金额-amount)
 b.状态=amount===0?'待核销':b.未核销原币金额===0?'全部核销':'部分核销'
 for(let line of b._lines||[]){
 let f=rows(line.id).find(o=>o._id===line.key);if(!f)continue
 f.已核销原币金额=round(Math.min(amount,line.amount));amount=round(amount-f.已核销原币金额);f.未核销原币金额=round(line.amount-f.已核销原币金额)
 f.状态=f.未核销原币金额?(f.已核销原币金额?'部分核销':'待核销'):'已核销';f.核销日期=f.已核销原币金额?today():''
 }
 if(!p)return
 p.未核销金额=round(p.未核销金额-delta);p.已核销金额=round(p.已核销金额+delta)
 let flow=rows(105).find(r=>r.收支编号===p._cash);if(flow){flow.未抵扣金额=p.未核销金额;flow.已抵扣金额=p.已核销金额}
}
function settle(b,id){
 if(!b||!b.未核销原币金额)return fail('请先制作有未核销余额的账单')
 const pay=id===99,pid=pay?104:103,log=pay?102:98,k=pay?'付款单号':'收款单号'
 const money=rows(pid).filter(o=>o.结算对象===b.结算对象&&(o.登记币别||o.申请币别)===b.币别&&o.未核销金额>0&&o._cash)
 if(!money.length)return modal('没有可核销的流水',note('请先为 '+b.结算对象+' 登记同币别的'+(pay?'付款并完成审核和付款登记。':'收款并在收款管理中确认。'))+jump(pid,'前往'+meta[pid].name,'ArrowRight','btn primary'),null,'','sm')
 modal('核销 · '+b.账单号,note(b.结算对象+'　未核销 '+b.币别+' '+fmt(b.未核销原币金额))+'<div class="fieldgrid"><label>'+k+sel(k,money.map(o=>o[k]))+'</label>'+field('核销金额',Math.min(b.未核销原币金额,money[0].未核销金额),true)+field('备注')+'</div>'+miniTable(money,[k,'结算对象','未核销金额']),v=>{
 const amt=round(+v.核销金额),p=money.find(o=>o[k]===v[k])
 if(!p||amt<=0||amt>Math.min(p.未核销金额,b.未核销原币金额))return fail('金额应在可核销余额以内')
 changeAllocation(b,p,amt)
 insert(log,{核销批号:newNo('HX'),核销模式:'手工核销',收付款单号:p[k],账单号:b.账单号,核销日期:today(),抵扣金额:amt,未使用金额:p.未核销金额,币别:b.币别,结算对象:b.结算对象,核销人:USER,备注:v.备注,_b:b._id,_p:p._id})
 saveAct('核销',b.账单号)
 },'确认核销')
}
function finance(t,list,id){
 let o=list[0]
 if(t==='制作账单'&&id===95)return openPage(80,'待对账')
 if(t==='制作账单')return createBill(list,id)
 if(t==='核销'){
 if(list.length!==1)return fail('每次请选择一张账单或一条已出账费用')
 let bid=isPay(id)||id===99?99:95
 return settle(billIds.includes(id)?o:rows(bid).find(b=>b.账单号===o._bill),bid)
 }
 if(['对冲核销','坏账核销'].includes(t))return balanceBills(t,list,id)
 if(t==='撤销核销'){
 if(o?._adjust&&list.length===1)return undoAdjust(o,id)
 if(list.length!==1)return fail('请选择一条核销记录')
 let b=getRow(o._b,id===98?95:99),p=getRow(o._p,id===98?103:104)
 if(!b||!p)return fail('未找到关联账单或流水')
 return confirmIt(t,'余额将恢复至对应账单和收付款记录。',()=>{changeAllocation(b,p,-o.抵扣金额);db.rows[id]=rows(id).filter(a=>a!==o);saveAct(t,o.核销批号)})
 }
 if(t==='撤销账单'){
 if(list.some(o=>o.已核销原币金额))return fail('请先撤销核销')
 return confirmIt(t,'费用将恢复为待对账。',()=>{for(let b of list)for(let l of b._lines||[]){let f=getRow(l.key,l.id);if(f){f.状态='待对账';delete f._bill;delete f.账单号}}db.rows[id]=rows(id).filter(r=>!list.includes(r));saveAct(t)})
 }
 if(['收款登记','付款申请','退款申请'].includes(t)){
 let pay=t!=='收款登记',amt=o.未核销原币金额||o.未核销金额
 return editRecord(pay?104:103,null,{结算对象:o.结算对象,[pay?'申请金额':'登记金额']:amt,[pay?'申请币别':'登记币别']:o.币别||o.登记币别||'CNY',类别:t},t)
 }
 if(t==='申请开票')return editRecord(111,null,{账单号:o.账单号,结算对象:o.结算对象,开票金额:o.原币金额},t)
 if(t==='账单确认')return batchApply(t,list,o=>o.是否确认='是',true)
 if(t==='重算'){
 if(id>82)return rateTail(list,id)
 let n=0;list.forEach(f=>{let w=getWay(f.运单号);if(w)n+=rateOrder(w,true,[id])})
 if(!n)return fail('无匹配的有效报价或费用已锁定')
 return saveAct(t,n+' 条')
 }
 if(t==='确认结转')return batchApply(t,list,o=>o.是否结转='是',true)
 if(['核查','核查流水','取消核查'].includes(t))return batchApply(t,list,r=>{r.是否核查=t==='取消核查'?'否':'是';if(isSell(id)||id===105)r.状态=t==='取消核查'?'待核查':'已核查'})
 if(id===103&&['确定','批量确认'].includes(t)||id===104&&t==='付款登记'){
 if(list.some(r=>r.状态!==(id===103?'待确认':'待支付')))return fail('请检查确认或审批状态')
 return batchApply(t,list,r=>linkCash(r,id),true)
 }
 if(id===103&&['撤销确认','撤销','驳回'].includes(t)){
 if(list.some(r=>r.已核销金额))return fail('请先撤销核销')
 return batchApply(t,list,r=>{if(r._cash){for(let n of [105,108])db.rows[n]=rows(n).filter(f=>f.收支编号!==r._cash);delete r._cash}r.状态=t==='撤销确认'?'待确认':'已驳回';r.到账金额=0},true)
 }
 if(t==='退费'){
 if(list.length!==1||o.退费状态==='已退费')return fail('请选择一条待退费运单')
 return simpleForm(t,'退费金额 退费规则 备注',{},['退费金额'],v=>{
 let w=getWay(o.运单号);if(!w||v.退费金额<=0)return fail('请检查单号和金额')
 w['退费'+id]='已退费';w['退费金额'+id]=v.退费金额;w.退费规则=v.退费规则
 insert(id-4,initFee({运单号:w.运单号,原币金额:-v.退费金额,状态:'待对账',结算对象:o.结算对象,科目:'退费',币别:'CNY'}));saveAct(t,w.运单号)
 })
 }
 if(t==='退款')return simpleForm('退回押金','退款金额 备注',{退款金额:o.未退金额},['退款金额'],v=>{if(v.退款金额<=0||v.退款金额>o.未退金额)return fail('超过未退金额');o.未退金额=round(o.未退金额-v.退款金额);o.已退金额=round(+o.金额-o.未退金额);o.退款状态=o.未退金额?'部分退款':'已退款';eventFor(o,'退款 '+v.退款金额,USER);saveAct(t,o.押金单号)})
 if(t==='退款明细'||t==='催收记录')return details(id===96?getWay(o.运单号):o,id===96?12:id)
 if(t==='客户催收')return simpleForm('登记催收记录','备注',{},['备注'],v=>batchApply(t,list,r=>{let w=getWay(r.运单号);w.催收次数=(+w.催收次数||0)+1;eventFor(w,'催收记录 · '+v.备注,USER,time(),'否')}))
 return null
}

const unavailable=t=>modal(t,note('此项保留了原操作入口，专用业务规则尚未实现。没有改动记录。')+(meta[current]?'<p>'+h(meta[current].tip)+'</p>':''),null,'','sm')
function reply(o){
 simpleForm('回复工单','最新回复 跟进人',{跟进人:o.跟进人||USER},['最新回复'],v=>{
 Object.assign(o,v,{首次跟进时间:o.首次跟进时间||time(),最新跟进时间:time(),状态:'跟进中',是否挂起:'否'});eventFor(o,v.最新回复,v.跟进人);saveAct('回复',o.工单号,167)
 })
}
function followup(t,list,id){
 const o=list[0]
 if(t==='转化'){
 if(list.some(r=>r.状态==='已转化'))return fail('请排除已转化线索')
 return batchApply(t,list,l=>{
 let c=rows(141).find(a=>a.客户简称===l.客户名称)||insert(141,{...defaults(141),代码:newNo('C'),客户简称:l.客户名称,客户全称:l.客户名称,业务员:l.业务员,联系人:l.联系人姓名,电话:l.联系人电话,开户日期:today()})
 l.客户代码=c.代码;l.状态='已转化';l.客户审核状态=c.审核状态},true)
 }
 if(t==='回复')return reply(o)
 if(t==='挂起'||t==='关闭')return batchApply(t,list,r=>{
 if(t==='关闭')Object.assign(r,{状态:'已关闭',关闭时间:time(),关闭人:USER,是否挂起:'否'})
 else r.是否挂起=r.是否挂起==='是'?'否':'是'
 eventFor(r,t==='挂起'&&r.是否挂起==='否'?'恢复':t,USER)
 },true)
 if(t==='拜访登记')return editRecord(id===144?145:140,null,{客户名称:o.客户简称,拜访时间:time()},t)
 if(t==='领取任务')return batchApply(t,list,r=>{const x=getRow(r._id,11);x.提货时间=time();x.状态='已提货'},true)
 if(t==='认领')return simpleForm(t,'客户',{},['客户'],v=>{let w=newWay({...o,...v,产品:o.产品名称,收货仓库:o.仓库},true);if(!w)return false;o.状态='已认领';o.运单号=w.运单号;saveAct(t,w.运单号)})
 if(t==='单号定位')return simpleForm(t,'单号',{},['单号'],v=>{let w=getWay(v.单号);if(!w?.柜号)return fail('单号未配柜');clearQuery();state().q=w.柜号;render()})
 if(t==='调度')return simpleForm('调度','司机 车牌号 运输方式 货好时间',{司机:o.司机,货好时间:o.货好时间,运输方式:'陆运'},['司机'],v=>batchApply(t,list,r=>{
 const no=newNo('DD');Object.assign(r,v,{状态:id===11?'待提货':'运输中',调度单号:no,调度开始时间:time()})
 insert(60,{...v,调度单号:no,业务系统:meta[id].mod,运输单号:getRef(r,id),状态:'待确认',客户:r.客户||r.客户名称,装货地址:r.提货地址,所属仓库:r.收货仓库,_src:id,_key:r._id})
 }))
 if(id===60&&['确定','完成','取消调度'].includes(t))return batchApply(t,list,r=>{
 r.状态=({'确定':'运输中',完成:'已完成',取消调度:'已取消'})[t]
 const from=r._src&&getRow(r._key,r._src);if(from&&r._src===11){from.状态=t==='完成'?'已完成':t==='确定'?'已提货':'待调度';from.调度结束时间=time()}
 },true)
 if(t==='配柜'||t==='配舱'){
 let sea=t==='配柜',key=sea?'柜号':'订舱号',target=sea?25:26
 if(id===target)return openPage(sea?23:24,'待'+t,{booking:o[key]})
 return simpleForm(t,[key],{[key]:state().booking||''},[key],v=>{
 let b=rows(target).find(r=>r[key]===v[key]);if(!b)return fail('请先订柜或订舱')
 if(list.some(r=>r[key]))return fail('已分配的运单请勿重复分配')
 if(+b.上限重量>0&&(+b.重量||0)+sum(list,'实重')>+b.上限重量)return fail('超出重量上限')
 batchApply(t,list,r=>{r[key]=b[key];r[t+'状态']='已'+t;r.已配件数=r.件数;b.票数=(+b.票数||0)+1;b.重量=round((+b.重量||0)+ +r.实重);b.方数=round((+b.方数||0)+(+r.方数||0));b.状态=sea?'待装柜':'待装舱'})
 })
 }
 if(id===51&&['订柜','订舱'].includes(t)){
 if(list.some(r=>r.状态!=='待受理'))return fail('请勾选待受理委托')
 return batchApply(t,list,r=>{const n=t==='订柜'?52:53;r.状态='已'+t;insert(n,{...r,客户名称:r.客户,主提单号:newNo(prefixes[n]),状态:'待入库',[t+'号']:newNo(t==='订柜'?'BK':'AB'),[t+'时间']:time()})},true)
 }
 if([52,53].includes(id)&&['入库','装柜','装舱','出港','到港','起飞','落地','清关','提货','完成','状态回退'].includes(t)){
 let flow=id===52?arr('入库 装柜 出港 到港 清关 提货 完成'):arr('入库 装舱 起飞 落地 清关 提货 完成')
 return batchApply(t,list,r=>{let a=meta[id].status;r.状态=a[t==='状态回退'?Math.max(0,a.indexOf(r.状态)-1):flow.indexOf(t)+1];eventFor(r,t,USER)},true)
 }
 if(t==='入库记录')return openPage(171,'全部',{q:o.物料编号})
 if(id===170&&['入库','销毁'].includes(t))return simpleForm(t,'数量 备注',{},['数量'],v=>{
 if(v.数量<=0||t==='销毁'&&v.数量>o.剩余数量)return fail('请检查数量')
 if(t==='入库')insert(171,{...v,物料编号:o.物料编号,状态:'待确认',入库时间:time(),入库人:USER})
 else{o.销毁数量=(+o.销毁数量||0)+v.数量;o.剩余数量-=v.数量}
 saveAct(t,o.物料编号)
 })
 if(id===171&&t==='确认'){
 if(list.some(r=>r.状态==='已确认'||!rows(170).some(x=>x.物料编号===r.物料编号)))return fail('请检查物料编号和状态')
 return batchApply(t,list,r=>{let item=rows(170).find(x=>x.物料编号===r.物料编号);r.状态='已确认';item.剩余数量=(+item.剩余数量||0)+ +r.数量;item.入库数量=(+item.入库数量||0)+ +r.数量})
 }
 if(t==='封包'||t==='解包')return batchApply(t,list,r=>{r.是否封包=t==='封包'?'是':'否';r.封包时间=t==='封包'?time():''},true)
 if(id===4&&t==='出库'){
 const linked=rows(12).filter(w=>list.some(r=>r['包/板号']===w['包/板号']))
 if(linked.some(dispatchIssue)||list.some(r=>r.是否封包!=='是'))return fail('请先封包并检查包内运单状态')
 return batchApply(t,list,r=>{r.是否出库='是';linked.filter(w=>w['包/板号']===r['包/板号']).forEach(dispatch)},true)
 }
 if(t==='启用'||t==='禁用')return batchApply(t,list,r=>{if(meta[id].fields.includes('是否启用'))r.是否启用=t==='启用'?'是':'否';else if(meta[id].fields.includes('启用状态'))r.启用状态=t;else r.状态=t})
 if(t==='审核'||t==='复核'||t==='取消审核'||t==='撤销审核'||t==='取消复核'){
 if(id===104&&list.some(r=>r.状态!=='待审核'))return fail('请仅选择待审核付款申请')
 return batchApply(t,list,r=>{
 const cancel=t.startsWith('撤销')||t.startsWith('取消')
 r.审核状态=cancel?'未审核':'已审核';r.审核人=cancel?'':USER;r.审核时间=cancel?'':time()
 if(quotes.includes(id)){r.状态=cancel?'待审核':r.生效时间>today()?'将生效':'生效中';r.复核人=r.审核人;r.复核时间=r.审核时间}
 if(id===104)r.状态='待支付'
 },true)
 }
 const next={取消:'已取消',取消委托:'已取消',拖柜:'待装柜',关柜:'待出港',关舱:'待起飞',到仓:id===41?'待拆柜':'已完成',拆柜:'已拆柜',还柜:'已还柜',废弃:'已废弃',撤销申请开票:'已撤销'}
 if(next[t])return batchApply(t,list,r=>{r.状态=next[t];r[t+'时间']=time()},true)
 const modifyFields={修改角色:'角色',修改备注:'备注',更新跟进人:'跟进人',变更结算周期:'结算周期',变更业务员:'业务员',变更信用额度:'信用额度',分配:id===60?'司机 车牌号':'业务员',标记:'状态 备注',移交:'跟进业务员',批量地址纠正:'城市 邮编 收件地址',修改轨迹API:'轨迹API',设置制单api:'制单API',设置轨迹api:'轨迹API配置',复核登记:'复核人 备注',关联账单:'账单号',添加轨迹:'位置 最新轨迹',保单登记:'保单号 被保险人',维护助手:'生效时间 失效时间 燃油比例 附加费',字段映射:'字段 映射字段',轨迹规则:'说明',机器人群设定:'群名称',设置权限:'角色',下单配置:'说明',客户制单配置:'说明',客户端配置:'说明',工单类别:'主类 二级类别'}
 if(modifyFields[t])return modify(t,list,modifyFields[t],{},r=>{if(t==='分配')r[id===143?'跟进状态':'状态']=id===60?'待确认':'待跟进';if(t==='添加轨迹')eventFor(r,r.最新轨迹,r.位置)})
 return null
}

function tool(t){
 closePop()
 const id=current,m=meta[id],list=selected(),o=list[0]
 if(t.startsWith('导出'))return exportRows(list.length?list:state().match,t==='导出报价表'?m.fields:colList(id),m.name)
 if(t==='打印'&&!list.length&&orderPages.includes(id))return openPage(id===12?8:39,'标签')
 if(t.startsWith('导入'))return importFile(t==='导入客户员工'?163:t==='导入对账单'?100:id,t)
 if(['上传文件','批量上传','上传模板'].includes(t))return fileModal(id,t)
 if(t==='下单'&&id===12)return openPage(10,'单件录入')
 if(t==='下单'&&id===134)return openPage(10,'单件录入',{draft:{客户:o?.客户名称||'',目的地:o?.目的地||'',件数:o?.件数||1,实重:o?.重量||''}})
 if(t==='新建委托')return openPage(49)
 if(t==='客户检索')return openPage(141,'全部',{q:o?.客户名称||''})
 if(t==='制作账单'&&id===95)return openPage(80,'待对账')
 if(t==='单件录入')return openPage(10,'单件录入')
 if(t==='产品优选')return openPage(68)
 if(t==='立即锁账')return simpleForm('登记锁账月份','月份 单位',{月份:today().slice(0,7),单位:'JY'},['月份'],v=>{insert(114,{...v,动作:t,操作人:USER,操作时间:time()});saveAct(t,v.月份)},'记录',id,'本地版只登记日志，不执行跨模块锁账。')
 if(['新增','下单','新增规则','登记','登记费用','费用补录','收支登记','预收款登记','预付款申请','预开票','转账','分摊费用'].includes(t)||id===167&&t==='登记工单'||id!==51&&['订柜','订舱'].includes(t))return editRecord(id,null,{},t)
 if(/推送|抓取|获取轨迹|获取转单号|授权|FedEx|重置密码|刷新理赔|投保|理赔报案|通知客户|海外仓下单|^报关$|批量报关|撤单重报|同步申报|同步重量/.test(t)||t==='清关'&&id===63)return external(t)
 if(!list.length)return fail('请先勾选记录')
 if(t==='打印')return printRows(list)
 if(t==='下载')return o._file?download(o.文件名||o.模板名,o._file):exportRows(list,m.fields,m.name)
 if(t==='修改')return editRecord(id,o)
 if(t.includes('复制'))return editRecord(id,o,{},t,true)
 if(t==='删除'){
 if(list.some(r=>r._bill||r.已核销原币金额||r.锁单==='是'||r.已退金额||r.是否结转==='是'))return fail('部分记录已锁定或已结算')
 if(orderPages.includes(id)&&list.some(r=>[80,81,82].some(n=>rows(n).some(f=>f.运单号===r.运单号))))return fail('运单已产生费用，请先处理对应费用')
 return confirmIt(t,'删除选中的 '+list.length+' 条本地记录？此操作无法撤销。',()=>{db.rows[id]=rows(id).filter(r=>!list.includes(r));saveAct(t,list.length+' 条')},'确认删除')
 }
 if(t==='批量修改'){
 let keys=editableKeys(id).filter(k=>![idKey(id),'登记金额','申请金额','已核销金额','已支付金额','币别','结算对象'].includes(k))
 return modal(t,field('字段',keys[0],true,id,{opts:keys,fixed:true})+field('新值','',true),v=>batchApply(t,list,r=>r[v.字段]=v.新值))
 }
 let specialResult=auxAction(t,list,id);if(specialResult!==null)return specialResult
 if(orderRelated.includes(id)&&![84,85].includes(id)){let r=moveOrder(t,list,id);if(r!==null)return r}
 if(id>=80&&id<=118){let r=finance(t,list,id);if(r!==null)return r}
 const r=followup(t,list,id);if(r===null)return unavailable(t)
}

function rateTail(list,id){
 let n=0
 for(let r of list){
 if(r._bill||r.已核销原币金额||r.是否结转==='是')continue
 let w=getWay(r.运单号,54);if(!w)continue
 let q=checkPrice(id-86,w,77)[0];if(!q)continue
 initFee(Object.assign(r,{原币金额:q.合计,价格编号:q.报价代码,币别:q.币别}));n++
 }
 if(!n)return fail('无匹配运单、有效报价，或费用已锁定')
 saveAct('重算',n+' 条')
}
function syncFee(list,id){
 const dest=isPay(id)?id-1:id+1,zone=id>=86?54:12
 let links=list.map(f=>{
 let o=getWay(f.运单号,zone),q=o&&checkPrice(isPay(dest)?1:0,o,zone===54?77:69)[0]
 if(!o||!q||rows(dest).some(r=>r.运单号===f.运单号&&r.科目===f.科目))return null
 return {运单号:o.运单号,客户单号:o.客户单号,转单号:o.转单号,科目:f.科目,结算对象:isPay(dest)?q.适用对象:o.客户名称,原币金额:q.合计,价格编号:q.报价代码,币别:q.币别,状态:'待对账'}
 }).filter(Boolean)
 if(!links.length)return fail('未找到匹配报价，或对应费用已存在')
 confirmIt('同步费用','根据另一方的本地报价生成 '+links.length+' 条费用，已有同科目费用不重复生成。',()=>{links.forEach(r=>insert(dest,initFee(r)));saveAct('同步费用',links.length+' 条')})
}
function commissionRows(){
 return rows(153).filter(r=>r.审核状态==='已审核').map(r=>{
 let month=today().slice(0,7),a=rows(12).filter(o=>o.业务员===r.业务员&&o.发货时间?.startsWith(month)),idx=new Set(a.map(o=>o.运单号))
 let f=rows(80).filter(o=>idx.has(o.运单号)),received=sum(f,'已核销原币金额'),total=sum(f,'原币金额'),pct=+r.提成比例||0
 let money=round(total*pct/100),earned=round(received*pct/100),paid=sum(rows(152).filter(o=>o.业务员===r.业务员&&o.统计月份===month),'实发提成')
 return {_id:r._id,业务员:r.业务员,发放月份:month,统计月份:month,计算提成:money,奖惩修正:0,修正后提成:money,回款率:ratio(received,total),可发提成:earned,历史已发提成:paid,未发提成:round(earned-paid),提成比例:pct}
 })
}
function auxAction(t,list,id){
 let o=list[0]
 if(t==='上传发票')return fileModal(111,t,o)
 if(t==='设置为公开')return batchApply(t,list,r=>r.是否公开='是',true)
 if(id===142&&t==='确定')return modify('客服配置',list,'微信客服 智能客服 人工客服',o)
 if(id===62&&t==='合单'){
 if(list.length<2||list.some(r=>r.状态!=='待报关'||r.客户名称!==o.客户名称))return fail('请勾选同一客户的多笔待报关单')
 return confirmIt(t,'将待报关单据合并到 '+o.报关订单号+'，保留业务单据号。',()=>{
 o.业务单据号=list.map(a=>a.业务单据号).join('、')
 for(let k of ['件数','重量','申报数量','申报价值'])o[k]=round(sum(list,k))
 db.rows[62]=rows(62).filter(r=>r===o||!list.includes(r));saveAct(t,o.报关订单号)
 })
 }
 if(id===114&&t==='解锁')return batchApply(t,list,r=>{r.动作=t;r.操作时间=time();r.操作人=USER},true)
 if([25,26].includes(id)&&t==='删除轨迹')return batchApply(t,list,r=>{r._events=[];r.最新轨迹=r.轨迹时间=''},true)
 if([52,53].includes(id)){
 if(['锁单','解锁'].includes(t))return batchApply(t,list,r=>r.锁单=t==='锁单'?'是':'否',true)
 if(list.some(r=>r.锁单==='是'))return fail('请先解锁提单')
 }
 if(t==='同步供应商费用'||t==='同步客户费用')return syncFee(list,id)
 if(id===144){
 if(t==='申请变更')return modify(t,list,'跟进业务员 移交原因',{},r=>r.跟进状态='变更待审核',['跟进业务员'])
 if(t==='释放'||t==='无效')return modify(t,list,t==='释放'?'释放原因':'无效原因',{},r=>{r.跟进状态=t==='释放'?'待分配':'无效';r.跟进业务员=''})
 if(t==='激活')return batchApply(t,list,r=>{r.跟进状态='已激活';r.走货状态='正常';r.沉睡客户激活时间=time()},true)
 }
 if(t==='确认发放'){
 if(list.some(r=>r.未发提成<=0))return fail('请选择有可发放提成的记录')
 return batchApply(t,list,r=>insert(152,{...r,实发提成:r.未发提成,发放人:USER,发放时间:time(),未发提成:0}),true)
 }
 if(t==='发放申请')return editRecord(172,null,{物料编号:o.物料编号,数量:1},t)
 if(id===172){
 if(list.length!==1)return fail('请选择一笔物料申请')
 let item=rows(170).find(r=>r.物料编号===o.物料编号),num=+o.数量
 if(!item||!(num>0))return fail('请检查物料编号和数量')
 if(t==='审批发放'){
 if(o.状态!=='待审批'||item.剩余数量<num)return fail('需为待审批且库存充足的申请')
 return batchApply(t,list,r=>{r.状态='待确认';r.审核人=r.发放人=USER;r.审核时间=r.发放时间=time();item.发放数量=(+item.发放数量||0)+num;item.剩余数量-=num;item.使用中数量=(+item.使用中数量||0)+num},true)
 }
 if(t==='确认领用'){
 if(o.状态!=='待确认')return fail('请选择待确认的申请')
 return batchApply(t,list,r=>{r.状态='已确认';r.确认时间=time()},true)
 }
 if(t==='退返'){
 if(o.状态!=='已确认'||o.退返时间)return fail('请选择已确认且尚未退返的记录')
 return batchApply(t,list,r=>{r.退返时间=time();r.备注='已退返 '+r.退返时间;item.剩余数量+=num;item.使用中数量-=num;item.返还数量=(+item.返还数量||0)+num},true)
 }
 }
 return null
}
function balanceBills(t,list,id){
 if(list.length!==1||list[0].未核销原币金额<=0)return fail('请选择一张有未核销余额的账单')
 const b=list[0],counter=id===95?99:95,offset=t==='对冲核销',other=rows(counter).filter(o=>o.结算对象===b.结算对象&&o.币别===b.币别&&o.未核销原币金额>0)
 if(offset&&!other.length)return modal(t,note('需要同一结算对象、同币别、有未核销余额的对方账单。当前没有匹配的 '+meta[counter].name+'。')+jump(counter,'查看'+meta[counter].name,'ReceiptText','btn'),null,'','sm')
 let max=Math.min(b.未核销原币金额,offset?other[0].未核销原币金额:Infinity)
 modal(t,note('本地试算。'+b.账单号+'　'+b.结算对象+'　未核销 '+b.币别+' '+fmt(b.未核销原币金额))+(offset?'<label>对方账单'+sel('对方账单',other.map(o=>o.账单号))+'</label><br>':'')+fg('核销金额 备注',{核销金额:max},['核销金额','备注'])+(offset?miniTable(other,['账单号','未核销原币金额']):''),raw=>{
 let v=clean(raw),n=round(v.核销金额),match=offset?other.find(o=>o.账单号===v.对方账单):null
 if(!v.备注||n<=0||n>b.未核销原币金额||offset&&(!match||n>match.未核销原币金额))return fail('请检查核销金额和备注')
 const batch=newNo('HX')
 function record(r,ref,log){
 changeAllocation(r,null,n)
 insert(log,{核销批号:batch,核销模式:t,账单号:r.账单号,核销日期:today(),抵扣金额:n,币别:r.币别,结算对象:r.结算对象,核销人:USER,备注:v.备注,对方账单:ref?.账单号,_b:r._id,_adjust:true})
 }
 record(b,match,id===95?98:102);if(match)record(match,b,id===95?102:98)
 saveAct(t,batch)
 },'确认试算')
}
function undoAdjust(o,id){
 const all=[98,102].flatMap(n=>rows(n).filter(r=>r.核销批号===o.核销批号).map(r=>[n,r,getRow(r._b,n===98?95:99)]))
 if(!all.length||all.some(([n,r,b])=>!b||b.已核销原币金额<r.抵扣金额))return fail('关联账单余额不一致')
 confirmIt('撤销核销','将恢复 '+all.length+' 张关联账单的未核销余额。',()=>{
 for(const [n,r,b] of all){changeAllocation(b,null,-r.抵扣金额);db.rows[n]=rows(n).filter(f=>f!==r)}
 saveAct('撤销核销',o.核销批号)
 })
}
