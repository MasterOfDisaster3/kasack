/* ---------- Zeichen: selbst gezeichnet, damit sie auf jedem Gerät gleich aussehen ---------- */
const IC={
'📅':'<rect x="3.5" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
'👥':'<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20c.4-4 3-6 6.500-6s6.100 2 6.500 6M15.500 5.300a3.500 3.500 0 0 1 0 6.400M18 14.600c2 .8 3.200 2.600 3.500 5.400"/>',
'🧾':'<path d="M5 3.500h14v17l-2.300-1.600-2.400 1.600-2.300-1.600-2.300 1.600-2.400-1.600L5 20.500z"/><path d="M8.500 8.500h7M8.500 12.500h7"/>',
'👤':'<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.5-4.500 3.400-6.500 7.500-6.500s7 2 7.500 6.500"/>',
'⚙':'<path d="M4 7h9M17.500 7H20M4 17h2.500M11 17h9"/><circle cx="15.200" cy="7" r="2.300"/><circle cx="8.700" cy="17" r="2.300"/>',
'💡':'<path d="M9 17.500c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500zM9.500 20.500h5"/>',
'🖨':'<path d="M7 8V3.500h10V8M7 17H4.500A1.500 1.500 0 0 1 3 15.500v-6A1.500 1.500 0 0 1 4.500 8h15A1.500 1.500 0 0 1 21 9.500v6a1.500 1.500 0 0 1-1.500 1.500H17"/><path d="M7 14h10v6.500H7z"/>',
'✉':'<rect x="3" y="5.500" width="18" height="13.500" rx="2.500"/><path d="m4 7.500 8 6 8-6"/>',
'📄':'<path d="M6 3.500h8l4.500 4.500v12.500H6z"/><path d="M14 3.500V8h4.500M9 12.500h6M9 16h6"/>',
'🏥':'<rect x="4" y="4" width="16" height="16.500" rx="2"/><path d="M12 7.500v6M9 10.500h6M9.500 20.500V17h5v3.500"/>',
'✅':'<circle cx="12" cy="12" r="9.500"/><path d="m7.800 12.300 2.900 2.900 5.500-6"/>',
'💊':'<rect x="2.200" y="8" width="19.600" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.200 9.200 5.600 5.600"/>',
'📈':'<path d="M3.500 4v16.500h17"/><path d="m7 15 3.500-4.500 3 2.500L19 7"/>',
'🗂':'<path d="M3.500 7V5.500A1.500 1.500 0 0 1 5 4h4l2 2.500h8A1.500 1.500 0 0 1 20.500 8v10.500A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500z"/><path d="M3.500 10.500h17"/>',
'👋':'<path d="M8 12.500 5.800 8.700a1.400 1.400 0 0 1 2.400-1.400L11 12M8.800 8.200 7.900 6.600a1.400 1.400 0 0 1 2.400-1.400l3.200 5.500M11.200 6.600a1.400 1.400 0 0 1 2.400-1.300l3 5.200.6-2.300a1.400 1.400 0 0 1 2.700.7l-.9 5.600c-.5 3-2.700 5.500-6 5.500-2.700 0-4.200-1.400-5.500-3.600L5.600 13a1.400 1.400 0 0 1 2.400-1.400"/>',
'🙂':'<circle cx="12" cy="12" r="9.500"/><path d="M8 14c1 1.900 2.300 2.700 4 2.700s3-.8 4-2.700M8.700 9.300v.4M15.300 9.300v.4"/>',
'😐':'<circle cx="12" cy="12" r="9.500"/><path d="M8.300 15.300h7.400M8.700 9.300v.4M15.300 9.300v.4"/>',
'🙁':'<circle cx="12" cy="12" r="9.500"/><path d="M8 16.500c1-1.900 2.300-2.700 4-2.700s3 .8 4 2.700M8.700 9.300v.4M15.300 9.300v.4"/>',
'🖐':'<path d="M7.500 13V6.200a1.400 1.400 0 0 1 2.800 0V11V4.400a1.400 1.400 0 0 1 2.800 0V11 5.400a1.400 1.400 0 0 1 2.800 0V12 8.200a1.400 1.400 0 0 1 2.800 0v6.300c0 3.800-2.300 6.500-6 6.500-2.800 0-4.300-1.200-5.700-3.700l-2.600-4.500a1.400 1.400 0 0 1 2.400-1.400z"/>',
'💬':'<path d="M4 5h16v11.500h-8.500L7 20.500v-4H4z"/><path d="M8 9.300h8M8 12.500h5"/>',
'🫁':'<path d="M12 3.500v8M12 9.500 9 12M12 9.500l3 2.500M9 6.500C5.500 7.500 3.500 13 3.500 17.500c0 3 2 3.300 4 2.500 1.800-.7 2-2 2-4V8c0-1-.2-1.600-.500-1.500zM15 6.500c3.500 1 5.500 6.500 5.500 11 0 3-2 3.300-4 2.500-1.800-.7-2-2-2-4V8c0-1 .2-1.600.5-1.500z"/>',
'🎤':'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
'🏠':'<path d="M3.500 11.500 12 4l8.500 7.500M6 9.500v10.500h12V9.500M10 20v-5.500h4V20"/>',
'📋':'<rect x="5" y="4.500" width="14" height="16.500" rx="2.500"/><path d="M9 3h6v3.500H9zM8.500 11.500h7M8.500 15.500h5"/>',
'🩹':'<rect x="1.800" y="7.800" width="20.400" height="8.400" rx="4.200" transform="rotate(-45 12 12)"/><path d="m8.700 9.300 6 6M9.300 15.300l6-6M12 12v.01"/>',
'⚠':'<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.200v.2"/>',
'🚿':'<path d="M4 20.500V7a3.500 3.500 0 0 1 7 0M7.500 10.500a3.500 3.500 0 0 1 7 0zM8 14v1M11 14v1M14 14v1M8 18v1M11 18v1M14 18v1"/>',
'🚶':'<circle cx="12.500" cy="4.500" r="1.900"/><path d="m8 12 1.500-3.500L13 8l1.500 3 3 1M13 8l-1.500 6 3 3 .8 4.500M11.500 14 8 21"/>',
'🛏':'<path d="M3 19.500V6M3 16h18v3.500M21 16v-2.500a3 3 0 0 0-3-3h-7V16M3 10.500"/><circle cx="7" cy="11.500" r="2"/>',
'😣':'<circle cx="12" cy="12" r="9.500"/><path d="m7.500 8.500 2.500 1.500-2.500 1.500M16.500 8.500 14 10l2.500 1.500M8 16.500l1.600-1.200 1.600 1.200 1.600-1.200 1.600 1.200 1.600-1.200"/>',
'🍽':'<path d="M6 3v5.500a2.200 2.200 0 0 0 4.400 0V3M8.200 3v18M17 13.500V21M17 13.500c-2.500 0-3-2-3-4.500S15 3.500 17 3z"/>',
'🥤':'<path d="M6 7.500h12l-1.300 13.500H7.300zM5 7.500h14M12 7.500l1-4.500h3M6.600 13h10.800"/>',
'🥄':'<ellipse cx="8" cy="7.800" rx="4" ry="5" transform="rotate(-40 8 7.800)"/><path d="m11 11.500 9 9"/>',
'🚻':'<path d="M6 11h12.500c0 4-2.500 6-5.500 6.300V21H8v-4.500C6.700 15.500 6 13.500 6 11zM6 11V3.500h3.500V11"/>',
'💧':'<path d="M12 3c3.500 4.500 6 7.700 6 11a6 6 0 0 1-12 0c0-3.300 2.500-6.500 6-11z"/>',
'🧻':'<ellipse cx="9" cy="8" rx="5" ry="4.500"/><circle cx="9" cy="8" r="1.300"/><path d="M4 8v8.500C4 19 6 21 9 21h11V8M14 8h6M14 8v9.500"/>',
'🌙':'<path d="M19.500 14.500A8.300 8.300 0 0 1 9.500 4.500a8.300 8.300 0 1 0 10 10z"/>',
'🧭':'<circle cx="12" cy="12" r="9.500"/><path d="m15.800 8.200-2.200 5.400-5.400 2.200 2.200-5.400z"/>',
'🫂':'<circle cx="8.500" cy="7" r="3"/><circle cx="16" cy="8.500" r="2.500"/><path d="M2.500 20c.3-5 2.500-7.500 6-7.500 2 0 3.500.8 4.500 2.300M12 20c.2-3.700 1.700-5.500 4-5.500s4.200 1.800 4.700 5.500"/>',
'👪':'<circle cx="7.500" cy="6.500" r="2.800"/><circle cx="16.500" cy="6.500" r="2.800"/><circle cx="12" cy="14" r="2"/><path d="M2.500 18c.2-4.300 1.800-6.500 5-6.500M21.500 18c-.2-4.300-1.800-6.500-5-6.500M8.500 21c.2-2.500 1.400-3.500 3.500-3.500s3.300 1 3.500 3.500"/>',
'👄':'<path d="M2.500 12C6 7.500 8.500 6.500 12 8.500c3.500-2 6-1 9.500 3.500-3 4.700-6 6-9.500 6s-6.500-1.300-9.500-6zM2.500 12h19"/>',
'💦':'<path d="M9 4c2.800 3.600 4.800 6.200 4.800 8.800a4.800 4.800 0 0 1-9.600 0C4.200 10.200 6.200 7.600 9 4zM17.500 12c1.700 2.200 3 3.800 3 5.400a3 3 0 0 1-6 0c0-1.600 1.300-3.200 3-5.400z"/>',
'🧴':'<path d="M8 10h8v9a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM10 10V7h4v3M12 7V4h4M10.500 14h3"/>',
'👂':'<path d="M7 9a5.200 5.200 0 0 1 10.400 0c0 4-3.400 4.500-3.400 8 0 2.200-1.300 3.500-3 3.500S8 19.300 8 17.500M9.800 9.500a2.500 2.500 0 0 1 5 0c0 1.800-2 2-2 4"/>',
'▶':'<path d="M7.500 4.800v14.400L19 12z" fill="currentColor"/>','⬜':'<rect x="4" y="4" width="16" height="16" rx="4"/>'};
const ICR=new RegExp('('+Object.keys(IC).join('|')+')\\uFE0F?','gu'),icon=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
// ersetzt nur in sichtbarem Text, nie in Eingaben
const bebildern=w=>{const tw=document.createTreeWalker(w,4),l=[];while(tw.nextNode()){const n=tw.currentNode;ICR.lastIndex=0;if(ICR.test(n.data)&&!n.parentElement?.closest('textarea,option,svg'))l.push(n)}for(const n of l){const t=document.createElement('template');t.innerHTML=esc(n.data).replace(ICR,(_,k)=>icon(k));n.replaceWith(t.content)}};
const LOGO='<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path d="M10.500 4 3 8.500 5.500 15 9 13.500V28h14V13.500l3.500 1.500L29 8.500 21.500 4 16 13z" fill="currentColor"/><path d="M18.500 18.500h2.500v2.500h-2.500z" fill="var(--k)"/></svg>';

/* ---------- Sanft aktualisieren: nur das Geänderte, damit Übergänge wirklich laufen ---------- */
const ruhig=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,KURVE='cubic-bezier(.23,1,.32,1)';
const sig=n=>n.nodeType!==1?String(n.nodeType):n.nodeName+'|'+n.id+'|'+(n.dataset?['a','k','m','c','feld','wert','t','s','r','i','v','ok','rv','teller'].map(x=>n.dataset[x]??'').join('~'):'');
const kommt=(n,d=0)=>{if(n.nodeType===1&&n.animate)n.animate(ruhig()?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:220,delay:d,easing:KURVE,fill:'backwards'})};
function attr(a,b){for(const{name}of[...a.attributes])if(!b.hasAttribute(name)&&!(name==='open'))a.removeAttribute(name);for(const{name,value}of b.attributes)if(a.getAttribute(name)!==value)a.setAttribute(name,value);
 if(a.nodeName==='INPUT'&&a.type!=='file'){if(a.type==='checkbox')a.checked=b.checked;else if(a.value!==b.value)a.value=b.value}}
function gleich(a,b,neu=true){attr(a,b);if(a.nodeName==='TEXTAREA'){if(a.value!==b.value)a.value=b.value;return}
 let x=a.firstChild;for(const n of[...b.childNodes]){const s=sig(n);let y=x;while(y&&sig(y)!==s)y=y.nextSibling;if(y){while(x!==y){const z=x.nextSibling;x.remove();x=z}if(y.nodeType===1)gleich(y,n,neu);else if(y.data!==n.data)y.data=n.data;x=y.nextSibling}else{a.insertBefore(n,x);if(neu)kommt(n)}}
 while(x){const z=x.nextSibling;x.remove();x=z}if(a.nodeName==='SELECT')a.value=b.value}
// Neue Seite: im selben Ablauf bleibt der Balken stehen und wächst, der Rest erscheint neu
function seite(a,b){const g=a.querySelector(':scope>.gf'),h=b.querySelector(':scope>.gf'),p=g?.querySelector(':scope>.ba'),r=h?.querySelector(':scope>.ba');
 if(p&&r){attr(g,h);gleich(g.querySelector(':scope>.kopf'),h.querySelector(':scope>.kopf'),false);gleich(p,r,false);while(p.nextSibling)p.nextSibling.remove();while(r.nextSibling)g.append(r.nextSibling);let i=0;for(const n of g.children)if(n.compareDocumentPosition(p)&2)n.classList.contains('un')||kommt(n,Math.min(i++,3)*25)}
 else{a.replaceChildren(...b.childNodes);kommt(a.firstElementChild);let i=0;for(const n of[...a.children].slice(1,7))kommt(n,Math.min(++i,3)*25)}}
const sacht=(ms=8)=>{if(db?.vib!==false)try{navigator.vibrate?.(ms)}catch{}};
// Graues „Weiter“ angetippt: zeigt, wo noch etwas fehlt
const zeigStelle=()=>{const g=$('main .gf'),of=[...g.querySelectorAll('.ja,.ch,.sk,.ges')].find(x=>x.offsetParent&&!x.closest('.un,details')&&!x.querySelector('[aria-pressed=true]')&&x.querySelector('[aria-pressed]')),z=g.querySelector('[data-a=hautDazu]')||$('main .gf input[data-m="f.preis"]')||(of?.closest('.k')||of);if(!z)return;z.scrollIntoView({block:'center',behavior:ruhig()?'auto':'smooth'});z.animate([{boxShadow:'0 0 0 0 #0c5c4b00'},{boxShadow:'0 0 0 5px #0c5c4b66'},{boxShadow:'0 0 0 0 #0c5c4b00'}],{duration:1100,easing:'ease',delay:150})};
document.addEventListener('click',ev=>{const u=ev.target.closest?.('.gf>.un');if(u&&!ev.target.closest('button:not(:disabled)')&&u.querySelector('button:disabled'))zeigStelle()});
let tzeit;const toast=t=>{const e=$('#toast');e.innerHTML=icon('✅')+`<span>${esc(t)}</span>`;e.classList.add('da');clearTimeout(tzeit);tzeit=setTimeout(()=>e.classList.remove('da'),2400)};
document.addEventListener('click',ev=>{const b=ev.target.closest?.('button,[type=checkbox]');if(b&&!b.disabled&&(b.hasAttribute('aria-pressed')||b.type==='checkbox'))sacht()},true);

/* ---------- Ich: Person, Sprache, Schriftgröße ---------- */
const GROSS=[['1','Normal'],['1.12','Größer'],['1.25','Sehr groß']],kurz=l=>l.n.split(' ').map(x=>x[0]).join('');
S.ich=()=>`<h1>Einstellungen</h1><h2 class="ab">Wer arbeitet gerade?</h2>${LEUTE.map(l=>`<button class="k z reihe wahl" data-a="ich" data-k="${l.k}" aria-pressed="${l.k===db.ich}"><span class="ini">${esc(kurz(l))}</span><span class="f"><b>${esc(l.n)}</b><br><span class="l kl">${l.r}</span></span></button>`).join('')}
<h2 class="ab">Schriftgröße</h2><div class="ch">${GROSS.map(([k,t],i)=>`<button data-a="gross" data-k="${k}" aria-pressed="${(db.zoom||'1')===k}" style="font-size:${17+i*3}px">${t}</button>`).join('')}</div>
<h2 class="ab">Hilfssprache unter dem deutschen Text</h2><div class="ch">${[['','Aus'],['en','English'],['hr','Bosanski, hrvatski, srpski']].map(([k,t])=>`<button data-a="sprache" data-k="${k}" aria-pressed="${db.hs===k}">${t}</button>`).join('')}</div>
${PROG?'':`<h2 class="ab">Leichtes Vibrieren beim Antippen</h2><div class="ch">${[['1','An'],['','Aus']].map(([k,t])=>`<button data-a="vib" data-k="${k}" aria-pressed="${(db.vib!==false)===!!k}">${t}</button>`).join('')}</div>`}
<h2 class="ab">Mehr</h2><button class="k z reihe" data-a="${ANG().land?'geh':'meine'}" data-s="rechnung"><span class="zi">🧾</span><span class="f"><b>Meine Angaben für Rechnungen</b><br><span class="l kl">Land, Adresse, Steuer, Konto</span></span><span class="pf" aria-hidden="true"></span></button><button class="k z reihe" data-a="geh" data-s="feedback"><span class="zi">💡</span><span class="f"><b>Was fehlt dir?</b><br><span class="l kl">Sag, was besser werden soll</span></span><span class="pf" aria-hidden="true"></span></button>${PROG?'':`<p style="margin-top:26px">${B('Testdaten zurücksetzen','neustart',{},'s kl')}</p>`}`;
Object.assign(A,{ich:d=>{if(d.k!==db.ich){db.ich=d.k;ui.rZur=null}zeig()},gross:d=>{db.zoom=d.k;zeig()},vib:d=>{db.vib=!!d.k;zeig()}});
