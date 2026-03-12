/**
 * BuyPage.tsx — Public ticket purchasing flow
 *
 * 3-step flow:
 * 1. Browse events → pick one
 * 2. Fill in details → submit purchase
 * 3. See ticket confirmation with Token ID + QR code
 */

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Page } from "../App";
import type { Event, Ticket as ITicket } from "../backend.d";
import TicketCard from "../components/TicketCard";
import { useActor } from "../hooks/useActor";

interface BuyPageProps {
  navigate: (page: Page, tokenId?: string) => void;
}

type Step = "browse" | "form" | "success";

function generateSeatNumber(category: string): string {
  const prefix = category.charAt(0).toUpperCase();
  const num = Math.floor(Math.random() * 900 + 100);
  return `${prefix}-${num}`;
}

export default function BuyPage({ navigate }: BuyPageProps) {
  const { actor } = useActor();

  const [step, setStep] = useState<Step>("browse");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("");
  const [mintedTokenId, setMintedTokenId] = useState("");
  const [mintedTicket, setMintedTicket] = useState<ITicket | null>(null);

  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ["events"],
    queryFn: () => actor!.getEvents(),
    enabled: !!actor,
  });

  const purchaseMutation = useMutation({
    mutationFn: async () => {
      if (!actor || !selectedEvent) throw new Error("Not ready");
      const seatNumber = generateSeatNumber(category);
      const tokenId = await actor.mintTicket(
        selectedEvent.id,
        name.trim(),
        email.trim(),
        category,
        seatNumber,
      );
      const ticket = await actor.getTicket(tokenId);
      return { tokenId, ticket };
    },
    onSuccess: ({ tokenId, ticket }) => {
      setMintedTokenId(tokenId);
      setMintedTicket(ticket);
      setStep("success");
    },
    onError: () => {
      toast.error("Purchase failed. Please try again.");
    },
  });

  const handleSelectEvent = (event: Event) => {
    setSelectedEvent(event);
    setStep("form");
  };

  const handlePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !category) return;
    purchaseMutation.mutate();
  };

  const handleReset = () => {
    setStep("browse");
    setSelectedEvent(null);
    setName("");
    setEmail("");
    setCategory("");
    setMintedTokenId("");
    setMintedTicket(null);
    purchaseMutation.reset();
  };

  const handleCopyToken = () => {
    navigator.clipboard.writeText(mintedTokenId);
    toast.success("Token ID copied to clipboard!");
  };

  return (
    <div className="container mx-auto px-4 py-10 max-w-3xl">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/30 mb-4">
          <Ticket className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Buy Tickets</h1>
        <p className="text-muted-foreground">
          Purchase authentic NFT-style tickets for upcoming events.
        </p>
      </div>

      {/* ── STEP 1: BROWSE EVENTS ── */}
      {step === "browse" && (
        <div data-ocid="buy.section">
          <h2 className="text-xl font-semibold mb-5">Upcoming Events</h2>

          {eventsLoading && (
            <div
              className="flex justify-center py-16"
              data-ocid="buy.loading_state"
            >
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {!eventsLoading && (!events || events.length === 0) && (
            <Card className="border-border" data-ocid="buy.empty_state">
              <CardContent className="pt-12 pb-12 text-center">
                <Ticket className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  No events available yet.
                </p>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4">
            {events?.map((event, idx) => {
              const seatsLeft =
                Number(event.totalTickets) - Number(event.ticketsIssued);
              const isSoldOut = seatsLeft <= 0;
              const isInactive = !event.isActive;
              const disabled = isSoldOut || isInactive;

              return (
                <Card
                  key={event.id.toString()}
                  className={`border transition-colors ${
                    disabled
                      ? "border-border opacity-50"
                      : "border-border hover:border-primary/40 cursor-pointer"
                  }`}
                  data-ocid={`buy.item.${idx + 1}`}
                >
                  <CardContent className="pt-5 pb-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-lg">{event.name}</h3>
                          {isInactive && (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                          {isSoldOut && (
                            <Badge className="bg-destructive/20 text-destructive border-destructive/30">
                              Sold Out
                            </Badge>
                          )}
                          {!disabled && (
                            <Badge className="bg-success/20 text-success border-success/30">
                              {seatsLeft} seats left
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {event.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {event.venue}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            {Number(event.ticketsIssued)} /{" "}
                            {Number(event.totalTickets)} sold
                          </span>
                        </div>
                      </div>
                      <Button
                        disabled={disabled}
                        onClick={() => handleSelectEvent(event)}
                        className={disabled ? "" : "glow-cyan"}
                        data-ocid={`buy.primary_button.${idx + 1}`}
                      >
                        Buy Ticket
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ── STEP 2: PURCHASE FORM ── */}
      {step === "form" && selectedEvent && (
        <div data-ocid="buy.panel">
          <Button
            variant="ghost"
            size="sm"
            className="mb-6"
            onClick={() => setStep("browse")}
            data-ocid="buy.secondary_button"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Events
          </Button>

          {/* Selected event summary */}
          <Card className="border-primary/30 bg-primary/5 mb-6">
            <CardContent className="pt-5 pb-5">
              <h3 className="font-bold text-lg mb-1">{selectedEvent.name}</h3>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {selectedEvent.date}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {selectedEvent.venue}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader>
              <CardTitle className="text-lg">Your Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePurchase} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="buyer-name">Full Name</Label>
                  <Input
                    id="buyer-name"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    disabled={purchaseMutation.isPending}
                    data-ocid="buy.input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="buyer-email">Email Address</Label>
                  <Input
                    id="buyer-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={purchaseMutation.isPending}
                    data-ocid="buy.input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="seat-category">Seat Category</Label>
                  <Select
                    value={category}
                    onValueChange={setCategory}
                    disabled={purchaseMutation.isPending}
                  >
                    <SelectTrigger id="seat-category" data-ocid="buy.select">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="General">General</SelectItem>
                      <SelectItem value="VIP">VIP</SelectItem>
                      <SelectItem value="VVIP">VVIP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  className="w-full glow-cyan"
                  disabled={
                    !name.trim() ||
                    !email.trim() ||
                    !category ||
                    purchaseMutation.isPending
                  }
                  data-ocid="buy.submit_button"
                >
                  {purchaseMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing on Blockchain...
                    </>
                  ) : (
                    "Purchase Ticket"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── STEP 3: SUCCESS ── */}
      {step === "success" && mintedTicket && (
        <div className="space-y-6" data-ocid="buy.success_state">
          {/* Success banner */}
          <Card className="border-success/50 bg-success/5">
            <CardContent className="pt-6 pb-6 text-center">
              <CheckCircle2 className="w-14 h-14 text-success mx-auto mb-3" />
              <h2 className="text-2xl font-bold text-success mb-1">
                Ticket Purchased Successfully!
              </h2>
              <p className="text-muted-foreground text-sm">
                Your NFT ticket has been minted on the blockchain.
              </p>
            </CardContent>
          </Card>

          {/* Token ID display */}
          <Card className="border-primary/30">
            <CardContent className="pt-5 pb-5">
              <p className="text-sm text-muted-foreground mb-2 font-medium">
                Your Ticket Token ID
              </p>
              <div className="flex items-center gap-2">
                <code
                  className="flex-1 font-mono text-primary bg-background/60 border border-border rounded-lg px-4 py-3 text-base break-all"
                  data-ocid="buy.card"
                >
                  {mintedTokenId}
                </code>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopyToken}
                  data-ocid="buy.secondary_button"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-warning mt-3 font-medium">
                ⚠ Save your Token ID — you&apos;ll need it at the entry gate.
              </p>
            </CardContent>
          </Card>

          {/* Full ticket card */}
          <TicketCard
            ticket={mintedTicket}
            event={selectedEvent ?? undefined}
          />

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleReset}
              data-ocid="buy.secondary_button"
            >
              Buy Another Ticket
            </Button>
            <Button
              className="flex-1 glow-cyan"
              onClick={() => navigate("verify", mintedTokenId)}
              data-ocid="buy.primary_button.1"
            >
              Verify This Ticket
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
