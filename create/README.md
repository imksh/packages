# @imksh/create

A production-ready Node.js CLI tool to scaffold modern applications quickly. Built with ES Modules, Commander, Inquirer, Chalk, and Ora.

## Installation

You can use the CLI directly without installing via `npx` (or `pnpm dlx` / `yarn create`):

```bash
npx @imksh/create create my-app
```

Or you can install it globally:

```bash
npm install -g @imksh/create
```

## Usage

Create a new project using the interactive prompt:

```bash
imksh create my-app
```

### Options

- `--template <template-name>`: Bypass the interactive prompt and specify the template directly.
- `--skip-install`: Skip the automatic installation of dependencies.
- `--no-git`: Skip initializing a git repository.
- `--yes`: Use default options for everything without prompting.

### Examples

```bash
# Interactive mode
imksh create my-app

# Specify template directly
imksh create my-app --template react-ts

# Skip installing dependencies
imksh create my-app --template next --skip-install
```

## Available Templates

### Full Stack (Next.js + Node.js + React Native)
- `fullstack-mongo-ts`: Next.js client (TypeScript) + Express/MongoDB server (TypeScript) + Expo React Native mobile.
- `fullstack-mongo`: Next.js client (JavaScript) + Express/MongoDB server (JavaScript) + Expo React Native mobile.
- `fullstack-prisma-ts`: Next.js client (TypeScript) + Express/Prisma ORM server (TypeScript) + Expo React Native mobile.
- `fullstack-prisma`: Next.js client (TypeScript) + Express/Prisma ORM server (TypeScript) + Expo React Native mobile.
- `fullstack-prisma-js`: Next.js client (JavaScript) + Express/Prisma ORM server (JavaScript) + Expo React Native mobile.

### Frontend
- `next-ts`: Next.js App Router boilerplate with TypeScript, TailwindCSS, Lucide, and Zustand.
- `next`: Next.js App Router boilerplate with JavaScript.
- `react-ts`: React (TypeScript) with Vite, TailwindCSS, React Router, and Lucide.
- `react`: React (JavaScript) with Vite, TailwindCSS, React Router, and Lucide.

### Backend
- `node-ts`: Node.js Express + MongoDB (TypeScript) powered by `tsx` runtime.
- `node`: Node.js Express + MongoDB (JavaScript).
- `node-prisma-ts`: Node.js Express + Prisma ORM (TypeScript).
- `node-prisma`: Node.js Express + Prisma ORM (JavaScript).

### Mobile & Desktop
- `react-native`: Expo React Native template with NativeWind, Zustand, and React Navigation.
- `electron-ts`: Electron + React boilerplate with TypeScript.
- `electron`: Electron + React boilerplate with JavaScript.

### Legacy Templates
- `mern`: Legacy React client + Express/Node server (JavaScript).
- `mern-ts`: Legacy React client (TS) + Express/Node server (TS).
- `mern-react-native`: Full-stack Expo React Native client + Express/Node server.

## Adding Templates

To add a new template, simply create a new folder under `templates/` with your template name and populate it with the complete boilerplate. The CLI automatically copies it when selected.

## Folder Structure

```
@imksh/create/
├── bin/          # Executable entry
├── scripts/      # Template sync scripts (derive-js.js)
├── src/          # Core CLI logic
│   ├── commands/ # CLI Commands (create, etc.)
│   └── utils/    # Helper functions
└── templates/    # Project boilerplate templates
    ├── layers/   # Modular template layers
    └── presets/  # Ready-to-use project presets
```

## Publishing to npm

To publish this package to npm:

1. Create an npm account and log in via terminal:
   ```bash
   npm login
   ```
2. Make sure you are a member of the `@imksh` organization or it's your username.
3. Run the publish command:
   ```bash
   npm publish --access public
   ```
4. To update future versions, update the version in `package.json` (or use `npm version patch/minor/major`) and run `npm publish --access public` again.
