import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialStore,type Program,type Task,type Store} from '../lib/model.ts';
import {filterTasks,emptyFilters,changeState,locationOptions,rangeError,monthCells,monthShift,dateLabel,taskEntries,programEntries} from '../lib/workspace.ts';
import {editTask,archiveProgram,completionMetrics,persistStore,projectHistory} from '../lib/history.ts';
const base=initialStore();
const programs:Program[]=[{...base.programs[0],id:'a',name:'Same name',city:'Seattle',state:'WA',start:'2026-12-01'},{...base.programs[0],id:'b',name:'Same name',city:'Portland',state:'OR',start:'2026-12-01'},{...base.programs[0],id:'c',city:'Tacoma',state:'WA'},{...base.programs[0],id:'d',city:'',state:''}];
const task=(id:string,programId:string,due:string,owner='alex'):Task=>({...base.tasks[0],id,programId,due,owner,status:'Not started',completedAt:undefined,completedBy:undefined});
const tasks=[task('1','a','2026-12-01'),task('2','b','2026-12-10'),task('3','c',''),task('4','a','2026-12-01','jamie'),task('5','d','2026-12-20')];
const ids=(list:Task[])=>list.map(t=>t.id);
const actor={id:'alex',name:'Alex Morgan'};
const store:Store={version:1,programs,tasks,activity:[]};
test('geographical, program and inclusive date filters compose with AND; My Tasks cannot expand ownership',()=>{
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,state:'WA'})),['1','4','3']);
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,city:'Portland'})),['2']);
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,program:'b'})),['2']);
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,from:'2026-12-01',to:'2026-12-01'})),['1','4']);
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,state:'WA',city:'Seattle',program:'a',from:'2026-12-01',to:'2026-12-01'},'alex')),['1']);
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,program:'a'},'jamie')),['4']);
 assert.deepEqual(filterTasks(tasks,programs,{...emptyFilters,state:'OR',city:'Seattle'}),[]);
 assert.equal(filterTasks(tasks,programs,{...emptyFilters,query:'nonexistent'}).length,0);
 assert.equal(filterTasks(tasks,programs,{...emptyFilters,status:'Done'}).length,0);
});
test('open-ended ranges, no deadline, invalid ranges, clear filters and option dependencies',()=>{
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,from:'2026-12-10'})),['2','5']);
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,to:'2026-12-01'})),['1','4']);
 assert.equal(filterTasks(tasks,programs,emptyFilters).length,5);
 assert.equal(filterTasks(tasks,programs,{...emptyFilters,from:'2026-12-10',to:'2026-12-01'}).length,0);
 assert.ok(rangeError({from:'2026-12-10',to:'2026-12-01'}));
 assert.deepEqual(locationOptions(programs,'WA').cities,['Seattle','Tacoma']);
 assert.equal(changeState({...emptyFilters,state:'WA',city:'Seattle'},'OR',programs).city,'');
 assert.equal(changeState({...emptyFilters,state:'WA',city:'Seattle'},'',programs).city,'Seattle');
});
test('geographic sorting uses related projects, missing locations sort last',()=>{
 // Keep all dated fixtures outside the urgency window so this tests location ordering.
 const date = '2026-11-01';
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,sort:'state'},undefined,date)),['2','1','4','3','5']);
 assert.deepEqual(ids(filterTasks(tasks,programs,{...emptyFilters,sort:'city'},undefined,date)),['2','1','4','3','5']);
});
test('calendar conversions preserve exact filtered IDs, collisions and undated entries',()=>{
 const filtered=filterTasks(tasks,programs,emptyFilters,'alex');
 assert.deepEqual(taskEntries(filtered,programs).map(e=>e.id),ids(filtered));
 assert.equal(taskEntries(filtered,programs).find(e=>e.id==='3')?.date,'');
 assert.equal(programEntries(programs).filter(e=>e.date==='2026-12-01').length,2);
 assert.equal(monthShift('2026-12',1),'2027-01');assert.equal(monthShift('2027-01',-1),'2026-12');
 assert.ok(monthCells('2028-02').includes('2028-02-29'));assert.equal(monthCells('2026-02').length%7,0);
 assert.match(dateLabel('2026-12-01'),/Dec 1, 2026/);
});
test('actual changes record actor and before/after, no-op does not fabricate completion evidence',()=>{
 const patch={status:'Done' as const,owner:'jamie',due:'2026-12-10',notes:'Reviewed'};
 const next=editTask(store,'1',patch,actor,'2026-12-01T12:00:00Z');
 assert.equal(store.history,undefined);assert.equal(next.history?.length,1);
 assert.equal(next.tasks[0].completedBy,'alex');assert.equal(next.history?.[0].actorName,'Alex Morgan');
 assert.ok(next.history?.[0].changes.some(c=>c.field==='owner'&&c.before==='alex'&&c.after==='jamie'));
 assert.ok(next.history?.[0].changes.some(c=>c.field==='due'&&c.before==='2026-12-01'&&c.after==='2026-12-10'));
 assert.equal(editTask(next,'1',patch,actor),next);
 const unknown:Store={...store,tasks:[{...tasks[0],status:'Done'}]};
 const unchanged=editTask(unknown,'1',{status:'Done',owner:'alex',due:'2026-12-01',notes:'Added note'},actor);
 assert.equal(unchanged.tasks[0].completedAt,undefined);assert.equal(unchanged.tasks[0].completedBy,undefined);
 const reopened=editTask(next,'1',{...patch,status:'In progress'},actor);
 assert.equal(reopened.tasks[0].completedAt,undefined);assert.equal(reopened.history?.[0].changes.find(c=>c.field==='completedBy')?.after,'alex');
});
test('atomic local persistence rejects failures; archive retains every task and historical access',()=>{
 const archived=archiveProgram(store,'a',actor,'2026-12-01T12:00:00Z');
 assert.equal(archived.tasks,store.tasks);assert.equal(archived.programs.length,store.programs.length);
 assert.equal(archived.tasks[0].status,'Not started');assert.equal(projectHistory(archived,'a')[0].action,'archive');
 assert.equal(archiveProgram(archived,'a',actor),archived);
 assert.throws(()=>persistStore(archived,{setItem(){throw new Error('quota');}}),/quota/);
 assert.equal(store.history,undefined);assert.equal(store.programs[0].archivedAt,undefined);
 let saved='';persistStore(archived,{setItem(_key,value){saved=value;}});const restored=JSON.parse(saved) as Store;assert.equal(restored.programs[0].archivedAt,archived.programs[0].archivedAt);assert.deepEqual(restored.history,archived.history);assert.equal(restored.tasks.length,tasks.length);assert.equal(restored.tasks[0].status,"Not started");
});
test('completion metrics never count missing completion timestamps as on time',()=>{
 const done=(extra:Partial<Task>):Task=>({...tasks[0],status:'Done',...extra});
 const m=completionMetrics([done({completedAt:'2026-12-01T12:00:00Z',completedOn:'2026-12-01'}),done({completedAt:'2026-12-02T12:00:00Z',completedOn:'2026-12-02'}),done({}),done({due:'',completedAt:'2026-12-01T12:00:00Z'}),tasks[1]]);
 assert.deepEqual(m,{total:5,done:4,completion:80,onTime:1,known:2,late:1,unknown:2,onTimeRate:50,coverageRate:50});
 assert.equal(completionMetrics([]).onTimeRate,null);
 assert.equal(completionMetrics([done({completedAt:'invalid'})]).onTime,0);
});
