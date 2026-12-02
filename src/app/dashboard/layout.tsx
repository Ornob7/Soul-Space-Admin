import { cookies } from "next/headers";
import { SidebarProvider } from "@/components/ui/sidebar";
import Navbar from "@/components/Navbar";
import DynamicSidebar from "@/components/DynamicSidebar";
import { Toaster } from "@/components/ui/sonner"

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")?.value === "true";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <div className="flex h-screen" style={{ minHeight: "100vh", width: "100vw" }}>
          <DynamicSidebar />
        
        <main className="flex-1 flex flex-col min-h-screen">
          <Navbar />
          <div className="flex-1 px-4">{children}</div>
           <Toaster />
        </main>
      </div>
    </SidebarProvider>
  );
}