import { deployScript, artifacts } from "../rocketh/deploy.js";

export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;

    await env.deploy("VotingManager", {
      account: deployer,
      artifact: artifacts.VotingManager,
      args: [["Вариант 1", "Вариант 2", "Вариант 3"]],
    });
  },
  {
    tags: ["VotingManager"],
  },
);
