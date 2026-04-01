export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-900 px-4">
      <div className="w-full max-w-md bg-dark-700 rounded-2xl border border-dark-500 p-8">
        {children}
      </div>
    </div>
  );
}
