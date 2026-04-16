#!/usr/bin/env node
/**
 * Copy medoho-web to final-medoho
 * This script performs a complete recursive copy of the medoho-web folder
 * to create the final-medoho folder on the Desktop.
 */

const fs = require('fs');
const path = require('path');

let copiedFiles = 0;
let copiedDirs = 0;

function copyDirRecursive(src, dst, excludeDirs = ['.git', 'node_modules', '.next', 'dist']) {
  // Create destination directory
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(dst, { recursive: true });
    copiedDirs++;
  }

  // Get list of files/folders
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    // Skip excluded directories
    if (entry.isDirectory() && excludeDirs.includes(entry.name)) {
      console.log(`⊘ Skipping: ${entry.name} (excluded)`);
      continue;
    }

    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);

    try {
      if (entry.isDirectory()) {
        copyDirRecursive(srcPath, dstPath, excludeDirs);
      } else {
        fs.copyFileSync(srcPath, dstPath);
        copiedFiles++;
        // Print progress for every 10 files
        if (copiedFiles % 10 === 0) {
          console.log(`  ... copied ${copiedFiles} files so far`);
        }
      }
    } catch (err) {
      console.error(`✗ Error copying ${srcPath}: ${err.message}`);
    }
  }
}

// Main execution
function main() {
  const srcDir = path.resolve('C:\\Users\\Parth Patel\\Desktop\\medoho-web');
  const dstDir = path.resolve('C:\\Users\\Parth Patel\\Desktop\\final-medoho');

  console.log('═══════════════════════════════════════════════════');
  console.log('    MEDOHO-WEB FOLDER COPY UTILITY');
  console.log('═══════════════════════════════════════════════════\n');

  // Verify source exists
  if (!fs.existsSync(srcDir)) {
    console.error(`✗ Source directory not found: ${srcDir}`);
    process.exit(1);
  }

  console.log(`Source: ${srcDir}`);
  console.log(`Destination: ${dstDir}\n`);

  // Remove destination if exists
  if (fs.existsSync(dstDir)) {
    console.log('Removing existing final-medoho folder...');
    try {
      fs.rmSync(dstDir, { recursive: true, force: true });
      console.log('✓ Existing folder removed\n');
    } catch (err) {
      console.error(`✗ Error removing existing folder: ${err.message}`);
      process.exit(1);
    }
  }

  // Start copying
  console.log('Starting copy operation...\n');
  const startTime = Date.now();

  try {
    copyDirRecursive(srcDir, dstDir);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`\n✓ Copy completed successfully!`);
    console.log(`  Files copied: ${copiedFiles}`);
    console.log(`  Directories created: ${copiedDirs}`);
    console.log(`  Time taken: ${duration}s\n`);

    // Verify key folders exist
    const keysToCheck = [
      'src/features/super-admin/dashboard',
      'src/features/patients',
      'src/features/appointments',
      'src/features/prescriptions',
      'src/features/follow-ups',
      'src/features/reports',
      'src/features/video',
      'src/features/billing',
      'src/features/history',
      'src/features/analytics',
      'src/components',
      'src/pages',
      'src/auth',
      'src/utils',
      'public'
    ];

    console.log('Verifying key folders...\n');
    let allFound = true;
    for (const key of keysToCheck) {
      const checkPath = path.join(dstDir, key);
      if (fs.existsSync(checkPath)) {
        console.log(`  ✓ ${key}`);
      } else {
        console.log(`  ✗ ${key} - NOT FOUND`);
        allFound = false;
      }
    }

    if (allFound) {
      console.log(`\n✓ All required folders verified!\n`);
      console.log('The final-medoho folder is ready to use.');
      process.exit(0);
    } else {
      console.log(`\n✗ Some folders are missing!`);
      process.exit(1);
    }
  } catch (err) {
    console.error(`✗ Error during copy: ${err.message}`);
    process.exit(1);
  }
}

main();
