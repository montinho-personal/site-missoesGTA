import re,json,time,subprocess,html
d='/tmp/claude-0/stats/'
def get(u):
    r=subprocess.run(['curl','-s','-A','Mozilla/5.0','--max-time','30','-w','\n%{http_code}',u],capture_output=True,text=True,errors='ignore').stdout
    body,_,code=r.rpartition('\n'); return code,body
def parse(t):
    txt=html.unescape(re.sub(r'<[^>]+>','|',re.sub(r'<(script|style).*?</\1>','',t,flags=re.S)))
    txt=re.sub(r'\|[ |]*','|',re.sub(r'\s+',' ',txt))
    i=txt.find('GTA 6 Statistics'); seg=txt[i:i+6000] if i>=0 else ''
    j=seg.find('Compare To'); 
    stats={}
    for lab in ['Speed','Acceleration','Asphalt Handling','Off-Road Handling','Strength','Damage','Accuracy','Handling','Range','Overall']:
        m=re.search(r'\|'+re.escape(lab)+r'\|([\d.]+)\|',seg)
        if m: stats[lab]=float(m.group(1))
    h1=re.search(r'<h1[^>]*>(.*?)</h1>',t,re.S)
    info=txt[max(0,i-1500):i] if i>=0 else ''
    return {'h1':html.unescape(re.sub(r'<[^>]+>','',h1.group(1))).strip() if h1 else '','stats':stats,'info':info[-1500:]}
res={'vehicles':[],'weapons':[]}
for s,name in json.load(open(d+'gb_veh_slugs.json')):
    code,b=get('https://www.gtabase.com/gta-6/vehicles/'+s)
    r={'slug':s,'nome':html.unescape(name),'code':code}
    if code=='200': r.update(parse(b))
    res['vehicles'].append(r); time.sleep(0.8)
json.dump(res,open(d+'gb.json','w'),ensure_ascii=False)
for u in json.load(open(d+'gb_weap_urls.json')):
    code,b=get('https://www.gtabase.com'+u)
    r={'url':u,'code':code}
    if code=='200': r.update(parse(b))
    res['weapons'].append(r); time.sleep(0.8)
json.dump(res,open(d+'gb.json','w'),ensure_ascii=False)
print('fim',flush=True)
