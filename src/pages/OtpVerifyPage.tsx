import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

type Pending = {
  email: string;
  transactionId: string;
};

export default function OtpVerifyPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { verifyRegistration, resendRegistrationOtp } = useAuth();
  const [pending, setPending] = useState<Pending | null>(null);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("pendingRegistration");
    if (!raw) {
      navigate("/register");
      return;
    }
    try {
      setPending(JSON.parse(raw));
    } catch {
      sessionStorage.removeItem("pendingRegistration");
      navigate("/register");
    }
  }, [navigate]);

  async function verifyOtp(e?: React.FormEvent) {
    e?.preventDefault();
    if (!pending) return;
    if (!otp.trim()) {
      toast({ title: "Invalid OTP", description: "Enter the OTP sent to your email.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      await verifyRegistration(pending.transactionId, otp.trim());

      sessionStorage.removeItem("pendingRegistration");
      toast({ title: "Account created", description: "Welcome to TurfTrack." });
      navigate("/");
    } catch (err) {
      toast({ title: "Verification failed", description: err instanceof Error ? err.message : "Please try again", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (!pending) return;
    setLoading(true);
    try {
      await resendRegistrationOtp(pending.transactionId);
      toast({ title: "OTP resent", description: "Check your email." });
    } catch (err) {
      toast({ title: "Resend failed", description: err instanceof Error ? err.message : "Please try again", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  if (!pending) return null;

  return (
    <main className="container py-10">
      <Helmet>
        <title>Verify account</title>
        <meta name="description" content="Verify your TMS account." />
      </Helmet>

      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-semibold">Verify your account</h1>
        <p className="text-sm">An OTP was sent to <strong>{pending.email}</strong>. Enter it below to complete registration.</p>
        <form onSubmit={verifyOtp} className="space-y-4">
          <div>
            <label htmlFor="otp" className="mb-1 block text-sm font-medium">OTP</label>
            <Input id="otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value)} />
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP"}
            </Button>
            <Button type="button" variant="ghost" onClick={resendOtp} disabled={loading}>
              Resend
            </Button>
          </div>

          <div>
            <Button type="button" variant="link" onClick={() => navigate("/register")}>Edit details</Button>
          </div>
        </form>
      </div>
    </main>
  );
}


