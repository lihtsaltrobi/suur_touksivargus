// B1619: a labelled comparison sheet of the Blender renders (tools/blender/sportcar.py --renders DIR): one row a view,
// one column a model (old-<view>.png, new-<view>.png), as a JPEG at most 1800 px wide and under 5 MB. Drawn in a
// headless browser page like dev/shots.mjs does its grids.
//   node tools/blender/sheet.mjs DIR OUT.jpg [--cols old,new] [--views front34,side,front,rear,rear34,top] [--title "…"]
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {playwright} from '../../dev/shots.mjs'

const args=process.argv.slice(2),flag=(k,d)=>{const i=args.indexOf('--'+k);return i>=0?args[i+1]:d}
const [dir,out]=args.filter((a,i)=>!a.startsWith('--')&&!args[i-1]?.startsWith('--'))
const cols=flag('cols','old,new').split(','),views=flag('views','front34,side,front,rear,rear34,top').split(',')
const names={old:'now in the game (code-built)',new:'new (Blender, tools/blender/sportcar.py)'}
const title=flag('title','B1619 sports car: '+cols.map(c=>names[c]||c).join(' | '))
const max=1800,gap=8,head=30,label=22,cellW=Math.floor((max-gap*(cols.length+1))/cols.length)
const cells=views.flatMap((v,r)=>cols.map((c,k)=>({v,c,r,k,file:join(dir,`${c}-${v}.png`)})))
const {chromium}=await playwright()
const browser=await chromium.launch({headless:true})
try{
  const page=await browser.newPage()
  const data=await page.evaluate(async({cells,cellW,gap,head,label,title,names,max})=>{
    const ims=await Promise.all(cells.map(async c=>{if(!c.src)return null;const im=new Image();im.src=c.src;await im.decode();return im}))
    const ratio=ims.find(Boolean)?(ims.find(Boolean).height/ims.find(Boolean).width):.6,cellH=Math.round(cellW*ratio)
    const rows=Math.max(...cells.map(c=>c.r))+1,cv=document.createElement('canvas')
    cv.width=max;cv.height=head+rows*(cellH+label+gap)
    const g=cv.getContext('2d');g.fillStyle='#14161a';g.fillRect(0,0,cv.width,cv.height)
    g.fillStyle='#fff';g.font='bold 16px Arial';g.textBaseline='middle';g.fillText(title,8,15)
    cells.forEach((c,i)=>{
      const x=gap+c.k*(cellW+gap),y=head+c.r*(cellH+label+gap)
      g.fillStyle='#ffd84a';g.font='bold 14px Arial';g.fillText(c.v+' · '+(names[c.c]||c.c),x+2,y+label/2)
      if(ims[i])g.drawImage(ims[i],x,y+label,cellW,cellH);else{g.fillStyle='#333';g.fillRect(x,y+label,cellW,cellH)}
    })
    let q=.9,url
    do{url=cv.toDataURL('image/jpeg',q);q-=.1}while(url.length*.75>4.8e6&&q>.3)
    return url
  },{cells:cells.map(c=>({...c,src:existsSync(c.file)?'data:image/png;base64,'+readFileSync(c.file).toString('base64'):null})),cellW,gap,head,label,title,names,max})
  writeFileSync(out,Buffer.from(data.split(',')[1],'base64'))
  console.log('sheet',out,(Buffer.byteLength(data)*.75/1e6).toFixed(2),'MB')
}finally{await browser.close()}
