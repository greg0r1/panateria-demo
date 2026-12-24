import {days,opening,calendar,available} from './retrait.mjs'
import {api,simulation} from './config.js'
const $=s=>document.querySelector(s), panel=$('#panel'), dialog=$('dialog')
const local=['localhost','127.0.0.1'].includes(location.hostname)
const desktop=local&&location.search==='?desktop'
const mock=desktop||(local&&location.search==='?mockoon')
const base=mock?'http://127.0.0.1:'+(desktop?3101:3100)+'/api/web/v1':simulation?'':api
const test=mock||simulation
const money=n=>(n/100).toLocaleString('fr-FR',{style:'currency',currency:'EUR'})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const cart=new Map()
let products=[],slide=0,locked=false
const mode=desktop?'?desktop':mock?'?mockoon':''
for(const a of document.querySelectorAll('a[href^="./"]')){
 if(a.closest('nav')&&a.pathname===location.pathname){
  a.classList.add('active')
  a.setAttribute('aria-current','page')
 }
 a.search=mode
}
const cartKey='panateria-cart-'+(base||'demo')
function saveCart(){
 $('#count').textContent=[...cart.values()].reduce((a,b)=>a+b,0)
 $('header').classList.toggle('has-items',cart.size>0)
 sessionStorage.setItem(cartKey,JSON.stringify([...cart].map(([p,q])=>[p.id,q])))
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
const menu=$('#menu')
const drawer=$('#navigation')
const mobile=matchMedia('(max-width:900px)')
menu.onclick=()=>{
 drawer.showModal()
 menu.setAttribute('aria-expanded','true')
}
drawer.onclose=()=>menu.setAttribute('aria-expanded','false')
drawer.onclick=e=>{
 if(e.target.closest('a,button')||e.target===drawer)drawer.close()
}
mobile.onchange=()=>{if(!mobile.matches)drawer.close()}
const hours=$('.hours')
if(hours){
 const day=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Paris',weekday:'short'}).format(new Date())
 const today=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(day)
 for(const line of hours.children){
  if(line.dataset.days.includes(String(today)))line.setAttribute('aria-current','date')
 }
}
const hero=$('.hero')
if(hero){
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const copy=$('.copy'), play=$('#play')
 const slides=[
  ['hero', $('h1').innerHTML,$('.copy p').textContent,'La boulangerie'],
  ['pain','Du pain<br><i>au levain.</i>','Une croûte bien dorée, une mie généreuse. Découvrez notre tourte de seigle.','Les pains'],
  ['citron','Le citron<br><i>à la folie.</i>','Sous les vagues de meringue dorée, une crème au citron et une pâte croustillante.','Les pâtisseries']
 ]
 let paused=motion.matches, visible=true, progress, start
 const photos=slides.map(([name,,,label],i)=>{
  const photo=document.createElement('span')
  photo.className='hero-photo'
  photo.style.backgroundImage='url('+name+'.jpg?v=5)'
  photo.setAttribute('aria-hidden','true')
  hero.append(photo)
  const dot=document.createElement('button')
  dot.setAttribute('aria-label',label)
  dot.append(document.createElement('i'))
  dot.onclick=()=>showSlide(i)
  $('#dots').append(dot)
  return photo
 })
 function schedule(){
  play.setAttribute('aria-label',paused?'Lire le diaporama':'Mettre en pause')
  play.classList.toggle('paused',paused)
  play.title=play.getAttribute('aria-label')
  const running=!paused&&visible&&!document.hidden&&!dialog.open&&!drawer.open
  hero.classList.toggle('running',running)
  if(running)progress.play()
  else progress.pause()
 }
 function showSlide(n){
  progress?.cancel()
  slide=(n+photos.length)%photos.length
  photos.forEach((photo,i)=>{
   photo.classList.toggle('on',slide===i)
   $('#dots').children[i].setAttribute('aria-current',String(i===slide))
  })
  const fill=$('#dots').children[slide].firstElementChild
  progress=fill.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:7500,fill:'both'})
  progress.onfinish=event=>{
   if(event.target===progress)showSlide(slide+1)
  }
  $('h1').innerHTML=slides[slide][1]
  $('.copy p').textContent=slides[slide][2]
  if(!motion.matches)copy.animate([{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
  schedule()
 }
 play.onclick=()=>{paused=!paused;schedule()}
 $('.slides button[aria-label="Photo précédente"]').onclick=()=>showSlide(slide-1)
 $('.slides button[aria-label="Photo suivante"]').onclick=()=>showSlide(slide+1)
 hero.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')showSlide(slide+(e.key==='ArrowRight'?1:-1))
 })
 hero.addEventListener('pointerdown',e=>{
  if(!e.target.closest('button,a')){start=e;hero.setPointerCapture(e.pointerId)}
 })
 hero.addEventListener('pointercancel',()=>start=null)
 hero.addEventListener('pointerup',e=>{
  if(!start)return
  const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY
  start=null
  if(Math.abs(dx)>Math.max(46,Math.abs(dy)*1.5))showSlide(slide+(dx<0?1:-1))
 })
 motion.onchange=()=>{paused=motion.matches;schedule()}
 document.addEventListener('visibilitychange',schedule)
 new MutationObserver(schedule).observe(drawer,{attributes:true,attributeFilter:['open']})
 new MutationObserver(schedule).observe(dialog,{attributes:true,attributeFilter:['open']})
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  schedule()
 }).observe(hero)
 showSlide(0)
}
async function request(path,options){
 const r=await fetch(base+path,{cache:'no-store',...options,signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}
function change(p,n){
 const q=(cart.get(p)||0)+n
 if(q>30)return
 if(q)cart.set(p,q)
 else cart.delete(p)
 saveCart()
}
function detail(p){
 const already=cart.get(p)||0
 const limit=30-already
 let qty=Math.min(1,limit)
 dialog.classList.add('detail')
 dialog.setAttribute('aria-labelledby','product-title')
 panel.innerHTML=`
 <img class="portrait" src="${esc(p.image)}" alt="">
 <section class="info">
  <small>${esc(p.categorie)}</small>
  <h2 id="product-title">${esc(p.nom)}</h2>
  <b class="price">${money(p.prixCentimes)} la pièce</b>
  ${p.description?'<p>'+esc(p.description)+'</p>':''}
  <p class="terms">Retrait à Nice · Paiement en boutique</p>
  ${already?'<p class="terms">'+already+' dans votre panier · 30 maximum</p>':''}
  <div class="quantity" ${limit?'':'hidden'}>
   <label for="units">Quantité</label>
   <div><button aria-label="Diminuer la quantité">−</button>
    <input id="units" type="number" inputmode="numeric" min="1" max="${limit}" value="${qty}" required>
    <button aria-label="Augmenter la quantité">+</button>
   </div>
  </div>
  <button class="cta" id="add"></button>
  <span class="hint" role="status"></span>
 </section>`
 const input=$('#units'), minus=input.previousElementSibling, plus=input.nextElementSibling, add=$('#add')
 function update(){
  qty=input.valueAsNumber
  const valid=limit>0&&input.validity.valid&&Number.isInteger(qty)
  minus.disabled=!valid||qty<=1
  plus.disabled=!valid||qty>=limit
  add.disabled=!valid
  add.textContent=valid?'Ajouter au panier · '+money(qty*p.prixCentimes):limit?'Ajouter au panier':'Limite atteinte'
  $('.hint').textContent=valid?'':limit?'Choisissez un nombre entier entre 1 et '+limit+'.':'Vous avez déjà 30 exemplaires de ce produit.'
 }
 minus.onclick=()=>{input.stepDown();update()}
 plus.onclick=()=>{input.stepUp();update()}
 input.oninput=update
 input.onkeydown=e=>{if(e.key==='Enter')add.click()}
 add.onclick=()=>{
  change(p,qty)
  resetDetail()
  basket()
  $('#close').focus()
 }
 update()
 dialog.showModal()
 dialog.scrollTop=0
}
function resetDetail(){
 dialog.classList.remove('detail')
 dialog.removeAttribute('aria-labelledby')
}
dialog.addEventListener('close',resetDetail)
dialog.addEventListener('click',e=>{
 if(e.target!==dialog||!dialog.classList.contains('detail'))return
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
})
function render(filter){
 $('#grid').replaceChildren()
 for(const p of hero?products.slice(0,4):products.filter(p=>!filter||filter===p.categorie)){
 const el=document.createElement('article')
 el.style.setProperty('--order',Math.min(3,$('#grid').childElementCount))
 el.className='product'
 el.innerHTML='<div class="product-image"><img alt="" src="'+esc(p.image)+'"></div><h3>'+esc(p.nom)+'</h3><div class="row">'+money(p.prixCentimes)+'<button aria-label="Choisir '+esc(p.nom)+'" aria-haspopup="dialog">Choisir</button></div>'
 el.querySelector('button').onclick=()=>detail(p)
 $('#grid').append(el)
 }
}
if($('#demo'))$('#demo').textContent=test?'Démonstration · Produits, prix et créneaux indicatifs. Aucune commande réelle.':''
try{
 if(!base&&!test)throw Error()
 products=await request(base?'/produits':'catalogue.json')
 if(mock&&products.some(p=>!p.description)){
  const examples=await fetch('catalogue.json').then(r=>r.json()).catch(()=>[])
  for(const p of products)p.description??=examples.find(x=>x.id===p.id&&x.nom===p.nom)?.description
 }
 const stored=JSON.parse(sessionStorage.getItem(cartKey)||'[]')
 for(const [id,q] of stored){
  const product=products.find(p=>p.id===id)
  if(product&&Number.isInteger(q)&&q>0&&q<=30)change(product,q)
 }
 if($('#grid')){
 if(!products.length)$('#grid').textContent='Aucun produit disponible actuellement.'
 if(hero){if(products.length)render()}else{
 for(const c of [null,...new Set(products.map(p=>p.categorie))]){
 const b=document.createElement('button')
 b.textContent=c||'Tout voir'
 b.onclick=()=>{
  for(const item of $('#filters').children){
   item.classList.toggle('on',item===b)
   item.setAttribute('aria-pressed',String(item===b))
  }
  render(c)
 }
 $('#filters').append(b)
 }
 $('#filters button').click()
 }
 }
}catch{
 $('#bag').disabled=true
 $('#bag').title='Catalogue indisponible'
 if($('#grid'))$('#grid').textContent='Catalogue indisponible. Rechargez la page dans quelques instants.'}
$('#bag').onclick=basket
$('#close').onclick=()=>dialog.close()
dialog.oncancel=e=>{if(locked)e.preventDefault()}
function total(){return [...cart].reduce((s,[p,q])=>s+p.prixCentimes*q,0)}
const draft={date:'',heure:'',prenom:'',nom:'',telephone:''}
const labelDate=(date,options={weekday:'long',day:'numeric',month:'long'})=>new Date(date).toLocaleDateString('fr-FR',{...options,timeZone:'UTC'})
const clock=t=>t.replace(':',' h ')
const address='91 avenue Alfred Borriglione, Nice'
const notice=test?'Simulation · Utilisez des coordonnées fictives.':''
function stage(step,title,content,action){
 dialog.classList.add('order')
 dialog.setAttribute('aria-labelledby','order-title')
 panel.innerHTML=`
 <div class="order-head"><small>${step?'Étape '+step+' sur 3':'Panateria'}</small><h2 id="order-title">${title}</h2>
 ${step?'<div class="track"><i style="width:'+step*100/3+'%"></i></div>':''}</div>
 <div class="order-body">${content}</div>
 ${action?`<div class="order-foot"><div class="bill">À régler en boutique <strong>${money(total())}</strong></div><button class="cta" id="next">${action}</button></div>`:''}`
 if(!dialog.open)dialog.showModal()
 $('#close').focus({preventScroll:true})
}
dialog.addEventListener('close',()=>dialog.classList.remove('order'))
function basket(){
 if(!cart.size){
  stage(0,'Mon panier','<div class="empty"><img src="1.jpg" alt=""><h3>Votre panier est vide</h3><a class="cta" href="./boutique/'+mode+'">Découvrir les produits</a></div>')
  return
 }
 stage(1,'Mon panier','<div id="lines"></div><button class="back" id="continue">Continuer mes achats</button><p class="terms">Retrait en boutique<br>'+address+'</p>','Choisir mon retrait')
 function refresh(){
  $('#lines').innerHTML=[...cart].map(([p,q])=>`
   <div class="line"><img alt="" src="${esc(p.image)}"><div><h3>${esc(p.nom)}</h3>
   <span class="terms">${money(p.prixCentimes)} la pièce</span>
   <div class="controls"><div><button aria-label="Retirer une unité">−</button><b>${q}</b><button aria-label="Ajouter une unité" ${q>=30?'disabled':''}>+</button></div>
   <button class="back" aria-label="Supprimer ${esc(p.nom)}">Retirer</button></div></div><b>${money(q*p.prixCentimes)}</b></div>`).join('')
  $('#lines').querySelectorAll('.line').forEach((line,i)=>{
   const [p,q]=[...cart][i]
   line.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{
    change(p,[-1,1,-q][j])
    if(!cart.size)return basket()
    refresh()
    const rows=$('#lines').children
    rows[Math.min(i,rows.length-1)].querySelectorAll('button')[j].focus({preventScroll:true})
   })
  })
  $('.bill strong').textContent=money(total())
 }
 refresh()
 $('#continue').onclick=()=>dialog.close()
 $('#next').onclick=()=>pickup()
}
async function exceptions(){
 return calendar(await request(base?'/exceptions':'exceptions.json'))
}
function changes(map,dates){
 const rows=dates.filter(d=>map.has(d)).map(d=>{
  const {motif,horaires:h,type}=map.get(d)
  const time=h?clock(h.debut)+' – '+clock(h.fin):'Fermé'
  return '<li><b>'+labelDate(d)+'</b> · '+time+'<br>'+ (type==='FERIE'?'Jour férié · ':'')+esc(motif)+'</li>'
 })
 return rows.length?'<details class="changes"><summary>Horaires particuliers'+(test?' (simulation)':'')+' · '+rows.length+'</summary><ul>'+rows.join('')+'</ul></details>':''
}
if(hours){
 exceptions().then(map=>{
  const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date())
  hours.insertAdjacentHTML('afterend',changes(map,[today,...days()]))
  if(map.has(today)){
   hours.querySelector('[aria-current]')?.removeAttribute('aria-current')
   $('.changes').open=true
  }
 }).catch(()=>hours.insertAdjacentHTML('afterend','<p>Horaires exceptionnels indisponibles. Appelez la boutique avant de venir.</p>'))
}
async function slots(date,map){
 const h=opening(date,map)
 if(!h)return []
 const times=base?await request('/creneaux?date='+date):[...(map.has(date)?[h.debut]:[]),'09:00','11:30','16:00']
 return available(date,times,new Date(),map)
}
async function pickup(message=''){
 stage(2,'Mon retrait','<button class="back" id="previous">Modifier le panier</button><p role="status" id="waiting">Chargement du calendrier…</p>')
 $('#previous').onclick=basket
 const waiting=$('#waiting')
 const dates=days()
 let map
 try{
  map=await exceptions()
 }catch{
  if(!waiting.isConnected)return
  waiting.textContent='Calendrier indisponible. Impossible de réserver pour le moment.'
  waiting.insertAdjacentHTML('afterend','<button id="retry">Réessayer</button>')
  $('#retry').onclick=()=>pickup()
  return
 }
 if(!waiting.isConnected||!dialog.open)return
 const open=d=>opening(d,map)
 if(!dates.some(open)){
  waiting.textContent='Aucun retrait possible dans les 14 prochains jours.'
  waiting.insertAdjacentHTML('afterend',changes(map,dates))
  return
 }
 if(!dates.includes(draft.date)||!open(draft.date)){
  draft.date=dates.find(open)
  draft.heure=''
 }
 stage(2,'Mon retrait',`
 <button class="back" id="previous">Modifier le panier</button>
 <p class="terms">${address}</p>
 <div class="date-heading"><h3>Quel jour ?</h3><button aria-label="Dates précédentes">‹</button><button aria-label="Dates suivantes">›</button></div>
 <div id="dates">${dates.map(d=>`<button data-date="${d}" aria-label="${labelDate(d)}${open(d)?'':', fermé'}" ${open(d)?'':'disabled'}>${labelDate(d,{weekday:'short'})}<b>${labelDate(d,{day:'numeric'})}</b>${open(d)?labelDate(d,{month:'short'}):map.get(d)?.type==='FERIE'?'Férié':'Fermé'}</button>`).join('')}</div>
 ${changes(map,dates)}
 <h3>À quelle heure ?</h3><p id="window" class="terms"></p>
 <div id="times"></div><output role="status"></output><p class="warning">${message}</p>`,'Continuer')
 $('#previous').onclick=basket
 const next=$('#next'),times=$('#times'),out=$('output'),strip=$('#dates')
 const [earlier,later]=document.querySelectorAll('.date-heading button')
 function updateArrows(){
  earlier.disabled=strip.scrollLeft<1
  later.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1
 }
 earlier.onclick=()=>strip.scrollBy({left:-strip.clientWidth*.85})
 later.onclick=()=>strip.scrollBy({left:strip.clientWidth*.85})
 strip.onscroll=updateArrows
 updateArrows()
 let serial=0
 async function load(d){
  const token=++serial
  if(d!==draft.date)draft.heure=''
  draft.date=d
  next.disabled=true
  for(const b of strip.children){
   const active=b.dataset.date===d
   b.setAttribute('aria-pressed',String(active))
   if(active)strip.scrollLeft=b.offsetLeft-(strip.clientWidth-b.offsetWidth)/2
  }
  updateArrows()
  $('#window').textContent=labelDate(d)+' · '+clock(open(d).debut)+' – '+clock(open(d).fin)+(map.has(d)?' · '+map.get(d).motif:'')
  times.replaceChildren()
  out.textContent='Recherche des créneaux…'
  try{
   const list=await slots(d,map)
   if(serial!==token||!times.isConnected)return
   if(!list.includes(draft.heure))draft.heure=''
   out.textContent=list.length?'':'Aucun créneau disponible. Choisissez un autre jour.'
   for(const time of list){
    const b=document.createElement('button')
    b.textContent=clock(time)
    b.setAttribute('aria-pressed',String(time===draft.heure))
    b.onclick=()=>{
     draft.heure=time
     for(const item of times.children)item.setAttribute('aria-pressed',String(item===b))
     next.disabled=false
     $('.warning').textContent=''
    }
    times.append(b)
   }
   next.disabled=!draft.heure
  }catch{
   if(serial!==token)return
   out.textContent='Créneaux indisponibles.'
   const retry=document.createElement('button')
   retry.textContent='Réessayer'
   retry.onclick=()=>load(d)
   times.append(retry)
  }
 }
 for(const b of strip.children)b.onclick=()=>load(b.dataset.date)
 load(draft.date)
 next.onclick=checkout
}
function recap(){
 return `<div class="summary"><h3>${labelDate(draft.date)} à ${clock(draft.heure)}</h3><p class="terms">${address}</p>
 ${[...cart].map(([p,q])=>'<div class="bill"><span>'+q+' × '+esc(p.nom)+'</span><b>'+money(q*p.prixCentimes)+'</b></div>').join('')}</div>`
}
function checkout(){
 stage(3,'Ma commande',`
 <button class="back" id="previous">Modifier le retrait</button>
 ${recap()}
 <h3>Mes coordonnées</h3><p class="terms">${notice}</p>
 <form id="customer">
 <label>Prénom<input autocomplete="given-name" required maxlength="60" name="prenom" pattern=".*\\S.*"></label>
 <label>Nom<input autocomplete="family-name" required maxlength="60" name="nom" pattern=".*\\S.*"></label>
 <label>Téléphone<input required name="telephone" type="tel" autocomplete="tel" placeholder="06 00 00 00 00" maxlength="24"></label>
 </form>`,test?'Simuler la commande':'Confirmer la commande')
 const f=$('#customer'),submit=$('#next')
 submit.setAttribute('form','customer')
 submit.insertAdjacentHTML('beforebegin','<output role="status"></output>')
 const out=$('output')
 for(const field of f.elements){
  field.value=draft[field.name]
  field.oninput=()=>{draft[field.name]=field.value;field.setCustomValidity('')}
 }
 $('#previous').onclick=()=>pickup()
 f.onsubmit=async e=>{
  e.preventDefault()
  if(locked)return
  const {date,heure}=draft
  const {telephone,prenom,nom}=Object.fromEntries(new FormData(f))
  const tel=telephone.replace(/[ .-]/g,'')
  if(!/^(0|[+]33)[1-9]\d{8}$/.test(tel)){
   f.elements.telephone.setCustomValidity('Vérifiez votre numéro de téléphone.')
   f.reportValidity()
   return
  }
  const client={prenom:prenom.trim(),nom:nom.trim(),telephone:tel}
  locked=true
  const controls=dialog.querySelectorAll('input,button')
  controls.forEach(b=>b.disabled=true)
  out.textContent='Vérification du retrait…'
  let sending=false
  try{
   if(!(await slots(date,await exceptions())).includes(heure)){
    draft.heure=''
    return pickup('Ce créneau n’est plus disponible. Choisissez-en un autre.')
   }
   const body=JSON.stringify({client,date,heure,paiement:'RETRAIT',totalCentimes:total(),produits:[...cart].map(([p,quantite])=>({idProduit:p.id,quantite}))})
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body)))).join('-')
   const key=sessionStorage.getItem(hash)||crypto.randomUUID()
   sessionStorage.setItem(hash,key)
   sending=true
   out.textContent='Envoi de la commande…'
   const res=base?await request('/commandes',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body}):{reference:'DEMO'}
   if(!res.reference)throw Error()
   sessionStorage.removeItem(hash)
   stage(0,test?'Simulation terminée':'Commande confirmée',`
    <p>${test?'Aucune commande réelle transmise à la boulangerie.':'Merci pour votre commande.'}</p>
    <p class="terms">Référence · ${esc(res.reference)}</p>${recap()}
    <p><b>${money(total())}</b> à régler au retrait</p>
    <a class="cta" href="./venir/${mode}">Préparer ma visite</a>`)
   cart.clear();saveCart()
   for(const k of Object.keys(draft))draft[k]=''
   if(mock){
    const detail=document.createElement('details')
    detail.innerHTML='<summary>Voir le JSON envoyé à Mockoon</summary><pre></pre>'
    detail.querySelector('pre').textContent='POST /api/web/v1/commandes\n'+JSON.stringify(JSON.parse(body),null,2)+'\n\nRéponse Mockoon\n'+JSON.stringify(res,null,2)
    $('.order-body').append(detail)
   }
  }catch(err){
   if(err.message==='409'){
    draft.heure=''
    return pickup('Le prix, le produit ou le créneau a changé. Vérifiez votre panier.')
   }
   out.textContent=sending?'Confirmation impossible. Réessayez sans modifier votre commande ou vérifiez auprès de la boutique.':'Impossible de vérifier le retrait. Réessayez dans un instant.'
  }finally{
   locked=false
   controls.forEach(b=>b.disabled=false)
  }
 }
}
if($('#maison') && 'IntersectionObserver' in window){
 const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   entry.target.classList.add('reveal')
   reveal.unobserve(entry.target)
  }
 },{rootMargin:'0px 0px -6% 0px'})
 document.querySelectorAll('.chapter,.house-end').forEach(section=>reveal.observe(section))
}
