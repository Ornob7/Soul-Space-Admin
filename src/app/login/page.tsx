"use client";
import { API_BASE_URL } from "@/lib/config";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import BounceLoader from "../loading";
import Lottie from "lottie-react";
import registerLottieData from "../../../public/codework.json";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import Cookies from "js-cookie";
import { userCookie } from "@/lib/userCookie";
import { useAuth } from "@/contexts/authContext";

export default function LoginPage() {
  const { setAuth, auth } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true); // Add loading state for auth check

  const router = useRouter();

  // Check if user is already logged in
  useEffect(() => {
    const checkAuth = () => {
      const accessToken = Cookies.get("accessToken");
      const userData = Cookies.get("user");

      if (accessToken && userData) {
        // User is already logged in, redirect to dashboard
        router.push("/dashboard");
      } else {
        // User is not logged in, show login form
        setCheckingAuth(false);
      }
    };

    checkAuth();
  }, [router]);

  // Also check from auth context
  useEffect(() => {
    if (auth.isAuthenticated) {
      router.push("/dashboard");
    }
  }, [auth.isAuthenticated, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin-auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Login failed");
        setLoading(false);
        return;
      }

      // Store tokens
      Cookies.set("accessToken", data.data.accessToken, { expires: 7 });
      Cookies.set("refreshToken", data.data.refreshToken, { expires: 7 });
      Cookies.set("user", userCookie(data.data.admin), { expires: 7 });

      // Update context - now includes isAuthenticated
      setAuth({
        user: data.data.admin,
        accessToken: data.data.accessToken,
        isAuthenticated: true,
      });

      setMessage("Logged in successfully");
      router.push("/dashboard");
    } catch (error) {
      setMessage("Network error");
    } finally {
      setLoading(false);
    }
  };

  // Show loading while checking authentication
  if (checkingAuth) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-t from-sky-400 via-sky-600 to-blue-950">
        <BounceLoader />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 relative">
      <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-t from-sky-400 via-sky-600 to-blue-950">
        <div className="shadow-2xl mx-6 md:mx-0 rounded-2xl overflow-hidden w-full max-w-4xl flex">
          {/* Left: Login Form */}
          <div className="backdrop-blur-lg bg-white/10 border border-white/20 w-full md:w-1/2 p-10 flex flex-col justify-center items-center">
            <h1 className="text-3xl text-white text-center mb-8">
              Welcome to Soul Space
            </h1>
            <form onSubmit={handleLogin} className=" p-6 w-80">
              <h2 className="text-2xl font-bold mb-4">Login</h2>
              <input
                type="email"
                placeholder="Email"
                className="w-full p-2 border outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-500 rounded mb-3"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <div className="relative w-full">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  className="w-full p-2 pr-16 border outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-500  rounded mb-3"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-5 transform -translate-y-1/2 text-white"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <button
                type="submit"
                className="w-full bg-green-500 text-white py-2 rounded hover:bg-green-600"
              >
                Login
              </button>
              {message && <p className="mt-3 text-sm">{message}</p>}
            </form>
            <div className="mt-4 text-center">
              <Link
                href="/forgot-password"
                className="text-white/80 hover:text-white underline text-sm transition duration-200"
              >
                Forgot Password?
              </Link>
            </div>
          </div>

          {/* Right div*/}
          <div className=" md:w-1/2 md:flex flex-col bg-gray-100 items-center justify-center hidden ">
            <Lottie animationData={registerLottieData}></Lottie>
          </div>
        </div>
      </div>
      {/* Loader Overlay */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
          <BounceLoader />
        </div>
      )}
    </div>
  );
}