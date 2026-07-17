export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md  rounded-2xl border border-dark-500 p-8 bg-gray-100 shadow-lg">
        {children}
        
      </div>
    </div>
  );
}
