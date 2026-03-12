/**
 * App.tsx — Root component for ProofPass
 *
 * Sets up:
 * - Dark mode (always on for blockchain aesthetic)
 * - Client-side routing using a simple state-based router
 * - The global Toaster for notifications
 * - The top navigation bar
 */

import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import Navbar from "./components/Navbar";
import AdminPage from "./pages/AdminPage";
import HomePage from "./pages/HomePage";
import QRScanPage from "./pages/QRScanPage";
import TicketViewPage from "./pages/TicketViewPage";
import VerifyPage from "./pages/VerifyPage";

// Define the pages our app can show
export type Page = "home" | "verify" | "admin" | "ticket" | "scan";

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>("home");
  const [viewingTokenId, setViewingTokenId] = useState<string | null>(null);

  const navigate = (page: Page, tokenId?: string) => {
    setCurrentPage(page);
    if (page === "ticket" && tokenId) {
      setViewingTokenId(tokenId);
    }
  };

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <Toaster position="top-right" />
      <Navbar currentPage={currentPage} navigate={navigate} />
      <main>
        {currentPage === "home" && <HomePage navigate={navigate} />}
        {currentPage === "scan" && <QRScanPage navigate={navigate} />}
        {currentPage === "verify" && <VerifyPage navigate={navigate} />}
        {currentPage === "admin" && <AdminPage navigate={navigate} />}
        {currentPage === "ticket" && (
          <TicketViewPage tokenId={viewingTokenId || ""} navigate={navigate} />
        )}
      </main>
    </div>
  );
}
