const characters = {
  Twain: {name:'Mark Twain', topics:[
    ['The river','A river pilot learns to read the water the way a printer reads type. A little ripple can tell you a great deal, if you know what lies beneath it.'],
    ['Missouri','I grew up in Hannibal. On that stretch of the Mississippi, a boy could watch the boats and imagine the whole world had come to his landing.'],
    ['A story','A man once told me he knew every bend in the river. I asked him which river. He said that was the trouble.']
  ]},
  Jet:{name:'Jet',topics:[
    ['The party','I dragged the lights under the lean-to when the first drops came. Then I dragged them right back out.'],
    ['Her grandparents','Granddad always had a story about the road. Grandma always had a better one about how he got home.'],
    ['The rain','If you’re waiting for it to dry out, somebody else is getting your dance.']
  ]},
  Eli:{name:'Malachi · The Demon of Sorrow',topics:[
    ['Eli','Eli was the name I carried before the wager. I still hear it when I play.'],
    ['The harmonica','It was Daddy’s. The dents were there before the devil ever laid eyes on it.'],
    ['The wager','He thought he knew every sound grief could make. Then my turn came.']
  ]},
  Henry:{name:'Henry',topics:[
    ['His daughter','I reckon there are things a girl ought to be able to count on. I didn’t give her enough of those.'],
    ['Hard times','You can stretch supper with water. It’s the worry that won’t stretch.'],
    ['Home','I remember the light under the door. Sometimes that was enough to tell me somebody was waiting.']
  ]},
  daughter:{name:'Henry’s Girl',topics:[
    ['Her ribbons','The ribbons were mine. I kept them even when everything else had to go.'],
    ['Her father','Daddy was gone before I’d worked out how to ask him about his life.'],
    ['The trailer','That green trailer was where we started. Two little ones, thin walls, and a whole lot of figuring things out.']
  ]}
};
const town={id:'entrance',title:'Sikeston, 1865',region:'The entrance',type:'town',art:'/multiverse-assets/entrance.webp',story:'Lantern light spills across wet planks. Follow the dirt road between the storefronts and find the doorways into Blake’s stories.',action:'Light a lantern',result:'Warm light settles on the boardwalk. A horse shifts in the dark.'};
const crossroads={
 id:'crossroads',title:'The Sikeston Crossroads',region:'A BTP Multiverse crossover',type:'meetup',art:'/multiverse-assets/crossroads-demons.webp',
 story:'Birds call from the trees. A black Corvette ZR1X sits beside a midnight-black Peterbilt 379. Midnight Rider’s blue eyes glow from a bare skull. Mark Twain talks with Malachi, who wears a charcoal suit over a burgundy waistcoat.',
 action:'Hear the conversation',result:'Midnight Rider tips his hat toward the Corvette, then turns to listen.',
 characters:['Twain','Eli'],
 dialogue:[
  {speaker:'Mark Twain',line:'I spent my youth learning to read the river. I reckon that Corvette would teach me to read the road a good deal faster.', voice:true},
  {speaker:'Midnight Rider',line:'He tips his black hat toward the ZR1X. His blue eyes follow a bird across the road.'},
  {speaker:'Malachi',line:'Let it sit awhile, Sam. Hear those birds? They’ve got the whole morning to finish their song.',voice:true},
  {speaker:'Mark Twain',line:'A fair point. I’ve known men with less to say who took considerably longer to say it.',voice:true},
  {speaker:'Midnight Rider',line:'The Rider lowers his hand. For a moment, nobody moves.'}
 ]
};
const worlds=[
 {id:'i55',code:'B01',title:'Feelin’ Alive on I-55',region:'Interstate 55',type:'highway',story:'A fictional night pursuit. A black Corvette ZR1X cuts through the Missouri dark as blue lights fill the mirrors and a helicopter crosses the road.',action:'Start the pursuit',result:'The speedometer climbs to 120 mph. A searchlight sweeps across the asphalt.'},
 {id:'rain',code:'B05',title:'Rain Ain’t Runnin’ Us Off',region:'The bonfire',type:'bonfire',story:'The rain hits the bonfire and the party keeps going. Jet is right where the ground has turned to mud.',action:'Dance in the rain',result:'Jet stomps out a count. Out by the fire, another pair of boots picks it up.',characters:['Jet']},
 {id:'rider',code:'B12',title:'Midnight Rider',region:'The midnight highway',type:'truck',story:'The midnight-black Peterbilt 379 rolls into view. Behind the split windshield, two blue eyes catch the light.',action:'Tip your hat',result:'The Rider tilts his chin, taps the steering wheel twice, and rolls on.'},
 {id:'river',code:'A02',title:'Mighty Muddy Mississippi',region:'The river landing',type:'river',story:'A paddleboat turns in the brown current. A man in a white suit waits on the landing.',action:'Ring the landing bell',result:'The paddleboat answers from the channel.',characters:['Twain']},
 {id:'cry',code:'C07',title:'Cry',region:'Malachi’s crossing',type:'crossing',story:'Eli brought his father’s old harmonica to the wager. The man who walked away went by Malachi.',action:'Hear the harmonica',result:'A bent note spills out of the doorway and fades into the rocks.',characters:['Eli']},
 {id:'henry',code:'A03',title:'Henry',region:'The trailer',type:'trailer',story:'There’s a yellow light in the trailer window. Inside, a ribbon lies beside a stack of bills.',action:'Read the hidden note',result:'On the back of a grocery receipt: “Got both kids fed. We’ll figure out tomorrow when it gets here.”',characters:['Henry','daughter']},
 {id:'creek',title:'Skinny Dippin’ in Missouri',region:'The summer creek',type:'creek',story:'Moonlight settles over a secluded Missouri creek. Cicadas sing from the cottonwoods.',action:'Skip a stone',result:'Three rings catch the moonlight, then the current takes them.'},
 {id:'thunder',code:'A11',title:'Thunder Roll Over Me',region:'The storm field',type:'storm',story:'A storm pushes over an open field. The only cover is a little shed at the edge of the rows.',action:'Watch the storm break',result:'Lightning exposes every fencepost. The thunder comes a beat later.'},
 {id:'bird',code:'B02',title:'Run Black Bird',region:'Back roads',type:'birds',story:'A black bird lifts from the fence and crosses a field that looks empty until you stand still.',action:'Follow the black bird',result:'Beneath its perch is a weathered strip of cloth tied to the post.'},
 {id:'sikeston',code:'A01',title:'Sikeston',region:'Bootheel, Missouri',type:'town',art:'/multiverse-assets/entrance.webp',story:'Follow the boardwalk through a reimagined Sikeston. This is the hometown at the center of Blake’s stories.',action:'Open the depot ledger',result:'The pages smell of rain. Between the freight records someone pressed a cotton blossom.'},
 {id:'rodeo',code:'B04',title:'Rodeo All Night Long',region:'The August rodeo',type:'arena',story:'The barrel racers clear the arena. A rodeo clown moves toward the gate as the next rider settles in.',action:'Hang on for eight',result:'The chute opens. Eight seconds later the buzzer cuts through the crowd.'},
 {id:'boot',code:'B06',title:'BTP Boot Scootin’',region:'The dance hall',type:'hall',story:'Boot heels knock against the dance floor and the lights warm up over the bandstand.',action:'Join the line dance',result:'Heel, toe, step, clap. The far end of the line answers.'}
];
