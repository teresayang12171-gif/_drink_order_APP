/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Coffee, 
  Plus, 
  Minus, 
  User, 
  DollarSign, 
  Edit, 
  Trash2, 
  RefreshCw, 
  AlertTriangle, 
  Check, 
  Info, 
  Search,
  Calendar
} from 'lucide-react';

interface Drink {
  name: string;
  price: number;
  category: string;
  description: string;
}

interface Order {
  orderId: string;
  timestamp?: string;
  name: string;
  drink: string;
  sugar: string;
  ice: string;
  quantity: number;
  totalPrice: number;
}

interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

const API_URL = "https://script.google.com/macros/s/AKfycbyu8cj429O8wzoK5lWpXsJfDa5SsWdX_16Q9qpt0IbLq5b46eyaJfTvyAt7k49v7Phy/exec";

const DEFAULT_MENU: Drink[] = [
  { name: "蜜香紅茶", price: 35, category: "原味茶類", description: "選用小綠葉蟬叮咬之茶菁，帶有天然熟果香與蜂蜜芬芳。" },
  { name: "初露青茶", price: 35, category: "原味茶類", description: "香氣高雅而持久，湯色金黃明亮，滋味清甜回甘。" },
  { name: "炭焙烏龍", price: 40, category: "原味茶類", description: "遵循古法炭火深邃精焙，茶湯香氣沉穩，富含碳焙喉韻。" },
  { name: "茉莉綠茶", price: 35, category: "原味茶類", description: "新鮮茉莉花多次熏製，茶湯鮮靈高雅，解膩提神首選。" },
  { name: "經典珍珠奶茶", price: 55, category: "濃乳奶茶", description: "Q彈手作黑糖珍珠，搭配慢熬濃郁奶香，黃金靈魂比例。" },
  { name: "大農鮮奶拿鐵", price: 60, category: "濃乳奶茶", description: "精選阿薩姆紅茶交融優質小農鮮乳，乳香濃郁、滑順細緻。" },
  { name: "靜岡抹茶拿鐵", price: 65, category: "濃乳奶茶", description: "日本靜岡現刷頂級抹茶粉，湯色翠綠，茶香與乳香完美交融。" },
  { name: "芝芝莓莓沙冰", price: 75, category: "奶蓋特調", description: "大顆草莓果肉極致冰沙，覆蓋厚厚特調玫瑰鹽芝士奶蓋。" },
  { name: "百香雙重奏", price: 60, category: "奶蓋特調", description: "新鮮百香果原汁粒，搭配大顆椰果與珍珠，口感雙重Q彈。" },
  { name: "蜂蜜檸檬蘆薈", price: 55, category: "奶蓋特調", description: "天然野花蜂蜜與新鮮檸檬原汁，加入微甜飽滿蘆薈果肉。" }
];

const SUGAR_OPTIONS = ["正常糖", "七分糖", "半糖", "微糖", "無糖"];
const ICE_OPTIONS = ["正常冰", "少冰", "微冰", "去冰", "溫熱"];
const QUICK_NAMES = ["王小明", "陳經理", "林秘書", "張工程師", "李主任", "許特助"];

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [menu, setMenu] = useState<Drink[]>(DEFAULT_MENU);
  const [loading, setLoading] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Local Form States
  const [name, setName] = useState('');
  const [selectedDrink, setSelectedDrink] = useState('');
  const [sugar, setSugar] = useState('半糖');
  const [ice, setIce] = useState('少冰');
  const [quantity, setQuantity] = useState(1);
  const [activeCategory, setActiveCategory] = useState('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Sync with editing states in form
  useEffect(() => {
    if (editingOrder) {
      setName(editingOrder.name);
      setSelectedDrink(editingOrder.drink);
      setSugar(editingOrder.sugar);
      setIce(editingOrder.ice);
      setQuantity(editingOrder.quantity);
    } else {
      setName('');
      setSelectedDrink('');
      setSugar('半糖');
      setIce('少冰');
      setQuantity(1);
    }
  }, [editingOrder]);

  // Load menu and orders
  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error("API Connection Error");
      const data = await res.json();
      
      if (data.menu && data.menu.length > 0) {
        setMenu(data.menu);
      }
      if (data.orders) {
        setOrders(data.orders);
      }
      setOfflineMode(false);
      if (!isSilent) showToast("雲端同步成功，已獲取最新數據！", "success");
    } catch (err) {
      console.error(err);
      setOfflineMode(true);
      showToast("系統未連線雲端，已為您自動載入「離線展示模式」。", "info");
      const cached = localStorage.getItem('office_drinks_orders');
      if (cached) {
        setOrders(JSON.parse(cached));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Sync cache with local storage
  useEffect(() => {
    if (orders.length > 0) {
      localStorage.setItem('office_drinks_orders', JSON.stringify(orders));
    }
  }, [orders]);

  // Menu categorization configuration
  const categories = useMemo(() => {
    const cats = new Set(menu.map(item => item.category));
    return ['全部', ...Array.from(cats)];
  }, [menu]);

  const filteredMenu = useMemo(() => {
    if (activeCategory === '全部') return menu;
    return menu.filter(item => item.category === activeCategory);
  }, [menu, activeCategory]);

  const currentDrinkObj = useMemo(() => {
    return menu.find(item => item.name === selectedDrink);
  }, [menu, selectedDrink]);

  const totalPrice = useMemo(() => {
    if (!currentDrinkObj) return 0;
    return currentDrinkObj.price * quantity;
  }, [currentDrinkObj, quantity]);

  // Stats
  const dashboardStats = useMemo(() => {
    const totalCups = orders.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = orders.reduce((sum, item) => sum + item.totalPrice, 0);
    
    const voteMap: Record<string, number> = {};
    orders.forEach(o => {
      voteMap[o.drink] = (voteMap[o.drink] || 0) + o.quantity;
    });
    
    let favName = "無紀錄";
    let max = 0;
    Object.entries(voteMap).forEach(([dk, qty]) => {
      if (qty > max) {
          max = qty;
          favName = dk;
      }
    });

    return { totalCups, totalAmount, favoriteDrink: favName };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return orders;
    const q = searchQuery.toLowerCase();
    return orders.filter(item => 
      item.name.toLowerCase().includes(q) || 
      item.drink.toLowerCase().includes(q)
    );
  }, [orders, searchQuery]);

  // Submit flow
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert("請填寫訂購人姓名！");
    if (!selectedDrink) return alert("請挑選一杯美味的飲料！");

    setLoading(true);
    const fallbackId = 'ord-' + Math.floor(Math.random() * 900000 + 100000);
    const completeOrderObj: Order = {
      orderId: editingOrder ? editingOrder.orderId : fallbackId,
      timestamp: new Date().toISOString(),
      name: name.trim(),
      drink: selectedDrink,
      sugar,
      ice,
      quantity,
      totalPrice
    };

    // Optimistic rendering update
    if (editingOrder) {
      setOrders(prev => prev.map(o => o.orderId === editingOrder.orderId ? completeOrderObj : o));
      showToast("訂單已在本地完成變更，正在同步儲存...", "info");
    } else {
      setOrders(prev => [completeOrderObj, ...prev]);
      showToast("訂單已在本地送出，正在儲存至 Spreadsheet...", "info");
    }

    setEditingOrder(null);

    try {
      const payload = {
        action: editingOrder ? "update" : "create",
        data: editingOrder ? {
          orderId: editingOrder.orderId,
          name: name.trim(),
          drink: selectedDrink,
          sugar,
          ice,
          quantity,
          totalPrice
        } : {
          name: name.trim(),
          drink: selectedDrink,
          sugar,
          ice,
          quantity,
          totalPrice
        }
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      
      if (result.status === "success" || result.orderId) {
        showToast("🎉 雲端伺服器已同步儲存成功！", "success");
        await loadData(true);
      } else {
        throw new Error(result.message || "Failed post");
      }
    } catch (netErr) {
      console.error(netErr);
      setOfflineMode(true);
      showToast("連線異常，現已儲存於本地快取狀態。", "info");
    } finally {
      setLoading(false);
    }
  };

  // Delete flow
  const handleDeleteOrder = async (orderId: string) => {
    setSavingId(orderId);
    setOrders(prev => prev.filter(o => o.orderId !== orderId));
    showToast("已從當前列表移除該點單，正在傳送指令...", "info");

    try {
      const payload = {
        action: "delete",
        data: { orderId }
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (result.status === "success") {
        showToast("💥 雲端工作表之資料刪除成功！", "success");
        await loadData(true);
      } else {
        throw new Error(result.message || "Delete fail");
      }
    } catch (err) {
      console.error(err);
      setOfflineMode(true);
      showToast("雲端連線失敗，點單目前僅在本地剔除。", "info");
    } finally {
      setSavingId(null);
    }
  };

  const handleAddSampleData = () => {
    const sampleOrders: Order[] = [
      { orderId: 'ord-100234', timestamp: '2026-05-28T04:00:22Z', name: '林秘書', drink: '芝芝莓莓沙冰', sugar: '微糖', ice: '少冰', quantity: 2, totalPrice: 150 },
      { orderId: 'ord-100235', timestamp: '2026-05-28T04:01:10Z', name: '王小明', drink: '經典珍珠奶茶', sugar: '半糖', ice: '去冰', quantity: 1, totalPrice: 55 },
      { orderId: 'ord-100236', timestamp: '2026-05-28T04:01:45Z', name: '陳經理', drink: '大農鮮奶拿鐵', sugar: '無糖', ice: '溫熱', quantity: 1, totalPrice: 60 }
    ];
    setOrders(sampleOrders);
    showToast("已成功載入一組演示同伴點單紀錄！", "success");
  };

  const freeShippingLimit = 500;
  const percentage = Math.min(100, Math.round((dashboardStats.totalAmount / freeShippingLimit) * 100));
  const leftToFree = Math.max(0, freeShippingLimit - dashboardStats.totalAmount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-sans bg-[#fdfdfd] min-h-screen">
      {/* Header Banner */}
      <header className="mb-8 bg-white border border-slate-100 rounded-3xl flex flex-col md:flex-row md:items-center justify-between p-6 shrink-0 shadow-lg shadow-slate-200/40">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-cyan-200/50">
            <Coffee className="w-6 h-6 stroke-[2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-800 font-display">
                辦公室飲料訂購系統
              </h1>
              <span className="text-[10px] bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full uppercase font-bold tracking-wider">
                Office Drink Express
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium mt-1">
              今日點單統計 • 智慧與 Google Sheets 後端整合平台
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {offlineMode && (
            <span className="bg-amber-50 text-amber-700 font-bold text-[10px] tracking-wide px-3 py-1.5 rounded-full border border-amber-200/60 shadow-sm flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              離線展示模式
            </span>
          )}
          {!offlineMode && (
            <div className="bg-slate-50 px-4 py-2 rounded-full border border-slate-100 flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              <span className="text-xs font-semibold text-slate-600">系統連線中</span>
            </div>
          )}
          <button
            onClick={() => loadData()}
            disabled={loading}
            className="flex items-center space-x-1.5 px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-full transition-all border border-slate-200 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? "更新中..." : "重新整理"}</span>
          </button>
          <div className="text-xs text-right hidden sm:block">
            <div className="font-bold text-slate-700 tracking-tight">
              {new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' })}
            </div>
            <div className="text-[10px] text-slate-400 font-semibold uppercase">星期{['日', '一', '二', '三', '四', '五', '六'][new Date().getDay()]}</div>
          </div>
        </div>
      </header>

      {/* Stats Board */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xl shadow-slate-200/30 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase block">當日總大件</span>
            <span className="font-display text-3xl font-black text-slate-800 block mt-1">
              {dashboardStats.totalCups} <span className="text-xs font-bold text-slate-400">杯</span>
            </span>
          </div>
          <div className="w-11 h-11 bg-cyan-50 text-cyan-600 rounded-2xl flex items-center justify-center shadow-sm">
            <Coffee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xl shadow-slate-200/30 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase block">預估累計金額</span>
            <span className="font-display text-3xl font-black text-slate-800 block mt-1">
              <span className="text-slate-400 text-xl font-medium">NT$</span> {dashboardStats.totalAmount}
            </span>
          </div>
          <div className="w-11 h-11 bg-cyan-50 text-cyan-600 rounded-2xl flex items-center justify-center shadow-sm">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xl shadow-slate-200/30 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase block">人氣爆款</span>
            <span className="font-bold text-md text-slate-700 block mt-1 fallback-break truncate max-w-[160px]" title={dashboardStats.favoriteDrink}>
              {dashboardStats.favoriteDrink}
            </span>
          </div>
          <div className="w-11 h-11 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center font-bold text-xs shadow-sm">
            🔥 最愛
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xl shadow-slate-200/30 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
            <span className="text-slate-400 uppercase tracking-wider">今日免運進度條 ({freeShippingLimit})</span>
            <span className={percentage >= 100 ? 'text-cyan-600' : 'text-slate-500'}>{percentage}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 rounded-full ${percentage >= 100 ? 'bg-gradient-to-r from-cyan-500 to-blue-500' : 'bg-cyan-500'}`}
              style={{ width: `${percentage}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-405 font-bold mt-1.5 truncate">
            {percentage >= 100 
              ? "🎉 已達到大夥同樂免運門檻！" 
              : `差 NT$ ${leftToFree} 即可免外送費喔，多點一杯吧！`}
          </p>
        </div>
      </section>

      {/* Grid container */}
      <main className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        {/* Form panel */}
        <div className="lg:col-span-2">
          <form 
            onSubmit={handleSubmitOrder} 
            className={`sticky top-6 bg-white rounded-3xl p-6 border transition-all duration-300 shadow-xl ${editingOrder ? 'border-amber-400 shadow-amber-100/30' : 'border-slate-100 shadow-slate-200/30'}`}
          >
            <div className="mb-6">
              <h2 className="text-lg font-bold text-slate-805 flex items-center gap-2">
                {editingOrder ? "📝 修改我點的單" : "📝 開始點單"}
                <span className="text-[10px] bg-slate-100 text-slate-500 px-2.5 py-0.5 rounded-full uppercase font-bold tracking-wider">
                  {editingOrder ? "Edit Form" : "Order Form"}
                </span>
              </h2>
            </div>

            <div className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 ml-1">訂購人姓名</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="請輸入您的姓名"
                    className="w-full pl-9 pr-4 py-3 bg-slate-55 border bg-slate-50 border-slate-100/50 rounded-2xl focus:ring-2 focus:ring-cyan-500/20 focus:outline-none transition-all text-sm font-semibold text-slate-755 placeholder-slate-300"
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mr-1">快速名稱:</span>
                  {QUICK_NAMES.map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setName(n)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-xl transition-colors border ${name === n ? 'bg-cyan-500 border-cyan-500 text-white shadow-md' : 'bg-white border-slate-100 text-slate-600 hover:bg-slate-50'}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drink Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 ml-1">選擇飲品</label>
                <div className="flex space-x-1 border-b border-slate-100 mb-3 overflow-x-auto pb-1">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`text-xs px-3 py-1 bg-white rounded-lg font-bold whitespace-nowrap transition-all border ${activeCategory === cat ? 'bg-slate-800 text-white border-slate-800 shadow-sm' : 'text-slate-505 border-transparent hover:text-slate-800'}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {filteredMenu.map(drinkItem => {
                    const isSelected = selectedDrink === drinkItem.name;
                    return (
                      <div
                        key={drinkItem.name}
                        onClick={() => setSelectedDrink(drinkItem.name)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between hover:shadow-sm ${isSelected ? 'border-cyan-500 bg-cyan-50/20 ring-2 ring-cyan-400/10' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                      >
                        <div className="flex justify-between items-start gap-1">
                          <span className="text-sm font-bold text-slate-805">{drinkItem.name}</span>
                          <span className="text-sm font-bold text-cyan-600 font-display">NT${drinkItem.price}</span>
                        </div>
                        {drinkItem.description && (
                          <p className="text-[11px] text-slate-400 leading-normal mt-1 line-clamp-2">{drinkItem.description}</p>
                        )}
                        <span className="text-[9px] font-bold text-slate-400 bg-slate-100 self-start px-1.5 py-0.5 mt-2 rounded">
                          {drinkItem.category}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sugar / Ice */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 ml-1">甜度程度</label>
                  <div className="grid grid-cols-5 gap-1">
                    {SUGAR_OPTIONS.map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSugar(opt)}
                        className={`py-2 text-[10px] font-bold transition-all rounded-xl ${sugar === opt ? 'bg-cyan-500 text-white shadow-md' : 'bg-white border border-slate-100 text-slate-600 hover:bg-slate-50'}`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 ml-1">冰塊大小</label>
                  <div className="grid grid-cols-5 gap-1">
                    {ICE_OPTIONS.map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setIce(opt)}
                        className={`py-2 text-[10px] font-bold transition-all rounded-xl ${ice === opt ? 'bg-cyan-500 text-white shadow-md' : 'bg-white border border-slate-100 text-slate-600 hover:bg-slate-50'}`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Qty */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-bold text-lg w-8 text-center font-display text-slate-800">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(q => Math.min(20, q + 1))}
                    className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {currentDrinkObj && (
                  <div className="text-right">
                    <p className="text-xs text-slate-400 font-medium">小計金額</p>
                    <p className="text-2xl font-black text-cyan-600 font-display">NT$ {totalPrice}</p>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2.5 pt-2">
                {editingOrder && (
                  <button
                    type="button"
                    onClick={() => setEditingOrder(null)}
                    className="flex-1 py-3.5 border border-slate-250 text-slate-600 font-bold rounded-2xl text-xs transition-colors hover:bg-slate-50 active:scale-95"
                  >
                    取消修改
                  </button>
                )}
                <button
                  type="submit"
                  className={`w-full text-white py-4 rounded-2xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98 ${editingOrder ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-100/30' : 'bg-slate-800 shadow-slate-200 hover:bg-slate-900'}`}
                >
                  <span>{editingOrder ? "保存修改內容" : "確認送出訂單"}</span>
                  <span className="opacity-50">→</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* List panel */}
        <div className="lg:col-span-3">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center border-2 border-dashed border-slate-200 rounded-3xl bg-white/50 shadow-xl shadow-slate-200/20">
              <div className="relative w-22 h-22 mb-6 flex items-center justify-center bg-cyan-50 rounded-full text-cyan-650 shadow">
                <Coffee className="w-10 h-10 animate-bounce" />
              </div>
              <h3 className="text-lg font-bold text-slate-705 mb-2">🥤 目前無人訂購</h3>
              <p className="text-slate-400 text-sm max-w-sm mb-6 leading-relaxed">
                呼叫辦公室飲料控！目前今天還空空如也，趕快當第一個開單的排隊領頭羊吧！☕️
              </p>
              <button 
                onClick={handleAddSampleData}
                type="button"
                className="px-5 py-2.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-705 border border-cyan-200 font-bold text-xs rounded-xl transition-all shadow-sm"
              >
                ⚡ 載入展示測試點單
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col h-full overflow-hidden min-h-[500px]">
              <div className="p-6 border-b border-slate-50 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-4">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  📋 今日訂單列表 
                  <span className="text-xs font-semibold text-slate-400 px-2 bg-white rounded-full border border-slate-100 font-mono">
                    {orders.length} 筆
                  </span>
                </h2>

                <div className="relative max-w-xs w-full">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜尋同仁或飲品..."
                    className="w-full pl-9 pr-4 py-2 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 text-xs rounded-xl text-slate-800 placeholder:text-slate-400 bg-white"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {filteredOrders.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm font-medium">
                    🔍 找不到相匹配的欄位紀錄「{searchQuery}」
                  </div>
                ) : (
                  filteredOrders.map((order) => {
                    const isConfirming = confirmDeleteId === order.orderId;
                    const isSaving = savingId === order.orderId;
                    
                    return (
                      <div
                        key={order.orderId}
                        className={`flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-2xl bg-white ring-1 transition-all duration-300 ${isSaving ? 'opacity-40 pointer-events-none' : ''} ${isConfirming ? 'ring-rose-200 bg-rose-50/10' : 'ring-slate-100 hover:ring-cyan-150'}`}
                      >
                        <div className="flex items-center space-x-3.5">
                          <div className="flex-shrink-0 w-11 h-11 bg-slate-50 font-bold text-sm tracking-tight flex items-center justify-center rounded-full text-slate-600 ring-4 ring-slate-100/50">
                            {order.name ? order.name.substring(0, 1) : "?"}
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-800 text-sm">{order.name}</span>
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-lg">
                                {order.sugar}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-lg">
                                {order.ice}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-slate-550">
                              {order.drink} <span className="text-cyan-600 font-bold ml-1">× {order.quantity}杯</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto mt-3.5 sm:mt-0 pt-3.5 sm:pt-0 border-t sm:border-t-0 border-slate-50 gap-4">
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block font-bold block uppercase tracking-wider">總金額</span>
                            <span className="text-base font-black text-slate-800 font-display">NT$ {order.totalPrice}</span>
                          </div>

                          <div className="flex space-x-1.5">
                            <button
                              onClick={() => {
                                setEditingOrder(order);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-cyan-50 hover:text-cyan-600 border border-transparent hover:border-cyan-150 transition-colors"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            
                            <button
                              onClick={() => {
                                if (isConfirming) {
                                  handleDeleteOrder(order.orderId);
                                  setConfirmDeleteId(null);
                                } else {
                                  setConfirmDeleteId(order.orderId);
                                  setTimeout(() => setConfirmDeleteId(prev => prev === order.orderId ? null : prev), 3500);
                                }
                              }}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${isConfirming ? 'bg-rose-550 text-white border-rose-500 w-14 shadow-sm shadow-rose-100' : 'bg-slate-50 border-transparent text-slate-400 hover:bg-rose-50 hover:text-rose-505'}`}
                            >
                              {isConfirming ? <span className="text-[10px] font-bold px-1 text-rose-600">確認</span> : <Trash2 className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="p-6 bg-slate-50/50 border-t border-slate-50 flex items-center justify-between rounded-b-3xl">
                <div className="text-slate-400 text-xs font-semibold tracking-widest uppercase">TOTAL ORDER SUMMARY</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs text-slate-500">總杯數: {dashboardStats.totalCups} 杯</span>
                  <span className="text-sm text-slate-300">/</span>
                  <span className="text-xl font-black text-slate-800 font-display">NT$ {dashboardStats.totalAmount} TWD</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Slide Toast Notification alerts */}
      <section className="fixed bottom-6 right-6 z-50 flex flex-col space-y-3 max-w-sm w-full">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`flex items-center space-x-3 px-5 py-3.5 rounded-xl shadow-lg transition-all border ${t.type === 'success' ? 'bg-slate-900 text-white border-slate-850' : t.type === 'error' ? 'bg-rose-605 text-white border-rose-500' : 'bg-cyan-600 text-white border-cyan-500'}`}
          >
            <span>
              {t.type === 'success' && <Check className="w-5 h-5 text-cyan-400" />}
              {t.type === 'error' && <AlertTriangle className="w-5 h-5 text-amber-305" />}
              {t.type === 'info' && <Info className="w-5 h-5 text-white" />}
            </span>
            <p className="font-medium text-sm text-white flex-1">{t.message}</p>
            <button onClick={() => removeToast(t.id)} className="text-white/80 pl-2 text-xs">✕</button>
          </div>
        ))}
      </section>

      <footer className="mt-16 text-center text-slate-400 text-xs font-semibold py-8 border-t border-slate-100">
        ☕️ 辦公室同仁飲料點餐專屬網頁 · 雲端後端由 Google Sheets 資料庫與 Apps Script API 全時驅動
      </footer>
    </div>
  );
}

