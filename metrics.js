function clean(raw) {
  const seen = new Set(), rows = [], notes = []
  for (const source of raw) {
    const r = {...source}
    const note = message => notes.push(r.date + ' · ' + r.service + ' · ' + message)
    const key = JSON.stringify(r)
    if (seen.has(key)) { note('Exact duplicate removed'); continue }
    seen.add(key)
    if (r.service === 'Payments-API' && r.date === '2026-10-19') {
      note('Excluded probable web-gateway mislabel. Gateway data missing for this day.')
      continue
    }
    if (r.cost_usd < 0) { note('Negative cost omitted from spend'); r.cost_usd = null }
    if (r.p95_ms == null) note('Latency unavailable')
    rows.push(r)
  }
  return {rows: rows.sort((a,b)=>a.date.localeCompare(b.date)), notes: notes.sort()}
}

function summary(rows) {
  const sum = key => rows.reduce((s,r)=>s+r[key],0)
  const requests = sum('requests')
  const times = rows.map(r=>r.p95_ms).filter(Number.isFinite).sort((a,b)=>a-b)
  const mid = Math.floor(times.length/2)
  const costs = rows.map(r=>r.cost_usd).filter(Number.isFinite)
  return {
    requests, rate: requests ? sum('errors')*100/requests : null,
    latency: times.length ? (times[mid]+times[Math.floor((times.length-1)/2)])/2 : null,
    spend: costs.length ? costs.reduce((n,x)=>n+Math.round(x*100),0)/100 : null,
    days: rows.length, samples: times.length, costs: costs.length
  }
}

function alerts(now, prev) {
  const flags = []
  for (const [metric,count,factor,min] of [['rate','days',2,0.5],['latency','samples',1.5,100]]) {
    if (Math.min(now[count],prev[count]) < 5 || now[metric] == null || prev[metric] == null) continue
    if (now[metric] >= factor*prev[metric] && now[metric]-prev[metric] >= min) flags.push(metric)
  }
  return flags
}

function dashboard({rows,notes}, service, end) {
  const dates = [...new Set(rows.map(r=>r.date))]
  const names = [...new Set(rows.map(r=>r.service))]
  const index = end ? dates.indexOf(end) : dates.length-1
  if (index < 13 || (service && !names.includes(service))) return null
  const range = dates.slice(0,index+1)
  const selected = rows.filter(r=> (!service || r.service===service) && r.date<=range.at(-1))
  function compare(data) {
    const now = summary(data.filter(r=>r.date>=range.at(-7)))
    const prev = summary(data.filter(r=>r.date>=range.at(-14) && r.date<range.at(-7)))
    return {now,prev}
  }
  const services = names.filter(n=>!service || service===n).map(name=>{
    const {now,prev} = compare(selected.filter(r=>r.service===name))
    return {name,now,prev,flags:alerts(now,prev)}
  }).sort((a,b)=>b.flags.length-a.flags.length || b.now.rate-a.now.rate)
  return {names,notes,services,dates,...compare(selected),
    trend:range.map(date=>({date,...summary(selected.filter(r=>r.date===date))}))}
}
module.exports={clean,summary,alerts,dashboard}

