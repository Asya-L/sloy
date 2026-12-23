'use strict'
// Только одноразовые ссылки регистрации и восстановления от Supabase.
const authLink=(()=>{
  const fragment=new URLSearchParams(location.hash.slice(1))
  if(fragment.has('error')||fragment.has('error_code'))return 'error'
  if(!fragment.has('access_token'))return ''
  return fragment.get('type')||'error'
})()
// Ключ браузера. Все права на строки проверяются в базе данных.
const cloud=window.supabase.createClient('https://lvdjvywgqzkovbmwytbe.supabase.co','sb_publishable_MroiCpgbn6OMexul2JnOLw_te_FKJJK',{
  auth:{persistSession:false,storageKey:'sloy-auth-v1',autoRefreshToken:true,detectSessionInUrl:authLink==='signup'||authLink==='recovery'},
  global:{fetch:(input,options)=>fetch(input,{...options,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})}
})
