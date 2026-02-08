import { useState } from "react";
import Layout from "@/components/layout";
import { useStore, Item, TransactionItem } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Trash2, Plus, Printer, Save, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function Billing() {
  const { items, addTransaction } = useStore();
  const { toast } = useToast();

  const shopDetails = {
    name: "Star Line Inventory System",
    address: "DASAGRAM, DASAGRAM, WEST BENGAL",
    phone: "+91 98765 43210",
    email: "support@starline.example",
  };
  
  // Customer Details
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  
  // Cart
  const [cart, setCart] = useState<TransactionItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paidAmount, setPaidAmount] = useState<string>("");
  
  // Item Selection State
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const addToCart = (item: Item) => {
    const existing = cart.find(i => i.itemId === item.id);
    if (existing) {
      if (existing.quantity >= item.quantity) {
        toast({
          variant: "destructive",
          title: "Insufficient Stock",
          description: `Only ${item.quantity} units available.`
        });
        return;
      }
      setCart(cart.map(i => i.itemId === item.id ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.price } : i));
    } else {
      setCart([
        ...cart,
        {
          itemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          total: item.price,
          warranty: item.warranty,
          includeWarranty: Boolean(item.warranty),
        },
      ]);
    }
    setOpen(false);
  };

  const updateQuantity = (itemId: string, newQty: number) => {
    if (newQty < 1) return;
    const stockItem = items.find(i => i.id === itemId);
    if (!stockItem || newQty > stockItem.quantity) {
      toast({
        variant: "destructive",
        title: "Insufficient Stock",
        description: `Max available: ${stockItem?.quantity}`
      });
      return;
    }
    
    setCart(cart.map(i => i.itemId === itemId ? { ...i, quantity: newQty, total: newQty * i.price } : i));
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter(i => i.itemId !== itemId));
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const finalPrice = Math.max(0, subtotal - discount);
  const paid = parseFloat(paidAmount) || 0;
  const due = Math.max(0, finalPrice - paid);

  const handleSave = (shouldPrint = false) => {
    if (!customerName || cart.length === 0) {
      toast({
        variant: "destructive",
        title: "Missing Details",
        description: "Please enter customer name and add items."
      });
      return;
    }

    addTransaction({
      customerName,
      phone,
      address,
      payments: paid > 0 ? [{ amount: paid, date: new Date().toISOString() }] : [],
      items: cart,
      subtotal,
      discount,
      finalPrice,
      paidAmount: paid,
      dueAmount: due,
      status: due > 0 ? (paid > 0 ? 'partial' : 'due') : 'paid'
    });

    toast({
      title: "Transaction Saved",
      description: `Invoice for ${customerName} created.`
    });

    if (shouldPrint) {
      setTimeout(() => {
        window.print();
        setCustomerName("");
        setPhone("");
        setAddress("");
        setCart([]);
        setDiscount(0);
        setPaidAmount("");
      }, 100);
      return;
    }

    // Reset
    setCustomerName("");
    setPhone("");
    setAddress("");
    setCart([]);
    setDiscount(0);
    setPaidAmount("");
  };
  const updateWarranty = (itemId: string, includeWarranty: boolean) => {
    setCart((prev) =>
      prev.map((item) =>
        item.itemId === itemId
          ? { ...item, includeWarranty }
          : item
      )
    );
  };


  return (
    <div className="space-y-6">
      <Layout>
        <div className="flex justify-between items-center no-print">
          <h1 className="text-3xl font-bold tracking-tight">Billing & Invoice</h1>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleSave(false)}>
              <Save className="mr-2 h-4 w-4" /> Save
            </Button>
            <Button onClick={() => handleSave(true)}>
              <Printer className="mr-2 h-4 w-4" /> Save & Print
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Col: Customer & Item Selection */}
          <div className="lg:col-span-2 space-y-6 no-print pt-3">
            {/* Customer Details */}
            <Card>
              <CardHeader>
                <CardTitle>Customer Details</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Customer Name</Label>
                  <Input 
                    placeholder="Enter name" 
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input 
                    placeholder="Enter phone" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Customer Address</Label>
                  <Input
                    placeholder="Enter address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Item Table */}
            <Card className="min-h-[400px]">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Items</CardTitle>
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={open} className="w-[250px] justify-between">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Plus className="h-4 w-4" /> Add Item...
                      </span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[250px] p-0">
                    <Command>
                      <CommandInput placeholder="Search items..." />
                      <CommandList>
                        <CommandEmpty>No item found.</CommandEmpty>
                        <CommandGroup>
                          {items.map((item) => (
                            <CommandItem
                              key={item.id}
                              value={item.name}
                              onSelect={() => addToCart(item)}
                              disabled={item.quantity === 0}
                            >
                              <div className="flex justify-between w-full">
                                <span>{item.name}</span>
                                <span className="text-muted-foreground">₹{item.price}</span>
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </CardHeader>
              <CardContent>
                <Table>
                 <TableHeader>
  <TableRow>
    <TableHead>Item</TableHead>
    <TableHead className="w-[100px]">Qty</TableHead>
    <TableHead>Warranty</TableHead>
    <TableHead className="text-right">Price</TableHead>
    <TableHead className="text-right">Total</TableHead>
    <TableHead className="w-[50px]"></TableHead>
  </TableRow>
</TableHeader>
<TableBody>
  {cart.map((item) => (
    <TableRow key={item.itemId}>
      <TableCell className="font-medium">{item.name}</TableCell>

      {/* Quantity */}
      <TableCell>
        <Input
          type="number"
          min="1"
          value={item.quantity}
          onChange={(e) =>
            updateQuantity(item.itemId, parseInt(e.target.value))
          }
          className="h-8 w-20"
        />
      </TableCell>

      {/* Warranty Column */}
      <TableCell>
        <div className="flex items-center gap-2">
          <span className="text-sm">
            {item.warranty ?? "No Warranty"}
          </span>

          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <Checkbox
                  checked={Boolean(item.includeWarranty)}
                  disabled={!item.warranty}
                  onCheckedChange={(checked) =>
                    updateWarranty(item.itemId, checked === true)
                  }
                />
              </div>
            </TooltipTrigger>

            {!item.warranty && (
              <TooltipContent>
                <p>This item has no warranty</p>
              </TooltipContent>
            )}
          </Tooltip>
        </div>
      </TableCell>

      {/* Price */}
      <TableCell className="text-right">
        ₹{item.price}
      </TableCell>

      {/* Total */}
      <TableCell className="text-right">
        ₹{item.total.toLocaleString()}
      </TableCell>

      {/* Remove */}
      <TableCell>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => removeFromCart(item.itemId)}
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </TableCell>
    </TableRow>
  ))}

  {cart.length === 0 && (
    <TableRow>
      <TableCell
        colSpan={6}
        className="text-center h-24 text-muted-foreground"
      >
        No items added yet.
      </TableCell>
    </TableRow>
  )}
</TableBody>

                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Right Col: Summary & Calculations */}
          <div className="lg:col-span-1 space-y-6 no-print pt-3">
            <Card className="bg-muted/30">
              <CardHeader>
                <CardTitle>Payment Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>₹{subtotal.toLocaleString()}</span>
                </div>
                
                <div className="space-y-2">
                  <Label>Discount (INR)</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  />
                </div>

                <Separator />
                
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>₹{finalPrice.toLocaleString()}</span>
                </div>

                <div className="space-y-2 pt-4">
                  <Label>Amount Paid (INR)</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className={cn(
                      paid >= finalPrice ? "border-emerald-500 ring-emerald-500" : ""
                    )}
                  />
                </div>

                <div className="flex justify-between text-sm font-medium pt-2">
                  <span>Due Amount</span>
                  <span className={cn(
                    due > 0 ? "text-destructive" : "text-emerald-600"
                  )}>
                    ₹{due.toLocaleString()}
                  </span>
                </div>
              </CardContent>
              {/* <CardFooter>
                <Button className="w-full" size="lg" onClick={() => handleSave(false)}>
                  Process Transaction
                </Button>
              </CardFooter> */}
            </Card>
          </div>
        </div>
      </Layout>

      {/* Printable Invoice (Hidden on Screen) */}
      <div className="print-only hidden p-8 bg-white text-black">
        <div className="text-center mb-8 border-b-2 border-black pb-4">
          <h1 className="text-3xl font-bold uppercase tracking-[0.2em]">Invoice</h1>
          <p className="text-sm text-gray-500 mt-1">{shopDetails.name}</p>
          <p className="text-xs text-gray-500 mt-1">{shopDetails.address}</p>
          <p className="text-xs text-gray-500">{shopDetails.phone} • {shopDetails.email}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-tighter mb-2">Customer Details</p>
            <div className="space-y-1">
              <p className="text-xl font-bold">{customerName || "Walk-in Customer"}</p>
              <p className="text-gray-600">{phone || "No phone provided"}</p>
              <p className="text-gray-600">{address || "No address provided"}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-tighter mb-2">Invoice Details</p>
            <div className="space-y-1">
              <p className="font-medium"><span className="text-gray-400">Date:</span> {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              <p className="font-mono text-lg font-bold"><span className="text-gray-400">ID:</span> #{Math.random().toString(36).substr(2, 6).toUpperCase()}</p>
            </div>
          </div>
        </div>

        <table className="w-full mb-8">
          <thead>
            <tr className="border-b-2 border-black">
              <th className="text-left py-3 uppercase text-xs tracking-wider">Item Description</th>
              <th className="text-right py-3 uppercase text-xs tracking-wider">Qty</th>
              <th className="text-left py-3 uppercase text-xs tracking-wider">Warranty</th>
              <th className="text-right py-3 uppercase text-xs tracking-wider">Unit Price</th>
              <th className="text-right py-3 uppercase text-xs tracking-wider">Line Total</th>
            </tr>
          </thead>
          <tbody>
            {cart.map((item) => (
              <tr key={item.itemId} className="border-b border-gray-100">
                <td className="py-4 font-medium">{item.name}</td>
                <td className="text-right py-4">{item.quantity}</td>
                <td className="py-4">
                  {item.includeWarranty ? (item.warranty || "—") : "—"}
                </td>
                <td className="text-right py-4">₹{item.price.toLocaleString()}</td>
                <td className="text-right py-4 font-bold">₹{item.total.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-1/2 space-y-2">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>₹{subtotal.toLocaleString()}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between">
                <span>Discount:</span>
                <span>-₹{discount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-xl border-t border-black pt-2">
              <span>Total:</span>
              <span>₹{finalPrice.toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-4">
              <span>Paid:</span>
              <span>₹{paid.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Due:</span>
              <span>₹{due.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="mt-16 text-center text-sm text-gray-500">
          <p>Thank you for your business!</p>
        </div>
      </div>
    </div>
  );
}


