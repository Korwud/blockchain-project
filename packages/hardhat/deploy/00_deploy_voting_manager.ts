import { deployScript, artifacts } from "../rocketh/deploy.js";

export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;

    await env.deploy("VotingManager", {
      account: deployer,
      artifact: artifacts.VotingManager,
      args: [
        "Какая цвет шерсти у котов самый интересный/красивый/милый?",
        ["Белый", "Чёрный", "Рыжий", "Серый", "Пятнистый", "Черепаховый"],
      ],
    });
  },
  {
    tags: ["VotingManager"],
  },
);
