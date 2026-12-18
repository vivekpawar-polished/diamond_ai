import { runCheck }        from "../src/commands/check.js";
import { runSearch }       from "../src/commands/search.js";
import { runIngest }       from "../src/commands/ingest.js";
import { runAsk }          from "../src/commands/ask.js";
import { runChat }         from "../src/commands/chat.js";
import { runAgentCommand } from "../src/commands/agent.js";
import { runEval }         from "../src/commands/eval.js";

const [cmd, arg] = process.argv.slice(2);

switch (cmd) {
  case "check":  await runCheck(); break;
  case "search": await runSearch(arg); break;
  case "ingest": await runIngest(); break;
  case "ask":    await runAsk(arg); break;
  case "chat":   await runChat(arg); break;
  case "agent":  await runAgentCommand(arg); break;
  case "eval":   await runEval(arg); break;
  default:
    console.log(`Usage:
  npx ts-node cli/index.ts check
  npx ts-node cli/index.ts search "<message>"
  npx ts-node cli/index.ts ingest
  npx ts-node cli/index.ts ask "<question>"
  npx ts-node cli/index.ts chat "<message>"
  npx ts-node cli/index.ts agent "<message>"
  npx ts-node cli/index.ts eval extraction | sql | retrieval | answers | grounding | router | agent`);
    process.exitCode = 1;
}
