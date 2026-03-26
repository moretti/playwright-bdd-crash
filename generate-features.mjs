import fs from 'node:fs';
import path from 'node:path';

const FEATURE_COUNT = 300;
const SCENARIOS_PER_FEATURE = 20;
const STEPS_PER_SCENARIO = 10;
const PROJECT_COUNT = 25;

// Lorem ipsum fragments for unique content
const subjects = [
  'the user', 'the admin', 'a visitor', 'the system', 'the application',
  'the service', 'the database', 'the cache', 'the queue', 'the scheduler',
  'the worker', 'the monitor', 'the gateway', 'the proxy', 'the handler',
];

const actions = [
  'processes the request', 'validates the input', 'updates the record',
  'sends a notification', 'creates a new entry', 'deletes the resource',
  'fetches the data', 'transforms the payload', 'encrypts the message',
  'decrypts the response', 'logs the event', 'caches the result',
  'queues the task', 'retries the operation', 'rolls back the transaction',
];

const outcomes = [
  'the response status is 200', 'the record is persisted',
  'the notification is delivered', 'the cache is invalidated',
  'the log entry is created', 'the event is emitted',
  'the transaction is committed', 'the data is consistent',
  'the error is handled gracefully', 'the metric is recorded',
  'the audit trail is updated', 'the session is refreshed',
  'the token is regenerated', 'the rate limit is enforced',
  'the circuit breaker is triggered',
];

function pick(arr, seed) {
  return arr[seed % arr.length];
}

function generateFeature(index) {
  let content = `Feature: Feature module ${index} - comprehensive test suite\n\n`;

  for (let s = 0; s < SCENARIOS_PER_FEATURE; s++) {
    const scenarioSeed = index * 1000 + s;
    content += `  Scenario: Scenario ${index}_${s} - ${pick(actions, scenarioSeed)} workflow\n`;

    for (let step = 0; step < STEPS_PER_SCENARIO; step++) {
      const stepSeed = scenarioSeed * 100 + step;
      if (step < STEPS_PER_SCENARIO - 2) {
        content += `    Given ${pick(subjects, stepSeed)} is initialized with context ${index}_${s}_${step}\n`;
      } else if (step === STEPS_PER_SCENARIO - 2) {
        content += `    When ${pick(subjects, stepSeed + 2)} ${pick(actions, stepSeed + 3)} for item ${index}_${s}_${step}\n`;
      } else {
        content += `    Then ${pick(outcomes, stepSeed)} for case ${index}_${s}_${step}\n`;
      }
    }
    content += '\n';
  }

  return content;
}

function generateSteps() {
  let content = `import { Given, When, Then } from './fixtures.ts';\n\n`;

  // Catch-all step definitions that match everything
  content += `Given('{} is initialized with context {}', async ({}) => {\n  // setup\n});\n\n`;

  for (const action of actions) {
    content += `When('{} ${action} for item {}', async ({}) => {\n  // action\n});\n\n`;
  }

  for (const outcome of outcomes) {
    content += `Then('${outcome} for case {}', async ({}) => {\n  // verify\n});\n\n`;
  }

  return content;
}

function generateFixtures() {
  return `import { test as base, createBdd } from 'playwright-bdd';

export const test = base;
export const { Given, When, Then } = createBdd(test);
`;
}

function generatePlaywrightConfig() {
  let config = `import { defineConfig } from '@playwright/test';\nimport { defineBddProject } from 'playwright-bdd';\n\n`;

  const dirs = [];
  for (let p = 0; p < PROJECT_COUNT; p++) {
    const start = Math.floor((p * FEATURE_COUNT) / PROJECT_COUNT);
    const end = Math.floor(((p + 1) * FEATURE_COUNT) / PROJECT_COUNT);
    const dirName = `project-${p}`;
    dirs.push({ dirName, start, end, index: p });

    config += `const project${p} = defineBddProject({\n`;
    config += `  name: '${dirName}',\n`;
    config += `  features: 'features/${dirName}/*.feature',\n`;
    config += `  steps: 'steps/*.ts',\n`;
    config += `});\n\n`;
  }

  config += `export default defineConfig({\n  projects: [\n`;
  for (let p = 0; p < PROJECT_COUNT; p++) {
    config += `    { ...project${p} },\n`;
  }
  config += `  ],\n});\n`;

  return { config, dirs };
}

// --- Main ---

console.log(`Generating ${FEATURE_COUNT} feature files across ${PROJECT_COUNT} projects...`);

const { config, dirs } = generatePlaywrightConfig();

// Create feature directories and files
let featureIndex = 0;
for (const { dirName, start, end } of dirs) {
  const dir = path.join('features', dirName);
  fs.mkdirSync(dir, { recursive: true });

  for (let i = start; i < end; i++) {
    const filePath = path.join(dir, `feature_${i}.feature`);
    fs.writeFileSync(filePath, generateFeature(i));
    featureIndex++;
  }
}
console.log(`  Created ${featureIndex} feature files`);

// Create steps
fs.mkdirSync('steps', { recursive: true });
fs.writeFileSync('steps/index.ts', generateSteps());
fs.writeFileSync('steps/fixtures.ts', generateFixtures());
console.log('  Created step definitions');

// Create config
fs.writeFileSync('playwright.config.ts', config);
console.log('  Created playwright.config.ts');

console.log('\nDone! Run: npx bddgen');
