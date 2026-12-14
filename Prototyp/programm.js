/* ---------- Nur im installierten Programm: Datei öffnen, speichern, sichern, sperren ---------- */
const inv=(c,a)=>window.__TAURI__.core.invoke(c,a);
const P={offen:false,pfad:'',info:null,letzter:new Map(),anhNeu:new Map(),bl:new Map(),sf:'',dreck:false,uhr:0,neuNach:0,kette:Promise.resolve(true),zeit:Date.now(),gesperrt:false};
const MEL={PASSWORT:'Das Passwort passt nicht. Achte auf Groß- und Kleinschreibung.',FREMD:'Das ist keine Kasack-Datei.',NEUER:'Diese Datei stammt aus einer neueren Fassung von Kasack. Bitte installiere zuerst die neue Fassung. An der Datei wurde nichts geändert.',BESETZT:'Diese Datei ist gerade schon geöffnet, vielleicht in einem anderen Fenster oder auf einem anderen Computer.',BESCHAEDIGT:'Diese Datei ist beschädigt und wurde nicht verändert. Öffne stattdessen eine Sicherung: Sie liegt im Ordner „Sicherungen“ neben der Datei oder auf deinem USB-Stick.',SCHREIBSCHUTZ:'Hier darf Kasack nicht schreiben. Wähle einen anderen Ort.',PLATZ:'Der Speicherplatz ist voll.',GIBTES:'Dort liegt schon eine Datei mit diesem Namen. Sie bleibt unberührt. Wähle einen anderen Namen.',FEHLT:'Die Datei ist nicht mehr an ihrem Ort. Steck den USB-Stick wieder an, falls sie dort liegt.',ERSETZT:'Die Datei wurde von außen ausgetauscht. Damit nichts verloren geht, speichere an einem anderen Ort.',NURLESEN:'Diese Datei ist schreibgeschützt. Kopiere sie zuerst auf den Computer und öffne dann die Kopie.'};
const mel=e=>{const t=String(e?.message||e),k=t.split(' ')[0];return MEL[k]||'Das hat nicht geklappt: '+t.replace(/^SONST /,'')};

/* ---- Datenbestand in einzelne Einträge zerlegen, damit nur das Geänderte geschrieben wird ---- */
const blob=s=>{let i=P.bl.get(s);if(!i){i='b:'+id()+Math.random().toString(36).slice(2,8);P.bl.set(s,i)}return i};
function zerlegen(){const m=new Map(),js=o=>JSON.stringify(o,(k,v)=>{if(typeof v==='string'&&v.length>2000&&v.startsWith('data:')){const b=blob(v);m.set(b,JSON.stringify(v));return{$b:b}}return v});
 const{c,rech,ent,...rest}=db;m.set('m',js({...rest,fmt:1,c:c.map(x=>x.id),rech:rech.map(x=>x.id)}));m.set('e',js(ent));
 for(const x of rech)m.set('r:'+x.id,js(x));for(const x of c){m.set('c:'+x.id,js({...x,visits:x.visits.map(v=>v.id)}));for(const v of x.visits)m.set('v:'+v.id,js(v))}return m}
function zusammen(saetze){const r=new Map(saetze),da=new Set(),le=k=>{if(!r.has(k)||da.has(k))throw Error('BESCHAEDIGT '+k);da.add(k);return JSON.parse(r.get(k),(_,v)=>v&&typeof v==='object'&&v.$b?bi(v.$b):v)};
 const bi=b=>{if(!r.has(b))throw Error('BESCHAEDIGT '+b);const s=JSON.parse(r.get(b));P.bl.set(s,b);return s};
 const d=le('m');d.ent=le('e');d.rech=d.rech.map(i=>le('r:'+i));d.c=d.c.map(i=>{const c=le('c:'+i);c.visits=c.visits.map(v=>le('v:'+v));return c});
 for(const k of r.keys())if(/^[cvr]:/.test(k)&&!da.has(k))throw Error('BESCHAEDIGT '+k);delete d.fmt;return d}

/* ---- Speichern: eins nach dem anderen, „gespeichert“ erst nach der Bestätigung durch den Kern ---- */
const stand=()=>{const s=$('#stand');if(s)s.textContent=P.sf?'Nicht gespeichert':P.dreck?'Speichert …':'Alles gespeichert';const b=$('#sp');b.hidden=!P.sf;if(P.sf)$('#spT').textContent='Die letzte Änderung ist nicht gespeichert. '+mel(P.sf)};
const schreiben=()=>{clearTimeout(P.uhr);P.uhr=0;return P.kette=P.kette.then(async()=>{if(!P.offen)return true;
 const n=P.neuNach,neu=zerlegen(),anh=[...P.anhNeu],setzen=[...neu].filter(([k,w])=>P.letzter.get(k)!==w).concat(anh),weg=[...P.letzter.keys()].filter(k=>!neu.has(k));
 try{if(setzen.length||weg.length||P.sf)await inv('speichern',{setzen,weg});P.letzter=neu;for(const[k]of anh)P.anhNeu.delete(k);P.sf='';if(n===P.neuNach)P.dreck=false;else P.seit=Date.now();stand();return true}
 catch(e){P.sf=String(e?.message||e);stand();clearTimeout(P.uhr);P.uhr=setTimeout(schreiben,5000);return false}}).catch(e=>{P.sf='SONST '+(e?.message||e);stand();return false})};
sichern=()=>{if(!P.offen)return;if(!P.dreck)P.seit=Date.now();P.dreck=true;P.neuNach++;if(!P.sf){clearTimeout(P.uhr);P.uhr=setTimeout(schreiben,Math.max(0,Math.min(250,P.seit+1500-Date.now())))}stand()};

/* ---- „Fertig“ erst zeigen, wenn es wirklich in der Datei steht ---- */
const dankeAlt=S.danke,rAlt=S.rAnsicht;
const warteSeite=t=>`<div class="gf" style="text-align:center;padding-top:40px"><h1 id="frage" tabindex="-1">${P.sf?'Noch nicht gespeichert':t}</h1><p class="l">${P.sf?'Deine Eingaben sind noch da. Oben steht, was du tun kannst.':''}</p></div>`;
const erstSichern=x=>{P.dreck=true;schreiben().then(ok=>{P.fest=ok?x:'';if(ok)zeig();else{zeig();const i=setInterval(()=>{if(!P.sf&&!P.dreck){clearInterval(i);P.fest=x;zeig()}},500)}})};
const festB=x=>{if(P.fest===x)return true;if(P.wartet!==x){P.wartet=x;setTimeout(()=>erstSichern(x))}return false};
const neuerBesuch=()=>'d'+db.besuche+(C()?.visits.length||0)+ui.c;
S.danke=()=>festB(neuerBesuch())?dankeAlt():warteSeite('Wird gespeichert …');
S.rAnsicht=()=>!ui.neuR||festB('r'+ui.neuR)?rAlt():warteSeite('Wird gespeichert …');

/* ---- Wege, die im Browser anders laufen ---- */
drucken=(titel='')=>inv('drucken',{titel:titel||'Kasack'}).catch(e=>toast(mel(e)));oeffneMail=u=>inv('mail',{adresse:u}).catch(e=>toast(mel(e)));
const b64=b=>new Promise((ja,nein)=>{const r=new FileReader();r.onload=()=>ja(r.result);r.onerror=()=>nein(r.error);r.readAsDataURL(b)});
abspeichern=async(name,b)=>{try{if(await inv('herausgeben',{name,inhalt:(await b64(b)).split(',')[1]||''}))toast('Datei gespeichert')}catch(e){toast(mel(e))}};
A.export=()=>frage('Diese Datei ist nicht verschlüsselt. Wer sie hat, kann alles lesen. Weiter?',async()=>{const c=C();try{const anh={};for(const d of c.docs)if(d.aid)anh[d.aid]={name:d.datei,inhalt:await anhLesen(d.aid)};await abspeichern(`Akte ${c.name} ${heute()}.json`,new Blob([JSON.stringify({...c,anhaenge:anh},null,1)],{type:'application/json'}))}catch(e){hinweis('Die Akte wurde nicht gespeichert, weil ein Anhang fehlt. '+mel(e))}});
darf=()=>['DGKP','Pflegefachperson'].includes(ich().r)||!LEUTE.some(l=>['DGKP','Pflegefachperson'].includes(l.r));
zeitK=(c,z)=>`<button class="zeit" data-a="zeit" data-c="${c}" aria-label="Besuchszeit ändern, jetzt ${esc(z)}">${z==='neu'?'Zeit?':esc(z)}</button>`;
leer1=()=>db.c.length?sichKarte():`<div class="k"><h2>Noch niemand angelegt</h2><p>Leg die erste Person an. Du kannst jederzeit aufhören und später weitermachen.</p>${B('+ Neu anlegen','neu')}</div>`;
const tageHer=d=>d?Math.round((new Date(heute())-new Date(d))/864e5):1e4;
const sichKarte=()=>{const n=db.c.reduce((s,c)=>s+c.visits.length,0);return n&&!db.ueben&&tageHer(db.sich)>=7&&tageHer(db.sichSpaet)>=1?`<div class="k"><h2>Zeit für eine Sicherung</h2><p>${db.sich?`Die letzte auf einem anderen Datenträger war am ${dd(db.sich)}.`:'Steck einen USB-Stick an und leg dort eine Kopie ab.'} Geht der Computer kaputt, ist dann trotzdem alles da.</p><div class="z">${B('Jetzt sichern','sichere',{},'s')}${B('Morgen','sichSpaet',{},'leise')}</div></div>`:''};

/* ---- Anhänge: landen verschlüsselt in derselben Datei ---- */
const MAXA=25e6,sehbar=t=>/^data:(image\/(png|jpeg|webp|gif)|application\/pdf);/.test(t);
anhangB=d=>d.aid?`<div class="z" style="margin-top:10px">${B('Ansehen','anhang',{k:d.aid,n:d.datei},'s kl')}${B('Speichern unter …','anhangAus',{k:d.aid,n:d.datei},'s kl')}</div>`:'';
document.addEventListener('change',async ev=>{const t=ev.target;if(!('datei'in t.dataset))return;const f=t.files[0],ziel=ui.f;if(ziel.aid)P.anhNeu.delete(ziel.aid);delete ziel.aid;if(!f)return;if(f.size>MAXA){t.value='';ziel.datei='';return toast('Die Datei ist zu groß. Bis 25 MB geht es.')}
 const k=$('#formOk');P.liest=(P.liest||0)+1;if(k)k.disabled=true;try{const s=await b64(f),a='a:'+id()+Math.random().toString(36).slice(2,8);P.wahl={a,s};ziel.aid=a}catch{ziel.datei='';toast('Diese Datei ließ sich nicht lesen.')}P.liest--;if(k&&ui.s==='form')k.disabled=!FO[ui.form].ok(ui.f)});
{const alt=FO.dok.s,okAlt=FO.dok.ok;FO.dok.ok=f=>okAlt(f)&&!P.liest;FO.dok.s=(c,f)=>{if(f.aid&&P.wahl?.a===f.aid)P.anhNeu.set(f.aid,P.wahl.s);P.wahl=null;alt(c,f)}}
const anhLesen=async k=>P.anhNeu.get(k)||inv('lesen',{k});
const schauZu=()=>{const s=$('#schau');s.hidden=true;s.innerHTML='';if(P.url){URL.revokeObjectURL(P.url);P.url=''}};
const bytes=s=>Uint8Array.from(atob(s.slice(s.indexOf(',')+1)),c=>c.charCodeAt(0));

/* ---- Eigene Seite für Datei, Sicherung, Passwort, Personen ---- */
const ROLLEN=['DGKP','Pflegefachperson','Pflegefachassistenz','Pflegeassistenz','Heimhilfe'],SPERRE=[['5','5 Minuten'],['15','15 Minuten'],['30','30 Minuten']];
const kuerzel=n=>{const t=n.trim().split(/\s+/).filter(Boolean),a=((t[0]?.[0]||'X')+(t.length>1?t.at(-1)[0]:t[0]?.[1]||'')).toUpperCase();let k=a,i=2;while(LEUTE.some(l=>l.k===k))k=a+i++;return k};
const ichAlt=S.ich;
S.ich=()=>ichAlt().replace('<h2 class="ab">Schriftgröße</h2>',`<p style="margin-top:14px">${B('Meine Angaben ändern','person',{k:db.ich},'s kl')} ${B('+ Person','person',{k:''},'s kl')}</p><h2 class="ab">Schriftgröße</h2>`)+`
<h2 class="ab">Deine Datei</h2><div class="k"><p class="pfad">${esc(P.pfad)}</p><p>Hier liegt alles, mit deinem Passwort verschlüsselt. Gespeichert wird von selbst.</p>${B('Im Ordner zeigen','ordner',{},'s kl')} ${B('Andere Datei öffnen','andere',{},'s kl')}</div>
<div class="k"><h2>Sicherung</h2><p>Jeden Tag legt Kasack eine Kopie in den Ordner „Sicherungen“ daneben. ${db.sich?`Auf einem anderen Datenträger zuletzt am ${dd(db.sich)}.`:'Auf einem USB-Stick ist noch keine.'}</p>${B('Auf USB-Stick sichern','sichere',{},'s kl')}</div>
<div class="k"><h2>Passwort</h2>${B('Passwort ändern','pwNeu',{},'s kl')} ${B('Neuer Notfallschlüssel','nsNeu',{},'s kl')}</div>
<h2 class="ab">Kasack sperrt sich nach einer Pause von</h2><div class="ch">${SPERRE.map(([k,t])=>`<button data-a="sperrZeit" data-k="${k}" aria-pressed="${(db.sperre||'15')===k}">${t}</button>`).join('')}</div><p class="l kl" style="margin-top:26px">Kasack ${esc(P.info.fassung)}, freie Software (AGPL-3.0). Läuft ganz auf diesem Computer.</p>`;
S.person=()=>{const f=ui.f;return`<div class="gf"><h1 id="frage" tabindex="-1">${f.k?'Angaben ändern':'Wer kommt dazu?'}</h1>${F('Name','f.n')}<b>Beruf</b>${CH(ROLLEN,f.r,'f.r')}${F('Firma oder Telefon (steht auf Ausdrucken)','f.o')}<div class="un">${B('Abbrechen','geh',{s:'ich'},'s')}${B('✓ Speichern','personOk')}</div></div>`};

const dia=(h,ok)=>{const d=$('dialog');d.innerHTML=h;d.showModal();d.querySelector('[data-zu]')?.addEventListener('click',()=>d.close());d.querySelector('form')?.addEventListener('submit',ev=>{ev.preventDefault();ok(d)});d.querySelector('input')?.focus()};
const hinweis=t=>dia(`<form><p>${esc(t)}</p><div class="un"><button class="b">Verstanden</button></div></form>`,x=>x.close());
const PW=(i,t,auto='current-password')=>`<label class="fe" for="${i}">${t}<span class="pw"><input id="${i}" type="password" autocomplete="${auto}" spellcheck="false" autocapitalize="off"><button type="button" data-a="pwAuge" data-i="${i}">Zeigen</button></span></label>`;
const pwPruef=(a,b)=>a.length<8?'Nimm bitte mindestens 8 Zeichen.':a!==b?'Die beiden Passwörter sind nicht gleich.':'';
const nsDruck=n=>`<p class="ns">${n}</p>`;

Object.assign(A,{
zeit:d=>{const t=db.termine.find(x=>x[0]===d.c);dia(`<form><p>Wann ist der Besuch?</p><input type="time" id="zt" value="${/^\d/.test(t[1])?t[1]:''}"><div class="un"><button type="button" class="b s" data-zu>Abbrechen</button><button class="b">Speichern</button></div></form>`,x=>{t[1]=$('#zt').value||'neu';db.termine.sort((a,b)=>a[1]<b[1]?-1:a[1]>b[1]?1:0);x.close();zeig()})},
person:d=>geh('person',{f:d.k?{...LEUTE.find(l=>l.k===d.k)}:{n:'',r:'',o:''}}),
personOk:()=>{const f=ui.f;if(!f.n?.trim()||!f.r)return toast(f.n?.trim()?'Bitte den Beruf antippen.':'Der Name fehlt noch.');if(f.k)Object.assign(LEUTE.find(l=>l.k===f.k),{n:f.n.trim(),r:f.r,o:f.o||''});else LEUTE.push({n:f.n.trim(),r:f.r,o:f.o||'',k:kuerzel(f.n)});db.leute=LEUTE;geh('ich',{f:{}});toast('Gespeichert')},
sperrZeit:d=>{db.sperre=d.k;zeig()},ordner:()=>inv('ordner_zeigen').catch(e=>toast(mel(e))),sperren:()=>sperren(),
nochmal:()=>schreiben().then(ok=>{zeig();toast(ok?'Gespeichert':'Es geht noch nicht')}),
umzug:async()=>{await P.kette;const neu=zerlegen();try{const r=await inv('umziehen',{saetze:[...neu,...P.anhNeu],anhaenge:db.c.flatMap(c=>c.docs.map(d=>d.aid).filter(Boolean))});if(!r)return;P.letzter=neu;P.anhNeu.clear();P.pfad=r[0];P.sf='';stand();await schreiben();zeig();if(r[1].length){const n=db.c.flatMap(c=>c.docs.filter(d=>r[1].includes(d.aid)).map(d=>`${d.datei} (${c.name})`));hinweis(`Am neuen Ort gespeichert. Diese Anhänge waren nicht mehr lesbar: ${n.join(', ')}. Sie liegen noch in der alten Datei.`)}else toast('Am neuen Ort gespeichert')}catch(e){P.sf=String(e);stand()}},
sichere:async()=>{if(!await schreiben())return;try{const r=await inv('sicherung',{tag:heute()});if(!r)return;if(r.selber_datentraeger)return hinweis('Die Kopie ist fertig, liegt aber auf demselben Computer. Geht er kaputt, ist sie auch weg. Steck einen USB-Stick an und wähle ihn beim Speichern aus.');db.sich=heute();zeig();toast('Sicherung fertig und geprüft')}catch(e){hinweis('Die Sicherung hat nicht geklappt. '+mel(e))}},sichSpaet:()=>{db.sichSpaet=heute();zeig()},
andere:async()=>{if(!await schreiben())return;await inv('zumachen',{tag:heute(),beenden:false,sichern:true});P.offen=false;location.hash='andere';location.reload()},
pwAuge:d=>{const i=document.getElementById(d.i),z=i.type==='password';i.type=z?'text':'password';document.querySelector(`[data-i="${d.i}"]`).textContent=z?'Verbergen':'Zeigen';i.focus()},
pwNeu:()=>dia(`<form><h2>Passwort ändern</h2><p class="mel" id="dm" role="alert"></p>${PW('p0','Bisheriges Passwort')}${PW('p1','Neues Passwort','new-password')}${PW('p2','Neues Passwort noch einmal','new-password')}<p class="l kl">Du bekommst danach auch einen neuen Notfallschlüssel. Ältere Sicherungen öffnen sich weiter mit dem bisherigen Passwort.</p><div class="un"><button type="button" class="b s" data-zu>Abbrechen</button><button class="b">Ändern</button></div></form>`,async x=>{const m=pwPruef($('#p1').value,$('#p2').value);if(m)return $('#dm').textContent=m;try{const neu=$('#p1').value;await inv('passwort_stimmt',{passwort:$('#p0').value});const n=await neuSchluessel(neu);x.close();x.innerHTML='';notfallZeigen(n,'Dein Passwort ist geändert. Dazu gehört ein neuer Notfallschlüssel, der bisherige gilt nicht mehr.')}catch(e){$('#dm').textContent=mel(e)}}),
nsNeu:()=>dia(`<form><h2>Neuer Notfallschlüssel</h2><p class="mel" id="dm" role="alert"></p><p>Der bisherige gilt dann für diese Datei nicht mehr.</p>${PW('p0','Dein Passwort')}<div class="un"><button type="button" class="b s" data-zu>Abbrechen</button><button class="b">Weiter</button></div></form>`,async x=>{try{const p=$('#p0').value;await inv('passwort_stimmt',{passwort:p});const n=await neuSchluessel(p);x.close();x.innerHTML='';notfallZeigen(n,'Der bisherige gilt nicht mehr.')}catch(e){$('#dm').textContent=mel(e)}}),
anhang:async d=>{try{const s=await anhLesen(d.k);if(!sehbar(s))return toast('Diese Art von Datei kannst du mit „Speichern unter“ herausholen.');const typ=s.slice(5,s.indexOf(';'));schauZu();P.url=URL.createObjectURL(new Blob([bytes(s)],{type:typ}));const w=$('#schau');w.innerHTML=`<div class="kopf"><b>${esc(d.n)}</b>${B('Schließen','schauZu',{},'kl')}</div>${typ==='application/pdf'?`<iframe src="${P.url}" title="${esc(d.n)}"></iframe>`:`<div class="bi"><img src="${P.url}" alt="${esc(d.n)}"></div>`}`;w.hidden=false;w.querySelector('button').focus()}catch(e){toast(mel(e))}},schauZu,
anhangAus:async d=>{try{const s=await anhLesen(d.k);if(await inv('herausgeben',{name:d.n||'Anhang',inhalt:s.slice(s.indexOf(',')+1)}))toast('Datei gespeichert')}catch(e){toast(mel(e))}},
// Startseite
sNeu:()=>startName(),sAuf:async()=>{const p=await inv('ort_waehlen',{art:'oeffnen',name:'Kasack.kasack'});if(p)startPw(p)},sPw:()=>startPw(P.start),sNot:()=>startNot(P.start),sHeim:()=>startHeim(),
sOrt:async()=>{const p=await inv('ort_waehlen',{art:'neu',name:'Kasack.kasack'});if(p){P.neu.pfad=p;$('#wo').textContent=p}},sRolle:d=>{P.neu.r=d.k;for(const b of document.querySelectorAll('#start [data-a=sRolle]'))b.setAttribute('aria-pressed',b.dataset.k===d.k)},sMit:d=>{P.neu.mit=d.k;for(const b of document.querySelectorAll('#start [data-a=sMit]'))b.setAttribute('aria-pressed',b.dataset.k===d.k)},
sDruck:()=>drucken('Kasack Notfallschlüssel'),
});

/* ---- Startseite ---- */
const start1=(h,los)=>{const s=$('#start'),w=document.createElement('div');w.innerHTML=`<div class="marke np">${LOGO}${NAME}</div><p class="mel" id="sm" role="alert"></p>${h}`;bebildern(w);s.replaceChildren(w);document.body.classList.add('kzu');scrollTo(0,0);kommt(w);
 w.querySelector('form')?.addEventListener('submit',async ev=>{ev.preventDefault();const b=w.querySelector('form>.b.gross');if(b.disabled)return;const t=b.textContent;b.disabled=true;sm('');try{await los()}catch(e){sm(mel(e))}if(b.isConnected){b.disabled=false;b.textContent=t}});w.querySelector('input:not([type=checkbox])')?.focus()};
const sm=t=>{const e=$('#sm');if(e)e.textContent=t};
const startHeim=()=>start1(`<h1>Schön, dass du da bist.</h1><p>Kasack hilft dir beim Dokumentieren. Alles liegt in einer Datei auf diesem Computer, mit deinem Passwort verschlüsselt.</p><p style="margin:26px 0 12px"><button class="b gross" data-a="sNeu">Neu beginnen</button></p><button class="b s gross" data-a="sAuf">Vorhandene Datei öffnen</button>`);
const startName=()=>{P.neu={pfad:P.info.vorschlag,r:'',mit:'leer',n:'',...P.neu};start1(`<form><h1>Wie heißt du?</h1><p class="l">Dein Name steht bei deinen Einträgen.</p><label class="fe">Vorname und Nachname<input id="sn" autocomplete="off" value="${esc(P.neu.n)}"></label><b>Dein Beruf</b><div class="ch">${ROLLEN.map(r=>`<button type="button" data-a="sRolle" data-k="${r}" aria-pressed="${P.neu.r===r}">${r}</button>`).join('')}</div><button class="b gross">Weiter</button></form><div class="neb">${B('Zurück','sHeim',{},'leise')}</div>`,()=>{P.neu.n=$('#sn').value.trim();if(!P.neu.n)return sm('Bitte schreib deinen Namen.');if(!P.neu.r)return sm('Bitte tipp deinen Beruf an.');startPwNeu()})};
const startPwNeu=()=>start1(`<form><h1>Wähle ein Passwort</h1><p>Mindestens 8 Zeichen. Gut merken kannst du dir drei Wörter hintereinander.</p>${PW('p1','Passwort','new-password')}${PW('p2','Noch einmal zur Sicherheit','new-password')}<button class="b gross">Weiter</button></form><div class="neb">${B('Zurück','sNeu',{},'leise')}</div>`,()=>{const m=pwPruef($('#p1').value,$('#p2').value);if(m)return sm(m);P.neu.pw=$('#p1').value;startOrt()});
const startOrt=()=>start1(`<form><h1>Womit möchtest du beginnen?</h1><div class="ch">${[['leer','Leer beginnen'],['ueben','Mit drei erfundenen Personen üben']].map(([k,t])=>`<button type="button" data-a="sMit" data-k="${k}" aria-pressed="${P.neu.mit===k}">${t}</button>`).join('')}</div><div class="k" style="box-shadow:none;margin-bottom:18px"><b>Hier kommt deine Datei hin</b><p class="pfad" id="wo">${esc(P.neu.pfad)}</p>${B('Anderen Ort wählen','sOrt',{},'s kl').replace('<button','<button type="button"')}</div><button class="b gross">Datei anlegen</button></form>`,async()=>{const n=P.neu;db=n.mit==='ueben'?start():{c:[],termine:[],hs:'',fb:[],besuche:0,fbNie:false,mailNie:false,ent:{},ang:{},rech:[]};
 const bsp=LEUTE;LEUTE=n.mit==='ueben'?[...bsp]:[];const ichK=kuerzel(n.n);LEUTE.unshift({n:n.n,r:n.r,o:'',k:ichK});Object.assign(db,{leute:LEUTE,ich:ichK,ueben:n.mit==='ueben',nsOk:false});
 const neu=zerlegen();let ns;try{ns=await inv('anlegen',{pfad:n.pfad,passwort:n.pw,saetze:[...neu]})}catch(e){LEUTE=bsp;throw e}P.letzter=neu;P.pfad=n.pfad;P.offen=true;P.neu=null;notfallZeigen(ns)});
const neuSchluessel=async p=>{db.nsOk=false;sichern();if(!await schreiben())throw P.sf;return inv('neu_verschluesseln',{passwort:p})};
const nsForm=t=>t.toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
const notfallZeigen=(ns,vor='')=>{P.ns=[ns,vor];const letzte=ns.slice(-4);start1(`<form><h1>Dein Notfallschlüssel</h1>${vor?`<p><b>${vor}</b></p>`:''}<p>Wenn du dein Passwort vergisst, öffnet nur dieser Schlüssel deine Datei. Druck ihn aus oder schreib ihn ab und bewahr ihn an einem sicheren Ort auf.</p>${nsDruck(ns)}<p class="np">${B('🖨 Drucken','sDruck',{},'s').replace('<button','<button type="button"')}</p><label class="fe np">Tipp zur Kontrolle die letzten 4 Zeichen ab<input id="nk" autocomplete="off" spellcheck="false" maxlength="6" style="text-transform:uppercase"></label><button class="b gross np">Ich habe ihn aufbewahrt</button></form>`,()=>{if(nsForm($('#nk').value)!==letzte)return sm('Das stimmt noch nicht. Schau auf die letzten 4 Zeichen.');db.nsOk=true;P.ns=null;sichern();hinein()});$('#start').scrollIntoView()};
const startPw=(p,t='')=>{P.start=p;start1(`<form><h1>Willkommen zurück</h1><p class="pfad">${esc(p)}</p>${PW('p1','Passwort')}<button class="b gross">Öffnen</button></form><div class="neb">${B('Passwort vergessen','sNot',{},'leise')}${B('Andere Datei','sAuf',{},'leise')}${B('Neue Datei','sNeu',{},'leise')}</div>`,()=>oeffne(p,$('#p1').value,false));if(t)sm(t)};
const startNot=p=>start1(`<form><h1>Mit dem Notfallschlüssel öffnen</h1><p class="pfad">${esc(p)}</p><label class="fe">Notfallschlüssel<input id="nk" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-…"></label><button class="b gross">Öffnen</button></form><div class="neb">${B('Zurück','sPw',{},'leise')}</div>`,()=>oeffne(p,$('#nk').value,true));
const oeffne=async(p,g,not)=>{let r;try{r=await inv('oeffnen',{pfad:p,geheim:g,notfall:not,tag:heute()})}catch(e){if(not&&String(e).startsWith('PASSWORT'))throw'SONST Dieser Schlüssel passt nicht zu dieser Datei.';throw e}
 if(r.sicherung)return start1(`<form><h1>Das ist eine Sicherung</h1><p>Sie ist vom ${dd(r.sicherung)}. Kasack macht daraus eine neue Arbeitsdatei. Die Sicherung bleibt, wie sie ist.</p><button class="b gross">Arbeitsdatei anlegen</button></form><div class="neb">${B('Zurück','sPw',{},'leise')}</div>`,async()=>{const z=await inv('ort_waehlen',{art:'neu',name:'Kasack zurückgeholt.kasack'});if(!z)return;await inv('zurueckholen',{sicherung:p,ziel:z});await oeffne(z,g,not)});
 try{db=zusammen(r.saetze)}catch(e){db=undefined;P.bl.clear();await inv('zumachen',{tag:heute(),beenden:false,sichern:false});throw e}
 db.ang??={};db.rech??=[];LEUTE=db.leute;P.letzter=new Map(r.saetze);P.pfad=r.pfad;P.offen=true;P.warnung=r.warnung;
 if(not)return start1(`<form><h1>Wähle ein neues Passwort</h1>${PW('p1','Neues Passwort','new-password')}${PW('p2','Noch einmal zur Sicherheit','new-password')}<button class="b gross">Weiter</button></form>`,async()=>{const m=pwPruef($('#p1').value,$('#p2').value);if(m)return sm(m);notfallZeigen(await neuSchluessel($('#p1').value))});
 if(!db.nsOk)return notfallZeigen(await neuSchluessel(g),'Beim letzten Mal hast du deinen Notfallschlüssel noch nicht bestätigt. Hier ist ein neuer.');hinein()};
const hinein=()=>{document.body.classList.remove('kzu');$('#start').replaceChildren();P.gesperrt=false;P.zeit=Date.now();stand();zeig();if(P.warnung){hinweis('Die heutige Sicherungskopie hat nicht geklappt. '+mel(P.warnung));P.warnung=''}};

/* ---- Sperren: Die Eingaben bleiben, der Bildschirm ist leer, bis das Passwort stimmt ---- */
const sperren=async()=>{if(!P.offen||P.gesperrt||document.body.classList.contains('kzu')&&!P.ns)return;P.gesperrt=true;$('dialog').close();schauZu();schreiben();
 start1(`<form><h1>Kasack ist gesperrt</h1><p>${P.sf?'Achtung: Die letzte Änderung ist noch nicht gespeichert.':'Alles ist noch da. Gib dein Passwort ein und mach weiter.'}</p>${PW('p1','Passwort')}<button class="b gross">Weiter</button></form>`,async()=>{await inv('passwort_stimmt',{passwort:$('#p1').value});if(P.ns){P.gesperrt=false;P.zeit=Date.now();return notfallZeigen(...P.ns)}hinein()})};
for(const a of['pointerdown','pointermove','keydown','wheel'])addEventListener(a,()=>{P.zeit=Date.now()},{passive:true,capture:true});
setInterval(()=>{if(P.offen&&Date.now()-P.zeit>(+(db.sperre||15))*6e4)sperren()},5000);

/* ---- Schließen: erst zu Ende speichern ---- */
const beenden=()=>inv('zumachen',{tag:heute(),beenden:true,sichern:P.offen});
const mitten=()=>['form','dx','anam','rNeu','person'].includes(ui.s)||!!ui.neuT?.trim()||!!ui.hp?.b?.length||ui.s==='feedback'&&!!ui.f?.t?.trim();
window.__TAURI__.event.listen('schliessen',async()=>{if(P.offen&&ui.f){if(ui.s==='auf')aufSichern();if(ui.s==='meine')meineS();sichern()}
 if(P.offen&&!P.gesperrt&&mitten()&&!P.trotzdem){inv('zu_gesehen');return frage('Du bist noch mitten in einer Eingabe, die nicht gespeichert ist. Trotzdem schließen?',()=>{P.trotzdem=true;window.__TAURI__.event.emit('schliessen')})}
 if(await schreiben())return beenden();inv('zu_gesehen');frage('Die letzte Änderung ist nicht gespeichert. Trotzdem schließen? Sie geht dann verloren.',beenden)});
addEventListener('keydown',ev=>{if(ev.key==='F5'||(ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='r')ev.preventDefault();if(ev.key==='Escape'&&!$('#schau').hidden)schauZu()});
addEventListener('contextmenu',ev=>{if(!ev.target.closest('input,textarea,.ns'))ev.preventDefault()});

document.title=NAME;
(async()=>{await inv('zumachen',{tag:heute(),beenden:false,sichern:false});P.info=await inv('info');const andere=location.hash==='#andere';if(P.info.zuletzt&&!andere)startPw(P.info.zuletzt,P.info.da?'':MEL.FEHLT);else startHeim()})();
