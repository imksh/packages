import inquirer from 'inquirer';

export async function askTemplate() {
  const { category } = await inquirer.prompt([
    {
      type: 'list',
      name: 'category',
      message: 'Which template would you like to use?',
      choices: [
        { name: 'Full Stack (Next.js + Node.js + React Native)', value: 'fullstack' },
        { name: 'React', value: 'react' },
        { name: 'Next.js', value: 'next' },
        { name: 'Node.js', value: 'node' },
        { name: 'React Native', value: 'react-native' },
        { name: 'Electron', value: 'electron' },
      ],
    },
  ]);

  if (category === 'fullstack') {
    const { database } = await inquirer.prompt([
      {
        type: 'list',
        name: 'database',
        message: 'Which database / backend ORM would you like to use?',
        choices: [
          { name: 'MongoDB (Mongoose + Express)', value: 'mongo' },
          { name: 'Prisma ORM (Express)', value: 'prisma' },
        ],
      },
    ]);

    const { language } = await inquirer.prompt([
      {
        type: 'list',
        name: 'language',
        message: 'Which language would you like to use?',
        choices: [
          { name: 'TypeScript', value: 'ts' },
          { name: 'JavaScript', value: 'js' },
        ],
      },
    ]);

    if (database === 'prisma') {
      return language === 'ts' ? 'fullstack-prisma' : 'fullstack-prisma-js';
    }
    return language === 'ts' ? 'fullstack-mongo-ts' : 'fullstack-mongo';
  }

  if (category === 'react' || category === 'next' || category === 'electron') {
    const { language } = await inquirer.prompt([
      {
        type: 'list',
        name: 'language',
        message: 'Which language would you like to use?',
        choices: [
          { name: 'TypeScript', value: 'ts' },
          { name: 'JavaScript', value: 'js' },
        ],
      },
    ]);
    return language === 'ts' ? `${category}-ts` : category;
  }

  if (category === 'node') {
    const { variant } = await inquirer.prompt([
      {
        type: 'list',
        name: 'variant',
        message: 'Which variant would you like to use?',
        choices: [
          { name: 'Standard (MongoDB/Express)', value: 'standard' },
          { name: 'Prisma ORM', value: 'prisma' },
        ],
      },
    ]);
    const { language } = await inquirer.prompt([
      {
        type: 'list',
        name: 'language',
        message: 'Which language would you like to use?',
        choices: [
          { name: 'TypeScript', value: 'ts' },
          { name: 'JavaScript', value: 'js' },
        ],
      },
    ]);
    if (variant === 'prisma') {
      return language === 'ts' ? 'node-prisma-ts' : 'node-prisma';
    }
    return language === 'ts' ? 'node-ts' : 'node';
  }

  return category;
}
