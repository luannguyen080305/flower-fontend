import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Plus,
  Search,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  Edit3,
  History,
  Boxes,
  Flower2,
  Calendar,
  Truck,
  CheckCircle2,
  X,
  RefreshCw,
  Trash2,
  ClipboardCheck,
} from 'lucide-react';

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

const formatDateTime = (iso) => {
  if (!iso) return '--';
  const d = new Date(iso);
  return (
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
    ' • ' +
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
};

const CATEGORY_META = {
  FRESH_FLOWER: { label: '🌸 Hoa tươi', badge: 'bg-rose-100 text-rose-800' },
  PACKAGING: { label: '🎀 Bao bì & Giấy gói', badge: 'bg-amber-100 text-amber-800' },
  ACCESSORY: { label: '💌 Phụ kiện & Thiệp', badge: 'bg-sky-100 text-sky-800' },
  TOOL: { label: '🧰 Vật tư cắm hoa', badge: 'bg-stone-200 text-stone-800' },
};

const TX_TYPE_META = {
  IMPORT: { label: 'Phiếu nhập kho', badge: 'bg-emerald-100 text-emerald-800' },
  EXPORT: { label: 'Phiếu xuất kho', badge: 'bg-amber-100 text-amber-800' },
  ADJUSTMENT: { label: 'Điều chỉnh kiểm kê', badge: 'bg-purple-100 text-purple-800' },
  ORDER_DEDUCT: { label: 'Xuất theo đơn hàng', badge: 'bg-sky-100 text-sky-800' },
};

const EMPTY_ITEM_FORM = {
  id: null,
  sku: '',
  name: '',
  category: 'FRESH_FLOWER',
  unit: 'cành',
  initialStock: 50,
  minStockLevel: 20,
  unitCost: 15000,
  supplierName: '',
  supplierPhone: '',
  lastImportDate: new Date().toISOString().slice(0, 10),
  expiryDate: '',
  notes: '',
};

export default function InventoryManagementPage() {
  const [activeTab, setActiveTab] = useState('STOCK'); // 'STOCK' | 'HISTORY' | 'RECIPE'
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc kho
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [onlyAlert, setOnlyAlert] = useState(false);

  // Modal Thêm / Sửa nguyên liệu
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [savingItem, setSavingItem] = useState(false);

  // Modal Nhập kho / Xuất kho / Điều chỉnh
  const [moveModal, setMoveModal] = useState({
    open: false,
    item: null,
    transactionType: 'IMPORT',
    quantity: '',
    unitCost: '',
    supplierName: '',
    expiryDate: '',
    referenceOrderCode: '',
    reason: '',
  });
  const [savingMove, setSavingMove] = useState(false);

  // Tab Định mức mẫu hoa (BOM)
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [recipeSummary, setRecipeSummary] = useState(null);
  const [newRecipeItemId, setNewRecipeItemId] = useState('');
  const [newRecipeQty, setNewRecipeQty] = useState('10');
  const [newRecipeNote, setNewRecipeNote] = useState('');

  // Modal Kiểm tra tồn kho đơn hàng
  const [orderCheckModalOpen, setOrderCheckModalOpen] = useState(false);
  const [liveOrders, setLiveOrders] = useState([]);
  const [checkOrderId, setCheckOrderId] = useState('');
  const [orderCheckResult, setOrderCheckResult] = useState(null);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const params = { onlyAlert };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (categoryFilter !== 'ALL') params.category = categoryFilter;

      const [itemsRes, txRes] = await Promise.all([
        axiosClient.get('/admin/inventory/items', { params }),
        axiosClient.get('/admin/inventory/transactions'),
      ]);
      setItems(Array.isArray(itemsRes.data) ? itemsRes.data : []);
      setTransactions(Array.isArray(txRes.data) ? txRes.data : []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu kho:', err);
    } finally {
      setLoading(false);
    }
  }, [keyword, categoryFilter, onlyAlert]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  // Tải danh sách sản phẩm khi chuyển sang tab Định mức
  useEffect(() => {
    if (activeTab === 'RECIPE' && products.length === 0) {
      axiosClient
        .get('/admin/product-management')
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          setProducts(list);
          if (list.length > 0 && !selectedProductId) {
            setSelectedProductId(String(list[0].id));
          }
        })
        .catch(() => {});
    }
  }, [activeTab, products.length, selectedProductId]);

  const fetchRecipe = useCallback(async () => {
    if (!selectedProductId) return;
    try {
      const res = await axiosClient.get(`/admin/inventory/recipes/${selectedProductId}`);
      setRecipeSummary(res.data);
    } catch {
      setRecipeSummary(null);
    }
  }, [selectedProductId]);

  useEffect(() => {
    if (activeTab === 'RECIPE') fetchRecipe();
  }, [activeTab, fetchRecipe]);

  // Thống kê nhanh
  const lowStockCount = items.filter((i) => i.lowStock).length;
  const expiringCount = items.filter((i) => i.expiringSoon || i.expired).length;
  const totalStockValue = items.reduce(
    (sum, i) => sum + Number(i.currentStock || 0) * Number(i.unitCost || 0),
    0
  );

  // Mở modal thêm / sửa nguyên liệu
  const openCreateItem = () => {
    setItemForm({
      ...EMPTY_ITEM_FORM,
      sku: `MAT-${String(items.length + 101)}`,
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    setItemForm({
      id: item.id,
      sku: item.sku,
      name: item.name,
      category: item.category,
      unit: item.unit,
      initialStock: item.currentStock,
      minStockLevel: item.minStockLevel,
      unitCost: item.unitCost,
      supplierName: item.supplierName || '',
      supplierPhone: item.supplierPhone || '',
      lastImportDate: item.lastImportDate || '',
      expiryDate: item.expiryDate || '',
      notes: item.notes || '',
    });
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setSavingItem(true);
    try {
      const payload = {
        ...itemForm,
        initialStock: Number(itemForm.initialStock || 0),
        minStockLevel: Number(itemForm.minStockLevel || 0),
        unitCost: Number(itemForm.unitCost || 0),
        lastImportDate: itemForm.lastImportDate || null,
        expiryDate: itemForm.expiryDate || null,
      };
      if (itemForm.id) {
        await axiosClient.put(`/admin/inventory/items/${itemForm.id}`, payload);
      } else {
        await axiosClient.post('/admin/inventory/items', payload);
      }
      setItemModalOpen(false);
      await fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu nguyên liệu (kiểm tra quyền Admin hoặc trùng SKU).');
    } finally {
      setSavingItem(false);
    }
  };

  // Mở modal Nhập / Xuất / Điều chỉnh
  const openMovementModal = (item, type) => {
    setMoveModal({
      open: true,
      item,
      transactionType: type,
      quantity: type === 'ADJUSTMENT' ? String(item.currentStock) : '',
      unitCost: String(item.unitCost || 0),
      supplierName: item.supplierName || '',
      expiryDate: item.expiryDate || '',
      referenceOrderCode: '',
      reason:
        type === 'IMPORT'
          ? 'Nhập bổ sung hàng tươi từ nhà cung cấp'
          : type === 'EXPORT'
          ? 'Xuất nguyên liệu cho xưởng cắm hoa'
          : '',
    });
  };

  const handleSubmitMovement = async (e) => {
    e.preventDefault();
    if (!moveModal.item) return;
    setSavingMove(true);
    try {
      await axiosClient.post('/admin/inventory/transactions', {
        itemId: moveModal.item.id,
        transactionType: moveModal.transactionType,
        quantity: Number(moveModal.quantity),
        unitCost: moveModal.unitCost ? Number(moveModal.unitCost) : null,
        supplierName: moveModal.supplierName || null,
        expiryDate: moveModal.expiryDate || null,
        referenceOrderCode: moveModal.referenceOrderCode || null,
        reason: moveModal.reason,
      });
      setMoveModal({ ...moveModal, open: false });
      await fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể thực hiện giao dịch kho.');
    } finally {
      setSavingMove(false);
    }
  };

  // Thêm / xóa định mức mẫu hoa
  const handleAddRecipeMaterial = async (e) => {
    e.preventDefault();
    if (!selectedProductId || !newRecipeItemId) return;
    try {
      await axiosClient.post(`/admin/inventory/recipes/${selectedProductId}`, {
        itemId: Number(newRecipeItemId),
        quantityRequired: Number(newRecipeQty),
        note: newRecipeNote,
      });
      setNewRecipeNote('');
      await fetchRecipe();
    } catch (err) {
      alert(err.response?.data?.message || 'Chỉ Admin mới được cập nhật định mức mẫu hoa.');
    }
  };

  const handleRemoveRecipeMaterial = async (itemId) => {
    try {
      await axiosClient.delete(`/admin/inventory/recipes/${selectedProductId}/items/${itemId}`);
      await fetchRecipe();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể xóa nguyên liệu khỏi định mức.');
    }
  };

  // Kiểm tra tồn kho đơn hàng
  const openOrderStockChecker = async () => {
    setOrderCheckModalOpen(true);
    setOrderCheckResult(null);
    try {
      const res = await axiosClient.get('/admin/live-orders');
      const list = Array.isArray(res.data) ? res.data : [];
      setLiveOrders(list);
      if (list.length > 0) {
        const firstId = String(list[0].id);
        setCheckOrderId(firstId);
        const checkRes = await axiosClient.get(`/admin/inventory/orders/${firstId}/check`);
        setOrderCheckResult(checkRes.data);
      }
    } catch {
      // Ignore
    }
  };

  const handleRunOrderCheck = async (oid) => {
    setCheckOrderId(oid);
    if (!oid) return;
    try {
      const res = await axiosClient.get(`/admin/inventory/orders/${oid}/check`);
      setOrderCheckResult(res.data);
    } catch {
      setOrderCheckResult(null);
    }
  };

  const handleDeductOrderStock = async () => {
    if (!checkOrderId) return;
    try {
      await axiosClient.post(`/admin/inventory/orders/${checkOrderId}/deduct`);
      alert('Đã xuất kho theo định mức cho đơn hàng và ghi nhận lịch sử giao dịch!');
      setOrderCheckModalOpen(false);
      await fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || 'Không đủ nguyên liệu để xuất kho đơn này.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Inventory Management – Kho hoa tươi & Nguyên liệu
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Kiểm soát tồn tối thiểu, hạn tươi hoa cắt cành, lịch sử nhập/xuất/kiểm kê và định mức mẫu hoa
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={openOrderStockChecker}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fcfaf6] hover:bg-[#efe7da] border border-[#dcd2c0] text-xs font-semibold text-[#585535] cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            Kiểm tra tồn theo đơn
          </button>

          <button
            onClick={openCreateItem}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm nguyên liệu
          </button>
        </div>
      </div>

      {/* 4 Thẻ thống kê & Cảnh báo kho */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Tổng danh mục vật tư</div>
          <div className="text-2xl font-bold text-[#3b3922] mt-1">{items.length} mã</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Hoa tươi, giấy gói, phụ kiện, xốp</div>
        </div>

        <div
          onClick={() => setOnlyAlert((prev) => !prev)}
          className={`rounded-2xl p-4 border cursor-pointer transition ${
            lowStockCount > 0
              ? 'bg-rose-50/90 border-rose-200 hover:bg-rose-100/70'
              : 'bg-[#f8f3eb] border-[#e3dacb]'
          }`}
        >
          <div className="text-xs font-semibold text-rose-700 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Dưới mức tồn tối thiểu
          </div>
          <div className="text-2xl font-bold text-rose-800 mt-1">{lowStockCount} nguyên liệu</div>
          <div className="text-[11px] text-rose-600 mt-1">Bấm để lọc nhanh hàng cần nhập</div>
        </div>

        <div
          className={`rounded-2xl p-4 border ${
            expiringCount > 0 ? 'bg-amber-50/90 border-amber-200' : 'bg-[#f8f3eb] border-[#e3dacb]'
          }`}
        >
          <div className="text-xs font-semibold text-amber-800 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> Hoa tươi sắp hết hạn (≤ 2 ngày)
          </div>
          <div className="text-2xl font-bold text-amber-900 mt-1">{expiringCount} lô hoa</div>
          <div className="text-[11px] text-amber-700 mt-1">Ưu tiên xuất cắm trước</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Giá trị tồn kho ước tính</div>
          <div className="text-2xl font-bold text-[#585535] mt-1">{formatCurrency(totalStockValue)}</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Tính theo đơn giá nhập gần nhất</div>
        </div>
      </div>

      {/* Thanh chuyển Tab */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f8f3eb] p-3 rounded-2xl border border-[#e3dacb]">
        <div className="flex flex-wrap gap-1.5 bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold">
          <button
            onClick={() => setActiveTab('STOCK')}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'STOCK' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <Boxes className="w-3.5 h-3.5" /> Danh sách tồn kho
          </button>
          <button
            onClick={() => setActiveTab('HISTORY')}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'HISTORY' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <History className="w-3.5 h-3.5" /> Lịch sử nhập / xuất / điều chỉnh ({transactions.length})
          </button>
          <button
            onClick={() => setActiveTab('RECIPE')}
            className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'RECIPE' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <Flower2 className="w-3.5 h-3.5" /> Định mức nguyên liệu mẫu hoa
          </button>
        </div>

        <button
          onClick={fetchInventory}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#fcfaf6] border border-[#dcd2c0] text-xs font-semibold text-[#585535] hover:bg-[#efe7da] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {/* ==================== TAB 1: DANH SÁCH TỒN KHO ==================== */}
      {activeTab === 'STOCK' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm tên hoa, mã vật tư (MAT-HONGDO), nhà cung cấp..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
            >
              <option value="ALL">Tất cả nhóm vật tư</option>
              {Object.entries(CATEGORY_META).map(([k, m]) => (
                <option key={k} value={k}>
                  {m.label}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-xs font-semibold text-[#47452a] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAlert}
                onChange={(e) => setOnlyAlert(e.target.checked)}
                className="accent-[#585535] w-4 h-4"
              />
              Chỉ hiện cảnh báo thiếu / cận hạn
            </label>
          </div>

          <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                  <th className="py-3 px-4">Nguyên liệu & Mã SKU</th>
                  <th className="py-3 px-4">Tồn hiện tại / Tối thiểu</th>
                  <th className="py-3 px-4">Nhà cung cấp & Giá vốn</th>
                  <th className="py-3 px-4">Ngày nhập & Hạn sử dụng</th>
                  <th className="py-3 px-4 text-right">Phiếu kho & Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
                {items.map((item) => {
                  const catMeta = CATEGORY_META[item.category] || CATEGORY_META.FRESH_FLOWER;
                  const ratio =
                    Number(item.minStockLevel) > 0
                      ? Math.min(100, (Number(item.currentStock) / (Number(item.minStockLevel) * 2)) * 100)
                      : 100;

                  return (
                    <tr
                      key={item.id}
                      className={item.lowStock ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-[#f8f3eb]'}
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-sm text-[#3b3922]">{item.name}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-mono text-[11px] text-[#6e6b4b]">{item.sku}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${catMeta.badge}`}>
                            {catMeta.label}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 min-w-[190px]">
                        <div className="flex items-center justify-between font-bold">
                          <span className={item.lowStock ? 'text-rose-700 text-sm' : 'text-[#3b3922] text-sm'}>
                            {item.currentStock} {item.unit}
                          </span>
                          <span className="text-[11px] text-[#6e6b4b]">
                            Tối thiểu: {item.minStockLevel} {item.unit}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#e3dacb] rounded-full overflow-hidden mt-1.5">
                          <div
                            className={`h-full ${item.lowStock ? 'bg-rose-600' : 'bg-[#585535]'}`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                        {item.lowStock && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-700 mt-1">
                            <AlertTriangle className="w-3 h-3" /> Dưới định mức tối thiểu!
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        <div className="font-semibold text-[#3b3922] flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5 text-[#585535]" />
                          {item.supplierName || 'Chưa cập nhật NCC'}
                        </div>
                        <div className="text-[#6e6b4b]">
                          Giá vốn: <strong>{formatCurrency(item.unitCost)}</strong> / {item.unit}
                        </div>
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        <div className="text-[#555236]">
                          Nhập gần nhất: <strong>{item.lastImportDate || '--'}</strong>
                        </div>
                        {item.expiryDate ? (
                          <div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                                item.expired
                                  ? 'bg-rose-100 text-rose-800'
                                  : item.expiringSoon
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              HSD: {item.expiryDate}{' '}
                              {item.expired ? '(Đã hết hạn)' : item.expiringSoon ? '(Sắp hết hạn)' : ''}
                            </span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-[#8a8668]">Không giới hạn HSD</div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            onClick={() => openMovementModal(item, 'IMPORT')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                            title="Tạo phiếu nhập kho"
                          >
                            <ArrowDownLeft className="w-3.5 h-3.5" /> Nhập
                          </button>

                          <button
                            onClick={() => openMovementModal(item, 'EXPORT')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                            title="Tạo phiếu xuất kho"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" /> Xuất
                          </button>

                          <button
                            onClick={() => openMovementModal(item, 'ADJUSTMENT')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#efe7da] hover:bg-[#e3d8c3] border border-[#d6ccb9] text-[#3b3922] font-semibold cursor-pointer"
                            title="Điều chỉnh tồn kho kiểm kê có lý do"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" /> Điều chỉnh
                          </button>

                          <button
                            onClick={() => openEditItem(item)}
                            className="p-1.5 rounded-lg bg-[#fcfaf6] hover:bg-[#efe7da] border border-[#dcd2c0] text-[#585535] cursor-pointer"
                            title="Sửa thông tin vật tư"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ==================== TAB 2: LỊCH SỬ GIAO DỊCH KHO ==================== */}
      {activeTab === 'HISTORY' && (
        <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                <th className="py-3 px-4">Mã phiếu & Thời gian</th>
                <th className="py-3 px-4">Loại giao dịch</th>
                <th className="py-3 px-4">Nguyên liệu</th>
                <th className="py-3 px-4">Biến động tồn</th>
                <th className="py-3 px-4">Lý do / Đơn liên quan</th>
                <th className="py-3 px-4">Người thực hiện</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
              {transactions.map((tx) => {
                const meta = TX_TYPE_META[tx.transactionType] || TX_TYPE_META.IMPORT;
                const isPositive = Number(tx.quantityChange) > 0;
                return (
                  <tr key={tx.id} className="hover:bg-[#f8f3eb]">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-[#3b3922]">{tx.transactionCode}</div>
                      <div className="text-[11px] text-[#6e6b4b]">{formatDateTime(tx.createdAt)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#3b3922]">{tx.itemName}</div>
                      <div className="font-mono text-[11px] text-[#6e6b4b]">{tx.itemSku}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className={`font-extrabold text-sm ${isPositive ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {isPositive ? `+${tx.quantityChange}` : tx.quantityChange} {tx.unit}
                      </div>
                      <div className="text-[11px] text-[#6e6b4b]">
                        Tồn: {tx.stockBefore} → <strong>{tx.stockAfter}</strong> {tx.unit}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="text-[#3b3922]">{tx.reason}</div>
                      {tx.referenceOrderCode && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#efe7da] font-mono text-[10.5px] font-bold">
                          Đơn: #{tx.referenceOrderCode}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#3b3922]">{tx.performedByName}</div>
                      <div className="text-[10.5px] text-[#6e6b4b]">{tx.performedByRole}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================== TAB 3: ĐỊNH MỨC NGUYÊN LIỆU MẪU HOA ==================== */}
      {activeTab === 'RECIPE' && (
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e3dacb] pb-4">
            <div className="flex-1 min-w-[260px]">
              <label className="block text-[11px] font-bold uppercase text-[#6e6b4b] mb-1">
                Chọn mẫu hoa cần thiết lập định mức nguyên liệu
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full max-w-md px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.sku || `DF-${p.id}`}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            {recipeSummary && (
              <div className="bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl px-4 py-2.5 text-right">
                <div className="text-[11px] text-[#6e6b4b]">Khả năng cung ứng hiện tại của kho:</div>
                <div className="text-lg font-extrabold text-[#585535]">
                  {recipeSummary.maxBuildableQuantity !== null
                    ? `Đủ nguyên liệu làm tối đa ${recipeSummary.maxBuildableQuantity} sản phẩm`
                    : 'Chưa thiết lập định mức'}
                </div>
              </div>
            )}
          </div>

          {/* Form thêm nguyên liệu vào định mức mẫu hoa */}
          <form onSubmit={handleAddRecipeMaterial} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb] text-xs">
            <select
              required
              value={newRecipeItemId}
              onChange={(e) => setNewRecipeItemId(e.target.value)}
              className="md:col-span-5 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-medium"
            >
              <option value="">-- Chọn nguyên liệu / phụ kiện trong kho --</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} (Tồn: {it.currentStock} {it.unit})
                </option>
              ))}
            </select>

            <input
              required
              type="number"
              step="0.5"
              min="0.1"
              value={newRecipeQty}
              onChange={(e) => setNewRecipeQty(e.target.value)}
              placeholder="Định mức / 1 SP"
              className="md:col-span-2 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-bold"
            />

            <input
              type="text"
              value={newRecipeNote}
              onChange={(e) => setNewRecipeNote(e.target.value)}
              placeholder="Ghi chú (VD: Hoa chính, giấy lót...)"
              className="md:col-span-3 px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
            />

            <button
              type="submit"
              className="md:col-span-2 py-2 rounded-lg bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
            >
              + Thêm vào định mức
            </button>
          </form>

          {/* Bảng định mức hiện tại của mẫu hoa */}
          {recipeSummary && (
            <table className="w-full text-left border-collapse text-xs bg-[#fcfaf6] rounded-xl overflow-hidden border border-[#e3dacb]">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] font-bold text-[#47452a] uppercase">
                  <th className="py-2.5 px-4">Nguyên liệu</th>
                  <th className="py-2.5 px-4">Định mức / 1 mẫu hoa</th>
                  <th className="py-2.5 px-4">Tồn kho hiện có</th>
                  <th className="py-2.5 px-4">Đủ làm tối đa</th>
                  <th className="py-2.5 px-4 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb]">
                {recipeSummary.materials.map((m) => (
                  <tr key={m.itemId}>
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-[#3b3922]">{m.itemName}</div>
                      <div className="text-[11px] text-[#6e6b4b]">{m.note || m.itemSku}</div>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-[#585535]">
                      {m.quantityRequired} {m.unit}
                    </td>
                    <td className="py-2.5 px-4">
                      {m.currentStock} {m.unit}
                    </td>
                    <td className="py-2.5 px-4 font-bold">
                      {m.maxProducibleUnits} sản phẩm
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => handleRemoveRecipeMaterial(m.itemId)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {recipeSummary.materials.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#7a7656]">
                      Mẫu hoa này chưa có định mức nguyên liệu. Hãy thêm hoa tươi & giấy gói ở thanh phía trên.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ==================== MODAL THÊM / SỬA NGUYÊN LIỆU ==================== */}
      {itemModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveItem}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                {itemForm.id ? `Cập nhật nguyên liệu #${itemForm.sku}` : 'Thêm nguyên liệu / vật tư mới'}
              </h2>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb]">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Tên nguyên liệu *</label>
                <input
                  required
                  type="text"
                  value={itemForm.name}
                  onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
                  placeholder="VD: Hoa Tulip Hà Lan Hồng"
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Mã vật tư (SKU) *</label>
                <input
                  required
                  disabled={Boolean(itemForm.id)}
                  type="text"
                  value={itemForm.sku}
                  onChange={(e) => setItemForm({ ...itemForm, sku: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-mono disabled:bg-stone-100"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Nhóm vật tư</label>
                <select
                  value={itemForm.category}
                  onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                >
                  {Object.entries(CATEGORY_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Đơn vị tính *</label>
                <input
                  required
                  type="text"
                  value={itemForm.unit}
                  onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                  placeholder="cành, bó, tờ, cuộn, viên..."
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              {!itemForm.id && (
                <div>
                  <label className="block font-bold text-[#47452a] mb-1">Số lượng tồn đầu kỳ</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={itemForm.initialStock}
                    onChange={(e) => setItemForm({ ...itemForm, initialStock: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-bold"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Mức tồn tối thiểu (Cảnh báo) *</label>
                <input
                  required
                  type="number"
                  step="0.5"
                  min="0"
                  value={itemForm.minStockLevel}
                  onChange={(e) => setItemForm({ ...itemForm, minStockLevel: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Đơn giá nhập (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  value={itemForm.unitCost}
                  onChange={(e) => setItemForm({ ...itemForm, unitCost: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Nhà cung cấp</label>
                <input
                  type="text"
                  value={itemForm.supplierName}
                  onChange={(e) => setItemForm({ ...itemForm, supplierName: e.target.value })}
                  placeholder="Đà Lạt Hasfarm, Chợ hoa..."
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Ngày nhập</label>
                <input
                  type="date"
                  value={itemForm.lastImportDate}
                  onChange={(e) => setItemForm({ ...itemForm, lastImportDate: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Hạn sử dụng (nếu có)</label>
                <input
                  type="date"
                  value={itemForm.expiryDate}
                  onChange={(e) => setItemForm({ ...itemForm, expiryDate: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingItem}
                className="px-5 py-2 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
              >
                {savingItem ? 'Đang lưu...' : 'Lưu nguyên liệu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL TẠO PHIẾU NHẬP / XUẤT / ĐIỀU CHỈNH KHO ==================== */}
      {moveModal.open && moveModal.item && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSubmitMovement}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <div>
                <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                  {moveModal.transactionType === 'IMPORT'
                    ? 'Tạo Phiếu Nhập Kho (+)'
                    : moveModal.transactionType === 'EXPORT'
                    ? 'Tạo Phiếu Xuất Kho (-)'
                    : 'Điều Chỉnh Tồn Kho Kiểm Kê'}
                </h2>
                <p className="text-[#6e6b4b]">
                  {moveModal.item.name} • Tồn hiện tại:{' '}
                  <strong>
                    {moveModal.item.currentStock} {moveModal.item.unit}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoveModal({ ...moveModal, open: false })}
                className="p-1.5 rounded-lg bg-[#efe7da] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb]">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">
                  {moveModal.transactionType === 'ADJUSTMENT'
                    ? `Số lượng tồn THỰC TẾ sau kiểm kê (${moveModal.item.unit}) *`
                    : `Số lượng ${moveModal.transactionType === 'IMPORT' ? 'nhập thêm' : 'xuất kho'} (${moveModal.item.unit}) *`}
                </label>
                <input
                  required
                  type="number"
                  step="0.5"
                  min={moveModal.transactionType === 'ADJUSTMENT' ? '0' : '0.1'}
                  value={moveModal.quantity}
                  onChange={(e) => setMoveModal({ ...moveModal, quantity: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg text-sm font-bold"
                />
              </div>

              {moveModal.transactionType === 'IMPORT' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-[#47452a] mb-1">Đơn giá nhập (VNĐ)</label>
                    <input
                      type="number"
                      min="0"
                      value={moveModal.unitCost}
                      onChange={(e) => setMoveModal({ ...moveModal, unitCost: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#47452a] mb-1">Hạn sử dụng lô mới</label>
                    <input
                      type="date"
                      value={moveModal.expiryDate}
                      onChange={(e) => setMoveModal({ ...moveModal, expiryDate: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                    />
                  </div>
                </div>
              )}

              {moveModal.transactionType === 'EXPORT' && (
                <div>
                  <label className="block font-bold text-[#47452a] mb-1">Mã đơn hàng liên quan (nếu có)</label>
                  <input
                    type="text"
                    value={moveModal.referenceOrderCode}
                    onChange={(e) => setMoveModal({ ...moveModal, referenceOrderCode: e.target.value })}
                    placeholder="VD: FC1007"
                    className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-[#47452a] mb-1">
                  Lý do / Ghi chú phiếu kho (Bắt buộc lưu lịch sử) *
                </label>
                <textarea
                  required
                  rows={2}
                  value={moveModal.reason}
                  onChange={(e) => setMoveModal({ ...moveModal, reason: e.target.value })}
                  placeholder="VD: Kiểm kê cuối ngày, hủy 5 cành hoa héo dập..."
                  className="w-full p-2.5 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoveModal({ ...moveModal, open: false })}
                className="px-4 py-2 rounded-xl bg-[#efe7da] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingMove}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#585535] text-white font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {savingMove ? 'Đang ghi nhận...' : 'Xác nhận phiếu kho'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL KIỂM TRA TỒN KHO THEO ĐƠN HÀNG ==================== */}
      {orderCheckModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                Kiểm tra khả năng đáp ứng nguyên liệu cho đơn hàng
              </h2>
              <button
                onClick={() => setOrderCheckModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Chọn đơn hàng cần đối chiếu kho</label>
              <select
                value={checkOrderId}
                onChange={(e) => handleRunOrderCheck(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
              >
                {liveOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    #{o.orderCode} • {o.receiverName} ({o.status})
                  </option>
                ))}
              </select>
            </div>

            {orderCheckResult && (
              <div className="space-y-3">
                <div
                  className={`p-3 rounded-xl border font-bold ${
                    orderCheckResult.sufficient
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {orderCheckResult.requirements.length === 0
                    ? 'Các mẫu hoa trong đơn này chưa được gắn định mức nguyên liệu.'
                    : orderCheckResult.sufficient
                    ? '✅ Kho đủ toàn bộ hoa tươi & phụ kiện để xác nhận đơn hàng này!'
                    : '⚠️ Kho KHÔNG ĐỦ nguyên liệu! Hạn chế xác nhận để tránh bán vượt khả năng cung ứng.'}
                </div>

                {orderCheckResult.requirements.length > 0 && (
                  <table className="w-full border border-[#dcd2c0] bg-[#fcfaf6] rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-left">
                        <th className="py-2 px-3">Nguyên liệu</th>
                        <th className="py-2 px-3">Cần dùng</th>
                        <th className="py-2 px-3">Tồn kho</th>
                        <th className="py-2 px-3">Kết quả</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e3dacb]">
                      {orderCheckResult.requirements.map((r) => (
                        <tr key={r.itemId}>
                          <td className="py-2 px-3 font-semibold">{r.itemName}</td>
                          <td className="py-2 px-3">
                            {r.requiredTotal} {r.unit}
                          </td>
                          <td className="py-2 px-3">
                            {r.availableStock} {r.unit}
                          </td>
                          <td className="py-2 px-3 font-bold">
                            {r.enough ? (
                              <span className="text-emerald-700">Đủ</span>
                            ) : (
                              <span className="text-rose-700">
                                Thiếu {r.shortage} {r.unit}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {orderCheckResult.sufficient && orderCheckResult.requirements.length > 0 && (
                  <div className="flex justify-end">
                    <button
                      onClick={handleDeductOrderStock}
                      className="px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
                    >
                      Xuất kho theo định mức cho đơn #{orderCheckResult.orderCode}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}