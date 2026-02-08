import { useState } from "react";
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
import { Search, Plus, Filter, ArrowUpDown } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { items } = useStore();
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

  return (
    <Layout>
      <div className="space-y-8">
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
            <Card key={item.id} className="group hover:border-primary/50 transition-colors duration-300">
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