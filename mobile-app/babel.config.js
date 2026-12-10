module.exports = function (api) {
  api.cache(true);
  const isProd = process.env.NODE_ENV === 'production';

  return {
    presets: ['babel-preset-expo'],
    plugins: [
      ...(process.env.NODE_ENV === 'test' ? ['@babel/plugin-transform-dynamic-import'] : []),
      ...(isProd ? [stripConsoleInProdPlugin] : []),
    ],
  };
};

/**
 * Strips console.* calls in production builds so internal details are never leaked.
 */
function stripConsoleInProdPlugin({ types: t }) {
  return {
    name: 'strip-console-in-prod',
    visitor: {
      CallExpression(path) {
        const callee = path.get('callee');
        if (callee.isMemberExpression() && callee.get('object').isIdentifier({ name: 'console' })) {
          if (path.parentPath.isExpressionStatement()) {
            path.parentPath.remove();
          } else {
            path.replaceWith(t.identifier('undefined'));
          }
        }
      },
    },
  };
}
