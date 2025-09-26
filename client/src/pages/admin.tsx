import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: contributions = [], isLoading } = useQuery({
    queryKey: ["/api/contributions"],
    enabled: !!user,
  });

  const { data: wishlists = [] } = useQuery({
    queryKey: ["/api/wishlists"],
    enabled: !!user,
  });

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-muted-foreground mb-4">Please sign in to access the admin panel.</p>
          <Link href="/login">
            <Button>Sign In</Button>
          </Link>
        </div>
      </div>
    );
  }

  const filteredContributions = contributions.filter((contribution: any) => {
    const matchesSearch = contribution.donor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (contribution.donor_email && contribution.donor_email.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === "all" || contribution.payment_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalContributions = contributions.length;
  const totalRaised = contributions
    .filter((c: any) => c.payment_status === "completed")
    .reduce((sum: number, c: any) => sum + parseFloat(c.amount), 0);
  const averageAmount = totalContributions > 0 ? totalRaised / totalContributions : 0;
  const thisMonthRaised = contributions
    .filter((c: any) => {
      const contributionDate = new Date(c.created_at);
      const now = new Date();
      return contributionDate.getMonth() === now.getMonth() && 
             contributionDate.getFullYear() === now.getFullYear() &&
             c.payment_status === "completed";
    })
    .reduce((sum: number, c: any) => sum + parseFloat(c.amount), 0);

  const handleExportCSV = async () => {
    try {
      const response = await fetch("/api/export/contributions", {
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Export failed");
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "contributions.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export successful",
        description: "Contributions have been exported to CSV.",
      });
    } catch (error: any) {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-100 text-green-800">Completed</Badge>;
      case "pending":
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case "failed":
        return <Badge className="bg-red-100 text-red-800">Failed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getProviderBadge = (provider: string) => {
    switch (provider) {
      case "stripe":
        return <Badge className="bg-blue-100 text-blue-800"><i className="fab fa-cc-stripe mr-1"></i>Stripe</Badge>;
      case "paypal":
        return <Badge className="bg-blue-100 text-blue-800"><i className="fab fa-paypal mr-1"></i>PayPal</Badge>;
      default:
        return <Badge variant="outline">{provider}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Admin Navigation */}
      <nav className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center">
                <h1 className="text-2xl font-serif font-bold text-primary">Honeymooners</h1>
                <i className="fas fa-heart text-primary ml-2"></i>
              </Link>
              <span className="ml-4 text-muted-foreground">|</span>
              <span className="ml-4 font-medium">Admin Panel</span>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" className="bg-[#8B0000] text-[#ffffff]" data-testid="button-back-dashboard">
                <i className="fas fa-arrow-left mr-2"></i>Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-serif font-bold mb-2">Administration</h2>
          <p className="text-muted-foreground">Manage contributions and export data</p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Contributions</p>
                  <p className="text-2xl font-bold" data-testid="text-total-contributions">{totalContributions}</p>
                </div>
                <i className="fas fa-list text-2xl text-primary"></i>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Raised</p>
                  <p className="text-2xl font-bold text-chart-1" data-testid="text-total-raised">
                    ${totalRaised.toLocaleString()}
                  </p>
                </div>
                <i className="fas fa-dollar-sign text-2xl text-chart-1"></i>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Average Amount</p>
                  <p className="text-2xl font-bold" data-testid="text-average-amount">
                    ${averageAmount.toLocaleString()}
                  </p>
                </div>
                <i className="fas fa-chart-bar text-2xl text-secondary"></i>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-2xl font-bold" data-testid="text-month-raised">
                    ${thisMonthRaised.toLocaleString()}
                  </p>
                </div>
                <i className="fas fa-calendar text-2xl text-accent-foreground"></i>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Input
                type="text"
                placeholder="Search contributions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2"
                data-testid="input-search-contributions"
              />
              <i className="fas fa-search absolute left-3 top-3 text-muted-foreground"></i>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40" data-testid="select-status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleExportCSV} className="bg-[#8B0000] text-[#ffffff]" data-testid="button-export-csv">
            <i className="fas fa-download mr-2"></i>Export CSV
          </Button>
        </div>

        {/* Contributions Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Contributor</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContributions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No contributions found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredContributions.map((contribution: any) => (
                      <TableRow key={contribution.id} className="hover:bg-muted/20">
                        <TableCell>
                          <div>
                            <p className="font-medium">{contribution.donor_name}</p>
                            {contribution.donor_email && (
                              <p className="text-sm text-muted-foreground">{contribution.donor_email}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-chart-1 font-semibold">
                            ${parseFloat(contribution.amount).toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm">
                          {contribution.wishlist_item_id ? "Specific Item" : "General Fund"}
                        </TableCell>
                        <TableCell>
                          {getProviderBadge(contribution.payment_provider)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(contribution.payment_status)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(contribution.created_at).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
