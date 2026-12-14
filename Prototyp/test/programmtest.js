// Läuft im echten Programmfenster (nur mit --features pruefung). Phase steht im Ordnernamen der Aufrufumgebung: window.__PHASE
addEventListener('load',async()=>{
const R=[],ok=(n,b,x='')=>R.push((b?'OK   ':'FEHL ')+n+(b?'':' '+x)),w=ms=>new Promise(r=>setTimeout(r,ms)),q=s=>document.querySelector(s);
window.onerror=(m,f,l)=>R.push('FEHL JS '+m+' Z'+l);window.addEventListener('unhandledrejection',e=>R.push('FEHL Versprechen '+(e.reason?.message||e.reason)));
const aus=()=>inv('pruef_aus',{text:R.join('\n')});
const bis=async(f,n,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch{}await w(30)}ok('Warten auf '+n,false,q('#start')?.innerText.slice(0,200)+' | '+q('main')?.innerText.slice(0,200));await aus();throw Error('Zeit um: '+n)};
const ein=(s,v)=>{const e=q(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},los=async()=>{await bis(()=>!q('#start form>.b.gross').disabled,'Knopf');q('#start form>.b.gross').click();await w(20)},kl=s=>{const e=q(s);if(!e)throw Error('Knopf fehlt '+s);if(e.disabled)throw Error('Knopf grau '+s);e.click()};
const sicht=e=>{const r=e.getBoundingClientRect();return r.width>50&&r.height>10&&getComputedStyle(e).visibility==='visible'&&!!e.offsetParent},titel=t=>bis(()=>q('#start h1')?.innerText===t&&sicht(q('#start h1')),t+' sichtbar'),drin=()=>bis(()=>!document.body.classList.contains('kzu'),'Programm offen');
const wo=n=>P.info.vorschlag.replace(/[^/\\]*$/,n);
try{await bis(()=>P.info,'Start');
const fs=window.__PHASE;
if(fs===1){
 await titel('Schön, dass du da bist.');kl('#start [data-a=sNeu]');await titel('Wie heißt du?');await los();ok('Name fehlt wird gemeldet',q('#sm').textContent.includes('Namen'));
 ein('#sn','Jörg Prüfer');kl('#start [data-k=DGKP]');await los();await titel('Wähle ein Passwort');ein('#p1','kurz');ein('#p2','kurz');await los();ok('Kurzes Passwort wird abgelehnt',q('#sm').textContent.includes('8'));
 ein('#p1','Drei grüne Äpfel');ein('#p2','Drei grüne Äpfel');await los();await titel('Womit möchtest du beginnen?');kl('#start [data-k=ueben]');await los();
 await titel('Dein Notfallschlüssel');const ns=q('.ns').textContent;ok('Notfallschlüssel 160 Bit',/^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/.test(ns),ns);ein('#nk','????');await los();ok('Falsche Kontrolle hält auf',q('#sm').textContent!==''&&document.body.classList.contains('kzu'));
 ein('#nk',ns.slice(-4).toLowerCase());await los();await drin();ok('Programm sichtbar',sicht(q('main h1'))&&sicht(q('nav button')));ok('Begrüßung mit Namen',q('main h1').innerText==='Hallo Jörg',q('main h1').innerText);ok('Beispielpersonen da',db.c.length===3);
 ok('Keine vorgetäuschte Spracheingabe',!/sprich/.test(G.txt(db.c[0],{v:{}})));ok('Testdaten-Knopf fehlt',!S.ich().includes('neustart'));
 // Neue Person, Zeit, Rechnungsangaben
 A.neu();ein('[data-m="f.name"]','Üwe Ångström');A.aufW();await bis(()=>db.c.length===4,'Akte angelegt');A.geh({s:'heute'});kl(`main [data-a=zeit][data-c="${db.c[3].id}"]`);ein('#zt','07:15');kl('dialog .b:not(.s)');ok('Zeit gesetzt und sortiert',db.termine[0][1]==='07:15');
 // Dokument mit Anhang
 ui.c=db.c[3].id;A.form({t:'dok'});A.chip({feld:'f.a',wert:'Entlassungsbrief'});
 const pdf='%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\ntrailer<</Root 1 0 R>>';
 const dt=new DataTransfer();dt.items.add(new File([pdf],'Brief Österreich.pdf',{type:'application/pdf'}));const fi=q('main [data-datei]');fi.files=dt.files;fi.dispatchEvent(new Event('change',{bubbles:true}));await bis(()=>ui.f.aid,'Anhang gelesen');A.formOk();ok('Dokument hat Anhang',!!db.c[3].docs[0].aid);ok('gespeichert',await schreiben());
 ok('Anhang liest sich gleich',new TextDecoder().decode(bytes(await inv('lesen',{k:db.c[3].docs[0].aid})))===pdf);
 await A.anhang({k:db.c[3].docs[0].aid,n:'Brief'});ok('Anhang wird gezeigt',!!q('#schau iframe'));A.schauZu();
 // Foto wird ausgelagert und kommt wieder
 const foto='data:image/jpeg;base64,'+'QUJD'.repeat(20000);db.c[0].wounds[0].e[0].foto=foto;sichern();await schreiben();ok('Foto liegt einzeln',[...P.letzter.keys()].some(k=>k.startsWith('b:'))&&!P.letzter.get('c:'+db.c[0].id).includes('QUJDQUJD'));
 // Nur Geändertes wird geschrieben
 const echt=P.letzter;db.hs='en';const n=zerlegen();ok('Nur ein Eintrag ändert sich',[...n].filter(([k,v])=>echt.get(k)!==v).length===1);db.hs='';
 // Fertig erst nach dem Speichern
 A.besuch({c:db.c[3].id});A.niemand();$('#dj').click();ok('Erst warten',/Wird gespeichert/.test(q('main').innerText),q('main').innerText.slice(0,80));await bis(()=>/Fertig\./.test(q('main').innerText),'Fertig-Seite');ok('Besuch steht in der Datei',P.letzter.has('v:'+db.c[3].visits[0].id));
 // Speicherfehler: nie „Fertig“
 A.geh({s:'heute'});const echtInv=window.__TAURI__.core.invoke;A.besuch({c:db.c[3].id});const gut=P.letzter;P.letzter={get:()=>{throw Error('PLATZ')},keys:()=>[],has:()=>false};A.niemand();$('#dj').click();await bis(()=>!q('#sp').hidden,'rote Leiste');ok('Kein falsches Fertig',!/Fertig\./.test(q('main').innerText)&&/Noch nicht gespeichert/.test(q('main').innerText),q('main').innerText.slice(0,80));ok('Stand sagt es',q('#stand').textContent==='Nicht gespeichert');
 P.letzter=gut;await A.nochmal();await bis(()=>/Fertig\./.test(q('main').innerText)&&q('#sp').hidden,'danach doch gespeichert');ok('Nach dem Beheben gespeichert',P.letzter.has('v:'+db.c[3].visits[1].id));
 // Sperren
 A.geh({s:'feedback'});ein('[data-m="f.t"]','halb geschrieben');await sperren();ok('Gesperrt zeigt nichts',getComputedStyle(q('.app')).display==='none');ein('#p1','falsch');await los();await bis(()=>q('#sm').textContent,'Meldung');ok('Bleibt gesperrt',document.body.classList.contains('kzu'));ein('#p1','Drei grüne Äpfel');await los();await drin();ok('Eingabe nach dem Entsperren noch da',q('[data-m="f.t"]').value==='halb geschrieben');
 // Sicherung, Passwort
 await A.sichere();ok('Sicherung vermerkt',db.sich===heute());await inv('passwort_neu',{passwort:'Neues Wort 99'});
 A.geh({s:'person'});A.person({k:''});ein('[data-m="f.n"]','Ali Beispiel');A.chip({feld:'f.r',wert:'Heimhilfe'});A.personOk();ok('Person dazu',LEUTE.at(-1).n==='Ali Beispiel'&&new Set(LEUTE.map(l=>l.k)).size===LEUTE.length);
 const vb=document.documentElement;for(const s of['heute','leute','rechnung','ich','feedback']){A.geh({s});await w(60);ok('Kein Überlauf '+s,vb.scrollWidth<=innerWidth,vb.scrollWidth+'/'+innerWidth)}
 ok('Nichts aus dem Netz',performance.getEntriesByType('resource').every(e=>/^(tauri|ipc|blob|data|http:\/\/(ipc|tauri)\.localhost)/.test(e.name)||e.name.includes('tauri.localhost')),performance.getEntriesByType('resource').map(e=>e.name).join());
 db.fb.unshift({a:'Das gefällt mir',w:'',t:'letzter Stand vor dem Absturz',d:jetzt()});await schreiben();window.name=ns;R.push('NS '+ns);await aus();return} // bleibt offen, wird von außen hart beendet
if(fs===2){
 await titel('Willkommen zurück');ein('#p1','Drei grüne Äpfel');await los();await bis(()=>q('#sm').textContent,'Meldung altes Passwort');ok('Altes Passwort gilt nicht mehr',document.body.classList.contains('kzu')&&db===undefined);
 ein('#p1','Neues Wort 99');await los();await drin();ok('Nach hartem Abbruch alles da',db.fb[0]?.t==='letzter Stand vor dem Absturz'&&db.c.length===4&&db.c[3].visits.length===2&&db.c[3].name==='Üwe Ångström');ok('Foto wieder da',db.c[0].wounds[0].e[0].foto.length>80000);ok('Anhang wieder da',(await inv('lesen',{k:db.c[3].docs[0].aid})).startsWith('data:application/pdf'));ok('Personen wieder da',LEUTE.at(-1).n==='Ali Beispiel'&&ich().n==='Jörg Prüfer');
 const a=new Map(P.letzter),b=zerlegen();ok('Laden verändert nichts',a.size===b.size&&[...b].every(([k,v])=>a.get(k)===v),[...b].filter(([k,v])=>a.get(k)!==v).map(x=>x[0]).join());
 // Sicherung öffnen: wird nie direkt bearbeitet
 const siche=wo('').replace(/Kasack[/\\]$/,'')+'Kasack Sicherung '+heute()+'.kasack';let r;try{await inv('oeffnen',{pfad:siche,geheim:'x',notfall:false,tag:heute()})}catch(e){r=String(e)}ok('Nur eine Datei gleichzeitig',r==='SCHONOFFEN',r);
 await inv('zumachen',{tag:heute(),beenden:false,sichern:true});P.offen=false;startPw(siche);ein('#p1','Drei grüne Äpfel');await los();await titel('Das ist eine Sicherung');await los();await drin();ok('Sicherung zurückgeholt',db.c.length===4&&P.pfad.includes('zurückgeholt'),P.pfad);ok('Wieder normal speicherbar',await schreiben());
 // 5 Jahre Arbeit: 6000 Besuche
 const v=JSON.stringify(db.c[0].visits.at(-1));for(let i=0;i<6000;i++)db.c[0].visits.push({...JSON.parse(v),id:'g'+i});sichern();await schreiben();let t=performance.now();zerlegen();const z=Math.round(performance.now()-t);db.hs='hr';sichern();t=performance.now();await schreiben();R.push('ZEIT 6000 Besuche: zerlegen '+z+' ms, speichern '+Math.round(performance.now()-t)+' ms');ok('Speichern bleibt schnell',z<400,z);
 await aus();window.__TAURI__.event.emit('schliessen');return} // sauber beenden
if(fs===3){await titel('Willkommen zurück');kl('#start [data-a=sNot]');await titel('Mit dem Notfallschlüssel öffnen');ein('#nk','AAAA');await los();await bis(()=>q('#sm').textContent,'Meldung');ok('Falscher Schlüssel',q('#sm').textContent.includes('Schlüssel'));ein('#nk',window.__NS.toLowerCase().replaceAll('-',' '));let t=performance.now();await los();await titel('Wähle ein neues Passwort');R.push('ZEIT Öffnen mit 6000 Besuchen '+Math.round(performance.now()-t)+' ms');ok('Nach sauberem Ende alles da',db.hs==='hr'&&db.c[0].visits.length>6000);
 ein('#p1','ganz neues Wort');ein('#p2','ganz neues Wort');await los();await titel('Dein Notfallschlüssel');ok('Neuer Schlüssel',q('.ns').textContent!==window.__NS);ein('#nk',q('.ns').textContent.slice(-4));await los();await drin();await schreiben();await aus();window.__TAURI__.event.emit('schliessen');return}
if(fs===4){await titel('Willkommen zurück');ein('#p1','ganz neues Wort');await los();await bis(()=>q('#sm').textContent.includes('beschädigt'),'Schaden gemeldet');ok('Beschädigte Datei wird nicht geöffnet',db===undefined);await aus();window.__TAURI__.event.emit('schliessen')}
}catch(e){R.push('FEHL Abbruch '+(e.stack||e));await aus()}});
