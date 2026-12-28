// B2140: the words of a JavaScript file without its comments: every string, template piece and regular expression with its
// line. A small reader, enough for this code (no build step, no parser here); used by dev/pad-keys-rules.mjs.
// Also the names that are keys of an object ({ArrowUp:-1}), as kind 'name'.
const before=/(?:^|[([{=,;:?!&|+\-*%~^<>]|\b(?:return|typeof|case|of|in|do|else|void|delete|await|yield))\s*$/
export function words(src){
  const out=[],stack=[];let i=0,line=1,code=''
  const add=(kind,text,at)=>out.push({kind,text,line:at})
  function template(){
    let text='',at=line
    while(i<src.length){
      const c=src[i]
      if(c==='\\'){text+=src[i+1]==='n'?'\n':src[i+1]||'';if(src[i+1]==='\n')line++;i+=2;continue}
      if(c==='`'){i++;add('text',text,at);code='x';return}
      if(c==='$'&&src[i+1]==='{'){add('text',text,at);i+=2;stack.push(0);code='(';return}
      if(c==='\n')line++
      text+=c;i++
    }
  }
  while(i<src.length){
    const c=src[i],d=src[i+1]
    if(c==='\n'){line++;i++;code+=' ';continue}
    if(c==='/'&&d==='/'){while(i<src.length&&src[i]!=='\n')i++;continue}
    if(c==='/'&&d==='*'){while(i<src.length&&!(src[i]==='*'&&src[i+1]==='/')){if(src[i]==='\n')line++;i++}i+=2;continue}
    if(c==="'"||c==='"'){
      const at=line;let text='';i++
      while(i<src.length&&src[i]!==c){if(src[i]==='\\'){text+=src[i+1]==='n'?'\n':src[i+1];i+=2}else text+=src[i++]}
      i++;add('text',text,at);code='x';continue
    }
    if(c==='`'){i++;template();continue}
    if(c==='/'&&before.test(code.slice(-24))){
      let text='',set=false;i++
      while(i<src.length&&(src[i]!=='/'||set)&&src[i]!=='\n'){if(src[i]==='\\'){text+=src[i]+src[i+1];i+=2;continue}if(src[i]==='[')set=true;if(src[i]===']')set=false;text+=src[i++]}
      i++;add('regex',text,line);code='x';continue
    }
    if(c==='{'&&stack.length)stack[stack.length-1]++
    if(c==='}'&&stack.length){if(!stack.at(-1)){stack.pop();i++;template();continue}stack[stack.length-1]--}
    if(/[A-Za-z_$]/.test(c)&&!/[\w$.]/.test(code.at(-1)||'')){
      let word='';while(i<src.length&&/[\w$]/.test(src[i]))word+=src[i++]
      if(src[i]===':'&&/[{,]\s*$/.test(code))add('name',word,line)
      code=(code+word).slice(-40);continue
    }
    code=(code+c).slice(-40);i++
  }
  return out
}
