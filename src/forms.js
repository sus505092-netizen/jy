const operational=['创建时间','创建人','修改人','修改时间','审核人','审核时间','复核时间','复核人','是否核查','核销日期','关闭时间','关闭人','轨迹时间','最新轨迹','是否结转','收货时间','发货时间','签收时间','下单时间','是否扣件','已核销原币金额','未核销原币金额','已核销金额','未核销金额','未支付金额','已支付金额','维护本币金额','未退金额','已退金额','剩余数量','发放数量','入库数量','销毁数量','返还数量','使用中数量']
const numbers=arr('长 宽 高 长(cm) 宽(cm) 高(cm) 件数 数量 重量 实重 计费重 材积重 申报数量 申报价值 单价 方数 体积 首重 首重价格 续重单价 附加费 燃油比例 燃油率 维护汇率 汇率 原币金额 本币金额 登记金额 到账金额 申请金额 手续费 付款金额 核销金额 退费金额 退款金额 金额 件重 信用额度 份数 材重系数 上限重量 上限方数 初始余额 税额 税率 开票金额 收 支 收入 支出 销售价 成本价 最大载重(KG) 单品名净重 实收计费重')
const pickFrom=(id,key)=>unique(rows(id).filter(o=>o.启用状态!=='禁用').map(o=>o[key]))
const optionsFor=(k,id)=>{
 if(k===stKey(id)&&meta[id]?.status.length)return meta[id].status
 if(k.startsWith('是否')||['客户可见','加收燃油','公开','手动干预','自动扣件','启用','允许重复扫描','必填重量','必填尺寸'].includes(k))return ['是','否']
 if(['业务员','跟进人','司机','部门负责人','审核人','主驾司机','分配给','跟进业务员'].includes(k))return pickFrom(163,'姓名')
 if(['客户','客户名称','可用客户','结算对象'].includes(k))return ['通用',...pickFrom(141,'客户简称'),...(k==='结算对象'?pickFrom(217,'供应商简称'):[])]
 if(k.endsWith('供应商'))return pickFrom(217,'供应商简称')
 if(k.endsWith('币别')||k==='本币'||k==='外币')return arr('CNY USD EUR HKD GBP CAD JPY AUD SGD AED')
 if(['仓库','收货仓库','提货仓库','所属仓库','管辖仓库'].includes(k))return pickFrom(211,'公司')
 if(['产品','产品名称','关联产品'].includes(k))return pickFrom(197,'产品名称')
 if(['渠道','渠道名称','关联渠道'].includes(k))return pickFrom(198,'名称')
 if(k==='科目')return pickFrom(id===106?117:116,'名称')
 return ({目的地:unique([...pickFrom(200,'中文名称'),...arr('法国 荷兰 意大利 马来西亚 泰国 韩国 西班牙 墨西哥 越南 中国')]),城市:pickFrom(201,'城市'),柜号:pickFrom(25,'柜号'),订舱号:pickFrom(26,'订舱号'),物料编号:pickFrom(170,'物料编号'),业务类型:arr('海运 空运 陆运 快递 小包'),运输方式:arr('海运 空运 陆运 快递 自提'),类型:id===49?['海运','空运']:null,服务类型:arr('到港 到门'),税金支付:arr('到付 预付 第三方'),运费支付:arr('预付 到付 月结'),报关方式:arr('一般贸易 买单报关 单独报关 双清包税 不报关'),货物类型:arr('普货 带电 敏感货 危险品'),启用状态:arr('启用 禁用'),紧急程度:arr('普通 紧急 非常紧急'),审核状态:arr('未审核 待审核 已审核 已驳回 已拒绝'),结算周期:arr('现结 日结 周结 半月结 月结'),扣件来源:meta[15].status,部门:pickFrom(161,'部门名称'),角色:pickFrom(162,'角色名'),岗位:pickFrom(164,'岗位名称'),是否公开:['是','否'],单号类型:arr('自动识别 运单号 客户单号 转单号 跟踪单号'),修改方式:['覆盖','追加'],轨迹状态:arr('已揽收 运输中 已出库 已到港 清关中 已放行 派送中 待签收 已签收 异常 退货'),费用类别:meta[21].status,跟进状态:meta[144].status,滞留原因:meta[16].status,运输场景:scanTypes})[k]
}
let fieldNo=0
const isArea=k=>['备注','描述','内容','货物描述','单号列表','最新回复','扣件内容','退件原因','提示内容','拜访详情','条件','轨迹描述','编号规则','地址清单','操作说明','说明'].includes(k)
function field(k,v='',need=false,id=current,extra={}){
 const list=extra.opts||optionsFor(k,id),req=need?' required':'',placeholder=extra.hint||((/时间$/.test(k))?'YYYY-MM-DD HH:mm:ss':list?.length?'选择或输入':'请输入')
 const t=extra.type||(numbers.includes(k)?'number':/日期$|^生日$/.test(k)?'date':/月份$/.test(k)?'month':'text')
 const attrs=req+(extra.attrs||'')+(t==='number'?' step="'+(['件数','份数'].includes(k)?'1':'any')+'" '+(k==='件数'||k==='份数'?'min="1"':k==='原币金额'||k==='金额'||k==='初始余额'?'':'min="0"'):'')
 const code='f'+(++fieldNo)
 const ctl=extra.fixed?sel(k,unique([...(need?[]:['']),...list,v].filter(t=>t!==''||!need)),v,req):isArea(k)?'<textarea name="'+h(k)+'" rows="'+(k==='单号列表'?6:2)+'" placeholder="'+h(extra.hint||(k==='单号列表'?'每行一个单号，支持用逗号分隔':'请输入'))+'" '+req+'>'+h(v)+'</textarea>':list?.length?input(k,v,placeholder,t,attrs+' list="'+code+'"')+'<datalist id="'+code+'">'+opts(list)+'</datalist>':input(k,v,placeholder,t,attrs)
 return '<label class="'+(isArea(k)?'double':'')+'"><span>'+(need?'<em>*</em>':'')+h(extra.label||k)+'</span>'+ctl+'</label>'
}
function fields(keys,vals={},req=[],id=current){
 return unique(typeof keys==='string'?arr(keys):keys).map(k=>field(k,vals[k]??'',req.includes(k),id)).join('')
}
const fg=(...args)=>'<div class="fieldgrid">'+fields(...args)+'</div>'
const sectionForm=(name,body,extra='')=>card(name,'<div class="formpad">'+body+'</div>',extra,'formcard')
const submitBtn=(label='保存',icon='Save')=>'<button class="btn primary" type="submit">'+I(icon)+h(label)+'</button>'
const formEnd=(t,icon,extra='')=>'<div class="formfoot">'+extra+B('clear','','重置','RotateCcw')+submitBtn(t,icon)+'</div>'
const note=s=>'<div class="info">'+I('Info')+'<span>'+h(s)+'</span></div>'
const clean=v=>Object.fromEntries(Object.entries(v).filter(([k])=>!k.startsWith('_')&&!['__proto__','constructor','prototype'].includes(k)).map(([k,w])=>[k,typeof w==='string'?(w.trim()!==''&&numbers.includes(k)&&Number.isFinite(+w)?+w:w.trim()):w]))
function simpleForm(name,keys,v,req,fn,ok='确定',id=current,hint=''){
 modal(name,(hint?note(hint):'')+fg(keys,v,req,id),r=>fn(clean(r)),ok)
}
const prefixes={4:'PK',5:'IN',11:'PU',22:'UN',25:'JYCU',26:'AB',41:'SP',42:'AP',51:'WT',52:'MBL',53:'MAWB',60:'DD',62:'BG',63:'CG',64:'BX',65:'JB',69:'QC',70:'QV',71:'QS',77:'QL',78:'QP',79:'QY',95:'AR',99:'AP',100:'DS',103:'SK',104:'FK',106:'FY',109:'ZZ',111:'FP',112:'YJ',113:'YJ',134:'XJ',141:'C',167:'TK',170:'WL',197:'P',198:'CH',217:'S'}
function defaults(id){
 const m=meta[id],base={币别:'CNY',启用状态:'启用',是否启用:'是',审核状态:'未审核',是否封包:'否',是否出库:'否',是否转运:'否',是否公开:'是',是否挂起:'否',紧急程度:'普通',状态:m.status[0]||'',所属业务:'国际物流',货好时间:time(),生效时间:today(),失效时间:today(-90),货物类型:'普货',结算周期:'月结',维护汇率:1,科目:'运费',归属时间:time(),首重:1,模式:quotes.includes(id)?'首续重':'',申请时间:time(),水单时间:time(),申请币别:'CNY',登记币别:'CNY',业务系统:'国际物流',手动干预:'是',材重系数:6000,审批状态:'未审核',业务员:staff[0],开户日期:today(),申请人:USER}
 if(m.status.length)base[stKey(id)]=m.status[0]
 if(id===167)base.状态='待跟进'
 return Object.fromEntries(Object.entries(base).filter(([k])=>m.fields.includes(k)))
}
function editRecord(id,o=null,preset={},label='',copy=false){
 const m=meta[id],orig=o&&!copy?o:null,key=idKey(id),aut=prefixes[id]
 if(orig&&(orig.锁单==='是'||orig._bill||orig.已核销原币金额>0||orig.已核销金额>0||orig.已支付金额>0||[103,104,171,172].includes(id)&&['已确认','已支付'].includes(orig.状态)))return fail('请先解除锁定或撤销关联业务')
 const v={...defaults(id),...o,...preset};if(copy)v[key]=''
 if(orderPages.includes(id)&&!orig){if(id===12)return openPage(10,'单件录入',{draft:{...v,客户单号:'',运单号:'',转单号:''}});v.状态=m.status[0];v.转单号='';v.客户单号=''}
 let keys=m.fields.filter(k=>!operational.includes(k)&&!(orig&&(k===key&&aut||k==='运单号'&&orderPages.includes(id)))&&!(orderPages.includes(id)&&k==='状态'))
 if(id===141)keys.push('跟进状态')
 if(id===162)keys.push('可见菜单编号')
 if(id===212)keys.push('类型')
 if([197,198].includes(id))keys.push('备注')
 let required=({11:['客户','提货地址'],25:['柜号'],26:['航班号'],167:['标题'],170:['物料名称'],141:['客户简称'],217:['供应商简称'],197:['产品名称'],198:['名称'],103:['结算对象','登记金额'],104:['结算对象','申请金额'],172:['物料编号','数量'],137:['客户名称'],134:['客户名称'],54:['客户单号','客户名称'],43:['客户单号','客户名称'],12:['客户名称','件数']})[id]||(!aut&&keys.includes(key)?[key]:[])
 if(fees.includes(id))required=[key,'科目','原币金额','结算对象','币别']
 if(quotes.includes(id))required=[keys[1],'目的地','首重','首重价格','续重单价']
 modal(label||(orig?'编辑':'新增')+' · '+m.name,(aut&&!orig?note(key+'留空时由系统自动编号'):'')+fg(keys,v,required,id),raw=>{
 const r=clean(raw)
 if(required.some(k=>keys.includes(k)&&!String(r[k]??'').trim()))return fail('请填写必填字段')
 if(!orig&&aut&&!r[key])r[key]=newNo(aut)
 if(aut&&rows(id).some(t=>t!==orig&&t[key]===r[key]))return fail(key+'已存在')
 if(orderPages.includes(id)){
 if(!orig)r.运单号=newNo(id===43?'CP':'PD')
 if(r.客户单号&&rows(id).some(t=>t!==orig&&t.客户单号===r.客户单号))return fail('客户单号已存在')
 Object.assign(r,{客户:r.客户名称||v.客户,下单时间:v.下单时间&&orig?v.下单时间:time()})
 if(!orig){r.状态=m.status[0];eventFor(r,'已下单')}
 }
 if(fees.includes(id))initFee(r)
 if([103,104].includes(id)){if(!(+(r.登记金额||r.申请金额)>0))return fail('请填写正数金额');r.状态=m.status[0];if(id===103)r.未核销金额=r.登记金额;else r.未支付金额=r.申请金额}
 if([112,113].includes(id))r.未退金额=r.金额
 if(id===170&&!orig)Object.assign(r,{入库数量:0,剩余数量:0,发放数量:0})
 if(id===171||id===172)r.状态=m.status[0]
 if(id===167&&!orig){if(r.状态==='待跟进'&&!r.跟进人)r.状态='待指派';eventFor(r,'登记工单',USER)}
 if(id===25&&!r.订柜号)r.订柜号=newNo('BK')
 if(quotes.includes(id)&&(+r.首重<=0||r.生效时间>r.失效时间))return fail('请检查首重及生效日期')
 let saved=orig?Object.assign(orig,r,{修改人:USER,修改时间:time()}):insert(id,r)
 if(id===21&&!orig)registerExtra(saved)
 if(!orig&&id===current)clearQuery()
 saveAct((orig?'修改':'新增')+m.name,String(getRef(saved,id)),id)
 },'保存','drawer',paths(m))
}

const dims='实重 长(cm) 宽(cm) 高(cm) 材重系数 计费重'
const addr='收件人姓名 收件人电话 收件人公司 收件人邮箱 城市 州/省 邮编 收件地址 寄件人姓名 寄件人电话 寄件人公司 寄件地址'
const declareFields='中文品名 英文品名 申报数量 单价 申报价值 申报币别 海关编码 原产地 品牌 材质 用途'
const saveWrap=(content,footer='')=>'<form id="workForm" class="stack">'+content+footer+'</form>'
const scanName=id=>id===1?scanTypes:shortScan
function special(id){
 const m=meta[id],s=state(),p=s.section,ord=groupOf(id),way=s.way||'',v={单号列表:way,单号类型:'自动识别',运单号:way,收货仓库:depots[0],仓库:depots[0],件数:1,材重系数:6000,申报币别:'USD',税金支付:'到付',报关方式:'一般贸易',业务员:staff[0],货物类型:'普货',...s.draft}
 const top=headBlock(m,id===10?jump(12,'运单管理','ClipboardList','btn'):id===1||id===36?jump(id+2-(id===36?1:0),'扫描记录','History','btn'):'')
 if([169,189,221,222].includes(id))return top+configPage(id)
 if([1,36].includes(id)){
 const scene=scanName(id).includes(p)?p:'收货入库'
 const config=db.settings['扫描'+id+scene]||{},log=rows(id===1?3:37)
 return top+'<section class="card">'+tabsOf(scanName(id),scene)+'<div class="formpad">'+saveWrap('<div class="scanbar">'+I('ScanLine',28)+input('单号',way,'扫描或输入单号，按 Enter 确认','text','id="scanInput" aria-label="扫描或输入单号" required')+submitBtn(scene,'ScanBarcode')+'</div>'+fg('仓库 批次号 '+dims+' '+(({'打包/板':'包/板号','装柜清点':'柜号','装舱清点':'订舱号',扣件:'扣件内容',滞留:'滞留原因',绑单:'转单号',分拣:'分拣码',退返客户:'退件原因'})[scene]||'')+' 备注',{仓库:config.默认仓库||v.仓库,材重系数:6000,...s.scan},['仓库']))+'</div></section><br>'+card('最近扫描',miniTable(log.slice(0,12),arr('扫描单号 场景 仓库 操作人 操作时间 详情')),jump(id===1?3:37,'查看全部',null,'textlink'))
 }
 if(id===10||id===2||id===6){
 const paper=id===6,receive=id===2,cap=paper?'保存制单':receive?'确认收货':'确认下单'
 let html=paper?sectionForm('选择运单','<div class="row">'+input('运单号',way,'运单号、客户单号或转单号','text','required')+B('fillWay','','加载运单','Search')+'</div>'):''
 return top+saveWrap(html+sectionForm('基本信息',fg('客户单号 客户 产品 目的地 渠道 业务类型 业务员 收货仓库 件数 货物类型 报关方式 税金支付 运费支付 危险品类型 货物描述',v,paper?['客户','产品','目的地']:receive?['产品','目的地','件数']:['客户','产品','目的地','件数']),!paper?B('importWay','','上传文件','Upload'):'')+
 sectionForm('重量与尺寸',fg(dims,v,receive?['实重']:[])+'<div class="calcHint" id="weigh">重量单位 kg，尺寸单位 cm，按整票尺寸折算材积重</div>')+
 sectionForm('收寄件人',fg(addr,v))+sectionForm('发票与申报',fg(declareFields+' 备注',v))+formEnd(cap,'Check',(receive?'<label><input type="checkbox" name="查货完成"> 查货完成</label><label><input type="checkbox" name="无主"> 无主入库</label>':'')+(paper?B('external','制单提交','提交制单','Send'):'<label><input type="checkbox" name="打印"> 保存后打印入仓标签</label>')))
 }
 if(id===49)return top+saveWrap(sectionForm('委托信息',fg('服务类型 类型 询价编码 客户 业务员 起运机场/港口 目的机场/港口 目的地 柜型',{类型:'海运',服务类型:'到港',...v},['服务类型','类型','客户','目的地']))+sectionForm('货物信息',fg('品名 唛头 件数 重量 方数 包装类型 货物类型 报关模式 清关模式 是否取件 是否投保 是否商检 备注',v,['件数','重量']))+sectionForm('联络信息',fg(addr+' 通知人 通知电话',v))+formEnd('提交委托','Check'))
 if(id===68){
 const ts=['客户查价','供应商查价','销售查价','API 查价'],type=ts.includes(p)?p:ts[0]
 return top+'<div class="card">'+tabsOf(ts,type)+'<div class="formpad">'+(type===ts[3]?note('外部报价 API 尚未连接。可切换至本地报价表试算。'):saveWrap(fg((type===ts[0]?'客户 产品':type===ts[1]?'供应商 渠道':'业务员 产品')+' 目的地 起运地 城市 邮编 件数 重量 长(cm) 宽(cm) 高(cm) 材重系数 货物类型 服务 报价日期',{...v,业务员:'',报价日期:today()},['目的地','件数','重量'])+note('按本地生效的首续重报价试算。重量单位 kg，尺寸单位 cm，金额仅供演示。')+formEnd('查询价格','Calculator',jump(69+ts.indexOf(type),'维护报价','Tags','btn'))))+'</div></div><br><div id="result">'+card('查价结果',empty('输入目的地和重量后查询'))+'</div>'
 }
 let tracking=[19,46].includes(id),query=[20,47].includes(id),printing=[8,39,55].includes(id)
 let html=fg('单号类型 单号列表',v,['单号列表'])
 if(tracking)html+=fg('轨迹状态 位置 发生时间 是否公开 轨迹描述',{发生时间:time(),是否公开:'是'},['轨迹状态','位置','发生时间'])
 if(printing)html+='<div class="fieldgrid">'+field('打印类型','入仓标签',true,id,{opts:arr('入仓标签 发票 备份联 转单标签 入库交接单 清关文件 签收证明 包板号纸 转单发票'),fixed:true})+fields('份数 是否按件打印 页码',{份数:1,是否按件打印:'否'},['份数'])+'</div>'
 if(!tracking&&!query&&!printing)html+='<div class="fieldgrid">'+field('修改字段','备注',true,id,{opts:editableKeys(ord),fixed:true})+fields('修改方式 修改值',{修改方式:'覆盖'},['修改值'])+'</div>'
 const main=saveWrap(html+formEnd(tracking?'添加轨迹':query?'查询轨迹':printing?'预览与打印':'批量保存',tracking?'MapPin':query?'Search':printing?'Printer':'Save',tracking?B('external','抓取轨迹','抓取轨迹','RefreshCw')+B('trackImport','','导入轨迹','Upload'):printing?B('printCSV','','下载明细','Download'):''))
 return top+'<div class="duo workduo">'+sectionForm(query?'按单号查件':m.name,main)+card('近期运单','<div class="recent">'+rows(ord).slice(0,8).map(o=>button('appendWay',o.运单号,h(o.运单号)+badge(o.状态),'Package')).join('')+'</div>')+'</div><br><div id="result"></div>'
}
function configPage(id){
 const s=state(id),dict=id===221?settings:id===169?approvals:id===189?{国际物流:scanTypes.join(' '),清提派:shortScan.join(' ')}:apps
 let tabs=Object.keys(dict),p=tabs.includes(s.section)?s.section:tabs[0],list=arr(dict[p])
 let main=''
 if(id===221){
 let set=db.settings[p]||{}
 main=saveWrap('<div class="fieldgrid">'+list.map(k=>typeof set[k]==='boolean'||(p!=='基本'&&!/率|天|阈值|数量|取值|上限|币别|月份|主题色|自定义官网|容忍/.test(k))?'<label class="toggle"><span>'+h(k)+'</span><input type="checkbox" name="'+h(k)+'" '+(set[k]?'checked':'')+'></label>':field(k,set[k])).join('')+'</div>'+formEnd('保存设置'))
 }else main='<div class="tiles">'+list.map((n,i)=>button('config',n,'<i class="paint '+tones[i%6]+'">'+I(id===169?'GitBranch':id===189?'ScanLine':'Layers3',22)+'</i><div><strong>'+h(n)+'</strong><small>'+(id===222?'未连接':id===169?'审批流设置':'扫描配置')+'</small></div>'+I('ChevronRight',16),'','','data-x="'+h(p)+'"')).join('')+'</div>'
 return '<div class="card">'+tabsOf(tabs,p)+'<div class="formpad">'+note(id===222?'本地版仅展示应用目录，未连接第三方服务。':id===221?'本地保存设定。收货确认、审单和签收后关闭工单参与演示流程，账号和安全选项需要服务端支持。':'可在本机保存配置。审批流不向外部发送通知。')+main+'</div></div>'
}
function setupItem(name,p){
 if(current===222)return external(name)
 let scan=current===189,k=scan?'扫描'+(p==='国际物流'?1:36)+name:'审批'+name
 simpleForm(name,scan?'默认仓库 必填重量 必填尺寸 允许重复扫描 备注':'启用 审核人 复核人 抄送人 备注',db.settings[k]||{},[],v=>{db.settings[k]=v;saveAct('保存配置',name)})
}

