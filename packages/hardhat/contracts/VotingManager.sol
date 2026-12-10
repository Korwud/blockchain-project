//SPDX-License-Identifier: MIT
pragma solidity >=0.8.0 <0.9.0;

contract VotingManager {

    // Structures for voters, proposals and the survey
    struct Voter {
        uint choice;
        bool voted;
    }

    struct Proposal {
        string name;
        uint voteCount;
        address[] voters;
    }

    struct Survey {
        string name;
        bool ended;
    }


    // Public variables for owner of the survey, voters, proposals and the survey
    address public owner;
    mapping(address => Voter) public voters;
    Proposal[] public proposals;
    Survey public survey;
    Proposal[] public winners;


    // Modifiers for owner-only functions
    modifier isOwner() {
        require(msg.sender == owner, "Caller is not the Owner.");
        _;
    }

    // Modifier for checking if survey already ended
    modifier isSurveyEnded() {
        require(!survey.ended, "The survey has been already ended.");
        _;
    }


    // Event for submitting vote
    event VoteSubmitted(address indexed voter, uint indexed proposal);


    // Function to get proposals count
    function getProposalCount() public view
            returns (uint count)
    {
        return proposals.length;
    }


    // Constructor
    constructor(string memory surveyName, string[] memory proposalNames) {
        require(proposalNames.length > 0, "No proposals provided.");

        owner = msg.sender;

        survey.name = surveyName;

        for (uint i = 0; i < proposalNames.length; i++) {
            proposals.push();

            require(bytes(proposalNames[i]).length > 0, "Empty proposal name.");

            Proposal storage newProposal = proposals[proposals.length - 1];
            newProposal.name = proposalNames[i];
            newProposal.voteCount = 0;
        }
    }


    // Function for voting in the survey
    function voteProposal(uint proposal) external isSurveyEnded {
        Voter storage sender = voters[msg.sender];

        require(!sender.voted, "You have already voted in this survey.");
        require(proposal < proposals.length, "Proposal with this number doesn't exist in the survey.");

        sender.voted = true;
        sender.choice = proposal;

        proposals[proposal].voteCount += 1;
        proposals[proposal].voters.push(msg.sender);

        emit VoteSubmitted(msg.sender, proposal);
    }


    // Function for checking voter's choice
    function checkParticipatorChoice(address participator) public view 
            returns (string memory participatorChoice) 
    {
        Voter storage voter = voters[participator];

        if (!voter.voted) {
            return "This voter didn't made his choice yet.";
        }

        string memory name = proposals[voter.choice].name;
        return name;
    }


    // Function for checking all proposal's voters 
    function checkProposalVoters(uint proposal) public view
            returns (address[] memory proposalVoters)
    {
        require(proposal < proposals.length, "Proposal with this number doesn't exist in the survey.");

        return proposals[proposal].voters;
    }


    
    // Function for closing the survey
    function closeSurvey() public isOwner isSurveyEnded {
        checkWinnerProposal();
        survey.ended = true;
    }


    // Function for checking winners proposals
    function checkWinnerProposal() private {
        uint winnerVoteCount = 0;

        for (uint i = 0; i < proposals.length; i++) {
            if (proposals[i].voteCount > winnerVoteCount) {
                winnerVoteCount = proposals[i].voteCount;
            }
        }

        require(winnerVoteCount > 0, "The survey did not get any votes.");

        delete winners;

        for (uint j = 0; j < proposals.length; j++) {
            if (proposals[j].voteCount == winnerVoteCount) {
                winners.push();

                Proposal storage winner = winners[winners.length - 1];

                winner.name = proposals[j].name;
                winner.voteCount = proposals[j].voteCount;
                winner.voters = proposals[j].voters;
            }
        }
    }


    // Function for getting winners count
    function getWinnersCount() public view returns (uint) {
        return winners.length;
    }


    // Function for getting winner information
    function getWinner(uint index) public view returns (
        string memory name,
        uint voteCount,
        address[] memory winnerVoters
    ) {
        require(index < winners.length, "Winner does not exist.");

        Proposal storage winner = winners[index];

        return (
            winner.name,
            winner.voteCount,
            winner.voters
        );
    }
}