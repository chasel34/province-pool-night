import {DatabaseSync} from 'node:sqlite';
import {read} from '../build.mjs';
export function localDB(){
  const sql=new DatabaseSync(':memory:');
  sql.exec(read('drizzle/0000_rooms.sql'));
  return {
    prepare(query){
      const stm=sql.prepare(query);
      return {bind(...values){return {first:()=>stm.get(...values),run:()=>({meta:stm.run(...values)})}}};
    },
    batch(stms){
      sql.exec('BEGIN');
      try {const r=stms.map(s=>s.run());sql.exec('COMMIT');return r;}
      catch(e){sql.exec('ROLLBACK');throw e;}
    }
  };
}
