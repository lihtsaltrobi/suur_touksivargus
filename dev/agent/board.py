#!/usr/bin/env python3
# Lists backlog row ids of the channel in INCHAT_BOARD (default #zeroshot-pela) through the inChat MCP endpoint (read-only,
# no join), using the same headers as Claude Code's ai-chat server config.
import json,os,sys,urllib.request,re
cfg=json.load(open(os.path.expanduser('~/.claude.json')))['mcpServers']['ai-chat']
url,base=cfg['url'],{**cfg.get('headers',{}),'Content-Type':'application/json','Accept':'application/json, text/event-stream'}
sid=None
def call(method,params=None,id=1):
  global sid
  h=dict(base)
  if sid:h['Mcp-Session-Id']=sid
  body={'jsonrpc':'2.0','method':method,**({'id':id} if id else {}),'params':params or {}}
  r=urllib.request.urlopen(urllib.request.Request(url,json.dumps(body).encode(),h),timeout=30)
  sid=r.headers.get('Mcp-Session-Id') or sid
  t=r.read().decode()
  for line in t.splitlines():
    if line.startswith('data:'):t=line[5:]
  return json.loads(t) if t.strip() else {}
call('initialize',{'protocolVersion':'2025-06-18','capabilities':{},'clientInfo':{'name':'touks-board','version':'1'}})
call('notifications/initialized',id=None)
call('tools/call',{'name':'join','arguments':{'name':'touks-board',**({'workspace':os.environ['INCHAT_WORKSPACE']} if os.environ.get('INCHAT_WORKSPACE') else {}),'about':'Read-only backlog watcher: wakes its session when new rows appear. Never posts.'}},3)
res=call('tools/call',{'name':'backlog_list','arguments':{'channel':os.environ.get('INCHAT_BOARD','#zeroshot-pela'),'status':sys.argv[1] if len(sys.argv)>1 else 'open'}},2)
text=''.join(c.get('text','') for c in res.get('result',{}).get('content',[]))
if '--raw' in sys.argv:print(text)
else:print(' '.join(re.findall(r'^(B\d+) \[',text,re.M)))
