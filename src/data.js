const KEY='jy.logistics.v1', USER='JY 管理员', title='JY国际物流系统'
const pad=n=>String(n).padStart(2,'0'), today=(n=0)=>{let t=new Date();t.setDate(t.getDate()-n);return [t.getFullYear(),pad(t.getMonth()+1),pad(t.getDate())].join('-')}
const time=()=>today()+' '+new Date().toTimeString().slice(0,8)
const fmt=n=>Number(n||0).toLocaleString('zh-CN',{maximumFractionDigits:2}),sum=(r,f)=>r.reduce((a,b)=>a+(Number(b[f])||0),0),round=n=>Math.round(n*100)/100
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9)
const destinations=['美国','德国','澳大利亚','英国','日本','新加坡','阿联酋','加拿大']
const cities=['洛杉矶','汉堡','悉尼','伦敦','东京','新加坡','迪拜','温哥华']
const codes=arr('US DE AU GB JP SG AE CA')
const products=arr('美西海派专线 欧洲卡航 澳大利亚空派 英国专线 日本海运快线 新加坡空派 中东空派 加拿大海派')
const channels=arr('美森快船 中欧卡航 澳邮专线 英国空派 日邮快船 新航直飞 中东专线 加西快船')
const modes=arr('海运 陆运 空运 空运 海运 空运 空运 海运')
const staff=arr('方宁 梁晓 吴越 林森 周航')
const clients=arr('星辰跨境 辰光科技 云帆贸易 汇海电商 远创供应链 恒通实业 途越国际 新航商贸 蓝鲸科技 锦途电子')
const vendors=arr('海川物流 远洋供应链 腾飞航空 易达速运')
const depots=arr('深圳总仓 广州仓 义乌仓')
const orderPages=[12,43,54]
const statusTime=(n,i=0)=>today(n)+' '+pad(8+Math.floor((i*71)%600/60))+':'+pad(i*11%60)+':00'
const noteList=[['员工通知','滚动公告','内部通知'],['营销公告','新年快乐','祝大家新年快乐！'],['营销公告','元旦节放假通知','假期请提前安排收货与出库。'],['价格调整','12','价格调整'],['','测试一下aaaaaaaaaaaaaaa','测试一下'],['','测试公告','测试公告']]
function seed(empty=false){
 const rows={},d={version:1,review:{},rows,seq:8200,favs:[12,68,141,20],read:[],history:[],settings:{基本:{公司简称:'JY',公司全称:title},操作:{收货确认:true,审单:true,'告警阈值(天)':3},财务:{离线支付:true,客户总账币别:'CNY',供应商总账币别:'CNY'}},cols:{}}
 for(let i=1;i<=222;i++)rows[i]=[]
 let serial=0
 const add=(id,r)=>{r={_id:'d'+(++serial),创建人:USER,创建时间:today(10)+' 09:00:00',...r};rows[id].push(r);return r}
 if(empty)return d
 clients.forEach((n,i)=>add(141,{代码:'C'+(1001+i),客户简称:n,客户全称:n+'有限公司',结算周期:i%2?'月结':'周结',业务员:staff[i%5],客户等级:['A','B','C'][i%3],启用状态:'启用',审核状态:'已审核',信用额度:50000+i*2000,走货状态:'正常',类型:'企业',开户日期:today(i*30+40)}))
 vendors.forEach((n,i)=>add(217,{供应商代码:'S'+(100+i),供应商简称:n,供应商全称:n+'有限公司',结算周期:'月结',供应商类型:'承运商',启用状态:'启用',审核状态:'已审核',应付财务:staff[i]}))
 destinations.forEach((n,i)=>{
  let a={产品名称:products[i],产品代码:'P10'+i,业务系统:'国际物流',业务类型:modes[i],启用状态:'启用',头程运输方式:modes[i],派送方式:'快递',起运地:'深圳',分区方案:n+'分区',材重系数:6000,产品时效:i%2?'7-12天':'10-18天'}
  add(197,a);add(198,{...a,名称:channels[i],代码:'CH0'+i,派送供应商:vendors[i%4],渠道负责人:staff[i%5]})
  add(179,{产品名称:products[i],产品代码:a.产品代码,业务系统:'国际物流',渠道:channels[i],模式:'按产品',手动干预:'是'})
  add(200,{二字代码:codes[i],中文名称:n,英文名称:['United States','Germany','Australia','United Kingdom','Japan','Singapore','United Arab Emirates','Canada'][i],币别:arr('USD EUR AUD GBP JPY SGD AED CAD')[i]})
  add(201,{目的地:n,城市:cities[i],邮编:arr('90001 20095 2000 SW1A 1000001 018956 00000 V5K')[i]})
  add(199,{分区编号:'Z00'+i,分区名称:n+'分区',分区数:3,关联产品:products[i],关联渠道:channels[i],状态:'启用'})
  for(let j=0;j<6;j++){let zone=j%3,id=j<3?69+j:74+j
   add(id,{报价代码:'Q'+id+'0'+i,产品名称:products[i],产品代码:a.产品代码,客户:'通用',尾程供应商:vendors[i%4],渠道名称:channels[i],渠道代码:'CH0'+i,业务员:'通用',目的地:n,首重:1,首重价格:45+i*6-zone*5,续重单价:12+i-zone*2,币别:'CNY',模式:'首续重',业务类型:modes[i],货物类型:'普货',状态:'生效中',生效时间:today(40),失效时间:today(-150),加收燃油:'否',附加费:0,燃油比例:0})}
 })
 const stamp=today().replaceAll('-','').slice(2)
 let cnt=0
 const schedule=[35,25,29,31,25,20,23,21,24,17,15,14,19,10,21]
 for(let day=0;day<schedule.length;day++)for(let k=0;k<schedule[day];k++){
  const i=cnt++,u=(i*5+Math.floor(i/7))%8,c=i%10,w=round(6.5+(i*19.7)%209),s=day===0?arr('待确认 待出库 下单 待签收 已出库 已签收 待出库 下单 待确认 已出库')[k%10]:day<4?arr('待签收 已出库 待出库 待确认 预出库 已签收 待签收')[i%7]:arr('已签收 已完结 已签收 退货 已完结 已签收 待签收 已签收 已签收 已签收 已签收')[i%11]
  const ss=arr('已出库 待签收 已签收 已完结').includes(s),end=s==='已签收'||s==='已完结',dt=today(day)+' '+pad(18-Math.floor(k/4))+':'+pad(52-k%4*13)+':00'
  const o=add(12,{运单号:'JY'+dt.slice(2,10).replaceAll('-','')+(38526-i),客户单号:'SO'+(768235-i),客户名称:clients[c],客户代码:'C'+(1001+c),客户:clients[c],转单号:ss?'YT'+(7940166380-i):'',状态:s,业务员:staff[c%5],产品:products[u],渠道:channels[u],目的地:destinations[u],城市:cities[u],目的地代码:codes[u],收货仓库:depots[i%3],起运地:'深圳',业务类型:modes[u],头程运输方式:modes[u],件数:1+i*7%19,实重:w,计费重:Math.ceil(w),货物描述:arr('日用品 电子配件 服装 箱包 机械零件')[c%5],报关方式:'一般贸易',税金支付:'到付',下单时间:dt,创建时间:dt,收货时间:s==='下单'?'':dt,发货时间:ss?dt:'',签收时间:end?statusTime(Math.max(0,day-3),i):'',是否扣件:i%31===11&&!end&&s!=='退货'?'是':'否',扣件来源:'客服扣件',扣件内容:'需核实申报信息',收货状态:s==='待确认'?'待确认':s==='下单'?'':'已确认',审单状态:s==='待出库'?'待审核':ss?'通过':'',件重:w,方数:round(w/170),收货批次号:'IN'+stamp+pad(day),_events:[]})
  if(o.是否扣件==='是'){o.扣件时间=dt;o.扣件人=staff[c%5]}
  for(let [label,loc,at] of [['已下单','深圳',dt],['收货入库',o.收货仓库,o.收货时间],['已出库','深圳',o.发货时间],['已签收',o.城市,o.签收时间]])if(at){o._events.unshift({label,loc,at});o.最新轨迹=label;o.轨迹时间=at}
  if(s!=='下单')add(3,{场景:'收货入库',扫描单号:o.运单号,客户单号:o.客户单号,扫描单号类型:'运单号',仓库:o.收货仓库,操作人:staff[i%5],操作时间:dt,上传时间:dt})
  if(i<12){add(43,{...o,_id:'cp'+i,_events:[...o._events],状态:meta[43].status[i%8],提单号:'BL'+(3400+i),柜号:'JYU'+(30200+i)});add(54,{...o,_id:'pd'+i,_events:[...o._events],状态:meta[54].status[i%7],跟踪单号:o.转单号})}
  if(ss||s==='待出库')for(let z=0;z<3;z++){const rate=rows[69+z][u],money=rate.首重价格+(o.计费重-1)*rate.续重单价
   add(80+z,{运单号:o.运单号,客户单号:o.客户单号,转单号:o.转单号,结算对象:z===1?vendors[u%4]:o.客户名称,科目:'运费',原币金额:money,币别:'CNY',状态:z===2?'待核查':'待对账',是否核查:'否',归属时间:dt,创建时间:dt,未核销原币金额:money,已核销原币金额:0,维护汇率:1,维护本币金额:money,价格编号:rate.报价代码,公式:'首重 + 续重 × 单价',是否结转:'否'})}
 }
 for(let i=0;i<10;i++){
  let customer=clients[i],j=i%5,owner=staff[j],o=rows[12][i],p=products[i%8]
  add(11,{任务单号:'PU'+(3041-i),状态:meta[11].status[i%4],客户:customer,客户单号:o.客户单号,提货地址:'深圳市宝安区',收货仓库:depots[i%3],货好时间:statusTime(0,i),司机:owner,目的地:o.目的地,产品名称:p})
  add(167,{工单号:'TK'+(2512-i),标题:['更正收件地址','补充申报资料','签收证明申请','称重差异核查','确认派送时间'][j],紧急程度:i%3?'普通':'紧急',状态:meta[167].status[i%4],单据号:o.运单号,客户:customer,跟进人:owner,所属业务:'国际物流',描述:'请核对运单信息并跟进。',是否挂起:'否',创建时间:o.下单时间})
  add(137,{客户名称:customer+'商行',状态:meta[137].status[i%7],联系人姓名:owner,城市:'深圳',来源:i%2?'展会':'转介绍',业务类型:modes[i%8],业务员:owner,线索池:'公共线索池'})
  add(134,{询价单号:'ENQ'+(2501-i),状态:meta[134].status[i%4],客户名称:customer,业务员:owner,业务类型:modes[i%8],目的地:o.目的地,重量:o.实重,件数:o.件数})
  for(let id of [25,26])add(id,{柜号:'JYCU'+(5702100+i),订柜号:'BK'+(810+i),订舱号:'AB'+(4507+i),航班号:'CZ'+(821+i),状态:meta[id].status[i%meta[id].status.length],票数:12+i,重量:1400*(i+1),方数:10+i*3,上限方数:68,上限重量:26000,目的地:o.目的地,预计到达时间:today(-i-3)})
  add(5,{批次号:'IN'+stamp+pad(i),批次类型:'收货批次',所属仓库:depots[i%3],创建时间:o.收货时间})
 }
 noteList.forEach(([类别,标题,内容],i)=>add(166,{标题,类别,内容,创建时间:today(i===0?0:2*i),发送对象:'全体员工'}))
 ;['总经办','运营部','仓储部','财务部','销售部'].forEach((部门,i)=>{
   let 岗位=arr('管理员 客服 仓管 财务 业务员')[i]
   add(153,{业务员:staff[i],审核状态:'已审核',开始月份:today().slice(0,7),提成比例:2})
   add(142,{员工:staff[i],微信客服:'否',智能客服:'否',人工客服:'是'})
   add(161,{部门名称:部门,上级部门:'JY国际物流',部门负责人:staff[i]});add(164,{岗位类别:部门,岗位名称:岗位})
   add(162,{角色名:岗位,备注:部门});add(163,{工号:'JY00'+(i+1),姓名:staff[i],用户名:'staff0'+(i+1),部门,岗位,管辖仓库:depots[i%3],角色:岗位,启用状态:'启用',在岗状态:'在岗'})
 })
 depots.forEach((n,i)=>add(211,{仓库代码:['SZ','GZ','YW'][i]+'01',类型:'国内仓',目的地:'中国',城市:n.slice(0,2),公司:n}))
 arr('运费 燃油费 偏远费 操作费 保险费').forEach((名称,i)=>add(116,{名称,代码:'FE0'+i,是否启用:'是',类型:'营业'}))
 arr('办公费 租金 差旅费').forEach((名称,i)=>add(117,{名称,代码:'NF0'+i,是否启用:'是'}))
 arr('纸箱 气泡膜 封箱胶带 木托盘').forEach((物料名称,i)=>{add(170,{物料名称,物料编号:'WL00'+i,单位:'件',入库数量:200,发放数量:i*12,剩余数量:200-i*12});add(218,{代码:'P00'+i,名称:物料名称,单位:'件',销售价:i*3+9,成本价:i*3+6})})
 return d
}
let db,storageOK=true
try{db=JSON.parse(localStorage.getItem(KEY)||'null')}catch{storageOK=false}
db??=seed()
const rows=id=>db.rows[id],newNo=p=>p+today().slice(2).replaceAll('-','')+(++db.seq)
function write(){
 try {localStorage.setItem(KEY,JSON.stringify(db));return true}
 catch{alert('本地空间不足，未能写入。请先备份数据。');return false}
}
function auditLog(act,ref='',id=current){
 db.history.unshift({act,ref,id,at:time()});db.history.length=Math.min(db.history.length,500)
}
function insert(id,r){
 const v={创建时间:time(),创建人:USER,...r,_id:uid()};rows(id).unshift(v);return v
}
function eventFor(o,label,loc='深圳',at=time(),pub='是'){
 o._events??=[];o._events.unshift({label,loc,at,pub});o._events.sort((a,b)=>b.at.localeCompare(a.at));o.最新轨迹=o._events[0].label;o.轨迹时间=o._events[0].at
}
const getWay=(s,zone=12)=>rows(zone).find(o=>s&&[o.运单号,o.客户单号,o.转单号,o.跟踪单号].includes(s))
const landed=o=>['已签收','已完结'].includes(o.状态),live=o=>['已出库','待签收'].includes(o.状态)
const allViews={0:{name:'工作台'},'-1':{name:'流程导航'},'-2':{name:'数据管理'},'-3':{name:'收发统计'},'-4':{name:'目录核对'}}
const detailOf=id=>allViews[id]||meta[id]

