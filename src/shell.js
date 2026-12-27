const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const I=(name,sz=17)=>'<svg class="ico" width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" aria-hidden="true"><use href="#ico-'+name+'"/></svg>'
const button=(a,v,label,icon,cls='',more='')=>'<button type="button" class="'+cls+'" data-a="'+a+'" data-v="'+h(v)+'" '+more+'>'+(icon?I(icon):'')+label+'</button>'
const B=(a,v,label,icon,cls='',x='')=>button(a,v,h(label),icon,'btn '+cls,'data-x="'+h(x)+'"')
const ib=(a,v,icon,title,cls='')=>button(a,v,'',icon,'ib '+cls,'title="'+h(title)+'" aria-label="'+h(title)+'"')
const jump=(id,label,icon,cls='',x='')=>button('goto',id,h(label||detailOf(id).name),icon,cls,'data-x="'+h(x)+'"')
const opts=(items,value='')=>items.map(k=>'<option '+(String(k)===String(value)?'selected':'')+' value="'+h(k)+'">'+h(k)+'</option>').join('')
const input=(key,init='',placeholder='',type='text',extra='')=>'<input type="'+type+'" name="'+h(key)+'" value="'+h(init)+'" placeholder="'+h(placeholder)+'" autocomplete="off" '+extra+'>'
const sel=(key,list,value='',extra='')=>'<select name="'+h(key)+'" '+extra+'>'+opts(list,value)+'</select>'
const tabsOf=(items,selected,action='section')=>'<div class="subtabs">'+items.map(t=>button(action,t,h(t),'',t===selected?'on':'')).join('')+'</div>'
const card=(name,html,extra='',cls='')=>'<section class="card '+cls+'"><div class="card-h"><h3>'+h(name)+'</h3>'+extra+'</div>'+html+'</section>'
const empty=(s='暂无数据')=>'<div class="empty">'+I('Inbox',32)+h(s)+'</div>'
const paths=m=>[m.zone<5?'业务':'',m.mod,m.group].filter(Boolean).join('  /  ')
const unique=list=>[...new Set(list.filter(x=>x!==''&&x!=null))]
const tones=['blue','jade','violet','orange','rose','sky']
const badge=(s)=>'<span class="pill '+(/拒|异常|扣件|退货|不通过|未通过|驳回|失败|逾期/.test(s)?'rose':/已签收|完成|已确认|已审核|已完结|生效中|启用|通过|已核销|已支付|已转化|已激活|已关闭/.test(s)?'jade':/已出库|待签收|运输中|配柜中|待提货|待跟进|已制单|跟进中/.test(s)?'blue':/待|预警|未审核|部分/.test(s)?'orange':'slate')+'">'+h(s)+'</span>'
const logo='<svg width="36" height="36" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lg" x1=".25" x2=".65" y1="0" y2="1"><stop stop-color="#49bcff"/><stop offset=".52" stop-color="#2082ff"/><stop offset="1" stop-color="#1852de"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lg)"/><path fill="#fff" d="M5 18 34 7 23 34 17.4 23.5 29 12 14.2 21.8Z"/><path fill="#a0e5ff" d="M14.2 21.8 29 12 17.4 23.5 14.2 31Z"/><path fill="#e1f4ff" d="m14.2 31 3.2-7.5 2 3.8Z"/></svg>'
const appearanceKey='jy.appearance.v1'
function setAppearance(mode,save=false){
 document.body.classList.toggle('solid',mode==='solid')
 if(save)try{localStorage.setItem(appearanceKey,mode)}catch{toast('浏览器未能保存外观设置，本次使用仍有效')}
}
try{setAppearance(localStorage.getItem(appearanceKey))}catch{}
function appearanceMenu(el){
 const solid=document.body.classList.contains('solid')
 pop('<h3>界面外观</h3>'+[['glass','轻磨砂','Layers3'],['solid','纯色','Square']].map(([key,name,icon])=>{
  const on=(key==='solid')===solid
  return button('appearance',key,name+(on?I('Check',16):''),icon,'appearance'+(on?' chosen':''),'aria-pressed="'+on+'"')
 }).join(''),el)
 $('#popup .chosen')?.focus()
}
function hideMenu(){
 document.body.classList.remove('expanded')
 if(innerWidth<=690&&$('#side').contains(document.activeElement))$('#top [data-a=collapse]')?.focus()
}
function lockBackground(lock){
 for(const el of [$('#workspace'),$('#side')])el.inert=lock
}
function trapDialogTab(e){
 const controls=$$('.modal :is(button,input,select,textarea,a[href],[tabindex])').filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length)
 const next=e.shiftKey?controls.at(-1):controls[0]
 if(next&&(document.activeElement===(e.shiftKey?controls[0]:controls.at(-1))||!$('.modal').contains(document.activeElement))){e.preventDefault();next.focus()}
}
let current=0,opened=[0],states={},collapsed=false,fly=-1,flyZone=0,toastID,drawerSubmit,restoreFocus
const state=(id=current)=>states[id]??=( {q:'',filter:{},status:'全部',section:'',checked:new Set(),pg:1,size:25,sort:'',dir:1} )
function toast(s){$('#toast').textContent=s;$('#toast').className='show';clearTimeout(toastID);toastID=setTimeout(()=>$('#toast').className='',3200)}
function closePop(){fly=-1;$('#popup').innerHTML='';$$('.hover').forEach(el=>el.classList.remove('hover'))}
function closeModal(){drawerSubmit=null;lockBackground(false);$('#overlay').innerHTML='';restoreFocus?.focus?.({preventScroll:true});restoreFocus=null}
function modal(name,html,submit,ok='保存',size='',sub=''){
 if(!$('.modal'))restoreFocus=document.activeElement;closePop();lockBackground(true);drawerSubmit=submit
 $('#overlay').innerHTML=`<div class="shade"><section role="dialog" aria-modal="true" aria-label="${h(name)}" class="modal ${size}"><header><div><h2>${h(name)}</h2>${sub?'<small>'+h(sub)+'</small>':''}</div>${ib('cancel','','X','关闭')}</header><form id="dialogForm"><div class="modalBody">${html}</div>${submit?'<footer>'+B('cancel','','取消')+'<button class="btn primary">'+h(ok)+'</button></footer>':''}</form></section></div>`
 $('#dialogForm').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),fn=drawerSubmit;if(fn){const result=await fn(Object.fromEntries(fd),fd);if(result!==false&&drawerSubmit===fn)closeModal()}}
 const first=$('#dialogForm input:not([type=hidden],[type=checkbox],[readonly],[disabled])')
 ;(first||$('.modal [data-a=cancel]')).focus({preventScroll:true})
}
function confirmIt(n,s,fn,ok='确定'){modal(n,'<div class="confirm">'+h(s)+'</div>',fn,ok,'sm')}
function saveAct(name,ref='',id=current){auditLog(name,ref,id);const good=write();state().checked.clear();render();if(good)toast(name+'成功'+(ref?' · '+ref:''))}
function shell(){
 document.body.classList.toggle('fold',collapsed)
 const active=meta[current]?.zone
 const topBtn=(id,ico)=>jump(id,'',ico,'navrow '+(current===id?'active':''));const flat=(id,ico)=>button('goto',id,'<span>'+detailOf(id).name+'</span>',ico,'navrow '+(current===id?'active':''),'title="'+detailOf(id).name+'"')
 $('#side').innerHTML=`<button class="logo" data-a="goto" data-v="0" aria-label="JY国际物流系统 · 工作台">${logo}<span>JY国际物流系统</span></button><button class="curtain" data-a="collapse" aria-label="收起菜单" tabindex="-1"></button><div class="sidebody">${flat(0,'LayoutDashboard')}${flat(-1,'GitBranch')}<div class="navtitle">功能模块</div>
 ${nav.map(([name,icon,z,abbr])=>button('nav',z,'<span>'+name+'<small>'+(abbr||'')+'</small></span>'+I('ChevronRight',15),icon,'navrow module '+(active===z||z===0&&active<5?'active':''),'title="'+name+'"')).join('')}
 <div class="navtitle">常用功能${ib('favorites','','Plus','管理常用功能')}</div><div class="favorites">${db.favs.map(id=>button('goto',id,'<span>'+meta[id].name+'</span>',({12:'ClipboardList',68:'Calculator',141:'ContactRound',20:'Route'})[id]||'Star','navrow shortcut '+(current===id?'active':''),'title="'+paths(meta[id])+' / '+meta[id].name+'"')).join('')}</div></div>
 <div class="navfoot">${button('goto',-2,'<span>本地演示版</span>'+I('ChevronRight',14),'Database','navrow','title="本地数据管理"')}</div>`
 $('#top').innerHTML=`${ib('collapse','','PanelLeft','展开或收起菜单')}<div class="tabs">${opened.map(i=>'<div class="tab '+(current===i?'active':'')+'">'+jump(i,detailOf(i).name,i===0?'LayoutDashboard':'','tabbtn')+(i?ib('close',i,'X','关闭页签'):'')+'</div>').join('')}</div>
 <div class="headright">${button('search','','<span>搜索功能 / 单号</span><kbd>Ctrl F</kbd>','Search','searchbar','title="全局搜索" aria-label="全局搜索"')}${ib('goto',-4,'ListChecks','目录核对')}${ib('looks','','Palette','界面外观')}${ib('full','','Maximize','全屏')}${button('notice','',rows(166).some(o=>!db.read.includes(o._id))?'<i class="redDot"></i>':'','Bell','ib','title="消息中心" aria-label="消息中心"')}<button class="user" data-a="user" aria-label="管理员菜单"><b>JY</b><span>管理员</span>${I('ChevronDown',14)}</button></div>`
 $('#top .tab.active')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function pop(html,el,fixed=false){
 closePop();const p=$('#popup');p.innerHTML='<div class="pop '+(fixed?'big':'')+'">'+html+'</div>';const box=p.firstElementChild,r=el.getBoundingClientRect()
 box.style.left=Math.max(6,Math.min(innerWidth-box.offsetWidth-9,r.left))+'px'
 box.style.top=(r.bottom+box.offsetHeight+10>innerHeight?Math.max(8,r.top-box.offsetHeight-4):r.bottom+5)+'px'
}
function navMenu(z,sub){
 closePop();fly=z;flyZone=sub??(z===0?(meta[current]?.zone<5?meta[current].zone:0):z)
 const link=$('[data-a=nav][data-v="'+z+'"]');link.classList.add('hover')
 const head=z===0?'<div class="subnav">'+spaces.slice(0,5).map(([a,b,s,ab,icon],i)=>button('sub',i,s+'<small>'+ab+'</small>',icon,flyZone===i?'active':'')).join('')+'</div>':''
 const suite=meta.filter(m=>m?.zone===flyZone)
 const groups=unique(suite.map(m=>m.group))
 $('#popup').innerHTML=`<div class="flyout">${head}<div class="flybody"><div class="flex"><h3>${suite[0].mod} <small>${suite[0].prefix}</small></h3>${ib('dismiss','','X','关闭菜单')}</div>${groups.map(g=>'<h4>'+g+'</h4><div class="gridmenu">'+suite.filter(m=>m.group===g).map(m=>'<div class="menulink '+(current===m.id?'active':'')+'">'+jump(m.id)+ib('fav',m.id,'Star','收藏',db.favs.includes(m.id)?'starred':'')+'</div>').join('')+'</div>').join('')}</div></div>`
}
function openPage(id,x='',args={}){
 if(!detailOf(id))return
 if($('#workForm')&&opened.includes(current)&&[2,6,10,49].includes(current)&&current!==id)state().draft={...state().draft,...Object.fromEntries(new FormData($('#workForm')))}
 hideMenu();closePop();closeModal();if(!opened.includes(id))opened.push(id)
 current=id;let st=state()
 if(x){st.pg=1;st.checked.clear();st.q='';st.filter={};st.status=(x==='在途'||meta[id]?.status?.includes(x))?x:'全部';st.section=x;st.from=st.to='';st.draft=null;st.way=''}
 Object.assign(st,args)
 if(x==='今日'){st.from=st.to=today()}
 document.title=detailOf(id).name+' · '+title
 render();$('#main').scrollTop=0
}
function render(){
 shell();let content,m=meta[current]
 try{
 if(current===0)content=home()
 else if(current===-1)content=flowPage()
 else if(current===-2)content=manage()
 else if(current===-4)content=reviewCatalog()
 else if([50,66].includes(current))content=card(m.name,empty('开发中…'))
 else if([132,177,178,-3].includes(current))content=board(current)
 else if([1,2,6,8,10,13,19,20,36,39,44,46,47,49,55,68,169,189,221,222].includes(current))content=special(current)
 else content=listPage(current)
 $('#main').innerHTML=content
 // 横向状态栏有溢出时，确保从地图等入口传入的选中项可见。
 for(const tab of $$('#main .subtabs .on')){
  const strip=tab.parentElement,overflow=strip.scrollWidth-strip.clientWidth
  if(overflow>0){
   const x=tab.getBoundingClientRect().left-strip.getBoundingClientRect().left
   strip.scrollLeft=Math.max(0,Math.min(overflow,x+(tab.offsetWidth-strip.clientWidth)/2))
  }
 }
 if([1,36].includes(current))$('#scanInput')?.focus()
 }catch(e){console.error(e);$('#main').innerHTML=empty('页面加载失败 · '+e.message);throw e}
}
function headBlock(m,extra=''){
 return '<div class="heading"><div><h1>'+m.name+'</h1><div class="path">'+paths(m)+'</div></div><div class="actions">'+extra+ib('fav',m.id,'Star','收藏',db.favs.includes(m.id)?'starred':'')+ib('guide',m.id,'CircleHelp','功能说明')+'</div></div>'
}
function searchBox(favorite=false){
 modal(favorite?'管理常用功能':'全局搜索','<div class="find">'+I('Search',20)+input('search','','输入功能名称、文档编号或运单号','text','aria-label="搜索功能或运单"')+'</div><div id="found"></div>',null,'','searchModal')
 const fill=()=>{
 const q=$('#dialogForm [name=search]').value.trim().toLowerCase(),yes=s=>String(s).toLowerCase().includes(q)
 let menus=meta.filter(m=>m&&[m.name,m.mod,m.group,m.prefix,String(m.id).padStart(3,'0'),({12:'ydgl',1:'sm',10:'xd',68:'cj',141:'khzl',20:'gjcx',167:'gdgl',2:'xcsh'})[m.id]||''].some(yes))
 if(!q)menus=[...db.favs.map(i=>meta[i]),...menus.filter(m=>!db.favs.includes(m.id))]
 const exact=/^\d{3}$/.test(q)&&!!meta[Number(q)]
 if(exact)menus=[meta[Number(q)]]
 let results=q&&!favorite&&!exact?rows(12).filter(o=>[o.运单号,o.客户单号,o.转单号,o.客户名称].some(t=>t&&yes(t))).slice(0,12):[]
 $('#found').innerHTML=(results.map(o=>button('order',o._id,h(o.运单号)+' <small>'+h(o.客户名称)+' · '+h(o.目的地)+'</small>','Package')).join('')+menus.map(m=>button(favorite?'chooseFav':'goto',m.id,'<span>'+m.name+'</span><small>'+paths(m)+'</small>'+((favorite&&db.favs.includes(m.id))?I('Check'):''),favorite?'Star':spaces[m.zone][4],favorite&&db.favs.includes(m.id)?'chosen':'')).join(''))||empty('没有找到匹配的功能或运单')
 }
 const el=$('#dialogForm [name=search]');el.oninput=fill;el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#found button')?.click()}};fill()
}

