import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {compare,project} from '../skills/prove-env-cache-input/scripts/compare.mjs';
const demo=name=>JSON.parse(readFileSync(new URL('../skills/prove-env-cache-input/examples/'+name+'.json',import.meta.url),'utf8'));
const probe='TURBO_HASH_PROBE';
const script=fileURLToPath(new URL('../skills/prove-env-cache-input/scripts/compare.mjs',import.meta.url));
test('controlled pair separates local candidates, upstream changes and stable hashes',()=>{
 const r=compare(demo('before'),demo('after'),probe,true);const rows=Object.fromEntries(r.tasks.map(t=>[t.taskId,t]));
 assert.equal(rows['ui#build'].interpretation,'changed-with-stable-direct-dependencies');assert.equal(rows['web#build'].interpretation,'upstream-change-possible');assert.deepEqual(rows['web#build'].changedDependencies,['ui#build']);assert.equal(rows['docs#lint'].interpretation,'no-hash-change-observed');
});
test('uncontrolled pair reports facts without attribution and graph drift overrides attestation',()=>{
 assert.ok(compare(demo('before'),demo('after'),probe).tasks.every(t=>t.interpretation==='indeterminate'));
 const r=compare(demo('before'),demo('after-graph-change'),probe,true);assert.ok(r.graphIssues.length);assert.equal(r.tasks.find(t=>t.taskId==='web#build').observation,'changed');assert.ok(r.tasks.every(t=>t.interpretation==='indeterminate'));
});
test('missing task, missing dependency or missing hash limits conclusions',()=>{
 let right=demo('after');right.tasks.shift();assert.ok(compare(demo('before'),right,probe,true).graphIssues.length);
 right=demo('after');delete right.tasks[0].hash;const result=compare(demo('before'),right,probe,true);assert.equal(result.tasks.find(t=>t.taskId==='ui#build').observation,'indeterminate');assert.deepEqual(result.tasks.find(t=>t.taskId==='web#build').unknownDependencies,['ui#build']);
 right=demo('after');delete right.tasks[1].dependencies;assert.ok(compare(demo('before'),right,probe,true).graphIssues.length);
});
test('projection ignores extra fields including environment values',()=>{
 const d=demo('before');d.env={key:'private-example-only'};d.tasks[0].environmentVariables={configured:['private-example-only']};
 const projected=project(d);assert.ok(!JSON.stringify(projected).includes('private-example-only'));assert.deepEqual(project(projected),projected);
 const p=spawnSync(process.execPath,[script,'--project'],{input:JSON.stringify(d),encoding:'utf8'});assert.equal(p.status,0);assert.deepEqual(JSON.parse(p.stdout),projected);
});
test('invalid inputs fail and parser errors avoid echoing input or a probe assignment',()=>{
 const d=demo('before');d.tasks.push(d.tasks[0]);assert.throws(()=>project(d));assert.throws(()=>compare(demo('before'),demo('after'),'KEY=value'));
 const p=spawnSync(process.execPath,[script,'--project'],{input:'{"private-example-only": ',encoding:'utf8'});assert.equal(p.status,2);assert.ok(!p.stderr.includes('private-example-only'));
});
