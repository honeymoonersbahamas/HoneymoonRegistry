import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="bg-card/95 backdrop-blur-sm border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-serif font-bold text-primary">Honeymooners</h1>
              <i className="fas fa-heart text-primary ml-2"></i>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <a href="#how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">How It Works</a>
              <a href="#find-fund" className="text-muted-foreground hover:text-foreground transition-colors">Find a Fund</a>
              <Link href="/login" className="text-muted-foreground hover:text-foreground transition-colors">Log In</Link>
              <Link href="/signup">
                <Button className="bg-primary text-primary-foreground" data-testid="button-get-started">
                  Get Started
                </Button>
              </Link>
            </div>
            <div className="md:hidden">
              <i className="fas fa-bars text-xl cursor-pointer"></i>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section 
        className="relative bg-gradient-to-br from-primary/20 to-secondary/20 py-20 lg:py-32" 
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1469371670807-013ccf25f16a?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=1080)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-black/30"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-6xl font-serif font-bold text-white mb-6">
            Turn Your Honeymoon Dreams Into Reality
          </h2>
          <p className="text-xl md:text-2xl text-white/90 mb-8 max-w-3xl mx-auto">
            Create a beautiful fund page where friends and family can contribute to your perfect honeymoon experiences
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/signup">
              <Button 
                className="bg-primary text-primary-foreground px-8 py-4 text-lg font-semibold"
                data-testid="button-create-fund"
              >
                Create Your Fund
              </Button>
            </Link>
            <Button 
              variant="outline" 
              className="border-2 border-white text-white px-8 py-4 text-lg font-semibold hover:bg-white hover:text-foreground"
              data-testid="button-find-fund"
            >
              Find a Fund
            </Button>
          </div>
        </div>
      </section>

      

      {/* Find a Fund Search */}
      <section id="find-fund" className="py-20 bg-card">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-3xl font-serif font-bold mb-4">Looking for a Fund?</h3>
          <p className="text-xl text-muted-foreground mb-8">Search for a couple's honeymoon fund to contribute</p>
          
          <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
            <div className="flex-1">
              <Input 
                type="text" 
                placeholder="Enter couple's name or fund URL" 
                className="w-full"
                data-testid="input-search-fund"
              />
            </div>
            <Button className="bg-secondary text-secondary-foreground" data-testid="button-search">
              <i className="fas fa-search mr-2"></i>Search
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
