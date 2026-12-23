'use strict'
// Ключ браузера. Все права на строки проверяются в базе данных.
const cloud=window.supabase.createClient('https://lvdjvywgqzkovbmwytbe.supabase.co','sb_publishable_MroiCpgbn6OMexul2JnOLw_te_FKJJK',{
  auth:{persistSession:false,storageKey:'sloy-auth-v1',autoRefreshToken:true,detectSessionInUrl:false},
  global:{fetch:(input,options)=>fetch(input,{...options,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})}
})

// Включается после проверки обеих почтовых форм Supabase.
const mailReady=false
