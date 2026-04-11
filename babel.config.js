// Use require.resolve() so Metro's transform worker always finds packages
// (string names alone can fail to resolve from the worker process).
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [require.resolve('babel-preset-expo')],
    plugins: [
      [
        require.resolve('babel-plugin-module-resolver'),
        {
          root: ['./'],
          alias: {
            '@': './src',
          },
        },
      ],
      require.resolve('react-native-reanimated/plugin'),
    ],
  };
};
