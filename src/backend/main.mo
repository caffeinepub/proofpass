import Map "mo:core/Map";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Int "mo:core/Int";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";

import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserProfile = {
    name : Text;
  };

  type Event = {
    id : Nat;
    name : Text;
    date : Text;
    venue : Text;
    totalTickets : Nat;
    ticketsIssued : Nat;
    isActive : Bool;
  };

  type Ticket = {
    tokenId : Text;
    eventId : Nat;
    holderName : Text;
    holderEmail : Text;
    seatCategory : Text;
    seatNumber : Text;
    isUsed : Bool;
    mintedAt : Int;
    usedAt : ?Int;
  };

  type LedgerEntry = {
    id : Nat;
    action : Text;
    tokenId : Text;
    eventId : Nat;
    timestamp : Int;
    details : Text;
  };

  // Persistent storage
  let events = Map.empty<Nat, Event>();
  let tickets = Map.empty<Text, Ticket>();
  let ledgerEntries = List.empty<LedgerEntry>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  var nextEventId = 1;
  var nextLedgerId = 1;

  // User Profile Functions
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Create Event (Admin only)
  public shared ({ caller }) func createEvent(
    name : Text,
    date : Text,
    venue : Text,
    totalTickets : Nat,
  ) : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can create events");
    };

    switch (events.get(nextEventId)) {
      case (?_) { Runtime.trap("An event with this id already exists") };
      case (null) {
        let newEvent : Event = {
          id = nextEventId;
          name;
          date;
          venue;
          totalTickets;
          ticketsIssued = 0;
          isActive = true;
        };
        events.add(nextEventId, newEvent);
        nextEventId += 1;
        newEvent.id;
      };
    };
  };

  // Get all events (public)
  public query ({ caller }) func getEvents() : async [Event] {
    events.values().toArray();
  };

  // Get single event (public)
  public query ({ caller }) func getEvent(eventId : Nat) : async Event {
    switch (events.get(eventId)) {
      case (null) { Runtime.trap("Event not found") };
      case (?event) { event };
    };
  };

  // Mint Ticket (Admin only)
  public shared ({ caller }) func mintTicket(
    eventId : Nat,
    holderName : Text,
    holderEmail : Text,
    seatCategory : Text,
    seatNumber : Text,
  ) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can mint tickets");
    };

    let event = switch (events.get(eventId)) {
      case (null) { Runtime.trap("Event does not exist") };
      case (?event) { event };
    };

    if (not event.isActive) {
      Runtime.trap("Event is not active");
    };

    let tokenId = "PP-" # eventId.toText() # "-" # event.ticketsIssued.toText();
    let newTicket = {
      tokenId;
      eventId;
      holderName;
      holderEmail;
      seatCategory;
      seatNumber;
      isUsed = false;
      mintedAt = Time.now();
      usedAt = null;
    };

    tickets.add(tokenId, newTicket);

    // Update event ticket count
    let updatedEvent = {
      id = event.id;
      name = event.name;
      date = event.date;
      venue = event.venue;
      totalTickets = event.totalTickets;
      ticketsIssued = event.ticketsIssued + 1;
      isActive = event.isActive;
    };
    events.add(eventId, updatedEvent);

    // Add ledger entry
    let ledgerEntry = {
      id = nextLedgerId;
      action = "MINT";
      tokenId;
      eventId;
      timestamp = Time.now();
      details = "Ticket minted for " # holderName;
    };
    ledgerEntries.add(ledgerEntry);
    nextLedgerId += 1;

    tokenId;
  };

  // Get Ticket (public)
  public query ({ caller }) func getTicket(tokenId : Text) : async Ticket {
    switch (tickets.get(tokenId)) {
      case (null) { Runtime.trap("Ticket not found") };
      case (?ticket) { ticket };
    };
  };

  // Verify Ticket (authenticated users only, not guests)
  public shared ({ caller }) func verifyTicket(tokenId : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can verify tickets");
    };

    let ticket = switch (tickets.get(tokenId)) {
      case (null) { Runtime.trap("Ticket not found") };
      case (?ticket) { ticket };
    };

    if (ticket.isUsed) {
      // Log fraud attempt
      let fraudEntry = {
        id = nextLedgerId;
        action = "FRAUD_ATTEMPT";
        tokenId;
        eventId = ticket.eventId;
        timestamp = Time.now();
        details = "Attempted to use an already used ticket";
      };
      ledgerEntries.add(fraudEntry);
      nextLedgerId += 1;

      Runtime.trap("Ticket has already been used");
    };

    let updatedTicket = {
      tokenId = ticket.tokenId;
      eventId = ticket.eventId;
      holderName = ticket.holderName;
      holderEmail = ticket.holderEmail;
      seatCategory = ticket.seatCategory;
      seatNumber = ticket.seatNumber;
      isUsed = true;
      mintedAt = ticket.mintedAt;
      usedAt = ?Time.now();
    };
    tickets.add(tokenId, updatedTicket);

    let verifyEntry = {
      id = nextLedgerId;
      action = "VERIFY";
      tokenId;
      eventId = ticket.eventId;
      timestamp = Time.now();
      details = "Ticket verified successfully";
    };
    ledgerEntries.add(verifyEntry);
    nextLedgerId += 1;

    true;
  };

  // Get tickets by event (public)
  public query ({ caller }) func getTicketsByEvent(eventId : Nat) : async [Ticket] {
    let filtered = tickets.values().toArray().filter(
      func(t : Ticket) : Bool { t.eventId == eventId }
    );
    filtered;
  };

  // Get ledger (public)
  public query ({ caller }) func getLedger() : async [LedgerEntry] {
    ledgerEntries.toArray();
  };

  // Get stats (public)
  public query ({ caller }) func getStats() : async {
    totalEvents : Nat;
    totalTickets : Nat;
    verifiedTickets : Nat;
    fraudAttempts : Nat;
  } {
    let totalEvents = events.size();
    let totalTickets = tickets.size();
    
    var verifiedTickets = 0;
    for (ticket in tickets.values()) {
      if (ticket.isUsed) {
        verifiedTickets += 1;
      };
    };

    var fraudAttempts = 0;
    for (entry in ledgerEntries.toArray().vals()) {
      if (entry.action == "FRAUD_ATTEMPT") {
        fraudAttempts += 1;
      };
    };

    {
      totalEvents;
      totalTickets;
      verifiedTickets;
      fraudAttempts;
    };
  };
};
