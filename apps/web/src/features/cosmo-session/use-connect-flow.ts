import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { orpc } from "@/lib/orpc";
import { errorReason } from "@/lib/orpc-error";

import {
  clockTick,
  connected,
  type FlowState,
  isPolling,
  minting,
  pollRefused,
  pollResult,
  refused,
  started,
  submitting,
} from "./connect-flow";
import { cosmoSessionsOptions, QR_POLL_MS } from "./queries";

export function useConnectFlow() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<FlowState>(minting);
  const [now, setNow] = useState(Date.now);
  const [attempt, setAttempt] = useState(0);
  const attemptId = useRef(0);
  const [seenPoll, setSeenPoll] = useState(0);
  const [seenPollError, setSeenPollError] = useState(0);

  const view = clockTick(state, now);
  const polling = open && isPolling(view);

  const counting = view.kind === "qr" || view.kind === "code" || view.kind === "wrongCode";
  useEffect(() => {
    if (!open || !counting) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [open, counting]);

  const mint = useMutation(orpc.cosmoSession.qrStart.mutationOptions({ gcTime: 0 }));
  const certify = useMutation(
    orpc.cosmoSession.qrCertify.mutationOptions({
      gcTime: 0,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: cosmoSessionsOptions.queryKey }),
    }),
  );

  const poll = useQuery({
    ...orpc.cosmoSession.qrPoll.queryOptions({
      staleTime: 0,
      gcTime: 0,
      retry: false,
      enabled: polling,
      refetchInterval: QR_POLL_MS,
    }),
    queryKey: [...orpc.cosmoSession.qrPoll.key(), attempt],
  });

  if (poll.data && poll.dataUpdatedAt !== seenPoll) {
    setSeenPoll(poll.dataUpdatedAt);
    setState(pollResult(state, poll.data, poll.dataUpdatedAt));
  }
  if (poll.error && poll.errorUpdatedAt !== seenPollError) {
    setSeenPollError(poll.errorUpdatedAt);
    setState(pollRefused(state, errorReason(poll.error).reason));
  }

  function start() {
    const mine = ++attemptId.current;
    setOpen(true);
    setState(minting());
    setNow(Date.now());
    setAttempt((current) => current + 1);
    mint.mutate(undefined, {
      onSuccess: (result) => {
        if (attemptId.current === mine) setState(started(result, Date.now()));
      },
      onError: (error) => {
        if (attemptId.current === mine) setState(refused(minting(), errorReason(error).reason));
      },
    });
  }

  function submit(otp: number) {
    const mine = attemptId.current;
    setState(submitting(view));
    certify.mutate(
      { otp },
      {
        onSuccess: ({ nickname }) => {
          if (attemptId.current === mine) setState(connected(nickname));
        },
        onError: (error) => {
          if (attemptId.current === mine) {
            setState((prev) => refused(prev, errorReason(error).reason));
          }
        },
      },
    );
  }

  return {
    open,
    close: () => {
      attemptId.current++;
      setOpen(false);
    },
    start,
    submit,
    view,
    now,
  };
}

export type ConnectFlow = ReturnType<typeof useConnectFlow>;
