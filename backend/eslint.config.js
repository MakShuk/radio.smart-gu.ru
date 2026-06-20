// Flat config (ESLint 9)
// Миграция с .eslintrc.js (ESLint 8) на eslint.config.js (ESLint 9).
// Поведение сохранено: typescript-eslint/recommended + prettier + import.
// sonarjs/security остаются установленными (v4, без уязвимостей), но не
// регистрируются — ранее их recommended-конфиги были отключены автором
// ("Временно отключено из-за проблем совместимости").
const tseslint = require('typescript-eslint');
const importPlugin = require('eslint-plugin-import');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');
const globals = require('globals');

module.exports = tseslint.config(
  // Глобальные исключения
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', '**/*.spec.ts', 'eslint.config.js'],
  },

  // Базовые рекомендуемые правила TypeScript
  ...tseslint.configs.recommended,

  // prettier (prettier/prettier + отключение конфликтующих форматных правил)
  eslintPluginPrettierRecommended,

  // Импорт: errors + warnings + typescript
  importPlugin.flatConfigs.errors,
  importPlugin.flatConfigs.warnings,
  importPlugin.flatConfigs.typescript,

  // Основной блок конфигурации для TypeScript-файлов
  {
    files: ['{src,apps,libs,test}/**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        project: 'tsconfig.json',
        tsconfigRootDir: __dirname,
        sourceType: 'module',
        ecmaVersion: 2022,
      },
      globals: {
        ...globals.node,
        ...globals.jest,
        ...globals.es2022,
      },
    },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: ['./tsconfig.json'],
        },
      },
    },
    rules: {
      // Отключаем префикс I для интерфейсов
      '@typescript-eslint/interface-name-prefix': 'off',

      // Требуем явного указания типов возвращаемых значений только для публичных методов
      '@typescript-eslint/explicit-function-return-type': [
        'warn',
        {
          allowExpressions: true,
          allowTypedFunctionExpressions: true,
        },
      ],

      // Требуем явного указания типов для методов классов
      '@typescript-eslint/explicit-module-boundary-types': [
        'warn',
        {
          allowArgumentsExplicitlyTypedAsAny: true,
        },
      ],

      // Разрешаем использование any, но выдаём предупреждение
      '@typescript-eslint/no-explicit-any': 'warn',

      // Запрещаем неиспользуемые переменные
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],

      // Требуем использования const для неизменяемых переменных
      'prefer-const': 'error',

      // Требуем правильного порядка импортов
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', ['parent', 'sibling'], 'index'],
          'newlines-between': 'always',
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
        },
      ],

      // Максимальная длина строки
      'max-len': [
        'error',
        {
          code: 100,
          ignoreComments: true,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
        },
      ],
    },
  },
);