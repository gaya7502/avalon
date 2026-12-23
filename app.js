import { newGame, withSeating, seatIds, tally, project,
  validGame, saveRecord, takeBack, hasMarks, draft, sizes, platformFor, roles } from './rules.js'
import { setupScreen, roleSheet, who } from './ui.js'
import { appView } from './board.js'
import { sheetMarkup, installation, help, confirmation, review, picker, inspect, menu, cellSheet, players, arrangeMap } from './sheets.js'

import { defaultLayout, validLayout, copyLayout, resizeLayout, changeLayout, swapPlaces, moveByKey } from './seating.js'
import { wireTable, positionTable, afterDrag, newTouch } from './table.js'

const SETUP = 'avalon.long-table.setup.v1'
const HISTORY = 'avalon.undo.v2'
const COLLAPSE = 'avalon.folded.v2'
const KEY = 'avalon.private-notes.v1'
const TIP = 'avalon.install-tip.v1'
const PUBLIC_URL = 'https://gaya7502.github.io/avalon/'
const app = document.querySelector('#app')
const sheet = document.querySelector('#sheet')
const warning = document.querySelector('#warning')
const notice = document.querySelector('#notice')
const platform = platformFor(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)
const displayMode = matchMedia('(display-mode: standalone)')
const installed = () => displayMode.matches || navigator.standalone === true
const clone = value=>JSON.parse(JSON.stringify(value))
let game=null, resetting=false, count=7, chosen=0, names=[]
let seating={layout:defaultLayout(7),history:[]}
let mode='team', folded=false, section='table', visible=false, edit=null, undo=[]
let dismissed=false, offlineReady=false, nativePrompt=null
let frames=[], toastTimer, stored=null, blocked=false
const drafts=new Map()
const current=()=>frames[frames.length-1]
const score=()=>project(game)
const playing=()=>game && !resetting
const active=()=>edit||score()
const proposal=()=>edit?.entry || game.draft
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const canUndo=()=>!!(edit?edit.undo:undo).length
function warn(text) {
  warning.hidden = !text
  warning.textContent = text
}
function toast(text) {
  clearTimeout(toastTimer)
  notice.textContent = text
  notice.classList.add('visible')
  toastTimer = setTimeout(() => notice.classList.remove('visible'),2400)
}
function storageFailure() {
  blocked = true
  warn('無法在此瀏覽器保存紀錄。關閉或重新整理後，變更可能會消失。')
}

function resetView() {
  section='table'
  mode='team'
  visible=false
  edit=null
  drafts.clear()
}

function storeSetup() {
  if (game) return
  try {localStorage.setItem(SETUP,JSON.stringify({count,chosen,names,layout:seating.layout}))}
  catch {storageFailure()}
}
function restoreSetup() {
  try {
    const draft=JSON.parse(localStorage.getItem(SETUP))
    if (!draft || !sizes[draft.count] || !Number.isInteger(draft.count) ||
        !validLayout(draft.layout,draft.count) || !Number.isInteger(draft.chosen) ||
        draft.chosen<0 || draft.chosen>draft.count || !Array.isArray(draft.names) ||
        draft.names.length>10 || draft.names.some(name=>typeof name!=='string'||name.length>12)) return
    count=draft.count
    chosen=draft.chosen
    names=draft.names
    seating={layout:draft.layout,history:[]}
  } catch { /* 若開局前的暫存毀損，仍可重新排位。 */ }
}

function restore(raw) {
  const value=raw?JSON.parse(raw):null
  if (value && !validGame(value)) throw new Error('無法載入這個版本的筆記。')
  stored=raw
  game=value?withSeating(value):null
  count=game?.count || 7
  chosen=0
  seating={layout:defaultLayout(count),history:[]}
  names=[]
  resetting=false
  if (!game) restoreSetup()
  resetView()
  undo=[]
  try {
    const h=JSON.parse(localStorage.getItem(HISTORY))
    if (game && h?.head===raw && Array.isArray(h.steps)) {
      undo=h.steps.slice(-40).filter(v=>validGame(v)&&v.count===game.count).map(withSeating)
    }
  } catch { /* 舊的復原紀錄不影響目前對局。 */ }
}

function sync() {
  try {
    const raw=localStorage.getItem(KEY)
    if (raw===stored || blocked) return
    restore(raw)
    close()
    render({top:true,follow:true})
    toast('已載入另一個分頁的最新紀錄')
  } catch { storageFailure() }
}

// 保持 v1 的主紀錄格式，復原清單獨立保存。達配額時優先保留目前這局。
function save(next,method='step') {
  if (!validGame(next)) { toast('無法儲存，請確認座號與票數');return false }
  const data=JSON.stringify(next)
  if (method==='step' && JSON.stringify(game)===data) return true
  try {
    if (!blocked && localStorage.getItem(KEY)!==stored) {sync();return false}
  } catch { storageFailure() }
  if (method==='start') undo=[]
  else if (method==='undo') undo.pop()
  else undo=[...undo.slice(-39),game]
  game=next
  try {
    localStorage.removeItem?.(HISTORY)
    localStorage.setItem(KEY,data)
    if (method==='start') localStorage.removeItem?.(SETUP)
    stored=data
    blocked=false
    warn('')
    if (undo.length) {
      try {localStorage.setItem(HISTORY,JSON.stringify({head:data,steps:undo}))}
      catch {warn('本局已保存。儲存空間不足，重新整理後無法復原之前的步驟。')}
    }
  } catch {storageFailure()}
  return true
}
try {
  dismissed=localStorage.getItem(TIP)==='1'
  folded=localStorage.getItem(COLLAPSE)==='1'
  stored=localStorage.getItem(KEY)
  try {restore(stored)} catch {warn('原有紀錄無法讀取。開始新局將覆蓋這筆紀錄。')}
} catch {storageFailure()}

function dismiss() {
  dismissed = true
  try { localStorage.setItem(TIP,'1') } catch { /* 安裝提示不影響記錄。 */ }
}


function pulse(el) {
  if (!reduced()) el?.animate?.([{scale:'.91'},{scale:'1.06',offset:.65},{scale:'1'}],{duration:230,easing:'ease-out'})
}
// 換位前後以號碼配對，讓玩家看清楚名字和座位一起移動的方向。
function chairPositions(root) {
  const pos=new Map()
  if (!reduced()) for (const el of root.querySelectorAll?.('.chair')||[]) {
    pos.set(el.dataset.v,el.getBoundingClientRect())
  }
  return pos
}
function moveChairs(root,pos) {
  if (!pos?.size) return
  for (const el of root.querySelectorAll('.chair')) {
    const start=pos.get(el.dataset.v)
    if (!start) continue
    const end=el.getBoundingClientRect()
    const x=start.left-end.left,y=start.top-end.top
    if (Math.hypot(x,y)<2) continue
    el.animate?.([{translate:x+'px '+y+'px',opacity:.8},{translate:'0px 0px',opacity:1}],
      {duration:290,easing:'cubic-bezier(.18,.78,.24,1)'})
  }
}
function render({top=false,follow=false,flash,enter=false,moving=false}={}) {
  const positions=moving?chairPositions(app):null
  const oldFocus=document.activeElement?.closest?.('button')
  const keyFocus=oldFocus?.matches(':focus-visible') && !sheet.open
  const previous=app.querySelector?.('.grid-wrap')
  const pos=previous?[previous.scrollTop,previous.scrollLeft]:null
  app.innerHTML=playing()?appView(game,score(),{mode,folded,edit,visible,section,canUndo:canUndo()}):setupScreen({
    count,chosen,names,layout:seating.layout,canUndo:seating.history.length>0,resetting,platform,standalone:installed(),
    banner:!installed()&&!dismissed&&!resetting&&platform!=='desktop'
  })
  if (playing()) positionTable(app,game)
  else wireTable(app,seating.layout,next=>applyLayout(seating,next))
  const wrap=app.querySelector?.('.grid-wrap')
  if (wrap) {
    if (pos) wrap.scrollLeft=pos[1]
    if (follow||!pos) {
      const selected=wrap.querySelector('.selected')
      wrap.scrollTop=edit&&selected?selected.offsetTop-(wrap.clientHeight-selected.clientHeight)/2:wrap.scrollHeight
    } else wrap.scrollTop=pos[0]
  }
  if (top) window.scrollTo(0,0)
  moveChairs(app,positions)
  if (keyFocus) {
    const next=[...app.querySelectorAll('button')].find(b=>b.dataset.act===oldFocus.dataset.act && b.dataset.v===oldFocus.dataset.v)
    next?.focus({preventScroll:true})
  }
  if (flash) pulse(app.querySelector?.(flash))
  if (enter) app.firstElementChild?.classList.add('entrance')
}

function moveTo(id,smooth=true) {
  let target=app.querySelector?.(id==='table'?'.overview':'#'+id)
  if (id==='table' && target) {
    const dock=app.querySelector('.dock').offsetHeight
    const bar=app.querySelector('.play-head').offsetHeight
    if (dock && target.offsetHeight+bar+dock+8>window.innerHeight) target=app.querySelector('#table')
  }
  target?.scrollIntoView?.({block:'start',behavior:smooth&&!reduced()?'smooth':'instant'})
}
function jump(id) {
  if (id!=='guesses' && visible) hidePersonal()
  if (id==='table'&&folded) setFolded(false)
  section=id
  moveTo(id)
  updateDock()
}
function updateDock() {
  if (!playing()) return
  const buttons=app.querySelectorAll?.('.dock button')
  if (!buttons?.length) return
  const bottom=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-5
  const anchor=Math.min(window.innerHeight*.4,290)
  let id='table'
  for (const key of ['matrix','editor','guesses']) if (app.querySelector('#'+key).getBoundingClientRect().top<=anchor) id=key
  if (bottom) id='guesses'
  if (id===section && [...buttons].some(b=>b.dataset.v===id&&b.hasAttribute('aria-current'))) return
  section=id
  for (const b of buttons) {
    if (b.dataset.v===id) b.setAttribute('aria-current','location')
    else b.removeAttribute('aria-current')
  }
}
function setFolded(value) {
  folded=value
  try {localStorage.setItem(COLLAPSE,value?'1':'0')} catch { /* 可在當頁收合。 */ }
  render()
}

function sheetData(frame) {
  switch (frame.name) {
    case 'install': return [installed()?'分享網站':'安裝到主畫面',installation({
      device:frame.device, platform, available:!!nativePrompt, standalone:installed(), publicUrl:PUBLIC_URL
    })]
    case 'help': return ['使用說明',help()]
    case 'menu': return ['本局設定',menu(game,offlineReady,installed())]
    case 'me': return ['我的座號',picker(game.count,frame.value)]
    case 'players': return ['排座位與名字',players(frame)]
    case 'cell': return [who(game,frame.seat),cellSheet(game,frame)]
    case 'person': return [`${who(game,frame.seat)} · 身分筆記`,roleSheet(game,frame.seat,frame)]
    case 'clear': return ['清空本次提案？',confirmation('只清除這次的隊長、出隊名單和投票。其他提案與身分筆記會保留。','confirm-clear','確定清空')]
    case 'take-back': return ['撤回上筆提案？',confirmation(
      `上一筆投票會回到記票區，可重新修改。${hasMarks(game.draft)?'目前尚未提交的出隊名單與票數將被取代。':''}${game.assassination?'刺殺結果也會一併撤回。':''}`,'confirm-back','確認撤回')]
    case 'inspect': return [`任務 ${frame.mission}`,inspect(frame.mission,game,score())]
    case 'review': return [`任務 ${frame.mission} · 第 ${frame.attempt} 次提案`,review(game,frame)]
    case 'discard': return ['放棄尚未儲存的修改？',confirmation('這一列還有修改尚未儲存，離開後會恢復原來的紀錄。','discard','放棄修改')]
  }
}
function drawSheet(keep=false) {
  const oldScroll = keep ? sheet.scrollTop : (current().scroll || 0)
  const focus = sheet.contains(document.activeElement) && document.activeElement.matches(':focus-visible') ? document.activeElement.dataset : null
  const [title, body] = sheetData(current())
  sheet.className = 'sheet-'+current().name
  sheet.innerHTML = sheetMarkup(title,body,frames.length>1)
  if (!sheet.open) { document.body.classList.add('modal'); sheet.showModal() }
  if (current().name==='players') wirePanel(current())
  if (keep && focus?.act) {
    const next = [...sheet.querySelectorAll('button')].find(b=>b.dataset.act===focus.act && b.dataset.v===focus.v)
    next?.focus({preventScroll:true})
  }
  sheet.scrollTop = oldScroll
}
function open(name, data={}) {
  if (current()) current().scroll = sheet.scrollTop
  frames.push({ name, ...data })
  drawSheet()
}
function close() {
  frames = []
  if (sheet.open) sheet.close()
  sheet.innerHTML = ''
  document.body.classList.remove('modal')
}
function back() {
  frames.pop()
  if (frames.length) drawSheet()
  else close()
}

function modifyProposal(p,action,n,mission) {
  const q=clone(p)
  if (action==='team') {
    if (q.team.includes(n)) q.team=q.team.filter(id=>id!==n)
    else {
      const max=sizes[game.count][mission-1]
      if (q.team.length>=max) throw new Error(`最多 ${max} 位隊員，請先取消一位`)
      q.team=[...q.team,n].sort((a,b)=>a-b)
    }
  } else if (action==='captain') q.leader=q.leader===n?0:n
  else if (action==='fill') q.votes=q.votes.map(v=>n===0?0:(v||n))
  else if (action==='vote') q.votes[n-1]=({0:1,1:-1,'-1':0})[q.votes[n-1]]
  else if (action==='black') q.fails=n
  clearStaleResult(q)
  return q
}
function clearStaleResult(q) {
  if (q.approved===undefined && tally(q.votes).approved!==true) delete q.fails
}
function recordEdit(entry) {
  if (JSON.stringify(entry)===JSON.stringify(edit.entry)) return
  edit.undo=[...edit.undo.slice(-39),edit.entry]
  edit.entry=entry
}
function setProposal(entry,flash) {
  if (edit) recordEdit(entry)
  else if (!save({...game,draft:entry})) return
  render({flash})
}
function reviewEntry(row=active()) {
  const {mission,attempt,index}=row
  const p=row.entry||game.draft
  const approved=tally(p.votes).approved ?? p.approved ?? null
  const fails=approved?(p.fails ?? null):null
  open('review',{mission,attempt,index,entry:{...clone(p),approved,fails}})
}
function commit({entry,index,mission,attempt}) {
  let next
  try {next=saveRecord(game,entry,index)}
  catch (e) {
    if (sheet.open) sheet.querySelector('#review-error').textContent=e.message
    else toast(e.message)
    return
  }
  if (!save(next)) return
  const savedEdit=index!==undefined
  close()
  edit=null
  mode='team'
  render({follow:true})
  if (score().ending) jump('editor')
  else if (savedEdit) jump('matrix')
  else jump(folded?'matrix':'table')
  toast(`任務 ${mission} · 提案 ${attempt} 已${savedEdit?'更新':'儲存'}`)
}
function at(index) {
  if (edit?.index===index) return edit
  if (index===game.records.length) return {mission:score().mission,attempt:score().attempt,entry:game.draft}
  const {mission,attempt}=score().log[index]
  return {mission,attempt,index,entry:game.records[index]}
}
function editWhole(row) {
  const {index,mission,attempt,entry}=row
  close()
  if (index===undefined) {
    edit=null
    if (!save({...game,draft:entry})) return
  } else if (index===edit?.index) recordEdit(entry)
  else edit={index,mission,attempt,entry,undo:[]}
  render({follow:true})
  jump('editor')
}
function saveCell(frame) {
  const {index,entry}=frame
  if (edit && edit.index===index) recordEdit(entry)
  else if (index===undefined) {
    if (!save({...game,draft:entry})) return
  } else {
    try {
      const decided=tally(entry.votes).approved
      if (decided!==null && decided!==entry.approved) throw new Error('這一票會改變組隊結果，請點「編輯整列」核對票數。')
      if (!save(saveRecord(game,entry,index))) return
    } catch(e) {sheet.querySelector('#review-error').textContent=e.message;return}
  }
  close()
  render({flash:`[data-act="cell"][data-v="${index??game.records.length}-${frame.seat}"]`})
}

function startGame() {
  if (!chosen || chosen>count) return
  if (!save(newGame(count,chosen,names,seating.layout),'start')) return
  resetting=false
  resetView()
  close()
  render({top:true,follow:true,enter:true})
}
function openPlayers(focus) {
  const list=playing()?game.people.map(p=>p.name):seatIds(count).map(n=>names[n-1]||'')
  open('players',{focus,names:list,layout:copyLayout(playing()?game:seating.layout),history:[],me:playing()?game.me:chosen,selected:0})
  if (focus) {
    const input=sheet.querySelector('#name-'+focus)
    input?.focus?.({preventScroll:true})
    input?.closest?.('.name-field')?.scrollIntoView?.({block:'center'})
  }
}
function savePlayers(frame) {
  const clean=frame.names.map(s=>s.trim())
  if (playing()) {
    const people=game.people.map((p,i)=>({...p,name:clean[i]}))
    if (!save({...game,people,...frame.layout})) return
  } else {
    if (different(seating.layout,frame.layout)) {
      seating.history=[...seating.history.slice(-39),seating.layout]
      seating.layout=frame.layout
    }
    names=[...clean,...names.slice(count)]
    storeSetup()
  }
  back()
  render()
  if (!sheet.open) toast('已儲存座位和名字')
}
function wirePanel(frame) {
  wireTable(sheet.querySelector('#arrange-map'),frame.layout,next=>applyLayout(frame,next))
}
function refreshMap(frame,changed=[]) {
  const map=sheet.querySelector('#arrange-map')
  const positions=changed.length>1?chairPositions(map):null
  map.innerHTML=arrangeMap(frame)
  wirePanel(frame)
  moveChairs(map,positions)
  for (const el of sheet.querySelectorAll?.('.name-field')||[]) {
    el.classList.toggle('focused',Number(el.querySelector('input').dataset.name)===frame.selected)
  }
  if (changed.length===1) pulse(map.querySelector?.(`[data-v="${changed[0]}"]`))
}
function different(a,b) {return JSON.stringify(a)!==JSON.stringify(b)}
function applyLayout(state,next,backward=false) {
  if (different(state.layout,next)&&!backward) {
    state.history=[...state.history.slice(-39),state.layout]
  }
  state.layout=next
  if (state===seating) {
    storeSetup()
    render({moving:true})
  } else {
    state.selected=0
    refreshMap(state,next.order)
  }
}
function arrange(state,kind) {
  const {layout,history,selected}=state
  if (kind==='undo') {
    if (history.length) applyLayout(state,history.pop(),true)
    return
  }
  const inUpper=layout.order.indexOf(selected)<layout.upper
  const next=kind==='across'&&selected
    ? moveByKey(layout,selected,inUpper?'ArrowDown':'ArrowUp')
    : changeLayout(layout,kind)
  applyLayout(state,next)
}
window.addEventListener('resize',()=>{
  positionTable(app,playing()?game:seating.layout)
  if (current()?.name==='players') positionTable(sheet,current().layout)
})
document.addEventListener('pointerdown',newTouch,{capture:true})
sheet.addEventListener('input',e=>{
  const frame=current(),n=Number(e.target.dataset.name)
  if (frame?.name!=='players'||!n) return
  frame.names[n-1]=e.target.value
  refreshMap(frame)
})
sheet.addEventListener('keydown',e=>{
  const n=Number(e.target.dataset.name)
  if (e.key!=='Enter'||e.isComposing||!n||current()?.name!=='players') return
  e.preventDefault()
  const next=sheet.querySelector('#name-'+(n+1))
  if (next) next.focus()
  else e.target.blur()
})

async function perform(action,value='') {
  const n=Number(value),frame=current()
  if (edit && ['cell','edit','result','to-active','take-back','new','exit-edit'].includes(action)) {
    const target=Number(value.split('-')[0])
    const same=['cell','edit','result'].includes(action) && target===edit.index
    if (!same) {
      if (JSON.stringify(game.records[edit.index])!==JSON.stringify(edit.entry)) {
        open('discard',{action,value})
        return
      }
      edit=null
      render()
    }
  }
  switch (action) {
    case 'close': close();break
    case 'back': back();break
    case 'discard':
      edit=null
      close()
      render()
      perform(frame.action,frame.value)
      break
    case 'choose-count':
      if (n===count) return
      count=n
      if (chosen>n) chosen=0
      seating={layout:resizeLayout(seating.layout,n),history:[]}
      storeSetup()
      render({moving:true})
      break
    case 'choose-seat':
      if (frame?.name==='me') {frame.value=n;drawSheet(true)}
      else {
        chosen=n
        storeSetup()
        render({flash:'.chair.own'})
        app.querySelector?.('.start')?.scrollIntoView?.({block:'nearest',behavior:reduced()?'instant':'smooth'})
      }
      break
    case 'start':startGame();break
    case 'new':
      resetting=true
      visible=false
      chosen=0
      count=game.count
      seating={layout:copyLayout(game),history:[]}
      names=game.people.map(p=>p.name)
      close()
      render({top:true,enter:true})
      break
    case 'cancel-reset':resetting=false;render({top:true,follow:true});break
    case 'players':openPlayers(n);break
    case 'select-place':
      if (frame.selected && frame.selected!==n) applyLayout(frame,swapPlaces(frame.layout,frame.selected,n))
      else {frame.selected=frame.selected?0:n;refreshMap(frame,[n])}
      break
    case 'arrange':arrange(frame || seating,value);break
    case 'clear-names':
      frame.names.fill('')
      for (const input of sheet.querySelectorAll?.('input[data-name]')||[]) input.value=''
      refreshMap(frame)
      break
    case 'save-players':savePlayers(frame);break
    case 'help': open('help'); break
    case 'menu': open('menu'); break
    case 'dismiss': dismiss(); render(); break
    case 'install':
      open('install',{device:platform==='android'?'android':'ios'})
      break
    case 'device': frame.device = value; drawSheet(true); break
    case 'native-install': {
      const request = nativePrompt
      if (!request) return
      nativePrompt = null
      try {
        await request.prompt()
        const choice = await request.userChoice
        if (choice.outcome==='accepted') { dismiss(); close();render() }
        else if (current()?.name==='install') drawSheet(true)
      } catch { if (current()?.name==='install') drawSheet(true) }
      break
    }
    case 'copy': {
      const target = sheet.querySelector('.copy-line button')
      try {
        await navigator.clipboard.writeText(PUBLIC_URL)
        target.textContent='已複製'
      } catch {
        const range = document.createRange()
        range.selectNodeContents(sheet.querySelector('.copy-line span'))
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        target.textContent='請長按複製'
      }
      break
    }

    case 'change-me':open('me',{value:game.me});break
    case 'confirm-me':
      if (save({...game,me:frame.value})) {close();render()}
      break
    case 'jump':jump(value);break
    case 'privacy':
      visible=!visible
      render()
      if (visible) moveTo('guesses')
      break
    case 'person': {
      if (!visible) return
      const {role,note}=drafts.get(n)||game.people[n-1]
      open('person',{seat:n,role,note})
      break
    }
    case 'role':
      frame.role=value
      frame.note=sheet.querySelector('#note').value
      drawSheet(true)
      break
    case 'save-role': {
      const people=game.people.slice()
      people[frame.seat-1]={...people[frame.seat-1],role:frame.role,note:sheet.querySelector('#note').value.trim()}
      if (save({...game,people})) {
        drafts.delete(frame.seat)
        close()
        render()
        toast(`已儲存 ${frame.seat} 號的筆記`)
      }
      break
    }
    case 'undo':
      if (!canUndo()) return
      if (edit) edit.entry=edit.undo.pop()
      else if (!save(undo[undo.length-1],'undo')) return
      drafts.clear()
      render({follow:true})
      toast('已復原上一步')
      break
    case 'fold':setFolded(!folded);break
    case 'mode':mode=value;render();break
    case 'at-table':case 'captain':case 'team':case 'vote':case 'fill':case 'black': {
      const key=action==='at-table'?mode:action
      try {
        const entry=modifyProposal(proposal(),key,n,active().mission)
        setProposal(entry,`[data-act="${action}"][data-v="${n}"]`)
      } catch(e) {toast(e.message)}
      break
    }
    case 'clear':open('clear');break
    case 'confirm-clear':
      back()
      setProposal(edit?{...draft(game.count),approved:edit.entry.approved,fails:null}:draft(game.count))
      break
    case 'cell': {
      const [index,seat]=value.split('-').map(Number)
      const {index:i,entry,mission,attempt}=at(index)
      open('cell',{index:i,entry:clone(entry),mission,attempt,seat})
      break
    }
    case 'cell-team':case 'cell-captain':
      try {frame.entry=modifyProposal(frame.entry,action.slice(5),frame.seat,frame.mission);drawSheet(true)}
      catch(e) {sheet.querySelector('#review-error').textContent=e.message}
      break
    case 'cell-vote':
      frame.entry.votes[frame.seat-1]=n
      clearStaleResult(frame.entry)
      drawSheet(true)
      break
    case 'save-cell':saveCell(frame);break
    case 'full-edit':editWhole(frame);break
    case 'edit':editWhole(at(n));break
    case 'exit-edit':case 'to-active':
      edit=null
      close()
      render({follow:true})
      jump('editor')
      break
    case 'inspect':open('inspect',{mission:n});break
    case 'result':reviewEntry(at(n));break
    case 'review':reviewEntry();break
    case 'approved':frame.entry.approved=!!n;frame.entry.fails=null;drawSheet(true);break
    case 'fails':frame.entry.fails=n;drawSheet(true);break
    case 'commit':commit(frame);break
    case 'advance': {
      const {mission,attempt}=score()
      const p=game.draft
      const {approved,missing}=tally(p.votes)
      if (missing || approved===null || (approved && p.fails==null)) return
      commit({entry:{...p,approved,fails:approved?p.fails:null},mission,attempt})
      break
    }
    case 'take-back':if (game.records.length) open('take-back');break
    case 'confirm-back':
      if (save(takeBack(game))) {
        close()
        render({follow:true})
        jump('editor')
        toast('已撤回上一筆提案')
      }
      break
    case 'assassinate':
      if (save({...game,assassination:value==='clear'?null:value})) render({flash:'.victory-icon'})
      break
  }
}

document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-act]')
  if (!button || button.disabled || afterDrag(e)) return
  perform(button.dataset.act,button.dataset.v)
})
document.addEventListener('change',e=>{
  const seat=Number(e.target.dataset.seat),role=e.target.value
  if (!visible||!seat||!roles.includes(role)) return
  const people=game.people.slice()
  people[seat-1]={...people[seat-1],role}
  drafts.delete(seat)
  if (save({...game,people})) {
    render()
    app.querySelector?.(`select[data-seat="${seat}"]`)?.focus({preventScroll:true})
  }
})
function hidePersonal() {
  if (!visible) return
  const f=current()
  if (f?.name==='person') {
    drafts.set(f.seat,{role:f.role,note:sheet.querySelector('#note').value})
    close()
  }
  visible=false
  render()
}
document.addEventListener('visibilitychange',()=>{if (document.hidden) hidePersonal()})
window.addEventListener('pagehide',hidePersonal)
window.addEventListener('scroll',updateDock,{passive:true})
sheet.addEventListener('cancel', e=>{ e.preventDefault(); back() })
sheet.addEventListener('click', e=>{
  if (e.target!==sheet) return
  const r = sheet.getBoundingClientRect()
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) back()
})
window.addEventListener('storage',e=>{ if (e.key===KEY || e.key===null) sync() })
window.addEventListener('pageshow',()=>{ if (stored!==null) sync() })
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault()
  nativePrompt=e
  if (current()?.name==='install') drawSheet(true)
})
window.addEventListener('appinstalled',()=>{
  nativePrompt=null
  dismiss()
  if (current()?.name==='install') close()
  render()
  toast('已加入主畫面')
})
displayMode.addEventListener?.('change',()=>render())

render({enter:true,follow:true})
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async()=>{
    await navigator.serviceWorker.ready
    offlineReady = true
    if (current()?.name==='menu') drawSheet(true)
  }).catch(()=>{ offlineReady=false })
}
