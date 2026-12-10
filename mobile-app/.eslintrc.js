module.exports = {
  root: true,
  extends: ['expo', 'plugin:security/recommended-legacy', 'plugin:react-native-a11y/all'],
  plugins: ['react-native', 'react-native-a11y', 'security'],
  env: {
    jest: true,
    node: true,
  },
  settings: {
    'import/resolver': {
      typescript: {
        alwaysTryTypes: true,
        project: './tsconfig.json',
      },
      node: {
        extensions: ['.js', '.jsx', '.ts', '.tsx'],
      },
    },
  },
  ignorePatterns: [
    'node_modules/',
    '.expo/',
    'dist/',
    'web-build/',
    'coverage/',
    'babel.config.js',
    'jest.config.js',
    'jest.setup.ts',
  ],
  rules: {
    'no-console': 'error',
    'react-native/no-unused-styles': 'error',
    'react-native/no-inline-styles': 'error',
    'react-native/no-color-literals': 'error',
    'react-native/no-single-element-style-arrays': 'error',
    'react-native-a11y/has-accessibility-hint': 'off',
  },
  overrides: [
    {
      files: ['src/theme/tokens.ts'],
      rules: {
        'react-native/no-color-literals': 'off',
      },
    },
  ],
};
