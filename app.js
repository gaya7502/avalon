import { newGame, tally, project, validGame, saveRecord, takeBack, hasMarks, draft, sizes, platformFor } from './rules.js'
import { appView, setupScreen, roleSheet } from './ui.js'
import { sheetMarkup, installation, help, confirmation, review, editBody, picker, inspect, menu } from './sheets.js'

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
let game = null, resetting = false, count = 7, chosen = 0, tab = 'vote', privateView = false
let dismissed = false, offlineReady = false, nativePrompt = null
let frames = [], toastTimer
let stored = null, blocked = false
const current = () => frames[frames.length-1]
const score = () => project(game)
const editing = () => frames.find(s => s.name==='edit')
const proposal = () => editing()?.entry || game.draft
const playing = () => game && !resetting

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

function restore(raw) {
  const value = raw ? JSON.parse(raw) : null
  if (value && !validGame(value)) throw new Error('無法載入這個版本的筆記。')
  stored = raw
  game = value
  resetting = false
  count = game?.count || 7
  chosen = 0
  tab = 'vote'
  privateView = false
}

function save() {
  try {
    if (!blocked && localStorage.getItem(KEY)!==stored) {
      sync()
      return false
    }
    const data = JSON.stringify(game)
    localStorage.setItem(KEY,data)
    stored = data
    if (blocked) { blocked = false; warn('') }
  } catch { storageFailure() }
  return true
}
function sync() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw===stored || blocked) return
    restore(raw)
    close()
    render(true)
    toast('已載入另一個分頁的最新紀錄')
  } catch { storageFailure() }
}
try {
  dismissed = localStorage.getItem(TIP)==='1'
  stored = localStorage.getItem(KEY)
  try { restore(stored) } catch {
    warn('原有紀錄無法讀取。開始新局將覆蓋這筆紀錄。')
  }
} catch { storageFailure() }

function dismiss() {
  dismissed = true
  try { localStorage.setItem(TIP,'1') } catch { /* 安裝提示不影響記錄。 */ }
}

function render(top=false) {
  const oldFocus = document.activeElement?.closest?.('button')
  const keyFocus = oldFocus?.matches(':focus-visible') && !sheet.open
  app.innerHTML = playing() ? appView(game,score(),tab,privateView) : setupScreen({
    count, chosen, resetting, platform, standalone: installed(),
    banner: !installed() && !dismissed && !resetting && platform!=='desktop'
  })
  if (top) window.scrollTo(0,0)
  if (keyFocus) {
    const next = [...app.querySelectorAll('button')].find(b => b.dataset.act===oldFocus.dataset.act && b.dataset.v===oldFocus.dataset.v)
    next?.focus({preventScroll:true})
  }
}

function sheetData(frame) {
  switch (frame.name) {
    case 'install': return [installed()?'分享網站':'安裝到主畫面',installation({
      device:frame.device, platform, available:!!nativePrompt, standalone:installed(), publicUrl:PUBLIC_URL
    })]
    case 'help': return ['使用說明',help()]
    case 'menu': return ['本局設定',menu(game,offlineReady,installed())]
    case 'leader': return ['選擇隊長',picker(game.count,proposal().leader,true)]
    case 'me': return ['我的座號',picker(game.count,frame.value,false)]
    case 'person': return [`${frame.seat} 號${frame.seat===game.me?'（我）':''} · 身分筆記`,roleSheet(game,frame.seat,frame)]
    case 'clear': return ['清空本次提案？',confirmation('只會清除這次的隊長、出隊名單和投票。已儲存的提案和身分筆記會保留。','confirm-clear','確定清空')]
    case 'take-back': return ['撤回上筆提案？',confirmation(
      `上一筆投票會回到記票頁，可重新修改。${hasMarks(game.draft)?'目前尚未提交的出隊名單與票數將被取代。':''}${game.assassination?'刺殺結果也會一併撤回。':''}`,'confirm-back','確認撤回')]
    case 'inspect': return [`任務 ${frame.mission}`,inspect(frame.mission,game,score())]
    case 'review': return [`任務 ${frame.mission} · 第 ${frame.attempt} 次提案`,review(game,frame)]
    case 'edit': return [`編輯任務 ${frame.mission} · 提案 ${frame.attempt}`,editBody(game,frame)]
  }
}
function drawSheet(keep=false) {
  const oldScroll = keep ? sheet.scrollTop : (current().scroll || 0)
  const focus = sheet.contains(document.activeElement) && document.activeElement.matches(':focus-visible') ? document.activeElement.dataset : null
  const [title, body] = sheetData(current())
  sheet.className = 'sheet-'+current().name
  sheet.innerHTML = sheetMarkup(title,body,frames.length>1)
  if (!sheet.open) { document.body.classList.add('modal'); sheet.showModal() }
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
function changeTab(next) {
  close()
  tab = next
  render(true)
}
function proposalChanged() {
  if (editing()) drawSheet(true)
  else { save(); render() }
}
function changeBallot(action, n) {
  const p = proposal()
  if (action==='team') {
    if (p.team.includes(n)) p.team = p.team.filter(x=>x!==n)
    else {
      const needed = sizes[game.count][(editing()?.mission||score().mission)-1]
      if (p.team.length>=needed) {
        const msg = `這次最多 ${needed} 人，請先取消一位隊員`
        if (editing()) {
          const el = sheet.querySelector('.edit-footer .totals')
          const old = el.innerHTML
          if (!el.querySelector('.row-error')) {
            el.innerHTML = '<span class="row-error" role="alert">請先取消一位隊員</span>'
            setTimeout(()=>{el.innerHTML=old},1800)
          }
        } else toast(msg)
        return
      }
      p.team = [...p.team,n].sort((a,b)=>a-b)
    }
  } else if (action==='fill') p.votes = p.votes.map(v=>v||n)
  else {
    const v = action==='yes'?1:-1
    p.votes[n-1] = p.votes[n-1]===v ? 0 : v
  }
  proposalChanged()
}

function reviewEntry() {
  const edit = editing()
  const {leader,team,votes} = proposal()
  const {mission,attempt,index} = edit||score()
  const approved = tally(votes).approved ?? edit?.entry.approved ?? null
  const fails = approved===true && edit?.entry.approved ? edit.entry.fails : null
  open('review',{ mission, attempt, index, entry:{ leader,team:[...team],votes:[...votes],approved,fails } })
}
function commit() {
  const {entry,index,mission,attempt} = current()
  const isEdit = index!==undefined
  try { game = saveRecord(game, entry, index) }
  catch (e) { sheet.querySelector('#review-error').textContent=e.message;return }
  if (!save()) return
  close()
  if (!isEdit) tab = 'vote'
  render(!isEdit)
  toast(`任務 ${mission} · 提案 ${attempt} 已${isEdit?'更新':'儲存'}`)
}
function startGame() {
  if (!chosen || chosen>count) return
  game = newGame(count,chosen)
  resetting = false
  privateView = false
  if (!save()) return
  if (!blocked) warn('')
  changeTab('vote')
}

async function perform(action, value) {
  const n = Number(value), frame=current()
  switch (action) {
    case 'close': close(); break
    case 'back': back(); break
    case 'choose-count':
      count = n
      if (chosen>n) chosen=0
      render()
      break
    case 'choose-seat':
      if (frame?.name==='me') { frame.value=n; drawSheet(true) }
      else { chosen=n; render() }
      break
    case 'start': startGame(); break
    case 'new':
      resetting = true
      chosen = 0
      count = game.count
      close()
      render(true)
      break
    case 'cancel-reset': resetting=false; render(true); break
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
    case 'change-me': open('me',{value:game.me});break
    case 'confirm-me':
      game.me=frame.value
      save();close();render();break
    case 'tab': changeTab(value);break
    case 'privacy': privateView=!privateView; render();break
    case 'person':
      if (tab==='people' && privateView) return
      open('person',{seat:n,...game.people[n-1]})
      break
    case 'role':
      frame.role = value
      frame.note = sheet.querySelector('#note').value
      drawSheet(true)
      break
    case 'save-role':
      game.people[frame.seat-1]={role:frame.role,note:sheet.querySelector('#note').value.trim()}
      if (save()) { close();render();toast(`已儲存 ${frame.seat} 號的筆記`) }
      break
    case 'captain': open('leader');break
    case 'pick-leader':
      proposal().leader = n
      back()
      proposalChanged()
      break
    case 'clear':open('clear');break
    case 'confirm-clear':
      Object.assign(proposal(),draft(game.count))
      back()
      proposalChanged()
      break
    case 'yes': case 'no': case 'team': case 'fill': changeBallot(action,n);break
    case 'inspect': open('inspect',{mission:n});break
    case 'to-active': changeTab('vote');break
    case 'review': reviewEntry();break
    case 'approved': frame.entry.approved=!!n; frame.entry.fails=null; drawSheet(true);break
    case 'fails': frame.entry.fails=n; drawSheet(true);break
    case 'commit': commit();break
    case 'edit': {
      const {mission,attempt}=score().log[n]
      const entry=JSON.parse(JSON.stringify(game.records[n]))
      open('edit',{index:n,entry,mission,attempt})
      break
    }
    case 'take-back': if (game.records.length) open('take-back');break
    case 'confirm-back':
      game=takeBack(game)
      if (save()) {changeTab('vote');toast('上一筆提案已回到記票頁')}
      break
    case 'assassinate':
      game.assassination = value==='clear'?null:value
      save()
      render()
      break
  }
}

document.addEventListener('click',e=>{
  const button = e.target.closest('button[data-act]')
  if (button && !button.disabled) perform(button.dataset.act,button.dataset.v)
})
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

render()
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async()=>{
    await navigator.serviceWorker.ready
    offlineReady = true
    if (current()?.name==='menu') drawSheet(true)
  }).catch(()=>{ offlineReady=false })
}
