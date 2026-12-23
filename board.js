import { sizes, seatIds, goodCount, threshold, tally, statistics, nextAtTable, roles, goodRoles, evilRoles } from './rules.js'
import { act, icon, crest, pressed, labelled, escape, who, playerName, roundTable, badge,
  roleColor, endView, CN, romans, symbol, voteText, heading, privacy, sparks, voteSummary } from './ui.js'

function tracker(game, score) {
  const {count} = game
  const denied = score.ending==='rejected'?5:score.ending?0:score.attempt-1
  const status = score.ending ? score.ending==='assassin'?'刺殺階段':'本局結束' : `任務${CN[score.mission]} ・ 提案 ${score.attempt}`
  return `<section class="tracker" aria-label="任務進度">
    ${sparks}
    <div class="track-top apart"><h2>${status}</h2>
      <div class="scores"><span class="blue">${icon('shield',16)}成功 <b>${score.success}</b></span>
        <span class="pink">${icon('bad',16)}失敗 <b>${score.failure}</b></span></div>
    </div>
    <div class="quests">${sizes[count].map((size,i)=>{
      const won=score.outcomes[i], current=!score.ending&&score.mission===i+1
      const double=threshold(count,i+1)===2
      const state=current?'進行中':won===null?'未進行':won?'成功':'失敗'
      const name=`任務${CN[i+1]}，${size} 人${double?'，需兩黑才失敗':''}，${state}`
      return act('inspect',`<span class="medal">${size}${won===null?'':icon(won?'check':'x',13)}</span>
        <small>${romans[i]}${double?'<em>雙黑</em>':''}</small>`,`quest ${current?'now':won===null?'':won?'won':'lost'}`,i+1,labelled(name))
    }).join('')}</div>
    <div class="denials" aria-label="已連續否決 ${denied} 次"><span>連續否決</span>
      ${seatIds(5).map(i=>`<i class="${i<=denied?'lit':''}"></i>`).join('')}<b>${denied} / 5</b>
      ${denied===4?'<strong class="pink">再否決就結束</strong>':''}
    </div>
  </section>`
}

function tablePanel(game,score,opts) {
  const {mode,folded,edit}=opts
  const active=edit || (!score.ending ? score : null)
  const p=edit?.entry || (active?game.draft:null)
  const need=active?sizes[game.count][active.mission-1]:0
  const votes=p?tally(p.votes):null
  const title=edit?`改 ${edit.mission}-${edit.attempt}`:active?`任務${CN[active.mission]}`:score.ending==='assassin'?'刺殺階段':'本局結束'
  const modes=[['captain','crown','隊長'],['team','users','出隊'],['vote','vote','投票']]
  const center=`<small>${title}</small>${!p?crest:mode==='captain'?`<strong>${p.leader?`${p.leader} 號隊長`:'點選隊長'}</strong>`:
    mode==='team'?`<strong>出隊 ${p.team.length} / ${need}</strong>`:
    `<strong><span class="blue">○ ${votes.yes}</span>　<span class="pink">✕ ${votes.no}</span></strong>`}
    ${act('jump',(p?mode==='vote'&&votes.approved!==null?'記結果':'記票':'看結果')+icon('next',13),'hub-btn','editor')}`
  const arrange=act('players',icon('swap',16)+'排座位','roster-btn')
  const toggle=act('fold',icon(folded?'down':'up',18),'icon-btn','',labelled(folded?'展開圓桌':'收合圓桌')+` aria-expanded="${!folded}"`)
  return `<section class="panel table-panel${folded?' folded':''}" id="table">
    <div class="panel-head">${heading('table','圓桌')}${act('change-me',`我・${game.me} 號`,'self-link')}${arrange}${toggle}</div>
    ${!folded?`${roundTable({kind:'live',order:game.order,me:game.me,names:game.people.map(p=>p.name),entry:p,mode,center})}
      ${p?`<div class="modes" role="group" aria-label="圓桌操作">
        ${modes.map(([key,glyph,label])=>act('mode',icon(glyph,16)+label,'',key,pressed(key===mode))).join('')}</div>
        <p class="mode-hint">${mode==='captain'?'點座位指定隊長，再點一次就取消':mode==='team'?'點座位選出隊玩家，金色代表已選取':'點座位切換　○ 同意 → ✕ 反對 → 空白'}</p>`:''}`:''}
  </section>`
}

export function balls(white,black) {
  return `<span class="balls" aria-hidden="true">${'<i></i>'.repeat(white)}${'<i class="black"></i>'.repeat(black)}</span>`
}

function matrix(game,score,edit) {
  const {count,me,people}=game
  const ids=seatIds(count), names=people.some(p=>p.name)
  const {trips,black}=statistics(count,score.log)
  const rows=score.log.slice()
  if (!score.ending) rows.push({...game.draft,mission:score.mission,attempt:score.attempt})
  const current=edit?edit.index:rows.length-1
  const head=ids.map(n=>{
    const name=playerName(game,n)
    return `<th scope="col" class="${n===me?'mine':''}">${act('players',
      `<b>${n}</b>${names?`<span class="vertical" dir="auto">${name||'　'}</span>`:''}`,'column-player',n,labelled(who(game,n)+'，編輯玩家'))}</th>`
  }).join('')
  const body=rows.map((row,i)=>{
    const {mission:m,attempt:k}=row
    const needed=sizes[count][m-1]
    const data=i===edit?.index?edit.entry:row
    const sub=`任務${CN[m]}　${needed} 人${threshold(count,m)===2?'・需兩黑才失敗':''}`
    const band=k===1?`<tr class="band"><th></th><td colspan="${count}">${sub}</td></tr>`:''
    const cells=ids.map(n=>{
      const leader=n===data.leader, team=data.team.includes(n), v=data.votes[n-1]
      const label=`${m}-${k}，${who(game,n)}${leader?'，隊長':''}${team?'，出隊':''}，${voteText(v)}`
      return `<td class="${team?'on-trip':''}${leader?' leader':''}">${act('cell',symbol(v),v===-1?'against':'',i+'-'+n,labelled(label))}</td>`
    }).join('')
    const rowLabel=act('edit',`${m}-${k}`,'row-btn',i,labelled(`編輯任務${CN[m]}第 ${k} 次提案`))
    const result=row.approved?`<tr class="quest-result ${row.won?'won':'lost'}"><th>${icon(row.won?'check':'x',15)}</th>
      <td colspan="${count}">${act('result',`${balls(needed-row.fails,row.fails)}白 ${needed-row.fails}・黑 ${row.fails} <b>任務${row.won?'成功':'失敗'}</b>${icon('pen',13)}`,'',i,labelled(`任務${CN[m]}，白 ${needed-row.fails} 黑 ${row.fails}，${row.won?'成功':'失敗'}，修改結果`))}</td></tr>`:''
    return `${band}<tr class="attempt${i===current?' selected':''}"><th scope="row">${rowLabel}</th>${cells}</tr>${result}`
  }).join('')
  const sum=(label,nums,flag='')=>`<tr><th scope="row">${label}</th>${nums.map(n=>`<td class="${n?flag:'zero'}">${n||'·'}</td>`).join('')}</tr>`
  return `<section class="panel matrix" id="matrix">
    <div class="panel-head">${heading('log','戰況表')}<span class="tiny">點格子修改・點列號編輯整列</span></div>
    <div class="grid-wrap" tabindex="0" role="region" aria-label="可捲動的逐票紀錄">
      <table class="grid players-${count}" aria-label="每次提案的投票與任務結果">
        <colgroup><col class="row-label">${'<col>'.repeat(count)}</colgroup>
        <thead><tr><th scope="col">提案</th>${head}</tr></thead><tbody>${body}</tbody>
        <tfoot>${sum('出任務',trips)}${sum('遇黑',black,'hot')}</tfoot>
      </table>
    </div>
    <div class="legend"><span><i></i>出隊</span><span><i></i>隊長</span><span><b>○</b>同意</span><span><b>✕</b>反對</span></div>
  </section>`
}

function chips(game,p,action,label) {
  const {count}=game
  const cols=count===5?5:Math.ceil(count/2)
  return `<div class="chips cols-${cols}" role="group" aria-label="${label}">${seatIds(count).map(n=>{
    const name=playerName(game,n)
    const selected=action==='captain'?p.leader===n:action==='team'?p.team.includes(n):false
    const vote=action==='vote'?p.votes[n-1]:0
    const status=action==='vote'?voteText(vote):selected?'已選':'未選'
    const aria=`${label}，${who(game,n)}，${status}`
    const mark=action==='vote'?`<em>${symbol(vote)||'·'}</em>`:''
    const words=`<b>${n}</b>${name?`<span dir="auto">${name}</span>`:''}${mark}`
    return act(action,words,`chip ${action}${selected?' picked':''}${vote===1?' yes':vote===-1?' no':''}${name?' named':''}${n===game.me?' mine':''}`,n,action==='vote'?labelled(aria):pressed(selected,aria))
  }).join('')}</div>`
}

export function voting(game,p,needed) {
  return `<div class="edit-section">
    <div class="apart">${heading('crown','隊長')}<span>${p.leader?who(game,p.leader):'未指定'}</span></div>
    ${chips(game,p,'captain','隊長')}</div>
    <div class="edit-section"><div class="apart">${heading('users','派上任務')}<span class="gold">${p.team.length} / ${needed} 人</span></div>
    ${chips(game,p,'team','出隊')}</div>
    <div class="edit-section"><div class="apart">${heading('vote','投票')}${voteSummary(p)}</div>
    ${chips(game,p,'vote','投票')}
    <div class="quick-vote">${act('fill','○ 其餘同意','blue',1)}${act('fill','✕ 其餘反對','pink',-1)}${act('fill','清空票數','',0)}</div>
    </div>`
}

function editor(game,score,edit) {
  if (score.ending && !edit) return `<div id="editor" class="panel">${endView(score)}</div>`
  const {mission,attempt}=edit||score
  const p=edit?.entry || game.draft
  const {count}=game
  const needed=sizes[count][mission-1], min=threshold(count,mission)
  const {approved:auto,missing}=tally(p.votes)
  const approved=auto ?? edit?.entry.approved ?? null
  const next=nextAtTable(game,p.leader)
  const title=`任務${CN[mission]}・第 ${attempt} 次提案`
  const result=approved===true?`<div class="edit-section black-section">
    <div class="apart">${heading('flag','任務結果')}<span class="blue">組隊通過</span></div>
    <p>選擇黑票數${min===2?'，這輪至少 2 張失敗票才會失敗':''}</p>
    <div class="blacks">${Array.from({length:needed+1},(_,n)=>act('black',`${balls(n===0?1:0,n)}${n} 黑`,'choice',n,pressed(p.fails===n,`${n} 張黑票`))).join('')}</div>
    ${p.fails!=null?`<div class="preview">${balls(needed-p.fails,p.fails)}白 ${needed-p.fails}・黑 ${p.fails}
      <strong class="${p.fails<min?'blue':'pink'}">任務${p.fails<min?'成功':'失敗'}</strong></div>`:''}
    </div>`:''
  let action
  const partial=missing>0||p.team.length<needed
  if (edit) action=act('review','核對並儲存修改'+icon('check',18),'primary wide')
  else if (approved===null) action=act('review','漏記選票？直接記結果'+icon('next',16),'secondary wide')
  else {
    const nextText=attempt===5?'確認第 5 次否決':next?`否決，換 ${next} 號當隊長`:'否決，下一次提案'
    const btn=approved?(p.fails==null?'請先選擇黑票數':'確認任務結果'):nextText
    action=act(partial?'review':'advance',btn+icon('arrow',18),'primary wide','',approved&&p.fails==null?'disabled':'')
  }
  return `<section id="editor" class="panel editor${edit?' past':''}">
    ${edit?`<div class="editing apart"><strong>正在修改 ${mission}-${attempt}</strong>${act('exit-edit','取消並返回目前提案','link-btn')}</div>`:''}
    <div class="panel-head"><h2>${title}</h2><span class="tiny">派 ${needed} 人${min===2?'・雙黑':''}</span>
      ${act('clear',icon('reset',17),'icon-btn','',labelled('清空本次提案'))}</div>
    ${voting(game,p,needed)}
    ${result}
    ${approved===false?`<div class="verdict pink">組隊否決${attempt===5?'・確認後壞人獲勝':''}</div>`:''}
    ${partial&&approved!==null?'<p class="partial">尚有空白票或隊員未記，可核對後先存結果。</p>':''}
    ${action}
  </section>`
}

function guesses(game,visible) {
  const {count,people,me}=game
  const good=people.filter(p=>goodRoles.includes(p.role)).length
  const bad=people.filter(p=>evilRoles.includes(p.role)).length
  const toggle=act('privacy',icon(visible?'hide':'show',16)+(visible?'藏起來':'打開看'),'secondary small','',`aria-expanded="${visible}"`)
  const body=visible?`<p class="guess-hint">點名字可寫筆記、看歷次投票。</p>
    <div class="guesses">${people.map(({role,note,name},i)=>{
      const n=i+1
      const label=who(game,n)
      const choices=roles.map(r=>`<option value="${r}"${r===role?' selected':''}>${r||'未知'}</option>`).join('')
      return `<div class="suspect ${roleColor(role)}">${act('person',
        `${badge(n,me)}<span dir="auto">${escape(name)||(n===me?'我':'筆記')}</span>${icon('pen',13)}`,'',n,labelled(label+'，身分筆記'))}
        <select data-seat="${n}" aria-label="推測 ${label} 的身分">${choices}</select>
        ${note?act('person',escape(note),'note-preview',n,labelled(label+'，修改筆記')):''}
      </div>`
    }).join('')}</div>
    <div class="guessed"><span class="blue">猜好人 ${good} / ${goodCount[count]}</span><span class="pink">猜壞人 ${bad} / ${count-goodCount[count]}</span><span>未知 ${count-good-bad}</span></div>`:
    `<p class="guess-hint">${icon('lock',14)} 身分和筆記已隱藏</p>`
  return `<section class="panel private" id="guesses"><div class="panel-head">${heading('mask','我的推理')}${toggle}</div>${body}</section>`
}

export function appView(game,score,options={}) {
  const opts={mode:'team',folded:false,edit:null,visible:false,canUndo:false,...options}
  const nav=[['table','table','圓桌'],['matrix','log','戰況表'],['editor','vote',score.ending&&!opts.edit?'結果':'記票'],['guesses','mask','推理']]
  return `<div class="play-page">
    <header class="play-head"><div class="head-inner"><div class="brand">${crest}<h1><small>AVALON</small>阿瓦隆戰況表</h1></div>
      <div class="head-tools">
        ${act('undo',icon('undo',16)+'復原','head-btn','',opts.canUndo?'':'disabled')}
        ${act('players',icon('users',16)+'玩家','head-btn')}
        ${act('new',icon('add',17)+'新局','head-btn')}
        ${act('menu',icon('dots',21),'icon-btn','',labelled('更多選項'))}
      </div>
    </div></header>
    <main class="board">
      <div class="overview">${tracker(game,score)}${tablePanel(game,score,opts)}</div>
      <div class="records">${matrix(game,score,opts.edit)}${editor(game,score,opts.edit)}${guesses(game,opts.visible)}${privacy}</div>
    </main>
    <nav class="dock" aria-label="移至各區">${nav.map(([key,glyph,label])=>act('jump',icon(glyph,20)+label,'',key,opts.section===key?'aria-current="location"':'')).join('')}</nav>
  </div>`
}
