

## Getting Started

First, run the development server:

```bash
npm run dev

Live: https://soul-space-4dxys5t2k-salar-hassans-projects.vercel.app/


Mental Wellness Platform
This is a Next.js application for a mental wellness platform with role-based authentication and a permission-based sidebar. It includes login, logout, and permission management features, currently using static data with plans for backend integration (Node.js/MySQL).
Features

Login Page: admin1@example.com   pass: test1234 .    Sets an auth_token cookie and redirects to /dashboard.
Logout Functionality: Available in Navbar (client component) and DynamicSidebar (server component). Deletes auth_token and redirects to /login.
Permission-Based Sidebar: Displays navigation links based on user permissions, fetched from app/lib/auth.ts.
Permissions Management: Admins can grant/revoke permissions for users via /permissions.
Middleware: Protects routes based on permissions, redirecting unauthorized users to /unauthorized.

Project Structure

app/login/page.tsx: Login page set auth_token and redirect to /dashboard.
app/lib/actions.ts: Server actions for logout, grantPermission, and revokePermission with "use server".
app/lib/auth.ts: Authentication logic for getCurrentUser, getUserPermissions, and getUsers using a static user array.
app/components/Navbar.tsx: Client component with a user dropdown for logout, theme toggle, and dashboard link.
app/components/DynamicSidebar.tsx: Server component rendering sidebar links based on user permissions, with a logout button.
app/permissions/page.tsx: Admin-only page to manage user permissions.
app/middleware.ts: Protects routes based on permissions.
app/layout.tsx: Root layout with SidebarProvider, ThemeProvider, DynamicSidebar, and Navbar.

Setup


Install Dependencies:
npm install


Run the Development Server:
npm run dev

Open http://localhost:3000 in your browser.

Build for Production:
npm run build
npm start



Usage

Login:

Redirects to /dashboard with auth_token set in cookies.


Sidebar Navigation:

Admin (admin1): Sees all routes (/dashboard, /users/*, /subscriptions, /content/*, /sessions, /reports/*, /export, /permissions).
HR (hr1): Sees /dashboard, /reports/*, /export.
Accountant (accountant1): Sees /dashboard, /subscriptions.
Links are dynamically shown based on permissions from app/lib/auth.ts.


Logout:

In Navbar, click the user avatar > “Logout”.
In DynamicSidebar, click “Sign Out”.
Deletes auth_token and redirects to /login.


Permissions Management:

Log in as admin1, go to /permissions.
Grant/revoke permissions for users using checkboxes.
Changes persist in the static users array (in-memory).


Protected Routes:

Accessing protected routes (e.g., /dashboard) without auth_token redirects to /login.
Missing permissions redirect to /unauthorized.



Debugging

Logs:
app/lib/actions.ts: Logs Logout server action triggered and auth_token deleted for logout, and permission actions for /permissions.
app/components/DynamicSidebar.tsx: Logs rendered permissions.
app/components/Navbar.tsx: Logs button clicks in browser console.


Check Cookies: In browser dev tools (Application > Cookies), verify auth_token is set on


Logout Not Working:


Backend Integration:

Replace static users array in app/lib/auth.ts and app/lib/actions.ts with API calls to a Node.js/MySQL backend.
Update loginAction to call POST /api/auth/login.
Update logout to call POST /api/auth/logout.
Update grantPermission and revokePermission to call POST /api/admin/grant-permission and POST /api/admin/revoke-permission.



Unauthorized Access:
After logout, try /dashboard → Should redirect to /login.
As hr1, try /permissions → Should redirect to /unauthorized.



Dependencies

Next.js: 14.x (for server actions, app router).
Shadcn/UI: For components (Button, Sidebar, DropdownMenu, etc.).
Lucide Icons: For icons (LogOut, Home, etc.).
Next Themes: For theme toggle in Navbar.

Next Folder Structure.

app                         
├─ api                      
│  ├─ auth                  
│  │  ├─ login              
│  │  │  └─ route.ts        
│  │  └─ register           
│  │     └─ route.ts        
│  ├─ blogs                 
│  │  ├─ [id]               
│  │  │  └─ route.ts        
│  │  └─ route.ts           
│  ├─ me                    
│  │  └─ route.ts           
│  ├─ protected             
│  │  └─ route.ts           
│  ├─ questions             
│  │  ├─ [id]               
│  │  │  └─ route.ts        
│  │  └─ route.ts           
│  └─ users                 
│     ├─ [id]               
│     │  └─ route.ts        
│     └─ route.ts           
├─ content                  
│  ├─ blogs                 
│  │  └─ page.tsx           
│  ├─ games                 
│  │  └─ page.tsx           
│  └─ quizzes               
│     └─ page.tsx           
├─ dashboard                
│  ├─ AddBlog               
│  │  └─ page.tsx           
│  ├─ AddQuiz               
│  │  └─ page.tsx           
│  ├─ AddSubscription       
│  │  └─ page.tsx           
│  ├─ ManageBlog            
│  │  └─ page.tsx           
│  ├─ reports               
│  │  └─ page.tsx           
│  ├─ sessions              
│  │  └─ page.tsx           
│  ├─ subscriptions         
│  │  └─ page.tsx           
│  ├─ unauthorized          
│  │  └─ page.tsx           
│  ├─ users                 
│  │  ├─ clients            
│  │  │  ├─ columns.tsx     
│  │  │  ├─ data-table.tsx  
│  │  │  └─ page.tsx        
│  │  ├─ psychologists      
│  │  │  ├─ columns.tsx     
│  │  │  ├─ data-table.tsx  
│  │  │  └─ page.tsx        
│  │  ├─ [username]         
│  │  │  └─ page.tsx        
│  │  ├─ columns.tsx        
│  │  ├─ data-table.tsx     
│  │  └─ page.tsx           
│  ├─ layout.tsx            
│  ├─ loading.tsx           
│  └─ page.tsx              
├─ login                    
│  └─ page.tsx              
├─ register                 
│  └─ page.tsx              
├─ favicon.ico              
├─ globals.css              
├─ layout.tsx               
├─ loading.tsx              
├─ middleware.ts            
└─ page.tsx                 
