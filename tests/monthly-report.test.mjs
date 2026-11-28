import test from 'node:test';
import assert from 'node:assert/strict';
import { monthShift, mergeArchive, metricChange, monthReport } from '../src/lib/monthly-report.ts';
test('month rollover and latest dated observations',()=>{
 assert.equal(monthShift('2027-01',-1),'2026-12');
 const archive=mergeArchive({},[
 {date:'2026-10-31',leetcode:40,codeforces:900},
 {date:'2026-11-03',leetcode:45,codeforces:null},
 {date:'2026-11-20',leetcode:60,codeforces:1003},
 {date:'2026-11-25',leetcode:null,codeforces:null}
 ]);
 assert.equal(metricChange(archive,'2026-11','leetcode').value,20);
 assert.equal(metricChange(archive,'2026-11','codeforces').value,103);
 assert.equal(metricChange(archive,'2026-10','leetcode'),null);
});
test('deduplicates active days, includes imported milestone history and respects date cutoff',()=>{
 const data={updatedAt:'2026-11-20T00:00:00Z',sources:{},weekly:[],leetcode:{calendar:{'2026-11-01':2,'2026-11-29':5},recent:[]},github:{activity:{'2026-11-01':4},recent:[],prs:[]},codeforces:{calendar:{'2026-11-02':3},contests:[]},phases:[]};
 const changes={milestoneActivity:{'2026-11-02':['New Project / M1.1','New Project / M1.1']},projects:[]};
 const report=monthReport(data,changes,'2026-11','2026-11-20');
 assert.equal(report.active,2);
 assert.equal(report.deliveries.length,1);
 assert.equal(report.deliveries[0].project,'New Project');
 assert.equal(report.elapsed,20);
 assert.equal(report.lcChange,null);
});
