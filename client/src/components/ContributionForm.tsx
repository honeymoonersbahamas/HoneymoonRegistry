import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { loadStripe } from "@stripe/stripe-js";
import PayPalButton from "@/components/PayPalButton";

const STRIPE_PUBLIC_KEY = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
const stripePromise = STRIPE_PUBLIC_KEY ? loadStripe(STRIPE_PUBLIC_KEY) : null;

const contributionSchema = z.object({
  donor_name: z.string().min(1, "Name is required"),
  donor_email: z.string().email("Valid email required").optional().or(z.literal("")),
  amount: z.string().min(1, "Amount is required"),
  message: z.string().optional(),
});

type ContributionFormData = z.infer<typeof contributionSchema>;

interface ContributionFormProps {
  wishlistId: string;
  itemId?: string;
  onClose: () => void;
}

export function ContributionForm({ wishlistId, itemId, onClose }: ContributionFormProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const form = useForm<ContributionFormData>({
    resolver: zodResolver(contributionSchema),
    defaultValues: {
      donor_name: "",
      donor_email: "",
      amount: "",
      message: "",
    },
  });

  const processStripePayment = async (data: ContributionFormData) => {
    setIsProcessing(true);
    try {
      // Create contribution record
      const contributionResponse = await apiRequest("POST", "/api/contributions", {
        wishlist_id: wishlistId,
        wishlist_item_id: itemId,
        donor_name: data.donor_name,
        donor_email: data.donor_email || null,
        amount: data.amount,
        currency: "USD",
        payment_provider: "stripe",
      });

      const contribution = await contributionResponse.json();

      // Create payment intent
      const paymentResponse = await apiRequest("POST", "/api/create-payment-intent", {
        amount: parseFloat(data.amount),
        contributionId: contribution.id,
      });

      const { clientSecret } = await paymentResponse.json();

      // Redirect to Stripe Checkout
      const stripe = await stripePromise;
      if (!stripe) throw new Error("Stripe failed to load");

      const { error } = await stripe.confirmPayment({
        clientSecret,
        confirmParams: {
          return_url: window.location.origin,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      toast({
        title: "Payment Successful",
        description: "Thank you for your contribution!",
      });

      onClose();
    } catch (error: any) {
      toast({
        title: "Payment Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const processPayPalPayment = async (data: ContributionFormData) => {
    // PayPal integration will handle the payment flow
    try {
      // Create contribution record
      await apiRequest("POST", "/api/contributions", {
        wishlist_id: wishlistId,
        wishlist_item_id: itemId,
        donor_name: data.donor_name,
        donor_email: data.donor_email || null,
        amount: data.amount,
        currency: "USD",
        payment_provider: "paypal",
      });

      toast({
        title: "Redirecting to PayPal",
        description: "Please complete your payment with PayPal.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-serif">
            Contribute to Our Honeymoon
          </CardTitle>
          <p className="text-center text-muted-foreground">
            Every contribution helps us create amazing memories
          </p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4">
            <div>
              <Label htmlFor="donor_name">Your Name</Label>
              <Input
                id="donor_name"
                placeholder="Enter your name"
                {...form.register("donor_name")}
                data-testid="input-donor-name"
              />
              {form.formState.errors.donor_name && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.donor_name.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="donor_email">Email (Optional)</Label>
              <Input
                id="donor_email"
                type="email"
                placeholder="your@email.com"
                {...form.register("donor_email")}
                data-testid="input-donor-email"
              />
              {form.formState.errors.donor_email && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.donor_email.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="amount">Contribution Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-muted-foreground">$</span>
                <Input
                  id="amount"
                  type="number"
                  placeholder="50"
                  step="0.01"
                  className="pl-8"
                  {...form.register("amount")}
                  data-testid="input-amount"
                />
              </div>
              {form.formState.errors.amount && (
                <p className="text-sm text-destructive mt-1">
                  {form.formState.errors.amount.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="message">Message (Optional)</Label>
              <Textarea
                id="message"
                placeholder="Congratulations! We're so excited for your adventure..."
                rows={3}
                {...form.register("message")}
                data-testid="input-message"
              />
            </div>

            <div className="space-y-3">
              <Button
                type="button"
                onClick={form.handleSubmit(processStripePayment)}
                disabled={isProcessing}
                className="w-full"
                data-testid="button-stripe-payment"
              >
                {isProcessing ? "Processing..." : "Continue with Stripe"}
                <i className="fab fa-cc-stripe ml-2"></i>
              </Button>

              <div className="flex items-center justify-center">
                <PayPalButton
                  amount={form.watch("amount") || "0"}
                  currency="USD"
                  intent="capture"
                />
              </div>
            </div>

            <div className="text-center">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                data-testid="button-cancel-contribution"
              >
                Cancel
              </Button>
            </div>
          </form>

          {/* Trust badges */}
          <div className="flex justify-center items-center space-x-4 mt-6 pt-6 border-t border-border">
            <div className="flex items-center text-xs text-muted-foreground">
              <i className="fas fa-lock mr-1"></i>
              <span>Secure Payment</span>
            </div>
            <div className="flex items-center text-xs text-muted-foreground">
              <i className="fas fa-shield-alt mr-1"></i>
              <span>SSL Protected</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
