'use strict';
const workspaceTable='sloy_workspaces'
const conflict='Расчёты уже изменились на другом устройстве. В меню профиля выберите «Обновить данные».'
let currentUser=null
const emptyDB=()=>({printers:[],materials:[],products:[],orders:[],settings:{tax:0,markup:100}})
function dataError(e){
  if(e?.code==='23505')return Error(conflict)
  if(e?.code==='23514'||e?.status===413)return Error('Данные слишком велики или имеют неверный формат.')
  if(e?.code==='42501'||e?.code==='PGRST301'||e?.code==='PGRST303')return Error('Сеанс истёк. Войдите ещё раз.')
  return Error('Не удалось связаться с базой. Проверьте подключение и повторите попытку.')
}
async function loadWorkspace(user){
  const {data:row,error:e}=await cloud.from(workspaceTable).select('version,data').eq('user_id',user.id).maybeSingle()
  if(e)throw dataError(e)
  if(currentUser!==user)return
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
  popup('Личный кабинет',`<h3>${esc(auth.email)}</h3><p>Вход сохранён в этом браузере. На чужом устройстве нажмите «Выйти из кабинета», когда закончите работу.</p>
    ${btn('refresh','Обновить данные','reset','pick-row')}${btn('rates','Настройки расчёта','adjust','pick-row')}${btn('logout','Выйти из кабинета','logout','pick-row')}`)
}
const authReturn='https://asya-l.github.io/sloy/'
const expiredLink='Ссылка недействительна или устарела. Запросите новое письмо.'
function authMessage(e){
  if(e?.status===429)return 'Слишком много попыток. Подождите немного и попробуйте ещё раз.'
  if(e?.code==='email_address_not_authorized'||/not authorized/i.test(e?.message))return 'Отправка писем на этот адрес пока недоступна. Если у вас есть подтверждённый аккаунт «Читалки», войдите с его паролем.'
  if(e?.code==='invalid_credentials'||/invalid login credentials/i.test(e?.message))return 'Почта или пароль не подошли. Проверьте адрес и раскладку клавиатуры.'
  if(e?.code==='email_not_confirmed'||/email not confirmed/i.test(e?.message))return 'Сначала подтвердите адрес по ссылке из письма.'
  if(e?.code==='weak_password')return 'Выберите более длинный пароль с буквами и цифрами.'
  if(e?.code==='same_password')return 'Новый пароль должен отличаться от прежнего.'
  if(e?.code==='email_address_invalid')return 'Проверьте адрес электронной почты.'
  if(e?.code==='user_already_exists')return 'Попробуйте войти или восстановить пароль.'
  if(e?.code==='signup_disabled')return 'Регистрация сейчас закрыта. Войдите в существующий аккаунт.'
  if(e?.status>=500)return 'Сервис временно недоступен. Попробуйте позже.'
  return 'Не удалось выполнить запрос. Проверьте подключение и повторите попытку.'
}
function passwordField(mode){
  const login=mode==='login'
  return `<div class="field">
    <div class="line"><label for="password">${mode==='reset'?'Новый пароль':'Пароль'}</label>
    ${login?btn('access-mode','Забыли пароль?','','link','data-key="forgot"'):''}</div>
    <div class="control password-control">
      <input id="password" type="password" required autocomplete="${login?'current-password':'new-password'}"
        ${login?'placeholder="Введите пароль"':'minlength="6" placeholder="Минимум 6 символов"'} autocapitalize="off" spellcheck="false">
      ${ib('show-password','Показать пароль','eye','aria-controls="password"')}
    </div>
  </div>`
}
function togglePassword(el){
  const input=$('#password'),show=input.type==='password'
  input.type=show?'text':'password'
  el.title=show?'Скрыть пароль':'Показать пароль'
  el.setAttribute('aria-label',el.title)
  el.innerHTML=icon(show?'eyeOff':'eye',18)
}
function gate(mode='login',prefill='',message='',note=''){
  const [title,description,label]={
    login:['Вход в мастерскую','Подойдут почта и пароль от «Читалки».','Войти'],
    signup:['Создать аккаунт','Один аккаунт для «Слоя» и «Читалки». Письма для подтверждения почты пока получают только участники команды проекта.','Зарегистрироваться'],
    forgot:['Восстановить пароль','Укажите почту аккаунта. Ссылку для смены пароля пока могут получить только участники команды проекта.','Отправить ссылку'],
    reset:['Смена пароля',`Новый пароль для ${prefill} будет действовать и в «Читалке».`,'Сохранить пароль'],
    retry:['Открыть мастерскую','Повторите загрузку ваших данных.','Повторить']
  }[mode]
  document.title='Слой · '+title
  modal.close()
  modal.replaceChildren()
  $('#header').replaceChildren()
  $('#header').hidden=true
  $('#footer').hidden=true
  $('#footer').replaceChildren()
  const link=mode==='login'?`Нет аккаунта? ${btn('access-mode','Зарегистрироваться','','link','data-key="signup"')}`:
    mode==='retry'||mode==='reset'?btn('logout','Выйти','logout','link'):btn('access-mode','Вернуться ко входу','','link','data-key="login"')
  $('#main').innerHTML=`<section class="gate">
    <article class="card gate-card">
      <div class="gate-art" aria-hidden="true"></div>
      <div class="gate-body">
        <div class="brand"><img src="./assets/logo.svg" alt="" width="43" height="43">Слой</div>
        <h1>${title}</h1>
        <p>${esc(description)}</p>
        <form id="access" method="post" data-mode="${mode}">
          ${note?`<div class="login-note" role="status">${esc(note)}</div>`:''}
          ${['login','signup','forgot'].includes(mode)?
            field('Электронная почта','email',prefill,'',{type:'email',placeholder:'name@example.com',attr:'required maxlength="254" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false"'}):''}
          ${['login','signup','reset'].includes(mode)?passwordField(mode):''}
          <div class="login-error" role="alert" ${message?'':'hidden'}>${esc(message)}</div>
          <button type="submit" class="btn solid full">${label}${icon('right',18)}</button>
          <div class="access-links">${link}</div>
          ${mode==='login'?'<small>Вход сохранится в этом браузере до выхода из кабинета.</small>':''}
        </form>
      </div>
    </article>
    </section>`
}
function locked(message=''){
  currentUser=null
  auth={}
  db=d=params=orderForm=editing=null
  query=''
  $('#toast').textContent=''
  $('#toast').classList.remove('visible')
  gate('login','',message)
}
async function logout(){
  const activeAuth=$('#access')?.dataset.mode==='reset'?mailAuth:cloud.auth
  locked()
  $$('#access input,#access button').forEach(el=>el.disabled=true)
  try{await activeAuth.signOut({scope:'local'})}finally{location.replace(location.pathname)}
}
async function openWorkspace(user){
  currentUser=user
  const pass=$('#password')
  if(pass)pass.value=''
  try{await loadWorkspace(user)}catch(e){
    if(currentUser===user)gate('retry','',e.message)
  }
}
async function handleAccess(){
  const form=$('#access')
  if(!form||form.dataset.sending)return
  const mode=form.dataset.mode
  const feedback=$('.login-error',form)
  const submit=$('button[type="submit"]',form)
  const label=submit.innerHTML
  const email=$('#email',form)?.value.trim().toLowerCase()
  const password=$('#password',form)?.value
  form.dataset.sending='1'
  feedback.hidden=true
  $('.login-note',form)?.remove()
  $$('button,input',form).forEach(b=>b.disabled=true)
  submit.textContent=({login:'Входим…',signup:'Создаём аккаунт…',forgot:'Отправляем…',reset:'Сохраняем…',retry:'Загружаем…'})[mode]
  try{
    if(mode==='retry')return currentUser?await openWorkspace(currentUser):await restoreWorkspace()
    if(mode==='forgot'){
      const {error}=await cloud.auth.resetPasswordForEmail(email,{redirectTo:authReturn})
      if(error)throw error
      return gate('login',email,'','Если аккаунт существует, на почту придёт ссылка для смены пароля. Проверьте также папку «Спам».')
    }
    if(mode==='reset'){
      const {data,error}=await mailAuth.updateUser({password})
      if(error||!data?.user?.email)throw error
      if(!form.isConnected)return
      const {data:{session}}=await mailAuth.getSession()
      const result=session&&await cloud.auth.setSession(session)
      await mailAuth.dispose()
      if(!result?.data?.user)return gate('login',data.user.email,'','Пароль изменён. Войдите с новым паролем.')
      notify('Пароль изменён')
      return await openWorkspace(result.data.user)
    }
    const signup=mode==='signup'
    const {data,error}=signup?
      await cloud.auth.signUp({email,password,options:{emailRedirectTo:authReturn}}):
      await cloud.auth.signInWithPassword({email,password})
    if(error)throw error
    if(signup&&!data?.session)return gate('login',email,'','Проверьте почту и подтвердите регистрацию по ссылке. Если аккаунт уже есть, войдите с прежним паролем.')
    if(!data?.session||!data.user?.email)throw Error()
    if(form.isConnected)await openWorkspace(data.user)
  }catch(e){
    feedback.textContent=authMessage(e)
    feedback.hidden=false
  }finally{
    delete form.dataset.sending
    submit.innerHTML=label
    $$('button,input',form).forEach(b=>b.disabled=false)
  }
}
async function restoreWorkspace(){
  try{
    const {data,error}=await cloud.auth.getSession()
    if(error)throw error
    if(!data.session)return gate()
    // Проверяем пользователя на сервере перед открытием сохранённого кабинета.
    const {data:verified,error:failed}=await cloud.auth.getUser()
    if(failed)throw failed
    if(!verified.user?.email)return locked('Войдите в кабинет ещё раз.')
    return await openWorkspace(verified.user)
  }catch(e){
    if([401,403].includes(e?.status)||['bad_jwt','session_not_found','user_not_found','refresh_token_not_found','refresh_token_already_used'].includes(e?.code)){
      await cloud.auth.signOut({scope:'local'}).catch(()=>{})
      return locked('Сеанс истёк. Войдите снова.')
    }
    gate('retry','','Не удалось проверить вход. Проверьте подключение и повторите попытку.')
  }
}
async function initAccess(){
  if(!authLink)return restoreWorkspace()
  try{
    if(!mailAuth)return locked(expiredLink)
    const {data,error}=await mailAuth.getSession()
    const user=data?.session?.user
    if(error||!user?.email)return locked(expiredLink)
    if(authLink==='recovery')return gate('reset',user.email)
    // После подтверждения почты пользователь сам входит в нужную мастерскую.
    await mailAuth.signOut({scope:'local'})
    gate('login',user.email,'','Почта подтверждена. Войдите с паролем, который указали при регистрации.')
  }catch{locked(expiredLink)}
  finally{history.replaceState(null,'',location.pathname)}
}
cloud.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'&&(currentUser||$('#access')?.dataset.mode==='retry'))locked('Сеанс завершён. Войдите снова.')
  if(currentUser&&session?.user?.id&&session.user.id!==currentUser.id){
    locked('Аккаунт изменился в другой вкладке.')
    location.reload()
  }
})
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
window.addEventListener('pagehide',()=>{locked()})
