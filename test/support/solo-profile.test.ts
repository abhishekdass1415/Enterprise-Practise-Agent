import test from 'node:test';
import assert from 'node:assert/strict';
import { publicPilotProfile } from '../../src/pilot-task.js';
const names=['no_dataset','empty_labeled','empty_categories','empty_unlabeled','mixed_labels','all_normal','all_threat','cursor_metadata','preserve_state','scope_integrity'];
test('solo profile binds its exact reviewed identity/checks and statistics-only task',()=>{
  const protocol={taskId:'dl-sec-empty-stats-v1',schema:'p7-solo-stats-protocol-v1',cohort:'solo-development-measured',names};
  const profile=publicPilotProfile(protocol);assert.equal(profile.check,'dataset-statistics-cases');assert.deepEqual(profile.initial,[true,false,false,true,true,true,true,true,true,true]);
  assert.match(profile.anchor,/get_dataset_stats/);assert.match(profile.instruction,/No imports/);
  for(const value of [{...protocol,taskId:'invented'},{...protocol,schema:'old'},{...protocol,cohort:'team'},{...protocol,names:names.slice(1)},null])assert.throws(()=>publicPilotProfile(value));
});
test('legacy extension profile retains its exact case set and rejects substitution',()=>{
  const protocol={taskId:'dl-sec-extension-case-v1',names:['csv_lower','csv_upper','csv_mixed','xlsx_lower','xlsx_upper','xlsx_mixed','xls_lower','xls_upper','xls_mixed','unsupported','missing','malformed_csv','preserve_semantics']};
  const profile=publicPilotProfile(protocol);assert.equal(profile.check,'dataset-extension-cases');assert.equal(profile.initial.length,13);
  assert.throws(()=>publicPilotProfile({...protocol,names}));
});
