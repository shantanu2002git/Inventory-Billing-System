import { useState } from "react";
import Layout from "@/components/layout";
import { useStore } from "@/lib/store";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Calendar as CalendarIcon, ArrowUpDown } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Transactions() {
  const { transactions } = useStore();
  const [filter, setFilter] = useState<"all" | "revenue" | "due">("all");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const filteredTransactions = transactions
    .filter((t) => {
      // Tab filter
      if (filter === "revenue") return t.status === "paid";
      if (filter === "due") return t.status === "due" || t.status === "partial";
      return true;
    })
    .filter((t) => 
      // Search filter
      t.customerName.toLowerCase().includes(search.toLowerCase()) ||
      t.items.some(i => i.name.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      // Sort logic
      if (filter === "due") {
        // Sort by Due Amount for Due tab
        return sortOrder === "asc" ? a.dueAmount - b.dueAmount : b.dueAmount - a.dueAmount;
      }
      // Default date sort
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  // Calculate Totals
  const totalRevenue = transactions.reduce((sum, t) => sum + t.paidAmount, 0);
  const totalDue = transactions.reduce((sum, t) => sum + t.dueAmount, 0);

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Transaction History</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-emerald-50 border-emerald-100 dark:bg-emerald-950/20 dark:border-emerald-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-emerald-800 dark:text-emerald-400">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-500">
                ${totalRevenue.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-rose-50 border-rose-100 dark:bg-rose-950/20 dark:border-rose-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-rose-800 dark:text-rose-400">Total Due</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-rose-700 dark:text-rose-500">
                ${totalDue.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <Tabs defaultValue="all" className="w-full md:w-auto" onValueChange={(v) => setFilter(v as any)}>
            <TabsList>
              <TabsTrigger value="all">All Transactions</TabsTrigger>
              <TabsTrigger value="due">Due List</TabsTrigger>
              <TabsTrigger value="revenue">Paid / Revenue</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search customer or item..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {filter === "due" && (
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setSortOrder(prev => prev === "asc" ? "desc" : "asc")}
                title="Sort by Due Amount"
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Due</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {format(new Date(t.date), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div>{t.customerName}</div>
                      <div className="text-xs text-muted-foreground">{t.phone}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {t.items.slice(0, 2).map((i, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs font-normal">
                            {i.quantity}x {i.name}
                          </Badge>
                        ))}
                        {t.items.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{t.items.length - 2} more
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      ${t.finalPrice.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      ${t.paidAmount.toLocaleString()}
                    </TableCell>
                    <TableCell className={cn(
                      "text-right font-bold",
                      t.dueAmount > 0 ? "text-destructive" : "text-emerald-600"
                    )}>
                      ${t.dueAmount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {t.status === "paid" && <Badge className="bg-emerald-500">Paid</Badge>}
                      {t.status === "partial" && <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Partial</Badge>}
                      {t.status === "due" && <Badge variant="destructive">Due</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
                {filteredTransactions.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                      No transactions found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}