#!/usr/bin/env node
// B1985: which names does the code use that nobody declared? police-play.js used policy without importing it, and for a
// day every quiet theft threw; Node and the browser only find out when the line runs. This reads every file of public/,
// server/, dev/ and tools/ without running it and tells
//   - a name that is not declared, not imported and not a known global of where the file runs (page, worker, Node);
//   - an imported name, also from await import() or as R.name of import * as R, that its file does not export;
//   - an import of a file that is not there, and a value given to a const or to an imported name.
// A file that cannot be parsed is a finding too. `node dev/names.mjs` lists them; `npm test` fails on any (tests/names.test.mjs).
//
// What a function given to page.evaluate() and its like sees is the page, not the script around it: it is looked through as
// a page of its own. Not seen: code in strings, imports whose path is put together while running, and names on window.
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {dirname,join,relative,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parse} from './vendor/acorn/acorn.mjs'
import {language,page,worker,worklet,node,inPage,workers,worklets,pages,mixed,packages} from './names-known.mjs'

const kinds=/\.(m|c)?js$/
export function files(root,dirs=['public','server','dev','tools']){
  const out=existsSync(join(root,'server.mjs'))?[join(root,'server.mjs')]:[]
  for(const d of dirs)if(existsSync(join(root,d)))for(const f of readdirSync(join(root,d),{recursive:true}))if(kinds.test(f))out.push(join(root,d,f))
  return out.sort()
}

const isFn=n=>n.type==='FunctionDeclaration'||n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression'
const each=(n,fn)=>{for(const k in n){const v=n[k];if(v&&typeof v==='object')if(Array.isArray(v)){for(const x of v)if(x?.type)fn(x)}else if(v.type)fn(v)}}
// The names a pattern binds.
function bound(p,add){
  if(!p)return
  if(p.type==='Identifier')add(p.name)
  else if(p.type==='ObjectPattern')for(const q of p.properties)bound(q.type==='RestElement'?q.argument:q.value,add)
  else if(p.type==='ArrayPattern')for(const q of p.elements)bound(q,add)
  else if(p.type==='AssignmentPattern')bound(p.left,add)
  else if(p.type==='RestElement')bound(p.argument,add)
}
const literal=n=>n?.type==='Literal'&&typeof n.value==='string'?n.value:n?.type==='TemplateLiteral'&&!n.expressions.length?n.quasis[0].value.cooked:null

// The functions of a script that run in the page: given to evaluate() at once, by name, or to a helper of this file that
// hands them on (const ev=(page,fn)=>page.evaluate(fn)).
function sent(ast){
  const named=new Map(),calls=[],at=new Set(),handed=new Map()
  const see=(n,fns)=>{
    const name=n.type==='VariableDeclarator'&&n.id.type==='Identifier'?n.id.name:n.type==='FunctionDeclaration'?n.id?.name:n.type==='Property'&&!n.computed?n.key.name:null
    const fn=n.type==='FunctionDeclaration'?n:n.init||n.value;if(name&&fn&&isFn(fn)){fn.called=name;named.set(name,[...named.get(name)||[],fn])}
    if(n.type==='CallExpression')calls.push([n,fns])
    each(n,c=>see(c,isFn(n)?[n,...fns]:fns))
  };see(ast,[])
  const mark=(a,fns)=>{
    if(!a)return false
    if(isFn(a)){const was=at.has(a);at.add(a);return !was}
    if(a.type!=='Identifier')return false
    for(const f of fns){
      const i=f.params.findIndex(p=>p.type==='Identifier'&&p.name===a.name||p.type==='AssignmentPattern'&&p.left.name===a.name);if(i<0)continue
      if(!f.called)return false
      const k=handed.get(f.called)||new Set(),was=k.has(i);handed.set(f.called,k.add(i));return !was
    }
    let more=false;for(const f of named.get(a.name)||[]){if(!at.has(f))more=true;at.add(f)}return more
  }
  for(let again=true;again;){again=false;for(const [n,fns] of calls){
    const m=n.callee.type==='MemberExpression'&&!n.callee.computed?n.callee.property.name:n.callee.name
    if(n.callee.type==='MemberExpression'&&inPage.has(m)){if(mark(n.arguments[0],fns))again=true}
    else for(const i of handed.get(m)||[])if(mark(n.arguments[i],fns))again=true
  }}
  return at
}

// check(root,{only,read}): only these files (and what their imports lead to), read(file) may give another text for one: the
// test puts old mistakes in. → {files, found:[{file,line,text}]}
export async function check(root,{dirs,only,read=f=>readFileSync(f,'utf8')}={}){
  const list=only?.map(f=>join(root,f))||files(root,dirs),found=[],trees=new Map(),tables=new Map(),own=f=>relative(root,f).replaceAll('\\','/')
  const say=(file,n,text)=>found.push({file:own(file),line:n?.loc?.start.line||n?.line||1,text})
  const common=new Map()
  // CommonJS or a module, by the nearest package.json, as Node decides.
  const isCommon=f=>{
    if(f.endsWith('.cjs'))return true
    if(f.endsWith('.mjs'))return false
    const d=dirname(f);if(common.has(d))return common.get(d)
    let q=d,r=false
    while(true){const p=join(q,'package.json');if(existsSync(p)){r=JSON.parse(readFileSync(p,'utf8')).type!=='module';break}if(q===root||dirname(q)===q)break;q=dirname(q)}
    common.set(d,r);return r
  }
  const tree=f=>{
    if(!trees.has(f)){
      let t=null
      try{t=parse(read(f),{ecmaVersion:'latest',sourceType:isCommon(f)?'commonjs':'module',locations:true,allowHashBang:true})}
      catch(e){say(f,e.loc,'cannot be parsed: '+e.message)}
      trees.set(f,t)
    }
    return trees.get(f)
  }
  // Where an import leads: a file, a table of names (a module of Node) or null for a package that is not in the repo.
  const inPublic=join(root,'public')
  async function target(from,spec,onPage,n){
    const clean=spec.replace(/[?#].*/,'')
    if(clean.startsWith('node:'))try{return {names:new Set(Object.keys(await import(clean)))}}catch{say(from,n,"no such module '"+spec+"'");return null}
    let f
    if(clean.startsWith('.')){f=resolve(onPage?inPublic:dirname(from),clean);if((pages.has(own(from))||mixed.has(own(from)))&&!existsSync(f))f=resolve(inPublic,clean);if(pages.has('dev/'+clean.slice(2))&&!existsSync(f))f=join(root,'dev',clean)}
    else if(clean.startsWith('/__trailer/__V__-')){f=join(root,'dev',clean.replace('/__trailer/__V__-film','trailer-shots').replace('/__trailer/__V__-ink','cover-ink').replace('/__trailer/__V__','trailer'));if(!existsSync(f))f=f.replace(/js$/,'mjs') // dev/trailer.mjs serves them so
      if(own(from).startsWith('dev/film/')){const part=clean.slice(17),g=join(root,'dev/film',part==='data.js'?'ptk/01.js':part==='scenes.js'?'ptk/01-kaadrid.js':part);if(existsSync(g))f=g}} // B1999: and those of the film (dev/film/serve.mjs)
    else if(clean.startsWith('/'))f=join(inPublic,clean)
    else{if(!packages.has(clean)&&!packages.has(own(from)+'>'+clean))say(from,n,"no such package '"+spec+"'");return null}
    if(!existsSync(f)){say(from,n,"no such file '"+spec+"'");return null}
    return kinds.test(f)&&!isCommon(f)?{file:f}:null
  }
  const specs=n=>n.type==='ImportDeclaration'||n.type==='ExportAllDeclaration'||n.type==='ExportNamedDeclaration'&&n.source
  // What a file exports: name → {file,ns}: ns is the file whose names stand behind it (import * as T, exported as T).
  async function exportsOf(f){
    if(tables.has(f))return tables.get(f)
    const t=new Map();tables.set(f,t)
    const ast=tree(f);if(!ast){t.broken=true;return t}
    const spaces=new Map(),given=new Map()
    for(const n of ast.body)if(n.type==='ImportDeclaration')for(const s of n.specifiers){
      if(s.type==='ImportNamespaceSpecifier')spaces.set(s.local.name,n.source)
      else if(s.type==='ImportSpecifier')given.set(s.local.name,[n.source,s.imported.name??s.imported.value])
    }
    const behind=async name=>{
      if(spaces.has(name))return (await target(f,spaces.get(name).value,false,spaces.get(name)))?.file
      if(given.has(name)){const [src,was]=given.get(name),to=(await target(f,src.value,false,src))?.file;return to&&(await exportsOf(to)).get(was)?.ns}
    }
    for(const n of ast.body){
      if(n.type==='ExportDefaultDeclaration')t.set('default',{})
      else if(n.type==='ExportNamedDeclaration'){
        if(n.declaration){if(n.declaration.id)t.set(n.declaration.id.name,{});else for(const d of n.declaration.declarations)bound(d.id,x=>t.set(x,{}))}
        const to=n.source&&(await target(f,n.source.value,false,n))?.file
        for(const s of n.specifiers){const was=s.local.name??s.local.value,name=s.exported.name??s.exported.value;t.set(name,{ns:n.source?to&&(await exportsOf(to)).get(was)?.ns:await behind(was)})}
      }else if(n.type==='ExportAllDeclaration'){
        const to=(await target(f,n.source.value,false,n))?.file
        if(n.exported)t.set(n.exported.name??n.exported.value,{ns:to})
        else if(to){const more=await exportsOf(to);if(more.broken)t.broken=true;for(const [k,v] of more)if(k!=='default'&&!t.has(k))t.set(k,v)}
        else t.broken=true
      }
    }
    return t
  }
  // names put on window anywhere: helpers a script leaves in the page for its later calls.
  const left=new Set(),leftInPublic=new Set()
  for(const f of list){
    const ast=tree(f);if(!ast)continue
    const pub=f.startsWith(inPublic),see=n=>{
      const to=n.type==='AssignmentExpression'?n.left:null
      if(to?.type==='MemberExpression'&&!to.computed&&to.object.type==='Identifier'&&(to.object.name==='window'||to.object.name==='globalThis')){left.add(to.property.name);if(pub)leftInPublic.add(to.property.name)}
      else if(!pub&&to?.type==='Identifier'&&to.name.startsWith('__'))left.add(to.name) // a function in evaluate() is not strict
      each(n,see)
    };see(ast)
  }

  // What a worker imports runs in the worker as well, and must do without the page's names.
  const inWorker=new Set(),todo=[...workers].map(f=>join(root,f)).filter(existsSync)
  for(let f;f=todo.pop();){
    if(inWorker.has(f))continue
    inWorker.add(f);for(const n of tree(f)?.body||[])if(specs(n)){const to=(await target(f,n.source.value,false,n))?.file;if(to)todo.push(to)}
  }

  for(const f of list){
    const ast=tree(f);if(!ast)continue
    const rel=own(f),pub=rel.startsWith('public/')||pages.has(rel),jobs=[]
    // B1982: a library the worker shares with the page (three.js's core: vectors, colours) has a page's names in what only a page
    // calls; what of it our own code may use there is seen when the worker runs (tests/house-job.test.mjs).
    const base=worklets.has(rel)?worklet:inWorker.has(f)&&!rel.startsWith('public/vendor/')?worker:pub||pages.has(rel)?page:node
    const both=mixed.has(rel)||pages.has(rel)
    const known=(name,onPage)=>language.has(name)||(onPage||both?page.has(name)||left.has(name)||both&&base.has(name):base.has(name)||pub&&leftInPublic.has(name)||isCommon(f)&&/^(require|module|exports|__dirname|__filename)$/.test(name))
    const told=new Set(),away=pub||base===node&&rel.startsWith('server')?new Set():sent(ast)
    const open=(up,o={})=>({names:new Map(),up,page:up?.page,edge:false,...o})
    const find=(s,name)=>{for(;s;s=s.up){const b=s.names.get(name);if(b)return b;if(s.edge)return null}return null}
    // var and function of a whole function; let, const, class and function of one block.
    const vars=(n,s)=>{if(!n||isFn(n)||n.type==='StaticBlock')return;if(n.type==='VariableDeclaration'&&n.kind==='var')for(const d of n.declarations)bound(d.id,x=>s.names.has(x)||s.names.set(x,{kind:'var'}));if(n.type!=='ClassBody')each(n,c=>vars(c,s))}
    const block=(body,s)=>{for(let n of body){
      if(n.type==='ExportNamedDeclaration'||n.type==='ExportDefaultDeclaration')n=n.declaration||n
      if(n.type==='VariableDeclaration'&&n.kind!=='var')for(const d of n.declarations)bound(d.id,x=>s.names.set(x,{kind:n.kind}))
      else if((n.type==='FunctionDeclaration'||n.type==='ClassDeclaration')&&n.id)s.names.set(n.id.name,{kind:'function'})
    }}
    const top=open(null)
    for(const n of ast.body)if(n.type==='ImportDeclaration')for(const s of n.specifiers)top.names.set(s.local.name,{kind:'import',src:n.source.value,name:s.type==='ImportNamespaceSpecifier'?'*':s.type==='ImportDefaultSpecifier'?'default':s.imported.name??s.imported.value})
    vars(ast,top);block(ast.body,top)
    // Names asked of a module: checked after the walk, for a table may need other files.
    const ask=(space,name,n)=>jobs.push([space,name,n])
    const opened=n=>n?.type==='AwaitExpression'&&n.argument.type==='ImportExpression'?n.argument:n?.type==='ImportExpression'?n:null
    // const R=await import('./x.js'), const {a}=await import('./x.js')
    function take(p,call,s,onPage){
      const spec=literal(call.source);if(!spec)return
      const space={spec,onPage}
      if(p.type==='Identifier'){const b=find(s,p.name);if(b&&!b.space)b.space=space}
      else if(p.type==='ObjectPattern')for(const q of p.properties)if(q.type==='Property'&&!q.computed&&q.value.type!=='AssignmentPattern')ask(space,q.key.name??q.key.value,q)
    }
    const use=(n,s)=>{
      const b=find(s,n.name)
      if(b||n.name==='arguments'||known(n.name,s.page))return
      const key=n.name+(s.page?' page':'');if(told.has(key))return;told.add(key)
      say(f,n,n.name+(s.page?' is used in the page, where it does not exist':' is not declared, not imported and no known global'))
    }
    const set=(p,s)=>bound(p,x=>{const b=find(s,x);if(b&&(b.kind==='const'||b.kind==='import'))say(f,p,x+' is '+(b.kind==='const'?'a const':'imported')+' and gets a new value')})
    function fnBody(n,s,first){
      const edge=away.has(n),q=open(s,{edge,page:edge||s.page})
      if(n.type==='FunctionExpression'&&n.id)q.names.set(n.id.name,{kind:'function'})
      for(const p of n.params)bound(p,x=>q.names.set(x,{kind:'param'}))
      if(first&&n.params[0])take(n.params[0],first,q,s.page)
      vars(n.body,q)
      for(const p of n.params)walk(p,q)
      if(n.body.type==='BlockStatement'){const r=open(q);block(n.body.body,r);for(const c of n.body.body)walk(c,r)}else walk(n.body,q)
    }
    // typeof X!=='undefined' && X: what the test on the left asked for is there on the right.
    const guarded=(test,s)=>{
      const q=open(s),see=n=>{
        if(n.type==='BinaryExpression'&&/^!==?$/.test(n.operator)&&n.left.type==='UnaryExpression'&&n.left.operator==='typeof'&&n.left.argument.type==='Identifier'&&n.right.value==='undefined'&&!find(s,n.left.argument.name))q.names.set(n.left.argument.name,{kind:'guarded'})
        if(n.type==='LogicalExpression'&&n.operator==='&&'){see(n.left);see(n.right)}
      };see(test);return q.names.size?q:s
    }
    function walk(n,s){
      switch(n.type){
        case 'Identifier':return use(n,s)
        case 'ImportDeclaration':case 'ExportAllDeclaration':case 'BreakStatement':case 'ContinueStatement':case 'MetaProperty':return
        case 'ExportNamedDeclaration':if(n.declaration)walk(n.declaration,s);return
        case 'LabeledStatement':return walk(n.body,s)
        case 'UnaryExpression':if(n.operator==='typeof'&&n.argument.type==='Identifier')return;return walk(n.argument,s)
        case 'LogicalExpression':walk(n.left,s);walk(n.right,n.operator==='&&'?guarded(n.left,s):s);return
        case 'ConditionalExpression':case 'IfStatement':walk(n.test,s);walk(n.consequent,guarded(n.test,s));if(n.alternate)walk(n.alternate,s);return
        case 'MemberExpression':{
          const call=opened(n.object),spec=call&&n.object.type==='AwaitExpression'&&literal(call.source)
          if(!n.computed){
            if(spec)ask({spec,onPage:s.page},n.property.name,n)
            else if(n.object.type==='Identifier'){const b=find(s,n.object.name);if(b?.space||b?.kind==='import')jobs.push([b,n.property.name,n,true])}
          }
          walk(n.object,s);if(n.computed)walk(n.property,s);return
        }
        case 'Property':case 'MethodDefinition':case 'PropertyDefinition':if(n.computed)walk(n.key,s);if(n.value)walk(n.value,s);return
        case 'FunctionDeclaration':case 'FunctionExpression':case 'ArrowFunctionExpression':fnBody(n,s);return
        case 'ClassDeclaration':case 'ClassExpression':{const q=open(s);if(n.id)q.names.set(n.id.name,{kind:'function'});if(n.superClass)walk(n.superClass,q);for(const m of n.body.body)walk(m,q);return}
        case 'StaticBlock':case 'BlockStatement':{const q=open(s);if(n.type==='StaticBlock')each(n,c=>vars(c,q));block(n.body,q);for(const c of n.body)walk(c,q);return}
        case 'SwitchStatement':{walk(n.discriminant,s);const q=open(s);for(const c of n.cases)block(c.consequent,q);for(const c of n.cases)walk(c,q);return}
        case 'ForStatement':case 'ForInStatement':case 'ForOfStatement':{
          const q=open(s),head=n.init||n.left;if(head?.type==='VariableDeclaration')block([head],q);else if(n.left)set(n.left,q)
          each(n,c=>walk(c,q));return}
        case 'CatchClause':{const q=open(s);bound(n.param,x=>q.names.set(x,{kind:'param'}));if(n.param)walk(n.param,q);walk(n.body,q);return}
        case 'VariableDeclarator':{
          if(n.init?.type==='AwaitExpression'){
            const call=opened(n.init),all=n.init.argument
            if(call)take(n.id,call,s,s.page)
            else if(n.id.type==='ArrayPattern'&&all.type==='CallExpression'&&all.callee.type==='MemberExpression'&&all.callee.object.name==='Promise'&&all.arguments[0]?.type==='ArrayExpression')
              n.id.elements.forEach((p,i)=>{const c=all.arguments[0].elements[i];if(p&&c?.type==='ImportExpression')take(p,c,s,s.page)})
          }
          walk(n.id,s);if(n.init)walk(n.init,s);return
        }
        case 'AssignmentExpression':set(n.left,s);walk(n.left,s);walk(n.right,s);return
        case 'UpdateExpression':if(n.argument.type==='Identifier')set(n.argument,s);walk(n.argument,s);return
        case 'ImportExpression':{const spec=literal(n.source);if(spec)ask({spec,onPage:s.page},null,n);walk(n.source,s);return}
        case 'CallExpression':{
          const m=n.callee.type==='MemberExpression'&&!n.callee.computed&&n.callee.property.name
          walk(n.callee,s)
          n.arguments.forEach((a,i)=>{
            // import('./x.js').then(m=>m.a) and .then(({a})=>…)
            if(isFn(a))fnBody(a,s,i===0&&m==='then'&&n.callee.object.type==='ImportExpression'&&n.callee.object);else walk(a,s)
          });return
        }
      }
      each(n,c=>walk(c,s))
    }
    for(const n of ast.body)walk(n,top)
    // The imports at the top, then what was asked on the way.
    for(const n of ast.body)if(specs(n)){
      const to=await target(f,n.source.value,false,n);if(!to)continue
      const t=to.names||await exportsOf(to.file);if(t.broken)continue
      for(const s of n.specifiers||[]){const was=s.type==='ImportDefaultSpecifier'?'default':n.type==='ImportDeclaration'?s.imported&&(s.imported.name??s.imported.value):s.local.name??s.local.value;if(was&&!t.has(was))say(f,s,"'"+n.source.value+"' does not export "+was)}
    }
    for(const [b,name,n,ref] of jobs){
      let file=null,names=null,spec=b.spec||b.space?.spec||b.src
      if(!ref||b.space){const q=b.space||b,to=await target(f,q.spec,q.onPage,n);if(!to)continue;file=to.file;names=to.names}
      else{const to=await target(f,b.src,false,n);if(!to)continue;if(b.name==='*'){file=to.file;names=to.names}else file=to.file&&(await exportsOf(to.file)).get(b.name)?.ns}
      if(name===null||!file&&!names)continue
      const t=names||await exportsOf(file)
      if(!t.broken&&!t.has(name))say(f,n,"'"+(ref&&b.name&&b.name!=='*'?own(file):spec)+"' does not export "+name)
    }
  }
  const once=new Map();for(const q of found)once.set(q.file+':'+q.line+q.text,q)
  return {files:list.length,found:[...once.values()].sort((a,b)=>a.file<b.file?-1:a.file>b.file?1:a.line-b.line)}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const from=performance.now(),{files:n,found}=await check(fileURLToPath(new URL('..',import.meta.url)).replace(/[\\/]$/,''))
  for(const q of found)console.log(q.file+':'+q.line+'  '+q.text)
  console.log(found.length?found.length+' found':'KORRAS',' ',n,'files',Math.round(performance.now()-from),'ms')
  process.exitCode=found.length?1:0
}
