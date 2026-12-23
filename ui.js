import { goodCount, sizes, seatIds, threshold, tally, goodRoles, evilRoles, project } from './rules.js'

import { defaultLayout, rowsOf } from './seating.js'

const strokes = {
  table: '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M5 3h4m6 0h4M5 21h4m6 0h4"/>',
  vertical: '<path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4"/>',
  minus: '<path d="M5 12h14"/>',
  swap: '<path d="M3 7h17l-4-4M21 17H4l4 4"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  align: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M2 12h4m12 0h4M12 18v4"/><circle cx="12" cy="12" r="2"/>',
  users: '<circle cx="9" cy="7" r="3.5"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 4a3.5 3.5 0 0 1 0 7m2 3a5 5 0 0 1 4 5v1"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v3q0 3 3 3h10q3 0 3-3v-3"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14v3h3m4-3v3m-7 4h3m4-3v3h-1"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  shield: '<path d="M12 2 3.7 5.5v5q0 7.3 8.3 11 8.3-3.7 8.3-11v-5z"/><path d="m8.7 11.5 2 2 4.8-4.7"/>',
  bad: '<path d="M12 2 3.7 5.5v5q0 7.3 8.3 11 8.3-3.7 8.3-11v-5zM10 9l4 5m0-5-4 5"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  x: '<path d="m5.5 5.5 13 13m0-13-13 13"/>',
  check: '<path d="m4 12.5 5 5L20 6.7"/>',
  dots: '<circle cx="4.5" cy="12" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="19.5" cy="12" r="1.1" fill="currentColor"/>',
  vote: '<path d="M6 13H4.5L2 17v4h20v-4l-2.5-4H18M2 17h20M6 9l8-7 5 5-8 7z"/>',
  log: '<path d="M4 19.5V5a2.5 2.5 0 0 1 2.5-2.5H20v14H7a2.5 2.5 0 0 0 0 5h13m-1-5v5M9 7h6m-6 4h4"/>',
  mask: '<path d="M2 6c2-2 6-1 10 1 4-2 8-3 10-1 0 7-2 11-6 11-2 0-3-2-4-2s-2 2-4 2c-4 0-6-4-6-11Z"/><path d="m6 10 3 1m9-1-3 1"/>',
  crown: '<path d="m2 6 5.5 5L12 4l4.5 7L22 6l-3 11H5zM6 20h12"/>',
  sword: '<path d="m5 14 6 6m-3-3-5 5m6-6L19 6l2-4-5 1L6 13M3 19l3 3"/>',
  flag: '<path d="M5 22V4c6-5 8 4 15-1v11c-7 5-9-4-15 1"/>',
  reset: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  undo: '<path d="m9 4-6 6 6 6M3 10h11a6 6 0 0 1 6 6v4"/>',
  pen: '<path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/>',
  hide: '<path d="M3 3l18 18M10 5a11 11 0 0 1 12 7l-3 4M6 6c-2 1-3 3-4 6 3 6 9 9 15 5M9 9a4 4 0 0 0 6 6"/>',
  show: '<path d="M2 12a11 11 0 0 1 20 0 11 11 0 0 1-20 0Z"/><circle cx="12" cy="12" r="3.2"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3.1 3.1 0 1 1 5 2.3q-2 1.1-2 2.4m0 3.3v.2"/>',
  share: '<path d="M12 14V2m-4 4 4-4 4 4M8 9H4v12h16V9h-4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16H4q-2 0-2-3V5q0-3 3-3h8q3 0 3 2v1"/>',
  add: '<path d="M12 5v14m-7-7h14"/>',
  spark: '<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z" fill="currentColor" stroke="none"/>',
  feather: '<path d="M3 21 15 9m-8 8v-5l8-8a4.1 4.1 0 0 1 6 6l-3 3h-4l2 2-3 3H6"/>',
  hour: '<path d="M5 3h14M5 21h14M7 3v4c0 2 5 4 5 5s-5 3-5 5v4M17 3v4c0 2-5 4-5 5s5 3 5 5v4"/>'
}
export function icon(name, size=20) {
  return `<svg class="ic ic-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${strokes[name]}</svg>`
}
export const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c])
export const crest = '<img class="crest" src="./crest.svg" width="32" height="32" alt="">'
export const seatsText = nums => nums.length ? nums.join('、') + ' 號' : '未記錄'
export const romans = ['I','II','III','IV','V']
export const act = (name, label, css='', val='', props='') => `<button type="button" data-act="${name}" data-v="${val}" class="${css}" ${props}>${label}</button>`
export const pressed = (yes, label='') => `aria-pressed="${yes}" ${label ? `aria-label="${label}"` : ''}`
export const labelled = label => `aria-label="${label}" title="${label}"`
export const heading = (name, title) => `<h3 class="line-title">${icon(name)}${title}</h3>`
export const sides = count => `<span class="balance"><span class="blue">${icon('shield',16)}好人 ${goodCount[count]}</span><span class="pink">${icon('bad',16)}壞人 ${count-goodCount[count]}</span></span>`
export const sparks = `<div class="fires" aria-hidden="true">${Array(9).fill('<i></i>').join('')}</div>`
export const wordmark = `<div class="wordmark"><span></span>AVALON<span></span></div>`
export const titleArt = `<div class="scenery">${sparks}<div class="identity"><h1>阿瓦隆筆記</h1>${wordmark}</div></div>`
export const privacy = `<div class="privacy">${icon('lock',14)}紀錄只保存在這台裝置</div>`

export function chooseSeat(count, chosen) {
  return `<div class="seats" role="group" aria-label="我的座號">${seatIds(10).map(n =>
    act('choose-seat', `<b>${n}</b>${chosen===n ? icon('check',13) : ''}`, 'seat', n, pressed(n===chosen,`${n} 號`)+(n>count?' disabled':''))
  ).join('')}</div>`
}


export const CN=['','一','二','三','四','五']
export const playerName=(game,n)=>escape(game.people[n-1]?.name || '')
export const who=(game,n)=>`${n} 號${playerName(game,n)?' '+playerName(game,n):''}${n===game.me?'（我）':''}`
export const symbol=v=>v===1?'○':v===-1?'✕':''
export const voteText=v=>v===1?'同意':v===-1?'反對':'未記'
export const badge = (n,me) => `<span class="badge${n===me?' mine':''}">${n}</span>`
export const roleColor = role => !role?'':goodRoles.includes(role)?'blue':'pink'

export function seatControls(layout,canUndo=false) {
  const {upper,order}=layout
  const total=order.length
  return `<div class="seat-controls">
    <div class="distribution">
      ${act('arrange',icon('minus',16),'','less',labelled('上排減一人')+(upper===0?' disabled':''))}
      <span role="status">上排 <b>${upper}</b><i></i>下排 <b>${total-upper}</b></span>
      ${act('arrange',icon('add',16),'','more',labelled('上排加一人')+(upper===total?' disabled':''))}
    </div>
    ${act('arrange',icon('vertical',15)+'上下對調','flip','flip')}
    ${act('arrange',icon('undo',17),'place-undo','undo',labelled('復原排位')+(canUndo?'':' disabled'))}
  </div>`
}

export function longTable({layout,me,names=[],kind,selected=0,entry,mode,center}) {
  const arranging=kind==='arrange',choosing=kind==='setup'
  const seats=rowsOf(layout).map((row,side)=>{
    const edge=side?'下排':'上排'
    if (!row.length) return `<span class="empty-side" data-side="${side}">${kind==='live'?edge+'無人':'拖曳號碼到'+edge}</span>`
    return row.map((n,i)=>{
      const name=escape(names[n-1] || '')
      const lead=entry?.leader===n, team=entry?.team.includes(n), v=entry?.votes[n-1]
      const selectedSeat=arranging ? selected===n : choosing ? me===n : mode==='captain'?lead:mode==='team'?team:false
      const title=[`${n} 號`,name,me===n?'我':'',`${edge}第 ${i+1} 位`,lead?'隊長':'',team?'出隊':'',entry?voteText(v):''].filter(Boolean).join('，')
      const action=arranging?'select-place':choosing?'choose-seat':entry?'at-table':'players'
      const hint=arranging?'點選交換位置':choosing?'點選我的座號或拖曳移動':!entry?'編輯玩家':mode==='captain'?'選隊長':mode==='team'?'切換出隊':'切換投票'
      const seatClass=`chair${me===n?' own':''}${lead?' leading':''}${team?' deployed':''}${selected===n?' marked':''}`
      const info=`<b>${n}</b>${name?`<span class="seat-name" dir="auto">${name}</span>`:''}
        ${me===n?'<span class="own-tag">我</span>':''}
        ${lead?`<span class="lead-tag">${icon('crown',15)}</span>`:''}
        ${v?`<span class="vote-tag ${v===1?'ok':'ng'}">${symbol(v)}</span>`:''}`
      const label=`${title}，${hint}`
      const aria=(entry&&mode==='vote'||!entry&&!arranging&&!choosing)?labelled(label):pressed(!!selectedSeat,label)
      return act(action,info,seatClass,n,`data-side="${side}" ${aria}`)
    }).join('')
  }).join('')
  return `<div class="long-table ${kind}" role="group" aria-label="${layout.order.length} 人長桌，上排 ${layout.upper} 人，下排 ${layout.order.length-layout.upper} 人">
    <div class="felt" aria-hidden="true"><div class="engraving"></div><i></i><i></i><i></i><i></i></div>
    <div class="hub">${center}</div>
    <div class="places">${seats}</div>
    ${kind!=='live'?'<div class="landing" aria-hidden="true"></div><div class="drag-status" aria-hidden="true"></div>':''}
  </div>`
}

function installBanner(platform) {
  const ios = platform==='ios'
  return `<div class="install-tip">
    ${act('install', `<span class="tip-icon">${icon(ios?'share':'download',21)}</span><span><strong>加入主畫面 ${icon('next',13)}</strong>
      <small>${ios?'Safari 分享 → 加入主畫面 → 加入':'Chrome ⋮ → 加到主畫面 → 安裝'}</small></span>`, 'tip-info')}
    ${act('dismiss', icon('x',17), 'icon-btn', '', labelled('關閉安裝提示'))}</div>`
}

export function setupScreen({count, chosen, resetting, platform, banner, standalone, names=[], layout=defaultLayout(count), canUndo=false}) {
  const desktop = platform === 'desktop'
  const center=`<div class="table-title">${crest}<strong>${chosen?`我是 ${chosen} 號`:'點號碼選自己'}</strong></div>
    <small>上下拖曳換排，左右拖曳調位置</small>`
  return `<main class="setup-page">
    <div class="setup-box">
      ${titleArt}
      <div class="setup-tools">
        ${resetting ? act('cancel-reset',icon('back',17)+'返回本局','glass') : ''}
        ${!standalone && !banner ? act('install',icon(desktop?'qr':'download',17)+(desktop?'手機安裝':'安裝教學'),'glass') : ''}
        ${act('help',icon('help',20),'glass round','',labelled('使用說明'))}
      </div>
      <section class="config">
        <div class="config-content">
          <div class="desktop-heading">${crest}<h2>${resetting?'再開一局':'開局設定'}</h2></div>
          ${banner ? installBanner(platform) : ''}
          <div class="field">
            <div class="apart">${heading('users','玩家人數')}${sides(count)}</div>
            <div class="counts" role="group" aria-label="玩家人數">${Object.keys(sizes).map(n =>
              act('choose-count', n, 'count', n, pressed(+n===count,`${n} 人`))).join('')}</div>
          </div>
          <div class="field my-seat">
            <div class="apart">${heading('table','長桌座位')}
              ${act('players',icon('pen',15)+'名字與排位','roster-btn')}</div>
            ${longTable({kind:'setup',layout,me:chosen,names,center})}
            ${seatControls(layout,canUndo)}
            <div class="selection sr" role="status">${chosen?`我是 ${chosen} 號`:'請選擇座號'}</div>
          </div>
          ${resetting ? '<p class="reset-info">沿用玩家和座位。按「開始新局」會清除上局紀錄與推理。</p>' : ''}
          ${act('start',`<span>${resetting?'開始新局':'開始記錄'}</span>${icon('arrow',21)}`,'primary start','',chosen?'':'disabled')}
          ${privacy}
        </div>
      </section>
    </div>
  </main>`
}

export const voteSummary = p => {
  const {yes,no,missing} = tally(p.votes)
  return `<div class="totals"><span class="blue">${yes} 同意</span><span class="pink">${no} 反對</span>${missing?`<span>${missing} 未記</span>`:''}</div>`
}
export function roleSheet(game, seat, values) {
  const {role, note} = values
  const {log} = project(game)
  const ledger = log.length ? `<details class="ledger"><summary>查看 ${seat} 號的 ${log.length} 次投票 ${icon('down',16)}</summary>
    ${[...log].reverse().map(row=>{
      const vote = row.votes[seat-1]
      const tag = [row.leader===seat?'隊長':'',row.team.includes(seat)?'出隊':''].filter(Boolean).join('・')
      return `<div class="ledger-row"><span>任務 ${row.mission} · 提案 ${row.attempt}</span><span class="gold">${tag}</span>
        <strong class="${vote===1?'blue':vote===-1?'pink':''}">${vote===1?'同意':vote===-1?'反對':'未記'}</strong>
        <span>${row.approved?(row.won?'成功':'失敗'):'否決'}</span></div>`
    }).join('')}</details>` : ''
  const group = (list, color, label) => `<div class="role-group ${color}"><h4>${icon(color==='blue'?'shield':'bad',16)}${label}</h4>
    <div class="role-options">${list.map(r => act('role',r,'role-choice',r,pressed(role===r))).join('')}</div></div>`
  return `<div class="role-info apart">${log.length ? voteSummary({votes:log.map(row=>row.votes[seat-1])}) : '<span class="muted">尚無投票紀錄</span>'}
    ${act('role','未標記','neutral','','aria-pressed="'+(!role)+'"')}</div>
    ${group(goodRoles,'blue','好人陣營')}${group(evilRoles,'pink','壞人陣營')}
    <label class="note-label" for="note">私人筆記</label>
    <textarea id="note" maxlength="300" rows="3" placeholder="例如，第一輪就反對 3 號帶隊…">${escape(note)}</textarea>
    ${act('save-role',icon('check',19)+'儲存筆記','primary wide')}${ledger}`
}

export function detail(p, me) {
  const rows = [[1,'同意','blue'],[-1,'反對','pink'],[0,'未記','']]
  const votes = rows.map(([value,label,color])=>{
    const members = seatIds(p.votes.length).filter(n=>p.votes[n-1]===value)
    if (!members.length && !value) return ''
    return `<div class="vote-line ${color}"><span>${label} ${members.length}</span><div>${members.map(n=>badge(n,me)).join('')||'—'}</div></div>`
  }).join('')
  return `<div class="record-summary">${icon('crown',15)}${p.leader?`${p.leader} 號`:'未記'}<i></i>出隊　${seatsText(p.team)}</div>${votes}`
}

export function recordCard(p,i,me) {
  return `<article class="record-card">
    <div class="apart">
      <h4>第 ${p.attempt} 次提案</h4>
      <span class="result ${p.approved?(p.won?'blue':'pink'):''}">${p.approved?`任務${p.won?'成功':'失敗'} · ${p.fails} 失敗票`:'組隊否決'}</span>
      ${act('edit',icon('pen',16),'icon-btn',i,labelled(`編輯任務 ${p.mission} 第 ${p.attempt} 次提案`))}
    </div>${detail(p,me)}
  </article>`
}

export function timeline(game, score, filter=0) {
  const {log} = score
  const records = log.map((p,i)=>({...p,i})).filter(p=>!filter||p.mission===filter)
  if (!records.length) return `<div class="empty">${icon('log',32)}<h3>尚無提案紀錄</h3><p>記下提案後，就能在這裡回顧每一票。</p></div>`
  const groups = Array.from(new Set(records.map(p=>p.mission))).reverse()
  return groups.map(m=>`<section class="chapter">
    ${!filter?`<h3>任務 ${m}<span>${sizes[game.count][m-1]} 人</span></h3>`:''}
    ${records.filter(p=>p.mission===m).reverse().map(p=>recordCard(p,p.i,game.me)).join('')}
  </section>`).join('')
}

export const endLabels = {
  rejected: ['壞人獲勝','同一個任務連續五次組隊遭到否決。'],
  failed: ['壞人獲勝','已有三個任務失敗。'],
  hit: ['壞人獲勝','三個任務成功，但刺客找到了梅林。'],
  miss: ['好人獲勝','三個任務成功，梅林也躲過了刺殺。'],
  assassin: ['刺殺階段','已有三個任務成功。刺客有找到梅林嗎？']
}
export function endView(score) {
  const [title, reason] = endLabels[score.ending]
  const pending = score.ending==='assassin'
  return `<section class="final section">
    <div class="victory-icon ${pending?'gold':score.ending==='miss'?'blue':'pink'}">${icon(pending?'sword':'crown',40)}</div>
    <h2>${title}</h2><p>${reason}</p>
    ${pending?`<div class="dual end-buttons">${act('assassinate','沒刺中梅林','secondary blue','miss')}${act('assassinate','刺中梅林','secondary pink','hit')}</div>`:''}
    ${['hit','miss'].includes(score.ending)?act('assassinate','更正刺殺結果','link-btn','clear'):''}
    ${act('new',icon('reset',20)+'再開一局','primary wide')}
    ${act('jump',icon('log',17)+'回顧戰況表','link-btn','matrix')}
  </section>`
}
