import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Types
export interface Item {
  id: string;
  name: string;
  price: number;
  quantity: number;
  color?: string;
  company?: string;
  discount?: number;
}

export interface TransactionItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
}

export interface Transaction {
  id: string;
  customerName: string;
  phone: string;
  items: TransactionItem[];
  subtotal: number;
  discount: number;
  finalPrice: number;
  paidAmount: number;
  dueAmount: number;
  date: string;
  status: 'paid' | 'due' | 'partial';
}

interface StoreState {
  items: Item[];
  transactions: Transaction[];
  
  // Actions
  addItem: (item: Omit<Item, 'id'>) => void;
  updateItemQuantity: (id: string, delta: number) => void;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'date'>) => void;
}

// Initial Mock Data
const INITIAL_ITEMS: Item[] = [
  { id: '1', name: 'iPhone 15 Pro', price: 999, quantity: 15, color: 'Titanium', company: 'Apple' },
  { id: '2', name: 'Samsung S24', price: 899, quantity: 8, color: 'Black', company: 'Samsung' },
  { id: '3', name: 'MacBook Air', price: 1199, quantity: 5, color: 'Silver', company: 'Apple' },
  { id: '4', name: 'Sony WH-1000XM5', price: 349, quantity: 20, color: 'Black', company: 'Sony' },
];

export const useStore = create<StoreState>()(
  persist(
    (set) => ({
      items: INITIAL_ITEMS,
      transactions: [],

      addItem: (newItem) => set((state) => ({
        items: [...state.items, { ...newItem, id: Math.random().toString(36).substr(2, 9) }]
      })),

      updateItemQuantity: (id, delta) => set((state) => ({
        items: state.items.map(item => 
          item.id === id ? { ...item, quantity: item.quantity + delta } : item
        )
      })),

      addTransaction: (newTransaction) => set((state) => {
        // Reduce inventory
        const updatedItems = state.items.map(item => {
          const soldItem = newTransaction.items.find(t => t.itemId === item.id);
          if (soldItem) {
            return { ...item, quantity: item.quantity - soldItem.quantity };
          }
          return item;
        });

        return {
          items: updatedItems,
          transactions: [
            ...state.transactions,
            { 
              ...newTransaction, 
              id: Math.random().toString(36).substr(2, 9),
              date: new Date().toISOString()
            }
          ]
        };
      }),
    }),
    {
      name: 'inventory-system-storage',
    }
  )
);
