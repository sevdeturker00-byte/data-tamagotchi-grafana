const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const targetBase = path.join(rootDir, 'dist-plugins');

const plugins = [
  'sevde-datatamagotchi-panel',
  'sevde-datatamagotchi-vitals-panel',
  'sevde-datatamagotchi-datasource',
];

fs.rmSync(targetBase, { recursive: true, force: true });
fs.mkdirSync(targetBase, { recursive: true });

for (const pluginId of plugins) {
  const srcDist = path.join(rootDir, 'plugins', pluginId, 'dist');
  const destDir = path.join(targetBase, pluginId);
  if (!fs.existsSync(srcDist)) {
    throw new Error(`Missing build output for ${pluginId}: ${srcDist}`);
  }
  fs.cpSync(srcDist, destDir, { recursive: true });
  console.log(`[sync-plugins] Synced ${pluginId} -> dist-plugins/${pluginId}`);
}
