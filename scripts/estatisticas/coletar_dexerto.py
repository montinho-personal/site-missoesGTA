import re,json,time,subprocess,sys
base='https://www.dexerto.com'
out={}
dirp='/tmp/claude-0/stats/'
for kind in ['weapons','vehicles']:
    urls=[u for u in open(dirp+kind+'_urls.txt').read().split() if u.count('/')>=6]
    res=[]
    for u in urls:
        try:
            t=subprocess.run(['curl','-s','-A','Mozilla/5.0','--max-time','30',base+u],capture_output=True,text=True,errors='ignore').stdout
            chunks=re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)</script>',t,re.S)
            s=''.join(json.loads('"'+c+'"') for c in chunks)
            tit=re.search(r'<title>(.*?)</title>',t,re.S)
            st=re.search(r'"blockType":"statsTable".*?"rows":(\[.*?\])\}',s)
            stats={r['label']:r['value'] for r in json.loads(st.group(1))} if st else {}
            specs={}
            for m in re.finditer(r'"fieldName":"([^"]+)","label":"([^"]+)".*?\},"value":("(?:[^"\\]|\\.)*"|[-\d.]+|null)',s):
                specs.setdefault(m.group(2),json.loads(m.group(3)))
            res.append({'url':u,'title':tit.group(1) if tit else '','stats':stats,'specs':specs})
        except Exception as e:
            res.append({'url':u,'erro':str(e)})
        time.sleep(1.0)
    json.dump(res,open(dirp+'dex_'+kind+'.json','w'),ensure_ascii=False,indent=0)
    print(kind,len(res),sum(1 for r in res if r.get('stats')),flush=True)
