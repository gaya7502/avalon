import {act, icon, pressed, labelled, detail, sides, timeline, voteSummary, escape, longTable, seatControls, who, chooseSeat, crest} from './ui.js'
import {seatIds, threshold, sizes, tally} from './rules.js'

export function sheetMarkup(title, body, back=false) {
  return `<div class="sheet-head">
    ${back?act('back',icon('back'),'icon-btn','',labelled('返回')):''}
    <h2 id="sheet-title">${title}</h2>
    ${act('close',icon('x'),'icon-btn','',labelled('關閉'))}
  </div><div class="sheet-body">${body}</div>`
}

export function confirmation(message, action, confirmLabel) {
  return `<p class="body-copy">${message}</p><div class="dual">
    ${act('back','取消','secondary')}${act(action,confirmLabel,'primary')}
  </div>`
}

export function review(game, stage) {
  const {entry, mission, attempt, index} = stage
  const {approved, fails} = entry
  const {missing, approved:auto} = tally(entry.votes)
  const required = threshold(game.count, mission)
  const needed = sizes[game.count][mission-1]
  const complete = approved===false || (approved===true && fails!==null)
  const action = index !== undefined ? '儲存修改' :
    approved===false ? (attempt===5?'確認第 5 次否決':'確認否決，換下一隊') : '儲存紀錄'
  return `<div class="review-summary">${detail(entry, game.me)}</div>
    ${entry.team.length<needed?`<p class="muted result-note">出隊名單還差 ${needed-entry.team.length} 人，儲存後可再補記。</p>`:''}
    ${auto===null?`<h3 class="review-title">這次組隊有通過嗎？</h3>
       <p class="muted">還有 ${missing} 票未記，可直接選擇現場結果。</p>
       <div class="dual approve">${act('approved','通過','choice blue',1,pressed(approved===true))}
         ${act('approved','否決','choice pink',0,pressed(approved===false))}</div>`:
      `<div class="status-line ${approved?'blue':'pink'}">${icon(approved?'check':'x',18)}組隊${approved?'通過':'未通過'}${missing?`<small>仍有 ${missing} 票可補記</small>`:''}</div>`}
    ${approved?`<h3 class="review-title">任務有幾張黑票？</h3>
      <p class="muted">${required===2?'七人以上的第四個任務，至少 2 張失敗票才會失敗。':'有 1 張失敗票，任務就會失敗。'}</p>
      <div class="fail-count">${Array.from({length:needed+1},(_,i)=>act('fails',String(i),'choice',i,pressed(fails===i,`${i} 張失敗票`))).join('')}</div>
      <div class="outcome" role="status">${fails===null?'請選擇失敗票數':fails<required?'<strong class="blue">任務成功</strong>':'<strong class="pink">任務失敗</strong>'}</div>`:
      approved===false?`<p class="muted result-note">${attempt===5?'同一任務第五次否決，壞人獲勝。':'這次提案會留在紀錄中，同一任務可再次組隊。'}</p>`:''}
    <div id="review-error" role="alert" class="pink"></div>
    ${act('commit',action,'primary wide','',complete?'':'disabled')}`
}

export function picker(count, selected) {
  return `<p class="muted">只變更「我」的標記，原有的投票和筆記會留在原座號。</p>
    ${chooseSeat(count,selected)}${act('confirm-me','確認座號','primary wide')}`
}

export function arrangeMap({names,layout,me,selected,history=[]}) {
  const inUpper=layout.order.indexOf(selected)<layout.upper
  const center=selected?`<strong>已選 ${selected} 號・再點一位互換</strong>
    ${act('arrange',icon(inUpper?'down':'up',15)+(inUpper?'移到下排':'移到上排'),'hub-btn','across')}`:
    `<div class="table-title">${crest}<strong>拖曳號碼調位置</strong></div><small>也可依序點兩個號碼互換</small>`
  return longTable({kind:'arrange',layout,me,names,selected,center})+seatControls(layout,history.length>0)
}

export function players(frame) {
  const {names,layout:{order},me,focus}=frame
  const fields=seatIds(order.length).map(n=>`<label class="name-field${n===focus?' focused':''}"><b>${n}</b>
    <input type="text" inputmode="text" autocomplete="off" enterkeyhint="${n===names.length?'done':'next'}" maxlength="12" spellcheck="false"
      id="name-${n}" data-name="${n}" placeholder="${n===me?'我':'名字'}" value="${escape(names[n-1]||'')}" aria-label="${n} 號名字" dir="auto"></label>`).join('')
  return `<div id="arrange-map">${arrangeMap(frame)}</div>
    <div class="layout-tools">
      ${act('arrange','平均排開','', 'even')}
      ${act('arrange',icon('swap',15)+'左右反轉','', 'reverse')}
      ${act('arrange',icon('reset',15)+'重設座位','', 'sort')}
    </div>
    <div class="name-head apart"><h3>玩家名字 <small>選填</small></h3>${act('clear-names','清空名字','link-btn')}</div>
    <div class="name-fields">${fields}</div>
    <p class="name-info">名字和紀錄跟著號碼移動。留白時只顯示號碼。</p>
    <div class="save-layout">${act('save-players',icon('check',18)+'儲存座位與名字','primary wide')}</div>`
}

export function cellSheet(game,{seat,entry,mission,attempt}) {
  const vote=entry.votes[seat-1]
  const team=entry.team.includes(seat)
  const captain=entry.leader===seat
  const need=sizes[game.count][mission-1]
  return `<div class="apart cell-heading"><h3>任務 ${mission} · 第 ${attempt} 次提案</h3>
    ${act('players',icon('pen',15)+'改名字','roster-btn',seat)}</div>
    <div class="cell-votes">${[[1,'○ 同意','blue'],[-1,'✕ 反對','pink'],[0,'清除','']].map(([v,name,color])=>act('cell-vote',name,'choice '+color,v,pressed(vote===v))).join('')}</div>
    <div class="cell-flags">
      ${act('cell-team',icon('users',18)+`派上任務　${entry.team.length} / ${need}`+(team?icon('check',18):''),'choice','',pressed(team))}
      ${act('cell-captain',icon('crown',18)+'設為隊長'+(captain?icon('check',18):''),'choice','',pressed(captain))}
    </div>
    <div id="review-error" class="pink" role="alert"></div>
    <div class="dual cell-footer">${act('full-edit','編輯整列','secondary')}${act('save-cell','完成','primary')}</div>`
}

export function inspect(m,game,score) {
  const needed = sizes[game.count][m-1]
  const rule = threshold(game.count,m)===2?'至少 2 張失敗票才會失敗':'1 張失敗票就會失敗'
  const current = !score.ending && score.mission===m
  return `<div class="fact">${icon('users',20)}出隊 ${needed} 人 · ${rule}</div>
    ${current ? act('to-active',`記錄第 ${score.attempt} 次提案`+icon('arrow',17),'primary wide'):''}
    ${score.log.some(p=>p.mission===m) ? timeline(game,score,m) : `<p class="muted center">${current?'本任務尚無已儲存的提案。':'尚未進行此任務。'}</p>`}`
}

export function menu(game, ready, standalone) {
  const item = (action,glyph,label,value='') => act(action,icon(glyph,19)+label+icon('next',16),'menu-item',value)
  return `<div class="menu-balance">${game.count} 人局 ${sides(game.count)}</div>
    <div class="menu">
      ${item('players','table','排座位與名字')}
      ${item('change-me','user',`我的座號　${game.me} 號`)}
      ${item('help','help','使用說明與人數表')}
      ${item('install',standalone?'qr':'download',standalone?'分享網站':'安裝與分享')}
      ${game.records.length ? item('take-back','undo','撤回上筆提案') : ''}
      ${item('new','reset','再開一局')}
    </div>
    <div class="storage-note">${icon(ready?'check':'lock',15)}${ready?'已可離線使用 ・ 長桌版':'紀錄保存在此瀏覽器'}</div>`
}

export function help() {
  const table = Object.keys(sizes).map(c=>`<tr><th scope="row">${c} 人</th>${sizes[c].map((s,i)=>`<td>${s}${threshold(+c,i+1)===2?'<sup>雙</sup>':''}</td>`).join('')}</tr>`).join('')
  return `<div class="guide">
    <h3>1　照著現場排座位</h3>
    <p>選人數後點號碼標記自己，直接拖曳就能換排、調整左右順序和間距。按「上下對調」能交換兩整排，按「＋」「−」能調整上排人數。鍵盤也可以用方向鍵移動號碼。</p>
    <p>開局前按「名字與排位」，開局後按「排座位」。點一位可選擇移到另一排，再點另一位就能互換。按「平均排開」可保留順序並對齊間距。姓名、投票和筆記都跟著號碼。</p>
    <h3>2　記錄投票和結果</h3>
    <p>在長桌下選「隊長」「出隊」或「投票」，再點座位。每次提案會由順時針下一位接任隊長（上排往右、下排往左），可手動更改。投票依序切換同意、反對、空白。多數同意時可先標反對的人，再按「其餘同意」。</p>
    <h3>3　記錄任務結果</h3>
    <p>組隊要過半數同意，平票算否決。票數不足時可以手動選現場結果。組隊通過後，記下失敗票數。若同一任務連續五次組隊失敗，壞人獲勝。</p>
    <table aria-label="各任務出隊人數"><thead><tr><th>玩家</th>${seatIds(5).map(n=>`<th>${n}</th>`).join('')}</tr></thead><tbody>${table}</tbody></table>
    <p><b>雙</b> 表示這個任務至少要有兩張失敗票才會失敗。三個任務成功後可記錄刺殺結果。</p>
    <h3>4　查戰況和修改紀錄</h3>
    <p>金底是出隊玩家，白色角標是隊長。○ 代表同意，✕ 代表反對。每次任務有黑票，所有出隊者的「遇黑」就加一，即使該任務成功也會計入。遇黑次數不能判斷誰投了黑票。</p>
    <p>點格子改一個人、點左側列號編輯整列、點黑白球修正結果。若更改組隊結果會影響後續提案，請從選單依序撤回。復原可回到本局最近 40 步。</p>
    <h3>5　留下自己的線索</h3>
    <p>「我的推理」預設隱藏。打開後可標記身分，點名字寫下筆記或查看歷次投票。切換到其他 App 時會自動藏起來。</p>
    <h3>紀錄存在哪裡？</h3>
    <p>不用登入，不會上傳投票或筆記。同一瀏覽器重新整理可接著記錄。不同裝置、瀏覽器或主畫面版可能各自儲存，建議先安裝，再從主畫面開局。清除網站資料、結束私密瀏覽或開新局會失去原紀錄。</p>
    ${act('install',icon('phone',18)+'安裝與分享','secondary wide')}
  </div>`
}

export function installation({device, platform, available, standalone, publicUrl}) {
  const ios = device==='ios'
  const list = ios ? [
    '用 Safari 開啟這個網站。',
    `點「分享」${icon('share',16)}。若沒看到，先打開頁面選單。`,
    '向下捲動，選「加入主畫面」。若有「打開為網頁 App」，請保持開啟。',
    '點「加入」，再從主畫面開啟。'
  ] : [
    '用 Chrome 開啟這個網站。',
    '點右上角的「⋮」，選「加到主畫面」或「安裝並建立捷徑」。',
    '選「安裝」並依提示確認。部分版本會直接顯示「安裝應用程式」。'
  ]
  return `<div class="install">
    ${platform==='desktop'||standalone?`<div class="phone-qr"><img src="./phone.png" width="164" height="164" alt="手機掃描以開啟阿瓦隆筆記"><div><strong>用手機掃碼開啟</strong><p>只分享網站網址，<br>不會帶入你的紀錄。</p></div></div>`:''}
    ${!standalone?`<div class="dual devices">${act('device','iPhone / iPad','choice','ios',pressed(ios))}${act('device','Android','choice','android',pressed(!ios))}</div>
      <ol>${list.map(s=>`<li>${s}</li>`).join('')}</ol>
      <p class="muted">建議安裝後從主畫面開局。瀏覽器與主畫面版的紀錄可能分開儲存。</p>`:''}
    ${available&&!standalone&&platform==='android'&&!ios ? act('native-install',icon('download',18)+'立即安裝','primary wide'):''}
    <div class="copy-line"><span>${escape(publicUrl)}</span>${act('copy',icon('copy',16)+'複製','secondary small')}</div>
  </div>`
}
