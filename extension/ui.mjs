import icons from './vendor/icons.mjs'
export const $=id=>document.getElementById(id)
export const demo=location.protocol!=='chrome-extension:'
export function node(tag,text,cls){
  const el=document.createElement(tag)
  if(text!=null)el.textContent=text
  if(cls)el.className=cls
  return el
}
export function icon(type){
  const create=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag)
  const svg=create('svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  for(const [tag,attrs] of icons[type]){
    const part=create(tag)
    for(const [k,v] of Object.entries(attrs))part.setAttribute(k,v)
    svg.append(part)
  }
  return svg
}
document.querySelectorAll('[data-icon]').forEach(el=>el.prepend(icon(el.dataset.icon)))
export function button(text,fn,cls,svg){
  const el=node('button',text,cls)
  if(svg)el.prepend(icon(svg))
  el.onclick=fn
  return el
}
export function check(name,state,fn){
  const box=node('input')
  box.type='checkbox'
  box.checked=state
  box.setAttribute('aria-label',name)
  box.onchange=()=>fn(box.checked)
  return box
}
let timer
export function status(message='',error=false){
  clearTimeout(timer)
  $('status').replaceChildren(icon(error?'circle-exclamation-point':'circle-check'),message)
  $('status').className=error?'visible error':'visible'
  timer=setTimeout(()=>$('status').className='',error?7000:2700)
}
export function guard(fn){
  return async(...args)=>{
    try {await fn(...args)}
    catch(e){
      if($('dialog').open)$('dialog').close()
      status(e.message,true)
    }
  }
}
export function download(filename,data,type){
  const url=URL.createObjectURL(new Blob([data],{type}))
  const a=node('a')
  a.href=url
  a.download=filename
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export async function incoming(){
  if(demo)return (await import('./sample.mjs')).sample()
  const id=location.hash.slice(1)
  const item=(await chrome.storage.session.get(id))[id]
  await chrome.storage.session.remove(id)
  return item
}
export function show(title,...children){
  $('dialogTitle').textContent=title
  $('body').replaceChildren(...children)
  $('dialog').showModal()
}
export const close=()=>$('dialog').close()
$('close').onclick=close
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog')){
  const rect=e.target.getBoundingClientRect()
  if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) close()
}})
document.addEventListener('keydown',()=>document.body.classList.add('keyboard'))
document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard'))
