/**
 * HomePage.tsx — Landing page for ProofPass
 */

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Fingerprint,
  Layers,
  Lock,
  ScanLine,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import type { Page } from "../App";
import { useActor } from "../hooks/useActor";

interface HomePageProps {
  navigate: (page: Page) => void;
}

export default function HomePage({ navigate }: HomePageProps) {
  const { actor } = useActor();

  const { data: stats } = useQuery({
    queryKey: ["stats"],
    queryFn: () => actor!.getStats(),
    enabled: !!actor,
    refetchInterval: 30_000,
  });

  const fmt = (n: bigint | undefined) =>
    n !== undefined ? Number(n).toLocaleString() : "–";

  return (
    <div>
      {/* ── HERO SECTION ── */}
      <section className="relative grid-bg overflow-hidden py-24 px-4">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[600px] h-[400px] rounded-full bg-primary/10 blur-[100px]" />
        </div>

        <div className="container mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/30 rounded-full px-4 py-1.5 text-sm text-primary mb-6">
            <ShieldCheck className="w-4 h-4" />
            Blockchain-Powered Ticket Verification
          </div>

          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            <span className="text-gradient-cyan">ProofPass</span>
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-4 max-w-2xl mx-auto">
            NFT-style tickets that can&apos;t be faked.
          </p>
          <p className="text-muted-foreground mb-10 max-w-xl mx-auto">
            Every ticket gets a unique cryptographic token ID. Verify
            authenticity at entry gates in seconds. Fraud attempts are logged
            on-chain forever.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              className="text-base glow-cyan"
              onClick={() => navigate("scan")}
              data-ocid="home.primary_button"
            >
              <ScanLine className="w-5 h-5 mr-2" />
              Scan QR Code
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-base"
              onClick={() => navigate("verify")}
              data-ocid="home.verify_button"
            >
              <Ticket className="w-5 h-5 mr-2" />
              Verify a Ticket
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-base"
              onClick={() => navigate("admin")}
              data-ocid="home.admin_button"
            >
              <Lock className="w-5 h-5 mr-2" />
              Admin Portal
            </Button>
          </div>
        </div>
      </section>

      {/* ── STATS ROW ── */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Total Events"
            value={fmt(stats?.totalEvents)}
            icon={<Layers className="w-5 h-5" />}
            color="text-primary"
          />
          <StatCard
            label="Tickets Issued"
            value={fmt(stats?.totalTickets)}
            icon={<Fingerprint className="w-5 h-5" />}
            color="text-accent"
          />
          <StatCard
            label="Verifications"
            value={fmt(stats?.verifiedTickets)}
            icon={<ShieldCheck className="w-5 h-5" />}
            color="text-success"
          />
          <StatCard
            label="Fraud Blocked"
            value={fmt(stats?.fraudAttempts)}
            icon={<AlertTriangle className="w-5 h-5" />}
            color="text-destructive"
          />
        </div>
      </section>

      {/* ── FEATURES SECTION ── */}
      <section className="container mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-center mb-8 text-gradient-cyan">
          How ProofPass Works
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          <FeatureCard
            icon={<ScanLine className="w-8 h-8 text-primary" />}
            title="Scan QR Codes Instantly"
            description="Gate staff scan ticket QR codes with their camera — instant VALID or FRAUD result in under a second."
          />
          <FeatureCard
            icon={<Fingerprint className="w-8 h-8 text-accent" />}
            title="NFT-Style Minting"
            description="Each ticket is minted with a unique cryptographic token ID. No two tickets are the same."
          />
          <FeatureCard
            icon={<ShieldCheck className="w-8 h-8 text-success" />}
            title="Instant Gate Verification"
            description="Gate staff scan or enter the token ID for instant authenticity check — Valid, Used, or Counterfeit."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()}.{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-primary transition-colors"
        >
          Built with ❤ using caffeine.ai
        </a>
      </footer>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="pt-5 pb-5">
        <div className={`mb-2 ${color}`}>{icon}</div>
        <p className="text-2xl font-bold font-mono">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card className="bg-card border-border hover:border-primary/40 transition-colors">
      <CardContent className="pt-6">
        <div className="mb-4">{icon}</div>
        <h3 className="font-semibold text-lg mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm">{description}</p>
      </CardContent>
    </Card>
  );
}
