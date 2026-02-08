import { useState, useMemo } from "react";
import Layout from "@/components/layout";
import { useStore } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Search, Plus, ArrowUpDown, TrendingUp, AlertTriangle, DollarSign } from "lucide-react";
import { Link } from "wouter";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function Home() {
  const { items, transactions } = useStore();
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(null);

  const filteredItems = items
    .filter((item) => 
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.company?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (!sortOrder) return 0;
      return sortOrder === "asc" ? a.price - b.price : b.price - a.price;
    });

  const lowStockItems = useMemo(() => items.filter(i => i.quantity <= 3), [items]);
  
  const mostSellingData = useMemo(() => {
    const salesMap: Record<string, number> = {};
    transactions.forEach(t => {
      t.items.forEach(item => {
        salesMap[item.name] = (salesMap[item.name] || 0) + item.quantity;
      });
    });
    return Object.entries(salesMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [transactions]);

  const revenueData = useMemo(() => {
    const dailyRev: Record<string, number> = {};
    transactions.forEach(t => {
      const date = new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyRev[date] = (dailyRev[date] || 0) + t.paidAmount;
    });
    return Object.entries(dailyRev).map(([name, value]) => ({ name, value })).slice(-7);
  }, [transactions]);

  return (
    <Layout>
      <div className="space-y-8">
        {/* Analytics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Most Selling Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mostSellingData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip 
                      cursor={{fill: 'transparent'}}
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-popover border p-2 rounded-md shadow-md text-sm">
                              <p className="font-bold">{payload[0].payload.name}</p>
                              <p className="text-primary">{payload[0].value} Units Sold</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {mostSellingData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`hsl(var(--primary) / ${1 - index * 0.15})`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Stock Warnings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {lowStockItems.slice(0, 4).map(item => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <span className="font-medium truncate mr-2">{item.name}</span>
                    <Badge variant={item.quantity === 0 ? "destructive" : "secondary"} className="shrink-0">
                      {item.quantity} left
                    </Badge>
                  </div>
                ))}
                {lowStockItems.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">All stock levels healthy.</p>
                )}
                <Link href="/transactions">
                  <Button variant="ghost" className="w-full text-xs mt-2" size="sm">View Inventory Details</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
            <p className="text-muted-foreground mt-1">
              Manage your products and stock levels.
            </p>
          </div>
          <Link href="/add">
            <Button className="gap-2 shadow-lg hover:shadow-xl transition-all">
              <Plus className="h-4 w-4" /> Add New Item
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-lg border shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or company..."
              className="pl-9 bg-background"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Select 
              value={sortOrder || ""} 
              onValueChange={(v) => setSortOrder(v as "asc" | "desc")}
            >
              <SelectTrigger className="w-[180px]">
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-4 w-4" />
                  <SelectValue placeholder="Sort by Price" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="asc">Price: Low to High</SelectItem>
                <SelectItem value="desc">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
            {sortOrder && (
              <Button 
                variant="ghost" 
                onClick={() => setSortOrder(null)}
                className="px-3"
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredItems.map((item) => (
            <Card key={item.id} className="group hover:border-primary/50 transition-colors duration-300 overflow-hidden">
              {item.imageUrl && (
                <div className="aspect-square w-full overflow-hidden bg-muted">
                  <img 
                    src={item.imageUrl} 
                    alt={item.name} 
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
              )}
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <Badge variant={item.quantity > 0 ? "outline" : "destructive"} className="mb-2">
                    {item.quantity > 0 ? `${item.quantity} in stock` : "Out of Stock"}
                  </Badge>
                  {item.discount && (
                    <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                      -{item.discount}%
                    </Badge>
                  )}
                </div>
                <CardTitle className="line-clamp-1 text-lg">{item.name}</CardTitle>
                <div className="text-sm text-muted-foreground flex gap-2">
                  <span>{item.company}</span>
                  {item.color && (
                    <>
                      <span>•</span>
                      <span>{item.color}</span>
                    </>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  ${item.price.toLocaleString()}
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Button variant="secondary" className="w-full opacity-0 group-hover:opacity-100 transition-opacity">
                  Edit Details
                </Button>
              </CardFooter>
            </Card>
          ))}
          
          {filteredItems.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              No items found matching your search.
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}