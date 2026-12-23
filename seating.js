// 長桌以順時針記錄。上排由左到右、下排由右到左。
// pins 只存放手動移動過的號碼及相對位置，換手機寬度仍能保留原有間距。
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
const rotate=(list,i)=>[...list.slice(i),...list.slice(0,i)]
const serial=n=>Array.from({length:n},(_,i)=>i+1)
export const defaultLayout=n=>({order:serial(n),upper:Math.floor(n/2),pins:[]})
export const copyLayout=({order,upper,pins})=>({order:[...order],upper,pins:pins.map(p=>({...p}))})
export function validLayout({order,upper,pins},n) {
  if (!Array.isArray(order)||order.length!==n||new Set(order).size!==n||
    !order.every(id=>Number.isInteger(id)&&id>=1&&id<=n)) return false
  return Number.isInteger(upper)&&upper>=0&&upper<=n&&Array.isArray(pins)&&pins.length<=n&&
    pins.every(p=>p&&order.includes(p.id)&&Number.isFinite(p.x)&&p.x>=0&&p.x<=1)&&
    new Set(pins.map(p=>p.id)).size===pins.length
}
export function legacyLayout(old) {
  // 舊版第一席在正下方。把圓周攤成兩排，保留每個人左右的鄰居和順時針次序。
  const n=old.length, upper=Math.floor(n/2)
  return {order:rotate(old,Math.floor((n-upper)/2)+1),upper,pins:[]}
}
export const rowsOf=({order,upper})=>[order.slice(0,upper),order.slice(upper).reverse()]
const fromRows=([top,bottom],pins)=>({order:[...top,...[...bottom].reverse()],upper:top.length,pins})
export function resizeLayout(layout,n) {
  if (layout.order.length===n) return copyLayout(layout)
  if (!layout.pins.length && layout.upper===Math.floor(layout.order.length/2)&&
      layout.order.every((v,i)=>v===i+1)) return defaultLayout(n)
  const sides=rowsOf(layout).map(row=>row.filter(id=>id<=n))
  for (const id of serial(n)) {
    if (layout.order.includes(id)) continue
    const row=sides[0].length<sides[1].length?0:1
    if (row===0) sides[0].push(id)
    else sides[1].unshift(id)
  }
  return fromRows(sides,layout.pins.filter(p=>p.id<=n))
}
export function swapPlaces(layout,a,b) {
  const change=id=>id===a?b:id===b?a:id
  return {order:layout.order.map(change),upper:layout.upper,pins:layout.pins.map(p=>({...p,id:change(p.id)}))}
}
export function changeLayout(layout,action) {
  const {order,upper,pins}=layout, n=order.length
  const [top,bottom]=rowsOf(layout)
  switch (action) {
    case 'flip':return fromRows([bottom,top],pins)
    case 'reverse':return fromRows([top.reverse(),bottom.reverse()],pins.map(p=>({...p,x:1-p.x})))
    case 'even':return {order,upper,pins:[]}
    case 'sort':return defaultLayout(n)
    case 'more':
    case 'less': {
      const u=clamp(upper+(action==='more'?1:-1),0,n)
      if (u===upper) return layout
      const id=order[Math.min(u,upper)]
      return {order,upper:u,pins:pins.filter(p=>p.id!==id)}
    }
    default:return layout
  }
}

// 先放最近手動移動的座位，再將其餘人員排開。即使擠到同一端，也不會彼此重疊。
export function geometry(layout,width) {
  const positions={}
  rowsOf(layout).forEach((row,side)=>{
    const n=row.length
    if (!n) return
    const gap=n<=5?9:n===6?7:n===10&&width<282?3:4
    const edge=n<7?6:3
    const available=width-2*edge
    const w=Math.min(72,Math.max(46,available/n*.81),(available-(n-1)*gap)/n)
    const step=w+gap
    const first=edge+w/2
    function place(id,rel) {
      const k=row.indexOf(id)
      if (k<0 || positions[id]) return
      let lo=first+k*step,hi=width-first-(n-k-1)*step
      row.forEach((other,j)=>{
        const slot=positions[other]
        if (!slot) return
        if (j<k) lo=Math.max(lo,slot.x+(k-j)*step)
        if (j>k) hi=Math.min(hi,slot.x-(j-k)*step)
      })
      positions[id]={x:clamp(rel*width,lo,hi),w,side,k}
    }
    for (const {id,x} of layout.pins) place(id,x)
    row.forEach((id,k)=>place(id,(k+.5)/n))
  })
  return positions
}

export function relocate(layout,id,side,index,x) {
  const sides=rowsOf(layout).map(row=>row.filter(n=>n!==id))
  sides[side].splice(clamp(index,0,sides[side].length),0,id)
  const pins=layout.pins.filter(p=>p.id!==id)
  if (Number.isFinite(x)) pins.unshift({id,x:Math.round(clamp(x,0,1)*10000)/10000})
  return fromRows(sides,pins)
}

// 以拖曳開始時的座標決定插入點，防止預覽移動令插入點來回跳動。
export function dragLayout(layout,id,side,x,width,origin=geometry(layout,width)) {
  const row=rowsOf(layout)[side].filter(n=>n!==id)
  const old=origin[id]
  const index=row.filter(n=>origin[n].x<x || (old.side===side && old.x<x && origin[n].x<=x+.5)).length
  return relocate(layout,id,side,index,x/width)
}
export function moveByKey(layout,id,key) {
  const sides=rowsOf(layout)
  const from=sides[0].includes(id)?0:1
  const index=sides[from].indexOf(id), r=(index+.5)/sides[from].length
  if (key==='ArrowUp' || key==='ArrowDown') {
    const target=key==='ArrowUp'?0:1
    return target===from?layout:relocate(layout,id,target,Math.round(r*sides[target].length),r)
  }
  if (key==='ArrowLeft'||key==='ArrowRight') {
    const other=sides[from][index+(key==='ArrowRight'?1:-1)]
    if (other) return swapPlaces(layout,id,other)
  }
  return layout
}
