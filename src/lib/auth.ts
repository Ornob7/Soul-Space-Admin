import { API_BASE_URL } from "@/lib/config";

// import {
//   signInWithEmailAndPassword,
//   createUserWithEmailAndPassword,
// } from "firebase/auth";
// import jwt from "jsonwebtoken";
// import { auth, db } from "./firebase";
// import { doc, getDoc, setDoc } from "firebase/firestore";

// //  Defines user type (matches Firestore "users" collection schema)
// export interface AppUser {
//   uid: string;
//   email: string;
//   role: string;
//   permissions: string[];
// }

// export async function getCurrentUser(token?: string): Promise<AppUser | null> {
//   if (!token) {
//     console.log("No token provided");
//     return null;
//   }

//   try {
//     console.log("Verifying JWT with secret:", process.env.JWT_SECRET ? "Set" : "Missing");
//     const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { uid: string };
//     console.log("Decoded JWT:", decoded);
//     const userDoc = await getDoc(doc(db, "users", decoded.uid));

//     if (!userDoc.exists()) {
//       console.log("No Firestore user document for UID:", decoded.uid);
//       return null;
//     }

//     const data = userDoc.data();
//     console.log("Fetched user data:", data);

//     // Parse permissions if stored as a string
//     const permissions = Array.isArray(data.permissions)
//       ? data.permissions
//       : typeof data.permissions === "string"
//       ? JSON.parse(data.permissions)
//       : [];

//     return {
//       uid: decoded.uid,
//       email: data.email || "",
//       role: data.role || "user",
//       permissions,
//     };
//   } catch (err) {
//     console.error("Error fetching user:", err);
//     return null;
//   }
// }

// export async function getUserPermissions(token?: string): Promise<string[]> {
//   const user = await getCurrentUser(token);
//   const permissions = user?.permissions || [];
//   console.log("getUserPermissions: Permissions:", permissions);
//   return permissions;
// }

// export async function register(email: string, password: string) {
//   const userCred = await createUserWithEmailAndPassword(auth, email, password);

//   // create Firestore user record
//   const userRef = doc(db, "users", userCred.user.uid);
//   await setDoc(userRef, {
//     email,
//     role: "user",
//     permissions: ["view_dashboard"],
//   });

//   const token = jwt.sign(
//     { uid: userCred.user.uid },
//     process.env.JWT_SECRET!,
//     { expiresIn: "1h" }
//   );

//   return { user: userCred.user, token };
// }

// export async function login(email: string, password: string) {
//   const userCred = await signInWithEmailAndPassword(auth, email, password);

//   // fetch Firestore user record
//   const userRef = doc(db, "users", userCred.user.uid);
//   const snap = await getDoc(userRef);

//   if (!snap.exists()) {
//     throw new Error("User record not found in Firestore");
//   }

//   const userData = snap.data() as Omit<AppUser, "uid">;

//   const token = jwt.sign(
//     { uid: userCred.user.uid },
//     process.env.JWT_SECRET!,
//     { expiresIn: "1h" }
//   );

//   return { user: userCred.user, token, userData };
// }


// export async function refreshAccessToken() {
//   const refreshToken = localStorage.getItem("refreshToken");
//   if (!refreshToken) return null;

//   try {
//     const res = await fetch(
//       `${API_BASE_URL}/admin-auth/refresh`,
//       {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ refreshToken }),
//       }
//     );

//     const data = await res.json();

//     if (res.ok) {
//       localStorage.setItem("token", data.data.accessToken);
//       return data.data.accessToken;
//     } else {
//       console.log("Refresh failed:", data.message);
//       return null;
//     }
//   } catch (err) {
//     console.error("Refresh error:", err);
//     return null;
//   }
// }



import { cookies } from "next/headers";

export async function getCurrentUser() {
  const cookieStore = await cookies(); // <-- get the cookie store first
  const token = cookieStore.get("accessToken")?.value;

  if (!token) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/admin-auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!res.ok) return null;

    const data = await res.json();
    return data.data;
  } catch {
    return null;
  }
}

export async function getUserPermissions() {
  const user = await getCurrentUser();
  return user?.role?.permissions || [];
}

