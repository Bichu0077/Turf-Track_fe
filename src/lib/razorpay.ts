// Razorpay configuration and utilities
import type { PaymentDetails, RazorpayResponse } from '@/types';

interface RazorpayInstance {
  open: () => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay: RazorpayConstructor;
  }
}

export const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID || '';

// Load Razorpay script dynamically
export const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => {
      script.remove(); // so that trying again loads it again
      resolve(false);
    };
    document.body.appendChild(script);
  });
};

// Initialize Razorpay payment
export const initiatePayment = async (
  paymentDetails: PaymentDetails,
  onSuccess: (response: RazorpayResponse) => void,
  onFailure: (error: Error) => void
): Promise<void> => {
  const isLoaded = await loadRazorpayScript();
  
  if (!isLoaded) {
    throw new Error('Failed to load Razorpay SDK');
  }

  const options = {
    key: paymentDetails.key,
    amount: paymentDetails.amount, // Amount in paise
    currency: paymentDetails.currency,
    order_id: paymentDetails.orderId,
    name: paymentDetails.name,
    description: paymentDetails.description,
    image: paymentDetails.image,
    prefill: paymentDetails.prefill,
    theme: paymentDetails.theme,
    handler: (response: RazorpayResponse) => {
      onSuccess(response);
    },
    modal: {
      ondismiss: () => {
        onFailure(new Error('Payment was not completed. You have not been charged.'));
      }
    }
  };

  const rzp = new window.Razorpay(options);
  rzp.open();
};

// Validate Razorpay configuration
export const validateRazorpayConfig = (): boolean => {
  return !!RAZORPAY_KEY;
};