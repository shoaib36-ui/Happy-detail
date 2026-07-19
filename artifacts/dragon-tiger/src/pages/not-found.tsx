import { useLocation } from "wouter";

export default function NotFound() {
  const [location] = useLocation();

  return (
    <div className="flex h-full w-full items-center justify-center bg-background">
      <div className="text-center font-mono space-y-4">
        <h1 className="text-4xl font-bold text-destructive">404</h1>
        <p className="text-muted-foreground">ERR_MODULE_NOT_FOUND</p>
        <p className="text-xs text-muted-foreground mt-2">PATH: {location}</p>
      </div>
    </div>
  );
}
