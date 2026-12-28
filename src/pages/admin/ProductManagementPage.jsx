import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Plus,
  Search,
  Edit3,
  UploadCloud,
  ArrowUp,
  ArrowDown,
  Trash2,
  Tag,
  Clock,
  Layers,
  Globe,
  RefreshCw,
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

const BACKEND_ORIGIN = 'http://localhost:8081';

const resolveImageUrl = (url) => {
  if (!url) return 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600';
  if (url.startsWith('http')) return url;
  return `${BACKEND_ORIGIN}${url}`;
};

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

const toSeoSlug = (str) =>
  (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const STATUS_CONFIG = {
  FAST_90M: { label: '⚡ Giao nhanh 90p', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  PRE_ORDER_3H: { label: '🕒 Cần đặt trước', badge: 'bg-sky-100 text-sky-800 border-sky-200' },
  OUT_OF_MATERIAL: { label: '⚠️ Tạm hết nguyên liệu', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  HIDDEN: { label: '👁️‍🗨️ Đang ẩn', badge: 'bg-stone-200 text-stone-700 border-stone-300' },
  DISCONTINUED: { label: '⛔ Ngừng kinh doanh', badge: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const ATTR_GROUP_LABELS = {
  OCCASION: 'Dịp tặng',
  STYLE: 'Kiểu dáng',
  FLOWER_TYPE: 'Loài hoa',
  COLOR_TONE: 'Tone màu',
};

const EMPTY_FORM = {
  id: null,
  sku: '',
  name: '',
  slug: '',
  categoryId: '',
  price: 500000,
  salePrice: '',
  stock: 20,
  description: '',
  occasion: '',
  style: '',
  flowerType: '',
  colorTone: '',
  availabilityStatus: 'FAST_90M',
  prepTimeMinutes: 45,
  dailyCapacity: 20,
  images: [],
  variants: [
    { variantName: 'Tiêu chuẩn', skuSuffix: '-STD', price: 500000, salePrice: '', stock: 15 },
  ],
};

export default function ProductManagementPage() {
  const [activeTab, setActiveTab] = useState('PRODUCTS'); // 'PRODUCTS' | 'TAXONOMY'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Bộ lọc danh sách
  const [keyword, setKeyword] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Modal Thêm / Sửa sản phẩm
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [autoSlug, setAutoSlug] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Form thêm danh mục & thuộc tính
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newAttrType, setNewAttrType] = useState('OCCASION');
  const [newAttrVal, setNewAttrVal] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (keyword.trim()) params.keyword = keyword.trim();
      if (filterCategory) params.categoryId = filterCategory;
      if (filterStatus !== 'ALL') params.status = filterStatus;

      const [prodRes, catRes, attrRes] = await Promise.all([
        axiosClient.get('/admin/product-management', { params }),
        axiosClient.get('/admin/product-management/categories'),
        axiosClient.get('/admin/product-management/attributes'),
      ]);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
      setAttributes(Array.isArray(attrRes.data) ? attrRes.data : []);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Không thể tải dữ liệu sản phẩm từ máy chủ.'
      );
    } finally {
      setLoading(false);
    }
  }, [keyword, filterCategory, filterStatus]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openCreateModal = () => {
    const nextCode = `DF-${String(products.length + 101).padStart(4, '0')}`;
    setForm({ ...EMPTY_FORM, sku: nextCode });
    setAutoSlug(true);
    setModalOpen(true);
  };

  const openEditModal = (prod) => {
    setForm({
      id: prod.id,
      sku: prod.sku || '',
      name: prod.name || '',
      slug: prod.slug || '',
      categoryId: prod.categoryId || '',
      price: prod.price ?? 0,
      salePrice: prod.salePrice ?? '',
      stock: prod.stock ?? 20,
      description: prod.description || '',
      occasion: prod.occasion || '',
      style: prod.style || '',
      flowerType: prod.flowerType || '',
      colorTone: prod.colorTone || '',
      availabilityStatus: prod.availabilityStatus || 'FAST_90M',
      prepTimeMinutes: prod.prepTimeMinutes ?? 45,
      dailyCapacity: prod.dailyCapacity ?? 20,
      images: Array.isArray(prod.images) ? prod.images : [],
      variants: Array.isArray(prod.variants) && prod.variants.length > 0 ? prod.variants : [],
    });
    setAutoSlug(false);
    setModalOpen(true);
  };

  const handleUploadAlbumFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploadingImg(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await axiosClient.post('/admin/product-management/upload-image', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data?.imageUrl) {
          uploaded.push({ imageUrl: res.data.imageUrl });
        }
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploaded],
      }));
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi tải ảnh lên (chỉ nhận JPG/PNG/WEBP dưới 10MB).');
    } finally {
      setUploadingImg(false);
    }
  };

  const moveImage = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= form.images.length) return;
    const copy = [...form.images];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setForm({ ...form, images: copy });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        price: Number(form.price),
        salePrice: form.salePrice !== '' && form.salePrice !== null ? Number(form.salePrice) : null,
        stock: Number(form.stock),
        prepTimeMinutes: Number(form.prepTimeMinutes),
        dailyCapacity: Number(form.dailyCapacity),
        variants: form.variants.map((v) => ({
          ...v,
          price: Number(v.price || form.price),
          salePrice: v.salePrice !== '' && v.salePrice !== null ? Number(v.salePrice) : null,
          stock: Number(v.stock || 10),
        })),
      };

      if (form.id) {
        await axiosClient.put(`/admin/product-management/${form.id}`, payload);
      } else {
        await axiosClient.post('/admin/product-management', payload);
      }
      setModalOpen(false);
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể lưu sản phẩm. Kiểm tra quyền Admin hoặc trùng SKU/Slug.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (productId, newStatus) => {
    try {
      await axiosClient.patch(`/admin/product-management/${productId}/status`, {
        availabilityStatus: newStatus,
      });
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Chỉ tài khoản Quản lý (ADMIN) mới được đổi trạng thái.');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await axiosClient.post('/admin/product-management/categories', {
        name: newCatName.trim(),
        description: newCatDesc.trim(),
      });
      setNewCatName('');
      setNewCatDesc('');
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể thêm danh mục.');
    }
  };

  const handleAddAttribute = async (e) => {
    e.preventDefault();
    if (!newAttrVal.trim()) return;
    try {
      await axiosClient.post('/admin/product-management/attributes', {
        attrType: newAttrType,
        attrValue: newAttrVal.trim(),
      });
      setNewAttrVal('');
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Thuộc tính đã tồn tại hoặc lỗi quyền hạn.');
    }
  };

  const handleDeleteAttribute = async (attrId) => {
    try {
      await axiosClient.delete(`/admin/product-management/attributes/${attrId}`);
      await fetchAll();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể xóa thuộc tính.');
    }
  };

  const getAttrsByType = (type) => attributes.filter((a) => a.attrType === type);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Product Management – Quản lý mẫu hoa & danh mục
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Quản lý giá theo kích thước, album ảnh, SEO slug, thuộc tính tìm kiếm và năng lực nhận đơn
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold">
            <button
              onClick={() => setActiveTab('PRODUCTS')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                activeTab === 'PRODUCTS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              Danh sách sản phẩm ({products.length})
            </button>
            <button
              onClick={() => setActiveTab('TAXONOMY')}
              className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                activeTab === 'TAXONOMY' ? 'bg-[#585535] text-white' : 'text-[#555236]'
              }`}
            >
              Danh mục & Thuộc tính
            </button>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Thêm mẫu hoa mới
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ==================== TAB 1: DANH SÁCH SẢN PHẨM ==================== */}
      {activeTab === 'PRODUCTS' ? (
        <>
          {/* Thanh tìm kiếm & lọc */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo tên mẫu hoa, mã SKU (DF-0001), loài hoa..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922] focus:outline-none focus:border-[#585535]"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
              >
                <option value="ALL">Tất cả trạng thái</option>
                {Object.entries(STATUS_CONFIG).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>

              <button
                onClick={fetchAll}
                className="p-2 rounded-xl bg-[#fcfaf6] border border-[#dcd2c0] text-[#585535] hover:bg-[#efe7da] cursor-pointer"
                title="Làm mới"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Bảng danh sách mẫu hoa */}
          <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                  <th className="py-3 px-4">Sản phẩm & SKU</th>
                  <th className="py-3 px-4">Danh mục & Thuộc tính</th>
                  <th className="py-3 px-4">Giá bán & Size</th>
                  <th className="py-3 px-4">Năng lực & SLA</th>
                  <th className="py-3 px-4">Trạng thái kinh doanh</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
                {products.map((p) => {
                  const statusMeta = STATUS_CONFIG[p.availabilityStatus] || STATUS_CONFIG.FAST_90M;
                  return (
                    <tr key={p.id} className="hover:bg-[#f8f3eb]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(p.thumbnailUrl)}
                            alt={p.name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#e3dacb] shrink-0"
                          />
                          <div>
                            <div className="font-bold text-sm text-[#3b3922]">{p.name}</div>
                            <div className="text-[11px] text-[#6e6b4b] font-mono">
                              SKU: <strong>{p.sku || `DF-${p.id}`}</strong> • /{p.slug}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        <div className="font-semibold text-[#585535]">{p.categoryName}</div>
                        <div className="flex flex-wrap gap-1">
                          {p.occasion && (
                            <span className="px-2 py-0.5 rounded bg-[#efe7da] text-[#47452a] text-[10.5px]">
                              {p.occasion}
                            </span>
                          )}
                          {p.style && (
                            <span className="px-2 py-0.5 rounded bg-[#efe7da] text-[#47452a] text-[10.5px]">
                              {p.style}
                            </span>
                          )}
                          {p.colorTone && (
                            <span className="px-2 py-0.5 rounded bg-[#efe7da] text-[#47452a] text-[10.5px]">
                              {p.colorTone}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 space-y-1">
                        {p.salePrice ? (
                          <div>
                            <span className="font-bold text-sm text-[#585535]">
                              {formatCurrency(p.salePrice)}
                            </span>
                            <span className="line-through text-[#8a8668] ml-1.5">
                              {formatCurrency(p.price)}
                            </span>
                          </div>
                        ) : (
                          <div className="font-bold text-sm text-[#3b3922]">
                            {formatCurrency(p.price)}
                          </div>
                        )}
                        <div className="text-[11px] text-[#6e6b4b]">
                          {p.variants?.length > 0
                            ? `${p.variants.length} phiên bản size`
                            : '1 kích thước chuẩn'}
                        </div>
                      </td>

                      <td className="py-3 px-4 space-y-1 text-[#47452a]">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#585535]" />
                          Chuẩn bị: <strong>{p.prepTimeMinutes || 45}p</strong>
                        </div>
                        <div>
                          Nhận tối đa: <strong>{p.dailyCapacity || 20}</strong> đơn/ngày
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <select
                          value={p.availabilityStatus || 'FAST_90M'}
                          onChange={(e) => handleQuickStatusChange(p.id, e.target.value)}
                          className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${statusMeta.badge}`}
                        >
                          {Object.entries(STATUS_CONFIG).map(([key, meta]) => (
                            <option key={key} value={key} className="bg-white text-[#3b3922]">
                              {meta.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openEditModal(p)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#efe7da] hover:bg-[#e3d8c3] border border-[#d6ccb9] text-[#3b3922] font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Chỉnh sửa
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {products.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#7a7656]">
                      Không tìm thấy mẫu hoa nào phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* ==================== TAB 2: QUẢN LÝ DANH MỤC & THUỘC TÍNH ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cột trái: Danh mục */}
          <div className="lg:col-span-5 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4">
            <h2 className="font-serif-editorial text-xl font-bold text-[#47452a]">
              Danh mục sản phẩm
            </h2>

            <form onSubmit={handleCreateCategory} className="space-y-2.5 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb]">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Tên danh mục mới (VD: Hoa Cưới Cầm Tay)..."
                className="w-full px-3 py-2 text-xs bg-white border border-[#dcd2c0] rounded-lg"
              />
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Mô tả ngắn danh mục..."
                className="w-full px-3 py-2 text-xs bg-white border border-[#dcd2c0] rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-[#585535] text-white text-xs font-bold hover:bg-[#464429] cursor-pointer"
              >
                + Thêm danh mục
              </button>
            </form>

            <div className="space-y-2">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-[#3b3922]">{c.name}</div>
                    <div className="text-[11px] text-[#6e6b4b] font-mono">/{c.slug}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[10.5px]">
                    Hoạt động
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Cột phải: Thuộc tính tìm kiếm */}
          <div className="lg:col-span-7 bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4">
            <h2 className="font-serif-editorial text-xl font-bold text-[#47452a]">
              Thuộc tính tìm kiếm & Bộ lọc cửa hàng
            </h2>

            <form onSubmit={handleAddAttribute} className="flex flex-wrap gap-2 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb]">
              <select
                value={newAttrType}
                onChange={(e) => setNewAttrType(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-white border border-[#dcd2c0] rounded-lg"
              >
                {Object.entries(ATTR_GROUP_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newAttrVal}
                onChange={(e) => setNewAttrVal(e.target.value)}
                placeholder="Nhập giá trị thuộc tính mới..."
                className="flex-1 min-w-[180px] px-3 py-2 text-xs bg-white border border-[#dcd2c0] rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#585535] text-white text-xs font-bold hover:bg-[#464429] cursor-pointer"
              >
                + Thêm
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.entries(ATTR_GROUP_LABELS).map(([typeKey, label]) => (
                <div key={typeKey} className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3.5 space-y-2">
                  <div className="text-xs font-bold uppercase text-[#585535] flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" /> {label}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {getAttrsByType(typeKey).map((attr) => (
                      <span
                        key={attr.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#efe7da] text-[#3b3922] text-[11px] font-medium"
                      >
                        {attr.attrValue}
                        <button
                          onClick={() => handleDeleteAttribute(attr.id)}
                          className="text-[#8a8668] hover:text-rose-600 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL THÊM / SỬA SẢN PHẨM ==================== */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveProduct}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <div>
                <h2 className="font-serif-editorial text-2xl font-bold text-[#3b3922]">
                  {form.id ? `Chỉnh sửa mẫu hoa #${form.sku}` : 'Thêm mẫu hoa mới'}
                </h2>
                <p className="text-xs text-[#6e6b4b]">
                  SKU và URL SEO (Slug) được kiểm tra duy nhất tự động tại Backend
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Khối 1: Thông tin cơ bản, SKU, Slug SEO & Danh mục */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb] text-xs">
              <div className="md:col-span-6">
                <label className="block font-bold text-[#47452a] mb-1">Tên mẫu hoa *</label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name: val,
                      slug: autoSlug ? toSeoSlug(val) : prev.slug,
                    }));
                  }}
                  placeholder="VD: Say Đắm - Bó Hồng Đỏ Ecuador"
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block font-bold text-[#47452a] mb-1">Mã SKU (Duy nhất) *</label>
                <input
                  required
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                  placeholder="DF-0010"
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-mono"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block font-bold text-[#47452a] mb-1">Danh mục</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                >
                  <option value="">-- Chọn danh mục --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-12">
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-[#47452a] flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-[#585535]" /> Đường dẫn SEO (Slug)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoSlug(true);
                      setForm({ ...form, slug: toSeoSlug(form.name) });
                    }}
                    className="text-[11px] font-semibold text-[#585535] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" /> Tự sinh từ tên hoa
                  </button>
                </div>
                <div className="flex items-center bg-white border border-[#dcd2c0] rounded-lg overflow-hidden">
                  <span className="px-3 py-2 bg-[#efe7da] text-[#6e6b4b] font-mono">
                    doflorist.vn/products/
                  </span>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => {
                      setAutoSlug(false);
                      setForm({ ...form, slug: toSeoSlug(e.target.value) });
                    }}
                    className="flex-1 px-3 py-2 font-mono outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Khối 2: Giá mặc định, Trạng thái, Thời gian chuẩn bị & Năng lực nhận đơn */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb] text-xs">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Giá niêm yết (VNĐ) *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Giá khuyến mãi</label>
                <input
                  type="number"
                  min={0}
                  value={form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                  placeholder="Để trống nếu không giảm"
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Thời gian cắm (phút)</label>
                <input
                  type="number"
                  min={10}
                  value={form.prepTimeMinutes}
                  onChange={(e) => setForm({ ...form, prepTimeMinutes: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div>
                <label className="block font-bold text-[#47452a] mb-1">Năng lực đơn / ngày</label>
                <input
                  type="number"
                  min={1}
                  value={form.dailyCapacity}
                  onChange={(e) => setForm({ ...form, dailyCapacity: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>

              <div className="col-span-2 md:col-span-1">
                <label className="block font-bold text-[#47452a] mb-1">Trạng thái bán</label>
                <select
                  value={form.availabilityStatus}
                  onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
                  className="w-full px-2.5 py-2 bg-white border border-[#dcd2c0] rounded-lg font-semibold"
                >
                  {Object.entries(STATUS_CONFIG).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Khối 3: Thuộc tính tìm kiếm (Dịp tặng, Kiểu dáng, Loài hoa, Tone màu) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb] text-xs">
              {[
                { key: 'occasion', type: 'OCCASION', label: 'Dịp tặng' },
                { key: 'style', type: 'STYLE', label: 'Kiểu dáng' },
                { key: 'flowerType', type: 'FLOWER_TYPE', label: 'Loài hoa chính' },
                { key: 'colorTone', type: 'COLOR_TONE', label: 'Tone màu' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block font-bold text-[#47452a] mb-1">{field.label}</label>
                  <select
                    value={form[field.key]}
                    onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                    className="w-full px-2.5 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                  >
                    <option value="">-- Chọn {field.label.toLowerCase()} --</option>
                    {getAttrsByType(field.type).map((a) => (
                      <option key={a.id} value={a.attrValue}>
                        {a.attrValue}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              <div className="col-span-2 md:col-span-4">
                <label className="block font-bold text-[#47452a] mb-1">Mô tả chi tiết mẫu hoa & ý nghĩa</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Mô tả thành phần hoa tươi, giấy gói, kích thước tổng thể và lưu ý bảo quản..."
                  className="w-full p-2.5 bg-white border border-[#dcd2c0] rounded-lg"
                />
              </div>
            </div>

            {/* Khối 4: Các phiên bản kích thước & giá tương ứng */}
            <div className="bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb] space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#585535] uppercase flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" /> Các phiên bản kích thước & giá tương ứng
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      variants: [
                        ...form.variants,
                        { variantName: 'Size Lớn', skuSuffix: '-L', price: form.price, salePrice: '', stock: 10 },
                      ],
                    })
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#efe7da] text-[#3b3922] font-semibold hover:bg-[#e3d8c3] cursor-pointer"
                >
                  + Thêm phiên bản size
                </button>
              </div>

              {form.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={v.variantName}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].variantName = e.target.value;
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Tên size (Tiêu chuẩn, Lớn, VIP)"
                    className="col-span-4 px-2.5 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                  />
                  <input
                    type="text"
                    value={v.skuSuffix || ''}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].skuSuffix = e.target.value;
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Hậu tố SKU (-VIP)"
                    className="col-span-2 px-2.5 py-1.5 bg-white border border-[#dcd2c0] rounded-lg font-mono"
                  />
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].price = e.target.value;
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Giá bán"
                    className="col-span-3 px-2.5 py-1.5 bg-white border border-[#dcd2c0] rounded-lg font-bold"
                  />
                  <input
                    type="number"
                    value={v.stock}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx].stock = e.target.value;
                      setForm({ ...form, variants: next });
                    }}
                    placeholder="Tồn"
                    className="col-span-2 px-2.5 py-1.5 bg-white border border-[#dcd2c0] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        variants: form.variants.filter((_, i) => i !== idx),
                      })
                    }
                    className="col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 mx-auto" />
                  </button>
                </div>
              ))}
            </div>

            {/* Khối 5: Album ảnh & Sắp xếp thứ tự */}
            <div className="bg-[#fcfaf6] p-4 rounded-xl border border-[#e3dacb] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#585535] uppercase">
                  Album ảnh sản phẩm (Ảnh đầu tiên là ảnh đại diện chính)
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#585535] text-white font-semibold cursor-pointer">
                  <UploadCloud className="w-3.5 h-3.5" />
                  {uploadingImg ? 'Đang nén & tải ảnh...' : 'Tải ảnh lên'}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadAlbumFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {form.images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`border rounded-xl p-2 bg-white space-y-1.5 ${
                      idx === 0 ? 'border-2 border-[#585535]' : 'border-[#dcd2c0]'
                    }`}
                  >
                    <div className="relative">
                      <img
                        src={resolveImageUrl(img.imageUrl)}
                        alt={`Ảnh ${idx + 1}`}
                        className="w-full h-28 object-cover rounded-lg"
                      />
                      {idx === 0 && (
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-[#585535] text-white text-[10px] font-bold">
                          Ảnh chính
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, -1)}
                          className="p-1 rounded bg-[#efe7da] disabled:opacity-40 cursor-pointer"
                          title="Đẩy lên trước"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.images.length - 1}
                          onClick={() => moveImage(idx, 1)}
                          className="p-1 rounded bg-[#efe7da] disabled:opacity-40 cursor-pointer"
                          title="Đẩy xuống sau"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            images: form.images.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-[#e3dacb]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] text-[#555236] text-xs font-semibold cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving ? 'Đang lưu sản phẩm...' : 'Lưu mẫu hoa'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}