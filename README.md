# 🚀 @imksh Packages

A collection of reusable npm packages built and maintained by **Karan Kumar (@imksh)**.

These packages are designed to speed up development by providing production-ready templates, utilities, UI components, CLI tools, and developer resources.

---

## 📦 Packages

| Package | Version | Description | Status |
|---------|---------|-------------|--------|
| `@imksh/create` | `1.0.35` | A production-ready CLI for scaffolding Node ecosystem projects (React Native, Next.js, React, Node.js, Prisma, MongoDB, Electron, etc.) with pre-built auth, custom components, services, Cloudinary integration, and structured layouts. | ✅ Published |
| `@imksh/editor` | `1.0.20` | A robust, modern, reusable Lexical-based rich text editor for React with formatting, KaTeX math expressions, media/YouTube embeds, tables, markdown & AI-note paste support, and a responsive toolbar. | ✅ Published |
| `@imksh/editor-react-native` | `1.0.0` | Offline-ready React Native WebView extension for `@imksh/editor` with touch resizing, KaTeX math fonts, dynamic theming, and zero native config. | 🆕 Ready |
| `@imksh/ui` | — | Reusable UI components workspace. | 🚧 In Development |
| `@imksh/icons` | — | Custom SVG icon library. | Planned |
| `@imksh/utils` | — | Common JavaScript and Node.js utility functions. | Planned |
| `@imksh/config` | — | Shared ESLint, Prettier and configuration packages. | Planned |

### ✨ Package Highlights

- **`@imksh/create`**: Designed to eliminate the first week of repetitive project setup. Every generated project (React Native, Next.js, React, Node.js, Prisma, MongoDB, and full-stack presets) comes with authentication, custom components, service layers, Cloudinary setup, and a clean, predictable folder structure—making it easy for both developers and AI assistants to navigate and build structurally.
- **`@imksh/editor`**: A robust, modern rich text editor built on Lexical for React, featuring rich formatting, syntax-highlighted code blocks, tables, image/video & YouTube embeds, HTML/Markdown round-tripping, auto-save, custom toolbar buttons, and a responsive container-query toolbar.

---

## 📂 Repository Structure

```text
.
├── create/
├── editor/
├── editor-react-native/
├── ui/
└── README.md
```

---

## 🛠 Tech Stack

- JavaScript / TypeScript
- Node.js
- React
- Lexical
- Tailwind CSS
- DaisyUI
- Vite / tsup
- npm CLI

---

## 🚀 Getting Started

Clone the repository

```bash
git clone https://github.com/imksh/npm-packages.git
```

Install dependencies

```bash
npm install
```

---

## 📦 Publishing

Navigate to the package directory

```bash
cd create
```

Update version

```bash
npm version patch
```

Publish

```bash
npm publish --access public
```

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome.

Feel free to open an issue or submit a pull request.

---

## 📄 License

MIT License

---

## 👨‍💻 Author

**Karan Kumar**

GitHub: https://github.com/imksh

npm: https://www.npmjs.com/~imksh