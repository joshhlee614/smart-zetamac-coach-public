#!/usr/bin/env node

// Setup script for Smart Zetamac Coach
// This script helps configure the Firebase API key securely

const fs = require('fs');
const path = require('path');

console.log('Smart Zetamac Coach Setup');
console.log('==========================');

// Read the .env file to get the API key
const envPath = path.join(__dirname, '.env');

if (!fs.existsSync(envPath)) {
  console.error('Error: .env file not found!');
  console.log('Please create a .env file with your Firebase configuration.');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const envLines = envContent.split('\n');
const envVars = {};

envLines.forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) {
    envVars[key.trim()] = value.trim();
  }
});

const apiKey = envVars.VITE_FIREBASE_API_KEY;

if (!apiKey) {
  console.error('Error: VITE_FIREBASE_API_KEY not found in .env file');
  process.exit(1);
}

// Create a secure config file for the extension
const secureConfigPath = path.join(__dirname, 'config', 'firebase-config.js');
const secureConfig = `// Firebase configuration
// This file contains the actual Firebase API key and should not be committed to version control

export const firebaseConfig = {
  apiKey: "${apiKey}",
  authDomain: "smart-zetamac-coach.firebaseapp.com",
  projectId: "smart-zetamac-coach",
  storageBucket: "smart-zetamac-coach.firebasestorage.app",
  messagingSenderId: "79167404245",
  appId: "1:79167404245:web:8e3303bff31790d15fca5c"
};

export async function getFirebaseApiKey() {
  return firebaseConfig.apiKey;
}
`;

// Write the secure config
fs.writeFileSync(secureConfigPath, secureConfig);

// Update .gitignore to exclude the actual config
const gitignorePath = path.join(__dirname, '.gitignore');
let gitignoreContent = '';

if (fs.existsSync(gitignorePath)) {
  gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
}

if (!gitignoreContent.includes('config/firebase-config.js')) {
  gitignoreContent += '\n# Firebase configuration with API keys\nconfig/firebase-config.js\n';
  fs.writeFileSync(gitignorePath, gitignoreContent);
}

console.log('Setup complete!');
console.log('Firebase configuration created');
console.log('.gitignore updated to exclude sensitive config');
console.log('\nYour extension is now ready to use with proper API key configuration.');
console.log('\nIMPORTANT: The config/firebase-config.js file contains your API key');
console.log('and should never be committed to version control.');