// Single entry point — reads command and delegates, no business logic here
import { runCheck }  from "./src/commands/check.mjs";
import { runSearch } from "./src/commands/search.mjs";
import { runIngest } from "./src/commands/ingest.mjs";
import { runAsk }    from "./src/commands/ask.mjs";
import { runChat }        from "./src/commands/chat.mjs";
import { runAgentCommand } from "./src/commands/agent.mjs";
import { runEval }   from "./src/commands/eval.mjs";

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
  node index.mjs check
  node index.mjs search "<message>"
  node index.mjs ingest
  node index.mjs ask "<question>"
  node index.mjs chat "<message>"
  node index.mjs agent "<message>"
  node index.mjs eval extraction | sql | retrieval | answers | grounding | router | agent`);
    process.exitCode = 1;
}
