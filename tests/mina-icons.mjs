// The names of the phone's icons, read from phone-ui.js, which needs a page.
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../public/phone-ui.js',import.meta.url),'utf8'),from=src.indexOf('export const icons={')
export const icons=new Set([...src.slice(from,src.indexOf('\n}',from)).matchAll(/(?:^|[\s,{])'?([a-zA-Z-]+)'?:'M/g)].map(m=>m[1]))
