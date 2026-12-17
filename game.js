'use strict';
const $ = id => document.getElementById(id);
const KEYS=['d','f','j','k'];
const CONFIG=Object.freeze({hitWindow:.24,perfectWindow:.10,rhythmDuration:9,typingDuration:20,hunterDuration:15,reconDuration:18});
const NOTES=[{lane:0,t:2},{lane:2,t:2.75},{lane:1,t:3.5},{lane:3,t:4.25},{lane:0,t:5},{lane:1,t:5.75},{lane:3,t:6.5},{lane:2,t:7.25}];
const COMMANDS=[['pwd','현재 작업 디렉터리를 확인하는 명령어'],['ls','디렉터리의 파일 목록을 확인하는 명령어'],['whoami','현재 사용자를 확인하는 명령어'],['ip addr','네트워크 인터페이스의 주소를 확인하는 명령어']];
const TARGETS=[4,1,8,0,6,3];
const CLUES=[['SERVICE ADDRESS','192.0.2.10',true],['THEME','Lavender',false],['SERVICE PORT','443',true],['PROTOCOL','HTTPS',true],['CAFÉ MENU','Strawberry cake',false],['RESPONSE LOG','HTTP status 200',true]];
const STAGES=[
 {name:'Firewall Defense',short:'Firewall',rule:'D · F · J · K 또는 각 레인 키를 눌러 패킷이 판정선에 도달할 때 방어! 8개 중 5개 이상 성공.',pose:1,time:CONFIG.rhythmDuration,role:0,message:'판정선에 맞춰 키를 눌러!'},
 {name:'Hack Typer',short:'Typer',rule:'화면의 명령어 4개를 정확히 입력하고 Enter를 누르세요.',pose:2,time:CONFIG.typingDuration,role:1,message:'명령어를 차근차근 입력해 봐!'},
 {name:'Malware Hunter',short:'Hunter',rule:'분홍색 MALWARE 타깃을 6번 찾아 클릭하세요. 안전한 파일은 건드리지 마세요.',pose:3,time:CONFIG.hunterDuration,role:2,message:'의심스러운 악성코드를 찾아줘!'},
 {name:'Intel Recon',short:'Recon',rule:'가상 시스템 분석에 필요한 IP 주소, 포트, 프로토콜, 응답 로그 4개를 선택하세요.',pose:2,time:CONFIG.reconDuration,role:3,message:'가상 시스템의 단서를 수집해 보자!'}];
const ROLES=['◇ Defender','⌘ Analyst','✹ Hunter','✚ Support'];
let state=null, lastTime=null, noteEls=[], gameStatus='home';
function fresh(){return {stage:0,elapsed:0,score:0,integrity:100,inputs:0,hits:0,combo:0,notes:NOTES.map(n=>({...n,done:false})),command:0,target:0,clues:new Set(),reason:'',stageResults:[]}}
function setNav(active){$('home-nav').classList.toggle('active',active==='home');$('mission-nav').classList.toggle('active',active==='mission')}
function teamHTML(stage=-1,complete=false){return ROLES.map((role,i)=>'<div class="team-row '+(complete||i<stage?'done':i===stage?'active':'')+'"><span>'+role+'</span><b>'+(complete||i<stage?'✓ 완료':i===stage?'● 수행 중':'● 대기')+'</b></div>').join('')}
function hud(){ $('top-score').textContent=state?.score??0;$('top-integrity').textContent=(state?.integrity??100)+'%';$('input-count').textContent=state?.inputs??0;}
function feedback(msg){$('feedback').textContent=msg}
function pose(el,n){el.className='tt pose-'+n}
function showHome(){gameStatus='home';lastTime=null;$('home').hidden=false;$('game').hidden=true;$('overlay').hidden=true;setNav('home');$('home-team').innerHTML=teamHTML();hud()}
function start(){state=fresh();gameStatus='playing';$('home').hidden=true;$('game').hidden=false;$('overlay').hidden=true;setNav('mission');$('pause-btn').textContent='일시정지';enterStage(0)}
function enterStage(n){
 state.stage=n;state.elapsed=0;lastTime=null;const stage=STAGES[n];
 $('stage-number').textContent='STAGE '+String(n+1).padStart(2,'0')+' / 04';$('stage-title').textContent=stage.name;$('rule').textContent=stage.rule;$('tt-message').textContent=stage.message;
 pose($('game-tt'),stage.pose);$('game-team').innerHTML=teamHTML(stage.role);
 $('stage-track').innerHTML=STAGES.map((s,i)=>'<div class="stage-pill '+(i<n?'done':i===n?'active':'')+'">'+(i<n?'✓ ':'')+(i+1)+'. '+s.short+'</div>').join('');
 $('timer').textContent=stage.time.toFixed(1);feedback('미션 진행 중');$('game-board').innerHTML='';hud();
 if(n===0)buildRhythm();if(n===1)buildTyping();if(n===2)buildHunter();if(n===3)buildRecon();
}
function buildRhythm(){
 $('game-board').innerHTML='<div class="rhythm">'+KEYS.map((k,i)=>'<div class="lane" data-lane="'+i+'"><button class="lane-key" type="button" data-key="'+k+'">'+k.toUpperCase()+'</button></div>').join('')+'<div class="hit-line"></div></div>';
 noteEls=state.notes.map(n=>{const el=document.createElement('div');el.className='note';$('game-board').querySelector('[data-lane="'+n.lane+'"]').append(el);return el});renderNotes();
}
function renderNotes(){
 state.notes.forEach((n,i)=>{const el=noteEls[i];if(!el)return;const pos=77+(state.elapsed-n.t)*43;el.hidden=n.done||pos<0||pos>105;el.style.top=pos+'%'});
}
function laneInput(lane){
 if(gameStatus!=='playing'||state.stage!==0)return;state.inputs++;
 const note=state.notes.filter(n=>!n.done&&n.lane===lane&&Math.abs(state.elapsed-n.t)<=CONFIG.hitWindow).sort((a,b)=>Math.abs(state.elapsed-a.t)-Math.abs(state.elapsed-b.t))[0];
 if(note){note.done=true;state.hits++;state.combo++;const perfect=Math.abs(state.elapsed-note.t)<=CONFIG.perfectWindow;state.score+=perfect?100:60;feedback((perfect?'PERFECT':'GREAT')+' · '+state.combo+' COMBO');$('tt-message').textContent=state.combo>=3?'멋진 연속 방어야!':'좋아, 방어 성공!';}
 else {feedback('MISS · 타이밍을 맞춰 봐');state.combo=0}
 const el=$('game-board').querySelector('[data-lane="'+lane+'"]');el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),100);hud();renderNotes();
}
function buildTyping(){
 $('game-board').innerHTML='<div class="typing"><div id="task-label"></div><code class="command" id="command"></code><p id="command-help"></p><form id="typing-form"><input id="command-input" aria-label="명령어 입력" autocomplete="off" spellcheck="false" placeholder="명령어를 입력하세요"><button class="primary">입력</button></form></div>';
 renderCommand();$('command-input').focus();
}
function renderCommand(){const [cmd,help]=COMMANDS[state.command];$('task-label').textContent='COMMAND '+(state.command+1)+' / '+COMMANDS.length;$('command').textContent=cmd;$('command-help').textContent=help;$('command-input').value=''}
function submitCommand(){
 if(gameStatus!=='playing'||state.stage!==1)return;
 const entered=$('command-input').value.trim();if(!entered)return;state.inputs++;
 if(entered===COMMANDS[state.command][0]){state.command++;state.score+=150;feedback('정확한 명령어! +150');hud();if(state.command===COMMANDS.length){completeStage();return}renderCommand()}
 else{feedback('오타! 정확하게 다시 입력하세요.');damage(5,'명령어 오류 누적');if(gameStatus==='playing')$('command-input').select()}
}
function buildHunter(){renderTargets()}
function renderTargets(){
 $('game-board').innerHTML='<div class="hunter"><h3>제거 완료 '+state.target+' / '+TARGETS.length+'</h3><div class="target-grid">'+Array.from({length:9},(_,i)=>'<button data-target="'+i+'" class="target '+(i===TARGETS[state.target]?'malware':'')+'"><span class="symbol">'+(i===TARGETS[state.target]?'✺':'▤')+'</span>'+(i===TARGETS[state.target]?'MALWARE':'SAFE FILE')+'</button>').join('')+'</div></div>'
}
function clickTarget(i){if(gameStatus!=='playing'||state.stage!==2)return;state.inputs++;if(i===TARGETS[state.target]){state.target++;state.score+=100;feedback('악성코드 제거! +100');hud();if(state.target===TARGETS.length){completeStage();return}renderTargets()}else{feedback('안전한 파일입니다!');damage(8,'안전한 파일 오클릭')}}
function buildRecon(){
 $('game-board').innerHTML='<div class="recon"><h3>가상 시스템 증거 수집</h3><p id="clue-count">수집 0 / 4 · 실제 네트워크 요청 없음</p><div class="clue-grid">'+CLUES.map((c,i)=>'<button class="clue" data-clue="'+i+'"><small>'+c[0]+'</small>'+c[1]+'</button>').join('')+'</div></div>'
}
function chooseClue(i){if(gameStatus!=='playing'||state.stage!==3||state.clues.has(i))return;state.inputs++;if(CLUES[i][2]){state.clues.add(i);state.score+=100;const el=$('game-board').querySelector('[data-clue="'+i+'"]');el.classList.add('chosen');el.disabled=true;feedback('유효한 보안 단서 수집! +100');$('clue-count').textContent='수집 '+state.clues.size+' / 4 · 실제 네트워크 요청 없음';hud();if(state.clues.size===4)completeStage()}else{feedback('관련 없는 정보입니다. 다른 단서를 찾아 보세요.');damage(8,'정보 분류 오류')}}
function damage(amount,reason){state.integrity=Math.max(0,state.integrity-amount);hud();if(state.integrity===0)end(false,reason)}
function completeStage(){if(gameStatus!=='playing')return;state.stageResults.push(STAGES[state.stage].name);if(state.stage===STAGES.length-1){end(true,'모든 미션을 완료했습니다.');return}enterStage(state.stage+1)}
function end(success,reason){if(gameStatus!=='playing')return;gameStatus=success?'clear':'failed';state.reason=reason;lastTime=null;feedback(success?'MISSION CLEAR':'MISSION FAILED');if(success)$('game-team').innerHTML=teamHTML(4,true);showOverlay(success?'MISSION CLEAR':'MISSION FAILED',success?'미션 성공!':'미션 실패',reason,success?5:0,false)}
function showOverlay(label,title,detail,ttPose,paused){$('overlay').hidden=false;pose($('result-tt'),ttPose);$('result-label').textContent=label;$('result-title').textContent=title;$('result-detail').textContent=detail;$('result-score').textContent=paused?'':('SCORE '+state.score+' · '+state.stageResults.length+'/4 완료'+(gameStatus==='clear'?' · +'+Math.floor(state.score/10)+' RP 예정':''));$('resume-btn').hidden=!paused;$('retry-btn').hidden=paused}
function pause(reason='일시정지 중입니다. 시간과 점수가 유지됩니다.'){if(gameStatus!=='playing')return;gameStatus='paused';lastTime=null;showOverlay('MISSION PAUSED','일시정지',reason,4,true)}
function resume(){if(gameStatus!=='paused')return;gameStatus='playing';lastTime=null;$('overlay').hidden=true;if(state.stage===1)$('command-input').focus()}
function tick(ts){
 if(gameStatus==='playing'){if(lastTime===null)lastTime=ts;const delta=Math.min((ts-lastTime)/1000,.10);lastTime=ts;state.elapsed+=delta;
  const stage=STAGES[state.stage];$('timer').textContent=Math.max(0,stage.time-state.elapsed).toFixed(1);
  if(state.stage===0){for(const n of state.notes){if(!n.done&&state.elapsed>n.t+CONFIG.hitWindow){n.done=true;state.combo=0;feedback('MISS · 패킷을 놓쳤어요');damage(12,'시스템 안전도 소진');if(gameStatus!=='playing')break}}renderNotes();
   if(gameStatus==='playing'&&state.elapsed>=stage.time){if(state.hits>=5)completeStage();else end(false,'리듬 방어 성공 '+state.hits+'/8 · 최소 5개 필요')}}
  else if(state.elapsed>=stage.time)end(false,'제한 시간 초과 · '+stage.name);
 }
 requestAnimationFrame(tick)
}
$('home-nav').addEventListener('click',showHome);$('mission-nav').addEventListener('click',start);$('start-btn').addEventListener('click',start);$('restart-btn').addEventListener('click',start);$('retry-btn').addEventListener('click',start);$('back-btn').addEventListener('click',showHome);$('pause-btn').addEventListener('click',()=>pause());$('resume-btn').addEventListener('click',resume);
$('game-board').addEventListener('click',e=>{const key=e.target.closest('[data-key]'),target=e.target.closest('[data-target]'),clue=e.target.closest('[data-clue]');if(key)laneInput(KEYS.indexOf(key.dataset.key));else if(target)clickTarget(Number(target.dataset.target));else if(clue)chooseClue(Number(clue.dataset.clue))});
$('game-board').addEventListener('submit',e=>{if(e.target.id==='typing-form'){e.preventDefault();submitCommand()}});
document.addEventListener('keydown',e=>{if(gameStatus==='playing'&&state.stage===0&&KEYS.includes(e.key.toLowerCase())){e.preventDefault();if(!e.repeat)laneInput(KEYS.indexOf(e.key.toLowerCase()))}});
window.addEventListener('blur',()=>pause('창의 포커스가 이동했습니다. 계속하기를 누르면 이어집니다.'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('다른 탭으로 이동했습니다. 계속하기를 누르면 이어집니다.')});
showHome();requestAnimationFrame(tick);
