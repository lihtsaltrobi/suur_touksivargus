// B1982: the shoppers at the doors, the runners of the Christmas panic and the people round the campaign bus are made in steps: a group
// joins the city only when all of it is there, and what was begun for somebody who has left goes again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=f=>readFileSync(new URL('../public/'+f+'.js',import.meta.url),'utf8')

test('none of them builds a whole figure in one picture',()=>{
  for(const f of ['shoppers','xmas-panic','canvass']){
    const s=src(f);assert.doesNotMatch(s,/\b(figure|pedestrian)\(/,f);assert.match(s,/yield\* (walkerSteps|figureSteps)\(/,f)
    assert.match(s,/begin\(\)[\s\S]{0,80}\.next\(\)/,f+': every step begins its time');assert.match(s,/new T\.Group\(\)/,f+': not in the city while it is made')
  }
})
test('what was begun is thrown away with its reason',()=>{
  assert.match(src('shoppers'),/if\(making&&!keep\.has\(making\.id\)\)leave\(\)/);assert.match(src('xmas-panic'),/if\(making&&!keys\.includes\(making\.key\)\)leave\(\)/)
  assert.match(src('canvass'),/b\.n!==busN\)\{if\(bus\)dispose\(bus\);leave\(\)/)
})
