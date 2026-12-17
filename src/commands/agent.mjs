// Agent command: runs the agent loop and prints a trace + final answer
import { runAgent } from "../features/agent/agent.mjs";

export async function runAgentCommand(message) {
  if (!message?.trim()) {
    console.log("Message likhiye.");
    return;
  }

  const { steps, finalAnswer } = await runAgent(message);

  // Print trace
  let stepNum = 0;
  for (const s of steps) {
    if (s.error) {
      console.log(`  [!] ${s.error}`);
      continue;
    }
    stepNum++;
    console.log(`Step ${stepNum}: call ${s.tool} ${JSON.stringify(s.args)}`);
    const r = s.result;
    if (s.tool === "search_diamonds") {
      const count = r.stones?.length ?? 0;
      console.log(`Step ${stepNum} result: ${count} stone${count !== 1 ? "s" : ""}${r.note ? " — " + r.note : ""}`);
    } else {
      console.log(`Step ${stepNum} result: ${r.refused ? "refused" : "answered"} (refused: ${r.refused})`);
    }
  }
  if (stepNum === 0) console.log("(no tools called)");
  console.log(`\nFinal answer: ${finalAnswer}`);
}
