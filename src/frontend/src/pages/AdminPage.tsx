/**
 * AdminPage.tsx — Admin dashboard for ProofPass
 *
 * Only accessible to admin users.
 * Features: Create Event, Events list, Tickets, Ledger.
 */

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Fingerprint,
  Loader2,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Page } from "../App";
import type { Event as IEvent } from "../backend.d";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

interface AdminPageProps {
  navigate: (page: Page, tokenId?: string) => void;
}

export default function AdminPage({ navigate }: AdminPageProps) {
  const { actor } = useActor();
  const { identity, login } = useInternetIdentity();
  const isAuthenticated = !!identity;

  const { data: isAdmin, isLoading: adminLoading } = useQuery({
    queryKey: ["isAdmin", actor],
    queryFn: () => actor?.isCallerAdmin() ?? Promise.resolve(false),
    enabled: !!actor,
  });

  // ── NOT AUTHENTICATED — improved login screen ──
  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-24 max-w-md">
        <Card className="border-primary/30 bg-card">
          <CardContent className="pt-8 pb-8">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/30 mb-4">
                <Lock className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-1">Admin Login</h2>
              <p className="text-muted-foreground text-sm">
                Authenticate to access the ProofPass admin dashboard.
              </p>
            </div>

            {/* Platform info */}
            <div className="bg-muted/30 border border-border rounded-lg p-4 mb-5 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform</span>
                <span className="font-medium">Internet Computer</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Auth Method</span>
                <span className="font-medium">
                  Internet Identity (passkey / biometric)
                </span>
              </div>
            </div>

            {/* Explanation */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6 text-sm text-muted-foreground">
              <p>
                <strong className="text-foreground">
                  No username or password.
                </strong>{" "}
                Click the button below and follow the Internet Identity prompts
                to authenticate with your passkey or biometric.
              </p>
            </div>

            <Button
              className="w-full glow-cyan"
              onClick={() => login()}
              data-ocid="admin.primary_button"
            >
              <ShieldCheck className="w-4 h-4 mr-2" />
              Login with Internet Identity
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (adminLoading) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-24 text-center max-w-md">
        <Lock className="w-16 h-16 text-destructive mx-auto mb-6" />
        <h2 className="text-2xl font-bold mb-3">Access Denied</h2>
        <p className="text-muted-foreground">
          Your account does not have admin privileges.
        </p>
      </div>
    );
  }

  // ── AUTHENTICATED ADMIN DASHBOARD ──
  return <AdminDashboard navigate={navigate} />;
}

function AdminDashboard({
  navigate,
}: {
  navigate: (page: Page, tokenId?: string) => void;
}) {
  const { actor } = useActor();
  const { identity } = useInternetIdentity();
  const queryClient = useQueryClient();

  // Form state for creating events
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventVenue, setEventVenue] = useState("");
  const [eventCapacity, setEventCapacity] = useState("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  // Mint ticket form state
  const [mintEventId, setMintEventId] = useState("");
  const [mintName, setMintName] = useState("");
  const [mintEmail, setMintEmail] = useState("");
  const [mintCategory, setMintCategory] = useState("General");
  const [mintSeat, setMintSeat] = useState("");
  const [mintDialogOpen, setMintDialogOpen] = useState(false);
  const [selectedEventForMint, setSelectedEventForMint] =
    useState<IEvent | null>(null);

  const { data: events, isLoading: eventsLoading } = useQuery({
    queryKey: ["events"],
    queryFn: () => actor!.getEvents(),
    enabled: !!actor,
  });

  const { data: ledger, isLoading: ledgerLoading } = useQuery({
    queryKey: ["ledger"],
    queryFn: () => actor!.getLedger(),
    enabled: !!actor,
  });

  const createEventMutation = useMutation({
    mutationFn: () =>
      actor!.createEvent(
        eventName,
        eventDate,
        eventVenue,
        BigInt(eventCapacity),
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success("Event created successfully!");
      setEventName("");
      setEventDate("");
      setEventVenue("");
      setEventCapacity("");
      setCreateDialogOpen(false);
    },
    onError: () => toast.error("Failed to create event"),
  });

  const mintTicketMutation = useMutation({
    mutationFn: () =>
      actor!.mintTicket(
        BigInt(mintEventId),
        mintName,
        mintEmail,
        mintCategory,
        mintSeat,
      ),
    onSuccess: (tokenId) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success(`Ticket minted! Token: ${tokenId}`);
      setMintDialogOpen(false);
      setMintName("");
      setMintEmail("");
      setMintSeat("");
    },
    onError: () => toast.error("Failed to mint ticket"),
  });

  const principalStr = identity?.getPrincipal().toString() ?? "";
  const shortPrincipal = principalStr
    ? `${principalStr.slice(0, 8)}...${principalStr.slice(-6)}`
    : "";

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* Admin identity info */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            ProofPass Management Console
          </p>
        </div>
        <Card className="border-success/30 bg-success/5">
          <CardContent className="py-2 px-4">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="w-4 h-4 text-success" />
              <div>
                <p className="font-medium text-success">Logged in as Admin</p>
                <p className="text-xs text-muted-foreground font-mono">
                  via Internet Identity
                  {shortPrincipal ? ` · ${shortPrincipal}` : ""}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="events">
        <TabsList className="mb-6" data-ocid="admin.tab">
          <TabsTrigger value="events" data-ocid="admin.tab">
            <CalendarDays className="w-4 h-4 mr-2" />
            Events
          </TabsTrigger>
          <TabsTrigger value="tickets" data-ocid="admin.tab">
            <Ticket className="w-4 h-4 mr-2" />
            Tickets
          </TabsTrigger>
          <TabsTrigger value="ledger" data-ocid="admin.tab">
            <BookOpen className="w-4 h-4 mr-2" />
            Ledger
          </TabsTrigger>
        </TabsList>

        {/* EVENTS TAB */}
        <TabsContent value="events">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">All Events</h2>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  className="glow-cyan"
                  data-ocid="admin.primary_button"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Event
                </Button>
              </DialogTrigger>
              <DialogContent data-ocid="admin.dialog">
                <DialogHeader>
                  <DialogTitle>Create New Event</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="event-name">Event Name</Label>
                    <Input
                      id="event-name"
                      value={eventName}
                      onChange={(e) => setEventName(e.target.value)}
                      data-ocid="admin.input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="event-date">Date</Label>
                    <Input
                      id="event-date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="e.g. 15 Mar 2026"
                      data-ocid="admin.input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="event-venue">Venue</Label>
                    <Input
                      id="event-venue"
                      value={eventVenue}
                      onChange={(e) => setEventVenue(e.target.value)}
                      data-ocid="admin.input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="event-cap">Total Tickets</Label>
                    <Input
                      id="event-cap"
                      type="number"
                      value={eventCapacity}
                      onChange={(e) => setEventCapacity(e.target.value)}
                      data-ocid="admin.input"
                    />
                  </div>
                  <Button
                    className="w-full"
                    disabled={
                      !eventName ||
                      !eventDate ||
                      !eventVenue ||
                      !eventCapacity ||
                      createEventMutation.isPending
                    }
                    onClick={() => createEventMutation.mutate()}
                    data-ocid="admin.submit_button"
                  >
                    {createEventMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : null}
                    Create Event
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {eventsLoading ? (
            <div className="space-y-3" data-ocid="admin.loading_state">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {events?.map((event, idx) => (
                <Card
                  key={event.id.toString()}
                  className="border-border"
                  data-ocid={`admin.item.${idx + 1}`}
                >
                  <CardContent className="py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold">{event.name}</span>
                          <Badge
                            className={
                              event.isActive
                                ? "bg-success/20 text-success border-success/30"
                                : "bg-muted text-muted-foreground"
                            }
                          >
                            {event.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <CalendarDays className="w-3.5 h-3.5" />
                            {event.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {event.venue}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            {Number(event.ticketsIssued)} /{" "}
                            {Number(event.totalTickets)}
                          </span>
                        </div>
                      </div>
                      <Dialog
                        open={
                          mintDialogOpen &&
                          selectedEventForMint?.id === event.id
                        }
                        onOpenChange={(open) => {
                          setMintDialogOpen(open);
                          if (open) {
                            setSelectedEventForMint(event);
                            setMintEventId(event.id.toString());
                          }
                        }}
                      >
                        <DialogTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            data-ocid="admin.secondary_button"
                          >
                            <Fingerprint className="w-4 h-4 mr-2" />
                            Mint Ticket
                          </Button>
                        </DialogTrigger>
                        <DialogContent data-ocid="admin.dialog">
                          <DialogHeader>
                            <DialogTitle>
                              Mint Ticket for {event.name}
                            </DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>Holder Name</Label>
                              <Input
                                value={mintName}
                                onChange={(e) => setMintName(e.target.value)}
                                data-ocid="admin.input"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Holder Email</Label>
                              <Input
                                type="email"
                                value={mintEmail}
                                onChange={(e) => setMintEmail(e.target.value)}
                                data-ocid="admin.input"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Category</Label>
                              <Input
                                value={mintCategory}
                                onChange={(e) =>
                                  setMintCategory(e.target.value)
                                }
                                data-ocid="admin.input"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Seat Number</Label>
                              <Input
                                value={mintSeat}
                                onChange={(e) => setMintSeat(e.target.value)}
                                data-ocid="admin.input"
                              />
                            </div>
                            <Button
                              className="w-full"
                              disabled={
                                !mintName ||
                                !mintEmail ||
                                !mintSeat ||
                                mintTicketMutation.isPending
                              }
                              onClick={() => mintTicketMutation.mutate()}
                              data-ocid="admin.submit_button"
                            >
                              {mintTicketMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              ) : null}
                              Mint Ticket
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {!events?.length && (
                <Card className="border-border" data-ocid="admin.empty_state">
                  <CardContent className="py-12 text-center">
                    <CalendarDays className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground">
                      No events yet. Create your first event above.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* TICKETS TAB */}
        <TabsContent value="tickets">
          <TicketsTab actor={actor} events={events} navigate={navigate} />
        </TabsContent>

        {/* LEDGER TAB */}
        <TabsContent value="ledger">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Blockchain Audit Ledger</h2>
          </div>
          {ledgerLoading ? (
            <div data-ocid="admin.loading_state">
              <Skeleton className="h-64 w-full" />
            </div>
          ) : (
            <Card className="border-border">
              <Table data-ocid="admin.table">
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Token ID</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ledger?.map((entry, _idx) => (
                    <TableRow key={entry.id.toString()} data-ocid="admin.row">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {Number(entry.id)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            entry.action.includes("MINT")
                              ? "bg-primary/20 text-primary border-primary/30"
                              : entry.action.includes("FRAUD")
                                ? "bg-destructive/20 text-destructive border-destructive/30"
                                : "bg-success/20 text-success border-success/30"
                          }
                        >
                          {entry.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-primary">
                        {entry.tokenId}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {entry.details}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(
                          Number(entry.timestamp) / 1_000_000,
                        ).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!ledger?.length && (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-center text-muted-foreground py-8"
                        data-ocid="admin.empty_state"
                      >
                        No ledger entries yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TicketsTab({
  actor,
  events,
  navigate,
}: {
  actor: ReturnType<typeof useActor>["actor"];
  events: IEvent[] | undefined;
  navigate: (page: Page, tokenId?: string) => void;
}) {
  const [selectedEventId, setSelectedEventId] = useState<bigint | null>(null);

  const { data: tickets, isLoading } = useQuery({
    queryKey: ["tickets", selectedEventId?.toString()],
    queryFn: () => actor!.getTicketsByEvent(selectedEventId!),
    enabled: !!actor && selectedEventId !== null,
  });

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-lg font-semibold">Tickets by Event</h2>
        <select
          className="bg-input border border-border rounded-md px-3 py-1.5 text-sm text-foreground"
          onChange={(e) =>
            setSelectedEventId(e.target.value ? BigInt(e.target.value) : null)
          }
          data-ocid="admin.select"
        >
          <option value="">Select event…</option>
          {events?.map((ev) => (
            <option key={ev.id.toString()} value={ev.id.toString()}>
              {ev.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading && (
        <Skeleton className="h-48 w-full" data-ocid="admin.loading_state" />
      )}

      {!selectedEventId && (
        <Card className="border-border" data-ocid="admin.empty_state">
          <CardContent className="py-12 text-center">
            <Ticket className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">
              Select an event to view its tickets.
            </p>
          </CardContent>
        </Card>
      )}

      {selectedEventId && !isLoading && tickets && (
        <Card className="border-border">
          <Table data-ocid="admin.table">
            <TableHeader>
              <TableRow>
                <TableHead>Token ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Seat</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets.map((t, _idx) => (
                <TableRow
                  key={t.tokenId}
                  className="cursor-pointer hover:bg-muted/30"
                  onClick={() => navigate("ticket", t.tokenId)}
                  data-ocid="admin.row"
                >
                  <TableCell className="font-mono text-xs text-primary">
                    {t.tokenId}
                  </TableCell>
                  <TableCell>{t.holderName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {t.holderEmail}
                  </TableCell>
                  <TableCell>{t.seatCategory}</TableCell>
                  <TableCell>{t.seatNumber}</TableCell>
                  <TableCell>
                    {t.isUsed ? (
                      <Badge className="bg-destructive/20 text-destructive border-destructive/30">
                        Used
                      </Badge>
                    ) : (
                      <Badge className="bg-success/20 text-success border-success/30">
                        Valid
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {tickets.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-muted-foreground py-8"
                    data-ocid="admin.empty_state"
                  >
                    No tickets for this event.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
