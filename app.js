'use strict';
const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>Array.from(root.querySelectorAll(s))
const esc=s=>String(s??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const uid=()=>crypto.randomUUID()
const copy=x=>JSON.parse(JSON.stringify(x))
const rub=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})
const fmt=(x,n=4)=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:n})
const money=x=>rub.format(round(x))+' ₽'
const perGram=mat=>fmt(gramPrice(mat),6)+' ₽/г'
const cleanColor=c=>/^#[a-f\d]{6}$/i.test(c)?c:'#94c4bc'
const swatch=c=>`<span class="swatch" style="--swatch:${cleanColor(c)}"></span>`
const tabNames={calc:'Калькулятор',cube:'Изделия',orders:'Заказы',printer:'Принтеры',spool:'Материалы'}
const names={cube:'изделие',printer:'принтер',spool:'материал',orders:'заказ'}
const tables={cube:'products',printer:'printers',spool:'materials',orders:'orders'}
const lookup=(tab,id)=>db[tables[tab]].find(i=>i.id===id)
const btn=(a,t,ic='',cl='btn',data='')=>`<button type="button" class="${cl}" data-action="${a}" ${data}>${ic?icon(ic,18):''}${t}</button>`
const ib=(a,t,ic,attrs='',cl='icon-btn')=>btn(a,'',ic,cl,`aria-label="${esc(t)}" title="${esc(t)}" ${attrs}`)
function field(title,id,value,unit='',opt={}){
  const attr=opt.attr||''
  const type=opt.type||'decimal'
  const numeric=['decimal','numeric'].includes(type)
  const inputType=numeric?'text':type
  const val=numeric?String(value??'').replace('.',','):value
  return `<label class="field ${opt.cls||''}"><span>${title}</span><span class="control">${opt.icon?icon(opt.icon,18):''}<input id="${id}" name="${id}" type="${inputType}" value="${esc(val)}" ${numeric?`inputmode="${type}" data-number="${type}" maxlength="16"`:''} ${attr} placeholder="${esc(opt.placeholder??'')}">${unit?`<span class="unit">${unit}</span>`:''}</span></label>`
}
const option=(id,title,selected)=>`<option value="${esc(id)}" ${selected===id?'selected':''}>${esc(title)}</option>`
function select(title,id,opts,val,pre='',attr=''){
  return `<label class="field"><span>${title}</span><span class="control drop">${pre}<select id="${id}" name="${id}" ${attr}>${opts.map(o=>option(o.id,o.name,val)).join('')}</select>${icon('down',17)}</span></label>`
}
const amount=(id,n,what='Количество')=>`<div class="stepper">${ib('dec','Уменьшить','minus',`data-for="${id}"`)}<input type="text" inputmode="numeric" data-number="numeric" id="${id}" aria-label="${what}" maxlength="5" value="${esc(n)}">${ib('inc','Увеличить','plus',`data-for="${id}"`)}</div>`
const heading=(ic,title,end='',cl='')=>`<div class="line heading ${cl}"><h2><i class="tile">${icon(ic,20)}</i>${title}</h2>${end}</div>`
const modal=$('#modal')
let page='calc',auth={},db,d,params,advanced=false,query='',filter='all',busy=false,toastTimer,orderForm,editing
function notify(s){
  const el=$('#toast')
  el.textContent=s
  el.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>el.classList.remove('visible'),3500)
}
function popup(title,body,wide=false){
  modal.className=wide?'wide':''
  modal.innerHTML=`<div class="line dialog-head"><h2 id="modal-heading">${title}</h2>${ib('close','Закрыть','close')}</div>${body}<p role="alert" id="err" hidden></p>`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function error(msg){
  if(modal.open){
    $('#err').textContent=msg
    $('#err').hidden=false
    $('#err').scrollIntoView({block:'nearest'})
  }else notify(msg)
}
function start(data){
  auth={email:data.email,version:data.version}
  $('#header').hidden=false
  db=data.data
  moveConsumablesToProducts(db)
  page='calc'
  newDraft(db.products[0])
  render()
}
function newDraft(product){
  d=product?copy(product):{name:'',qty:1,printer:db.printers[0]?.id||'',h:0,m:0,parts:[{g:0,material:db.materials[0]?.id||''}],cons:0,extra:0,work:0,rate:0}
  params={...db.settings,paid:''}
  d.supplies??=[newSupply(num(d.cons))]
  advanced=!!(d.extra||d.work)
}
function go(key){
  page=key
  query=''
  filter='all'
  modal.close()
  render()
  window.scrollTo(0,0)
}
function render(){
  document.title=tabNames[page]+' · Слой'
  $('#header').innerHTML=`<button class="brand" data-action="home"><img src="./assets/logo.svg" alt="" width="43" height="43">Слой</button>
    <nav aria-label="Меню">${Object.entries(tabNames).map(([k,t])=>btn('page',`<span>${t}</span>`,k,'nav-item',`data-key="${k}" ${page===k?'aria-current="page"':''}`)).join('')}</nav>
    <div class="profile">${btn('account',`<span class="avatar">${esc(auth.email[0].toUpperCase())}</span><span class="email">${esc(auth.email.split('@')[0])}</span>${icon('down',16)}`,'','btn account')}</div>`
  $('#footer').innerHTML=`<span>Личный кабинет · Сохранение в облаке</span>${btn('account','Настройки','adjust','link')}`
  $('#footer').hidden=false
  if(page==='calc')renderCalc()
  else renderCatalog()
}
function supplyRows(){
  const rows=d.supplies.map((item,i)=>{
    const attr=(key,label)=>`data-supply="${key}" data-index="${i}" aria-label="${label}, позиция ${i+1}"`
    return `<div class="supply-row">
      ${field('Название','supply-name'+i,item.name,'',{type:'text',placeholder:'Например, магнит',cls:'supply-name',attr:`maxlength="100" ${attr('name','Название расходника')}`})}
      ${field('Кол-во','supply-qty'+i,item.qty,'',{attr:attr('qty','Количество на изделие')})}
      ${field('Цена за ед.',i?'cons'+i:'cons',item.price,'₽',{attr:attr('price','Цена за единицу')})}
      <div class="field supply-sum"><span>Сумма</span><output id="supply-sum${i}"></output></div>
      ${ib('drop-supply','Удалить расходник '+(i+1),'close',`data-index="${i}"`)}
    </div>`
  })
  return rows.join('')+(rows.length>1?`<div class="supply-footer">
    ${rows.length>2?btn('add-supply','Ещё расходник','plus','link'):''}
    <span>На изделие <b id="supply-total"></b></span>
  </div>`:'')
}
function changeSupplies(index){
  const adding=index===undefined
  if(adding)d.supplies.push(newSupply())
  else d.supplies.splice(index,1)
  $('#supplies').innerHTML=supplyRows()
  updateTotals()
  if(adding)$('#supply-name'+(d.supplies.length-1)).focus()
  else ($('#supply-name'+index)||$('#add-supply')).focus({preventScroll:true})
}
function renderCalc(){
  const p=lookup('printer',d.printer)
  const firstMaterial=db.materials[0]
  const u=price(d,db)
  const parts=d.parts.map((x,i)=>{
    const mat=lookup('spool',x.material)
    return `<div class="pair material-row"><div>${mat?select('Материал','mat'+i,[...db.materials,{id:'+',name:'＋ Добавить материал'}],x.material,swatch(mat.color),`data-index="${i}"`):addInline('spool','Материал',i)}</div>
      <div class="gram">${field('Расход','g'+i,x.g,'г',{attr:`data-index="${i}"`})}${d.parts.length>1?ib('drop-part','Убрать материал','close',`data-index="${i}"`):''}</div></div>`
  }).join('')
  $('#main').innerHTML=`<section class="hero"><div><h1>Калькулятор печати</h1><div class="actions">
    ${btn('fresh','Новый расчёт','plus','btn solid')}${btn('pick','Из каталога','folder')}</div></div></section>
  <div class="layout"><div class="column">
    <article class="card inputs">
      ${heading('adjust','Параметры печати',ib('reset','Сбросить изменения','reset'))}
      <div class="pair first-row">${field('Название изделия','pname',d.name,'',{type:'text',placeholder:'Например, ваза',attr:'maxlength="120"'})}
        <div class="field"><span>Количество, шт.</span>${amount('qty',d.qty)}</div></div>
      <div class="pair">${p?select('Принтер','printer',[...db.printers,{id:'+',name:'＋ Добавить принтер'}],d.printer,icon('printer')):addInline('printer','Принтер')}
        <div class="field duration"><span>Время на 1 шт.</span><div class="time">${field('Часы','hours',d.h,'ч',{type:'numeric',attr:'aria-label="Часы" maxlength="5"'})}${field('Минуты','minutes',d.m,'мин',{type:'numeric',attr:'aria-label="Минуты" maxlength="2"'})}</div></div></div>
      <div class="division"></div>
      <div class="line section"><h3>${icon('spool',21)}Филамент на 1 шт.</h3>${firstMaterial?btn('add-part','Ещё материал','plus','link'):''}</div>
      ${parts}
      <div class="division"></div>
      <div class="line section supply-heading"><h3>${icon('layers',21)}Расходники на 1 шт.</h3>${btn('add-supply','Добавить','plus','link','id="add-supply" aria-label="Добавить расходник"')}</div>
      <div id="supplies">${supplyRows()}</div>
      <details id="extras" ${advanced?'open':''}><summary><span>${icon('plus',18)}Дополнительные расходы</span>${icon('down',17)}</summary>
        <div class="extras">${field('Фурнитура, упаковка','extra',d.extra,'₽/шт.')}${field('Ручная работа','work',d.work,'мин/шт.')}${field('Ставка','rate',d.rate,'₽/ч')}</div></details>
      <div class="form-actions">${btn('store-item',d.id?'Сохранить изменения':'Сохранить изделие','save','btn pale')}${d.id?btn('copy-item','Сохранить как новое','','link'):''}</div>
    </article>
    </div>
    <div class="column side">
      <article class="card cost">
        <div class="cost-top"><div><h2>Себестоимость</h2><strong id="cost" aria-live="polite"></strong><p id="unit-price"></p></div><div class="ring" id="ring"></div></div>
        <div id="breakdown"></div>
        <div id="compare" ${d.orig?'':'hidden'}>${d.orig?`В таблице за 1 шт. <b>${money(d.orig.sum)}</b>${ib('why','Подробнее о расчёте','info')}`:''}</div>
      </article>
      <article class="card sale">
        ${heading('chart','Цена и прибыль',btn('rates','Настройки','adjust','icon-btn tip','aria-label="Настройки расчёта"'))}
        <div class="revenue">${field('Наценка','markup',params.markup,'%')}${field('Налог','tax',params.tax,'%')}${field('Цена продажи','paid',params.paid,'₽',{placeholder:rub.format(sale(u.total,params).suggested)})}</div>
        <div class="line detail"><span>Цена по наценке</span><button type="button" data-action="suggest" aria-label="Подставить цену по наценке" id="suggest" class="link"></button></div>
        <div class="line detail"><span>Сумма налога</span><b id="tax-amount"></b></div>
        <div class="line profit"><span>Чистая прибыль</span><b id="profit"></b></div>
        ${btn('make-order','Оформить заказ','bag','btn solid full')}
      </article>
    </div></div>`
  $('#extras').ontoggle=ev=>{advanced=ev.target.open}
  updateTotals()
}
function addInline(type,label,i=0){
  return `<div class="field"><span>${label}</span>${btn('inline','Добавить '+names[type],'plus','inline',`data-key="${type}" data-index="${i}"`)}</div>`
}
const costNames=['Филамент','Электроэнергия','Износ принтера','Расходники','Дополнительные расходы']
const colors=['#ec9c98','#80b8d7','#6bb5a4','#e9c374','#ac9bce']
function updateTotals(){
  const {total,unit,breakdown}=price(d,db)
  d.supplies.forEach((item,i)=>{$('#supply-sum'+i).textContent=money(lineCost(item))})
  if($('#supply-total'))$('#supply-total').textContent=money(suppliesCost(d))
  $('#cost').textContent=money(total)
  $('#cost').classList.toggle('long',total>=100000)
  $('#unit-price').textContent=d.qty>1?`${money(unit)} за 1 шт.  ×  ${d.qty}`:'за 1 изделие'
  $('#breakdown').innerHTML=breakdown.map((part,i)=>i===4&&!part?'':`<div class="line detail"><span><i class="dot" style="background:${colors[i]}"></i>${costNames[i]}</span><b>${money(part)}</b></div>`).join('')
  let pos=0
  const arcs=breakdown.map((part,i)=>{
    if(!total||!part)return ''
    const pct=part/total*100
    const gap=Math.min(.65,pct*.15)
    const arc=`<circle cx="64" cy="64" r="52" pathLength="100" stroke="${colors[i]}" stroke-dasharray="${pct-gap} ${100-pct+gap}" stroke-dashoffset="${-pos-gap/2}" transform="rotate(-90 64 64)"/>`
    pos+=pct
    return arc
  })
  $('#ring').innerHTML=`<svg viewBox="0 0 128 128" fill="none" stroke-width="16" aria-hidden="true"><circle cx="64" cy="64" r="52" stroke="#f8f6ec"/>${arcs.join('')}</svg>${icon('layers',31)}`
  const out=sale(total,params)
  $('#paid').placeholder=rub.format(out.suggested)
  $('#suggest').textContent=money(out.suggested)
  $('#tax-amount').textContent=money(out.tax)
  $('#profit').textContent=money(out.profit)
  $('#profit').classList.toggle('loss',out.profit<0)
}
function readNumber(el,limit=1e8,min=0){
  const raw=el.value.trim().replace(',','.')
  const ok=(el.dataset.number==='numeric'?/^\d+$/:/^(?:\d+(?:\.\d*)?|\.\d+)$/).test(raw)
  if(!ok||Number(raw)>limit||Number(raw)<min) {
    el.focus()
    throw Error('Введите число от '+fmt(min)+' до '+fmt(limit)+'.')
  }
  return Number(raw)
}
function checkDraft(withSale=false){
  d.name=d.name.trim()
  if(!d.name){$('#pname').focus();throw Error('Укажите название изделия.')}
  if(!lookup('printer',d.printer))throw Error('Сначала добавьте принтер.')
  readNumber($('#qty'),99999,1)
  readNumber($('#hours'),99999)
  readNumber($('#minutes'),59)
  d.parts.forEach((v,i)=>{
    if(!lookup('spool',v.material))throw Error('Сначала добавьте материал.')
    readNumber($('#g'+i),1e7,.001)
  })
  for(const input of $$('#supplies input[data-number]')){
    if(input.dataset.supply==='qty')readNumber(input,1e8,0)
    else if(input.value!=='')readNumber(input)
  }
  for(const id of ['extra','rate','work'])if($('#'+id).value!=='')readNumber($('#'+id))
  if(withSale)validateSale('')
}
function validateSale(pref){
  readNumber($('#'+pref+'tax'),100)
  readNumber($('#'+pref+'markup'),100000)
  if($('#'+pref+'paid').value!=='')readNumber($('#'+pref+'paid'),1e12)
}
function updateCalcInput(el){
  const key=el.id
  let value=num(el.value)
  if(key==='pname')d.name=el.value
  else if(['tax','markup','paid'].includes(key))params[key]=el.value===''&&key==='paid'?'':Math.max(0,value)
  else if(key==='qty')d.qty=Math.min(99999,Math.max(1,Math.trunc(value)))
  else if(key==='hours')d.h=value
  else if(key==='minutes')d.m=value
  else if(/^g\d+$/.test(key))d.parts[el.dataset.index].g=value
  else if(el.dataset.supply){
    const item=d.supplies[Number(el.dataset.index)]
    if(el.dataset.supply==='name'){item.name=el.value;return}
    item[el.dataset.supply]=value
  }
  else if(['extra','work','rate'].includes(key))d[key]=value
  else return
  updateTotals()
}

