// B2038: rows about the firms that came to the Börs later (public/firms.js coming) stand in a table beside the old one, so that the release
// before, whose pages know twelve firms only, never meets them after a rollback. `<table>_all` (a view of this connection) reads both. The
// row numbers are one series: a new row takes its number from the old table.
import {firstOnes} from '../public/firms.js'

export function beside(db,table,columns){ // columns: without n
  const other=table+'_more',list=columns.join(',')
  db.exec(`CREATE TEMP VIEW IF NOT EXISTS ${table}_all AS SELECT n,${list} FROM main.${table} UNION ALL SELECT n,${list} FROM main.${other}`)
  const put=db.prepare(`INSERT INTO ${table}(${list}) VALUES (${columns.map(()=>'?').join(',')})`)
  const take=db.prepare(`DELETE FROM ${table} WHERE n=?`),there=db.prepare(`INSERT INTO ${other}(n,${list}) VALUES (?,${columns.map(()=>'?').join(',')})`)
  return {
    // Inside a transaction. The row's number.
    add(asset,...values){
      const n=Number(put.run(...values).lastInsertRowid)
      if(!firstOnes.has(asset)){take.run(n);there.run(n,...values)}
      return n
    },
    // One statement for the table in which this firm's rows are.
    of(sql){const a=db.prepare(sql.replaceAll('$',table)),b=db.prepare(sql.replaceAll('$',other));return asset=>firstOnes.has(asset)?a:b},
    // One for both.
    both(sql){const l=[table,other].map(t=>db.prepare(sql.replaceAll('$',t)));return {run:(...v)=>({changes:l.reduce((n,q)=>n+Number(q.run(...v).changes),0)})}}
  }
}
