import { AuthFlowLogo } from '@/components/icons';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="mb-4 flex justify-center">
          <AuthFlowLogo className="w-10 h-10 text-primary" />
        </div>
        {children}
      </div>
    </div>
  );
}
