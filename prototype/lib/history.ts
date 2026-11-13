import {type Store,type Task,type Status,type HistoryEvent} from './model.ts';
import {isDate} from './workspace.ts';
export const STORAGE_KEY='nmu-prototype-v1';
export type Actor={id:string;name:string};
const taskEditFields = ['status', 'owner', 'due', 'notes', 'name', 'description', 'role', 'phase', 'instructor', 'resourceUrls'] as const;
export type TaskEdit = Pick<Task, 'status' | 'owner' | 'due' | 'notes'> & Partial<Pick<Task, typeof taskEditFields[number]>>;
function historyValue(value: unknown): string {
 if (typeof value === 'string') return value;
 return value == null ? '' : JSON.stringify(value);
}
export function localDay(at:string){const d=new Date(at);return Number.isFinite(d.getTime())?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';}
export function editTask(store:Store,id:string,patch:TaskEdit,actor:Actor,at=new Date().toISOString()):Store{
 const old=store.tasks.find(t=>t.id===id);if(!old)throw new Error('Task no longer exists.');
 if(patch.due&&!isDate(patch.due))throw new Error('Enter a valid deadline or leave it empty.');
 const changed=taskEditFields.filter(key => Object.hasOwn(patch, key) && historyValue(old[key]) !== historyValue(patch[key]));if(!changed.length)return store;
 const next:Task={...old,...patch};
 if(old.status!==patch.status){
  if(patch.status==='Done'){next.completedAt=at;next.completedBy=actor.id;next.completedOn=localDay(at);next.completedDeadline=patch.due;}
  else {next.completedAt=undefined;next.completedBy=undefined;next.completedOn=undefined;next.completedDeadline=undefined;}
 }
 const changes:HistoryEvent['changes']=changed.map(field=>({field,before:historyValue(old[field]),after:historyValue(patch[field])}));
 // Capture completion evidence when it changes, so reopening never destroys the event record.
 if(old.status!==patch.status)for(const field of ['completedAt','completedBy','completedOn','completedDeadline'] as const){if(old[field]!==next[field])changes.push({field,before:old[field]||'',after:next[field]||''});}
 const event:HistoryEvent={id:crypto.randomUUID(),programId:old.programId,taskId:id,taskName:old.name,actorId:actor.id,actorName:actor.name,at,action:'task',changes};
 return {...store,tasks:store.tasks.map(t=>t.id===id?next:t),history:[...(store.history||[]),event]};
}
export function archiveProgram(store:Store,id:string,actor:Actor,at=new Date().toISOString()):Store{
 const p=store.programs.find(p=>p.id===id);if(!p)throw new Error('Program no longer exists.');if(p.archivedAt)return store;
 return {...store,programs:store.programs.map(p=>p.id===id?{...p,archivedAt:at,archivedBy:actor.id}:p),history:[...(store.history||[]),{id:crypto.randomUUID(),programId:id,actorId:actor.id,actorName:actor.name,at,action:'archive',changes:[{field:'archived',before:'false',after:'true'}]}]};
}
export function projectHistory(store:Store,id:string){return (store.history||[]).filter(e=>e.programId===id).slice().reverse();}
// Single persistence boundary. The caller publishes the returned state only after this succeeds.
export function persistStore(next:Store,storage:Pick<Storage,'setItem'>):Store{storage.setItem(STORAGE_KEY,JSON.stringify(next));return next;}
export function completionMetrics(tasks:Task[]){
 const done=tasks.filter(t=>t.status==='Done');let onTime=0,known=0;
 for(const t of done){const date=t.completedOn||localDay(t.completedAt||'');const deadline=t.completedDeadline??t.due;if(!t.completedAt||!Number.isFinite(Date.parse(t.completedAt))||!isDate(date)||!isDate(deadline))continue;known++;if(date<=deadline)onTime++;}
 const unknown=done.length-known;
 return {total:tasks.length,done:done.length,completion:tasks.length?Math.round(done.length/tasks.length*100):0,onTime,known,late:known-onTime,unknown,onTimeRate:known?Math.round(onTime/known*100):null,coverageRate:done.length?Math.round(known/done.length*100):null};
}
