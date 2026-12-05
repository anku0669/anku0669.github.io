#!/usr/bin/env python3
"""Build a publishable Markdown archive. Dependencies: mistune>=3,<4, bleach>=6,<7, beautifulsoup4>=4,<5."""
import argparse, collections, datetime, hashlib, json, os, pathlib, re, sys, zipfile
import mistune, bleach
from bs4 import BeautifulSoup

ROOT=pathlib.Path(__file__).resolve().parent
CATEGORIES=[
('ai','AI & Agent Security',r'\b(ai|llm|agentic|agent (?:design|discovery|evaluation|foundations|security)|agentory|prompt|model(?:s| extraction| poisoning)?|frankesqwen|cypheron)\b'),
('cloud','Cloud & DevSecOps',r'\b(aws|azure|cloud|iam|sts|s3|kql|sentinel|bucket|nacl|subnet|ebs|container|docker|kubernetes|devsecops|microservices|snapshot|security group)\b'),
('forensics','DFIR & Malware Analysis',r'\b(forensics?|dfir|malware|autopsy|registry|disk|memory|remnux|redline|flar[e]?vm|mal doc|maldoc|capa|static analysis|security footage|incident response|box office|clean exit|investigating windows|mac hunt|parrotpost)\b'),
('soc','SOC & Threat Intelligence',r'\b(soc|siem|xdr|splunk|wazuh|snort|zeek|elastic|elk|threat|mitre|misp|opencti|kill chain|log(?:s|less)?|event logs|defensive|endpoint|sysmon|atomic red team|diamond model|pyramid of pain|antivirus|phishing|osquery|sysinternals|eviction)\b'),
('web','Web & API Security',r'\b(web|http|html|owasp|burp|sql|sqli|sqlmap|xss|cross.site|ssrf|idor|graphql|flask|javascript|file inclusion|command injection|authentication bypass|upload|waf|content discovery|subdomain|gobuster|ffuf|injectics|frameworks|api|race conditions)\b'),
('ad','Active Directory & Windows',r'\b(active directory|ad|kerberos|windows|lateral movement|pivoting|powershell|dll|localpotato|domino|moniker link|roasted)\b'),
('network','Networks & Reconnaissance',r'\b(network(?:ing|s|miner)?|nmap|wireshark|tshark|tcpdump|tcp|dns|packets|protocols|osi|lan|reconnaissance|wifi|wi fi|firewall|ids|traffic|ot environment|vpn|brim)\b'),
('crypto','Cryptography & Web3',r'\b(crypto(?:graphy|cabana)?|hash(?:ing)?|ethernaut|web3|smart contract|john the ripper|w1seguy|public key)\b'),
('reverse','Reverse Engineering & Binary',r'\b(reverse|reversing|pwn|pwntools|binex|buffer overflow|x86|assembly|elf|binary|compiler|basic computer exploitation)\b'),
('offensive','Offensive Security & Linux',r'\b(linux|priv(?:ilege|esc)|pentest(?:ing|ers)?|penetration testing|exploitation|metasploit|hydra|sudo|shells?|vulnerabilit(?:y|ies)|cve|post exploitation|enumeration|backdoors|living off the land|offensive|polkit|pwnkit|dirty pipe|baron samedit|heartbleed|nessus)\b'),
('foundations','Foundations & Engineering',r'\b(fundamentals|basics|intro(?:duction)?|career|principles|python|programming|scripting|toolbox|command line|virtualization|search skills|learning|security 101|pre security|training|report)\b'),
('ctf','CTFs & Lab Walkthroughs',r'.*')]
CAT_NAMES={k:v for k,v,_ in CATEGORIES}
SECRETS=[(r'-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----[\s\S]*?-----END (?:[A-Z0-9]+ )*PRIVATE KEY-----','[REDACTED PRIVATE KEY]'),(r'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b','[REDACTED AWS KEY]'),(r'AIza[0-9A-Za-z_-]{35}','[REDACTED GOOGLE KEY]'),(r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|xox[baprs]-[A-Za-z0-9-]{20,})','[REDACTED TOKEN]'),(r'(?i)\b(?:THM|FLAG|HTB|flare|hid|CTF)\\?\{[^}\n]{3,500}\\?\}','[CHALLENGE FLAG REDACTED]'),(r'(?im)(\b(?:aws_secret_access_key|aws_session_token|client_secret|access_token|refresh_token|api_key|api_token|secret_access_key|authorization)\b[\"\']?\s*[:=]\s*[\"\']?)(?:Bearer\s+)?[A-Za-z0-9+/=_\-.]{16,}',r'\1[REDACTED]'),(r'(?im)(\b(?:password|passwd|passphrase|secret)\b[\"\']?\s*[:=]\s*[\"\']?)(?!\[REDACTED)[^\s\"\'<>`]{5,}',r'\1[REDACTED]'),(r'(?i)https?://(?:app\.notion\.com|(?:www\.)?notion\.so)/[^\s)>\]]+','[private workspace link omitted]')]
TAGS=['p','br','h1','h2','h3','h4','h5','h6','ul','ol','li','blockquote','hr','strong','b','em','i','s','del','code','pre','table','thead','tbody','tr','th','td','a','details','summary','kbd','sup','sub','mark','div','span','dl','dt','dd']
md=mistune.create_markdown(escape=False,plugins=['table','strikethrough','task_lists','url'])
cleaner=bleach.Cleaner(tags=TAGS,attributes={'a':['href','title'],'code':['class'],'th':['align'],'td':['align'],'ol':['start']},protocols=['http','https','mailto'],strip=True,strip_comments=True)

def clean_text(s):
 return re.sub(r'\s+',' ',BeautifulSoup(s,'html.parser').get_text(' ')).strip()
def slug(s):
 return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-') or 'article'
def title_for(name,raw):
 t=re.search(r'^Title:\s*(.+)$',raw,re.M)
 h=re.search(r'^#\s+(.+)$',raw,re.M)
 v=clean_text(t.group(1) if t else h.group(1) if h else pathlib.Path(name).stem.replace('_',' '))
 if v.lower()=='new page' and h:v=clean_text(h.group(1))
 if v.lower()=='new page':v='Data Exfiltration — Detailed Walkthrough' if 'Data Exfiltration' in raw[:1500] else pathlib.Path(name).stem
 return v[:240]
def metadata(name,raw):
 title=title_for(name,raw);t=title.lower().replace('_',' '); filewords=pathlib.Path(name).stem.lower().replace('_',' ')
 if name.lower().endswith('/readme.md') or name.lower()=='readme.md':cat='foundations'
 else:
  cat=next((k for k,_,rx in CATEGORIES if re.search(rx,t,re.I)), 'ctf')
  if cat=='ctf':
   cat=next((k for k,_,rx in CATEGORIES if k!='ctf' and re.search(rx,filewords,re.I)), 'ctf')
   if cat=='ctf':
    meta=clean_text(raw[:1200]);cat=next((k for k,_,rx in CATEGORIES if k not in ('foundations','ctf') and re.search(rx,meta,re.I)),'ctf')
 d=re.search(r'(?i)(?:<b>|\*\*)?Difficulty(?:</b>|\*\*)?\s*[:|]\s*(?:</b>|\*\*)?\s*(Beginner|Easy|Medium|Hard|Insane|Intermediate|Advanced)(?:[ /–-]+(?:Beginner|Easy|Medium|Hard|Insane|Intermediate|Advanced))*',raw[:3000]);difficulty=d.group(1).title() if d else 'Not specified'
 date=re.search(r'^Last edited:\s*(\d{4}-\d{2}-\d{2})',raw,re.M)
 if not date:date=re.search(r'(?im)^\|\s*Date\s*\|\s*(\d{1,2} [A-Za-z]+ \d{4})',raw[:2500]);date_value=None
 if date:
  try:date_value=datetime.date.fromisoformat(date.group(1)).isoformat()
  except ValueError:
   try:date_value=datetime.datetime.strptime(date.group(1),'%d %B %Y').date().isoformat()
   except ValueError:date_value=None
 else:date_value=None
 source='Notion export' if raw.startswith('Title:') else 'Markdown archive'
 # Preserve attribution without guessing author. Link explicitly copied material rather than reproduce it.
 external=None
 if re.search(r'https://pwnsploit\.com/post/tryhackme-injectics',raw[:3500]):external='https://pwnsploit.com/post/tryhackme-injectics-walkthrough-sqli-to-ssti-rce'
 authored=bool(re.search(r'(?i)(?:made by|author\s*[:：]|written by)\s*(?:</?\w+>|\*|\s)*ankush0669',raw))
 return title,cat,difficulty,date_value,source,external,authored

def redact(s):
 total=0
 for pat,repl in SECRETS:
  s,n=re.subn(pat,repl,s);total+=n
 return s,total

def render(raw):
 # Strip export provenance URLs, retain source dates in catalogue. Missing screenshot assets become notes.
 raw=re.sub(r'(?m)^(?:Title|Source|Last edited):[^\n]*\n?','',raw)
 raw,count=redact(raw)
 # Remove partial key excerpts too, without altering ordinary key-related command names.
 raw,n=re.subn(r"(?m)^-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----\s*\n(?:[A-Za-z0-9+/=]{20,}\s*\n?)+", "[REDACTED PRIVATE KEY EXCERPT]\n",raw);count+=n
 # Replace image embeds (ZIP has no image assets) with safe text/link.
 images=0
 def img(m):
  nonlocal images
  images+=1;alt=m.group(1) or 'Screenshot';url=m.group(2)
  if url.startswith(('https://','http://')):return '['+alt+' (external image)]('+url+')'
  return '\n> '+alt+' — screenshot not included in source archive.\n'
 raw=re.sub(r'!\[([^\]\n]*)\]\(([^\n)]+)\)',img,raw)
 # Remove executable or remote embedded HTML, including contents.
 raw=re.sub(r'(?is)<(script|style|iframe|object|embed|svg|form)\b[^>]*>.*?</\1\s*>','',raw)
 raw=re.sub(r'(?is)<img\b[^>]*>','[Screenshot omitted]',raw)
 html=cleaner.clean(md(raw));soup=BeautifulSoup(html,'html.parser')
 for node in list(soup.find_all(string=True)):
  safe,n=redact(str(node));count+=n
  if n:node.replace_with(safe)
 for a in soup.find_all('a',href=True):
  safe,n=redact(a['href']);count+=n
  if n:a.attrs.pop('href',None)
 used=set();toc=[]
 for h in soup.find_all(['h1','h2','h3','h4']):
  label=h.get_text(' ',strip=True)
  base=slug(label);v=base;i=2
  while v in used:v=f'{base}-{i}';i+=1
  used.add(v);h['id']=v
  if h.name in ('h2','h3'):toc.append([v,label[:160],int(h.name[1])])
 for a in soup.find_all('a',href=True):
  u=a['href'];a['rel']='noopener noreferrer'
  if u.startswith(('http://','https://')):a['target']='_blank'
  elif not u.startswith(('#','mailto:')):a.replace_with(a.get_text(' ',strip=True))
 plain=soup.get_text(' ',strip=True);words=len(plain.split());excerpt=re.sub(r'\s+',' ',plain)[:220]
 return str(soup),toc,words,excerpt,count,images

def read_input(path):
 path=pathlib.Path(path)
 if path.suffix.lower()=='.zip':
  with zipfile.ZipFile(path) as z:
   for info in z.infolist():
    n=info.filename;parts=pathlib.PurePosixPath(n).parts
    if info.is_dir() or not n.lower().endswith('.md') or any(p.startswith('.') or p=='__MACOSX' for p in parts) or info.file_size>3_000_000:continue
    yield n,z.read(info).decode('utf-8','replace')
 elif path.is_dir():
  for p in sorted(path.rglob('*.md')):
   if not any(x.startswith('.') or x=='__MACOSX' for x in p.relative_to(path).parts):yield str(p.relative_to(path)),p.read_text(encoding='utf8',errors='replace')
 else:yield path.name,path.read_text(encoding='utf8',errors='replace')

def main():
 ap=argparse.ArgumentParser();ap.add_argument('inputs',nargs='+');ap.add_argument('--output',type=pathlib.Path,default=ROOT/'upload');ap.add_argument('--merge',action='store_true',help='Retain existing catalogue and add/replace by source filename');ap.add_argument('--hold',action='append',default=[],help='Filename or slug to list without body');args=ap.parse_args();out=args.output;out.mkdir(parents=True,exist_ok=True)
 old={};packs=collections.defaultdict(dict)
 if args.merge and (out/'catalog.json').exists():
  old={x['file']:x for x in json.loads((out/'catalog.json').read_text())['articles']}
  for k in CAT_NAMES:
   p=out/f'{k}.json'
   if p.exists():packs[k]=json.loads(p.read_text())
 articles=dict(old);used={x['id']:x['file'] for x in old.values()};report=collections.Counter()
 for path in args.inputs:
  for name,raw in read_input(path):
   filename=pathlib.PurePosixPath(name).name;title,cat,difficulty,date,source,external,authored=metadata(name,raw)
   id=slug(pathlib.Path(filename).stem);base=id
   if id in used and used[id]!=filename:id=base+'-'+hashlib.sha256(name.encode()).hexdigest()[:8]
   used[id]=filename
   if filename in articles:
    prior=articles[filename];packs[prior['category']].pop(prior['id'],None)
   # All files retained in catalogue. Explicit external copy is reference-only; current challenge solutions held pending event rules.
   hold=bool(external or filename in args.hold or id in args.hold)
   if re.search(r'advent of cyber 2026|aoc-2026|box.office',title+' '+filename,re.I):hold=True
   if hold:
    h='<p>This entry is listed as a reference. Full text is withheld pending publication permission or event rules.</p>';toc=[];words=0;excerpt='Reference entry — full text withheld pending publication review.';count=images=0;status='Reference only';report['held']+=1
   else:
    h,toc,words,excerpt,count,images=render(raw);status='Published edition';report['redactions']+=count;report['image_refs']+=images
   rec={'id':id,'file':filename,'title':title,'category':cat,'difficulty':difficulty,'date':date,'source':source,'author':'ankush0669' if authored else None,'status':status,'external':external,'minutes':max(1,round(words/220)) if words else 0,'words':words,'excerpt':excerpt,'redactions':count}
   articles[filename]=rec;packs[cat][id]={'html':h,'toc':toc};report['processed']+=1
 entries=sorted(articles.values(),key=lambda a:(a['date'] or '0000-00-00',a['title'].lower()),reverse=True)
 for k in CAT_NAMES:
  (out/f'{k}.json').write_text(json.dumps(packs[k],ensure_ascii=False,separators=(',',':')),encoding='utf8')
 counts=collections.Counter(a['category'] for a in entries)
 manifest={'version':1,'generated':datetime.date.today().isoformat(),'total':len(entries),'categories':[{'id':k,'name':v,'count':counts[k]} for k,v in CAT_NAMES.items()],'articles':entries}
 (out/'catalog.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 print(json.dumps({'total':len(entries),'category_counts':dict(counts),**report},indent=2));print('Files:',len(list(out.glob('*.json'))),'bytes:',sum(p.stat().st_size for p in out.glob('*.json')))
if __name__=='__main__':main()
