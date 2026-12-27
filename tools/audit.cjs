// Exercise command routing in memory. Each branch gets a fresh test record.
const fs=require('node:fs')
const code=['catalog','schema','data','shell','home','list','forms','work','reports'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
const check=String.raw`
const no=()=>{}
const fake={_id:'tmp',状态:'待审核',客户:'样例',件数:5,原币金额:10,运单号:'X'}
function clearQuery(){}
function importFile(){outcome='CSV'}
function fileModal(){outcome='附件'}
function exportRows(){outcome='CSV'}
function printRows(){outcome='打印'}
function download(){}
modal=()=>{outcome='表单'};closePop=no;render=no;saveAct=()=>{outcome='本地'};toast=()=>{outcome='状态检查'};external=()=>{outcome='外部'};unavailable=()=>{outcome='待补'};openPage=()=>{outcome='导航'}
let sample=db,orig,all=[],outcome='',errors=0
for(let m of meta.slice(1)){
 const actions=unique([...m.tools,...(m.tools.includes('更多操作')?moreOrder:[])]).filter(x=>x!=='更多操作')
 for(let t of actions){
 try{
 current=m.id;states={};db=structuredClone(sample);let st=state()
 let first=source(current)[0]||{...fake};st.match=[first];st.checked.add(first._id)
 outcome='';tool(t);all.push([current,m.name,t,outcome||'—'])
 }catch(e){errors++;console.error(current,t,e.message)}
 }
}
let stats={}
for(let [i,name,t,tag] of all){stats[tag]=(stats[tag]||0)+1;if(tag==='待补'||tag==='—')console.log(i,name,t,tag)}
console.log(stats,all.length,errors+' errors')
if(errors) process.exitCode=1
`
new Function('localStorage',code.replace('const external=', 'let external=').replace('const unavailable=', 'let unavailable=')+'\n'+check)({getItem:()=>null,setItem:()=>{}})

