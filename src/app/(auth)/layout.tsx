import { Logo } from "@/components/layout/logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { isSupabaseConfigured } from "@/lib/env";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="p-6">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 pb-24">
        {!isSupabaseConfigured && (
          <Alert>
            <AlertTitle>Setup needed</AlertTitle>
            <AlertDescription>
              Add your Supabase keys to .env.local, then restart the server. The
              README has the steps.
            </AlertDescription>
          </Alert>
        )}
        {children}
      </main>
    </div>
  );
}
