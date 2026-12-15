import fs from 'fs-extra';
import path from 'path';
import { info, success, error } from '../utils/logger.js';
import { askTemplate } from '../utils/askTemplate.js';
import { copyTemplate } from '../utils/copyTemplate.js';
import { installPackages } from '../utils/installPackages.js';
import { runGit } from '../utils/runGit.js';
import ora from 'ora';

export default async function createCommand(projectName, options) {
  const isCurrentDir = projectName === '.';
  const targetDir = path.resolve(process.cwd(), projectName);
  const actualProjectName = isCurrentDir ? path.basename(process.cwd()) : projectName;

  if (!isCurrentDir && fs.existsSync(targetDir)) {
    throw new Error(`Folder ${projectName} already exists. Please choose a different name or delete the folder.`);
  }

  let template = options.template;

  if (!template) {
    if (options.yes) {
      template = 'react';
    } else {
      template = await askTemplate();
    }
  }

  const validTemplates = [
    'react',
    'react-ts',
    'node',
    'node-ts',
    'node-prisma',
    'node-prisma-ts',
    'mern',
    'mern-ts',
    'next',
    'next-ts',
    'react-native',
    'mern-react-native',
    'electron',
    'electron-ts',
    'fullstack-mongo',
    'fullstack-mongo-ts',
    'fullstack-prisma',
    'fullstack-prisma-ts',
    'fullstack-prisma-js',
  ];
  if (!validTemplates.includes(template)) {
    throw new Error(`Invalid template "${template}". Valid templates are: ${validTemplates.join(', ')}`);
  }

  info(`\nCreating project in ${targetDir}...`);
  const copySpinner = ora('Copying template...').start();
  try {
    await copyTemplate(template, targetDir, actualProjectName);
    copySpinner.succeed('Template copied successfully.');
  } catch (err) {
    copySpinner.fail('Failed to copy template.');
    throw err;
  }

  if (!options.skipInstall) {
    const installSpinner = ora('Installing dependencies...').start();
    try {
      await installPackages(targetDir);
      installSpinner.succeed('Dependencies installed successfully.');
    } catch (err) {
      installSpinner.fail('Failed to install dependencies.');
      error(err.message);
    }
  } else {
    info('Skipping dependency installation.');
  }

  if (options.git !== false) {
    const gitSpinner = ora('Initializing git...').start();
    try {
      await runGit(targetDir);
      gitSpinner.succeed('Git initialized successfully.');
    } catch (err) {
      gitSpinner.warn('Failed to initialize git (is git installed?)');
    }
  } else {
    info('Skipping git initialization.');
  }

  success(`\nProject ${actualProjectName} created successfully!`);
  info(`\nTo get started:\n`);
  if (!isCurrentDir) {
    info(`  cd ${projectName}`);
  }
  if (options.skipInstall) {
    info(`  npm install`);
  }
  
  if (template.includes('prisma')) {
    info(`  npm run db:generate (generate Prisma Client)`);
    info(`  npm run db:migrate  (run database migrations)`);
  }
  if (template.startsWith('fullstack')) {
    info(`  npm run dev        (run web client & backend server)`);
    info(`  npm run dev:mobile (run mobile app)\n`);
  } else {
    info(`  npm run dev\n`);
  }
}
