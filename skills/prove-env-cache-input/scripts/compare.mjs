import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// Keep only the dry-run fields necessary for task identity, graph and hash comparison.
export function project(raw) {
  if (!raw || !Array.isArray(raw.tasks) || raw.tasks.length === 0) throw new Error('Expected a nonempty tasks array from turbo --dry=json.');
  const seen = new Set();
  const tasks = raw.tasks.map(task => {
    if (!task || !hasText(task.taskId) || seen.has(task.taskId)) throw new Error('Each task needs a distinct taskId.');
    seen.add(task.taskId);
    const validDeps = Array.isArray(task.dependencies) && task.dependencies.every(hasText);
    const dependencies = validDeps ? [...new Set(task.dependencies)].sort() : null;
    return {taskId:task.taskId, hash:hasText(task.hash) ? task.hash : null, dependencies};
  });
  const turboVersion = hasText(raw.turboVersion) ? raw.turboVersion : null;
  return {turboVersion, tasks};
}

function observe(left,right) {
  if (!left || !right || !left.hash || !right.hash) return 'indeterminate';
  return left.hash === right.hash ? 'unchanged' : 'changed';
}

export function compare(first, second, probe, controlled=false) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(probe) || typeof probe !== 'string') throw new Error('Supply a synthetic variable name without an assignment or value.');
  const a = project(first), b = project(second);
  const old = new Map(a.tasks.map(t=>[t.taskId,t])), next = new Map(b.tasks.map(t=>[t.taskId,t]));
  const ids = [...new Set([...old.keys(),...next.keys()])].sort();
  const graphIssues = [];
  if (a.turboVersion !== b.turboVersion) graphIssues.push('different or missing Turborepo version across snapshots');
  for (const id of ids) {
    const left=old.get(id), right=next.get(id);
    if (!left || !right) { graphIssues.push('task set changed: '+id); continue; }
    if (!left.dependencies || !right.dependencies || JSON.stringify(left.dependencies)!==JSON.stringify(right.dependencies)) {
      graphIssues.push('missing or changed dependency list: '+id); continue;
    }
    if (left.dependencies.some(dep=>!old.has(dep) || !next.has(dep))) graphIssues.push('unobserved dependency: '+id);
  }
  const tasks = ids.map(taskId=>{
    const left=old.get(taskId),right=next.get(taskId);
    const observation=observe(left,right);
    const dependencies = right?.dependencies ?? [];
    const changedDependencies = dependencies.filter(dep=>observe(old.get(dep),next.get(dep))==='changed');
    const unknownDependencies = dependencies.filter(dep=>observe(old.get(dep),next.get(dep))==='indeterminate');
    let interpretation;
    if (observation==='indeterminate' || graphIssues.length || !controlled || unknownDependencies.length) interpretation='indeterminate';
    else if (observation==='unchanged') interpretation='no-hash-change-observed';
    else if (changedDependencies.length) interpretation='upstream-change-possible';
    else interpretation='changed-with-stable-direct-dependencies';
    return {taskId,observation,interpretation,changedDependencies,unknownDependencies};
  });
  return {probe,controlledAssumption:controlled,graphIssues,tasks};
}

function readInput(pathOrFd) {
  let source;
  try { source=readFileSync(pathOrFd,'utf8'); } catch { throw new Error('Could not read the requested snapshot.'); }
  try { return JSON.parse(source.replace(/^\uFEFF/,'')); } catch { throw new Error('Invalid JSON in the supplied snapshot.'); }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try {
    const [first,second,probe,control,...rest]=process.argv.slice(2);
    let result;
    if (first==='--project' && second===undefined) result=project(readInput(0));
    else {
      if (!first || !second || !probe || (control!==undefined && control!=='--controlled') || rest.length) throw new Error('Usage: node compare.mjs BEFORE.json AFTER.json PROBE_NAME [--controlled], or pipe JSON to node compare.mjs --project');
      result=compare(readInput(first),readInput(second),probe,control==='--controlled');
    }
    console.log(JSON.stringify(result,null,2));
  } catch(error) { console.error(error.message);process.exitCode=2; }
}
