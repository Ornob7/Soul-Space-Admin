"use client";

import { API_BASE_URL } from "@/lib/config";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Edit, Trash2, Plus, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/authContext";
import EditTipModal from "./EditTipModal";
import CreateTipModal from "./CreateTipModal";
import DeleteTipDialog from "./DeleteTipDialog";

// Types
export interface UserMood {
  id: string;
  title: string;
  slug: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TipOfTheDay {
  id: string;
  title: string;
  description: string;
  for_all: boolean;
  user_moods: UserMood[];
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TipsResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    limit: number;
    page: number;
    total: number;
  };
  data: TipOfTheDay[];
}

export interface UserMoodsResponse {
  statusCode: number;
  success: boolean;
  message: string;
  meta: {
    limit: number;
    page: number;
    total: number;
  };
  data: UserMood[];
}

const BASE_URL = API_BASE_URL;

export default function TipsOfTheDayPage() {
  const { auth, logout } = useAuth(); // Get auth context
  const [tips, setTips] = useState<TipOfTheDay[]>([]);
  const [userMoods, setUserMoods] = useState<UserMood[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [moodsLoading, setMoodsLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedTip, setSelectedTip] = useState<TipOfTheDay | null>(null);
  
  // Helper function to get auth headers
  const getAuthHeaders = () => {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };
    
    if (auth.accessToken) {
      headers["Authorization"] = `Bearer ${auth.accessToken}`;
    }
    
    return headers;
  };
  
  
  
  // Fetch tips
  const fetchTips = async () => {
    try {
      if (!auth.isAuthenticated) {
        setAuthError(true);
        return;
      }
      
      setLoading(true);
      setAuthError(false);
      
      const response = await fetch(
        `${BASE_URL}/tips-of-the-day?searchTerm=${searchTerm}`,
        {
          headers: getAuthHeaders(),
        }
      );
      
      if (response.status === 401) {
        // Unauthorized - token expired or invalid
        toast.error("Session expired. Please login again.");
        logout();
        return;
      }
      
      if (!response.ok) {
        throw new Error(`Failed to fetch tips: ${response.status}`);
      }
      
      const data: TipsResponse = await response.json();
      if (data.success) {
        setTips(data.data);
      } else {
        throw new Error(data.message || "Failed to fetch tips");
      }
    } catch (error: any) {
      console.error("Error fetching tips:", error);
      if (error.message.includes("401") || error.message.includes("unauthorized")) {
        setAuthError(true);
        toast.error("Authentication failed. Please login again.");
      } else {
        toast.error("Failed to load tips");
      }
    } finally {
      setLoading(false);
    }
  };
  
  // Fetch user moods
  const fetchUserMoods = async () => {
    try {
      if (!auth.isAuthenticated) {
        return;
      }
      
      setMoodsLoading(true);
      
      const response = await fetch(
        `${BASE_URL}/user-moods`,
        {
          headers: getAuthHeaders(),
        }
      );
      
      if (response.status === 401) {
        // Unauthorized - token expired or invalid
        return;
      }
      
      if (!response.ok) {
        throw new Error(`Failed to fetch user moods: ${response.status}`);
      }
      
      const data: UserMoodsResponse = await response.json();
      if (data.success) {
        setUserMoods(data.data.filter(mood => mood.is_active));
      } else {
        throw new Error(data.message || "Failed to fetch user moods");
      }
    } catch (error) {
      console.error("Error fetching user moods:", error);
      toast.error("Failed to load user moods");
    } finally {
      setMoodsLoading(false);
    }
  };
  
  // Initial data fetch
  useEffect(() => {
    if (auth.isAuthenticated && auth.accessToken) {
      fetchTips();
      fetchUserMoods();
    }
  }, [auth.isAuthenticated, auth.accessToken]);
  
  // Search effect
  useEffect(() => {
    if (!auth.isAuthenticated) return;
    
    const delayDebounceFn = setTimeout(() => {
      fetchTips();
    }, 500);
    
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, auth.isAuthenticated]);
  
  // Handlers
  const handleCreateSuccess = () => {
    setShowCreateModal(false);
    fetchTips();
    toast.success("Tip created successfully");
  };
  
  const handleEditClick = (tip: TipOfTheDay) => {
    setSelectedTip(tip);
    setShowEditModal(true);
  };
  
  const handleEditSuccess = () => {
    setShowEditModal(false);
    setSelectedTip(null);
    fetchTips();
    toast.success("Tip updated successfully");
  };
  
  const handleDeleteClick = (tip: TipOfTheDay) => {
    setSelectedTip(tip);
    setShowDeleteDialog(true);
  };
  
  const handleDeleteSuccess = () => {
    setShowDeleteDialog(false);
    setSelectedTip(null);
    fetchTips();
    toast.success("Tip deleted successfully");
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };
  
  
  
  // Show auth error
  if (!auth.isAuthenticated || authError) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardContent className="py-10">
            <div className="flex flex-col items-center justify-center space-y-4">
              <AlertCircle className="h-12 w-12 text-red-500" />
              <h3 className="text-lg font-semibold">Authentication Required</h3>
              <p className="text-muted-foreground text-center">
                You need to be logged in to access Tips of the Day. Please login and try again.
              </p>
              <Button onClick={() => window.location.href = '/login'}>
                Go to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <CardTitle className="text-2xl">Tips of the Day</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Manage daily tips for users
              </p>
            </div>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Tip
              </Button>
          </div>
        </CardHeader>
        
        <CardContent>
          {/* Search Bar */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tips..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          {/* Tips Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>For All</TableHead>
                  <TableHead>User Moods</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell 
                      colSpan={7} 
                      className="text-center py-8"
                    >
                      Loading tips...
                    </TableCell>
                  </TableRow>
                ) : tips.length === 0 ? (
                  <TableRow>
                    <TableCell 
                      colSpan={7} 
                      className="text-center py-8 text-muted-foreground"
                    >
                      {searchTerm ? `No tips found for "${searchTerm}"` : "No tips found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  tips.map((tip) => (
                    <TableRow key={tip.id}>
                      <TableCell className="font-medium">{tip.title}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {tip.description}
                      </TableCell>
                      <TableCell>
                        <Badge variant={tip.for_all ? "default" : "secondary"}>
                          {tip.for_all ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {tip.for_all ? (
                            <Badge variant="outline">All Moods</Badge>
                          ) : tip.user_moods.length > 0 ? (
                            tip.user_moods.slice(0, 2).map((mood) => (
                              <Badge key={mood.id} variant="outline">
                                {mood.title}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-sm text-muted-foreground">None</span>
                          )}
                          {!tip.for_all && tip.user_moods.length > 2 && (
                            <Badge variant="outline">
                              +{tip.user_moods.length - 2} more
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={tip.is_active ? "default" : "destructive"}>
                          {tip.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(tip.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditClick(tip)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteClick(tip)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                          </div>
                        </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      {/* Modals */}
      <CreateTipModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onSuccess={handleCreateSuccess}
        userMoods={userMoods}
        loading={moodsLoading}
        authToken={auth.accessToken}
      />
      
      {/* Only render EditTipModal when selectedTip is not null */}
      {selectedTip && (
        <EditTipModal
          open={showEditModal}
          onOpenChange={setShowEditModal}
          onSuccess={handleEditSuccess}
          tip={selectedTip}
          userMoods={userMoods}
          loading={moodsLoading}
          authToken={auth.accessToken}
        />
      )}
      
      {/* Only render DeleteTipDialog when selectedTip is not null */}
      {selectedTip && (
        <DeleteTipDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          onSuccess={handleDeleteSuccess}
          tip={selectedTip}
          authToken={auth.accessToken}
        />
      )}
    </div>
  );
}