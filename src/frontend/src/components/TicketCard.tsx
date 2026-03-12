import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Hash,
  MapPin,
  ShieldCheck,
  ShieldX,
  User,
} from "lucide-react";
import type { Event, Ticket } from "../backend.d";
import QRCode from "./QRCode";

interface TicketCardProps {
  ticket: Ticket;
  event?: Event;
}

export default function TicketCard({ ticket, event }: TicketCardProps) {
  const mintedDate = new Date(
    Number(ticket.mintedAt) / 1_000_000,
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const usedDate = ticket.usedAt
    ? new Date(Number(ticket.usedAt) / 1_000_000).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className={`relative rounded-xl border p-6 bg-card overflow-hidden ${
        ticket.isUsed
          ? "border-destructive/50 glow-red"
          : "border-primary/50 glow-cyan"
      }`}
    >
      <div className="absolute inset-0 opacity-5 bg-gradient-to-br from-primary to-accent pointer-events-none" />

      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-mono text-muted-foreground tracking-widest uppercase">
          ProofPass · NFT Ticket
        </span>
        {ticket.isUsed ? (
          <Badge className="bg-destructive/20 text-destructive border-destructive/30">
            <ShieldX className="w-3 h-3 mr-1" />
            USED
          </Badge>
        ) : (
          <Badge className="bg-success/20 text-success border-success/30">
            <ShieldCheck className="w-3 h-3 mr-1" />
            VALID
          </Badge>
        )}
      </div>

      <h2 className="text-2xl font-bold mb-1">
        {event?.name ?? `Event #${ticket.eventId.toString()}`}
      </h2>

      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-5">
        {event?.date && (
          <span className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            {event.date}
          </span>
        )}
        {event?.venue && (
          <span className="flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            {event.venue}
          </span>
        )}
      </div>

      <div className="border-t border-dashed border-border my-4" />

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="font-semibold">{ticket.holderName}</p>
              <p className="text-xs text-muted-foreground">
                {ticket.holderEmail}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm mt-3">
            <div>
              <p className="text-xs text-muted-foreground">Category</p>
              <p className="font-medium">{ticket.seatCategory}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Seat</p>
              <p className="font-medium">{ticket.seatNumber}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Minted</p>
              <p className="font-medium">{mintedDate}</p>
            </div>
            {usedDate && (
              <div>
                <p className="text-xs text-muted-foreground">Verified At</p>
                <p className="font-medium text-destructive">{usedDate}</p>
              </div>
            )}
          </div>
        </div>

        {/* QR code — encodes the token ID for scanner verification */}
        <div className="flex-shrink-0">
          <QRCode
            value={ticket.tokenId}
            size={100}
            className="rounded-lg border border-primary/30"
          />
          <p className="text-[10px] text-center text-muted-foreground mt-1 font-mono">
            SCAN TO VERIFY
          </p>
        </div>
      </div>

      <div className="border-t border-dashed border-border my-4" />

      <div className="flex items-center gap-2">
        <Hash className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        <span className="font-mono text-sm text-primary break-all">
          {ticket.tokenId}
        </span>
      </div>
    </div>
  );
}
