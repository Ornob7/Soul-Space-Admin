"use client";
import { API_BASE_URL } from "@/lib/config";
import { useState } from "react";
import Link from "next/link";
import Lottie from "lottie-react";
import resetPasswordLottie from "../../../public/reset-password.json";
import BounceLoader from "../loading";
import { Eye, EyeOff } from "lucide-react";

export default function ResetPasswordPage() {
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isReset, setIsReset] = useState(false);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    // Validation
    if (password !== confirmPassword) {
      setMessage("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setMessage("Password must be at least 6 characters long");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/admin-auth/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            otp: parseInt(otp),
            password 
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Password reset failed");
        return;
      }

      setMessage("Password reset successfully! You can now login with your new password.");
      setIsReset(true);
      
      // Clear form
      setOtp("");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 relative">
      <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-t from-green-400 via-green-600 to-green-900">
        <div className="shadow-2xl mx-6 md:mx-0 rounded-2xl overflow-hidden w-full max-w-4xl flex">
          {/* Left: Reset Password Form */}
          <div className="backdrop-blur-lg bg-white/10 border border-white/20 w-full md:w-1/2 p-10 flex flex-col justify-center items-center">
            <h1 className="text-3xl text-white text-center mb-2">
              Reset Password
            </h1>
            <p className="text-white/80 text-center mb-8">
              {isReset 
                ? "Your password has been reset successfully!" 
                : "Enter the OTP and your new password"
              }
            </p>
            
            <form onSubmit={handleResetPassword} className="p-6 w-80">
              {!isReset ? (
                <>
                  {/* OTP Input */}
                  <div className="mb-4">
                    <label htmlFor="otp" className="block text-white text-sm font-medium mb-2">
                      OTP Code
                    </label>
                    <input
                      id="otp"
                      type="text"
                      placeholder="Enter 6-digit OTP"
                      className="w-full p-3 border outline-none focus:ring-2 focus:ring-green-400 focus:border-green-500 rounded-lg bg-white/10 text-white placeholder-white/60"
                      value={otp}
                      onChange={(e) => {
                        // Allow only numbers
                        const value = e.target.value.replace(/\D/g, '');
                        // Limit to 6 digits
                        if (value.length <= 6) {
                          setOtp(value);
                        }
                      }}
                      maxLength={6}
                      required
                    />
                  </div>

                  {/* New Password Input */}
                  <div className="mb-4">
                    <label htmlFor="password" className="block text-white text-sm font-medium mb-2">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter new password"
                        className="w-full p-3 pr-10 border outline-none focus:ring-2 focus:ring-green-400 focus:border-green-500 rounded-lg bg-white/10 text-white placeholder-white/60"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password Input */}
                  <div className="mb-6">
                    <label htmlFor="confirmPassword" className="block text-white text-sm font-medium mb-2">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm new password"
                        className="w-full p-3 pr-10 border outline-none focus:ring-2 focus:ring-green-400 focus:border-green-500 rounded-lg bg-white/10 text-white placeholder-white/60"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/70 hover:text-white"
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition duration-200"
                  >
                    {loading ? "Resetting..." : "Reset Password"}
                  </button>
                </>
              ) : (
                <div className="text-center">
                  <div className="text-green-400 text-4xl mb-4">✓</div>
                  <p className="text-white mb-6">Password reset successful!</p>
                  <Link 
                    href="/login" 
                    className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition duration-200 inline-block"
                  >
                    Back to Login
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
              
              {!isReset && (
                <div className="mt-6 text-center">
                  <Link 
                    href="/forgot-password" 
                    className="text-white/80 hover:text-white underline text-sm transition duration-200"
                  >
                    Resend OTP?
                  </Link>
                </div>
              )}
            </form>
          </div>

          {/* Right: Lottie Animation */}
          <div className="md:w-1/2 md:flex flex-col bg-gray-100 items-center justify-center hidden">
            <Lottie 
              animationData={resetPasswordLottie} 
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