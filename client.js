'use strict'
// Только одноразовые ссылки регистрации и восстановления от Supabase.
const authLink=(()=>{
  const fragment=new URLSearchParams(location.hash.slice(1))
  if(fragment.has('error')||fragment.has('error_code'))return 'error'
  if(!fragment.has('access_token'))return ''
  return fragment.get('type')||'error'
})()
// Ключ браузера. Все права на строки проверяются в базе данных.
const createCloud=auth=>window.supabase.createClient('https://lvdjvywgqzkovbmwytbe.supabase.co','sb_publishable_MroiCpgbn6OMexul2JnOLw_te_FKJJK',{
  auth,
  global:{fetch:(input,options)=>fetch(input,{...options,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})}
})

// Сеанс «Слоя» хранится отдельно от других приложений того же проекта.
const cloud=createCloud({
  storageKey:'sloy-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false
})
// До завершения восстановления пароль можно сменить только в открытой вкладке.
// Разовая ссылка сама по себе не заменяет сохранённый вход.
const mailAuth=['signup','recovery'].includes(authLink)?createCloud({
  storageKey:'sloy-mail-v1',persistSession:false,autoRefreshToken:false,detectSessionInUrl:true
}).auth:null
