# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

### Functionality (Requirements)

- Reordering tasks
- Correct reordering tasks on filtered list
- Subtasks should be disabled when reordering tasks
- Allow cross parent subtasks dragging
- Tasks should not be affected when dragging subtasks
- Disable overlay when dragging an item
- Show amount of subtasks when dragging a task
- Display for tasks area where it will be moved
- Display for subtask area where it will be moved
- Display for crossparent subtasks where will be moved subtask
- Display and highlight empty drop zone, one when a subtask start dragging

### Code requirements

- Simple and scallable implementation
- Used as MVP to relly on in a bigger project
- Clean and scalable code architecture
- 100% test coverage
