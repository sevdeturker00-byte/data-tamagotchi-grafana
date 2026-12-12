module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/packages', '<rootDir>/plugins'],
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  moduleNameMapper: {
    '^@tamagotchi/ai-engine$': '<rootDir>/packages/ai-engine/src/index.ts',
    '^@grafana/data$': '<rootDir>/scripts/grafanaDataMock.js',
    '\\.(css|less|scss)$': '<rootDir>/scripts/styleMock.js',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.base.json',
      },
    ],
  },
};
