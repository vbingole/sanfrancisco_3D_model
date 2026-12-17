for n,i in [('ferry',0),('soma',6),('mb',7),('chinatown',9)]:
 page.evaluate('n=>sf.jump(sf.places[n])',i)
 snap(n)
 page.click('#street')
 snap(n+'walk')
