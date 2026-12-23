'use strict';
const statuses=[{id:'new',name:'Новый'},{id:'printing',name:'В печати'},{id:'done',name:'Выполнен'},{id:'cancel',name:'Отменён'}]
const today=()=>{const t=new Date();return new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function orderMetrics(){
  const done=db.orders.filter(x=>x.status==='done')
  return `<div class="metrics">${[['Выполнено заказов',done.length],['Выручка',money(sum(done,x=>x.paid))],['Чистая прибыль',money(sum(done,x=>x.profit))]].map(([label,val])=>`<div class="card">${label}<strong>${val}</strong></div>`).join('')}</div>`
}
function orderCard(x){
  const attrs=dataId(x)
  return `<article class="card">
   <div class="line"><h3>${esc(x.name)}</h3>${ib('delete','Удалить','bin',attrs)}</div>
   <div class="muted">${esc(x.date.split('-').reverse().join('.'))} · ${statuses.find(s=>s.id===x.status)?.name}</div>
   <div class="order-lines">${x.items.map(i=>`<div class="line detail"><span>${esc(i.name)} × ${i.qty}</span><b>${money(i.qty*i.unit)}</b></div>`).join('')}</div>
   <div class="line detail"><span>Себестоимость</span><b>${money(x.total)}</b></div>
   <div class="line detail"><span>Цена продажи</span><b>${money(x.paid)}</b></div>
   <div class="line detail"><span>Налог</span><b>${money(x.tax)}</b></div>
   <div class="line detail"><span>Прибыль</span><b>${money(x.profit)}</b></div>
   <div class="bottom">${btn('edit-order','Открыть заказ','orders','btn pale',attrs)}</div></article>`
}
function snapshot(x){
  return {name:x.name,qty:x.qty,unit:price(x,db).unit}
}
function openOrder(product,order){
  if(order)orderForm=copy(order)
  else{
    const x=product||db.products[0]
    if(!x){newDraft();go('calc');notify('Сначала рассчитайте изделие для заказа.');return}
    const options=x===d?params:{...db.settings,paid:''}
    orderForm={name:x.name,items:[snapshot(x)],date:today(),status:'new',notes:'',params:copy(options)}
  }
  const o=orderForm
  popup(o.id?'Заказ':'Оформить заказ',`<form id="order-form">
    ${field('Название заказа','oname',o.name,'',{type:'text',attr:'required maxlength="120"'})}
    <div class="two">${field('Дата','odate',o.date,'',{type:'date',attr:'required'})}${select('Статус','ostatus',statuses,o.status)}</div>
    <div><h3>Состав заказа</h3><div id="order-items"></div></div>
    ${db.products.length?select('Добавить изделие','add-order-item',[{name:'Выбрать из каталога',id:''},...db.products],''):''}
    <div class="revenue">${field('Наценка','omarkup',o.params.markup,'%')}${field('Налог','otax',o.params.tax,'%')}${field('Цена за всё','opaid',o.params.paid,'₽')}</div>
    <div class="summary-box" id="order-totals"></div>
    <label class="field"><span>Комментарий</span><textarea id="onotes" maxlength="1200" placeholder="Например, цвет или срок готовности">${esc(o.notes)}</textarea></label>
    <button class="btn solid full">Сохранить заказ</button></form>`,true)
  renderLines()
}
function renderLines(){
  $('#order-items').innerHTML=orderForm.items.map((x,i)=>`<div class="row-order"><span>${esc(x.name)}<small>${money(x.unit)} за 1 шт.</small></span>${amount('oq'+i,x.qty)}${orderForm.items.length>1?ib('drop-line','Убрать изделие','close',`data-index="${i}"`):''}</div>`).join('')
  orderTotals()
}
function orderTotals(){
  const o=orderForm
  o.items.forEach((v,i)=>{v.qty=Math.max(1,Math.trunc(num($('#oq'+i).value)))})
  o.params={markup:num($('#omarkup').value),paid:$('#opaid').value===''?'':num($('#opaid').value),tax:num($('#otax').value)}
  const total=sum(o.items,x=>x.unit*x.qty)
  Object.assign(o,{total:round(total)},sale(total,o.params))
  $('#opaid').placeholder=rub.format(o.suggested)
  $('#order-totals').innerHTML=`<div class="line detail"><span>Себестоимость</span><b>${money(total)}</b></div>
    <div class="line detail"><span>Цена по наценке</span>${btn('use-amount',money(o.suggested),'','link')}</div>
    <div class="line detail"><span>Налог</span><b>${money(o.tax)}</b></div>
    <div class="line profit"><span>Чистая прибыль</span><b>${money(o.profit)}</b></div>`
}
async function submitOrder(){
  const o=orderForm
  o.name=$('#oname').value.trim()
  if(!o.name)throw Error('Введите название заказа.')
  o.items.forEach((v,i)=>readNumber($('#oq'+i),99999,1))
  validateSale('o')
  orderTotals()
  o.date=$('#odate').value
  o.status=$('#ostatus').value
  o.notes=$('#onotes').value.trim()
  o.id=o.id||uid()
  if(await save(next=>{
    const i=next.orders.findIndex(v=>v.id===o.id)
    if(i===-1)next.orders.unshift(o)
    else next.orders[i]=o
    next.orders.sort((a,b)=>b.date.localeCompare(a.date))
  },'Заказ сохранён'))go('orders')
}

