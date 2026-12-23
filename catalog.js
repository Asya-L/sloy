'use strict';
function renderCatalog(){
  const titles={printer:'Мои принтеры',cube:'Каталог изделий',spool:'Материалы',orders:'Заказы'}
  $('#main').innerHTML=`<section class="hero compact"><div><h1>${titles[page]}</h1>${btn('new','Добавить '+names[page],'plus','btn solid')}</div></section>
     ${page==='orders'?orderMetrics():''}
     <div class="toolbar"><label class="control search">${icon('search')}<input type="search" placeholder="Поиск по названию" id="search" aria-label="Поиск по названию" value="${esc(query)}"></label>
     ${page==='cube'?btn('filter',filter==='all'?'Только с отличиями':'Показать все','adjust','btn'):''}
     ${page==='orders'?select('Статус','status-filter',[{id:'all',name:'Все статусы'},...statuses],filter):''}</div>
     <section id="items"></section>`
  renderItems()
}
function renderItems(){
  const list=db[tables[page]].filter(item=>{
    if(page==='cube'&&filter==='diff'&&(!item.orig||round(item.orig.sum)===round(price(item,db).unit)))return false
    if(page==='orders'&&filter!=='all'&&item.status!==filter)return false
    return (item.name+' '+(item.notes||'')).toLowerCase().includes(query.trim().toLowerCase())
  })
  const title={printer:'Добавьте первый принтер',spool:'Добавьте первую закупку',cube:'Сохраните первое изделие',orders:'Оформите первый заказ'}
  const isEmpty=db[tables[page]].length===0
  $('#items').innerHTML=list.length?`<div class="grid ${page}">${list.map(card).join('')}</div>`:
    `<div class="empty card">${icon(page,40)}<h2>${!isEmpty?'Ничего не найдено':title[page]}</h2>${!isEmpty?btn('clear-search','Сбросить фильтры','reset'):btn('new','Добавить '+names[page],'plus','btn pale')}</div>`
}
const dataId=x=>`data-id="${esc(x.id)}"`
function card(x){
  const attrs=dataId(x)
  const actions=`<div class="actions">${ib('edit','Изменить','edit',attrs)}${ib('delete','Удалить','bin',attrs)}</div>`
  const heading=`<div class="line"><h3>${page==='spool'?swatch(x.color):icon(page,21)}${esc(x.name)}</h3>${actions}</div>`
  const detail=(label,value)=>`<div class="line detail"><span>${label}</span><b>${value}</b></div>`
  const calc=btn('use','В расчёт','calc','btn pale',attrs)
  if(page==='printer')return `<article class="card">${heading}<div class="big">${money(energy(x)+wear(x))} <small>/ ч</small></div>
    ${detail('Стоимость',money(x.price))}${detail('Ресурс',fmt(x.life)+' ч')}${detail('Износ за час',money(wear(x)))}${detail('Электричество за час',money(energy(x)))}${detail('Расходники за шт.',money(x.cons))}
    <div class="bottom">${calc}</div></article>`
  if(page==='spool')return `<article class="card">${heading}<div class="big">${perGram(x)}</div>${x.lots.map((l,i)=>detail('Партия '+(i+1)+' · '+fmt(l.weight)+' г',money(l.price))).join('')}
    ${x.lots.length>1?detail('Всего '+fmt(sum(x.lots,l=>l.weight))+' г',money(sum(x.lots,l=>l.price))):''}
    <div class="bottom">${calc}${btn('buy','Закупка','plus','link',attrs)}</div></article>`
  if(page==='orders')return orderCard(x)
  const cost=price(x,db).unit
  const diff=x.orig&&round(cost)!==round(x.orig.sum)
  return `<article class="card"><div class="line"><h3>${esc(x.name)}</h3>${ib('delete','Удалить','bin',attrs)}</div>
     <p class="product-info">${x.parts.map(v=>swatch(lookup('spool',v.material)?.color)+esc(lookup('spool',v.material)?.name)+' · '+fmt(v.g)+' г').join('<br>')}</p>
     <p class="muted">${x.h} ч ${x.m} мин · ${esc(lookup('printer',x.printer)?.name)}</p>
     <div class="comparison"><div><small>За 1 шт.</small><b>${money(cost)}</b></div>
       ${x.orig?`<div><small>В таблице</small><b>${money(x.orig.sum)}</b></div>${ib('why','Подробнее о расчёте','info',attrs,'icon-btn '+(diff?'accent':''))}`:''}</div>
     <div class="bottom">${btn('use','Открыть','edit','btn pale',attrs)}${btn('order-product','В заказ','bag','link',attrs)}</div></article>`
}
function explain(x){
  const o=x.orig
  const old=money(o.sum)
  popup('Сверка с таблицей',`<h3>${esc(x.name)}</h3><p>Строка ${o.row} · В таблице ${old} за штуку, сейчас ${money(price(x,db).unit)}.</p>
    ${o.other?`<p>В исходной формуле использована цена «${esc(o.other)}». При переносе материал выбран по названию из столбца B.</p>`:''}
    ${o.avg?'<p>Белый PLA Rapid+ объединён по двум закупкам. Начальная цена за грамм равна 6 152 ₽ / 7 000 г.</p>':''}
    <p>Текущая стоимость зависит от выбранного принтера, закупок и изменений изделия. Сумма из таблицы сохранена на дату переноса.</p>
    ${btn('close','Понятно','','btn solid full')}`)
}
function pickProduct(){
  if(!db.products.length)return notify('В каталоге пока нет изделий. Сохраните первый расчёт.')
  popup('Из каталога',`<label class="control search">${icon('search')}<input id="pick-query" aria-label="Поиск" placeholder="Поиск изделия"></label><div id="pick-list"></div>`)
  updatePick('')
  $('#pick-query').focus()
}
function updatePick(q){
  $('#pick-list').innerHTML=db.products.filter(x=>x.name.toLowerCase().includes(q.toLowerCase())).map(x=>btn('use',`<span>${esc(x.name)}</span><b>${money(price(x,db).unit)}</b>${icon('right',16)}`,'','pick-row',dataId(x))).join('')||'<p>Изделие не найдено</p>'
}
function editor(type,item,idx=null,buy=false){
  editing={type,item,idx}
  const defaultP={name:'',price:0,life:4500,energyMode:'power',hourly:0,power:0,tariff:0,cons:0}
  const x=copy(item||(type==='printer'?defaultP:{name:'',color:'#9acbbc',lots:[{weight:1000,price:0}]}))
  if(buy)x.lots.push({weight:1000,price:0})
  const energyModes=[{id:'power',name:'По мощности и тарифу'},{id:'hour',name:'Фиксированная цена за час'}]
  let fields=field('Название','title',x.name,'',{type:'text',placeholder:type==='printer'?'Марка и модель':'Марка, тип пластика и цвет',attr:'required maxlength="100"'})
  if(type==='printer'){
    fields+=`<div class="two">${field('Стоимость принтера','price',x.price,'₽')}${field('Ресурс','life',x.life,'ч')}</div>${select('Электричество','energy-mode',energyModes,x.energyMode,icon('bolt',18))}
      <div id="power-fields" class="two" ${x.energyMode==='power'?'':'hidden'}>${field('Средняя мощность','power',x.power,'Вт')}${field('Тариф за кВт·ч','tariff',x.tariff,'₽')}</div>
      <div id="hour-field" ${x.energyMode==='hour'?'':'hidden'}>${field('Электричество за час','hourly',x.hourly,'₽')}</div>
      ${field('Расходники на одно изделие','cons',x.cons,'₽')}`
  }else{
    fields+=`<label class="line">Цвет филамента<input id="color" type="color" value="${cleanColor(x.color)}"></label>
      <div id="lots">${x.lots.map(lotRow).join('')}</div>${btn('add-lot','Добавить закупку','plus','link')}`
  }
  popup((item?'Изменить ':'Добавить ')+names[type],`<form id="edit-form">${fields}<p id="preview"></p><button class="btn solid full">Сохранить</button></form>`)
  preview()
  if(buy)$$('#lots input').at(-2).focus()
  else $('#title').focus()
}
function lotRow(lot,i){
  return `<div class="lot">${field('Масса партии','weight'+i,lot.weight,'г')}${field('Цена партии','price'+i,lot.price,'₽')}${ib('drop-lot','Убрать закупку','close')}</div>`
}
function readEditor(strict){
  const {type,item}=editing
  const data={id:item?.id||uid(),name:$('#title').value.trim()}
  if(strict&&!data.name)throw Error('Введите название.')
  const read=(el,min=0)=>strict?readNumber(el,1e9,min):num(el.value)
  if(type==='printer'){
    data.energyMode=$('#energy-mode').value
    for(const id of ['price','life','power','tariff','hourly','cons']){
      data[id]=read($('#'+id),id==='life'?.01:0)
    }
  }else{
    data.color=$('#color').value
    data.lots=$$('.lot').map(row=>{
      const [w,p]=$$('input',row)
      return {weight:read(w,.001),price:read(p)}
    })
  }
  return data
}
function preview(){
  const x=readEditor(false)
  $('#preview').textContent=editing.type==='printer'?`Износ и электричество · ${money(wear(x)+energy(x))}/ч`:`Средняя цена · ${perGram(x)}`
}
async function submitEditor(){
  const {type,item,idx}=editing
  const x=readEditor(true)
  if(!await save(next=>{
    const list=next[tables[type]]
    if(item)list[list.findIndex(y=>y.id===item.id)]=x
    else list.push(x)
  },'Сохранено'))return
  if(type==='printer'&&(!d.printer||idx!==null))d.printer=x.id
  if(type==='spool'&&(idx!==null||!d.parts[0].material))d.parts[idx??0].material=x.id
  modal.close()
  render()
}
function removeAsk(id){
  const obj=lookup(page,id)
  const uses=x=>page==='printer'?x.printer===id:x.parts.some(v=>v.material===id)
  const refs=['printer','spool'].includes(page)?db.products.filter(uses):[]
  if(refs.length){
    popup('Используется в каталоге',`<p>Перед удалением замените ${names[page]} в изделиях (${refs.length}).</p><p>${esc(refs.map(x=>x.name).join(', '))}</p>${btn('close','Понятно','','btn full')}`)
    return
  }
  popup('Удалить '+names[page]+'?',`<p>${esc(obj.name)}</p><div class="actions">${btn('close','Отмена')}${btn('remove','Удалить','bin','btn danger',dataId(obj))}</div>`)
}
async function removeItem(id){
  if(!await save(next=>{next[tables[page]]=next[tables[page]].filter(x=>x.id!==id)},'Удалено'))return
  if(page==='cube'&&d.id===id){delete d.id;delete d.orig}
  if(page==='printer'&&d.printer===id)d.printer=db.printers[0]?.id||''
  if(page==='spool')d.parts.forEach(v=>{if(v.material===id)v.material=db.materials[0]?.id||''})
  modal.close()
  render()
}
async function storeItem(asNew){
  checkDraft()
  const x=copy(d)
  if(asNew){delete x.id;delete x.orig}
  x.id=x.id||uid()
  if(!await save(next=>{
    const i=next.products.findIndex(y=>y.id===x.id)
    if(i<0)next.products.unshift(x)
    else next.products[i]=x
  },'Изделие сохранено'))return
  d=x
  render()
}

