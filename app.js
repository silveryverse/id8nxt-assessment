const $ = id => document.getElementById(id)
const service = $('service'), end = $('end')
const number = n => n.toLocaleString('en-US')
const format = (k,v) => v == null ? '—' : k==='rate' ? v.toFixed(2)+'%' :
  k==='latency' ? number(v)+' ms' : v.toLocaleString('en-US',{style:'currency',currency:'USD'})
const day = date => Number(date.slice(-2))
let data, metric='rate', version=0

async function load() {
  const id=++version
  const params=new URLSearchParams({service:service.value,end:end.value})
  $('find').value=''
  $('message').textContent='Loading service data…'
  $('content').hidden=true
  try {
    const response=await fetch('/api/dashboard?'+params)
    if(!response.ok) throw Error()
    const result=await response.json()
    if(id!==version) return
    data=result
    if(!end.options.length) {
      data.names.forEach(n=>service.add(new Option(n,n)))
      data.dates.slice(13).reverse().forEach(d=>end.add(new Option(day(d)+' Oct 2026',d)))
    }
    $('message').textContent=''
    $('content').hidden=false
    render()
  } catch(error) {
    if(id===version) $('message').textContent='Unable to load the dashboard. Refresh to retry.'
    console.error(error)
  }
}

function render() {
  const {trend,now,prev,services,notes}=data
  const d=n=>day(trend.at(-n).date)
  const expected=services.length*7
  $('period').textContent=d(7)+'–'+d(1)+' Oct vs '+d(14)+'–'+d(8)+' Oct 2026'+
    (Math.min(now.days,prev.days)<expected?' · Coverage '+now.days+'/'+expected+' vs '+prev.days+'/'+expected+' service-days':'')
  const labels={rate:'Error rate',latency:'Median daily P95',spend:'Reported spend'}
  $('alert').innerHTML=services.filter(s=>s.flags.length).map(s=>
    '<i>!</i><div><strong>'+s.name+' needs attention</strong>'+
    s.flags.map(k=>labels[k]+' rose from '+format(k,s.prev[k])+' to '+format(k,s.now[k])).join(' · ')+
    '</div><button data-name="'+(service.value?'':s.name)+'">'+(service.value?'All services':'Investigate →')+'</button>').join('')
  $('cards').innerHTML=Object.entries(labels).map(([k,title])=>{
    const delta=now[k]-prev[k]
    const key={rate:'days',latency:'samples',spend:'costs'}[k]
    const partial=now[key]<expected || prev[key]<expected
    const diff=k==='rate'?Math.abs(delta).toFixed(2)+' pp':format(k,Math.abs(delta))
    return '<article>'+title+'<b>'+format(k,now[k])+'</b><small><em class="'+(delta<=0?'good':'')+'">'+
      (delta>0?'↑ ':delta<0?'↓ ':'')+diff+'</em> vs '+format(k,prev[k])+
      (partial?' · Partial':'')+'</small></article>'
  }).join('')
  $('summary').textContent='Data notes · '+notes.length+' source issues'
  $('notes').innerHTML='<p>Error rate uses total errors divided by total requests. pp means percentage points. Latency is the median of available daily P95 readings across selected services. Spend includes known costs only.</p>'+
    notes.map(n=>'<p>'+n+'</p>').join('')
  table()
  chart()
}

function table() {
  const rows=data.services.filter(s=>s.name.includes($('find').value.trim().toLowerCase()))
  document.querySelector('tbody').innerHTML=rows.map(({name,now,flags})=>
    '<tr><td><button data-name="'+name+'">'+name+'</button></td><td>'+number(now.requests)+'</td>'+
    ['rate','latency','spend'].map(k=>'<td>'+format(k,now[k])+'</td>').join('')+
    '<td>'+(flags.length?'<em>↑ Degrading</em>':'<em class="good">Stable</em>')+'</td></tr>').join('') ||
    '<tr><td colspan="6">No matching service. Clear the search or change the service filter.</td></tr>'
}

function chart() {
  if(!data || $('content').hidden) return
  for(const k of ['rate','latency']) $(k).setAttribute('aria-pressed',k===metric)
  const points=data.trend, w=$('chart').clientWidth
  const x=i=>52+i*(w-70)/(points.length-1)
  const max=Math.max(...points.map(p=>p[metric]))*1.08 || 1
  const y=v=>170-150*v/max
  let svg='<svg role="img" aria-label="Daily '+(metric==='rate'?'error rate':'median P95 latency')+' in October" viewBox="0 0 '+w+' 200" fill="#607089">'
  let path='', dots='', move=true
  for(let i=0;i<=4;i++){
    const v=i*max/4
    svg+='<path stroke="#e4eaf3" d="M52 '+y(v)+'H'+(w-18)+'"/><text x="44" y="'+(y(v)+4)+'" text-anchor="end">'+
      (metric==='rate'?v.toFixed(2)+'%':Math.round(v))+'</text>'
  }
  points.forEach((p,i)=>{
    const v=p[metric]
    if(i%Math.ceil(points.length/(w<500?4:9))===0 && i<points.length-2 || i===points.length-1)
      svg+='<text x="'+x(i)+'" y="193" text-anchor="middle">'+day(p.date)+'</text>'
    if(v==null){move=true;return}
    path+=(move?'M':'L')+x(i)+' '+y(v)
    move=false
    dots+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4" fill="#305fda" stroke="white" stroke-width="1.5"><title>Oct '+day(p.date)+' · '+format(metric,v)+'</title></circle>'
  })
  $('chart').innerHTML=svg+'<path d="'+path+'" fill="none" stroke="#305fda" stroke-width="3" stroke-linejoin="round"/>'+dots+'</svg>October · '+
    (metric==='rate'?'Errors as a percentage of requests':'Median daily P95 in milliseconds')+' · '+(service.value||'All services')
}
$('content').onclick=e=>{
  if(e.target.dataset.name!==undefined){service.value=e.target.dataset.name;load();window.scrollTo(0,0)}
}
for(const k of ['rate','latency']) $(k).onclick=()=>{metric=k;chart()}
service.onchange=end.onchange=load
$('find').oninput=table
window.onresize=chart
load()
