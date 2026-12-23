'use strict';
function rates(){
  popup('Настройки расчёта',`<form id="settings">
    <div class="two">${field('Наценка','pref-markup',db.settings.markup,'%')}${field('Налог','pref-tax',db.settings.tax,'%')}</div>
    <p>Эти значения будут подставляться в новые расчёты. Налог считается от цены продажи. Ставки можно изменить для отдельного заказа.</p>
    <p>Тариф на электричество задайте в карточке принтера. Расходники укажите в калькуляторе для каждого изделия.</p>
    ${btn('page','К принтерам','printer','link','data-key="printer"')}<button class="btn solid full">Сохранить</button></form>`)
}
async function handleClick(el){
  const {action:a,id,index,key}=el.dataset
  const i=Number(index)
  switch(a){
    case 'page':return go(key)
    case 'home':return go('calc')
    case 'close':return modal.close()
    case 'account':return account()
    case 'logout':return logout()
    case 'refresh':return loadWorkspace(currentUser)
    case 'access-mode':return gate(key,$('#email').value.trim())
    case 'show-password':return togglePassword(el)
    case 'rates':return rates()
    case 'fresh':newDraft();go('calc');$('#pname').focus();return
    case 'reset':newDraft(lookup('cube',d.id));renderCalc();return
    case 'pick':return pickProduct()
    case 'inc':case 'dec':{
      const input=$('#'+el.dataset.for)
      input.value=Math.min(99999,Math.max(1,Math.trunc(num(input.value))+(a==='inc'?1:-1)))
      input.dispatchEvent(new Event('input',{bubbles:true}));return
    }
    case 'add-supply':return changeSupplies()
    case 'drop-supply':return changeSupplies(i)
    case 'add-part':
      d.parts.push({material:(db.materials.find(t=>!d.parts.some(p=>p.material===t.id))||db.materials[0]).id,g:0})
      renderCalc();$('#g'+(d.parts.length-1)).select();return
    case 'drop-part':d.parts.splice(i,1);renderCalc();return
    case 'suggest':params.paid='';$('#paid').value='';updateTotals();return
    case 'store-item':return storeItem(false)
    case 'copy-item':return storeItem(true)
    case 'why':return explain(id?lookup('cube',id):d)
    case 'make-order':checkDraft(true);return openOrder(d)
    case 'order-product':return openOrder(lookup('cube',id))
    case 'edit-order':return openOrder(null,lookup('orders',id))
    case 'drop-line':orderForm.items.splice(i,1);return renderLines()
    case 'use-amount':$('#opaid').value='';return orderTotals()
    case 'clear-search':query='';filter='all';return renderCatalog()
    case 'filter':filter=filter==='all'?'diff':'all';return renderCatalog()
    case 'use':
      if(page==='printer')d.printer=id
      else if(page==='spool')d.parts[0].material=id
      else newDraft(lookup('cube',id))
      return go('calc')
    case 'new':
      if(page==='cube'){newDraft();return go('calc')}
      if(page==='orders')return openOrder()
      return editor(page)
    case 'edit':return editor(page,lookup(page,id))
    case 'inline':return editor(key,null,i)
    case 'buy':return editor('spool',lookup('spool',id),null,true)
    case 'add-lot':
      $('#lots').insertAdjacentHTML('beforeend',lotRow({weight:1000,price:0},Date.now()))
      $$('#lots input').at(-2).select();return preview()
    case 'drop-lot':
      if($$('.lot').length<2)throw Error('Оставьте хотя бы одну закупку.')
      el.closest('.lot').remove();return preview()
    case 'delete':return removeAsk(id)
    case 'remove':return removeItem(id)
  }
}
async function submit(form){
  switch(form.id){
    case 'edit-form':return submitEditor()
    case 'order-form':return submitOrder()
    case 'settings':{
      const settings={tax:readNumber($('#pref-tax'),100),markup:readNumber($('#pref-markup'),100000)}
      if(await save(next=>{next.settings=settings},'Настройки сохранены')){
        Object.assign(params,settings)
        modal.close();render()
      }
    }
  }
}
document.addEventListener('click',ev=>{
  const el=ev.target.closest('button[data-action]')
  if(el&&!busy)handleClick(el).catch(e=>error(e.message))
})
document.addEventListener('submit',async ev=>{
  ev.preventDefault()
  const form=ev.target
  if(form.id==='access')return handleAccess()
  if(busy||form.dataset.sending)return
  form.dataset.sending='1'
  try{await submit(form)}catch(e){error(e.message)}
  finally{delete form.dataset.sending}
})
document.addEventListener('input',ev=>{
  const el=ev.target
  if(el.closest('#access'))return
  if(el.dataset.number){
    let cleaned=el.value.replace(/[^\d.,]/g,'').replace(/([.,]\d*)[.,]/g,'$1')
    if(el.dataset.number==='numeric')cleaned=cleaned.split(/[.,]/)[0]
    if(cleaned!==el.value)el.value=cleaned
  }
  if(el.id==='search'){query=el.value;renderItems()}
  else if(el.id==='pick-query')updatePick(el.value)
  else if(el.closest('#edit-form'))preview()
  else if(el.closest('#order-form'))orderTotals()
  else if(page==='calc'&&el.closest('#main'))updateCalcInput(el)
})
document.addEventListener('change',ev=>{
  const el=ev.target
  if(el.id==='energy-mode'){
    $('#power-fields').hidden=el.value==='hour'
    $('#hour-field').hidden=el.value!=='hour'
    preview()
  }else if(el.id==='status-filter'){filter=el.value;renderItems()}
  else if(el.id==='printer'||/^mat\d+$/.test(el.id)){
    const printer=el.id==='printer',i=Number(el.dataset.index||0)
    if(el.value==='+'){
      el.value=printer?d.printer:d.parts[i].material
      editor(printer?'printer':'spool',null,i)
    }else{
      if(printer)d.printer=el.value
      else{d.parts[i].material=el.value;el.parentElement.querySelector('.swatch').style.setProperty('--swatch',cleanColor(lookup('spool',el.value).color))}
      updateTotals()
    }
  }else if(el.id==='add-order-item'&&el.value){
    orderForm.items.push(snapshot(lookup('cube',el.value)))
    el.value=''
    renderLines()
  }
})
document.addEventListener('focusin',ev=>{
  const el=ev.target
  if(el.dataset.number&&(el.value==='0'||el.dataset.supply==='qty'))el.select()
})
document.addEventListener('focusout',ev=>{
  const el=ev.target
  if(el.id==='minutes'&&num(el.value)>=60){
    d.h+=Math.floor(num(el.value)/60)
    d.m=num(el.value)%60
    $('#hours').value=d.h
    el.value=d.m
    updateTotals()
  }
})
if(typeof cloud==='undefined'){
  $('#main').textContent='Не удалось подключить модуль входа. Обновите страницу.'
}else{initAccess()}
