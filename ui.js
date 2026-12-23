import { goodCount, sizes, seatIds, threshold, tally, hasMarks, goodRoles, evilRoles, project } from './rules.js'

const strokes = {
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

function installBanner(platform) {
  const ios = platform==='ios'
  return `<div class="install-tip">
    ${act('install', `<span class="tip-icon">${icon(ios?'share':'download',21)}</span><span><strong>加入主畫面 ${icon('next',13)}</strong>
      <small>${ios?'Safari 分享 → 加入主畫面 → 加入':'Chrome ⋮ → 加到主畫面 → 安裝'}</small></span>`, 'tip-info')}
    ${act('dismiss', icon('x',17), 'icon-btn', '', labelled('關閉安裝提示'))}</div>`
}

export function setupScreen({count, chosen, resetting, platform, banner, standalone}) {
  const desktop = platform === 'desktop'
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
            <div class="apart">${heading('user','我的座號')}<span class="selection ${chosen?'gold':''}">${chosen?`我是 ${chosen} 號`:'請選擇座號'}</span></div>
            ${chooseSeat(count,chosen)}
          </div>
          ${resetting ? '<p class="reset-info">按下「開始新局」後，上一局的紀錄會清除。</p>' : ''}
          ${act('start',`<span>${resetting?'開始新局':'開始記錄'}</span>${icon('arrow',21)}`,'primary start','',chosen?'':'disabled')}
          ${privacy}
        </div>
      </section>
    </div>
  </main>`
}

export function tracker(game, score) {
  const { mission, attempt, success, failure, outcomes, ending } = score
  const { count } = game
  return `<section class="tracker">
    <div class="apart topline">
      <h2>${ending?'本局戰況':`任務 ${mission} <span>第 ${attempt} 次提案</span>`}</h2>
      <div class="scores"><span class="blue">${icon('shield',17)}成功 ${success}</span><span class="pink">${icon('bad',17)}失敗 ${failure}</span></div>
    </div>
    <div class="track">${sizes[count].map((size,i)=>{
      const current = !ending && mission===i+1
      const done = outcomes[i] !== null
      const state = done ? (outcomes[i]?'won':'lost') : current?'current':''
      const special = threshold(count,i+1)===2
      const label = `任務 ${i+1}，${size} 人${special?'，兩張失敗票才失敗':''}${done?(outcomes[i]?'，成功':'，失敗'):current?'，目前任務':''}`
      return act('inspect',`<span class="node">${done?icon(outcomes[i]?'check':'x',19):romans[i]}</span>
        <small>${size} 人${special?'<em>雙</em>':''}</small>`, `station ${state}`, i+1, labelled(label))
    }).join('')}</div>
    ${!ending && (attempt===5 || threshold(count,mission)===2) ? `<div class="stage-hint">${attempt===5?'本次再遭否決，壞人獲勝。':''}${threshold(count,mission)===2?'此任務要有 2 張失敗票才會失敗。':''}</div>` : ''}
  </section>`
}

export const badge = (n,me) => `<span class="badge${n===me?' mine':''}">${n}</span>`
export const captain = n => n ? `${n} 號隊長` : '選隊長'

export function voting(game, proposal, needed, edit=false) {
  const { team, votes, leader } = proposal
  const { missing } = tally(votes)
  return `<section class="vote-panel">
    <div class="vote-tools apart">
      ${act('captain',`${icon('crown',17)}${captain(leader)}${icon('down',13)}`,'captain','',labelled('選擇隊長，選填'))}
      <div class="shortcuts">
        ${missing ? act('fill','其餘同意','quick blue',1)+act('fill','其餘反對','quick pink',-1) : '<span class="all-in">'+icon('check',15)+'已全數記錄</span>'}
        ${act('clear',icon('reset',16),'icon-btn clear','',labelled('清空本次提案')+(hasMarks(proposal)||leader?'':' disabled'))}
      </div>
    </div>
    <div class="row-head ballot"><span>座號</span><span>出隊 <b>${team.length}/${needed}</b></span><span>組隊投票</span></div>
    ${seatIds(game.count).map(n=>{
      const own = n===game.me, member = team.includes(n), vote = votes[n-1]
      const who = `${badge(n,game.me)}${own?'<small class="gold">我</small>':''}${leader===n?icon('crown',12):''}`
      return `<div class="ballot row">
        ${edit ? `<span class="person">${who}</span>` : act('person',who,'person',n,labelled(`${n} 號${own?'（我）':''}的身分筆記`))}
        ${act('team', icon(member?'check':'add',18),'on-team',n,pressed(member,`${n} 號出隊`))}
        ${act('yes',icon('check',16)+'同意','yes vote-btn',n,pressed(vote===1,`${n} 號同意`))}
        ${act('no',icon('x',16)+'反對','no vote-btn',n,pressed(vote===-1,`${n} 號反對`))}
      </div>`
    }).join('')}
  </section>`
}

export const voteSummary = p => {
  const {yes,no,missing} = tally(p.votes)
  return `<div class="totals"><span class="blue">${yes} 同意</span><span class="pink">${no} 反對</span>${missing?`<span>${missing} 未記</span>`:''}</div>`
}
export function commitBar(p) {
  const { approved } = tally(p.votes)
  const action = approved===true?'記任務結果':approved===false?'記錄否決':'記錄提案'
  return `<div class="commit-bar"><div>${voteSummary(p)}<small>${approved===true?'組隊通過':approved===false?'組隊未通過':'未記的票可稍後補上'}</small></div>
    ${act('review',action+icon('arrow',17),'primary')}</div>`
}

export const roleColor = role => !role?'':goodRoles.includes(role)?'blue':'pink'
export function peopleView(game, hidden) {
  return `<section class="people section">
    <div class="section-title apart"><h2>身分推測</h2>
      ${act('privacy',icon(hidden?'show':'hide',17)+(hidden?'顯示推測':'隱藏推測'),'secondary small')}</div>
    <p class="muted">${hidden?'推測和筆記已隱藏。':'點選座號，記下你的推測與線索。'}</p>
    <div class="person-list">${game.people.map((p,i)=>{
      const n = i+1
      return act('person',`${badge(n,game.me)}
        <div class="role-text"><strong>${n} 號${n===game.me?' <small>我</small>':''}</strong>
        ${!hidden&&p.note?`<span>${escape(p.note)}</span>`:''}</div>
        <span class="role-name ${hidden?'':roleColor(p.role)}">${hidden?'••••':p.role||'未標記'}</span>${icon('next',16)}`,'person-card',n,hidden?'disabled':'')
    }).join('')}</div>
  </section>`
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

export function historyView(game,score) {
  return `<section class="history section">
    <div class="section-title apart"><h2>提案紀錄</h2>${score.log.length?act('take-back',icon('undo',16)+'撤回上筆','secondary small'):''}</div>
    ${timeline(game,score)}
  </section>`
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
    ${pending?`<div class="dual end-buttons">${act('assassinate','刺殺失敗','secondary blue','miss')}${act('assassinate','刺殺成功','secondary pink','hit')}</div>`:''}
    ${['hit','miss'].includes(score.ending)?act('assassinate','更正刺殺結果','link-btn','clear'):''}
    ${act('new',icon('reset',20)+'再開一局','primary wide')}
    ${act('tab',icon('log',17)+'回顧紀錄','link-btn','history')}
  </section>`
}

export function appView(game, score, tab, privacyOn) {
  const nav = [['vote','vote',score.ending?'戰況':'記票'],['people','mask','身分'],['history','log','紀錄']]
  const ballot = tab==='vote'&&!score.ending
  return `<div class="play-page ${ballot?'active-ballot':''}">
    <header class="play-head"><div class="brand">${crest}<h1>阿瓦隆筆記</h1></div>
      <div class="head-tools">${act('change-me',icon('user',16)+`${game.me} 號`,'me')}
      ${act('menu',icon('dots',22),'icon-btn','','aria-label="更多選項"')}</div>
    </header>
    <main class="desk">
      <div class="side">${tracker(game,score)}
        <nav class="nav" aria-label="主要功能">${nav.map(([id,glyph,name])=>act('tab',icon(glyph,21)+name,'tab',id,tab===id?'aria-current="page"':'')).join('')}</nav>
        <div class="side-foot">${sides(game.count)}${act('help',icon('help',17)+'使用說明','link-btn')}${privacy}</div>
      </div>
      <div class="workbench">${ballot?voting(game,game.draft,score.needed)+commitBar(game.draft)
       :tab==='people'?peopleView(game,privacyOn):tab==='history'?historyView(game,score):endView(score)}</div>
    </main>
  </div>`
}
