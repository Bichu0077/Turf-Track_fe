import { Link, useLocation, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

type NavItem = { to: string; label: string; requireAuth?: boolean };

const navLinks: NavItem[] = [
  { to: "/", label: "Home" },
  { to: "/bookings", label: "My Bookings", requireAuth: true },
  { to: "/admin", label: "Admin" },
  { to: "/superadmin", label: "Super Admin" },
];

const adminLinks: NavItem[] = [
  { to: "/admin/turfs", label: "Manage Turfs" },
  { to: "/admin/bookings", label: "Manage Bookings" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout, token } = useAuth();

  const handleNavClick = (link: NavItem, e: React.MouseEvent) => {
    // If link requires auth and user is not logged in, redirect to login
    if (link.requireAuth && !token) {
      e.preventDefault();
      navigate('/login');
      return;
    }
  };

  const isOwner = user?.role === 'admin' || user?.role === 'superadmin';
  const links = navLinks.filter((l) => {
    if (l.to === '/admin') return isOwner;
    if (l.to === '/superadmin') return user?.role === 'superadmin';
    return true; // "My Bookings" sends visitors to the login page
  });
  const renderLink = (l: NavItem) => (
    <Link
      key={l.to}
      to={l.to}
      onClick={(e) => handleNavClick(l, e)}
      className={cn(
        "text-sm transition-colors hover:text-primary",
        pathname === l.to ? "text-primary" : "text-muted-foreground"
      )}
    >
      {l.label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur">
      <nav className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary">
            <img src="/logo.png" alt="" className="h-full w-full object-contain" />
          </span>
          <span className="font-semibold">TurfTrack</span>
        </Link>
        <div className="hidden gap-6 md:flex">{links.map(renderLink)}</div>
        <div className="flex items-center gap-2">
          {!token ? (
            <>
              <Link to="/login"><Button variant="ghost">Log in</Button></Link>
              <Link to="/register"><Button variant="premium">Sign up</Button></Link>
            </>
          ) : (
            <>
              <Link to="/profile" className="flex items-center">
                <Avatar>
                  <AvatarImage src={user?.avatar || user?.profile_pic} alt={user?.name} />
                  <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
                </Avatar>
              </Link>
              <Button variant="ghost" onClick={logout}>Log out</Button>
            </>
          )}
        </div>
      </nav>
      {/* Phones: the links get a row of their own, including those of the admin sidebar */}
      <nav aria-label="Pages" className="container flex gap-6 overflow-x-auto whitespace-nowrap pb-3 md:hidden">
        {[...links, ...(isOwner ? adminLinks : [])].map(renderLink)}
      </nav>
    </header>
  );
}
