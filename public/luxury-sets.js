// B2074: the furniture of the homes of the second release, as luxury-homes.js says it: a floor at a time, [item, x, z, quarter turns,
// steps of 15°, height on a table or a wall].
const row=(t,xs,z,r)=>xs.map(x=>[t,x,z,r]),line=(t,x,zs,r)=>zs.map(z=>[t,x,z,r])
export const sets={
  // Katlamaja: worn leather, black steel and wool, everything heavy enough for the hall.
  katlamaja:{wall:'#e8dfd0',floor:'wood',tint:'#8a6a4a',floors:[[
    ['leathersofa',5.5,-1.15,2],['leathersofa',2.7,-3,1],['leatherchair',8.1,-3,3],['grandrug',5.4,-3,0],['low',5.4,-3,0],['books',5.25,-3.1,0,0,.35],['mug',5.7,-2.8,0,0,.35],['arclamp',7.8,-1.1,2],['globebar',.2,-4.2,1],['leatherchair',.2,-7.2,1],['ironside',.1,-6.3,0],['leatherchair',.2,-5.3,1],['gramophone',.1,-6.3,1,0,.55],['bigplant',8.3,-9.4,0],
    ['blackdining',-5.9,-6,0],['blackdining',-3.4,-6,0],...row('blackchair',[-6.7,-5.9,-5.1,-4.2,-3.4,-2.6],-5.2,2),...row('blackchair',[-6.7,-5.9,-5.1,-4.2,-3.4,-2.6],-6.8,0),['blackpendant',-6.1,-6,0],['blackpendant',-4.65,-6,0],['blackpendant',-3.2,-6,0],['samovar',-5.2,-6,0,0,.76],['fruitbowl',-3.4,-6,0,0,.76],['sprats',-6.4,-6,0,0,.76],
    ['bigplant',-8.3,-9.3,0],['blackshelf',-8.5,-3.4,1],['blackshelf',-3.2,-2.3,2],['retrotv',-1.6,-9.4,0],
    ['slimfridge',8.35,5.5,2],['blacktop',7.4,5.5,2],['blackstove',6.6,5.5,2],['blacktop',5.8,5.5,2],['blacksink',4.75,5.5,2],['blacktop',3.7,5.5,2],['toaster',7.5,5.5,2,0,.92],['breadbox',3.6,5.5,2,0,.92],['pickles',5.9,5.55,2,0,.92],
    ['island',4.7,3.5,0],['island',6.7,3.5,0],...row('barstool',[4.1,5.1,6.2,7.2],2.7,0),['coffeemaker',7.2,3.5,0,0,.916],['fruitbowl',4.7,3.5,0,0,.916],
    ['blackshelf',-8.5,4.6,1],['blackshelf',-8.5,3.5,1],['leatherchair',-6.7,4.6,3,5],['ironside',-6.7,3.7,0],['tablelamp',-6.7,3.7,0,0,.55],['ragrug',-5.6,4.6,0],['piano',-4.2,5.2,2],
    ['coatrack',2,5.3,2],['ragrug',0,3.6,1],['goldscooter',-2.6,3.4,1],
    ...line('lounger',-10.5,[-7.6,-6.2,-4.8,-3.4],3),['ironside',-10.3,-5.5,0],['palm',-10.2,3.5,0],['palm',-18,-9,0],['bigplant',-18.3,-5.4,0],['bigplant',-18.3,-1.4,0],['shower',-10,5.2,2],['towelrail',-11.2,5.75,2,0,.9],['saunabucket',-16.4,3.3,0],['bigduck',-12.6,3.4,2,1],
    ['blackshelf',17.9,.55,0],['blackshelf',16.8,.55,0],['safe',15.5,.6,0],['filecabinet',11.4,.6,0],['woodpile',10.7,5.6,1],
    ['firepit',5.2,-13.8,0],['armchair',3.4,-13.8,1],['armchair',7,-13.8,3],['armchair',5.2,-15.6,0],['swingbench',5.2,-11.7,0],['parasoltable',-6.2,-13.8,0],['grill',-10,-16.6,0],['lounger',-13.6,-13.6,2],['lounger',-12.4,-13.6,2],['woodpile',-15.4,-10.9,0],['juniper',-1.6,-10.9,0],['juniper',1.6,-10.9,0],
    ['greenhouse',16.8,-14.6,3],['cornflowers',12,-16.7,0],['cornflowers',13.4,-16.7,0],['gnome',11,-16.6,0],['hottub',10.9,-8.2,1],['villageswing',17.4,-2.6,3],['firepit',17,-6.6,0]
  ],[
    ['ironbed',-2.9,-8.7,0],['nightstand',-4,-9.5,0],['nightstand',-1.8,-9.5,0],['tablelamp',-4,-9.5,0,0,.5],['lavalamp',-1.8,-9.5,0,0,.5],['greyrug',-2.9,-6.6,0],['blackwardrobe',-7.7,-5.65,0],['leatherchair',-1.8,-2.9,3,3],['lamp',-1.4,-3.9,0],['dresser',-4.2,-2.4,2],['bonsai',-4.2,-2.4,2,0,.81],['ragrug',-6,-3.8,0],['mirror',-8.77,-2.6,1,0,1],
    ['bathtub',-7.2,-9.2,0],['sink',-8.5,-7.7,1],['toilet',-8.4,-6.6,1],['towelrail',-5.02,-7.6,3,0,.9],['bigplant',-5.4,-9.3,0],
    ['standdesk',6.9,-.05,2],['officechair',6.9,.9,2],['monitor',6.9,-.15,2,0,.752],['laptop',7.45,.05,2,0,.752],['blackshelf',8.52,2.4,3],['blackshelf',8.52,1.4,3],['beanbag',4.2,.4,1],['mug',6.35,.05,2,0,.752],
    ['leatherchair',-5.4,5.2,2],['ironside',-4.5,5.4,0],['books',-4.5,5.4,0,0,.55],['bigplant',1.9,5.4,0],['cafe',-1.4,5.2,0],['blackchair',-2.2,5.2,1],['blackchair',-.6,5.2,3],
    ['firepit',14.4,6.6,0],['swingbench',14.4,9.2,2],['armchair',12.6,6.6,1],['armchair',16.2,6.6,3],['parasoltable',16.8,2.2,0],['grill',12.4,.5,0],['lounger',17.9,11.8,3],['lounger',17.9,10.6,3],['cornflowers',11.2,13.6,2],['cornflowers',12.4,13.6,2],['juniper',9.9,13.6,0],['greenhouse',11,10.4,1],['juniper',18.6,13.5,0]
  ]]},
  // Klindimaja: linen the colour of the stone, pale birch, wool; dark only where the rock is.
  klindimaja:{wall:'#ece5d8',floor:'wood',tint:'#c9a676',floors:[[
    ['ragrug',0,11.9,1],['coatrack',-3.9,13.2,1],['dresser',4.55,12.8,3],['bonsai',4.55,12.8,3,0,.81],['juniper',-1.5,13.5,0],['aquarium',-1.6,1.55,0],['palm',-3.5,8.1,0],
    ...row('lounger',[-10.8,-9.8],2.8,2),['velvetchair',-5.6,-4.4,3],['palm',-5.6,1,0],['shower',-5.3,4.3,2],['saunabucket',-12.6,2.2,0],
    ['arcade',-14.7,6.2,1],['dartboard',-6.4,5.18,0,0,1.2],['aquarium',-12.2,5.45,0],['beanbag',-12.2,9.4,1],['beanbag',-12.2,10.8,1],['low',-10.8,10.1,0],['beanbag',-9.6,9.4,3],['beanbag',-9.6,10.8,3],['roundrug',-10.8,10.1,0],['discoball',-10.8,10.1,0],['speaker',-14.8,12.9,1],['linensofa',-7,12.8,2],
    ['whiteshelf',14.6,1.5,0],['safe',12.3,1.5,0],['woodpile',10.4,1.4,0]
  ],[
    ['linensofa',-1,-4.5,0],['linensofa',1.1,-4.5,0],['linenchair',-2.2,-2.4,1],['linenchair',2.6,-2.4,3],['grandrug',.1,-2.6,0],['boulder',.1,-2.6,0],['side',2.6,-4.4,0],['tablelamp',2.6,-4.4,0,0,.55],['piano',-1,3.9,3],['bigplant',-4.3,5.3,0],['arclamp',.1,-6.1,0],
    ['fireplace',0,-11.4,0],['sheepskin',0,-10.2,0],['linensofa',0,-8.4,2],['linenchair',2.2,-9.9,3],['linenchair',-2.2,-9.9,1],['woodpile',2,-11.45,0],['bigplant',4.3,-11.2,0],['whiteshelf',4.6,-9.4,3],
    ['steelfridge',10.4,-4.6,0],['steelfridge',11.16,-4.6,0],...row('worktop',[12.05,13.05,14.6],-4.6,0),['stove',13.82,-4.6,0],['toaster',12.2,-4.6,0,0,.92],['hood',13.82,-4.65,0,0,1.55],
    ['island',12,-2.4,0],['island',13.97,-2.4,0],...row('barstool',[11.4,12.4,13.5,14.5],-1.6,2),['fruitbowl',12.4,-2.4,0,0,.916],['coffeemaker',14.4,-2.4,0,0,.916],
    ['birchdining',7.4,2,1],['birchdining',7.4,4.5,1],...line('birchchair',6.6,[1.2,2,2.8,3.7,4.5],1),...line('birchchair',8.2,[1.2,2,2.8,3.7,4.5],3),['paperlamp',7.4,2,0],['paperlamp',7.4,4.5,0],['samovar',7.4,4,0,0,.76],['palm',14.4,4.9,0],['linenchair',13,3.4,1],
    ['barcounter',10.4,-8,0],...row('barstool',[9.7,10.4,11.1],-7.1,2),['winefridge',14.9,-6.4,3],['winefridge',14.9,-7.1,3],['globebar',6,-6.2,1],['goldpendant',10.4,-8,0],['velvetchair',6.4,-9.8,1],
    ...line('whiteshelf',-14.9,[-3.6,-2.5,-1.4],1),...row('whiteshelf',[-11.8,-10.7,-8.5,-7.4],-4.6,0),['bossdesk',-10,-1.2,2],['bosschair',-10,-.1,2],['grandrug',-8,2.8,0],['leathersofa',-8,1.2,0],['leatherchair',-6.4,3.6,3],['leatherchair',-13.6,3.6,1],['side',-13.6,2.6,0],['tablelamp',-13.6,2.6,0,0,.55],['low',-8,3,0],['gramophone',-8,3,0,0,.35],['lamp',-14.6,5.2,0],
    ['blacktv',-14.4,-9.2,1],['speaker',-14.4,-10.6,1],['velvetsofa',-10.8,-10.2,3],['velvetsofa',-10.8,-8.2,3],['velvetsofa',-8.4,-7.4,3],['redrug',-12.4,-9.2,1],['discoball',-10,-8.6,0],
    ...row('lounger',[-11.6,-10.5,-7.4,-6.3],8.2,0),['parasoltable',12.2,11.8,0],['grill',14.8,8.4,3],['firepit',7.6,11.6,0],['armchair',6,11.6,1],['armchair',9.2,11.6,3],['juniper',-14.8,13.4,0],['palm',-14.5,7.2,0],['cornflowers',5.8,6.8,0]
  ],[
    ['linenchair',-2.4,-9.8,1],['linenchair',-.4,-9.8,3],['cafe',-1.4,-9.8,0],['tablelamp',-1.4,-9.8,0,0,.75],['bigplant',4.2,-11,0],['whiteshelf',1.6,-11.4,0],['paperlamp',0,-8.4,0],
    ['canopybed',-10.8,-5.3,0],['nightstand',-12.2,-6.1,0],['nightstand',-9.4,-6.1,0],['tablelamp',-12.2,-6.1,0,0,.5],['sheepskin',-10.8,-3.6,0],['linenchair',-14.4,-1,1,5],['vanity',-5.75,-3.6,3],['dresser',-14.7,-4,1],['bigplant',-5.8,-.8,0],['paperlamp',-10.6,-2.6,0],
    ...line('whitewardrobe',-9.84,[-11,-7.4],1),...line('whitewardrobe',-5.46,[-11,-7.6],3),['mirror',-8,-11.72,0,0,1],
    ['bathtub',-13.4,-11.1,0],['shower',-14.6,-9.4,1],['toilet',-14.8,-7.4,1],['sink',-12.6,-6.95,2],['sink',-11.6,-6.95,2],['towelrail',-10.33,-7.4,3,0,.9],
    ['whitebed',10.4,-5.35,0],['nightstand',9.3,-6.1,0],['tablelamp',9.3,-6.1,0,0,.5],['whitewardrobe',14.2,-6.1,0],['greyrug',10.4,-3.4,0],['linenchair',14.4,-1,3,3],['bigbear',6,-1,1,3],['paperlamp',10.4,-2.4,0],
    ['standdesk',10.2,-9.4,2],['officechair',10.2,-8.5,2],['laptop',10.2,-9.4,2,0,.752],['whiteshelf',14.8,-9.5,3],['whiteshelf',14.8,-8.4,3],['cornersofa',6.9,-10.8,0],['ragrug',7.2,-9,0],['lamp',5.6,-7.2,0],
    ['lounger',-13,3.4,0],['lounger',-11.8,3.4,0],['hottub',-7.2,3.2,1],['firepit',10.4,3.6,0],['armchair',8.6,3.6,1],['armchair',12.2,3.6,3],['cornflowers',7,5.8,2]
  ]]}
}
