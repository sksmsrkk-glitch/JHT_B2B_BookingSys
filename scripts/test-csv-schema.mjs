import fs from 'node:fs/promises';
import ts from 'typescript';
// Execute the actual two pure schema modules; no Worker or substitute schema.
export async function loadCsvSchema(){
 const compile=source=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText).toString('base64');
 const fields=compile(await fs.readFile(new URL('../lib/fare-csv-fields.ts',import.meta.url),'utf8'));
 const source=(await fs.readFile(new URL('../lib/migration-csv.ts',import.meta.url),'utf8')).replace("'./fare-csv-fields'",JSON.stringify(fields));
 return import(compile(source));
}
