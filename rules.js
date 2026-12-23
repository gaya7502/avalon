// 記錄用的標準人數表。任務、提案、座號皆以 1 起算，votes[0] 是 1 號。
export const sizes = {
  5: [2, 3, 2, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
}
export const goodCount = { 5: 3, 6: 4, 7: 4, 8: 5, 9: 6, 10: 6 }
export const goodRoles = ['偏好人', '梅林', '派西維爾', '忠臣']
export const evilRoles = ['偏壞人', '刺客', '莫甘娜', '莫德雷德', '奧伯倫', '爪牙']
export const roles = ['', ...goodRoles, ...evilRoles]
export const threshold = (count, mission) => count >= 7 && mission === 4 ? 2 : 1
export const seatIds = count => Array.from({length: count}, (_, i) => i + 1)
export const draft = (count, leader=0) => ({ leader, team: [], votes: Array(count).fill(0) })
export const hasMarks = proposal => proposal.team.length > 0 || proposal.votes.some(Boolean)
export const nextLeader = (count, leader) => leader ? leader % count + 1 : 0

// order[0] 在畫面正下方，接著順時針。各筆紀錄永遠以號碼索引。
export function validOrder(order, count) {
  return Array.isArray(order) && order.length === count && new Set(order).size === count
    && order.every(n => inRange(n, 1, count))
}
export function faceMe(order, me) {
  const i = order.indexOf(me)
  return i > 0 ? [...order.slice(i), ...order.slice(0,i)] : [...order]
}
export function swapSeats(order, a, b) {
  if (!order.includes(a) || !order.includes(b)) return [...order]
  return order.map(n=>n===a?b:n===b?a:n)
}
export function resizeOrder(order, count) {
  const keep = order.filter(n=>n<=count)
  return [...keep,...seatIds(count).filter(n=>!keep.includes(n))]
}
export function nextAtTable(game, leader) {
  if (!leader) return 0
  const order=game.order
  return order ? order[(order.indexOf(leader)+1)%game.count] : nextLeader(game.count,leader)
}
export function newGame(count, me, names=[], order=faceMe(seatIds(count),me)) {
  return {
    version: 1, count, me, order:[...order],
    people: seatIds(count).map(n => ({ name: names[n-1] || '', role: '', note: '' })),
    records: [], draft: draft(count,1), assassination: null
  }
}

export function withSeating(game) {
  return { ...game, order: game.order || faceMe(seatIds(game.count),game.me),
    people: game.people.map(p=>({ name:'', ...p })) }
}

export function statistics(count, log) {
  const trips=Array(count).fill(0), black=Array(count).fill(0)
  for (const row of log) {
    if (!row.approved) continue
    for (const n of row.team) {
      trips[n-1]++
      if (row.fails>0) black[n-1]++
    }
  }
  return {trips, black}
}

export function tally(votes) {
  const n = votes.length
  const yes = votes.filter(v => v === 1).length
  const no = votes.filter(v => v === -1).length
  // 空白票不算反對。只在剩下的票已經無法改變結果時才判斷。
  const approved = yes > n / 2 ? true : no >= n / 2 ? false : null
  return { yes, no, missing: n - yes - no, approved }
}

export function project(game) {
  const { count, records, assassination } = game
  let mission = 1, attempt = 1, success = 0, failure = 0, ending = ''
  const log = []
  const outcomes = Array(5).fill(null)
  for (const entry of records) {
    if (ending) throw new Error('比賽已結束，後續提案無法保留。')
    const needed = sizes[count][mission - 1]
    if (entry.team.length > needed) throw new Error('隊伍超過任務所需人數。')
    const decided = tally(entry.votes).approved
    if (decided !== null && decided !== entry.approved) throw new Error('票數與組隊結果不符。')
    if (typeof entry.approved !== 'boolean') throw new Error('請選擇組隊結果。')
    if (entry.approved && !inRange(entry.fails, 0, needed)) throw new Error('請選擇失敗票數。')
    if (!entry.approved && entry.fails !== null) throw new Error('遭否決的隊伍沒有任務結果。')
    const won = entry.approved ? entry.fails < threshold(count, mission) : null
    log.push({ ...entry, mission, attempt, won })
    if (!entry.approved) {
      if (attempt === 5) ending = 'rejected'
      else attempt++
      continue
    }
    outcomes[mission-1] = won
    if (won) success++
    else failure++
    if (failure === 3) ending = 'failed'
    else if (success === 3) ending = assassination ?? 'assassin'
    else { mission++; attempt = 1 }
  }
  return { mission, attempt, success, failure, ending, outcomes, log, needed: sizes[count][mission - 1] }
}

function inRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max
}

function validProposal(p, n) {
  return p && inRange(p.leader, 0, n) && Array.isArray(p.team)
    && new Set(p.team).size === p.team.length && p.team.every(seat => inRange(seat, 1, n))
    && Array.isArray(p.votes) && p.votes.length === n && p.votes.every(v => [-1,0,1].includes(v))
}

export function validGame(state) {
  try {
    if (!state || state.version !== 1 || !inRange(state.count, 5, 10)) return false
    const {count, me, people, draft: pending, records, assassination} = state
    if (!inRange(me, 1, count) || !Array.isArray(people) || people.length !== count) return false
    if (state.order !== undefined && !validOrder(state.order,count)) return false
    if (!people.every(p => roles.includes(p.role) && typeof p.note === 'string' && p.note.length <= 300
        && (p.name === undefined || (typeof p.name === 'string' && p.name.length <= 12)))) return false
    if (!validProposal(pending, count) || !Array.isArray(records) || records.length > 25) return false
    if (!records.every(p => validProposal(p, count))) return false
    if (![null,'hit','miss'].includes(assassination)) return false
    const result = project(state)
    if (pending.fails != null && (!inRange(pending.fails,0,result.needed) || tally(pending.votes).approved!==true)) return false
    return pending.team.length <= result.needed && (!assassination || result.success === 3)
  } catch {
    return false
  }
}

export function saveRecord(game, record, index=game.records.length) {
  const isNew = index === game.records.length
  if (!inRange(index, 0, game.records.length)) throw new Error('找不到這筆提案。')
  const updated = { ...game, records: [...game.records] }
  if (!isNew && game.records[index].approved !== record.approved) {
    if (index !== game.records.length - 1 || hasMarks(game.draft)) {
      throw new Error('後面已有其他紀錄。如要更改組隊結果，請先從最後一筆依序撤回。')
    }
  }
  updated.records[index] = record
  let result
  try { result = project(updated) } catch (e) {
    if (e.message.includes('後續提案')) throw new Error('修改會讓本局提前結束，請先從最後一筆依序撤回。')
    throw e
  }
  if (isNew || (index === updated.records.length - 1 && !hasMarks(game.draft) &&
      game.draft.leader === nextAtTable(game,game.records[index]?.leader))) {
    updated.draft = draft(game.count, nextAtTable(game,record.leader))
  }
  if (result.ending && !isNew && hasMarks(game.draft)) {
    throw new Error('修改會讓本局提前結束。請先清空目前的提案。')
  }
  if (result.success !== 3) updated.assassination = null
  if (!validGame(updated)) throw new Error('請確認座號與票數是否正確。')
  return updated
}

export function takeBack(game) {
  if (!game.records.length) return game
  const { leader, team, votes } = game.records[game.records.length-1]
  return { ...game, records: game.records.slice(0,-1), assassination: null,
    draft: { leader, team: [...team], votes: [...votes] } }
}

export function platformFor(ua, platform, touchPoints) {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && touchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}
