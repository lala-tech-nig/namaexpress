// NAMA_EXPRESS_POS.jsx
// A single-file Next.js + Tailwind React component (pure JavaScript) for a simple POS for NAMA EXPRESS.
// Place this file in `app/pos/page.jsx` (Next 13 app router) or adapt as a page in `pages/pos.js`.
// Also included below (as a commented-out block) is a minimal Next.js API route example (/pages/api/orders.js)

'use client';
import React, { useEffect, useMemo, useState, useRef } from 'react';

// Sample products - replace images/urls with your own assets
const PRODUCTS = [
  { id: 'p1', name: 'Jollof Rice', price: 2500, img: 'https://images.unsplash.com/photo-1604908554024-4cf28b39d2d5?auto=format&fit=crop&w=800&q=60' },
  { id: 'p2', name: 'Fried Plantain', price: 800, img: 'https://images.unsplash.com/photo-1612197522257-2f8b0ce9d7a0?auto=format&fit=crop&w=800&q=60' },
  { id: 'p3', name: 'Chicken Suya', price: 1200, img: 'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=800&q=60' },
  { id: 'p4', name: 'Moi Moi', price: 600, img: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=60' },
  { id: 'p5', name: 'Pounded Yam', price: 2000, img: 'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=800&q=60' },
  { id: 'p6', name: 'Pepper Soup', price: 1500, img: 'https://images.unsplash.com/photo-1606756793454-6b6a9b5b6a5c?auto=format&fit=crop&w=800&q=60' },
];

export default function NamaExpressPOS() {
  const [counters, setCounters] = useState(() => {
    const init = {};
    PRODUCTS.forEach(p => (init[p.id] = 0));
    return init;
  });

  const [view, setView] = useState('pos'); // 'pos' or 'checkout' or 'print'
  const [ordersSaving, setOrdersSaving] = useState(false);
  const printTimeoutRef = useRef(null);

  // derive selected items
  const selectedItems = useMemo(() => {
    return PRODUCTS.map(p => ({ ...p, qty: counters[p.id] })).filter(i => i.qty > 0);
  }, [counters]);

  const total = useMemo(() => {
    return selectedItems.reduce((s, it) => s + it.qty * it.price, 0);
  }, [selectedItems]);

  // Use a ref to store timeouts per product for hold-to-clear
  const holdTimeouts = useRef({});
  // Track if a touch event is active to avoid double firing
  const isTouching = useRef(false);

  // Stable increment: always increments by 1, never resets
  function handleCardPointerDown(id) {
    if (isTouching.current) return;
    holdTimeouts.current[id] = setTimeout(() => {
      setCounters(prev => ({ ...prev, [id]: 0 }));
      holdTimeouts.current[id] = null;
    }, 800); // Hold for 800ms to clear
  }

  function handleCardPointerUp(id) {
    if (isTouching.current) return;
    if (holdTimeouts.current[id]) {
      clearTimeout(holdTimeouts.current[id]);
      holdTimeouts.current[id] = null;
      setCounters(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    }
  }

  function handleCardPointerLeave(id) {
    if (isTouching.current) return;
    if (holdTimeouts.current[id]) {
      clearTimeout(holdTimeouts.current[id]);
      holdTimeouts.current[id] = null;
    }
  }

  function handleCardTouchStart(id) {
    isTouching.current = true;
    holdTimeouts.current[id] = setTimeout(() => {
      setCounters(prev => ({ ...prev, [id]: 0 }));
      holdTimeouts.current[id] = null;
    }, 800);
  }

  function handleCardTouchEnd(id) {
    if (holdTimeouts.current[id]) {
      clearTimeout(holdTimeouts.current[id]);
      holdTimeouts.current[id] = null;
      setCounters(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    }
    setTimeout(() => { isTouching.current = false; }, 30);
  }

  // keyboard accessibility: increment with Enter
  function increment(id) {
    setCounters(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  }

  // Checkout button handler
  function goToCheckout() {
    if (selectedItems.length === 0) return;
    setView('checkout');
  }

  // Confirm & Print: send order to backend then go to print screen
  async function confirmAndPrint() {
    setOrdersSaving(true);
    const orderPayload = {
      business: 'NAMA EXPRESS',
      timestamp: new Date().toISOString(),
      items: selectedItems.map(i => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
      total,
      address: 'No 12, Sample Street, Ikeja, Lagos',
    };

    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });
    } catch (e) {
      // handle error
    }

    setOrdersSaving(false);
    setView('print');
  }

  // When entering print view, trigger print after 3 seconds and then reset
  useEffect(() => {
    if (view === 'print') {
      printTimeoutRef.current = setTimeout(() => {
        window.print();
        setCounters(prev => {
          const cleared = {};
          Object.keys(prev).forEach(k => (cleared[k] = 0));
          return cleared;
        });
        setView('pos');
      }, 3000);
    }
    return () => {
      if (printTimeoutRef.current) {
        clearTimeout(printTimeoutRef.current);
        printTimeoutRef.current = null;
      }
    };
  }, [view]);

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <header className="max-w-5xl mx-auto mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">NAMA EXPRESS — TEST POS</h1>
            <p className="text-sm text-gray-600">Fast, simple ordering for your Android tablet</p>
          </div>
          <div className="text-right">
            <div className="text-sm">Total: ₦{total.toLocaleString()}</div>
            <div className="text-xs text-gray-500">Selected: {selectedItems.reduce((s,i)=>s+i.qty,0)}</div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto grid gap-6">
        {view === 'pos' && (
          <>
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {PRODUCTS.map(prod => (
                <button
                  key={prod.id}
                  onPointerDown={() => handleCardPointerDown(prod.id)}
                  onPointerUp={() => handleCardPointerUp(prod.id)}
                  onPointerLeave={() => handleCardPointerLeave(prod.id)}
                  onTouchStart={() => handleCardTouchStart(prod.id)}
                  onTouchEnd={() => handleCardTouchEnd(prod.id)}
                  onTouchCancel={() => handleCardTouchEnd(prod.id)}
                  onKeyDown={(e) => e.key === 'Enter' && increment(prod.id)}
                  className="relative rounded-lg shadow-md overflow-hidden text-left focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <div className="h-36 bg-cover bg-center flex items-end p-3" style={{ backgroundImage: `url(${prod.img})` }}>
                    <div className="backdrop-blur-sm bg-black/30 rounded-md w-full text-white p-2">
                      <div className="flex justify-between items-center">
                        <div className="font-semibold">{prod.name}</div>
                        <div className="text-sm">₦{prod.price.toLocaleString()}</div>
                      </div>
                    </div>
                  </div>
                  <div className="p-3 bg-white">
                    <div className="flex justify-between items-center">
                      <div className="text-sm text-gray-600">Selected:</div>
                      <div className="font-medium">{counters[prod.id] || 0}</div>
                    </div>
                  </div>
                </button>
              ))}
            </section>

            <div className="fixed left-0 right-0 bottom-4 flex justify-center pointer-events-none">
              <div className="w-full max-w-5xl px-4 pointer-events-auto">
                <div className="bg-white rounded-lg shadow-lg p-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-600">Cart total</div>
                    <div className="text-xl font-bold">₦{total.toLocaleString()}</div>
                  </div>
                  <div className="flex gap-3">
                    <button className="px-4 py-2 rounded-md border" onClick={() => {
                      const cleared = {};
                      Object.keys(counters).forEach(k => (cleared[k] = 0));
                      setCounters(cleared);
                    }}>
                      Clear
                    </button>
                    <button className={`px-6 py-2 rounded-md ${selectedItems.length === 0 ? 'bg-gray-300 text-gray-600' : 'bg-indigo-600 text-white'}`} onClick={goToCheckout} disabled={selectedItems.length === 0}>
                      Checkout
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {view === 'checkout' && (
          <section className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">Order Checkout</h2>
                <p className="text-sm text-gray-500">Confirm order and print receipt</p>
              </div>
              <div>
                <button className="px-4 py-2 rounded border mr-2" onClick={() => setView('pos')}>Back</button>
                <button className="px-4 py-2 rounded bg-red-100 text-red-700 border" onClick={() => setView('pos')}>Cancel</button>
              </div>
            </div>
            <div className="mt-4">
              <div className="divide-y">
                {selectedItems.map(it => (
                  <div key={it.id} className="py-3 flex justify-between items-center">
                    <div>
                      <div className="font-medium">{it.name} <span className="text-sm text-gray-500">x{it.qty}</span></div>
                      <div className="text-xs text-gray-500">₦{(it.price * it.qty).toLocaleString()}</div>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-2 py-1 border rounded" onClick={() => setCounters(prev => ({ ...prev, [it.id]: Math.max(0, prev[it.id] - 1) }))}>-</button>
                      <button className="px-2 py-1 border rounded" onClick={() => setCounters(prev => ({ ...prev, [it.id]: prev[it.id] + 1 }))}>+</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-between items-center">
                <div>
                  <div className="text-sm text-gray-500">Total</div>
                  <div className="text-2xl font-bold">₦{total.toLocaleString()}</div>
                </div>
                <div className="flex gap-3">
                  <button className="px-4 py-2 border rounded" onClick={() => setView('pos')}>Edit</button>
                  <button className="px-6 py-2 bg-green-600 text-white rounded" onClick={confirmAndPrint} disabled={ordersSaving}>
                    {ordersSaving ? 'Saving...' : 'Confirm & Print'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {view === 'print' && (
          <section className="bg-white p-6 rounded-lg shadow max-w-xl mx-auto">
            <div className="text-center mb-4">
              <img src="/logo.png" alt="NAMA EXPRESS" className="mx-auto h-20 w-20 object-contain" onError={(e)=>{e.target.style.display='none'}} />
              <h3 className="text-xl font-bold">NAMA EXPRESS</h3>
              <p className="text-sm text-gray-500">No 12, Sample Street, Ikeja, Lagos</p>
            </div>
            <div className="divide-y">
              {selectedItems.map(it => (
                <div key={it.id} className="py-2 flex justify-between">
                  <div>
                    <div className="font-medium">{it.name} <span className="text-sm text-gray-500">x{it.qty}</span></div>
                    <div className="text-xs text-gray-500">₦{it.price.toLocaleString()} each</div>
                  </div>
                  <div className="font-medium">₦{(it.qty * it.price).toLocaleString()}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between items-center">
              <div>
                <div className="text-sm text-gray-500">Total</div>
                <div className="text-xl font-bold">₦{total.toLocaleString()}</div>
              </div>
              <div className="flex flex-col gap-2">
                <button className="px-4 py-2 border rounded" onClick={() => window.print()}>Print Now</button>
                <button className="px-4 py-2 bg-indigo-600 text-white rounded" onClick={() => {
                  if (printTimeoutRef.current) clearTimeout(printTimeoutRef.current);
                  setView('pos');
                }}>Done</button>
              </div>
            </div>
            <div className="mt-4 text-center text-xs text-gray-500">Receipt will be sent to Android print system automatically.</div>
          </section>
        )}
      </main>
    </div>
  );
}


/*
Minimal Next.js API route example (place as /pages/api/orders.js or /app/api/orders/route.js depending on your setup)

// pages/api/orders.js
import { MongoClient } from 'mongodb';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Only POST');
  const order = req.body;

  // Example: save to MongoDB (replace URI with your own and enable env var in production)
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/nama_express_db';
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const col = db.collection('orders');
    await col.insertOne(order);
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'db error' });
  } finally {
    await client.close();
  }
}

Notes & integration tips:
1. Place product images in /public/images and adjust product objects accordingly.
2. Implement the API route on the server (see example). In production set MONGODB_URI in environment variables.
3. The automatic Android print trigger uses window.print() after 3 seconds. For more reliable native printing on a dedicated Android app, expose a JS bridge from the Android WebView that listens for a custom event and calls the native print API.
4. This code uses pure JavaScript + Tailwind classes. No external state management is required.
5. To adapt for older Next.js pages directory, export this component as default from pages/pos.js and ensure you import React normally.
*/
