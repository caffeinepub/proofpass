/**
 * QRScanPage.tsx — QR Code Scanner for ticket verification
 *
 * Gate staff point the camera at a ticket QR code to instantly verify
 * its authenticity. Falls back to manual token input if camera unavailable.
 */

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Camera,
  CameraOff,
  FlipHorizontal,
  Loader2,
  ScanLine,
  Search,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Page } from "../App";
import type { Event, Ticket } from "../backend.d";
import TicketCard from "../components/TicketCard";
import { useActor } from "../hooks/useActor";
import { useQRScanner } from "../qr-code/useQRScanner";

interface QRScanPageProps {
  navigate: (page: Page) => void;
}

type VerifyResult = "valid" | "fraud" | "not_found" | null;

// Extract token ID from scanned QR data
function extractTokenId(data: string): string | null {
  // Ticket QR codes encode the token ID directly (e.g. "PP-A1B2C3D4")
  const match = data.match(/PP-[A-Z0-9]+/);
  return match ? match[0] : null;
}

export default function QRScanPage({ navigate: _navigate }: QRScanPageProps) {
  const { actor } = useActor();
  const [manualToken, setManualToken] = useState("");
  const [result, setResult] = useState<VerifyResult>(null);
  const [verifiedTicket, setVerifiedTicket] = useState<Ticket | null>(null);
  const [scannedTokenId, setScannedTokenId] = useState<string | null>(null);
  const lastProcessedRef = useRef<string>("");

  const scanner = useQRScanner({
    facingMode: "environment",
    width: 1280,
    height: 720,
  });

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

  // Auto-verify when QR code is scanned
  useEffect(() => {
    const latest = scanner.qrResults[0];
    if (!latest || !actor) return;
    if (latest.data === lastProcessedRef.current) return;

    const tokenId = extractTokenId(latest.data);
    if (!tokenId) return;

    lastProcessedRef.current = latest.data;
    setScannedTokenId(tokenId);
    setResult(null);
    setVerifiedTicket(null);
    verifyMutation.mutate(tokenId);
  }, [scanner.qrResults, actor, verifyMutation.mutate]);

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim() || !actor) return;
    setScannedTokenId(manualToken.trim().toUpperCase());
    setResult(null);
    setVerifiedTicket(null);
    verifyMutation.mutate(manualToken);
  };

  const handleReset = () => {
    setResult(null);
    setVerifiedTicket(null);
    setScannedTokenId(null);
    setManualToken("");
    lastProcessedRef.current = "";
    verifyMutation.reset();
    scanner.clearResults();
  };

  return (
    <div className="container mx-auto px-4 py-10 max-w-2xl">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/30 mb-4">
          <ScanLine className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-2">QR Code Scanner</h1>
        <p className="text-muted-foreground">
          Scan a ticket QR code with your camera for instant verification.
        </p>
      </div>

      {/* Camera Scanner */}
      <Card className="mb-6 border-border bg-card overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Camera className="w-4 h-4 text-primary" />
            Camera Scanner
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Video viewport */}
          <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden">
            <video
              ref={scanner.videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <canvas ref={scanner.canvasRef} className="hidden" />

            {/* Scan overlay when active */}
            {scanner.isActive && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative w-56 h-56">
                  {/* Corner markers */}
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-primary rounded-tl" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-primary rounded-tr" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-primary rounded-bl" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-primary rounded-br" />
                  {/* Scan line */}
                  {scanner.isScanning && (
                    <div className="absolute inset-x-0 h-0.5 bg-primary/80 top-1/2 animate-scan-line" />
                  )}
                </div>
              </div>
            )}

            {/* Idle state */}
            {!scanner.isActive && !scanner.isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <CameraOff className="w-12 h-12 opacity-40" />
                <p className="text-sm">Camera is off</p>
              </div>
            )}

            {/* Loading state */}
            {scanner.isLoading && (
              <div
                className="absolute inset-0 flex flex-col items-center justify-center gap-3"
                data-ocid="scanner.loading_state"
              >
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Starting camera...
                </p>
              </div>
            )}

            {/* Error state */}
            {scanner.error && (
              <div
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center"
                data-ocid="scanner.error_state"
              >
                <AlertCircle className="w-10 h-10 text-destructive" />
                <p className="text-sm text-destructive font-medium">
                  {scanner.error.message}
                </p>
                <Button size="sm" variant="outline" onClick={scanner.retry}>
                  Retry
                </Button>
              </div>
            )}
          </div>

          {/* Scanned result banner */}
          {scannedTokenId && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 border border-primary/30">
              <ScanLine className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="text-sm text-muted-foreground">Scanned:</span>
              <span className="font-mono text-sm text-primary font-semibold">
                {scannedTokenId}
              </span>
            </div>
          )}

          {/* Controls */}
          <div className="flex gap-2">
            {!scanner.isScanning ? (
              <Button
                className="flex-1 glow-cyan"
                onClick={scanner.startScanning}
                disabled={scanner.isLoading || !scanner.isReady}
                data-ocid="scanner.primary_button"
              >
                {scanner.isLoading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4 mr-2" />
                )}
                Start Scanning
              </Button>
            ) : (
              <Button
                className="flex-1"
                variant="outline"
                onClick={scanner.stopScanning}
                data-ocid="scanner.secondary_button"
              >
                <CameraOff className="w-4 h-4 mr-2" />
                Stop Scanning
              </Button>
            )}

            <Button
              variant="outline"
              size="icon"
              onClick={scanner.switchCamera}
              disabled={!scanner.isActive}
              title="Switch camera"
              data-ocid="scanner.toggle"
            >
              <FlipHorizontal className="w-4 h-4" />
            </Button>

            {result !== null && (
              <Button variant="ghost" onClick={handleReset}>
                Clear
              </Button>
            )}
          </div>

          {!scanner.isReady && !scanner.isLoading && (
            <p className="text-xs text-muted-foreground text-center">
              Camera not available in this browser. Use manual entry below.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Manual fallback */}
      <Card className="mb-6 border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Search className="w-4 h-4 text-primary" />
            Manual Token Entry
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleManualVerify} className="flex gap-2">
            <Input
              placeholder="e.g. PP-A1B2C3D4"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value.toUpperCase())}
              className="font-mono text-primary bg-input border-border flex-1"
              disabled={verifyMutation.isPending}
              data-ocid="scanner.input"
            />
            <Button
              type="submit"
              disabled={
                !manualToken.trim() || verifyMutation.isPending || !actor
              }
              data-ocid="scanner.submit_button"
            >
              {verifyMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Loading */}
      {verifyMutation.isPending && (
        <Card
          className="border-primary/30 bg-primary/5 mb-4"
          data-ocid="scanner.loading_state"
        >
          <CardContent className="pt-6 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
            <p className="text-primary font-medium">
              Checking the blockchain ledger...
            </p>
            <p className="text-muted-foreground text-sm mt-1">
              Verifying token {scannedTokenId}
            </p>
          </CardContent>
        </Card>
      )}

      {/* VALID */}
      {result === "valid" && verifiedTicket && (
        <div className="space-y-4" data-ocid="scanner.success_state">
          <Card className="border-success/50 bg-success/5 glow-green">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-success">
                <ShieldCheck className="w-8 h-8" />
                <div>
                  <div className="text-xl">TICKET VALID</div>
                  <div className="text-sm font-normal text-muted-foreground">
                    Ticket scanned and marked as used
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

      {/* FRAUD */}
      {result === "fraud" && verifiedTicket && (
        <div className="space-y-4" data-ocid="scanner.error_state">
          <Card className="border-destructive/50 bg-destructive/5 glow-red">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-destructive">
                <ShieldX className="w-8 h-8" />
                <div>
                  <div className="text-xl">FRAUD DETECTED</div>
                  <div className="text-sm font-normal text-muted-foreground">
                    This ticket has already been used. Duplicate entry blocked.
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

      {/* NOT FOUND */}
      {result === "not_found" && (
        <Card
          className="border-warning/50 bg-warning/5"
          data-ocid="scanner.error_state"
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
                  <span className="font-mono text-foreground">
                    {scannedTokenId}
                  </span>{" "}
                  exists in the ProofPass system.
                </p>
                <p className="text-muted-foreground text-sm mt-2">
                  Deny entry.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
