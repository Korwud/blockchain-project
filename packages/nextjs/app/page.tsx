"use client";

import { useCallback, useEffect, useState } from "react";
import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";

type ProposalCardProps = {
  index: number;
  selected: boolean;
  disabled: boolean;
  totalVotes: number;
  onSelect: (index: number) => void;
  onVoteCount: (index: number, count: number) => void;
  onProposalName: (index: number, name: string) => void;
};

const ProposalCard = ({
  index,
  selected,
  disabled,
  totalVotes,
  onSelect,
  onVoteCount,
  onProposalName,
}: ProposalCardProps) => {
  const { data, isLoading } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "proposals",
    args: [BigInt(index)],
  });

  // Получение адресов проголосовавших за этот вариант
  const { data: votersData, isLoading: isVotersLoading } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "checkProposalVoters",
    args: [BigInt(index)],
  });

  const [showVoters, setShowVoters] = useState(false);

  const proposal = data as readonly [string, bigint] | undefined;
  const name = proposal?.[0] ?? `Вариант ${index + 1}`;
  const votes = Number(proposal?.[1] ?? 0n);

  const voters = (votersData as readonly string[] | undefined) ?? [];

  useEffect(() => {
    if (proposal) {
      onVoteCount(index, votes);
      onProposalName(index, name);
    }
  }, [index, votes, name, proposal, onVoteCount, onProposalName]);

  const percentage = totalVotes > 0 ? (votes / totalVotes) * 100 : 0;

  return (
    <div
      className={`block p-4 rounded-xl border-2 transition-all ${disabled ? "opacity-75" : "hover:border-primary"} ${
        selected ? "border-primary bg-primary/10" : "border-base-300 bg-base-100"
      }`}
    >
      <div className="flex items-center gap-3">
        <input
          type="radio"
          name="voting-option"
          className="radio radio-primary"
          checked={selected}
          disabled={disabled || isLoading}
          onChange={() => onSelect(index)}
        />

        <span className="font-semibold text-lg flex-1">{isLoading ? "Загрузка..." : name}</span>

        <span className="badge badge-primary badge-outline">{votes} голосов</span>
      </div>

      <div className="mt-4">
        <div className="w-full bg-base-300 rounded-full h-2.5 overflow-hidden">
          <div
            className="bg-primary h-2.5 rounded-full transition-all duration-500"
            style={{ width: `${percentage}%` }}
          />
        </div>

        <p className="text-right text-sm text-base-content/60 mt-1">{percentage.toFixed(1)}%</p>
      </div>

      <div className="mt-3">
        <button
          type="button"
          className="btn btn-outline btn-sm w-full"
          onClick={() => setShowVoters(previous => !previous)}
        >
          {showVoters ? "Скрыть проголосовавших" : "Посмотреть проголосовавших"}
        </button>
      </div>

      {showVoters && (
        <div className="mt-4 p-3 rounded-lg bg-base-200">
          <h3 className="font-semibold mb-2">Адреса проголосовавших:</h3>

          {isVotersLoading ? (
            <p className="text-sm">Загрузка адресов...</p>
          ) : voters.length === 0 ? (
            <p className="text-sm text-base-content/60">Пока никто не проголосовал за этот вариант.</p>
          ) : (
            <div className="space-y-2">
              {voters.map((voter, voterIndex) => (
                <div key={`${voter}-${voterIndex}`} className="text-sm break-all p-2 rounded bg-base-100">
                  <span className="text-base-content/50 mr-2">{voterIndex + 1}.</span>
                  {voter}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

type WinnerCardProps = {
  index: number;
};

const WinnerCard = ({ index }: WinnerCardProps) => {
  const { data, isLoading } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "getWinner",
    args: [BigInt(index)],
  });

  const winner = data as readonly [string, bigint, readonly string[]] | undefined;

  const name = winner?.[0] ?? "";
  const votes = Number(winner?.[1] ?? 0n);

  if (isLoading) {
    return <p className="text-sm">Загрузка информации о победителе...</p>;
  }

  if (!winner) return null;

  return (
    <div className="p-3 rounded-lg bg-base-200">
      <div className="flex justify-between items-center gap-3">
        <strong>{name}</strong>

        <span className="badge badge-success badge-outline">{votes} голосов</span>
      </div>
    </div>
  );
};

const Home: NextPage = () => {
  const { address: connectedAddress, isConnected } = useAccount();

  const [selectedProposal, setSelectedProposal] = useState<number | null>(null);

  const [voteCounts, setVoteCounts] = useState<Record<number, number>>({});
  const [proposalNames, setProposalNames] = useState<Record<number, string>>({});

  const [txStatus, setTxStatus] = useState<"idle" | "success" | "error">("idle");

  const [txMessage, setTxMessage] = useState("");

  useEffect(() => {
    setTxStatus("idle");
    setTxMessage("");
    setSelectedProposal(null);
  }, [connectedAddress]);

  // Получение количества вариантов
  const { data: proposalCountData } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "getProposalCount",
  });

  const proposalCount = Number(proposalCountData ?? 0n);

  // Получение владельца контракта
  const { data: ownerData } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "owner",
  });

  // Получение состояния опроса
  const { data: surveyData } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "survey",
  });

  // Проверка, голосовал ли подключённый адрес
  const { data: voterData } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "voters",
    args: [connectedAddress!],
  });

  // Получение названия выбранного пользователем варианта
  const { data: voterChoiceData } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "checkParticipatorChoice",
    args: [connectedAddress!],
  });

  // Получение количества победителей из смарт-контракта
  const { data: winnersCountData } = useScaffoldReadContract({
    contractName: "VotingManager",
    functionName: "getWinnersCount",
  });

  const winnersCount = Number(winnersCountData ?? 0n);

  // Подготовка функции отправки транзакций
  const { writeContractAsync, isMining } = useScaffoldWriteContract({
    contractName: "VotingManager",
  });

  const voterInfo = voterData as readonly [bigint, boolean] | undefined;

  const hasVoted = Boolean(voterInfo?.[1]);

  const surveyName = surveyData?.[0] ?? "";
  const isSurveyEnded = surveyData?.[1] ?? false;

  const ownerAddress = ownerData as string | undefined;

  const isOwner = Boolean(connectedAddress) && ownerAddress?.toLowerCase() === connectedAddress?.toLowerCase();

  const totalVotes = Object.values(voteCounts).reduce((sum, count) => sum + count, 0);

  // Обновление количества голосов для каждого варианта
  const handleVoteCount = useCallback((index: number, count: number) => {
    setVoteCounts(previous => {
      if (previous[index] === count) return previous;

      return {
        ...previous,
        [index]: count,
      };
    });
  }, []);

  const handleProposalName = useCallback((index: number, name: string) => {
    setProposalNames(previous => {
      if (previous[index] === name) return previous;

      return {
        ...previous,
        [index]: name,
      };
    });
  }, []);

  // Отправка голоса
  const handleVote = async () => {
    if (selectedProposal === null || !isConnected || hasVoted || isSurveyEnded) {
      return;
    }

    try {
      setTxStatus("idle");
      setTxMessage("Ожидание подтверждения транзакции...");

      await writeContractAsync({
        functionName: "voteProposal",
        args: [BigInt(selectedProposal)],
      });

      setTxStatus("success");
      setTxMessage("Ваш голос успешно зарегистрирован!");

      setSelectedProposal(null);
    } catch (error) {
      console.error("Voting error:", error);

      setTxStatus("error");
      setTxMessage(error instanceof Error ? error.message : "Не удалось выполнить голосование.");
    }
  };

  // Закрытие опроса владельцем
  const handleCloseSurvey = async () => {
    if (!isOwner || isSurveyEnded || totalVotes === 0) {
      return;
    }

    const confirmed = window.confirm("Вы действительно хотите завершить опрос? Это действие необратимо.");

    if (!confirmed) return;

    try {
      setTxStatus("idle");
      setTxMessage("Завершение опроса...");

      await writeContractAsync({
        functionName: "closeSurvey",
      });

      setTxStatus("success");
      setTxMessage("Опрос успешно завершён!");
    } catch (error) {
      console.error("Closing survey error:", error);

      setTxStatus("error");
      setTxMessage(error instanceof Error ? error.message : "Не удалось завершить опрос.");
    }
  };

  return (
    <main className="min-h-screen bg-base-200 px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <section className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="bg-primary text-primary-content p-4 rounded-2xl">
              <span className="text-3xl">🗳️</span>
            </div>
          </div>

          <h1 className="text-4xl font-bold">Online Voting</h1>

          <p className="text-base-content/60">Децентрализованная система онлайн-голосования</p>
        </section>

        <section className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <h2 className="card-title">Ваш кошелёк</h2>

            {isConnected ? (
              <div className="flex flex-col gap-2">
                <p className="text-success font-medium">✓ Кошелёк подключён</p>

                <p className="text-sm break-all">{connectedAddress}</p>
              </div>
            ) : (
              <p className="text-base-content/60">Подключите MetaMask через кнопку в верхней панели.</p>
            )}
          </div>
        </section>

        <section className="card bg-base-100 shadow-xl">
          <div className="card-body space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="card-title text-2xl">{surveyName || "Голосование"}</h2>

              {isSurveyEnded ? (
                <span className="badge badge-error badge-lg">Завершено</span>
              ) : (
                <span className="badge badge-success badge-lg">Активно</span>
              )}
            </div>

            <p className="text-base-content/60">
              Выберите один вариант. Каждый адрес может проголосовать только один раз.
            </p>

            {!isConnected && (
              <div className="alert alert-info">
                <span>Для участия необходимо подключить кошелёк.</span>
              </div>
            )}

            {isConnected && hasVoted && (
              <div className="alert alert-success">
                <span>
                  Вы уже проголосовали за: <strong>{String(voterChoiceData ?? "Ваш выбор")}</strong>
                </span>
              </div>
            )}

            {proposalCount === 0 ? (
              <p className="text-center py-6">Загрузка вариантов голосования...</p>
            ) : (
              <div className="space-y-4">
                {Array.from({ length: proposalCount }, (_, index) => (
                  <ProposalCard
                    key={index}
                    index={index}
                    selected={selectedProposal === index}
                    disabled={!isConnected || hasVoted || isSurveyEnded || isMining}
                    totalVotes={totalVotes}
                    onSelect={setSelectedProposal}
                    onVoteCount={handleVoteCount}
                    onProposalName={handleProposalName}
                  />
                ))}
              </div>
            )}

            <button
              className="btn btn-primary btn-lg w-full"
              disabled={
                !isConnected ||
                hasVoted ||
                isSurveyEnded ||
                selectedProposal === null ||
                isMining ||
                proposalCount === 0
              }
              onClick={handleVote}
            >
              {isMining ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  Обработка транзакции...
                </>
              ) : (
                "Проголосовать"
              )}
            </button>
          </div>
        </section>

        <section className="card bg-base-100 shadow-xl">
          <div className="card-body space-y-4">
            <h2 className="card-title text-2xl">Результаты голосования</h2>

            <div className="flex justify-between items-center">
              <span className="text-base-content/60">Всего голосов</span>

              <span className="text-3xl font-bold text-primary">{totalVotes}</span>
            </div>

            {isSurveyEnded && winnersCount > 0 && (
              <div className="alert alert-success">
                <div className="w-full space-y-3">
                  <strong>{winnersCount > 1 ? "Победители:" : "Победитель:"}</strong>

                  <div className="space-y-2 mt-3">
                    {Array.from({ length: winnersCount }, (_, index) => (
                      <WinnerCard key={index} index={index} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-base-content/50">Результаты обновляются при поступлении новых блоков.</p>
          </div>
        </section>

        {isOwner && (
          <section className="card bg-base-100 shadow-xl">
            <div className="card-body space-y-3">
              <h2 className="card-title">Управление опросом</h2>

              <p className="text-sm text-base-content/60">Вы подключены как владелец смарт-контракта.</p>

              <button
                className="btn btn-error"
                disabled={isSurveyEnded || isMining || totalVotes === 0}
                onClick={handleCloseSurvey}
              >
                {isMining ? "Обработка..." : "Завершить опрос"}
              </button>

              {totalVotes === 0 && !isSurveyEnded && (
                <p className="text-xs text-base-content/50">Для завершения необходимо хотя бы одно голосование.</p>
              )}
            </div>
          </section>
        )}

        {txMessage && (
          <div
            className={`alert ${
              txStatus === "success" ? "alert-success" : txStatus === "error" ? "alert-error" : "alert-info"
            }`}
          >
            <span className="break-all">
              {txStatus === "success" && "✓ "}
              {txStatus === "error" && "✕ "}
              {txMessage}
            </span>
          </div>
        )}

        <footer className="text-center text-sm text-base-content/50 py-4">Online Voting DApp</footer>
      </div>
    </main>
  );
};

export default Home;
