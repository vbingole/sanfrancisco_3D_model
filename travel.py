def travel_check():
 for i,seat,name in [(14,False,'bay-follow'),(12,True,'sausalito-ride'),(3,False,'cable'),(15,True,'bus-ride')]:
  page.evaluate('([i,seat])=>{sf.board(i,seat);sf.pause()}',[i,seat])
  page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  page.screenshot(path=str(out/(name+'.jpg')),quality=92,timeout=90000)
  print(name,page.evaluate('[sf.pose,sf.cam.position.toArray()]'),flush=True)
  page.evaluate('sf.leaveRide()')
travel_check()
assert page.evaluate("""()=>{
 const pos=sf.pose.join(),goal=sf.goal.join(),p=sf.cam.position.toArray().join(),q=sf.cam.quaternion.toArray().join()
 for(const k of ['clear','morning','gold','sunset','blue','night','gray','fog','rain']){
 sf.setWeather(k)
 if(sf.condition!==k||sf.pose.join()!=pos||sf.goal.join()!=goal||sf.cam.position.toArray().join()!=p||sf.cam.quaternion.toArray().join()!=q)return false
 }
 return true
}""")
print('Nine condition switches preserved camera state')
