import { geometry, dragLayout, moveByKey } from './seating.js'

const chairs=table=>[...table.querySelectorAll('.chair')]
const put=(el,position)=>{
  el.dataset.side=String(position.side)
  el.dataset.density=position.w<36?'slim':position.w<49?'small':'normal'
  el.style.left=position.x+'px'
  el.style.width=position.w+'px'
}
const widthOf=table=>table.clientWidth || 320
export function positionTable(host,layout) {
  const el=host?.querySelector?.('.long-table')
  if (!el) return
  const pos=geometry(layout,widthOf(el))
  for (const chair of chairs(el)) put(chair,pos[Number(chair.dataset.v)])
}

// 只有開局和排位面板啟用拖曳，記票中的座位仍可點選與捲動。
export function wireTable(host,layout,apply) {
  const table=host?.querySelector?.('.long-table')
  if (!table) return
  positionTable(host,layout)
  if (!apply) return
  let drag=null
  const all=chairs(table)
  const aim=table.querySelector('.landing')
  const hint=table.querySelector('.drag-status')
  const idOf=el=>Number(el.dataset.v)
  table.addEventListener('pointerdown',e=>{
    const el=e.target.closest('.chair')
    if (!el || drag || !e.isPrimary || e.button!==0) return
    const rect=table.getBoundingClientRect()
    const start=geometry(layout,rect.width)
    const id=idOf(el)
    drag={el,id,rect,start,pointer:e.pointerId,downX:e.clientX,downY:e.clientY,
      side:start[id].side,active:false,plan:null}
    el.setPointerCapture(e.pointerId)
  })
  function preview(e) {
    const d=drag
    if (!d || d.pointer!==e.pointerId) return
    const {el,rect,id,start}=d
    const dx=e.clientX-d.downX,dy=e.clientY-d.downY
    if (!d.active && Math.hypot(dx,dy)<6) return
    if (!d.active) {
      d.active=true
      el.classList.add('dragged')
      table.classList.remove('cancel-drag')
      table.classList.add('dragging')
    }
    if (e.cancelable) e.preventDefault()
    const x=e.clientX-rect.left,y=e.clientY-rect.top
    const outside=x < -46 || y < -52 || x>rect.width+46 || y>rect.height+52
    table.classList.toggle('cancel-drag',outside)
    el.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(1.06)`
    if (outside) {
      d.plan=null
      hint.textContent='放開即可取消'
      return
    }
    if (y<rect.height/2-6) d.side=0
    else if (y>rect.height/2+6) d.side=1
    const side=d.side
    const next=dragLayout(layout,id,side,start[id].x+dx,rect.width,start)
    const slots=geometry(next,rect.width)
    d.plan=next
    table.dataset.target=String(side)
    for (const other of all) if (other!==el) put(other,slots[idOf(other)])
    put(aim,slots[id])
    hint.textContent=`${id} 號 → ${side?'下排':'上排'}第 ${slots[id].k+1} 位　上 ${next.upper}・下 ${next.order.length-next.upper}`
  }
  function finish(e) {
    if (!drag || drag.pointer!==e.pointerId) return
    if (e.type==='pointerup') preview(e)
    const {el,active,plan}=drag
    drag=null
    if (!active) return
    table.classList.remove('dragging','cancel-drag')
    delete table.dataset.target
    el.classList.remove('dragged')
    if (e.type==='pointerup' && plan) {
      // apply 會重繪長桌，保留放手時的畫面座標供換位動畫使用。
      apply(plan)
    } else {
      el.style.removeProperty('transform')
      positionTable(host,layout)
    }
    suppressUntil=Date.now()+400
  }
  table.addEventListener('pointermove',preview)
  for (const name of ['pointerup','pointercancel','lostpointercapture']) table.addEventListener(name,finish)
  table.addEventListener('keydown',e=>{
    const el=e.target.closest('.chair')
    if (!el || drag || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const id=idOf(el), next=moveByKey(layout,id,e.key)
    if (next===layout) return
    apply(next)
    host.querySelector(`.chair[data-v="${id}"]`)?.focus({preventScroll:true})
  })
}

let suppressUntil=0
export function afterDrag(e) {
  return e.detail!==0 && Date.now()<suppressUntil
}
export function newTouch() { suppressUntil=0 }
