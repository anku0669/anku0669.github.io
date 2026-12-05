#!/usr/bin/env python3
"""Install the prepared library or add Markdown with an authenticated local Git client.
No credentials are collected; Git uses your existing SSH or HTTPS authentication.
"""
import argparse, pathlib, shutil, subprocess, sys, tempfile, json
ROOT=pathlib.Path(__file__).resolve().parent
REPO='https://github.com/anku0669/anku0669.github.io.git'
def git(*args,cwd=None):
 subprocess.run(['git',*args],cwd=cwd,check=True)
def main():
 p=argparse.ArgumentParser(description=__doc__);g=p.add_mutually_exclusive_group(required=True);g.add_argument('--install',action='store_true',help='Install initial prepared 13 data files');g.add_argument('--add',nargs='+',help='Add or replace Markdown files/directories/ZIPs');p.add_argument('--repo',default=REPO,help='Use SSH URL if your Git is authenticated via SSH');args=p.parse_args()
 paths=[str(pathlib.Path(x).expanduser().resolve()) for x in (args.add or [])]
 for x in paths:
  if not pathlib.Path(x).exists():p.error('Not found: '+x)
 with tempfile.TemporaryDirectory(prefix='fieldnotes-') as temp:
  dest=pathlib.Path(temp)/'repo';git('clone','--depth','1','--branch','main',args.repo,str(dest))
  target=dest/'writeups'/'data'
  if not (dest/'writeups'/'index.html').exists():raise SystemExit('Writeups interface not found; aborting.')
  target.mkdir(parents=True,exist_ok=True)
  if args.install:
   if (target/'catalog.json').exists():raise SystemExit('A catalogue already exists. Use --add to avoid replacing previously published entries.')
   for path in (ROOT/'upload').glob('*.json'):shutil.copy2(path,target/path.name)
  else:
   subprocess.run([sys.executable,str(ROOT/'build_library.py'),'--output',str(target),'--merge',*paths],check=True)
  m=json.loads((target/'catalog.json').read_text());print(f"\nPrepared {m['total']} catalogue entries.")
  git('add','--','writeups/data/*.json',cwd=dest);git('diff','--cached','--stat',cwd=dest)
  print('\nReview the generated public edition for publication permissions, sensitive data and challenge rules. Only generated JSON files will be committed; original Markdown and ZIP are not uploaded.')
  if input('Type PUBLISH to commit and push to main: ').strip()!='PUBLISH':print('Cancelled; repository unchanged.');return
  git('commit','-m','Publish Fieldnotes writeups',cwd=dest);git('push','origin','main',cwd=dest)
  print('Pushed. Check https://github.com/anku0669/anku0669.github.io/actions for Pages deployment.')
if __name__=='__main__':main()
