import { useMemo, useState } from "react";
import Layout from "@/components/layout";
import { useStore, Transaction } from "@/lib/store";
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
import { Search, ArrowUpDown, MoreVertical, Edit2, Eye, Download } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function Transactions() {
  const { transactions, items, updateTransaction } = useStore();
  const [filter, setFilter] = useState<"all" | "revenue" | "due" | "unavailable">("all");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  
  // Payment Edit State
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [newPaidAmount, setNewPaidAmount] = useState<string>("");
  const [viewingTransaction, setViewingTransaction] = useState<Transaction | null>(null);

  const filteredTransactions = transactions
    .filter((t) => {
      if (filter === "revenue") return t.paidAmount > 0;
      if (filter === "due") return t.status === "due" || t.status === "partial";
      return true;
    })
    .filter((t) => {
      if (!fromDate && !toDate) return true;
      const txDate = new Date(t.date);
      const from = fromDate ? new Date(fromDate) : null;
      const to = toDate ? new Date(toDate) : null;
      if (to) to.setHours(23, 59, 59, 999);
      if (from && txDate < from) return false;
      if (to && txDate > to) return false;
      return true;
    })
    .filter((t) => 
      t.customerName.toLowerCase().includes(search.toLowerCase()) ||
      t.items.some(i => i.name.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      if (filter === "due") {
        return sortOrder === "asc" ? a.dueAmount - b.dueAmount : b.dueAmount - a.dueAmount;
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  const unavailableItems = items.filter(i => i.quantity <= 3);

  const handleUpdatePayment = () => {
    if (!editingTransaction) return;
    const addedPayment = parseFloat(newPaidAmount) || 0;
    const totalPaid = editingTransaction.paidAmount + addedPayment;
    const newDue = Math.max(0, editingTransaction.finalPrice - totalPaid);
    
    updateTransaction(editingTransaction.id, {
      paidAmount: totalPaid,
      dueAmount: newDue,
      status: newDue > 0 ? (totalPaid > 0 ? 'partial' : 'due') : 'paid',
      payments: addedPayment > 0
        ? [
            ...(editingTransaction.payments ?? []),
            { amount: addedPayment, date: new Date().toISOString() },
          ]
        : editingTransaction.payments,
    });
    
    setEditingTransaction(null);
    setNewPaidAmount("");
  };

  // Calculate Totals
  const totalRevenue = transactions.reduce((sum, t) => sum + t.paidAmount, 0);
  const totalDue = transactions.reduce((sum, t) => sum + t.dueAmount, 0);

  const lastPaidDate = useMemo(() => {
    if (!viewingTransaction?.payments?.length) return null;
    return viewingTransaction.payments[viewingTransaction.payments.length - 1].date;
  }, [viewingTransaction]);

  const buildInvoiceHtml = (t: Transaction) => {
    const rows = t.items
      .map(
        (i) => `
          <tr>
            <td>${i.name}</td>
            <td style="text-align:right;">${i.quantity}</td>
            <td>${i.includeWarranty ? (i.warranty || "—") : "—"}</td>
            <td style="text-align:right;">₹${i.price.toLocaleString()}</td>
            <td style="text-align:right;">₹${i.total.toLocaleString()}</td>
          </tr>
        `,
      )
      .join("");

    const payments = (t.payments ?? [])
      .map(
        (p) =>
          `<div style="display:flex;justify-content:space-between;"><span>${format(new Date(p.date), "MMM d, yyyy")}</span><span>₹${p.amount.toLocaleString()}</span></div>`,
      )
      .join("");

    return `
      <html>
        <head>
          <title>Invoice</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            h1 { margin: 0 0 8px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            th, td { padding: 8px; border-bottom: 1px solid #eee; text-align: left; }
            .muted { color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <h1>Invoice</h1>
          <div class="muted">Customer: ${t.customerName} â€¢ Phone: ${t.phone}</div>
          <div class="muted">Date: ${format(new Date(t.date), "MMM d, yyyy")}</div>
          ${t.address ? `<div class="muted">Address: ${t.address}</div>` : ""}
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align:right;">Qty</th>
                <th>Warranty</th>
                <th style="text-align:right;">Price</th>
                <th style="text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div style="margin-top:16px;">
            <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>₹${t.subtotal.toLocaleString()}</span></div>
            <div style="display:flex;justify-content:space-between;"><span>Discount</span><span>₹${t.discount.toLocaleString()}</span></div>
            <div style="display:flex;justify-content:space-between;font-weight:bold;"><span>Final</span><span>₹${t.finalPrice.toLocaleString()}</span></div>
            <div style="display:flex;justify-content:space-between;"><span>Paid</span><span>₹${t.paidAmount.toLocaleString()}</span></div>
            <div style="display:flex;justify-content:space-between;"><span>Due</span><span>₹${t.dueAmount.toLocaleString()}</span></div>
          </div>
          ${payments ? `<div style="margin-top:16px;"><div class="muted">Payment History</div>${payments}</div>` : ""}
        </body>
      </html>
    `;
  };

  const downloadTransactionPdf = (t: Transaction) => {
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(buildInvoiceHtml(t));
    win.document.close();
    win.focus();
    win.print();
  };

  const downloadFilteredPdf = () => {
    const win = window.open("", "_blank");
    if (!win) return;
    const rows = filteredTransactions
      .map(
        (t) => `
          <tr>
            <td>${format(new Date(t.date), "MMM d, yyyy")}</td>
            <td>${t.customerName}</td>
            <td style="text-align:right;">₹${t.finalPrice.toLocaleString()}</td>
            <td style="text-align:right;">₹${t.paidAmount.toLocaleString()}</td>
            <td style="text-align:right;">₹${t.dueAmount.toLocaleString()}</td>
            <td>${t.status}</td>
          </tr>
        `,
      )
      .join("");
    win.document.write(`
      <html>
        <head>
          <title>Transactions</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            th, td { padding: 8px; border-bottom: 1px solid #eee; text-align: left; }
          </style>
        </head>
        <body>
          <h1>Transactions</h1>
          <div>Filter: ${filter}</div>
          <div>Date Range: ${fromDate || "-"} to ${toDate || "-"}</div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Customer</th>
                <th style="text-align:right;">Total</th>
                <th style="text-align:right;">Paid</th>
                <th style="text-align:right;">Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <Layout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Transaction History</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-emerald-50 border-emerald-100 dark:bg-emerald-950/20 dark:border-emerald-900">
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-emerald-800 dark:text-emerald-400 uppercase">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-500">
                ₹{totalRevenue.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-rose-50 border-rose-100 dark:bg-rose-950/20 dark:border-rose-900">
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-rose-800 dark:text-rose-400 uppercase">Total Due</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-rose-700 dark:text-rose-500">
                ₹{totalDue.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          {/* <Card className="bg-amber-50 border-amber-100 dark:bg-amber-950/20 dark:border-amber-900">
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-amber-800 dark:text-amber-400 uppercase">Stock Alerts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-700 dark:text-amber-500">
                {unavailableItems.length} Items Low
              </div>
            </CardContent>
          </Card> */}
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <Tabs defaultValue="all" className="w-full md:w-auto" onValueChange={(v) => setFilter(v as any)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="due">Due List</TabsTrigger>
              <TabsTrigger value="revenue">Revenue</TabsTrigger>
              <TabsTrigger value="unavailable">Stock Alerts</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-[150px]"
              />
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-[150px]"
              />
            </div>
            <Button variant="outline" onClick={downloadFilteredPdf}>
              <Download className="mr-2 h-4 w-4" /> Download PDF
            </Button>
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

        {/* Table View */}
        <Card>
          <CardContent className="p-0">
            {filter === "unavailable" ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item Name</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-center">Stock Level</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {unavailableItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.company}</TableCell>
                      <TableCell className="text-right">₹{item.price}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={item.quantity === 0 ? "destructive" : "outline"} className="font-mono">
                          {item.quantity}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {item.quantity === 0 ? (
                          <span className="text-xs text-destructive font-bold uppercase">Out of Stock</span>
                        ) : (
                          <span className="text-xs text-amber-600 font-bold uppercase">Low Stock</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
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
                    <TableHead className="w-[60px]">PDF</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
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
                          {t.items.slice(0, 1).map((i, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs font-normal">
                              {i.quantity}x {i.name}
                            </Badge>
                          ))}
                          {t.items.length > 1 && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="outline" className="text-xs cursor-default">
                                  +{t.items.length - 1} more
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="max-w-xs text-left">
                                <div className="space-y-1">
                                  {t.items.slice(1).map((i, idx) => (
                                    <div key={idx} className="flex justify-between gap-3">
                                      <span className="truncate">{i.quantity}x {i.name}</span>
                                      <span>₹{i.total.toLocaleString()}</span>
                                    </div>
                                  ))}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ₹{t.finalPrice.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        ₹{t.paidAmount.toLocaleString()}
                      </TableCell>
                      <TableCell className={cn(
                        "text-right font-bold",
                        t.dueAmount > 0 ? "text-destructive" : "text-emerald-600"
                      )}>
                        ₹{t.dueAmount.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {t.status === "paid" && <Badge className="bg-emerald-500">Paid</Badge>}
                        {t.status === "partial" && <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Partial</Badge>}
                        {t.status === "due" && <Badge variant="destructive">Due</Badge>}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => downloadTransactionPdf(t)}>
                          <Download className="h-4 w-4" />
                        </Button>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => {
                              setEditingTransaction(t);
                              setNewPaidAmount("");
                            }}>
                              <Edit2 className="mr-2 h-4 w-4" /> Edit Payment
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setViewingTransaction(t)}>
                              <Eye className="mr-2 h-4 w-4" /> View Invoice
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Edit Dialog */}
      <Dialog open={!!editingTransaction} onOpenChange={(open) => !open && setEditingTransaction(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Update Payment</DialogTitle>
            <DialogDescription>
              Record a new payment for {editingTransaction?.customerName}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Remaining Due</Label>
              <div className="col-span-3 font-bold text-destructive">
                ₹{editingTransaction?.dueAmount.toLocaleString()}
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">Pay Amount</Label>
              <Input
                id="amount"
                type="number"
                className="col-span-3"
                value={newPaidAmount}
                onChange={(e) => setNewPaidAmount(e.target.value)}
                placeholder="Enter amount paid"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTransaction(null)}>Cancel</Button>
            <Button onClick={handleUpdatePayment}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Transaction Dialog */}
      <Dialog open={!!viewingTransaction} onOpenChange={(open) => !open && setViewingTransaction(null)}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              {viewingTransaction
                ? `Order for ${viewingTransaction.customerName}`
                : "Order details"}
            </DialogDescription>
          </DialogHeader>
          {viewingTransaction && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-muted-foreground">Customer</div>
                  <div className="font-medium">{viewingTransaction.customerName}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Phone</div>
                  <div className="font-medium">{viewingTransaction.phone}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-muted-foreground">Address</div>
                  <div className="font-medium">
                    {viewingTransaction.address || "No address provided"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Date</div>
                  <div className="font-medium">
                    {format(new Date(viewingTransaction.date), "MMM d, yyyy")}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Status</div>
                  <div className="font-medium uppercase">{viewingTransaction.status}</div>
                </div>
              </div>

              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewingTransaction.items.map((i, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{i.name}</TableCell>
                        <TableCell className="text-right">{i.quantity}</TableCell>
                        <TableCell className="text-right">₹{i.price.toLocaleString()}</TableCell>
                        <TableCell className="text-right">₹{i.total.toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="flex justify-between sm:block">
                  <div className="text-muted-foreground">Subtotal</div>
                  <div className="font-medium">₹{viewingTransaction.subtotal.toLocaleString()}</div>
                </div>
                <div className="flex justify-between sm:block">
                  <div className="text-muted-foreground">Discount</div>
                  <div className="font-medium">₹{viewingTransaction.discount.toLocaleString()}</div>
                </div>
                <div className="flex justify-between sm:block">
                  <div className="text-muted-foreground">Final</div>
                  <div className="font-bold">₹{viewingTransaction.finalPrice.toLocaleString()}</div>
                </div>
                <div className="flex justify-between sm:block">
                  <div className="text-muted-foreground">Paid</div>
                  <div className="font-medium">₹{viewingTransaction.paidAmount.toLocaleString()}</div>
                </div>
                <div className="flex justify-between sm:block">
                  <div className="text-muted-foreground">Due</div>
                  <div className="font-medium">₹{viewingTransaction.dueAmount.toLocaleString()}</div>
                </div>
              </div>

              <div className="border rounded-md p-3">
                <div className="text-sm font-medium mb-2">Payment History</div>
                <div className="text-sm mb-2">
                  <span className="text-muted-foreground">Last Paid:</span>
                  <span className="ml-2">
                    {lastPaidDate ? format(new Date(lastPaidDate), "MMM d, yyyy") : "—"}
                  </span>
                </div>
                {(viewingTransaction.payments ?? []).length === 0 ? (
                  <div className="text-sm text-muted-foreground">No payments recorded.</div>
                ) : (
                  <div className="space-y-1 text-sm">
                    {viewingTransaction.payments?.map((p, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{format(new Date(p.date), "MMM d, yyyy")}</span>
                        <span>₹{p.amount.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
