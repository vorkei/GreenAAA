// Zelený beh s preskočenými testami by nič nedokázal, preto ho odmietneme.
import { readFileSync } from 'node:fs';

const report = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { numPassedTests: passed, numTotalTests: total } = report;
console.log(`${passed}/${total} testov prešlo`);
if (!report.success || !passed || passed !== total) process.exit(1);
