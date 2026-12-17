page.evaluate('sf.pause()')
result=page.evaluate("""()=>{
 let {graph,phase,green,advance,junction,successors,rules,links}=sf
 let bad=0,checked=0,signals=0
 for(let e of graph){
  for(let n of successors(e)){
   let r=rules.get(e.end+'_'+e.id)||[]
   for(let [to,only] of r){checked++;if(only?to!==n.id:to===n.id)bad++}
   if(n.start!==e.end)bad++
  }
 }
 let examples=graph.filter(e=>e.L>40&&junction[e.end]==='traffic_signals'&&['Market Street','Mission Street','3rd Street','Howard Street','Folsom Street','The Embarcadero'].includes(e.name))
 let tests=[]
 for(let e of examples.filter((e,i,a)=>a.findIndex(f=>f.name===e.name)===i)){
  let next=successors(e)[0];if(!next)continue
  let a=e.at(e.L)[2],c={e,next,s:e.L-18,v:5,hold:0}
  sf.vehicles.splice(0,sf.vehicles.length,c)
  while(phase(e.end)<33||phase(e.end)>33.11)advance(.1)
  c.e=e;c.s=e.L-18;c.v=5;c.next=next
  let safe=true
  for(let k=0;k<75;k++){advance(.1);safe=safe&&!green(e.end,a)&&c.s<=e.L-9.99&&c.e===e}
  tests.push([e.name,next.name,safe,c.braking,c.v])
 }
 let stop=graph.find(e=>e.L>65&&junction[e.end]==='stop'&&successors(e).length)
 let c={e:stop,next:successors(stop)[0],s:stop.L-28,v:6,hold:0},follower={...c,s:c.s-9}
 sf.vehicles.splice(0,sf.vehicles.length,c,follower)
 let minGap=100,held=0
 for(let k=0;k<150;k++){advance(.1);if(c.e===stop){minGap=Math.min(c.s-follower.s,minGap);if(c.v<.1)held++}}
 return {checked,bad,tests,minGap,held,stop:stop.name}
}""")
print(result,flush=True)
assert result['checked'] and result['bad']==0 and result['minGap']>=5.9 and result['held']>=10
assert len(result['tests'])>=3 and all(t[2] and t[3] for t in result['tests'])
page.evaluate('sf.showLine(12)')
snap('ferryroute')
page.evaluate('sf.showLine(10)')
snap('bartroute')
