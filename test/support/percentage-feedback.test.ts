import test from 'node:test';
import assert from 'node:assert/strict';
import {percentageProposalIssue} from '../../src/pilot-task.js';
test('percentage preflight rejects observed bad proposals and accepts a guarded calculation',()=>{
 const assignment=(expression:string)=>"                stats['threat_percentage'] = "+expression;
 assert.match(percentageProposalIssue(assignment('0.0'))!,/constant zero/);
 assert.match(percentageProposalIssue(assignment('round((threat_count / len(self.dataset_df) or 0) * 100, 2)'))!,/Boolean/);
 assert.equal(percentageProposalIssue(assignment('round((threat_count / len(self.dataset_df)) * 100, 2) if len(self.dataset_df) > 0 else 0.0')),null);
});
