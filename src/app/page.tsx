import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function Home() {
  // Check for authentication cookies
  const cookieStore = await cookies();
  
  // Check for accessToken (based on your authContext)
  const accessToken = cookieStore.get("accessToken")?.value;
  
  if (accessToken) {
    // User is authenticated, redirect to dashboard
    redirect("/dashboard");
  } else {
    // User is not authenticated, redirect to login
    redirect("/login");
  }
}