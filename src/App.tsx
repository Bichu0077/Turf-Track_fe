import { lazy, Suspense } from "react";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import SuperAdminRedirect from "@/components/SuperAdminRedirect";
import ErrorBoundary from "@/components/ErrorBoundary";

// Loaded when first visited, to keep the home page small
const TurfDetailPage = lazy(() => import("./pages/TurfDetailPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const OtpVerifyPage = lazy(() => import("./pages/OtpVerifyPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ForgotPasswordOtpPage = lazy(() => import("./pages/ForgotPasswordOtpPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const UserBookingsPage = lazy(() => import("./pages/UserBookingsPage"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const SuperAdminDashboard = lazy(() => import("./pages/admin/SuperAdminDashboard"));
const TurfManagementPage = lazy(() => import("./pages/admin/TurfManagementPage"));
const BookingManagementPage = lazy(() => import("./pages/admin/BookingManagementPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const ShippingPolicyPage = lazy(() => import("./pages/ShippingPolicyPage"));
const TermsConditionsPage = lazy(() => import("./pages/TermsConditionsPage"));
const CancellationRefundsPage = lazy(() => import("./pages/CancellationRefundsPage"));

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <TooltipProvider>
          <Helmet>
            <title>Turf Management System (TMS)</title>
            <meta name="description" content="Book sports turfs by the hour. Smart scheduling, secure payments, and admin dashboard." />
            <link rel="canonical" href="/" />
          </Helmet>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider>
              <SuperAdminRedirect />
              <Navbar />
              <ErrorBoundary>
                <Suspense fallback={<main className="container py-16 text-center text-muted-foreground">Loading...</main>}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/turfs/:id" element={<TurfDetailPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/verify-otp" element={<OtpVerifyPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/forgot-password/verify" element={<ForgotPasswordOtpPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  {/* Protected booking routes */}
                  <Route element={<ProtectedRoute roles={["user", "admin", "superadmin"]} />}>
                    <Route path="/checkout" element={<CheckoutPage />} />
                  </Route>
                  
                  {/* Policy Pages */}
                  <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
                  <Route path="/terms-conditions" element={<TermsConditionsPage />} />
                  <Route path="/cancellation-refunds" element={<CancellationRefundsPage />} />

                  <Route element={<ProtectedRoute roles={["user", "admin", "superadmin"]} />}>
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/bookings" element={<UserBookingsPage />} />
                  </Route>

                  {/* Super Admin */}
                  <Route element={<ProtectedRoute roles={["superadmin"]} />}>
                    <Route path="/superadmin" element={<SuperAdminDashboard />} />
                  </Route>

                  {/* Admin */}
                  <Route element={<ProtectedRoute roles={["admin", "superadmin"]} />}>
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="/admin/turfs" element={<TurfManagementPage />} />
                    <Route path="/admin/bookings" element={<BookingManagementPage />} />
                  </Route>

                  {/* Catch-all */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
              </ErrorBoundary>
              <Footer />
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </HelmetProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
