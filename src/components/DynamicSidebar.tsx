"use client";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  Users,
  HeartHandshake,
  ChevronDown,
  Plus,
  ChevronUp,
  User2,
  BookText,
  LogOut,
  UserStarIcon,
  ShieldPlus,
  ClipboardClock,
  SmilePlus,
  UserRoundCheck,
  Puzzle,
  CalendarCheck2,
  ImagePlus,
  School,
  ListOrdered,
  BookOpenCheck,
  Gamepad2,
  MessageCircleQuestionMark,
  ClipboardList,
  Bed,
  ClipboardPlus,
  ShieldUser,
  ShieldCheck,
  BookImage,
  BookUp2,
  BookOpenText,
  NotebookText,
  Brain,
  BriefcaseBusiness,
  PlugZap,
} from "lucide-react";
import Link from "next/link";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import { DropdownMenu } from "@radix-ui/react-dropdown-menu";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import { useAuth } from "@/contexts/authContext";


export default function DynamicSidebar() {

  const {
    auth: { user },
    getPermissionNames,
    logout,
  } = useAuth();

  const permissionNames = getPermissionNames();


  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/">
                <HeartHandshake /> <span>Soul-Space</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        
        {permissionNames.includes("view_subscription_plan") && (
          <SidebarGroup>
            <SidebarGroupLabel>Subscriptions</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <Link href="/dashboard/SubscriptionPlans">
                      <UserRoundCheck />
                      Subscriptions
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* User Management*/}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                User Management
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {permissionNames.includes("view_user") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/users">
                          <Users /> Manage Users
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_user") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Admins">
                          <UserStarIcon /> Admins
                        </Link>
                      </SidebarMenuButton>
                      {permissionNames.includes("create_user") && (
                        <SidebarMenuSub>
                          <SidebarMenuSubButton asChild>
                            <Link href="/dashboard/Admins/Add">
                              {" "}
                              <ShieldPlus /> Add Admin
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSub>
                      )}
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_appointments") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Appointments">
                          <ClipboardClock /> Appointments
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  
                  {permissionNames.includes("view_user_mood") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/UserMoods">
                          <SmilePlus /> User Moods
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}

                  {permissionNames.includes("view_user_mood") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/TipsOfTheDay">
                          <SmilePlus /> Tips of the day
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>
        {/* )} */}

         {/* Counselling & Services */}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                Counselling & Services
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {permissionNames.includes("view_counselling_type") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/CounsellingTypes">
                          <Brain /> Counselling Types
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_psychologist_service") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Services">
                          <BriefcaseBusiness /> Services
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  
                  {permissionNames.includes("view_availability") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Availability">
                          <CalendarCheck2 /> Availability
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Medias and coupons */}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                Medias & Coupons
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  
                  {permissionNames.includes("view_coupon") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Coupons">
                          <Puzzle /> Manage Coupons
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  
                  {permissionNames.includes("view_media") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Medias">
                          <ImagePlus /> Medias
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Courses contents*/}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                Courses
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  
                  {permissionNames.includes("view_category") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        
                        <Link href="/dashboard/Category">
                          <BookUp2 />
                          Category
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_course") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Courses">
                          <School /> Courses
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_course") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/CourseModules">
                          <ListOrdered /> Course Modules
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_course") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/CourseContent">
                          <BookOpenCheck /> Course Content
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  
                  {permissionNames.includes("view_quiz") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Quiz">
                          <ClipboardPlus /> Manage Quiz
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>


        {/* Test game contents*/}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                Test & games
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  
                  {permissionNames.includes("view_test_game") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/TestGame">
                          <Gamepad2 /> Test Game
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_test_game") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/TestGameQuestions">
                          <MessageCircleQuestionMark /> Test Game questions
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_test_game") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/TestGameResult">
                          <ClipboardList /> Test Game Result
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_sleep_meditation") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/SleepMeditations">
                          <Bed /> Sleep & Meditations
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Role Permissions contents*/}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                Role & Permissions
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {permissionNames.includes("view_permission") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Permissions">
                          <ShieldUser /> Permissions
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_role") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/Rolemanage">
                          <ShieldCheck /> Roles
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>
        
        {/* Blogs contents*/}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                Blogs
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {permissionNames.includes("view_blog") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/ManageBlogs">
                          <BookImage /> Manage Blogs
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_blog_category") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/blogCategories">
                          <BookText />
                          Blogs category
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

        {/* Pages */}
        <Collapsible defaultOpen className="group/collapsible">
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <CollapsibleTrigger>
                Pages
                <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180" />
              </CollapsibleTrigger>
            </SidebarGroupLabel>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {permissionNames.includes("view_page") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/ManagePages">
                          <BookOpenText /> Manage pages
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {permissionNames.includes("view_page") && (
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild>
                        <Link href="/dashboard/LandingPage/ViewLandingPages">
                          {" "}
                          <NotebookText /> View Pages
                        </Link>
                      </SidebarMenuButton>
                      {permissionNames.includes("create_page") && (
                        <SidebarMenuSub>
                          <SidebarMenuSubButton asChild>
                            <Link href="/dashboard/LandingPage">
                              <Plus /> Landing Page
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSub>
                      )}
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>

       
        {permissionNames.includes("view_settings") && (
          <SidebarGroup>
            <SidebarGroupLabel>Settings</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild>
                    <Link href="/dashboard/Integrations">
                      <PlugZap />
                      Integrations
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuSubButton>
                  <User2 /> {user?.first_name} <ChevronUp className="ml-auto" />
                </SidebarMenuSubButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Link href="/dashboard/UserProfile">Account</Link>
                </DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>

                <DropdownMenuItem asChild>
                  {/* action={logout} */}
                  <form action={logout}>
                    <Button
                      variant="ghost"
                      type="submit"
                      className="flex items-center text-destructive"
                    >
                      <LogOut className="h-2 w-2" />
                      <span>Sign Out</span>
                    </Button>
                  </form>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
