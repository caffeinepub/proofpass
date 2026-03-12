import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Ticket {
    eventId: bigint;
    holderEmail: string;
    tokenId: string;
    holderName: string;
    usedAt?: bigint;
    seatCategory: string;
    isUsed: boolean;
    mintedAt: bigint;
    seatNumber: string;
}
export interface LedgerEntry {
    id: bigint;
    eventId: bigint;
    action: string;
    tokenId: string;
    timestamp: bigint;
    details: string;
}
export interface UserProfile {
    name: string;
}
export interface Event {
    id: bigint;
    venue: string;
    date: string;
    name: string;
    ticketsIssued: bigint;
    isActive: boolean;
    totalTickets: bigint;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createEvent(name: string, date: string, venue: string, totalTickets: bigint): Promise<bigint>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getEvent(eventId: bigint): Promise<Event>;
    getEvents(): Promise<Array<Event>>;
    getLedger(): Promise<Array<LedgerEntry>>;
    getStats(): Promise<{
        verifiedTickets: bigint;
        totalEvents: bigint;
        fraudAttempts: bigint;
        totalTickets: bigint;
    }>;
    getTicket(tokenId: string): Promise<Ticket>;
    getTicketsByEvent(eventId: bigint): Promise<Array<Ticket>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    mintTicket(eventId: bigint, holderName: string, holderEmail: string, seatCategory: string, seatNumber: string): Promise<string>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    verifyTicket(tokenId: string): Promise<boolean>;
}
