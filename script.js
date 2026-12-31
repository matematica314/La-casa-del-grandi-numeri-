const rooms = [
  { key:'decompose', title:'Scomponi il numero', eyebrow:'STANZA 1 · L’OFFICINA DELLE CIFRE', instruction:'Osserva il numero e scegli la sua scomposizione corretta.' },
  { key:'compare', title:'Confronta i numeri', eyebrow:'STANZA 2 · IL PONTE DEI CONFRONTI', instruction:'Scegli il simbolo giusto: maggiore, minore oppure uguale.' },
  { key:'value', title:'Quanto vale la cifra?', eyebrow:'STANZA 3 · LA LENTE ROSSA', instruction:'Scrivi il valore della cifra evidenziata in rosso.' },
  { key:'compose', title:'Ricomponi il numero', eyebrow:'STANZA 4 · IL LABORATORIO SEGRETO', instruction:'Le indicazioni sono in ordine sparso: mettile al posto giusto e scrivi il numero.' }
];
const secrets = [
  {title:'A che cosa serve?',text:'Il valore posizionale ci aiuta a leggere, scrivere, scomporre e confrontare correttamente i numeri.',digits:['hk','dak','uk','h','da','u','4','8','2','6','3','1']},
  {title:'La posizione cambia tutto',text:'La stessa cifra può avere valori diversi. Nel numero 343.200, il primo 3 vale 300.000; l’altro vale 3.000.',digits:['hk','dak','uk','h','da','u','3','4','3','2','0','0']},
  {title:'Come si organizza?',text:'Da destra verso sinistra troviamo unità, decine, centinaia, unità di migliaia, decine di migliaia e centinaia di migliaia.',digits:['hk','dak','uk','h','da','u','5','2','7','4','1','9']}
];
const cards = [
  {title:'Custode delle Unità',motto:'Ogni grande numero nasce da una piccola unità.',icon:'✦',colors:['#15477f','#4ba6d8']},
  {title:'Domatrice delle Migliaia',motto:'Sai orientarti anche tra i numeri più grandi.',icon:'♛',colors:['#883c86','#e45e9c']},
  {title:'Esploratrice delle Cifre',motto:'Hai scoperto che ogni posizione cambia il valore.',icon:'⌖',colors:['#19786f','#67c8a9']},
  {title:'Campionessa dei Confronti',motto:'Riconosci al primo sguardo il numero più potente.',icon:'⚖',colors:['#a24a29','#f39c41']},
  {title:'Maga della Scomposizione',motto:'Sai svelare tutti i valori nascosti in un numero.',icon:'✧',colors:['#34358a','#8f72d6']}
];

const $ = s => document.querySelector(s);
const screens = [...document.querySelectorAll('.screen')];
const state = {room:0, question:0, total:4, current:null, selected:null, spinning:false, turn:0, lastPos:-1};
const mateImg = new Image(); mateImg.src='mate.png';
// Un costume diverso per ogni carta.
const cardImgs = ['matica-1.png?v=2','matica-2.png?v=2','matica-3.png?v=2','matica-4.png?v=2','matica-5.png?v=2'].map((src,i)=>{
  const img=new Image();img.onload=()=>{if($('#prizeScreen')?.classList.contains('active')&&$('#prizeTitle').textContent===cards[i].title)drawCard(i)};img.src=src;return img});
// La memoria del browser può essere bloccata: il gioco deve funzionare lo stesso.
function load(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch(e){return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch(e){}}
let owned = load('maticaCards',[]);
owned = Array.isArray(owned) ? [...new Set(owned)].filter(n=>Number.isInteger(n)&&n>=0&&n<5) : [];
let queues = load('maticaBanca',{});
if(!queues||typeof queues!=='object') queues={};
// Pesca dalla banca senza ripetizioni, finché tutti i quesiti di una stanza sono usciti.
function draw(key){
  const size=BANCA[key].length;
  let q=Array.isArray(queues[key])?queues[key].filter(i=>Number.isInteger(i)&&i>=0&&i<size):[];
  if(!q.length) q=shuffle([...Array(size).keys()]);
  const i=q.pop();queues[key]=q;save('maticaBanca',queues);
  return BANCA[key][i];
}

function show(id){screens.forEach(s=>s.classList.toggle('active',s.id===id));window.scrollTo({top:0,behavior:'smooth'})}
function format(n){return n.toLocaleString('it-IT',{useGrouping:'always'})}
function randomInt(min,max){return Math.floor(Math.random()*(max-min+1))+min}
function shuffle(a){
  const mixed=[...a];
  for(let i=mixed.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [mixed[i],mixed[j]]=[mixed[j],mixed[i]];
  }
  return mixed;
}

function expanded(n){return String(n).split('').map((d,i)=>Number(d)*10**(5-i)).filter(Boolean)}
function updateCount(){$('#cardCount').textContent=`${owned.length}/5`}

function startGame(){state.room=0;state.question=0;state.selected=null;$('#transformation').classList.remove('transformed');$('#spinBtn').disabled=false;$('#checkBtn').onclick=check;show('gameScreen');renderQuestion()}
function renderProgress(){const wrap=$('#progressDots');wrap.innerHTML='';for(let i=0;i<state.total;i++){const d=document.createElement('span');d.className=i<state.question?'done':i===state.question?'now':'';wrap.append(d)}}
function renderQuestion(){
  const room=rooms[state.room]; $('#roomEyebrow').textContent=room.eyebrow;$('#roomTitle').textContent=room.title;$('#instruction').textContent=room.instruction;$('#feedback').textContent='';$('#feedback').className='feedback';$('#checkBtn').textContent='Controlla';$('#checkBtn').disabled=false;state.selected=null;renderProgress();
  const q=$('#questionArea');q.innerHTML='';
  if(room.key==='decompose') renderDecompose(q);
  if(room.key==='compare') renderCompare(q);
  if(room.key==='value') renderValue(q);
  if(room.key==='compose') renderCompose(q);
}
function renderDecompose(q){
  const n=draw('decompose'), parts=expanded(n), join=p=>p.map(format).join(' + '), correct=join(parts), set=new Set([correct]);
  // Errori tipici: un valore spostato di una posizione (sempre numeri interi).
  while(set.size<3){const wrong=[...parts],i=randomInt(0,wrong.length-1);wrong[i]=wrong[i]<10||(wrong[i]<100000&&Math.random()<.5)?wrong[i]*10:wrong[i]/10;set.add(join(wrong))}
  // La risposta esatta cambia posto a ogni domanda.
  const options=shuffle([...set].filter(x=>x!==correct));let pos;do{pos=randomInt(0,2)}while(pos===state.lastPos);state.lastPos=pos;options.splice(pos,0,correct);
  state.current={answer:correct};q.innerHTML=`<div><div class="big-number">${format(n)}</div><div class="answer-options">${options.map(x=>`<button class="option" type="button" data-answer="${x}">${x}</button>`).join('')}</div></div>`;
  q.querySelectorAll('.option').forEach(b=>b.onclick=()=>{q.querySelectorAll('.option').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.selected=b.dataset.answer});
}
function renderCompare(q){
  const [a,b]=draw('compare'),answer=a>b?'>':a<b?'<':'=';state.current={answer};
  q.innerHTML=`<div><div class="compare-row"><span>${format(a)}</span><span>?</span><span>${format(b)}</span></div><div class="symbol-options">${['>','=','<'].map(x=>`<button class="symbol" type="button" data-answer="${x}" aria-label="${x==='>'?'maggiore':x==='<'?'minore':'uguale'}">${x}</button>`).join('')}</div></div>`;
  q.querySelectorAll('.symbol').forEach(b=>b.onclick=()=>{q.querySelectorAll('.symbol').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.selected=b.dataset.answer});
}
function renderValue(q){
  const [num,pos]=draw('value'),n=String(num),answer=Number(n[pos])*10**(5-pos);state.current={answer:String(answer)};const shown=n.split('').map((d,i)=>`<span class="${i===pos?'red-digit':''}">${d}</span>`).join('');
  q.innerHTML=`<div><div class="big-number">${shown}</div><input id="numberAnswer" class="number-input" inputmode="numeric" autocomplete="off" aria-label="Valore della cifra rossa" placeholder="Scrivi il valore"></div>`;
  $('#numberAnswer').addEventListener('input',e=>state.selected=e.target.value.replace(/[.\s]/g,''));autoFocus();
}
function renderCompose(q){
  const n=String(draw('compose')),names=['centinaia di migliaia','decine di migliaia','unità di migliaia','centinaia','decine','unità'];const clues=shuffle(n.split('').map((d,i)=>`${d} ${names[i]}`));state.current={answer:String(Number(n))};
  q.innerHTML=`<div><div class="compose-prompt">${clues.map(x=>`<span>${x}</span>`).join('')}</div><input id="numberAnswer" class="number-input" inputmode="numeric" autocomplete="off" aria-label="Numero ricomposto" placeholder="Scrivi il numero"></div>`;
  $('#numberAnswer').addEventListener('input',e=>state.selected=e.target.value.replace(/[.\s]/g,''));autoFocus();
}
// Sul touch non apriamo subito la tastiera: coprirebbe il quesito.
function autoFocus(){if(window.matchMedia('(pointer:fine)').matches)$('#numberAnswer').focus({preventScroll:true})}
function check(){
  if(state.selected===null||state.selected===''){feedback('Scegli o scrivi una risposta prima di controllare.','bad');return}
  if(String(state.selected)===String(state.current.answer)){
    feedback('Bravissima/o! La risposta è corretta.','ok');$('#checkBtn').textContent=state.question===state.total-1?'Scopri il premio':'Prossima domanda';$('#checkBtn').onclick=advance;
  }else feedback('Quasi! Osserva bene la posizione delle cifre e riprova.','bad');
}
function feedback(text,type){$('#feedback').textContent=text;$('#feedback').className=`feedback ${type}`}
function advance(){
  $('#checkBtn').onclick=check;state.question++;
  if(state.question<state.total){renderQuestion();return}
  if(state.room<3){showSecret(state.room);return}
  show('finalScreen');
  setTimeout(()=>$('#transformation').classList.add('transformed'),2200);
}
function showSecret(i){const s=secrets[i];$('#secretTitle').textContent=s.title;$('#secretText').textContent=s.text;$('#secretExample').innerHTML=s.digits.map(x=>`<div>${x}</div>`).join('');show('secretScreen')}
function nextRoom(){state.room++;state.question=0;show('gameScreen');renderQuestion()}

function spin(){
  if(state.spinning)return;state.spinning=true;$('#spinBtn').disabled=true;
  const missing=[0,1,2,3,4].filter(i=>!owned.includes(i));const pick=(missing.length?missing:[0,1,2,3,4])[randomInt(0,(missing.length?missing.length:5)-1)];
  state.turn++;const rotation=1800*state.turn+(360-pick*72-36);$('#wheel').style.transform=`rotate(${rotation}deg)`;
  setTimeout(()=>{state.spinning=false;if(!owned.includes(pick)){owned.push(pick);save('maticaCards',owned);updateCount()}showPrize(pick)},4200);
}
function showPrize(i){
  const c=cards[i],left=5-owned.length;$('#prizeTitle').textContent=c.title;$('#prizeMotto').textContent=c.motto;
  $('#prizeStatus').textContent=left===0?'Collezione completa: hai conquistato tutte le carte!':left===1?'Ti manca 1 carta per completare la collezione.':`Ti mancano ${left} carte per completare la collezione.`;
  drawCard(i);show('prizeScreen')}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function drawCard(i){
  const c=cards[i],canvas=$('#cardCanvas'),ctx=canvas.getContext('2d'),g=ctx.createLinearGradient(0,0,720,1000);g.addColorStop(0,c.colors[0]);g.addColorStop(1,c.colors[1]);ctx.clearRect(0,0,720,1000);rounded(ctx,0,0,720,1000,40);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#ffd565';ctx.lineWidth=18;rounded(ctx,24,24,672,952,28);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=3;rounded(ctx,43,43,634,914,20);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.12)';for(let j=0;j<24;j++){ctx.beginPath();ctx.arc((j*137)%700,(j*211)%950,3+(j%3),0,Math.PI*2);ctx.fill()}
  ctx.textAlign='center';ctx.fillStyle='#ffd565';ctx.font='bold 26px Arial';ctx.fillText('MATE MATICA',360,92);ctx.font='82px Georgia';ctx.fillText(c.icon,360,190);
  const ready=x=>x.complete&&x.naturalWidth,img=ready(cardImgs[i])?cardImgs[i]:ready(cardImgs[0])?cardImgs[0]:null;if(img){const ratio=Math.min(520/img.width,500/img.height),w=img.width*ratio,h=img.height*ratio;ctx.drawImage(img,360-w/2,205,w,h)}
  ctx.fillStyle='rgba(8,25,62,.62)';rounded(ctx,70,690,580,220,25);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 39px Georgia';wrapText(ctx,c.title,360,755,520,46);ctx.fillStyle='#ffe49a';ctx.font='bold 23px Arial';wrapText(ctx,c.motto,360,850,520,32);ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='18px Arial';ctx.fillText(`CARTA ${i+1} DI 5 · VALORE POSIZIONALE`,360,944)
}
function wrapText(ctx,text,x,y,max,line){const words=text.split(' ');let s='',row=0;for(const word of words){const test=s+word+' ';if(ctx.measureText(test).width>max&&s){ctx.fillText(s.trim(),x,y+row*line);s=word+' ';row++}else s=test}ctx.fillText(s.trim(),x,y+row*line)}
function downloadCard(){
  try{const a=document.createElement('a');a.download=`carta-${$('#prizeTitle').textContent.toLowerCase().replaceAll(' ','-')}.png`;a.href=$('#cardCanvas').toDataURL('image/png');document.body.append(a);a.click();a.remove()}
  catch(e){alert('Il download non è disponibile aprendo il file dal computer: usa il link online.')}
}
function showCollection(){const grid=$('#collectionGrid');grid.innerHTML=cards.map((c,i)=>`<div class="mini-card ${owned.includes(i)?'':'locked'}"><span>${owned.includes(i)?c.icon:'?'}</span><b>${owned.includes(i)?c.title:'Carta da scoprire'}</b><small>${owned.includes(i)?c.motto:'Continua a giocare!'}</small></div>`).join('');$('#collectionDialog').showModal()}

$('#startBtn').onclick=startGame;$('#checkBtn').onclick=check;$('#nextRoomBtn').onclick=nextRoom;$('#spinBtn').onclick=spin;$('#downloadBtn').onclick=downloadCard;$('#playAgainBtn').onclick=startGame;$('#collectionBtn').onclick=showCollection;$('#closeCollection').onclick=()=>$('#collectionDialog').close();$('#collectionDialog').addEventListener('click',e=>{if(e.target===$('#collectionDialog'))e.target.close()});
// Se il fuoco è su un pulsante, Invio lo preme già: non va gestito due volte.
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.repeat&&e.target.id==='numberAnswer'){e.preventDefault();$('#checkBtn').click()}});
// Azzeramento della collezione (utile sulla LIM condivisa), con doppia conferma.
$('#resetBtn').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Tocca ancora per cancellare le carte';setTimeout(()=>{delete b.dataset.sure;b.textContent='Ricomincia la collezione'},4000);return}
  delete b.dataset.sure;b.textContent='Ricomincia la collezione';owned=[];save('maticaCards',owned);updateCount();$('#collectionDialog').close();showCollection()};
updateCount();
