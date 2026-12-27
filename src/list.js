const groupOf=id=>id>=36&&id<=48?43:id>=54&&id<=59?54:12
const quotes=[69,70,71,77,78,79]
const stKey=id=>({7:'审单状态',14:'收货状态',15:'扣件来源',16:'滞留原因',17:'退件进度',18:'退件进度',21:'费用类别',23:'配柜状态',24:'配舱状态',45:'扣件来源',48:'退件进度',84:'退费状态',85:'退费状态',107:'审核状态',135:'审核状态',143:'跟进状态',144:'跟进状态',197:'启用状态',198:'启用状态',212:'类型'})[id]||'状态'
const orderRelated=[7,12,14,15,16,17,18,23,24,43,45,48,54,84,85]
const idKey=id=>meta[id].fields[0]
const getRef=(o,id=current)=>o?.[idKey(id)]||o?.运单号||o?.名称||o?._id||''
const oneway=(o,id)=>id===23?(o.配柜状态||'待配柜'):id===24?(o.配舱状态||'待配舱'):id===17?(o.退件进度==='已处理'?'已退件':'待退件'):id===16?(o.是否扣件==='是'?'扣件':o.滞留原因||'正常滞留'):o[stKey(id)]
function val(o,k,id=current){
 if(k==='状态'&&[14,17,18,48].includes(id))return oneway(o,id)
 if(k==='是否有工单')return rows(167).some(t=>t.单据号===o.运单号&&t.状态!=='已关闭')?'是':'否'
 if(k==='实收计费重'&&o[k]==null)return o.计费重
 if(k==='客户合计'&&o[k]==null)return sum(rows(80).filter(f=>f.运单号===o.运单号),'原币金额')
 if(k==='未配件数')return o.件数-(+o.已配件数||0)
 if(k==='重量占比')return ratio(o.重量,o.上限重量)
 if(k==='方数占比')return ratio(o.方数,o.上限方数)
 return o[k]
}
function source(id=current){
 const ord=rows(groupOf(id))
 if(reports[id])return aggregate(id)
 switch(id){
 case 7:return ord.filter(o=>o.审单状态)
 case 14:return ord.filter(o=>o.收货状态)
 case 15:case 45:return ord.filter(o=>o.是否扣件==='是')
 case 16:return ord.filter(o=>o.滞留原因||!o.发货时间&&o.收货时间&&!landed(o)&&o.状态!=='退货')
 case 17:case 18:case 48:return ord.filter(o=>o.状态==='退货')
 case 23:case 24:return ord.filter(o=>o.业务类型===(id===23?'海运':'空运')&&o.收货时间&&o.状态!=='退货')
 case 61:return rows(11).filter(o=>o.状态==='待提货').map(o=>({...o,提货单号:o.任务单号,客户名称:o.客户}))
 case 84:case 85:return ord.filter(o=>o.状态==='退货').map(o=>({...o,退费状态:o['退费'+id]||'待退费',退件状态:o.退件进度,结算对象:rows(id-4).find(f=>f.运单号===o.运单号)?.结算对象||o.客户,金额:o['退费金额'+id]}))
 case 96:return ord.map(o=>{let f=rows(80).filter(t=>t.运单号===o.运单号);return {...o,已收金额:sum(f,'已核销原币金额'),未收金额:sum(f,'未核销原币金额'),客户合计:sum(f,'原币金额')}}).filter(o=>o.未收金额>0)
 case 97:case 101:return balances(id)
 case 115:return [...rows(80),...rows(81)].filter(f=>f.是否结转!=='是')
 case 138:return rows(137).filter(o=>o.业务员)
 case 151:return commissionRows()
 case 143:case 144:return rows(141).filter(o=>o.走货状态==='沉睡'||o.跟进状态).map(o=>{o.客户代码=o.代码;return o})
 case 146:case 147:case 148:case 149:case 150:return customerReport(id)
 case 175:return db.history.map((e,i)=>({_id:'act'+i,业务单据号:e.ref,场景:e.act,来源:detailOf(e.id)?.name,业务信息:e.act+' '+e.ref,操作人:USER,操作时间:e.at}))
 case 182:return rows(198).map(c=>{let list=ord.filter(o=>o.渠道===c.名称);return {_id:c._id,渠道代码:c.代码,渠道名称:c.名称,统计周期:'全部',库内:list.filter(o=>!o.发货时间&&o.收货时间).length,发货:list.filter(o=>o.发货时间).length}})
 default:return rows(id)
 }
}
const warn=o=>o.是否扣件==='是'||o.状态==='异常'||o.审单状态==='不通过'||o.收货状态==='已拒绝'
function hasStatus(o,s,id){
 if(s==='全部')return true
 if(s==='在途')return live(o)
 if(s==='预警运单'||s==='确认预警')return warn(o)
 if(id===103&&/支付/.test(s))return o.类别===s
 return oneway(o,id)===s
}
function filtered(id=current,raw=source(id),skip=false){
 let s=state(id),q=s.q.toLowerCase().trim(),terms=q.split(/[\n,，;；]+/).filter(Boolean)
 let result=raw.filter(o=>{
 const dt=(o.归属时间||'').slice(0,10);if(fees.includes(id)&&(s.from&&dt<s.from||s.to&&dt>s.to))return false
 return (skip||hasStatus(o,s.status,id))&&(!terms.length||terms.some(q=>Object.entries(o).some(([k,v])=>!k.startsWith('_')&&String(v??'').toLowerCase().includes(q.trim()))))&&Object.entries(s.filter).every(([k,v])=>!v||String(val(o,k,id)??'').toLowerCase().includes(v.toLowerCase()))})
 if(!skip&&s.sort)result.sort((a,b)=>s.dir*String(val(a,s.sort,id)??'').localeCompare(String(val(b,s.sort,id)??''),'zh-CN',{numeric:true}))
 return result
}
const actPic={'新增':'Plus','下单':'PackagePlus','导出':'Download','导入':'Upload','编辑':'Pencil','修改':'Pencil','打印':'Printer','删除':'Trash2','复制':'Copy','复制运单':'Copy','添加轨迹':'MapPin','登记工单':'Headset','批量审核':'ClipboardCheck','更多操作':'ChevronDown','登记费用':'Plus','制作账单':'ReceiptText','重量确认':'Check','上传文件':'Upload','上传模板':'Upload'}
const toolBtn=(t,i=1)=>B('tool',t,t,actPic[t]||(!i?'Plus':''),!i?'primary':t==='删除'?'danger':'')
function toolbar(id){
 const m=meta[id],a=m.tools,st=state()
 const list=a.filter(t=>t!=='更多操作'),has=list.length>6||a.includes('更多操作')
 const canDate=reports[id]||fees.includes(id)
 return '<div class="toolbar">'+list.slice(0,6).map((t,i)=>toolBtn(t,i)).join('')+(has?B('more','','更多操作','ChevronDown'):'')+'<div class="spacer"></div>'+ib('columns','','Columns3','自定义列')+ib('refresh','','RefreshCw','刷新')+'</div>'+
 '<form class="filters" id="filters"><div class="find">'+I('Search')+input('q',st.q,'输入单号或关键词，多个用逗号分隔','text','aria-label="查询单号或关键词"')+'</div>'+
 (canDate?input('from',st.from||'','','date','aria-label="开始日期"')+' 至 '+input('to',st.to||'','','date','aria-label="结束日期"'):'')+
 '<button class="btn primary">查询</button>'+B('reset','','重置')+button('expand','','筛选'+(Object.keys(st.filter).length?' ('+Object.keys(st.filter).length+')':''),'ListFilter','btn'+(st.expand?' tint':''),'aria-controls="moreFilters" aria-expanded="'+!!st.expand+'"')+'<div id="moreFilters" class="fieldgrid wide" '+(st.expand?'':'hidden')+'>'+m.fields.map(f=>'<label>'+h(f)+input('f:'+f,st.filter[f],'包含…')).join('')+'</div></form>'
}
const colList=id=>db.cols[id]||unique(meta[id].fields)
const canEdit=id=>!reports[id]&&![3,7,9,14,15,16,17,18,23,24,37,40,45,48,61,84,85,95,96,97,98,99,101,102,105,108,114,115,138,143,144,146,147,148,149,150,151,152,175,176,182,209].includes(id)
function viewCell(o,f,id,first){
 const v=val(o,f,id)
 if(v==null||v==='')return '—'
 if(/状态$|进度$|紧急程度/.test(f))return badge(v)
 if(first)return button('detail',o._id,h(v),'','textlink')
 if(f==='运单号'&&getWay(v))return button('lookup',v,h(v),'','textlink')
 return h(typeof v==='number'&&!/代码|号码/.test(f)?fmt(v):v)
}
function listPage(id){
 const m=meta[id],st=state(),raw=source(id),filteredRaw=filtered(id,raw,true),list=filtered(id,raw)
 const num=Math.max(1,Math.ceil(list.length/st.size)),fields=colList(id),n=list.length
 st.pg=Math.max(1,Math.min(st.pg,num));const l=(st.pg-1)*st.size,pg=list.slice(l,l+st.size)
 st.shown=pg;st.match=list
 const isRep=reports[id],tabs=m.status.length?'<div class="subtabs">'+unique(['全部',...m.status,...(id===12?['在途']:[])]).map(t=>button('status',t,h(t)+' <small>'+filteredRaw.filter(o=>hasStatus(o,t,id)).length+'</small>','',st.status===t?'on':'')).join('')+'</div>':''
 let tools=toolbar(id)
 let grid='<div class="tablewrap"><table class="data"><thead><tr><th><input id="checkAll" aria-label="全选本页" type="checkbox" '+(pg.length&&pg.every(o=>st.checked.has(o._id))?'checked':'')+'></th>'+fields.map(f=>'<th>'+button('sort',f,h(f)+I(st.sort===f?(st.dir===1?'ArrowUp':'ArrowDown'):'ArrowUpDown',13))+'</th>').join('')+'<th>操作</th></tr></thead><tbody>'+
 pg.map(o=>'<tr class="'+(st.checked.has(o._id)?'picked':'')+'"><td><input aria-label="选择记录" type="checkbox" name="pick" value="'+h(o._id)+'" '+(st.checked.has(o._id)?'checked':'')+'></td>'+fields.map((f,i)=>'<td title="'+h(val(o,f,id))+'">'+viewCell(o,f,id,!i)+'</td>').join('')+
 '<td>'+button('detail',o._id,'详情','','textlink')+(canEdit(id)?button('edit',o._id,'编辑','','textlink'):'')+'</td></tr>').join('')+'</tbody></table>'+(!n?empty(raw.length?'没有符合条件的记录':'暂无数据'):'')+'</div>'
 return '<div class="listpage">'+headBlock(m,orderPages.includes(id)?jump(id===12?20:id===43?47:19,'轨迹'+(id===54?'维护':'查询'),'Route','btn'):'')+(isRep?reportSummary(id,list):'')+
 '<div class="card listcard">'+tabs+tools+grid+'<div class="pager"><span id="picked">已选 '+st.checked.size+' 条</span>'+button('chooseAll','','选择全部结果','','textlink')+'<div class="spacer"></div>共 '+n+' 条 '+sel('size',[10,25,50,100],st.size,'aria-label="每页条数"')+ib('page',1,'ChevronsLeft','首页')+ib('page',st.pg-1,'ChevronLeft','上一页')+'<b>'+st.pg+'</b> / '+num+ib('page',st.pg+1,'ChevronRight','下一页')+ib('page',num,'ChevronsRight','末页')+'</div></div></div>'
}
function showMore(el){
 const m=meta[current],extras=m.tools.includes('更多操作')?moreOrder:[]
 pop(unique([...m.tools.filter(t=>t!=='更多操作').slice(6),...extras]).map(t=>button('tool',t,h(t),actPic[t]||'')).join(''),el,extras.length>0)
}
function showCols(){
 const cols=colList(current)
 modal('自定义列','<div class="checks">'+unique(meta[current].fields).map(t=>'<label><input name="cols" value="'+h(t)+'" type="checkbox" '+(cols.includes(t)?'checked':'')+'>'+h(t)+'</label>').join('')+'</div>'+B('allcols','','全选')+B('nocols','','清空'),(v,fd)=>{let q=fd.getAll('cols');if(!q.length)return fail('请至少保留一列');db.cols[current]=q;write();render()})
}
const selected=()=>state().match?.filter(o=>state().checked.has(o._id))||[]
const fail=msg=>{toast(msg);return false}
const getRow=(k,id=current)=>source(id).find(o=>o._id===k)
function timeline(o){
 return '<div class="timeline">'+(o._events||[]).map(e=>'<div><strong>'+h(e.label)+'</strong><div>'+h(e.loc)+'　'+h(e.at)+(e.pub==='否'?'　内部可见':'')+'</div></div>').join('')+'</div>'
}
function details(o,id=current){
 if(!o)return fail('记录不存在')
 const m=meta[id],key=getRef(o,id)
 const way=orderRelated.includes(id)?o:getWay(o.运单号||o.单据号||o.扫描单号)
 const all=unique([...m.fields,...Object.keys(o).filter(k=>!k.startsWith('_'))])
 const d=all.filter(k=>val(o,k,id)!=null&&val(o,k,id)!=='').map(k=>'<div><span>'+h(k)+'</span><b>'+h(val(o,k,id))+'</b></div>').join('')
 let bars=(canEdit(id)?B('edit',o._id,'编辑','Pencil','primary',id):'')+(o._file?B('attachment',o._id,'下载','Download','',id):'')
 if(way)bars+=B('track',way.运单号,'添加轨迹','MapPin','',groupOf(id))+B('cost',way.运单号,'费用','Wallet')+B('ticket',way.运单号,'工单','Headset')+B('print',way.运单号,'打印','Printer','',groupOf(id))
 if(orderPages.includes(id))bars+=B('scanWay',o.运单号,'扫描','ScanLine','',id)
 if(id===167)bars+=B('reply',o._id,'回复','Send')
 modal(String(key||m.name),'<div class="actions">'+bars+'</div>'+(o.状态?'<div class="tagline">'+badge(o.状态)+'　'+h(o.客户名称||o.客户||o.结算对象||'')+'</div>':'')+(o._events?.length?timeline(o):'')+'<div class="kv">'+d+'</div>'+(way&&way!==o?timeline(way):'')+(o._lines?'<h3>明细</h3><p>'+o._lines.map(f=>h(f.no)+'　'+h(f.amount)).join('<br>')+'</p>':''),null,'','drawer',paths(m)+' / '+m.name)
}

