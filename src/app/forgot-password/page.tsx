"use client";
import { API_BASE_URL } from "@/lib/config";
import { useState } from "react";
import Link from "next/link";
import Lottie from "lottie-react";
import forgotPasswordLottie from "../../../public/forgot-password.json";
import BounceLoader from "../loading";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin-auth/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Failed to send reset email");
        return;
      }

      setMessage("Password reset email sent successfully! Check your inbox.");
      setIsEmailSent(true);
    } catch (error) {
      setMessage("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 relative">
      <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-t from-purple-400 via-purple-600 to-purple-900">
        <div className="shadow-2xl mx-6 md:mx-0 rounded-2xl overflow-hidden w-full max-w-4xl flex">
          {/* Left: Forgot Password Form */}
          <div className="backdrop-blur-lg bg-white/10 border border-white/20 w-full md:w-1/2 p-10 flex flex-col justify-center items-center">
            <h1 className="text-3xl text-white text-center mb-2">
              Forgot Password?
            </h1>
            <p className="text-white/80 text-center mb-8">
              {isEmailSent 
                ? "Check your email for the reset code" 
                : "Enter your email to reset your password"
              }
            </p>
            
            <form onSubmit={handleForgotPassword} className="p-6 w-80">
              {!isEmailSent ? (
                <>
                  <div className="mb-4">
                    <label htmlFor="email" className="block text-white text-sm font-medium mb-2">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      className="w-full p-3 border outline-none focus:ring-2 focus:ring-purple-400 focus:border-purple-500 rounded-lg bg-white/10 text-white placeholder-white/60"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition duration-200"
                  >
                    {loading ? "Sending..." : "Send Reset Code"}
                  </button>
                </>
              ) : (
                <div className="text-center">
                  <div className="text-green-400 text-4xl mb-4">✓</div>
                  <p className="text-white mb-6">Reset code sent successfully!</p>
                  <Link 
                    href="/reset-password" 
                    className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition duration-200 inline-block"
                  >
                    Proceed to Reset Password
                  </Link>
                </div>
              )}
              
              {message && (
                <p className={`mt-4 text-sm text-center ${
                  message.includes("successfully") ? "text-green-300" : "text-red-300"
                }`}>
                  {message}
                </p>
              )}
              
              <div className="mt-6 text-center">
                <Link 
                  href="/login" 
                  className="text-white/80 hover:text-white underline text-sm transition duration-200"
                >
                  Back to Login
                </Link>
              </div>
            </form>
          </div>

          {/* Right: Lottie Animation */}
          <div className="md:w-1/2 md:flex flex-col bg-gray-100 items-center justify-center hidden">
            <Lottie 
              animationData={forgotPasswordLottie} 
              className="w-4/5"
            />
          </div>
        </div>
      </div>
      
      {/* Loader Overlay */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-50">
          <BounceLoader/>
        </div>
      )}
    </div>
  );
}