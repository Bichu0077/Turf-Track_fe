import { Helmet } from "react-helmet-async";
import { useNavigate, Link } from "react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/errors";
import { useAuth } from "@/hooks/useAuth";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() { 
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login } = useAuth();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  function onSubmit(values: FormData) {
    login(values.email, values.password)
      .then(() => {
        toast({ title: 'Welcome back', description: 'Logged in successfully' });
        navigate('/');
      })
      .catch((e) => {
        toast({ title: 'Login failed', description: getErrorMessage(e), variant: 'destructive' });
      });
  }

  return (
    <main className="container py-10">
      <Helmet>
        <title>Login</title>
        <meta name="description" content="Login to manage your bookings." />
        <link rel="canonical" href="/login" />
      </Helmet>
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-semibold">Login</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium">Email</label>
            <Input id="email" type="email" {...register('email')} />
            {errors.email && <p className="text-sm text-destructive mt-1">{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
            <Input id="password" type="password" {...register('password')} />
            {errors.password && <p className="text-sm text-destructive mt-1">{errors.password.message}</p>}
          </div>
          <Button type="submit" variant="hero" className="w-full">Login</Button>
          <div className="text-center space-y-2">
            <Link 
              to="/forgot-password" 
              className="text-sm text-muted-foreground hover:text-primary underline block"
            >
              Forgot your password?
            </Link>
            <div className="text-sm">
              Don't have an account?{" "}
              <Link 
                to="/register" 
                className="text-primary hover:underline"
              >
                Sign up
              </Link>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
