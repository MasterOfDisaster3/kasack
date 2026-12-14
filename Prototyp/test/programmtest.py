"""Startet das echte Programm mehrmals mit einem Prüfskript: einrichten, hart abwürgen, wieder öffnen, sichern, zurückholen, Schaden.
Aufruf: python3 programmtest.py <Pfad zum Programm, gebaut mit --features pruefung>"""
import os,pathlib,re,subprocess,sys,tempfile,time
prog=sys.argv[1];hier=pathlib.Path(__file__).parent;o=pathlib.Path(tempfile.mkdtemp(prefix='kasack pruef '))
js=(hier/'programmtest.js').read_text(encoding='utf-8');erg=o/'ergebnis.txt';fehl=0;ns=''
def lauf(n,hart=False,zeit=120):
    global ns,fehl
    if erg.exists():erg.unlink()
    (o/'skript.js').write_bytes(f'window.__PHASE={n};window.__NS={ns!r};\n'.encode()+js.encode('utf-8'))
    p=subprocess.Popen([prog],env={**os.environ,'KASACK_PRUEF_ORDNER':str(o),'KASACK_PRUEF_SKRIPT':str(o/'skript.js')})
    t=time.time()
    while not erg.exists() and time.time()-t<zeit and p.poll() is None:time.sleep(.1)
    time.sleep(.5);r=erg.read_text(encoding='utf-8') if erg.exists() else 'FEHL keine Antwort'
    if hart:p.kill()
    else:
        try:p.wait(30)
        except subprocess.TimeoutExpired:r+='\nFEHL Programm schließt nicht';p.kill()
    p.wait();m=re.search(r'^NS (\S+)',r,re.M);ns=m[1] if m else ns
    z=[x for x in r.split('\n') if x and not x.startswith('NS ')];f=[x for x in z if not x.startswith(('OK','ZEIT'))];fehl+=len(f)
    print(f'Phase {n}: {sum(x.startswith("OK") for x in z)} in Ordnung, {len(f)} Fehler');print('\n'.join(x for x in z if not x.startswith('OK')))
lauf(1,hart=True)
if fehl:sys.exit('Abbruch nach Phase 1')
lauf(2);lauf(3)
akt=pathlib.Path((o/'zuletzt.txt').read_text(encoding='utf-8'));b=bytearray(akt.read_bytes());b[len(b)//2]^=255;akt.write_bytes(b);lauf(4)
if akt.read_bytes()!=bytes(b):print('FEHL beschädigte Datei wurde verändert');fehl+=1
for d in sorted(o.rglob('*')):
    if d.is_file() and d.suffix=='.kasack':
        x=d.read_bytes();print(d.relative_to(o),len(x)//1024,'KB')
        for wort in ['Erna','Penicillin','Prüfer','Ulcus']:
            if wort.encode() in x:print('FEHL Klartext',wort,d.name);fehl+=1
    elif 'wird-geschrieben' in d.name or d.name.endswith('-journal'):print('FEHL Rest',d.name);fehl+=1
print('GESAMT',fehl,'Fehler');sys.exit(1 if fehl else 0)
