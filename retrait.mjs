const paris=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'})
export function days(now=new Date()){
 const start=Date.parse(paris.format(now))
 return Array.from({length:14},(_,i)=>new Date(start+86400000*(i+1)).toISOString().slice(0,10))
}
export function closing(date){
 const weekday=new Date(date).getUTCDay()
 return weekday===1?null:weekday===0?'13:00':'20:00'
}
export function available(date,times,now=new Date(),map=new Map()){
 const h=opening(date,map)
 if(!days(now).includes(date)||!h)return []
 return [...new Set(times.filter(t=>validTime(t)&&t>=h.debut&&t<h.fin))].sort()
}

const validTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
export function calendar(entries){
 const map=new Map()
 if(!Array.isArray(entries))throw Error('Calendrier invalide')
 for(const e of entries){
  if(typeof e.date!=='string'||new Date(e.date).toISOString().slice(0,10)!==e.date||map.has(e.date)||
    !['FERIE','EXCEPTION'].includes(e.type)||typeof e.motif!=='string'||!e.motif.trim())
   throw Error('Exception invalide')
  const h=e.horaires
  if(h!==null&&(!h||!validTime(h.debut)||!validTime(h.fin)||h.debut>=h.fin))throw Error('Plage invalide')
  map.set(e.date,e)
 }
 return map
}
export function opening(date,map){
 if(map.has(date))return map.get(date).horaires
 const fin=closing(date)
 return fin?{debut:'06:30',fin}:null
}
