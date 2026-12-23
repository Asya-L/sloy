'use strict';
const num = x => Number(String(x??'').trim().replace(',','.')) || 0
const round = x => Math.round((x+Number.EPSILON*Math.abs(x))*100)/100
const sum = (arr,fn) => arr.reduce((n,x)=>n+fn(x),0)
const gramPrice = mat => mat && sum(mat.lots,l=>l.weight)>0
  ? sum(mat.lots,l=>l.price)/sum(mat.lots,l=>l.weight) : 0
const energy = p=>p.energyMode==='hour'?p.hourly:p.power*p.tariff/1000
const wear = p=>p.life>0?p.price/p.life:0
function price(d,db) {
  const p=db.printers.find(x=>x.id===d.printer)
  const hours=num(d.h)+num(d.m)/60
  const qty=num(d.qty)
  const plastic=sum(d.parts,x=>num(x.g)*gramPrice(db.materials.find(t=>t.id===x.material)))
  const electric=p?hours*energy(p):0
  const depreciation=p?hours*wear(p):0
  const misc=(p?p.cons:0)+num(d.extra)+num(d.work)*num(d.rate)/60
  const unit=plastic+electric+depreciation+misc
  return {unit,total:unit*qty,breakdown:[plastic,electric,depreciation,misc].map(v=>v*qty)}
}
function sale(cost,params) {
  const suggested=round(cost*(1+num(params.markup)/100))
  const paid=params.paid===''?suggested:round(num(params.paid))
  const tax=round(paid*num(params.tax)/100)
  return {suggested,paid,tax,profit:round(paid-tax-round(cost))}
}
