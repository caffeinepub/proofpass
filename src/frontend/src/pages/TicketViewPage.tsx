/**
 * TicketViewPage.tsx — Shows a single ticket as an NFT card
 *
 * Fetches and displays full ticket details for a given token ID.
 * Used when the admin wants to preview an issued ticket.
 *
 * For students: When a component mounts, React runs the useEffect
 * (or in our case useQuery) to fetch data. While loading, we show
 * a skeleton/loading state.
 */

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import type { Page } from "../App";
import TicketCard from "../components/TicketCard";
import { useActor } from "../hooks/useActor";

interface TicketViewPageProps {
  tokenId: string;
  navigate: (page: Page) => void;
}

export default function TicketViewPage({
  tokenId,
  navigate,
}: TicketViewPageProps) {
  const { actor } = useActor();

  // Fetch the ticket data from the backend
  const { data: ticket, isLoading: ticketLoading } = useQuery({
    queryKey: ["ticket", tokenId],
    queryFn: () => actor!.getTicket(tokenId),
    enabled: !!actor && !!tokenId,
  });

  // Fetch the event so we can display its name
  const { data: event } = useQuery({
    queryKey: ["event", ticket?.eventId.toString()],
    queryFn: () => actor!.getEvent(ticket!.eventId),
    enabled: !!actor && !!ticket,
  });

  return (
    <div className="container mx-auto px-4 py-12 max-w-xl">
      {/* Back button */}
      <Button
        variant="ghost"
        className="mb-6"
        onClick={() => navigate("admin")}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Admin
      </Button>

      <h1 className="text-2xl font-bold mb-6">Ticket Details</h1>

      {/* Show loading skeleton while data is being fetched */}
      {ticketLoading && (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}

      {/* Show the ticket card when data is ready */}
      {ticket && <TicketCard ticket={ticket} event={event} />}

      {/* Error state if ticket not found */}
      {!ticketLoading && !ticket && (
        <p className="text-muted-foreground text-center py-12">
          Ticket not found.
        </p>
      )}
    </div>
  );
}
