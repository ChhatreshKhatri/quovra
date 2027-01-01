import { Sidebar } from "@/components/Sidebar";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex max-w-7xl gap-6 px-3 py-4 sm:px-4 sm:py-6">
      <Sidebar />
      {children}
    </main>
  );
}
