// Golden Gate Bridge dimensions in metres. The local axis points toward Marin.
// Cable geometry and tower dimensions follow the District's construction statistics.
import {Kit} from './architecture.js'
const {cos,sin,atan2,hypot,PI}=Math
const a=[-4156,-4227], b=[-4369.3,-6499]
const dx=b[0]-a[0],dz=b[1]-a[1],yaw=atan2(dx,dz),L=hypot(dx,dz)
const mid=1302, south=mid-640, north=mid+640, deck=75
const oxide=0xac402c,red=0xc34d34,shade=0x772c23,edge=0xce6041
export function gate(parent,decks,lamps){
  decks.push([a,b,deck-2.73,27])
  const k=new Kit(parent,a[0],0,a[1],yaw),light=new Kit(parent,a[0],0,a[1],yaw)
  const box=k.box.bind(k)
  // Independent steel floor beams and open Warren trusses.
  function slope(x,z0,y0,z1,y1,d,c,width=d){
    box(x,(y0+y1)/2,(z0+z1)/2,width,d,hypot(z1-z0,y1-y0),c,0,-atan2(y1-y0,z1-z0))
  }
  box(0,74.48,L/2,26.9,1,L,shade)
  box(0,74.956,L/2,19,.088,L,0x484748)
  box(0,75.31,L/2,.39,.62,L,0xa69e8c)
  const sections=Math.round(L/7.62),pitch=L/sections
  for(let s of [-1,1]){
    const x=12.68*s
    for(let h of [67.4,73.92])box(x,h,L/2,1,.68,L,oxide)
    box(s*11.49,75,L/2,3.86,.3,L,0xb29e8b)
    for(let r of [9.57,13.29]){
      for(let j of [.45,1.07,1.48])box(r*s,75+j,L/2,.11,.11,L,red)
    }
    for(let j=0;j<sections;j++){
      const t=j*pitch
      slope(x,t,j%2?67.5:74,t+pitch,j%2?74:67.5,.46,red,.55)
      box(x,70.7,t,.45,6.54,.29,shade)
      if(s>0)box(0,73.57,t,25.6,.75,.44,oxide)
      for(let r of [9.57,13.29]){
        box(r*s,75.8,t,.14,1.45,.14,oxide)
        box(r*s,75.8,t+pitch/2,.14,1.45,.14,oxide)
      }
      for(let r of [3.25,6.29])box(s*r,75.013,t+1.7,.13,.026,3.15,0xe4ded3)
      if(j%6===0){
        k.col(s*9.78,79.86,t,.117,9.65,oxide)
        box(s*8.67,84.66,t,2.43,.166,.21,red)
        box(s*7.66,84.54,t,1.3,.25,.48,shade)
        light.box(s*7.66,84.37,t,1.18,.12,.46,0xffe4bb)
      }
    }
  }
  for(let z of [south,north]){
    // Stepped flutes, recessed portal bands, end caps and saddle housings.
    box(0,3,z,49,8,26,0x928776)
    box(0,7,z,44,3,21,0xb9af9e)
    for(let s of [-1,1]){
      const x=s*14.2
      for(let [lo,hi,w,d] of [[8,66,10,16],[66,111,8.46,13],[111,147,7.48,11.65],[147,180,6.9,10.7],[180,205,6.21,9.8],[205,225,5.86,8.96]]){
        const cy=(lo+hi)/2
        box(x,cy,z,w,hi-lo,d,oxide)
        for(let side of [-1,1]){
          for(let u of [-1,1]){
            box(x+u*w*.34,cy,z+side*d*.51,w*.24,hi-lo,.68,red)
            box(x+side*w*.51,cy,z+u*d*.345,.71,hi-lo,d*.206,red)
            box(x+side*w*.51,cy,z+u*d*.15,.22,hi-lo,d*.063,shade)
          }
        }
        box(x,hi-.27,z,w+.54,.62,d+.54,edge)
      }
      box(x,225,z,6.77,2.8,10.8,red)
      box(x,226.8,z,4.72,1.45,6.7,oxide)
      light.box(x,228,z,.7,.82,.7,0xff3314)
    }
    for(let [y,h] of [[39,12],[69,7],[107,10],[143,9],[176,8],[201,6],[222,5.4]]){
      box(0,y,z,28.5,h,7.8,oxide)
      for(let side of [-1,1]){
        for(let f of [-1,1])box(0,y+h*.455*f,z+side*3.92,24,.55,.73,red)
        for(let f=-5;f<=5;f++)box(f*1.93,y,z+side*3.96,.27,h-.93,.31,shade)
        for(let i=0;i<4;i++)box(side*(9.22+i*.55),y-h*.5-i*.5,z,2.4,1.11,7.5,oxide)
      }
    }
  }
  for(let s of [-1,1]){
    const x=s*14.2
    for(let [from,to,count,mode] of [[south-343,south,22,-1],[south,north,84,0],[north,north+343,22,1]]){
      let last
      for(let i=0;i<=count;i++){
        const u=i/count,z=from+u*(to-from),v=mode===0?2*u-1:mode===1?1-u:u
        const y=mode===0?83+142*v*v:78+147*(v*.64+v*v*.36)
        if(last)slope(x,last[0],last[1],z,y,.97,red,.97)
        if(i&&i<count){
          box(x,y,z,1.19,1.22,1.07,shade)
          for(let side of [-1,1])slope(x,z+side*.27,73.9,z+side*.27,y,.137,oxide)
          box(x*.94,73.9,z,2,.4,.7,oxide)
        }
        last=[z,y]
      }
    }
  }
  for(let z of [south-343,north+343]){
    // Weathered anchorage plinth, stepped abutments and access galleries.
    const stone=0x958d80
    box(0,36,z,31,73,25,stone)
    for(let h of [5,8,54,69,72])box(0,h,z,35,1.1,29,0xaba498)
    for(let s of [-1,1]){
      box(14.7*s,78,z,5,12,27,stone)
      box(14.7*s,84,z,5.6,.8,28,0xaaa195)
      for(let v of [-1,0,1]){
        box(15.91*s,37,z+11*v,2,68,2,0xa59d91)
        for(let y of [60,63,66,79]) box((y>70?17.2:15.56)*s,y,z+v*6,.2,1.6,2.5,0x433e39)
      }
      for(let j=-2;j<=2;j++)box(j*7,37,z+12.63*s,1.7,67,1.4,0xa69e91)
    }
  }
  for(let z of [38,131,210,272])for(let s of [-1,1])box(10*s,35,z,3.5,70,5,red)
  k.finish();light.finish(lamps)
}
const paints=[0x363b41,0xced4d9,0xeeeeec,0x1f303b,0x9f2721,0x44546a,0xb1a69c,0xf9f5eb]
export function crossing(clock,pose,autos,instance,night){
  if(hypot(pose[0]+4266,pose[1]+5420)>3400)return
  for(let i=0;i<210;i++){
    const s=i%2?1:-1,lane=(i>>1)%3,angle=yaw+(s<0?PI:0)
    const u=(Math.floor(i/6)*L/35+sin(i*37)*20+lane*51+clock*(19.8-lane*1.54))%L
    const t=s>0?u:L-u,x=s*(1.74+3.08*lane)
    const X=a[0]+t*sin(yaw)+x*cos(yaw),Z=a[1]+t*cos(yaw)-x*sin(yaw)
    const distance=hypot(pose[0]-X,pose[1]-Z)
    if(distance>Math.max(380,pose[2]*1.65))continue
    const paint=paints[(i*7+Math.floor(i/4))%8]
    if(distance<310&&pose[2]<670)
      autos.draw({paint,kind:i%5,spin:clock*56},X,75,Z,angle,0,0,30,()=>{},distance<70)
    else{
      instance(X,75.53,Z,1.89,.92,4.62,paint,angle)
      instance(X,76.17,Z,1.63,.58,2.5,0x212936,angle)
    }
    if(night)for(let j of [-1,1])for(let side of [-1,1]){
      instance(X+sin(angle)*2.29*j+cos(angle)*.64*side,75.58,Z+cos(angle)*2.29*j-sin(angle)*.64*side,.36,.2,.12,j===1?0xffeac1:0xff2b13,angle,0,true)
    }
  }
}
