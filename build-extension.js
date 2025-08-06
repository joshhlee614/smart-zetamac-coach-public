import { build } from 'vite';
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { config } from 'dotenv';

function processFileWithEnvVars(filePath, outputPath) {
  const content = readFileSync(filePath, 'utf8');
  // Files now use secure config system, so just copy them as-is
  writeFileSync(outputPath, content);
}

async function buildExtension() {
  console.log('Building Chrome Extension...');
  
  // Load environment variables
  config();

  try {
    await build();
    console.log('✓ Dashboard built with Vite');

    if (!existsSync('dist')) {
      mkdirSync('dist');
    }

    const filesToCopy = [
      { from: 'manifest.json', to: 'dist/manifest.json' },
      { from: 'popup/popup.html', to: 'dist/popup/popup.html' },
      { from: 'background/index.js', to: 'dist/background/index.js' },
      { from: 'icons/icon16.png', to: 'dist/icons/icon16.png' },
      { from: 'icons/icon48.png', to: 'dist/icons/icon48.png' },
      { from: 'icons/icon128.png', to: 'dist/icons/icon128.png' }
    ];

    const filesToProcess = [
      { from: 'popup/popup.js', to: 'dist/popup/popup.js' },
      { from: 'content/inject.js', to: 'dist/content/inject.js' },
      { from: 'db/firebase.js', to: 'dist/db/firebase.js' },
      { from: 'config/firebase-config.js', to: 'dist/config/firebase-config.js' }
    ];

    for (const file of filesToCopy) {
      const dir = file.to.substring(0, file.to.lastIndexOf('/'));
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      
      if (existsSync(file.from)) {
        copyFileSync(file.from, file.to);
        console.log(`✓ Copied ${file.from} -> ${file.to}`);
      } else {
        console.warn(`File not found: ${file.from}`);
      }
    }

    for (const file of filesToProcess) {
      const dir = file.to.substring(0, file.to.lastIndexOf('/'));
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      
      if (existsSync(file.from)) {
        processFileWithEnvVars(file.from, file.to);
        console.log(`✓ Processed ${file.from} -> ${file.to}`);
      } else {
        console.warn(`File not found: ${file.from}`);
      }
    }

    // create dashboard directory and copy files
    if (!existsSync('dist/dashboard')) {
      mkdirSync('dist/dashboard', { recursive: true });
    }
    
    // copy the built dashboard.js to the dashboard folder
    if (existsSync('dist/assets/dashboard.js')) {
      copyFileSync('dist/assets/dashboard.js', 'dist/dashboard/dashboard.js');
      console.log('✓ Copied dashboard.js to dashboard folder');
    }
    
    // copy dashboard.html
    if (existsSync('dashboard/dashboard.html')) {
      copyFileSync('dashboard/dashboard.html', 'dist/dashboard/dashboard.html');
      console.log('✓ Copied dashboard.html to dashboard folder');
    }

    console.log('Chrome Extension built successfully!');
    console.log('Extension files are in ./dist/');
    console.log('Load the ./dist/ folder as an unpacked extension in Chrome');

  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

buildExtension();