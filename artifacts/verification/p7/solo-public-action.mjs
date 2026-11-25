import { parseRepositoryProposal } from './repository.js';
export const target = 'backend/services/dataset_service.py';
export function publicAction(value) {
  const action = parseRepositoryProposal(value);
  if (('path' in action && action.path !== target) || (action.kind === 'verify' && action.check !== 'dataset-statistics-cases')
    || (action.kind === 'edit' && !/^[a-f0-9]{64}$/.test(action.beforeSha256 ?? ''))) throw new Error('Action exceeds fixed public task');
  return action;
}
