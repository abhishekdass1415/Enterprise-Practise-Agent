import {createHash} from 'node:crypto';
import {repositoryPath} from './repository.js';
export type AlphaPlan={outcome:string;paths:string[];actions:string[];checks:string[];uncertainties:string[];questions:string[];research:string;design:string;implementation:string};
export const alphaPlanSchema={type:'object',additionalProperties:false,required:['outcome','paths','actions','checks','uncertainties','questions','research','design','implementation'],properties:Object.fromEntries([...['outcome','research','design','implementation'].map(k=>[k,{type:'string',minLength:1,maxLength:2000}]),...['paths','actions','checks','uncertainties','questions'].map(k=>[k,{type:'array',maxItems:16,items:{type:'string',minLength:1,maxLength:500}}])])};
export function validateAlphaPlan(value:unknown,tracked:string[]):AlphaPlan {
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid plan');
 const p=value as Record<string,unknown>;
 if(Object.keys(p).sort().join(',')!=='actions,checks,design,implementation,outcome,paths,questions,research,uncertainties')throw new Error('Plan fields differ');
 for(const k of ['outcome','research','design','implementation'])if(typeof p[k]!=='string'||!p[k].trim()||p[k].length>2000)throw new Error('Invalid plan text');
 for(const k of ['paths','actions','checks','uncertainties','questions'])if(!Array.isArray(p[k])||p[k].length>16||p[k].some((x:unknown)=>typeof x!=='string'||!x.trim()||x.length>500))throw new Error('Invalid plan list');
 for(const name of p.paths as string[])if(!tracked.includes(repositoryPath(name)))throw new Error('Plan target is not an approved tracked path');
 if(!(p.actions as string[]).length||!(p.checks as string[]).length)throw new Error('Actions and checks required');
 return p as AlphaPlan;
}
export const alphaFingerprint=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function alphaPlanningRequest(task:string,context:unknown,previousPlan:AlphaPlan|null,change:string|null){
 return {task,context,previousPlan,change,requirements:'Checks are tests, not runtime input validation. Honor explicit user answers. Ask only blocking unanswered questions; otherwise return questions: []. Keep the plan concise.'};
}
