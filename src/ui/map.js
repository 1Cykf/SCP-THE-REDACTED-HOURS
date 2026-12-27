import {names,layouts,SPAN} from '../world/world.js'
import {wings,variant,wingAt} from '../game/shift.js'
const sheet=document.createElement('canvas')
sheet.width=1800;sheet.height=1160
sheet.style.cssText='position:fixed;inset:0;margin:auto;width:min(96vw,148vh,1080px);height:auto;z-index:4;box-shadow:0 0 0 100vmax #03070bdd;pointer-events:none'
sheet.style.display='none'
document.body.append(sheet)
const c=sheet.getContext('2d')
c.scale(2,2)
let floor=-1
const red='#ff6856',mint='#7ef6ce',white='#ebf2ef',dim='#99adb1',yellow='#ffca73'
export function mapKey(key,n){
 if(key==='KeyM'){floor=floor<0?n:-1;return true}
 if(floor<0)return false
 if(['ArrowLeft','ArrowRight'].includes(key))floor=(floor+(key==='ArrowLeft'?6:1))%7
 if(key==='KeyR')floor=-1
 return true
}
export function closeMap(){floor=-1;sheet.style.display='none'}
export function drawMap(n,level,cam,progress,state,rank){
 sheet.style.display=floor<0?'none':'block'
 if(floor<0)return false
 const live=floor===n
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function label(text,x,y,color=white,size=13,align='left'){
 c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign=align;c.fillText(text,x,y)
 }
 box(0,0,900,580,'#0c1519')
 for(let i=0;i<900;i+=18)box(i,0,1,580,'#132024')
 for(let i=0;i<580;i+=18)box(0,i,900,1,'#132024')
 box(0,0,900,4,red)
 label('SITE 08    /    CONTAINMENT BREACH',32,37,red,15)
 label('LOCKDOWN  '+state+'    /    BADGE  L'+rank,866,37,yellow,14,'right')
 label('SECTOR DIRECTORY',32,86,dim)
 names.forEach((name,i)=>{
 const y=105+i*45
 if(i===floor)box(26,y,229,39,'#283a40')
 label('ABCDEFG'[i],38,y+25,i===floor?yellow:dim,17)
 label(name,66,y+24,i===floor?white:dim,14)
 if(i===n)label('●',232,y+24,mint)
 })
 label('←  →  Browse floors',33,461)
 label('M  Close map',33,487)
 label('●  Your floor',33,523,mint)
 if(live&&cam.position.x>30){
 label('H    /    RECORDS',466,76,yellow,16,'center')
 box(425,91,82,448,dim);box(428,94,76,442,'#152229')
 for(const [i,name] of ['Ward 04','Nursery','Hydroponics','Transit','Immersion'].entries()){
 const side=i%2?1:-1,y=343-56*i
 box(456+side*28,y-14,20,28,'#436062')
 label(name,466+side*57,y+4,white,14,side>0?'left':'right')
 }
 label('Lift',466,526,white,13,'center')
 label('24 A bus',406,390,progress.has('bus24')?mint:yellow,13,'right')
 label('●',466+13*(cam.position.x-50),375+14*cam.position.z,mint,16,'center')
 return true
 }
 const annex=live&&cam.position.z< -12
 label(annex?'N  /  LIFT':'N  /  ANNEX → LIFT',467,81,yellow,14,'center')
 // Rooms fill the same width on the sheet, whatever their real size.
 const wide=196/SPAN,X=x=>467+x*(annex?11:wide),Y=z=>305+(z+(annex?24:0))*18
 if(live&&cam.position.z< -36){
 box(315,87,304,436,dim)
 box(317,89,300,432,'#263a40')
 for(let j=0;j<3;j++)box(317+((variant(n)+j)%2)*159,421-j*108,141,9,dim)
 label(wings[wingAt(n)].toUpperCase()+'  /  REC',467,120,yellow,14,'center')
 box(500,517,56,8,mint)
 label('SOUTH / ANNEX',467,550,mint,13,'center')
 }else if(annex){
 box(289,87,356,436,dim)
 box(291,89,352,432,'#263a40')
 for(const z of [-29,-19]){
 box(X(-8),Y(z-3),176,108,dim)
 box(X(-8)+2,Y(z-3)+2,172,104,'#0b1316')
 label('PLANT  /  SEALED',467,Y(z)+4,dim,12,'center')
 }
 label('CROSS PASSAGE',467,310,dim,12,'center')
 for(let z=-34;z<=-14;z+=4){
 box(X(-15.3),Y(z)-23,16,46,'#598299')
 box(X(13.5),Y(z)-18,20,36,'#a97049')
 }
 box(452,88,30,7,yellow)
 box(450,517,34,8,mint)
 label('SOUTH  /  MAIN WING',467,549,mint,13,'center')
 }else{
 box(X(-SPAN)-2,Y(-12)-2,396,436,dim)
 box(X(-SPAN),Y(-12),392,432,'#203037')
 box(X(-1.8),Y(-12),3.6*wide,432,'#35474f')
 for(const s of [-1,1]){
 box(X(1.8*s)-2,Y(-12),4,432,dim)
 box(X(s<0?-SPAN:1.8),303,(SPAN-1.8)*wide,4,dim)
 }
 layouts[floor].split(' ').forEach((name,i)=>{
 const s=i%2?1:-1,z=i<2?6:-6
 const d=level.doors[i]
 const color=!live?dim:d.blocked?red:d.v>.7?mint:yellow
 box(X(1.8*s)-4,Y(z)-18,8,36,color)
 label(name,X(s*11.4),Y(z),white,13,'center')
 label(live?(d.blocked?'BLOCKED':d.v>.7?'OPEN':'SHUT'):'',X(s*11.4),Y(z)+21,color,11,'center')
 })
 if(floor===4)box(X(-.8),Y(-3.8),1.6*wide,137,'#5284a8')
 box(X(-1.2),Y(-12),2.4*wide,8,yellow)
 box(X(-.45),Y(11.45),13,10,red)
 label('CCTV',409,514,dim,12,'center')
 if(floor===5)label('ARCHIVE',544,514,yellow,12,'center')
 label(['GATE A','INCIDENT LOG','RELAY C','RELAY D','BREAKER','RESCUE BEACON','GATE B'][floor],467,549,red,14,'center')
 }
 if(live){
 c.save()
 if(cam.position.z< -36)c.translate(317+cam.position.x*18.75,89+(cam.position.z+56)*21.6)
 else c.translate(X(cam.position.x),Y(cam.position.z))
 c.rotate(-cam.rotation.y)
 c.beginPath();c.moveTo(0,-12);c.lineTo(9,9);c.lineTo(0,5);c.lineTo(-9,9);c.closePath()
 c.fillStyle=mint;c.strokeStyle='#000';c.lineWidth=3;c.stroke();c.fill();c.restore()
 }
 label('ESCAPE ROUTES',679,86,dim)
 const lines=[['A   GATE A','E breaker + L5 in F'],['G   GATE B','Crawl through E duct'],['F   EVACUATION','E breaker → beacon'],['C+D CONTAINMENT','E breaker → C and D'],['F   ARCHIVE','B log → F archive']]
 lines.forEach(([title,desc],i)=>{label(title,679,126+i*59);label(desc,679,146+i*59,dim,12)})
 label('SYSTEMS',679,434,dim)
 ;[['grid','Power'],['drain','Duct crossed'],['log','Incident log'],['relay2','Relay C'],['relay3','Relay D']].forEach(([key,name],i)=>label((progress.has(key)?'[+] ':'[ ] ')+name,679,456+20*i,progress.has(key)?mint:dim))
 label('LIVE  /  TIME CONTINUES',32,553,red,12)
 label('ISOLATION   '+[...progress].filter(k=>k.startsWith('seal')).length+' / 7',467,30,mint,13,'center')
 label('NORTHEAST  '+(progress.has('seal'+floor)?'SEALED':'UNSEALED'),467,50,progress.has('seal'+floor)?mint:yellow,12,'center')
 return true
}
