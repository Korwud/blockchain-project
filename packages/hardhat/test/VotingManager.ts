import { expect } from "chai";
import { network } from "hardhat";
import type { Abi_VotingManager } from "../generated/abis/VotingManager.js";
import { loadAndExecuteDeploymentsFromFiles } from "../rocketh/environment.js";

const { provider, networkHelpers, ethers } = await network.create();

async function deployFixture() {
  const env = await loadAndExecuteDeploymentsFromFiles({ provider });

  const { address, abi } = env.get<Abi_VotingManager>("VotingManager");
  const votingManager = await ethers.getContractAt(abi, address);

  return { env, votingManager };
}

describe("VotingManager", function () {
  describe("Deployment", function () {
    it("Should deploy with the correct owner", async function () {
      const { votingManager } = await networkHelpers.loadFixture(deployFixture);

      const [owner] = await ethers.getSigners();

      expect(await votingManager.owner()).to.equal(owner.address);
    });
  });

  describe("Voting", function () {
    it("Should register a vote", async function () {
      const { votingManager } = await networkHelpers.loadFixture(deployFixture);

      await votingManager.voteProposal(0);

      const proposal = await votingManager.proposals(0);
      expect(proposal.voteCount).to.equal(1n);
    });

    it("Should emit VoteSubmitted event", async function () {
      const { votingManager } = await networkHelpers.loadFixture(deployFixture);

      const [voter] = await ethers.getSigners();

      await expect(votingManager.voteProposal(0)).to.emit(votingManager, "VoteSubmitted").withArgs(voter.address, 0);
    });

    it("Should not allow voting twice", async function () {
      const { votingManager } = await networkHelpers.loadFixture(deployFixture);

      await votingManager.voteProposal(0);

      await expect(votingManager.voteProposal(1)).to.be.revertedWith("You have already voted in this survey.");
    });
  });
});
