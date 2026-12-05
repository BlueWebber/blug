import { createInterface } from "node:readline";
import { Writable } from "node:stream";

// Asks each question in turn. Lines come from readline's async iterator,
// which buffers them, so piped input with several lines works too.
export const promptHidden = async (queries: string[]): Promise<string[]> => {
  let muted = false;
  // readline echoes typed characters through `output`; drop them while muted.
  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) {
        process.stdout.write(chunk, encoding);
      }
      callback();
    },
  });
  const rl = createInterface({
    input: process.stdin,
    output,
    terminal: Boolean(process.stdin.isTTY),
  });
  const lines = rl[Symbol.asyncIterator]();

  const answers: string[] = [];
  try {
    for (const query of queries) {
      process.stdout.write(query);
      muted = true;
      const line = await lines.next();
      muted = false;
      process.stdout.write("\n");
      if (line.done) {
        throw new Error("No password given on stdin");
      }
      answers.push(line.value);
    }
  } finally {
    muted = false;
    rl.close();
  }
  return answers;
};
