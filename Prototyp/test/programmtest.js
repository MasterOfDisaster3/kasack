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
 ein('#sn','Jörg Prüfer');kl('#start [data-k=DGKP]');
 // Konto: nachgestellter Dienst
 const ruf=[],fetchAlt=window.fetch;let netz=false,geklickt=false;window.fetch=async(u,o)=>{if(!String(u).includes('googleapis.com'))return fetchAlt(u,o);if(!netz)throw TypeError('offline');const a=(s,x)=>new Response(JSON.stringify(x),{status:s});if(u.includes('securetoken'))return a(200,{id_token:'t2',refresh_token:'r2'});const d=JSON.parse(o.body),w=u.match(/accounts:(\w+)/)?.[1]||'konten';ruf.push([w,d]);
  return w==='signUp'?d.email==='alt@example.com'?a(400,{error:{message:'EMAIL_EXISTS'}}):a(200,{idToken:'t1',refreshToken:'r1',localId:'u1'}):w==='lookup'?a(200,{users:[{emailVerified:geklickt}]}):w==='konten'?o.headers.Authorization==='Bearer t2'&&u.endsWith('/konten/u1')?a(200,{}):a(403,{error:{status:'PERMISSION_DENIED'}}):a(200,{})};FB_KEY='test';
 await los();await titel('Dein Kasack-Konto');ok('Neuerungen sind nicht vorausgewählt',!q('#kn').checked);ein('#km','jana');await los();ok('Falsche Adresse wird gemeldet',/Adresse/.test(q('#sm').textContent));ein('#km','jana@example.com');await los();await bis(()=>/Internet/.test(q('#sm').textContent),'Meldung ohne Netz');netz=true;await los();await titel('Schau in deine Mails');
 await los();await bis(()=>/noch nicht angeklickt/.test(q('#sm').textContent),'Link noch offen');ok('Ohne Bestätigung kein Eintrag',!ruf.some(x=>x[0]==='konten'));kl('#start [data-a=sMail]');await bis(()=>ruf.filter(x=>x[0]==='sendOobCode').length===2,'Mail noch einmal');
 geklickt=true;await los();await titel('Wähle ein Passwort');ok('Nur Beruf, Wahl und Fassung werden eingetragen',JSON.stringify(ruf.at(-1)[1])===JSON.stringify({fields:{beruf:{stringValue:'DGKP'},neuerungen:{booleanValue:false},fassung:{stringValue:P.info.fassung}}}),JSON.stringify(ruf.at(-1)));
 const kontoAlt=P.neu.konto;P.neu.konto=null;startKonto();await titel('Dein Kasack-Konto');ein('#km','alt@example.com');await los();await titel('Wähle ein Passwort');ok('Vorhandenes Konto geht weiter',P.neu.konto.mail==='alt@example.com'&&/schon ein Kasack-Konto/.test(q('#start').innerText));P.neu.konto=kontoAlt;
 window.fetch=fetchAlt;ein('#p1','kurz');ein('#p2','kurz');await los();ok('Kurzes Passwort wird abgelehnt',q('#sm').textContent.includes('8'));
 ein('#p1','Drei grüne Äpfel');ein('#p2','Drei grüne Äpfel');await los();await titel('Womit möchtest du beginnen?');kl('#start [data-k=ueben]');await los();
 await titel('Dein Notfallschlüssel');const ns=q('.ns').textContent;ok('Notfallschlüssel 160 Bit',/^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/.test(ns),ns);ein('#nk','????');await los();ok('Falsche Kontrolle hält auf',q('#sm').textContent!==''&&document.body.classList.contains('kzu'));
 ein('#nk',ns.slice(-4).toLowerCase());await los();await drin();ok('Programm sichtbar',sicht(q('main h1'))&&sicht(q('nav button')));ok('Begrüßung mit Namen',q('main h1').innerText==='Hallo Jörg',q('main h1').innerText);ok('Beispielpersonen da',db.c.length===3);ok('Konto vermerkt',db.konto?.mail==='jana@example.com');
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
 await A.sichere();ok('Kopie am selben Computer zählt nicht als USB-Sicherung',!db.sich&&/demselben Computer/.test(q('dialog').innerText));q('dialog').close();
 // Dauertippen wird trotzdem gespeichert, und die Anzeige sagt die Wahrheit
 A.geh({s:'feedback'});db.hs='en';sichern();ok('Anzeige sagt Speichert',q('#stand').textContent==='Speichert …');for(let i=0;i<14;i++){db.hs=i%2?'en':'hr';sichern();await w(150)}ok('Dauertippen wird gespeichert',/"hs":"(en|hr)"/.test(P.letzter.get('m')));db.hs='';sichern();await schreiben();
 // Berichte behalten Namen und Beruf von damals
 const mein=LEUTE.find(l=>l.k===db.ich),war={...mein};Object.assign(mein,{n:'Anders <b>X</b>',r:'Heimhilfe'});ok('Alter Bericht bleibt bei Jörg',T.verlauf(db.c[3]).includes('Jörg Prüfer, DGKP'));ok('Namen werden nie zu HTML',!S.ich().includes('<b>X</b>'));Object.assign(mein,war);
 // Schließen mitten in einer Eingabe fragt nach
 ui.c=db.c[3].id;A.form({t:'mdx'});window.__TAURI__.event.emit('schliessen');await bis(()=>/mitten in einer Eingabe/.test(q('dialog').innerText),'Frage beim Schließen');$('#dn').click();
 // Passwort ändern: neuer Notfallschlüssel, Sperre zeigt ihn danach wieder
 A.pwNeu();ein('#p0','Drei grüne Äpfel');ein('#p1','Neues Wort 99');ein('#p2','Neues Wort 99');kl('dialog .b:not(.s)');await titel('Dein Notfallschlüssel');const ns2=q('.ns').textContent;ok('Neuer Notfallschlüssel',ns2!==ns);ok('Solange unbestätigt, vermerkt',JSON.parse(P.letzter.get('m')).nsOk===false);
 await sperren();await titel('Kasack ist gesperrt');ein('#p1','Neues Wort 99');await los();await titel('Dein Notfallschlüssel');ok('Derselbe Schlüssel nach der Sperre',q('.ns').textContent===ns2);ein('#nk',' '+ns2.slice(-4).toLowerCase().replaceAll('0','o').replaceAll('1','l'));await los();await drin();ok('Anhang nach dem Umschlüsseln lesbar',(await inv('lesen',{k:db.c[3].docs[0].aid})).startsWith('data:application/pdf'));
 A.geh({s:'person'});A.person({k:''});ein('[data-m="f.n"]','Ali Beispiel');A.chip({feld:'f.r',wert:'Heimhilfe'});A.personOk();ok('Person dazu',LEUTE.at(-1).n==='Ali Beispiel'&&new Set(LEUTE.map(l=>l.k)).size===LEUTE.length);
 const vb=document.documentElement;for(const s of['heute','leute','rechnung','ich','feedback']){A.geh({s});await w(60);ok('Kein Überlauf '+s,vb.scrollWidth<=innerWidth,vb.scrollWidth+'/'+innerWidth)}
 ok('Nichts aus dem Netz',performance.getEntriesByType('resource').every(e=>/^(tauri|ipc|blob|data|http:\/\/(ipc|tauri)\.localhost)/.test(e.name)||e.name.includes('tauri.localhost')),performance.getEntriesByType('resource').map(e=>e.name).join());
 db.fb.unshift({a:'Das gefällt mir',w:'',t:'letzter Stand vor dem Absturz',d:jetzt()});await schreiben();R.push('NS '+ns);await aus();return} // bleibt offen, wird von außen hart beendet
if(fs===2){
 await titel('Willkommen zurück');ein('#p1','Drei grüne Äpfel');await los();await bis(()=>q('#sm').textContent,'Meldung altes Passwort');ok('Altes Passwort gilt nicht mehr',document.body.classList.contains('kzu')&&db===undefined);
 ein('#p1','Neues Wort 99');await los();await drin();ok('Nach hartem Abbruch alles da',db.fb[0]?.t==='letzter Stand vor dem Absturz'&&db.c.length===4&&db.c[3].visits.length===2&&db.c[3].name==='Üwe Ångström');ok('Foto wieder da',db.c[0].wounds[0].e[0].foto.length>80000);ok('Anhang wieder da',(await inv('lesen',{k:db.c[3].docs[0].aid})).startsWith('data:application/pdf'));ok('Personen wieder da',LEUTE.at(-1).n==='Ali Beispiel'&&ich().n==='Jörg Prüfer');
 const a=new Map(P.letzter),b=zerlegen();ok('Laden verändert nichts',a.size===b.size&&[...b].every(([k,v])=>a.get(k)===v),[...b].filter(([k,v])=>a.get(k)!==v).map(x=>x[0]).join());
 // Sicherung öffnen: wird nie direkt bearbeitet
 const siche=window.__SICHERUNG;let r;try{await inv('oeffnen',{pfad:siche,geheim:'x',notfall:false,tag:heute()})}catch(e){r=String(e)}ok('Nur eine Datei gleichzeitig',r==='SCHONOFFEN',r);
 await inv('zumachen',{tag:heute(),beenden:false,sichern:true});P.offen=false;startPw(siche);ein('#p1','Drei grüne Äpfel');await los();await titel('Das ist eine Sicherung');await los();await drin();ok('Sicherung zurückgeholt',db.c.length===4&&P.pfad.includes('zurückgeholt'),P.pfad);ok('Wieder normal speicherbar',await schreiben());
 // 5 Jahre Arbeit: 6000 Besuche
 const v=JSON.stringify(db.c[0].visits.at(-1));for(let i=0;i<6000;i++)db.c[0].visits.push({...JSON.parse(v),id:'g'+i});sichern();await schreiben();let t=performance.now();zerlegen();const z=Math.round(performance.now()-t);db.hs='hr';sichern();t=performance.now();await schreiben();R.push('ZEIT 6000 Besuche: zerlegen '+z+' ms, speichern '+Math.round(performance.now()-t)+' ms');ok('Speichern bleibt schnell',z<400,z);
 await aus();window.__TAURI__.event.emit('schliessen');return} // sauber beenden
if(fs===3){await titel('Willkommen zurück');kl('#start [data-a=sNot]');await titel('Mit dem Notfallschlüssel öffnen');ein('#nk','AAAA');await los();await bis(()=>q('#sm').textContent,'Meldung');ok('Falscher Schlüssel',q('#sm').textContent.includes('Schlüssel'));/* Die Sicherung stammt von vor dem Passwortwechsel: Für sie gilt der erste Schlüssel */ein('#nk',window.__NS.toLowerCase().replaceAll('-',' '));let t=performance.now();await los();await titel('Wähle ein neues Passwort');R.push('ZEIT Öffnen mit 6000 Besuchen '+Math.round(performance.now()-t)+' ms');ok('Nach sauberem Ende alles da',db.hs==='hr'&&db.c[0].visits.length>6000);
 ein('#p1','ganz neues Wort');ein('#p2','ganz neues Wort');await los();await titel('Dein Notfallschlüssel');ok('Neuer Schlüssel',q('.ns').textContent!==window.__NS);ein('#nk',q('.ns').textContent.slice(-4));await los();await drin();await schreiben();await aus();window.__TAURI__.event.emit('schliessen');return}
// Zeigt einen PDF-Anhang, damit von außen ein Bild gemacht werden kann
if(fs===5){await titel('Willkommen zurück');ein('#p1','ganz neues Wort');await los();await drin();
 const inhalt='BT /F1 26 Tf 30 120 Td (Befund sichtbar) Tj ET',o=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>','<</Length '+inhalt.length+'>>stream\n'+inhalt+'\nendstream','<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];let p='%PDF-1.4\n';const ab=o.map((x,i)=>{const a=p.length;p+=(i+1)+' 0 obj'+x+'endobj\n';return a}),x=p.length;p+='xref\n0 6\n0000000000 65535 f \n'+ab.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')+'trailer<</Size 6/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF';
 P.anhNeu.set('a:bild','data:application/pdf;base64,'+btoa(p));await A.anhang({k:'a:bild',n:'Befund.pdf'});await w(3000);ok('PDF offen',!!q('#schau iframe'));await aus();return}
if(fs===4){await titel('Willkommen zurück');ein('#p1','ganz neues Wort');await los();await bis(()=>q('#sm').textContent.includes('beschädigt'),'Schaden gemeldet');ok('Beschädigte Datei wird nicht geöffnet',db===undefined);await aus();window.__TAURI__.event.emit('schliessen')}
}catch(e){R.push('FEHL Abbruch '+(e.stack||e));await aus()}});
