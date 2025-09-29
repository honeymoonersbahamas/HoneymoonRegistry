import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProgressBar } from "@/components/ProgressBar";
import { WishlistForm } from "@/components/WishlistForm";
import { ItemForm } from "@/components/ItemForm";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showWishlistForm, setShowWishlistForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingWishlist, setEditingWishlist] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedWishlistId, setSelectedWishlistId] = useState("");

  // Fetch user's wishlists
  const { data: wishlists = [], isLoading: wishlistsLoading } = useQuery({
    queryKey: ["/api/wishlists"],
    enabled: !!user,
  });

  // Get the first wishlist (since each user has one wishlist)
  const wishlist = wishlists[0];

  // Fetch wishlist items
  const { data: items = [] } = useQuery({
    queryKey: ["/api/wishlists", wishlist?.id, "items"],
    enabled: !!wishlist?.id,
  });

  // Fetch recent contributions
  const { data: contributions = [] } = useQuery({
    queryKey: ["/api/contributions"],
    enabled: !!wishlist?.id,
  });

  const recentContributions = contributions
    .filter((c: any) => c.wishlist_id === wishlist?.id && c.payment_status === "completed")
    .slice(0, 5);

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: (itemId: string) => apiRequest("DELETE", `/api/wishlist-items/${itemId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlists"] });
      toast({ title: "Item deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSignOut = async () => {
    await signOut();
  };

  const handleCopyUrl = () => {
    if (wishlist) {
      navigator.clipboard.writeText(`${window.location.origin}/wishlist/${wishlist.slug}`);
      toast({ title: "URL copied to clipboard!" });
    }
  };

  const handleDeleteItem = (itemId: string) => {
    if (confirm("Are you sure you want to delete this item?")) {
      deleteItemMutation.mutate(itemId);
    }
  };

  // Profile image upload handlers
  const handleGetProfileImageUploadURL = async () => {
    const response = await apiRequest("POST", "/api/users/profile-image/upload-url");
    return {
      method: "PUT" as const,
      url: response.uploadURL,
    };
  };

  const handleProfileImageUploadComplete = async (result: any) => {
    try {
      const uploadedFile = result.successful[0];
      if (!uploadedFile) {
        throw new Error("No file was uploaded");
      }

      // Update user profile with the new image URL
      await apiRequest("PUT", "/api/users/profile-image", {
        profileImageURL: uploadedFile.uploadURL,
      });

      // Refresh user data
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      
      toast({
        title: "Profile image updated!",
        description: "Your profile image has been successfully updated.",
      });
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to update profile image",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please sign in to access your dashboard</h2>
          <Link href="/login">
            <Button>Sign In</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (wishlistsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const fundedPercentage = wishlist 
    ? Math.round((parseFloat(wishlist.raised_amount) / parseFloat(wishlist.goal_amount)) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Dashboard Navigation */}
      <nav className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center">
                <h1 className="text-2xl font-serif font-bold text-primary">Honeymooners</h1>
                <i className="fas fa-heart text-primary ml-2"></i>
              </Link>
              <span className="ml-4 text-muted-foreground">|</span>
              <span className="ml-4 font-medium">{user.name}'s Dashboard</span>
            </div>
            <div className="flex items-center space-x-4">
              {wishlist && (
                <Link href={`/wishlist/${wishlist.slug}`}>
                  <Button variant="outline" className="bg-[#8B0000] text-[#ffffff]" data-testid="button-view-public">
                    <i className="fas fa-external-link-alt mr-2"></i>View Public Page
                  </Button>
                </Link>
              )}
              <div className="relative">
                <Button variant="ghost" onClick={handleSignOut} data-testid="button-sign-out">
                  <i className="fas fa-user-circle text-xl mr-2"></i>
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!wishlist ? (
          // No wishlist yet - show creation form
          <div className="text-center py-16">
            <h2 className="text-3xl font-serif font-bold mb-6">Create Your First Honeymoon Fund</h2>
            <p className="text-xl text-muted-foreground mb-8">
              Get started by creating your beautiful honeymoon fund page
            </p>
            <Button
              onClick={() => setShowWishlistForm(true)}
              className="bg-primary text-primary-foreground px-8 py-4 text-lg"
              data-testid="button-create-first-fund"
            >
              Create Your Fund
            </Button>
          </div>
        ) : (
          <>
            {/* Dashboard Header with Stats */}
            <div className="mb-8">
              <h2 className="text-3xl font-serif font-bold mb-6">Dashboard Overview</h2>
              
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Goal Amount</p>
                        <p className="text-2xl font-bold" data-testid="text-goal-amount">
                          ${parseFloat(wishlist.goal_amount).toLocaleString()}
                        </p>
                      </div>
                      <i className="fas fa-target text-2xl text-primary"></i>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Raised So Far</p>
                        <p className="text-2xl font-bold text-chart-1" data-testid="text-raised-amount">
                          ${parseFloat(wishlist.raised_amount).toLocaleString()}
                        </p>
                      </div>
                      <i className="fas fa-chart-line text-2xl text-chart-1"></i>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Funded</p>
                        <p className="text-2xl font-bold" data-testid="text-funded-percentage">
                          {fundedPercentage}%
                        </p>
                      </div>
                      <i className="fas fa-percentage text-2xl text-secondary"></i>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Contributors</p>
                        <p className="text-2xl font-bold" data-testid="text-contributors-count">
                          {recentContributions.length}
                        </p>
                      </div>
                      <i className="fas fa-users text-2xl text-accent-foreground"></i>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Progress Bar */}
              <Card className="mb-8">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Funding Progress</h3>
                  <ProgressBar
                    current={parseFloat(wishlist.raised_amount)}
                    goal={parseFloat(wishlist.goal_amount)}
                    className="mb-2"
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>${parseFloat(wishlist.raised_amount).toLocaleString()} raised</span>
                    <span>${parseFloat(wishlist.goal_amount).toLocaleString()} goal</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Wishlist Management */}
              <div className="lg:col-span-2 space-y-8">
                {/* Wishlist Info */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-semibold">Tell Us Your Story</h3>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditingWishlist(wishlist);
                          setShowWishlistForm(true);
                        }}
                        data-testid="button-edit-wishlist"
                      >
                        <i className="fas fa-edit mr-2"></i>Edit Details
                      </Button>
                    </div>
                    
                    {/* Wishlist Preview */}
                    <div className="border border-border rounded-lg p-4 bg-muted/20">
                      {wishlist.hero_image_url && (
                        <img
                          src={wishlist.hero_image_url}
                          alt="Wishlist hero"
                          className="w-full h-48 object-cover rounded-lg mb-4"
                        />
                      )}
                      <h4 className="text-lg font-semibold mb-2">{wishlist.title}</h4>
                      <p className="text-muted-foreground text-sm line-clamp-3">
                        {wishlist.story}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Wishlist Items */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-semibold">Honeymoon Wishlist</h3>
                      <Button
                        onClick={() => {
                          setSelectedWishlistId(wishlist.id);
                          setEditingItem(null);
                          setShowItemForm(true);
                        }}
                        className="bg-[#8B0000] text-[#fffcfc]"
                        data-testid="button-add-item"
                      >
                        <i className="fas fa-plus mr-2"></i>Add Experience
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      {items.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <i className="fas fa-plus-circle text-4xl mb-4"></i>
                          <p>No experiences added yet. Create your first one!</p>
                        </div>
                      ) : (
                        items.map((item: any) => (
                          <div key={item.id} className="p-4 border border-border rounded-lg">
                            <div className="flex items-start space-x-4 mb-3">
                              {item.image_url && (
                                <img
                                  src={item.image_url}
                                  alt={item.title}
                                  className="w-20 h-20 object-cover rounded-lg"
                                />
                              )}
                              <div className="flex-1">
                                <h4 className="font-semibold">{item.title}</h4>
                                <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-[#8B0000]">
                                    ${parseFloat(item.price).toLocaleString()}
                                  </span>
                                  <div className="flex items-center space-x-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setEditingItem(item);
                                        setSelectedWishlistId(wishlist.id);
                                        setShowItemForm(true);
                                      }}
                                      data-testid={`button-edit-item-${item.id}`}
                                    >
                                      <i className="fas fa-edit"></i>
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeleteItem(item.id)}
                                      className="text-destructive hover:text-destructive/80"
                                      data-testid={`button-delete-item-${item.id}`}
                                    >
                                      <i className="fas fa-trash"></i>
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            {/* Item Progress Bar */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">
                                  Raised: ${(item.raisedAmount || 0).toLocaleString()}
                                </span>
                                <span className="font-medium text-[#8B0000]">
                                  {item.fundedPercentage || 0}% funded
                                </span>
                              </div>
                              <Progress 
                                value={item.fundedPercentage || 0} 
                                className="h-2"
                                data-testid={`progress-item-${item.id}`}
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Profile Image */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Your Profile</h3>
                    <div className="flex flex-col items-center space-y-4">
                      <div className="relative">
                        <div className="w-20 h-20 rounded-full overflow-hidden bg-muted border-4 border-border">
                          {user.profile_image_url ? (
                            <img
                              src={user.profile_image_url}
                              alt={`${user.name} profile`}
                              className="w-full h-full object-cover"
                              data-testid="img-profile-current"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-100 to-red-100">
                              <i className="fas fa-heart text-2xl text-[#8B0000]"></i>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-sm">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <ObjectUploader
                        maxNumberOfFiles={1}
                        maxFileSize={5242880} // 5MB for profile images
                        onGetUploadParameters={handleGetProfileImageUploadURL}
                        onComplete={handleProfileImageUploadComplete}
                        buttonClassName="bg-[#8B0000] text-white text-sm w-full"
                      >
                        <i className="fas fa-camera mr-2"></i>
                        {user.profile_image_url ? "Update Photo" : "Upload Photo"}
                      </ObjectUploader>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
                    <div className="space-y-3">
                      <Button
                        variant="ghost"
                        className="w-full justify-start"
                        onClick={handleCopyUrl}
                        data-testid="button-copy-url"
                      >
                        <i className="fas fa-share-alt text-primary mr-3"></i>Copy Fund URL
                      </Button>
                      <Button
                        variant="ghost"
                        className="w-full justify-start"
                        data-testid="button-generate-qr"
                      >
                        <i className="fas fa-qrcode text-secondary mr-3"></i>Generate QR Code
                      </Button>
                      <Link href="/admin">
                        <Button
                          variant="ghost"
                          className="w-full justify-start"
                          data-testid="button-export-contributions"
                        >
                          <i className="fas fa-download text-chart-1 mr-3"></i>Export Contributions
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Contributions */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Recent Contributions</h3>
                    <div className="space-y-3">
                      {recentContributions.length === 0 ? (
                        <p className="text-muted-foreground text-sm">No contributions yet</p>
                      ) : (
                        recentContributions.map((contribution: any) => (
                          <div key={contribution.id} className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-sm">{contribution.donor_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(contribution.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <span className="text-chart-1 font-semibold">
                              ${parseFloat(contribution.amount).toLocaleString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Share Tools */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Share Your Fund</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="block text-sm font-medium mb-2">Your Fund URL</Label>
                        <div className="flex">
                          <Input
                            value={`honeyfund.app/wishlist/${wishlist.slug}`}
                            readOnly
                            className="flex-1 rounded-r-none bg-muted/50 text-sm"
                          />
                          <Button
                            onClick={handleCopyUrl}
                            className="bg-[#8B0000] text-primary-foreground rounded-l-none"
                            data-testid="button-copy-url-input"
                          >
                            <i className="fas fa-copy"></i>
                          </Button>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button className="flex-1 bg-[#1877f2] text-white text-sm">
                          <i className="fab fa-facebook-f mr-2"></i>Facebook
                        </Button>
                        <Button className="flex-1 bg-[#1da1f2] text-white text-sm">
                          <i className="fab fa-twitter mr-2"></i>Twitter
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Dialogs */}
      <Dialog open={showWishlistForm} onOpenChange={setShowWishlistForm}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>
            {editingWishlist ? 'Edit Wishlist' : 'Create New Wishlist'}
          </DialogTitle>
          <DialogDescription>
            {editingWishlist ? 'Make changes to your wishlist details' : 'Create a beautiful wishlist for your honeymoon fund'}
          </DialogDescription>
          <WishlistForm
            onSuccess={() => {
              setShowWishlistForm(false);
              setEditingWishlist(null);
              queryClient.invalidateQueries({ queryKey: ["/api/wishlists"] });
            }}
            initialData={editingWishlist}
            wishlistId={editingWishlist?.id}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showItemForm} onOpenChange={setShowItemForm}>
        <DialogContent>
          <DialogTitle>
            {editingItem ? 'Edit Item' : 'Add New Item'}
          </DialogTitle>
          <DialogDescription>
            {editingItem ? 'Update the details for this wishlist item' : 'Add a new item to your wishlist'}
          </DialogDescription>
          <ItemForm
            wishlistId={selectedWishlistId}
            onSuccess={() => {
              setShowItemForm(false);
              setEditingItem(null);
              queryClient.invalidateQueries({ queryKey: ["/api/wishlists"] });
            }}
            onCancel={() => {
              setShowItemForm(false);
              setEditingItem(null);
            }}
            initialData={editingItem}
            itemId={editingItem?.id}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
