const actIcon={1:'ScanLine',2:'PackagePlus',3:'History',4:'Boxes',6:'FileText',7:'ClipboardCheck',8:'Printer',10:'PackagePlus',11:'Truck',12:'ClipboardList',14:'PackageCheck',15:'LockKeyhole',19:'MapPin',20:'Route',25:'Ship',26:'Plane',60:'Truck',68:'Calculator',80:'Wallet',81:'Banknote',95:'ReceiptText',98:'ClipboardCheck',99:'ScrollText',100:'FileSpreadsheet',102:'BadgeCheck',103:'HandCoins',104:'CreditCard',141:'Users',167:'Headset',169:'FileCheck2'}
function spark(nums,i){
 let mx=Math.max(...nums,1),mn=Math.min(...nums)
 let pts=nums.map((a,k)=>[Math.round(k*102/(nums.length-1)),Math.round(33-28*(a-mn)/(mx-mn||1))])
 let d=pts.map(([x,y],k)=>!k?'M0 '+y:' C'+(x-4)+' '+pts[k-1][1]+' '+(x-5)+' '+y+' '+x+' '+y).join('')
 return `<svg class="spark" aria-hidden="true" viewBox="-2 0 110 40" preserveAspectRatio="none"><defs><linearGradient id="s${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path fill="url(#s${i})" d="${d} V40 H0Z"/><path d="${d}" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"/><circle cx="102" cy="${pts.at(-1)[1]}" r="3.5" stroke="#fff" stroke-width="1.7" fill="currentColor"/></svg>`
}
function metric(i,name,icon,nums,id,s='',money=false){
 const v=nums.at(-1),prev=nums.at(-2),diff=prev?round((v-prev)/prev*100):null
 return button('goto',id,`<div class="metricName"><i class="paint">${I(icon,18)}</i>${name}</div><div class="metricRow"><strong>${money?'¥ ':''}${fmt(v)}</strong>${!money?'<small>票</small>':''}</div><div class="delta">较昨日 <span class="${diff==null||diff===0?'flat':diff<0?'down':''}">${diff==null?'—':diff===0?'持平':I(diff<0?'ArrowDownRight':'ArrowUpRight',14)+Math.abs(diff).toFixed(1)+'%'}</span></div>${spark(nums,i)}`,'','card metric '+tones[i],'data-x="'+s+'"')
}
const daily=(list,field,n=12,amt='')=>Array.from({length:n},(_,i)=>{let dt=today(n-1-i),r=list.filter(x=>x[field]?.startsWith(dt));return amt?round(sum(r,amt)):r.length})
function metrics(){
 const all=rows(12),n=12
 let roads=Array.from({length:n},(_,i)=>{const day=today(n-i-1);return all.filter(o=>o.发货时间&&o.发货时间.slice(0,10)<=day&&(!o.签收时间||o.签收时间.slice(0,10)>day)&&o.状态!=='退货').length})
 return '<div class="metrics">'+metric(0,'今日收货','PackagePlus',daily(all,'收货时间'),27,'今日')+metric(1,'今日发货','Truck',daily(all,'发货时间'),28,'今日')+metric(2,'在途运单','Plane',roads,12,'在途')+metric(3,'今日应收','Wallet',daily(rows(80),'归属时间',12,'原币金额'),80,'今日',true)+'</div>'
}
function lineMap(){
 const type=state().route||'全部',tc=rows(12).filter(o=>live(o)&&(type==='全部'||o.业务类型===type))
 const markers=[[524,88,-29,22],[80,52,-10,-13],[362,208,7,18],[60,56,-2,22],[340,84,8,-10],[268,145,-33,20],[170,102,-23,19],[534,60,8,-7]]
 let dest=markers.map((point,n)=>({point,n,count:tc.filter(o=>o.目的地===destinations[n]).length})).filter(a=>a.count)
 const label=(x,y,t,em=false)=>`<text x="${x}" y="${y}" font-size="13" font-weight="${em?700:500}" stroke="#1656b0" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round" fill="white">${t}</text>`
 const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="9" fill="${c}" opacity=".22"/><circle cx="${x}" cy="${y}" r="4" fill="${c}" stroke="#fff" stroke-width="1.3"/>`
 return `<section class="card map"><div class="maphead"><h3>在途线路 <span class="mapcount">${tc.length} 票</span></h3><div class="segments" role="group" aria-label="运输方式">${['全部','海运','空运','陆运'].map(t=>button('route',t,t,'',type===t?'on':'','aria-pressed="'+(type===t)+'"')).join('')}</div></div>
 <svg class="world" viewBox="0 0 660 246" preserveAspectRatio="xMidYMid meet" aria-label="从深圳出发的在途线路示意图"><defs>
 <pattern id="pixels" width="4.1" height="4.1" patternUnits="userSpaceOnUse"><circle cx="1.8" cy="1.8" r="1.26" fill="#a5daff" opacity=".63"/></pattern>
 <linearGradient id="lume" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#5ce6ff"/><stop offset=".6" stop-color="#d0faff"/><stop offset="1" stop-color="#7ddfff"/></linearGradient>
 <pattern id="grid" width="43" height="40" patternUnits="userSpaceOnUse"><path d="M0 0V40H43" stroke="#a9d5ff" opacity=".09" fill="none"/></pattern></defs>
 <rect width="700" height="250" fill="url(#grid)"/><path fill="url(#pixels)" fill-rule="evenodd" d="${LAND}"/>
 ${dest.map(({point:[x,y],n})=>{let a=(288+x)/2,b=Math.min(y,108)-[89,55,8,19,27,0,32,57][n]
 let path='M288 108 Q'+a+' '+b+' '+x+' '+y
 return '<path d="'+path+'" stroke="#19caff" opacity=".16" stroke-width="4.7" fill="none"/><path d="'+path+'" stroke="url(#lume)" opacity=".94" stroke-width="1.35" fill="none"/><path class="dash" d="'+path+'" stroke="white" stroke-width="2.3" fill="none" stroke-dasharray="5 135" stroke-linecap="round"/>'}).join('')}
 ${dest.map(({point:[x,y,dx,dy],n,count})=>`<g class="maplink" aria-label="${cities[n]}，在途 ${count} 票" data-a="city" data-v="${n}" tabindex="0" role="button"><title>${cities[n]} · ${count} 票</title>${dot(x,y,'#4ae2ff')}${label(x+dx,y+dy,cities[n])}<circle cx="${x}" cy="${y}" r="17" fill="transparent"/></g>`).join('')}
 <circle cx="288" cy="108" r="14" fill="none" stroke="#ffa836" opacity=".7"/>${dot(288,108,'#ffab3d')}${label(299,126,'深圳',true)}
 </svg><div class="mapfoot"><i></i>起运地 <i></i>目的地</div>${button('roadList',12,'在途明细 '+I('ChevronRight',14),'','routelink','data-x="在途"')}</section>`
}
function todo(){
 let tasks=[[14,'收货待确认','PackageCheck',rows(12).filter(o=>o.收货状态==='待确认').length,'待确认'],[7,'待审核单证','ClipboardCheck',rows(12).filter(o=>o.审单状态==='待审核').length,'待审核'],[11,'待调度取件','Truck',rows(11).filter(o=>o.状态==='待调度').length,'待调度'],[167,'待跟进工单','Headset',rows(167).filter(o=>o.状态==='待跟进').length,'待跟进'],[15,'扣件待处理','CircleAlert',rows(12).filter(o=>o.是否扣件==='是').length,'全部']]
 return card('待办事项','<div class="todos">'+tasks.map(([id,s,ico,num,st],i)=>button('goto',id,'<i class="paint '+tones[i]+'">'+I(ico,18)+'</i><span>'+s+'</span><strong>'+num+'</strong>'+I('ChevronRight',15),'','todo','data-x="'+st+'"')).join('')+'</div>','<span class="counter">'+tasks.reduce((a,t)=>a+t[3],0)+'</span>','todoCard')
}
function notices(){
 return card('公告','<div class="news">'+rows(166).slice(0,4).map(o=>button('news',o._id,'<span>'+h(o.类别||'公告')+'</span><b>'+h(o.标题)+'</b><small>'+h(o.创建时间?.slice(5,10))+'</small>')).join('')+'</div>',jump(166,'查看全部',null,'textlink','全部'))
}
function latest(){
 let latest=state().latest||'全部'
 const list=rows(12).filter(o=>latest==='全部'||(latest==='在途'?live(o):o.状态===latest)).slice(0,7)
 return card('最新运单','<div class="scroll"><table class="latest"><thead><tr>'+arr('运单号 客户名称 目的地 运输方式 件数 状态').map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+list.map(o=>`<tr data-a="order" data-v="${o._id}"><td class="link">${button('order',o._id,h(o.运单号),'','textlink')}</td><td>${h(o.客户名称)}</td><td>${h(o.目的地)}</td><td>${I(o.业务类型==='海运'?'Ship':o.业务类型==='空运'?'Plane':'Truck',15)} ${h(o.业务类型)}</td><td>${h(o.件数)}</td><td>${badge(o.状态)}</td></tr>`).join('')+'</tbody></table></div>'+(!list.length?empty():''),'<div class="latestpick">'+['全部','在途','已签收'].map(t=>button('latest',t,t,'',latest===t?'on':'','aria-pressed="'+(latest===t)+'"')).join('')+'</div>'+jump(12,'查看全部',null,'textlink','全部'))
}
function quick(ids=[1,10,68,20,8,167,25,141]){
 return card('快捷操作','<div class="quick">'+ids.map((id,i)=>button('goto',id,'<i class="paint '+tones[[0,1,3,2,5,4,0,1][i%8]]+'">'+I(actIcon[id]||'Star',20)+'</i>'+(id===1?'扫描入库':meta[id].name))).join('')+'</div>',jump(-1,'流程导航',null,'textlink'))
}
function home(){
 const date=new Date()
 return `<div class="home"><div class="heading"><div class="welcome"><h1>工作台</h1><span>${I('CalendarDays',16)} ${today().replace('-','年').replace('-','月')}日　星期${'日一二三四五六'[date.getDay()]}</span></div>
 <div class="actions">${jump(1,'入库扫描','ScanLine','btn')}${jump(10,'新建运单','Plus','btn primary')}</div></div>
 ${metrics()}<div class="duo">${lineMap()}${todo()}</div><div class="duo bottomduo">${latest()}<div class="stack">${quick()}${notices()}</div></div><div class="duo">${plotOrders()}${capacity()}</div></div>`
}
function flowPage(){
 const paths=[
 ['财务流程图','Wallet',[['客户费用:80','制作账单:95','收款登记:103','核销记录:98'],['供应商费用:81','导入对账单:100','付款申请:104','审核:104','核销记录:102']]],
 ['操作流程图','Warehouse',[['收货入库:1','查货:1','打包/板:1','出库:1'],['现场收货:2','订柜:25','拖柜:25','审核:25','装柜清点:1','关柜:25','出港:25'],['订舱:26','审核:26','装舱清点:1','关舱:26','起飞:26','落地:26']]],
 ['客服流程图','Headset',[['客服:12','制单:6','单证审核:7','轨迹维护:19'],['工单:167','关闭:167'],['调度:60','确定:60','完成:60'],['扣件:15']]]]
 return '<div class="heading"><h1>流程导航</h1>'+jump(-3,'收发统计','ChartLine','btn')+'</div><div class="stack">'+paths.map(([label,icon,lines],i)=>card(label,lines.map(r=>'<div class="flow">'+r.map(t=>{let [name,id]=t.split(':');return button('goto',id,'<i class="paint '+tones[i]+'">'+I(actIcon[id],21)+'</i>'+name,'','','data-x="'+(id==='1'?name:'')+'"')}).join(I('MoveRight',20))+'</div>').join(''))).join('')+'<div class="duo">'+plotOrders()+capacity()+'</div>'+notices()+'</div>'
}

