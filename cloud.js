'use strict';
const workspaceTable='sloy_workspaces'
const conflict='Расчёты уже изменились на другом устройстве. В меню профиля выберите «Обновить данные».'
let emailForCode='',resendUntil=0,limitTimer,currentUser=null
const emptyDB=()=>({printers:[],materials:[],products:[],orders:[],settings:{tax:0,markup:100}})
function dataError(e){
  if(e?.code==='23505')return Error(conflict)
  if(e?.code==='23514'||e?.status===413)return Error('Данные слишком велики или имеют неверный формат.')
  if(e?.code==='42501'||e?.code==='PGRST301'||e?.code==='PGRST303')return Error('Сеанс истёк. Войдите по коду ещё раз.')
  return Error('Не удалось связаться с базой. Проверьте подключение и повторите попытку.')
}
async function loadWorkspace(user){
  const {data:row,error:e}=await cloud.from(workspaceTable).select('version,data').eq('user_id',user.id).maybeSingle()
  if(e)throw dataError(e)
  if(currentUser?.id!==user.id)return
  modal.close()
  query='';filter='all'
  start({email:user.email,version:row?.version||0,data:row?.data||emptyDB()})
  window.scrollTo(0,0)
}
async function save(fn,msg){
  if(busy)return false
  const user=currentUser
  if(!user||auth.email!==user.email)throw Error('Войдите в личный кабинет.')
  const updated=copy(db),version=auth.version
  fn(updated)
  busy=true
  try{
    const body={data:updated,version:version+1}
    const table=cloud.from(workspaceTable)
    const operation=version===0?table.insert({...body,user_id:user.id}):table.update(body).eq('user_id',user.id).eq('version',version)
    const {data:row,error:e}=await operation.select('version').maybeSingle()
    if(e)throw dataError(e)
    if(!row)throw Error(conflict)
    if(currentUser!==user)return false
    auth.version=row.version
    db=updated
    if(msg)notify(msg)
    return true
  }finally{busy=false}
}
function account(){
  popup('Личный кабинет',`<h3>${esc(auth.email)}</h3><p>Данные хранятся в облаке. При обновлении или закрытии страницы нужно будет войти снова.</p>
    ${btn('refresh','Обновить данные','reset','pick-row')}${btn('rates','Настройки расчёта','adjust','pick-row')}${btn('logout','Выйти из кабинета','logout','pick-row')}`)
}
function otpMessage(e){
  if(e?.status===429||e?.code==='over_email_send_rate_limit')return 'Слишком много запросов. Попробуйте позже.'
  if(e?.code==='email_address_not_authorized'||e?.message?.includes('not authorized'))return 'Почтовый сервис пока не разрешает отправку на этот адрес. Обратитесь к владельцу приложения.'
  if(e?.code==='otp_expired'||e?.code==='otp_disabled'||e?.message?.includes('expired'))return 'Код неверный или уже истёк. Проверьте последнее письмо или запросите новый код.'
  if(e?.code==='email_address_invalid')return 'Проверьте адрес электронной почты.'
  if(e?.status>=500)return 'Почтовый сервис недоступен. Повторите позже.'
  return emailForCode?'Не удалось проверить код. Проверьте подключение и повторите попытку.':'Не удалось отправить код. Проверьте почту и подключение.'
}
function cooldown(){
  const el=$('#resend')
  if(!el)return clearInterval(limitTimer)
  const left=Math.ceil((resendUntil-Date.now())/1000)
  el.disabled=left>0
  el.textContent=left>0?`Новый код через ${left} с`:'Отправить ещё раз'
  if(left<=0)clearInterval(limitTimer)
}
function gate(message='',prefill=''){
  document.title='Слой · Вход в мастерскую'
  modal.close()
  modal.replaceChildren()
  clearInterval(limitTimer)
  $('#header').innerHTML=''
  $('#header').hidden=true
  $('#footer').hidden=true
  $('#footer').replaceChildren()
  $('#main').innerHTML=`<section class="gate">
    <article class="card gate-card">
      <div class="gate-art" aria-hidden="true"></div>
      <div class="gate-body">
        <div class="brand"><img src="./assets/logo.svg" alt="" width="43" height="43">Слой</div>
        <h1>${currentUser?'Открыть мастерскую':emailForCode?'Проверьте почту':'Вход в мастерскую'}</h1>
        <p>${currentUser?'Повторите загрузку ваших данных.':emailForCode?`Введите одноразовый код из письма на <b>${esc(emailForCode)}</b>.`:'Рассчитывайте стоимость 3D-печати и ведите заказы с любого устройства.'}</p>
        <form id="access" autocomplete="off">
          ${currentUser?'':emailForCode?
            field('Код из письма','code','','',{type:'text',placeholder:'Введите код',attr:'required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10"'}):
            field('Электронная почта','email',prefill,'',{type:'email',placeholder:'name@example.com',attr:'required maxlength="254" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false"'})}
          <button type="submit" class="btn solid full">${currentUser?'Обновить':emailForCode?'Войти':'Получить код'}${icon('right',18)}</button>
          <div class="login-error" role="alert" ${message?'':'hidden'}>${esc(message)}</div>
          ${currentUser?btn('logout','Выйти','logout','link'):emailForCode?`<div class="line">${btn('change-email','Другая почта','','link')}${btn('resend','Новый код','','link','id="resend"')}</div>`:
            '<small>Вход и регистрация по одноразовому коду. Пароль не нужен.</small>'}
        </form>
      </div>
    </article>
    </section>`
  if(!mailReady){
    $('#email').disabled=true
    $('#access button').disabled=true
    $('#access small').textContent='Отправка кодов пока не подключена. Вход временно недоступен.'
  }
  if(emailForCode&&!currentUser){
    $('#code').focus()
    limitTimer=setInterval(cooldown,1000);cooldown()
  }
}
function locked(message=''){
  currentUser=null
  emailForCode=''
  auth={}
  db=d=params=orderForm=editing=null
  query=''
  $('#toast').textContent=''
  $('#toast').classList.remove('visible')
  gate(message)
}
async function logout(){
  if(!currentUser)return
  locked()
  try{await cloud.auth.signOut({scope:'local'})}finally{location.replace(location.pathname)}
}
async function handleAccess(resend=false){
  const form=$('#access')
  if(!mailReady||!form||form.dataset.sending)return
  const feedback=$('.login-error',form)
  const submit=$('button[type="submit"]',form)
  const label=submit.innerHTML
  form.dataset.sending='1'
  feedback.hidden=true
  $$('button',form).forEach(b=>b.disabled=true)
  clearInterval(limitTimer)
  try{
    if(currentUser)return await loadWorkspace(currentUser)
    if(!emailForCode||resend){
      const email=resend?emailForCode:$('#email').value.trim().toLowerCase()
      submit.textContent='Отправляем код…'
      const {error:e}=await cloud.auth.signInWithOtp({email,options:{shouldCreateUser:true,emailRedirectTo:'https://asya-l.github.io/sloy/'}})
      if(e)throw Error(otpMessage(e))
      emailForCode=email
      resendUntil=Date.now()+60000
      gate()
    }else{
      const token=$('#code').value.trim()
      submit.textContent='Проверяем код…'
      const {data,error:e}=await cloud.auth.verifyOtp({email:emailForCode,token,type:'email'})
      if(e||!data?.session||!data.user?.email)throw Error(otpMessage(e))
      currentUser=data.user
      emailForCode=''
      try{await loadWorkspace(currentUser)}catch(e){gate(e.message)}
    }
  }catch(e){
    feedback.textContent=e.name==='TypeError'?'Проверьте подключение к интернету.':e.message
    feedback.hidden=false
  }finally{
    delete form.dataset.sending
    submit.innerHTML=label
    $$('button',form).forEach(b=>b.disabled=false)
    if(form.isConnected&&emailForCode){limitTimer=setInterval(cooldown,1000);cooldown()}
  }
}
cloud.auth.onAuthStateChange(event=>{
  if(event==='SIGNED_OUT'&&currentUser)locked('Сеанс завершён. Войдите снова.')
})
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
window.addEventListener('pagehide',()=>{if(currentUser)locked()})

