'use strict';
const team=label=>({name:label,logo:'',players:Array.from({length:4},(_,i)=>({id:label+i,name:`Jugador ${i+1}`,number:i+1}))});
function initial(){return {home:team('LOCAL'),away:team('VISITANTE'),score:{home:0,away:0},lines:{home:{},away:{}},inning:1,half:'top',outs:0,balls:0,strikes:0,bases:[null,null,null],batIndex:{home:0,away:0},stats:{home:{},away:{}},clock:0,running:false,limitReached:false,finished:false,finishReason:'',scene:'pregame',sponsor:'PATROCINADOR',animation:null,animationQueue:[],sequence:0,log:[],started:false};}
const side=s=>s.half==='top'?'away':'home';
const current=(s,t=side(s))=>s[t].players[s.batIndex[t]%s[t].players.length];
function stat(s,t,id){return s.stats[t][id]??={PA:0,AB:0,H:0,oneB:0,twoB:0,threeB:0,HR:0,RBI:0,R:0,K:0,BB:0};}
function effect(s,type,extra={}){const item={id:++s.sequence,type,at:Date.now(),...extra};if(s.animation&&s.animation.at+4400>Date.now()){s.animationQueue??=[];s.animationQueue.push(item)}else s.animation=item;}
function addLog(s,text){s.log.unshift({at:s.clock,inning:s.inning,half:s.half,text});s.log=s.log.slice(0,250);}
function finish(s,reason){s.finished=true;s.running=false;s.animationQueue=[];s.animation=null;s.finishReason=reason;s.scene='final';effect(s,'final');addLog(s,'FINAL: '+reason);}
function isDecisive(s){return s.limitReached||s.inning>=4;}
function addRuns(s,t,n){s.score[t]+=n;if(s.half==='bottom'&&t==='home'&&isDecisive(s)&&s.score.home>s.score.away){finish(s,'Victoria local en parte baja');return true}return false;}
function next(s){const t=side(s);s.batIndex[t]=(s.batIndex[t]+1)%s[t].players.length;}
function change(s){const old=s.half+' '+s.inning;s.outs=0;s.balls=0;s.strikes=0;s.bases=[null,null,null];if(s.half==='top'){
 if(isDecisive(s)&&s.score.home>s.score.away){finish(s,'Local gana tras la parte alta');return}
 s.half='bottom';
 }else{
 if(isDecisive(s)&&s.score.home!==s.score.away){finish(s,'Entrada decisiva completada');return}
 s.inning++;s.half='top';
 }effect(s,'inning',{from:old,to:s.half+' '+s.inning});effect(s,'batter',{player:current(s).name,team:s[side(s)].name});addLog(s,'Cambio de entrada '+old+' → '+s.half+' '+s.inning);
}
function registerOut(s,strikeout=false){const t=side(s),p=current(s);if(strikeout){stat(s,t,p.id).K++;effect(s,'strikeout',{player:p.name,team:s[t].name});addLog(s,'Ponche: '+p.name)}else addLog(s,'Out: '+p.name);stat(s,t,p.id).PA++;stat(s,t,p.id).AB++;s.outs++;next(s);s.balls=0;s.strikes=0;if(s.outs===3)change(s);else effect(s,'batter',{player:current(s).name,team:s[t].name});}
function hit(s,kind,dests){const t=side(s),p=current(s),st=stat(s,t,p.id),steps={single:1,double:2,triple:3,walk:1,hr:4};const step=steps[kind];if(!step)throw Error('Jugada inválida');
 const proposed=[null,null,null],scorers=[];for(let i=2;i>=0;i--){const runner=s.bases[i];if(!runner)continue;const forced=kind==='walk'?(i===0||s.bases.slice(0,i).every(Boolean)):true;const d=kind==='hr'?3:(dests&&Object.hasOwn(dests,String(i))?Number(dests[i]):kind==='walk'?(forced?i+1:i):i+step);if(!Number.isInteger(d)||d<i||d>3)throw Error('Avance de corredor incorrecto');if(d===3)scorers.push(runner);else{if(proposed[d])throw Error('Dos corredores en la misma base');proposed[d]=runner;}}
 if(kind==='hr')scorers.push({id:p.id,name:p.name});else{const dest=step-1;if(proposed[dest])throw Error('Base de destino ocupada');proposed[dest]={id:p.id,name:p.name};}
 st.PA++;if(kind==='walk')st.BB++;else{st.AB++;st.H++;st[{single:'oneB',double:'twoB',triple:'threeB',hr:'HR'}[kind]]++;}st.RBI+=scorers.length;for(const runner of scorers)stat(s,t,runner.id).R++;
 s.bases=proposed;next(s);s.balls=0;s.strikes=0;addLog(s,`${p.name}: ${kind.toUpperCase()} · ${scorers.length} carrera(s)`);const ended=addRuns(s,t,scorers.length);if(!ended)effect(s,kind==='hr'?'hr':'batter',{player:kind==='hr'?p.name:current(s).name,team:s[t].name,runs:scorers.length});
}
function action(s,a){const type=a.type;if(type==='reset')return initial();if(type==='setup'){
 if(s.started)throw Error('No se puede cambiar alineaciones tras iniciar');for(const t of ['away','home']){const input=a[t];if(!input||!Array.isArray(input.players)||input.players.length!==4||!input.players.every(x=>String(x.name||'').trim()))throw Error('Se requieren 4 bateadores por equipo');s[t]={name:String(input.name||t).trim().slice(0,40),logo:String(input.logo||'').slice(0,500),players:input.players.map((p,i)=>({id:t+i,name:String(p.name).trim().slice(0,48),number:String(p.number||i+1).slice(0,5)}))};}return s;
 }
 if(type==='scene'){if(!['pregame','score','sponsor','final','closing'].includes(a.value))throw Error('Escena inválida');s.scene=a.value;return s}
 if(type==='sponsor'){s.sponsor=String(a.value||'PATROCINADOR').slice(0,100);return s}
 if(type==='animation'){if(!['strikeout','hr','inning','batter','logo_intro','logo_sting','logo_celebrate'].includes(a.value))throw Error('Animación inválida');effect(s,a.value,{player:current(s).name,team:s[side(s)].name});return s}
 if(type==='clock'){s.running=!!a.running&&!s.finished;return s}
 if(type==='tick'){if(s.running&&!s.finished){s.clock++;if(s.clock>=2100)s.limitReached=true}if(s.animationQueue?.length&&s.animation&&Date.now()-s.animation.at>=4400){s.animation={...s.animationQueue.shift(),at:Date.now()}}return s}
 if(type==='finish'){finish(s,'Finalización manual');return s}
 if(s.finished)throw Error('Partido finalizado');
 if(type==='start'){s.started=true;s.running=true;s.scene='score';return s}
 if(!s.started)throw Error('Pulsa INICIAR PARTIDO primero');
 if(type==='ball'){s.balls++;if(s.balls>=4)hit(s,'walk');return s}
 if(type==='strike'){s.strikes++;if(s.strikes>=3)registerOut(s,true);return s}
 if(type==='foul'){if(s.strikes<2)s.strikes++;return s}
 if(type==='out'){registerOut(s);return s}
 if(['single','double','triple','walk','hr'].includes(type)){hit(s,type,a.destinations);return s}
 if(type==='base'){const i=Number(a.index);if(!Number.isInteger(i)||i<0||i>2)throw Error('Base incorrecta');const id=a.playerId;if(!id){s.bases[i]=null;return s}const t=side(s),p=s[t].players.find(x=>x.id===id);if(!p)throw Error('Corredor inválido');if(s.bases.some((b,j)=>j!==i&&b?.id===id))throw Error('Corredor ya ocupa otra base');s.bases[i]={id:p.id,name:p.name};return s}
 if(type==='move'){const from=Number(a.from),to=Number(a.to);if(!Number.isInteger(from)||from<0||from>2||!Number.isInteger(to)||to<0||to>3||!s.bases[from])throw Error('Movimiento inválido');if(to!==3&&s.bases[to])throw Error('Base ocupada');const runner=s.bases[from];s.bases[from]=null;if(to===3){stat(s,side(s),runner.id).R++;addRuns(s,side(s),1)}else s.bases[to]=runner;addLog(s,'Avance: '+runner.name);return s}
 if(type==='scoreAdjust'){if(!['away','home'].includes(a.team))throw Error('Equipo inválido');const n=Number(a.delta);if(!Number.isInteger(n)||Math.abs(n)>10)throw Error('Ajuste inválido');s.score[a.team]=Math.max(0,s.score[a.team]+n);addLog(s,'Corrección marcador '+a.team+' '+n);return s}
 throw Error('Acción desconocida');}
module.exports={initial,action,side,current};
