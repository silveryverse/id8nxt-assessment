const test = require('node:test')
const assert = require('node:assert/strict')
const {clean,summary,alerts,dashboard} = require('./metrics')
const data = clean(require('./service-usage.json'))
test('preserves legitimate payments and leaves the gateway gap visible',()=>{
  assert.equal(data.rows.length,239)
  assert.equal(data.notes.length,5)
  assert.deepEqual(data.rows.filter(r=>r.date==='2026-10-19' && /payments|gateway/i.test(r.service)).map(r=>r.requests),[95398])
  assert.equal(data.rows.filter(r=>r.service==='payments-api').length,30)
  assert.equal(data.rows.filter(r=>r.cost_usd===null).length,1)
  assert.equal(data.rows.filter(r=>r.p95_ms===null).length,2)
  assert.ok(data.rows.every((r,i)=>!i || r.date>=data.rows[i-1].date))
})
test('weighted rate, even median, missing observations',()=>{
  const s=summary([{requests:90,errors:0,p95_ms:100},{requests:10,errors:2,p95_ms:200},{requests:0,errors:0,p95_ms:null}])
  assert.equal(s.rate,2)
  assert.equal(s.latency,150)
  assert.equal(s.spend,null)
  assert.equal(summary([]).rate,null)
})
test('both relative and absolute thresholds inclusive, five observations required',()=>{
  const prev={rate:0.5,latency:200,samples:5,days:5}
  const now={...prev,rate:1,latency:300}
  assert.deepEqual(alerts(now,prev),['rate','latency'])
  assert.deepEqual(alerts({...now,days:4,samples:4},prev),[])
  assert.deepEqual(alerts({...now,rate:0.8,latency:190},{...prev,rate:0.4,latency:100}),[])
  assert.deepEqual(alerts({...now,rate:1.6,latency:1100},{...prev,rate:1,latency:1000}),[])
})
test('October regression and filter',()=>{
  const d=dashboard(data)
  assert.deepEqual(d.services.filter(s=>s.flags.length).map(s=>s.name),['search'])
  const s=dashboard(data,'search')
  assert.equal(s.now.rate.toFixed(2),'2.70')
  assert.equal(s.now.latency,1102)
  assert.equal(s.prev.latency,264)
  assert.equal(s.services.length,1)
  assert.equal(dashboard(data,'bad'),null)
})

