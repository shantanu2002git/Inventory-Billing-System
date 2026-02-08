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
import { Search, Plus, ArrowUpDown, TrendingUp, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export default function Home() {
  const { items, transactions } = useStore();
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(null);
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");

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
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate) : null;
    if (to) {
      to.setHours(23, 59, 59, 999);
    }
    transactions.forEach((t) => {
      const txDate = new Date(t.date);
      if (from && txDate < from) return;
      if (to && txDate > to) return;
      t.items.forEach(item => {
        salesMap[item.name] = (salesMap[item.name] || 0) + item.quantity;
      });
    });
    return Object.entries(salesMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [transactions, fromDate, toDate]);

  const totalMostSold = useMemo(
    () => mostSellingData.reduce((sum, item) => sum + item.value, 0),
    [mostSellingData],
  );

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
            <CardHeader className="flex flex-col gap-4 pb-2">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Most Selling Items
              </CardTitle>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">From</span>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-[170px]"
                  />
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">To</span>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-[170px]"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[240px] w-full">
                {mostSellingData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No sales in this date range.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={mostSellingData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={2}
                      >
                        {mostSellingData.map((entry, index) => {
                          const ratio =
                            mostSellingData.length <= 1
                              ? 0
                              : index / (mostSellingData.length - 1);
                          const lightness = 32 + ratio * 36; // deep green -> yellow -> red
                          return (
                            <Cell
                              key={`cell-${index}`}
                              fill={`hsl(${120 - ratio * 120} 70% ${lightness}%)`}
                            />
                          );
                        })}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const p = payload[0];
                            const value = p.value as number;
                            const pct = totalMostSold
                              ? Math.round((value / totalMostSold) * 100)
                              : 0;
                            return (
                              <div className="bg-popover border p-2 rounded-md shadow-md text-sm">
                                <p className="font-bold">{p.name}</p>
                                <p className="text-primary">
                                  {value} sold • {pct}%
                                </p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              {/* {mostSellingData.length > 0 && (
                <div className="mt-4 space-y-2 text-sm">
                  {mostSellingData.map((item, idx) => {
                    const pct = totalMostSold
                      ? Math.round((item.value / totalMostSold) * 100)
                      : 0;
                    return (
                      <div key={idx} className="flex items-center justify-between">
                        <span className="truncate">{item.name}</span>
                        <span className="text-muted-foreground">
                          {item.value} sold • {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )} */}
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
                {/*  <Button className="gap-2 shadow-lg hover:shadow-xl transition-all"> */}
                  <Button
  variant="ghost"
  size="sm"
  className="w-full mt-2 text-xs bg-red-600 text-white hover:bg-red-500 shadow-lg hover:shadow-xl transition-all"
>View Inventory Details</Button>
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
  <div className="flex justify-between items-start gap-2">
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant={item.quantity > 0 ? "outline" : "destructive"}>
        {item.quantity > 0 ? `${item.quantity} in stock` : "Out of Stock"}
      </Badge>

      {item.warranty && (
        // <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
        //   🛡 Product Warranty: {item.warranty}
        // </Badge>
        <Badge
  className={
    item.warranty
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
      : "bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400"
  }
>
  🛡 {item.warranty ? `Warranty: ${item.warranty}` : "No Warranty"}
</Badge>

      )}
    </div>

    <Badge
  variant="secondary"
  className={
    item.discount
      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
      : "bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400"
  }
>
  {item.discount ? `-${item.discount}%` : "No Discount"}
</Badge>

  </div>

  <CardTitle className="line-clamp-1 text-lg">
    {item.name}
  </CardTitle>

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
                  ₹{item.price.toLocaleString()}
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Link href={`/add?edit=${item.id}`}>
                  <Button variant="secondary" className="w-full opacity-0 group-hover:opacity-100 transition-opacity">
                    Edit Details
                  </Button>
                </Link>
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
