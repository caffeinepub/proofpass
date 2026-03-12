import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { ScanLine, ShieldCheck } from "lucide-react";
import type { Page } from "../App";
import { useActor } from "../hooks/useActor";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

interface NavbarProps {
  currentPage: Page;
  navigate: (page: Page) => void;
}

export default function Navbar({ currentPage, navigate }: NavbarProps) {
  const { identity, login, clear } = useInternetIdentity();
  const isAuthenticated = !!identity;
  const { actor } = useActor();

  const { data: isAdmin } = useQuery({
    queryKey: ["isAdmin", actor],
    queryFn: () => actor?.isCallerAdmin() ?? Promise.resolve(false),
    enabled: !!actor && isAuthenticated,
  });

  return (
    <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate("home")}
          className="flex items-center gap-2 font-bold text-xl text-primary hover:opacity-80 transition-opacity"
          data-ocid="nav.home_link"
        >
          <ShieldCheck className="w-6 h-6" />
          <span className="text-gradient-cyan">ProofPass</span>
        </button>

        <div className="flex items-center gap-2">
          <Button
            variant={currentPage === "scan" ? "default" : "ghost"}
            size="sm"
            onClick={() => navigate("scan")}
            data-ocid="nav.scan_link"
          >
            <ScanLine className="w-4 h-4 mr-1" />
            QR Scanner
          </Button>

          <Button
            variant={currentPage === "verify" ? "default" : "ghost"}
            size="sm"
            onClick={() => navigate("verify")}
            data-ocid="nav.verify_link"
          >
            Verify Ticket
          </Button>

          {isAdmin && (
            <Button
              variant={currentPage === "admin" ? "default" : "ghost"}
              size="sm"
              onClick={() => navigate("admin")}
              data-ocid="nav.admin_link"
            >
              Admin
            </Button>
          )}

          {isAuthenticated ? (
            <Button variant="outline" size="sm" onClick={() => clear()}>
              Logout
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => login()}>
              Admin Login
            </Button>
          )}
        </div>
      </div>
    </nav>
  );
}
