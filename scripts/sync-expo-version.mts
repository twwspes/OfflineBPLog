import { readFileSync, writeFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const app = JSON.parse(readFileSync('app.json', 'utf8'));

app.expo.version = version;
app.expo.runtimeVersion = version;
writeFileSync('app.json', JSON.stringify(app, null, 2) + '\n');
