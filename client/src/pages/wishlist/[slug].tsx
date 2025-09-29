import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ProgressBar } from "@/components/ProgressBar";
import { ContributionForm } from "@/components/ContributionForm";

export default function PublicWishlist() {
  const [, params] = useRoute("/wishlist/:slug");
  const [showContributionForm, setShowContributionForm] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>();
  
  const slug = params?.slug;

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/wishlist", slug],
    enabled: !!slug,
  });

  const { data: qrCodeData } = useQuery({
    queryKey: ["/api/wishlist", slug, "qr-code"],
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Wishlist Not Found</h2>
          <p className="text-muted-foreground mb-4">The wishlist you're looking for doesn't exist.</p>
          <Link href="/">
            <Button>Go Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { wishlist, items, recentContributions, fundedPercentage } = data;

  const handleContribute = (itemId?: string) => {
    setSelectedItemId(itemId);
    setShowContributionForm(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Simple Navigation */}
      <nav className="bg-card/95 backdrop-blur-sm border-b border-border sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center cursor-pointer">
              <h1 className="text-2xl font-serif font-bold text-primary">Honeymooners</h1>
              <i className="fas fa-heart text-primary ml-2"></i>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section 
        className="relative" 
        style={{
          backgroundImage: wishlist.hero_image_url 
            ? `url(${wishlist.hero_image_url})`
            : 'url(https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=800)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/50"></div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center text-white">
          {/* Couple's Profile Image */}
          {wishlist.user?.profile_image_url && (
            <div className="mb-8 flex justify-center">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-white/90 shadow-xl bg-white">
                <img
                  src={wishlist.user.profile_image_url}
                  alt={`${wishlist.user.name} profile`}
                  className="w-full h-full object-cover"
                  data-testid="img-couple-profile"
                />
              </div>
            </div>
          )}
          
          <h1 className="text-4xl md:text-5xl font-serif font-bold mb-6" data-testid="text-wishlist-title">
            {wishlist.title}
          </h1>
          {wishlist.story && (
            <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto" data-testid="text-wishlist-story">
              {wishlist.story}
            </p>
          )}
          
          {/* Progress Section */}
          <div className="bg-white/95 text-foreground p-8 rounded-xl max-w-2xl mx-auto shadow-xl">
            <div className="grid grid-cols-3 gap-6 mb-6">
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-bold text-chart-1" data-testid="text-raised-amount">
                  ${parseFloat(wishlist.raised_amount).toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground">Raised</p>
              </div>
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-bold" data-testid="text-goal-amount">
                  ${parseFloat(wishlist.goal_amount).toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground">Goal</p>
              </div>
              <div className="text-center">
                <p className="text-2xl md:text-3xl font-bold text-secondary" data-testid="text-funded-percentage">
                  {fundedPercentage}%
                </p>
                <p className="text-sm text-muted-foreground">Funded</p>
              </div>
            </div>
            
            <ProgressBar
              current={parseFloat(wishlist.raised_amount)}
              goal={parseFloat(wishlist.goal_amount)}
              className="mb-6"
            />
            
            <Button
              onClick={() => handleContribute()}
              className="w-full bg-primary text-primary-foreground py-4 text-lg font-semibold"
              data-testid="button-contribute-main"
            >
              <i className="fas fa-heart mr-2"></i>Contribute to Our Honeymoon
            </Button>
          </div>
        </div>
      </section>

      {/* Wishlist Items */}
      {items.length > 0 && (
        <section className="py-16 bg-muted/30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-serif font-bold mb-4">Honeymoon Wishlist</h2>
              <p className="text-xl text-muted-foreground">Help us create unforgettable memories</p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {items.map((item: any) => (
                <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  <CardContent className="p-6">
                    <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                    <p className="text-muted-foreground mb-4">{item.description}</p>
                    
                    {/* Item Progress Bar */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          ${(item.raisedAmount || 0).toLocaleString()} raised
                        </span>
                        <span className="font-medium text-primary">
                          {item.fundedPercentage || 0}% funded
                        </span>
                      </div>
                      <Progress 
                        value={item.fundedPercentage || 0} 
                        className="h-2"
                        data-testid={`progress-item-${item.id}`}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-bold text-primary">
                        ${parseFloat(item.price).toLocaleString()}
                      </span>
                      <Button
                        onClick={() => handleContribute(item.id)}
                        className="bg-secondary text-secondary-foreground"
                        data-testid={`button-contribute-item-${item.id}`}
                      >
                        Contribute
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recent Contributors */}
      {recentContributions.length > 0 && (
        <section className="py-16 bg-card">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-serif font-bold mb-4">Recent Contributors</h2>
              <p className="text-xl text-muted-foreground">Thank you to our amazing friends and family</p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {recentContributions.map((contribution: any) => (
                <div key={contribution.id} className="bg-muted/50 p-6 rounded-xl text-center">
                  <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
                    <i className="fas fa-user text-primary-foreground"></i>
                  </div>
                  <h3 className="font-semibold mb-1">{contribution.donor_name}</h3>
                  <p className="text-chart-1 font-bold text-lg">
                    ${parseFloat(contribution.amount).toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(contribution.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Share Section */}
      <section className="py-16 bg-primary/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-serif font-bold mb-4">Share Our Fund</h2>
          <p className="text-xl text-muted-foreground mb-8">Help spread the word about our honeymoon adventure</p>
          
          <div className="flex justify-center space-x-4 mb-8">
            <Button
              className="bg-[#1877f2] text-white px-6 py-3"
              onClick={() => {
                const url = window.location.href;
                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
              }}
              data-testid="button-share-facebook"
            >
              <i className="fab fa-facebook-f mr-2"></i>Share on Facebook
            </Button>
            <Button
              className="bg-[#1da1f2] text-white px-6 py-3"
              onClick={() => {
                const url = window.location.href;
                const text = `Check out ${wishlist.title} on Honeymooners!`;
                window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
              }}
              data-testid="button-share-twitter"
            >
              <i className="fab fa-twitter mr-2"></i>Share on Twitter
            </Button>
            <Button
              className="bg-secondary text-secondary-foreground px-6 py-3"
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                // Could add toast notification here
              }}
              data-testid="button-copy-link"
            >
              <i className="fas fa-link mr-2"></i>Copy Link
            </Button>
          </div>
          
          {/* QR Code placeholder */}
          <div className="inline-block p-6 bg-card rounded-xl shadow-sm">
            <div className="w-32 h-32 bg-muted rounded-lg flex items-center justify-center mx-auto mb-4">
              {qrCodeData?.qrCode ? (
                <img 
                  src={qrCodeData.qrCode} 
                  alt="QR Code for wishlist" 
                  className="w-full h-full object-contain rounded-lg"
                  data-testid="qr-code-image"
                />
              ) : (
                <i className="fas fa-qrcode text-4xl text-muted-foreground"></i>
              )}
            </div>
            <p className="text-sm text-muted-foreground">Scan to view fund</p>
          </div>
        </div>
      </section>

      {/* Contribution Modal */}
      {showContributionForm && (
        <ContributionForm
          wishlistId={wishlist.id}
          itemId={selectedItemId}
          onClose={() => {
            setShowContributionForm(false);
            setSelectedItemId(undefined);
          }}
        />
      )}
    </div>
  );
}
