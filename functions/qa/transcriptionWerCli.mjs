import { calculateWordErrorRate } from "./transcriptionWer.ts";

const [, , reference, hypothesis, ...extra] = process.argv;
if (reference === undefined || hypothesis === undefined || extra.length > 0) {
  console.error(
    'Usage: node --experimental-strip-types functions/qa/transcriptionWerCli.mjs "<reference>" "<hypothesis>"',
  );
  process.exitCode = 2;
} else {
  console.log(JSON.stringify(calculateWordErrorRate(reference, hypothesis), null, 2));
}
