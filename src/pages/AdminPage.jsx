import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  PlusCircle,
  Upload,
  Clock,
  Printer,
  ArrowRight,
  RefreshCw,
  Camera,
  Store,
  AlertTriangle,
  X,
  Volume2,
  VolumeX,
  CheckCircle2,
  Zap,
  BadgeDollarSign,
  LogOut,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

const COLUMNS = [
  { key: 'PENDING', title: '1. Đơn mới chờ nhận', color: 'border-amber-400 bg-amber-50/40' },
  { key: 'PREPARING', title: '2. Thợ đang cắm hoa', color: 'border-blue-400 bg-blue-50/40' },
  { key: 'WAITING_APPROVAL', title: '3. Chờ khách duyệt ảnh', color: 'border-purple-400 bg-purple-50/40' },
  { key: 'DELIVERING', title: '4. Shipper đang giao', color: 'border-rose-400 bg-rose-50/40' },
  { key: 'COMPLETED', title: '5. Hoàn tất', color: 'border-emerald-400 bg-emerald-50/40' },
];

const playNewOrderSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18);
      gain.gain.setValueAtTime(0.25, ctx.currentTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.18);
      osc.stop(ctx.currentTime + idx * 0.18 + 0.45);
    });
  } catch {
    // Bỏ qua nếu trình duyệt chặn autoplay audio
  }
};

const toSlug = (str) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

export default function AdminPage() {
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState('ORDERS');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  const [now, setNow] = useState(Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [draggedOrderId, setDraggedOrderId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);
  const knownOrderIdsRef = useRef(null);

  const [printOrder, setPrintOrder] = useState(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stock, setStock] = useState(20);
  const [deliverySla, setDeliverySla] = useState('FAST_90M');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [selectedCatIds, setSelectedCatIds] = useState([]);
  const [uploadingImg, setUploadingImg] = useState(false);

  const fetchAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [ordRes, prodRes, catRes] = await Promise.all([
        axiosClient.get('/admin/orders'),
        axiosClient.get('/public/products'),
        axiosClient.get('/public/categories'),
      ]);

      const fetchedOrders = Array.isArray(ordRes.data) ? ordRes.data : [];

      if (knownOrderIdsRef.current !== null) {
        const hasNewOrder = fetchedOrders.some((o) => !knownOrderIdsRef.current.has(o.id));
        if (hasNewOrder && soundEnabled) {
          playNewOrderSound();
        }
      }
      knownOrderIdsRef.current = new Set(fetchedOrders.map((o) => o.id));

      setOrders(fetchedOrders);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    const pollInterval = setInterval(() => fetchAllData(true), 5000);
    return () => clearInterval(pollInterval);
  }, [soundEnabled]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleStatusChange = async (orderId, nextStatus) => {
    await axiosClient.put(`/admin/orders/${orderId}/status`, null, {
      params: { status: nextStatus },
    });
    fetchAllData(true);
  };

  const handleDropOnColumn = async (targetStatus) => {
    setDragOverCol(null);
    if (!draggedOrderId) return;
    const draggedOrder = orders.find((o) => o.id === draggedOrderId);
    if (draggedOrder && draggedOrder.status !== targetStatus) {
      setOrders((prev) =>
        prev.map((o) => (o.id === draggedOrderId ? { ...o, status: targetStatus } : o))
      );
      await handleStatusChange(draggedOrderId, targetStatus);
    }
    setDraggedOrderId(null);
  };

  const handleSimulateWebhook = async (order) => {
    await axiosClient.post('/webhooks/payment', {
      content: `KHACH CHUYEN KHOAN ${order.orderCode}`,
      transferAmount: order.finalAmount,
    });
    if (soundEnabled) playNewOrderSound();
    fetchAllData(true);
  };

  const handleFloristUpload = async (orderId, file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);

    try {
      const uploadRes = await axiosClient.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await axiosClient.post(`/admin/orders/${orderId}/preview`, {
        photoUrl: uploadRes.data.url,
      });
      fetchAllData(true);
    } catch {
      alert('Lỗi khi upload ảnh hoa!');
    }
  };

  const handleProductImageUpload = async (file) => {
    if (!file) return;
    setUploadingImg(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await axiosClient.post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setThumbnailUrl(res.data.url);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    const payload = {
      name,
      slug: `${toSlug(name)}-${Date.now().toString().slice(-4)}`,
      price: Number(price),
      salePrice: salePrice ? Number(salePrice) : null,
      stock: Number(stock),
      deliverySla,
      description,
      thumbnailUrl:
        thumbnailUrl || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600',
      isActive: true,
      categories: selectedCatIds.map((id) => ({ id })),
    };

    await axiosClient.post('/admin/products', payload);
    setName('');
    setPrice('');
    setSalePrice('');
    setDescription('');
    setThumbnailUrl('');
    setSelectedCatIds([]);
    alert('Đã thêm mẫu hoa mới lên cửa hàng!');
    fetchAllData();
  };

  const toggleCategory = (id) => {
    setSelectedCatIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getSlaInfo = (deliveryTimeStr, status) => {
    if (status === 'COMPLETED' || status === 'CANCELLED') {
      return {
        cardBorder: 'border border-gray-200 bg-gray-50',
        badge: <span className="text-[11px] font-medium bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded">Đã xong</span>,
      };
    }

    const diffMs = new Date(deliveryTimeStr).getTime() - now;
    const totalSecs = Math.floor(Math.abs(diffMs) / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const padSecs = String(secs).padStart(2, '0');

    if (diffMs < 0) {
      return {
        cardBorder: 'border-2 border-red-600 bg-red-50/50 shadow-sm',
        badge: (
          <span className="text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded flex items-center gap-1 animate-pulse">
            <AlertTriangle className="w-3 h-3" /> Trễ {mins}p:{padSecs}s
          </span>
        ),
      };
    }

    if (mins <= 15) {
      return {
        cardBorder: 'border-2 border-red-500 bg-red-50/40 shadow-sm',
        badge: (
          <span className="text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded flex items-center gap-1">
            <Clock className="w-3 h-3" /> Gấp {mins}p:{padSecs}s
          </span>
        ),
      };
    }

    if (mins <= 45) {
      return {
        cardBorder: 'border-2 border-amber-400 bg-amber-50/40 shadow-xs',
        badge: (
          <span className="text-[11px] font-bold bg-amber-500 text-white px-2 py-0.5 rounded flex items-center gap-1">
            <Clock className="w-3 h-3" /> Còn {mins}p:{padSecs}s
          </span>
        ),
      };
    }

    if (mins <= 90) {
      return {
        cardBorder: 'border-l-4 border-l-orange-500 border-y border-r border-gray-200 bg-white',
        badge: (
          <span className="text-[11px] font-semibold bg-orange-100 text-orange-700 px-2 py-0.5 rounded flex items-center gap-1">
            <Zap className="w-3 h-3" /> 90p • Còn {mins}p
          </span>
        ),
      };
    }

    return {
      cardBorder: 'border border-gray-200 bg-gray-50',
      badge: (
        <span className="text-[11px] font-medium bg-gray-200 text-gray-700 px-2 py-0.5 rounded">
          Hẹn {new Date(deliveryTimeStr).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
        </span>
      ),
    };
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800">
      <div className="bg-gray-900 text-white px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow">
        <div className="flex items-center gap-6">
          <span className="font-extrabold text-lg tracking-wide text-rose-400">
            FLOWER<span className="text-white">ADMIN</span>
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('ORDERS')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'ORDERS' ? 'bg-rose-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Package className="w-4 h-4" /> Live Order Board ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('PRODUCTS')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'PRODUCTS' ? 'bg-rose-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <PlusCircle className="w-4 h-4" /> Quản lý Mẫu Hoa ({products.length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-300 hidden md:inline">
            {user?.fullName} <strong className="text-rose-400">({user?.role})</strong>
          </span>

          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playNewOrderSound();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
              soundEnabled ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-300'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {soundEnabled ? 'Chuông báo: BẬT' : 'Chuông báo: TẮT'}
          </button>

          <button
            onClick={() => fetchAllData()}
            className="bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Đồng bộ
          </button>

          <Link
            to="/"
            className="bg-white text-gray-900 hover:bg-gray-100 px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <Store className="w-3.5 h-3.5 text-rose-600" /> Cửa hàng
          </Link>

          <button
            onClick={logout}
            className="bg-red-600/80 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Đăng xuất
          </button>
        </div>
      </div>

      {activeTab === 'ORDERS' && (
        <div className="p-5 overflow-x-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 min-w-[1250px]">
            {COLUMNS.map((col) => {
              const colOrders = orders
                .filter((o) => o.status === col.key)
                .sort((a, b) => new Date(a.deliveryTime) - new Date(b.deliveryTime));

              return (
                <div
                  key={col.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverCol(col.key);
                  }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={() => handleDropOnColumn(col.key)}
                  className={`rounded-2xl border-t-4 ${col.color} bg-white p-3.5 shadow-xs flex flex-col gap-3 min-h-[76vh] transition ${
                    dragOverCol === col.key ? 'ring-2 ring-rose-500 bg-rose-50/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between border-b pb-2">
                    <h3 className="font-bold text-sm text-gray-800">{col.title}</h3>
                    <span className="bg-gray-200 text-gray-700 text-xs font-bold px-2 py-0.5 rounded-full">
                      {colOrders.length}
                    </span>
                  </div>

                  {colOrders.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center border-2 border-dashed border-gray-200 rounded-xl text-xs text-gray-400">
                      Kéo thẻ đơn vào đây
                    </div>
                  ) : (
                    colOrders.map((order) => {
                      const sla = getSlaInfo(order.deliveryTime, col.key);
                      const isPaid = order.paymentStatus === 'PAID';

                      return (
                        <div
                          key={order.id}
                          draggable
                          onDragStart={() => setDraggedOrderId(order.id)}
                          onDragEnd={() => {
                            setDraggedOrderId(null);
                            setDragOverCol(null);
                          }}
                          className={`rounded-xl p-3 space-y-2.5 cursor-grab active:cursor-grabbing transition ${sla.cardBorder}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-extrabold text-sm text-rose-600">{order.orderCode}</span>
                            {sla.badge}
                          </div>

                          <div className="flex items-center justify-between gap-1">
                            {isPaid ? (
                              <span className="text-[11px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Đã thanh toán ({order.paymentMethod})
                              </span>
                            ) : order.paymentMethod === 'VIETQR' ? (
                              <div className="flex items-center justify-between w-full">
                                <span className="text-[11px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                                  Chờ CK VietQR
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleSimulateWebhook(order)}
                                  className="text-[10px] bg-gray-800 hover:bg-black text-white px-2 py-0.5 rounded flex items-center gap-0.5 cursor-pointer"
                                >
                                  <BadgeDollarSign className="w-3 h-3 text-emerald-400" /> Test tiền về
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] font-medium bg-gray-200 text-gray-700 px-2 py-0.5 rounded-md">
                                Thu hộ COD
                              </span>
                            )}
                          </div>

                          <div className="text-xs space-y-1 text-gray-600">
                            <p>
                              <strong>Nhận:</strong> {order.receiverName} ({order.receiverPhone})
                            </p>
                            <p className="line-clamp-2">
                              <strong>Đ/c:</strong> {order.shippingAddress}
                            </p>
                            <p className="font-bold text-gray-900">
                              Tổng thu: {order.finalAmount.toLocaleString('vi-VN')}đ
                            </p>
                          </div>

                          <div className="bg-white/90 p-2 rounded-lg border text-[11px] space-y-1">
                            {order.items?.map((item) => (
                              <div key={item.id} className="flex justify-between">
                                <span className="font-medium">
                                  {item.product?.name} ({item.variantName})
                                </span>
                                <span className="font-bold">x{item.quantity}</span>
                              </div>
                            ))}
                          </div>

                          {order.previews?.length > 0 && (
                            <img
                              src={order.previews[order.previews.length - 1].photoUrl}
                              alt="Preview"
                              className="w-full h-28 object-cover rounded-lg border"
                            />
                          )}

                          <div className="pt-1 flex flex-col gap-1.5">
                            {col.key === 'PENDING' && (
                              <button
                                onClick={() => handleStatusChange(order.id, 'PREPARING')}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                              >
                                Nhận cắm hoa <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {col.key === 'PREPARING' && (
                              <label className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold py-2 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer">
                                <Camera className="w-3.5 h-3.5" /> Up ảnh gửi khách duyệt
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => handleFloristUpload(order.id, e.target.files[0])}
                                />
                              </label>
                            )}

                            {col.key === 'WAITING_APPROVAL' && (
                              <button
                                onClick={() => handleStatusChange(order.id, 'DELIVERING')}
                                className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                              >
                                Giao ngay <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {col.key === 'DELIVERING' && (
                              <button
                                onClick={() => handleStatusChange(order.id, 'COMPLETED')}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 rounded-lg cursor-pointer"
                              >
                                Xác nhận Đã Giao Xong
                              </button>
                            )}

                            <button
                              onClick={() => setPrintOrder(order)}
                              className="w-full bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 text-xs font-medium py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" /> In phiếu giao & Thiệp
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'PRODUCTS' && (
        <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateProduct}
            className="bg-white p-6 rounded-2xl shadow-xs border space-y-4 h-fit"
          >
            <h2 className="font-bold text-lg text-gray-800">Đăng Mẫu Hoa Mới</h2>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Tên mẫu hoa *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Nắng Ban Mai - Bó Hướng Dương"
                className="w-full border rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Giá gốc (VNĐ) *</label>
                <input
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="550000"
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Giá giảm (nếu có)</label>
                <input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="490000"
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Hình ảnh mẫu hoa</label>
              <div className="flex gap-2">
                <input
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="Dán link ảnh hoặc tải file lên..."
                  className="flex-1 border rounded-xl px-3 py-2 text-xs"
                />
                <label className="bg-gray-800 text-white px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> {uploadingImg ? 'Đang tải...' : 'Chọn ảnh'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleProductImageUpload(e.target.files[0])}
                  />
                </label>
              </div>
              {thumbnailUrl && (
                <img src={thumbnailUrl} alt="Preview" className="mt-2 h-28 w-28 object-cover rounded-xl border" />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Gán danh mục (Dịp / Kiểu / Hoa)</label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 border rounded-xl">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`text-xs px-2.5 py-1 rounded-full cursor-pointer border ${
                      selectedCatIds.includes(cat.id)
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-gray-50 text-gray-600'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Mô tả ngắn</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Gồm 15 bông hồng đỏ, lá bạc, tặng kèm thiệp..."
                className="w-full border rounded-xl p-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl font-bold text-sm cursor-pointer"
            >
              + Lưu & Đăng Bán Ngay
            </button>
          </form>

          <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-xs border space-y-4">
            <h2 className="font-bold text-lg text-gray-800">Danh sách Sản phẩm trên kệ</h2>
            <div className="divide-y">
              {products.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img src={p.thumbnailUrl} alt={p.name} className="w-14 h-14 object-cover rounded-lg border" />
                    <div>
                      <h4 className="font-bold text-sm text-gray-800">{p.name}</h4>
                      <p className="text-xs text-rose-600 font-semibold">
                        {(p.salePrice || p.price).toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                  </div>
                  <span className="text-xs bg-emerald-50 text-emerald-700 font-semibold px-2.5 py-1 rounded-full">
                    Đang hiển thị
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {printOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-extrabold text-lg">PHIẾU GIAO ĐIỆN HOA ({printOrder.orderCode})</h3>
              <button onClick={() => setPrintOrder(null)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm space-y-2 border p-4 rounded-xl bg-gray-50">
              <p>
                <strong>Người gửi:</strong>{' '}
                {printOrder.isAnonymous
                  ? 'GỬI TẶNG ẨN DANH (Không tiết lộ)'
                  : `${printOrder.senderName} - ${printOrder.senderPhone}`}
              </p>
              <p>
                <strong>Người nhận:</strong> {printOrder.receiverName} - {printOrder.receiverPhone}
              </p>
              <p>
                <strong>Địa chỉ giao:</strong> {printOrder.shippingAddress}
              </p>
              <p>
                <strong>Giờ hẹn giao:</strong> {new Date(printOrder.deliveryTime).toLocaleString('vi-VN')}
              </p>
              <hr />
              <p>
                <strong>Nội dung thiệp:</strong> {printOrder.cardMessage || '(Trống)'}
              </p>
              {printOrder.bannerMessage && (
                <p>
                  <strong>Băng rôn:</strong> {printOrder.bannerMessage}
                </p>
              )}
              <hr />
              <p className="font-bold text-rose-600">
                Thu hộ (COD):{' '}
                {printOrder.paymentMethod === 'COD'
                  ? `${printOrder.finalAmount.toLocaleString('vi-VN')}đ`
                  : '0đ (Đã thanh toán QR)'}
              </p>
            </div>
            <button
              onClick={() => window.print()}
              className="w-full bg-gray-900 text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> In phiếu ngay (A5/A6)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}