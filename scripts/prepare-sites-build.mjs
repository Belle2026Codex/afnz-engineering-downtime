import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { initialEquipmentMaster } from '../src/data/equipmentMaster.js';
import { initialEmployeeMaster } from '../src/data/employeeMaster.js';
import { initialMachineMaster } from '../src/data/machineMaster.js';

const indexHtml = await readFile('dist/index.html', 'utf8');
const assetNames = await readdir('dist/assets');
const assets = { '/': { body: indexHtml, type: 'text/html; charset=utf-8' }, '/index.html': { body: indexHtml, type: 'text/html; charset=utf-8' } };
for (const name of assetNames) {
  assets[`/assets/${name}`] = { body: await readFile(`dist/assets/${name}`, 'utf8'), type: name.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8' };
}

const seeds = {
  equipmentMaster: initialEquipmentMaster,
  employeeMaster: initialEmployeeMaster,
  machineMaster: initialMachineMaster,
  authorizedApprovers: [],
  productionImpacts: ['Complete Line Stoppage', 'Partial Line Stoppage', 'Line Delay / Reduced Speed', 'Quality Hold', 'Product or Material Blockage', 'Packing Delay', 'No Immediate Production Impact', 'For Monitoring', 'Other'],
  responsibilityCategories: ['Mechanical', 'Electrical / Instrumentation / Controls', 'Operations', 'Utilities', 'Material / Product', 'Unknown / Requires Engineering Assessment'],
  shiftOptions: ['7:00 PM - 7:00 AM', '7:00 AM - 7:00 PM', '3:00 PM - 11:30 PM', '7:00 AM - 3:30 PM', '11:00 PM - 7:30 AM', 'Other / Custom Shift']
};
const workerTemplate = await readFile('scripts/sites-worker.template.js', 'utf8');
const workerSource = workerTemplate
  .replace('__STATIC_ASSETS__', () => JSON.stringify(assets))
  .replace('__MASTER_SEEDS__', () => JSON.stringify(seeds));

await mkdir('dist/server', { recursive: true });
await writeFile('dist/server/index.js', workerSource, 'utf8');
