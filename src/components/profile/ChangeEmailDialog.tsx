import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/auth";
import { getErrorMessage } from "@/lib/errors";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}

/** Changes the account email in two steps: password, then a code sent to the new address */
export default function ChangeEmailDialog({ open, onOpenChange, onChanged }: Props) {
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [code, setCode] = useState("");
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function close() {
    setEmail("");
    setCurrentPassword("");
    setCode("");
    setTransactionId(null);
    setError(null);
    onOpenChange(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (!transactionId) {
        const data = await apiRequest<{ transactionId: string }>("/api/auth/me/email", {
          method: "POST",
          body: JSON.stringify({ email, currentPassword }),
        });
        setTransactionId(data.transactionId);
      } else {
        await apiRequest("/api/auth/me/email/verify", {
          method: "POST",
          body: JSON.stringify({ transactionId, code: code.trim() }),
        });
        close();
        onChanged();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change email</DialogTitle>
          <DialogDescription>
            {transactionId ? `Enter the code we sent to ${email}.` : "We will send a code to your new address to confirm it."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {transactionId ? (
            <div className="space-y-2">
              <Label htmlFor="email-code">Code</Label>
              <Input id="email-code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="new-email">New email</Label>
                <Input id="new-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email-password">Current password</Label>
                <Input id="email-password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              </div>
            </>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Please wait..." : transactionId ? "Confirm new email" : "Send code"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
