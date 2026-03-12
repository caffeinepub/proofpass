/**
 * VerifyPage.tsx — The main ticket verification portal
 *
 * Gate staff use this to check if a ticket is genuine at an event entrance.
 */

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Loader2,
  ScanLine,
  Search,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Page } from "../App";
import type { Event, Ticket } from "../backend.d";
import TicketCard from "../components/TicketCard";
import { useActor } from "../hooks/useActor";

interface VerifyPageProps {
  navigate: (page: Page) => void;
  initialTokenId?: string;
}

type VerifyResult = "valid" | "fraud" | "not_found" | null;

export default function VerifyPage({
  navigate: _navigate,
  initialTokenId,
}: VerifyPageProps) {
  const { actor } = useActor();

  const [tokenId, setTokenId] = useState(initialTokenId ?? "");
  const [result, setResult] = useState<VerifyResult>(null);
  const [verifiedTicket, setVerifiedTicket] = useState<Ticket | null>(null);

  // Pre-fill token from navigation (e.g. after buying)
  useEffect(() => {
    if (initialTokenId) {
      setTokenId(initialTokenId);
    }
  }, [initialTokenId]);

  const { data: events } = useQuery({
    queryKey: ["events"],
    queryFn: () => actor!.getEvents(),
    enabled: !!actor,
  });

  const eventsMap = new Map<string, Event>(
    events?.map((e) => [e.id.toString(), e]) ?? [],
  );

  const verifyMutation = useMutation({
    mutationFn: async (id: string) => {
      const ticket = await actor!.getTicket(id.trim().toUpperCase());
      const isValid = await actor!.verifyTicket(id.trim().toUpperCase());
      return { ticket, isValid };
    },
    onSuccess: ({ ticket, isValid }) => {
      setVerifiedTicket(ticket);
      setResult(isValid ? "valid" : "fraud");
    },
    onError: () => {
      setVerifiedTicket(null);
      setResult("not_found");
    },
  });

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenId.trim() || !actor) return;
    setResult(null);
    setVerifiedTicket(null);
    verifyMutation.mutate(tokenId);
  };

  const handleReset = () => {
    setTokenId("");
    setResult(null);
    setVerifiedTicket(null);
    verifyMutation.reset();
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/30 mb-4">
          <ScanLine className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Ticket Verification</h1>
        <p className="text-muted-foreground">
          Enter the ticket token ID to verify authenticity at the entry gate.
        </p>
      </div>

      <Card className="mb-6 border-border bg-card">
        <CardContent className="pt-6">
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="token-input">
                Ticket Token ID
              </label>
              <Input
                id="token-input"
                placeholder="e.g. PP-A1B2C3D4"
                value={tokenId}
                onChange={(e) => setTokenId(e.target.value.toUpperCase())}
                className="font-mono text-primary bg-input border-border"
                disabled={verifyMutation.isPending}
                data-ocid="verify.input"
              />
              <p className="text-xs text-muted-foreground">
                Token IDs start with &quot;PP-&quot; followed by alphanumeric
                characters.
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                type="submit"
                className="flex-1 glow-cyan"
                disabled={!tokenId.trim() || verifyMutation.isPending || !actor}
                data-ocid="verify.submit_button"
              >
                {verifyMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Verifying on Blockchain...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Verify Ticket
                  </>
                )}
              </Button>
              {result !== null && (
                <Button type="button" variant="outline" onClick={handleReset}>
                  Clear
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {verifyMutation.isPending && (
        <Card
          className="border-primary/30 bg-primary/5"
          data-ocid="verify.loading_state"
        >
          <CardContent className="pt-6 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
            <p className="text-primary font-medium">
              Checking the blockchain ledger...
            </p>
            <p className="text-muted-foreground text-sm mt-1">
              Looking up token {tokenId} in the immutable record
            </p>
          </CardContent>
        </Card>
      )}

      {result === "valid" && verifiedTicket && (
        <div className="space-y-4" data-ocid="verify.success_state">
          <Card className="border-success/50 bg-success/5 glow-green">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-success">
                <ShieldCheck className="w-8 h-8" />
                <div>
                  <div className="text-xl">TICKET VALID</div>
                  <div className="text-sm font-normal text-muted-foreground">
                    Ticket has been scanned and marked as used
                  </div>
                </div>
                <Badge className="ml-auto bg-success/20 text-success border-success/40">
                  ADMITTED
                </Badge>
              </CardTitle>
            </CardHeader>
          </Card>
          <TicketCard
            ticket={{ ...verifiedTicket, isUsed: true }}
            event={eventsMap.get(verifiedTicket.eventId.toString())}
          />
        </div>
      )}

      {result === "fraud" && verifiedTicket && (
        <div className="space-y-4" data-ocid="verify.error_state">
          <Card className="border-destructive/50 bg-destructive/5 glow-red">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-destructive">
                <ShieldX className="w-8 h-8" />
                <div>
                  <div className="text-xl">FRAUD DETECTED</div>
                  <div className="text-sm font-normal text-muted-foreground">
                    This ticket has already been used. Duplicate entry attempt
                    logged.
                  </div>
                </div>
                <Badge className="ml-auto bg-destructive/20 text-destructive border-destructive/40">
                  BLOCKED
                </Badge>
              </CardTitle>
            </CardHeader>
          </Card>
          <TicketCard
            ticket={verifiedTicket}
            event={eventsMap.get(verifiedTicket.eventId.toString())}
          />
        </div>
      )}

      {result === "not_found" && (
        <Card
          className="border-warning/50 bg-warning/5"
          data-ocid="verify.error_state"
        >
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-8 h-8 text-warning flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-warning text-lg">
                  TICKET NOT FOUND
                </h3>
                <p className="text-muted-foreground mt-1">
                  No ticket with token ID{" "}
                  <span className="font-mono text-foreground">{tokenId}</span>{" "}
                  exists in the ProofPass system.
                </p>
                <p className="text-muted-foreground text-sm mt-2">
                  Double-check the token ID and try again, or deny entry.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
