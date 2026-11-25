// Deliberately tiny public arithmetic tasks, not a general repository runner.
export const fixtures = {
  python: { path: 'python/add.py', before: 'def add(a,b): return a-b\n', after: 'def add(a,b): return a+b\n' },
  rust: { path: 'rust/add.rs', before: 'pub fn add(a:i32,b:i32)->i32{a-b}\n', after: 'pub fn add(a:i32,b:i32)->i32{a+b}\n' },
  typescript: { path: 'typescript/add.ts', before: 'export const add=(a:number,b:number):number=>a-b;\n', after: 'export const add=(a:number,b:number):number=>a+b;\n' },
  c: { path: 'c/add.c', before: 'int add(int a,int b){return a-b;}\n', after: 'int add(int a,int b){return a+b;}\n' },
  cpp: { path: 'cpp/add.cpp', before: 'int add(int a,int b){return a-b;}\n', after: 'int add(int a,int b){return a+b;}\n' },
  csharp: { path: 'csharp/Add.cs', before: 'public static class Add {public static int Sum(int a,int b)=>a-b;}\n', after: 'public static class Add {public static int Sum(int a,int b)=>a+b;}\n' },
  java: { path: 'java/Add.java', before: 'public class Add {public static int sum(int a,int b){return a-b;}}\n', after: 'public class Add {public static int sum(int a,int b){return a+b;}}\n' },
  sql: { path: 'sql/fix.sql', before: 'SELECT a - b AS actual, expected FROM cases ORDER BY id;\n', after: 'SELECT a + b AS actual, expected FROM cases ORDER BY id;\n' },
};
export const languages = Object.keys(fixtures);
export function parseLanguageAction(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !languages.includes(value.language)) throw new Error('Unknown fixed language');
  const expected = value.kind === 'edit' ? 'beforeSha256,content,kind,language' : 'kind,language';
  if (Object.keys(value).sort().join(',') !== expected || !['read', 'edit', 'verify', 'diff'].includes(value.kind)) throw new Error('Unapproved language action');
  if (value.kind === 'edit' && (typeof value.beforeSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(value.beforeSha256) || typeof value.content !== 'string' || value.content.length > 4000)) throw new Error('Invalid edit binding');
  if (value.kind === 'edit') validateSource(value.language, value.content);
  return structuredClone(value);
}
export function validateSource(language, content) {
  const fixture = fixtures[language];
  // No imports, directives, macros, attributes, comments, extra statements or side effects.
  // Whitespace-only variants of the two reviewed arithmetic expressions are accepted.
  if (!fixture || typeof content !== 'string' || ![fixture.before, fixture.after].some(v => v.replace(/\s/g, '') === content.replace(/\s/g, ''))) throw new Error('Source exceeds fixed arithmetic qualification scope');
  // Python needs actual token boundaries; do not accept whitespace-collapsed identifiers.
  if (language === 'python' && !/^def[ \t]+add\(a,[ \t]*b\):[ \t\r\n]+return[ \t]+a[ \t]*[+-][ \t]*b[ \t\r\n]*$/.test(content)) throw new Error('Invalid Python fixture structure');
}
