import { useState, useEffect } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Ruler,
  Gift,
  MessageSquareHeart,
  CheckCircle2,
  AlertCircle,
  Upload,
  Loader2,
  ImagePlus,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')}đ`;

const EMPTY_VARIANT = {
  id: null,
  variantName: '',
  skuSuffix: 'STD',
  description: '',
  price: '',
  salePrice: '',
  imageUrl: '',
  stock: 15,
  sortOrder: 1,
  isActive: true,
};

const EMPTY_ADDON = {
  id: null,
  code: '',
  name: '',
  categoryType: 'CARD',
  price: '',
  imageUrl: '',
  description: '',
  stock: 50,
  isActive: true,
};

const EMPTY_GREETING = {
  id: null,
  occasion: 'Sinh nhật',
  title: '',
  content: '',
  isActive: true,
};

// Component khung Upload ảnh dùng chung cho Kích thước & Quà mua kèm
function ImageUploadField({ label, imageUrl, uploading, onFileSelect, onClear }) {
  return (
    <div className="space-y-1.5">
      <label className="font-semibold block text-[#393A27]">{label}</label>

      {imageUrl ? (
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F5EFE3] border border-[#E8DDCA]">
          <img
            src={imageUrl}
            onError={(e) => {
              e.currentTarget.src = '/img/bouquet-login.jpg';
            }}
            alt="Ảnh xem trước"
            className="w-20 h-20 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-2">
            <p className="text-[11px] text-[#77775A] truncate">Đã tải ảnh lên hệ thống</p>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EFE7D8] hover:bg-[#555638] hover:text-[#F5EFE3] text-[#393A27] text-[11px] font-semibold transition cursor-pointer">
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{uploading ? 'Đang tải...' : 'Đổi ảnh khác'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploading}
                  onChange={onFileSelect}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                disabled={uploading}
                onClick={onClear}
                className="px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-600 hover:text-white text-red-700 text-[11px] font-semibold transition cursor-pointer"
              >
                Xóa ảnh
              </button>
            </div>
          </div>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl bg-[#F5EFE3] hover:bg-[#EFE7D8]/70 border-2 border-dashed border-[#D5C7AE] hover:border-[#555638] transition cursor-pointer text-center">
          {uploading ? (
            <>
              <Loader2 className="w-6 h-6 text-[#555638] animate-spin" />
              <span className="text-xs font-semibold text-[#393A27]">Đang tải ảnh lên máy chủ...</span>
            </>
          ) : (
            <>
              <ImagePlus className="w-6 h-6 text-[#555638]" />
              <span className="text-xs font-semibold text-[#393A27]">
                Bấm để chọn ảnh từ máy tính
              </span>
              <span className="text-[11px] text-[#77775A]">
                Hỗ trợ JPG, PNG, WEBP (tối đa 5MB)
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading}
            onChange={onFileSelect}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
}

export default function AdminGiftOptionsPage() {
  const [activeTab, setActiveTab] = useState('variants');
  const [toast, setToast] = useState(null);

  // Tab 1: Kích thước theo sản phẩm
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [variants, setVariants] = useState([]);
  const [variantForm, setVariantForm] = useState(EMPTY_VARIANT);
  const [showVariantModal, setShowVariantModal] = useState(false);
  const [uploadingVariantImg, setUploadingVariantImg] = useState(false);

  // Tab 2: Quà tặng mua kèm
  const [addons, setAddons] = useState([]);
  const [addonForm, setAddonForm] = useState(EMPTY_ADDON);
  const [showAddonModal, setShowAddonModal] = useState(false);
  const [uploadingAddonImg, setUploadingAddonImg] = useState(false);

  // Tab 3: Thư viện lời chúc
  const [greetings, setGreetings] = useState([]);
  const [greetingForm, setGreetingForm] = useState(EMPTY_GREETING);
  const [showGreetingModal, setShowGreetingModal] = useState(false);

  const notify = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3000);
  };

  // Hàm upload file ảnh chung
  const uploadImageFile = async (file, setUploadingState, onSuccessUrl) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Ảnh vượt quá 5MB, vui lòng chọn ảnh nhẹ hơn.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadingState(true);
    try {
      const res = await axiosClient.post('/admin/gift-options/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.imageUrl) {
        onSuccessUrl(res.data.imageUrl);
        notify('success', 'Tải ảnh lên thành công!');
      }
    } catch (err) {
      notify('error', err.response?.data?.message || 'Lỗi tải ảnh lên máy chủ.');
    } finally {
      setUploadingState(false);
    }
  };

  useEffect(() => {
    axiosClient
      .get('/storefront/discovery/products', { params: { size: 48 } })
      .then((res) => {
        const items = res.data?.items || [];
        setProducts(items);
        if (items.length > 0) {
          setSelectedProductId(String(items[0].id));
        }
      })
      .catch(() => {});
  }, []);

  const loadVariants = (prodId) => {
    if (!prodId) return;
    axiosClient
      .get(`/admin/gift-options/products/${prodId}/variants`)
      .then((res) => setVariants(res.data || []))
      .catch(() => notify('error', 'Không tải được danh sách kích thước.'));
  };

  const loadAddons = () => {
    axiosClient
      .get('/admin/gift-options/addons')
      .then((res) => setAddons(res.data || []))
      .catch(() => notify('error', 'Không tải được danh sách quà mua kèm.'));
  };

  const loadGreetings = () => {
    axiosClient
      .get('/admin/gift-options/greetings')
      .then((res) => setGreetings(res.data || []))
      .catch(() => notify('error', 'Không tải được thư viện lời chúc.'));
  };

  useEffect(() => {
    if (selectedProductId) loadVariants(selectedProductId);
  }, [selectedProductId]);

  useEffect(() => {
    if (activeTab === 'addons') loadAddons();
    if (activeTab === 'greetings') loadGreetings();
  }, [activeTab]);

  // ==================== HANDLERS TAB 1: VARIANTS ====================
  const handleSaveVariant = async (e) => {
    e.preventDefault();
    if (uploadingVariantImg) return;
    try {
      const payload = {
        ...variantForm,
        price: Number(variantForm.price),
        salePrice:
          variantForm.salePrice !== '' && variantForm.salePrice !== null
            ? Number(variantForm.salePrice)
            : null,
        stock: Number(variantForm.stock || 0),
        sortOrder: Number(variantForm.sortOrder || 1),
      };
      if (variantForm.id) {
        await axiosClient.put(`/admin/gift-options/variants/${variantForm.id}`, payload);
        notify('success', 'Đã cập nhật phiên bản kích thước!');
      } else {
        await axiosClient.post(`/admin/gift-options/products/${selectedProductId}/variants`, payload);
        notify('success', 'Đã thêm kích thước mới!');
      }
      setShowVariantModal(false);
      loadVariants(selectedProductId);
    } catch (err) {
      notify('error', err.response?.data?.message || 'Lỗi lưu kích thước.');
    }
  };

  const handleDeleteVariant = async (id) => {
    if (!window.confirm('Xóa phiên bản kích thước này?')) return;
    try {
      await axiosClient.delete(`/admin/gift-options/variants/${id}`);
      notify('success', 'Đã xóa kích thước.');
      loadVariants(selectedProductId);
    } catch {
      notify('error', 'Không thể xóa kích thước này.');
    }
  };

  // ==================== HANDLERS TAB 2: ADDONS ====================
  const handleSaveAddon = async (e) => {
    e.preventDefault();
    if (uploadingAddonImg) return;
    try {
      const payload = {
        ...addonForm,
        price: Number(addonForm.price),
        stock: Number(addonForm.stock || 0),
      };
      if (addonForm.id) {
        await axiosClient.put(`/admin/gift-options/addons/${addonForm.id}`, payload);
        notify('success', 'Đã cập nhật quà tặng mua kèm!');
      } else {
        await axiosClient.post('/admin/gift-options/addons', payload);
        notify('success', 'Đã thêm quà tặng mua kèm!');
      }
      setShowAddonModal(false);
      loadAddons();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Lỗi lưu quà tặng mua kèm.');
    }
  };

  const handleDeleteAddon = async (id) => {
    if (!window.confirm('Xóa sản phẩm mua kèm này?')) return;
    try {
      await axiosClient.delete(`/admin/gift-options/addons/${id}`);
      notify('success', 'Đã xóa sản phẩm mua kèm.');
      loadAddons();
    } catch {
      notify('error', 'Không thể xóa sản phẩm mua kèm.');
    }
  };

  // ==================== HANDLERS TAB 3: GREETINGS ====================
  const handleSaveGreeting = async (e) => {
    e.preventDefault();
    try {
      if (greetingForm.id) {
        await axiosClient.put(`/admin/gift-options/greetings/${greetingForm.id}`, greetingForm);
        notify('success', 'Đã cập nhật mẫu lời chúc!');
      } else {
        await axiosClient.post('/admin/gift-options/greetings', greetingForm);
        notify('success', 'Đã thêm mẫu lời chúc!');
      }
      setShowGreetingModal(false);
      loadGreetings();
    } catch (err) {
      notify('error', err.response?.data?.message || 'Lỗi lưu mẫu lời chúc.');
    }
  };

  const handleDeleteGreeting = async (id) => {
    if (!window.confirm('Xóa mẫu lời chúc này?')) return;
    try {
      await axiosClient.delete(`/admin/gift-options/greetings/${id}`);
      notify('success', 'Đã xóa mẫu lời chúc.');
      loadGreetings();
    } catch {
      notify('error', 'Không thể xóa mẫu lời chúc.');
    }
  };

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-6">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-[#393A27] text-[#F5EFE3]' : 'bg-red-800 text-white'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6">
        <div>
          <h1 className="font-doflorist text-2xl sm:text-3xl font-bold text-[#393A27]">
            Quản lý Tùy chỉnh Quà tặng
          </h1>
          <p className="text-xs text-[#77775A] mt-1">
            Cấu hình kích thước (Tiêu chuẩn, Lớn, VIP), quà tặng mua kèm và thư viện lời chúc mẫu.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('variants')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              activeTab === 'variants' ? 'bg-[#555638] text-[#F5EFE3]' : 'bg-[#EFE7D8] text-[#393A27]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Kích thước hoa</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('addons')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              activeTab === 'addons' ? 'bg-[#555638] text-[#F5EFE3]' : 'bg-[#EFE7D8] text-[#393A27]'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Quà mua kèm</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('greetings')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              activeTab === 'greetings' ? 'bg-[#555638] text-[#F5EFE3]' : 'bg-[#EFE7D8] text-[#393A27]'
            }`}
          >
            <MessageSquareHeart className="w-3.5 h-3.5" />
            <span>Thư viện lời chúc</span>
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: KÍCH THƯỚC THEO SẢN PHẨM ==================== */}
      {activeTab === 'variants' && (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <label className="text-xs font-bold text-[#393A27] shrink-0">Chọn mẫu hoa:</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full max-w-md bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2 text-xs text-[#393A27]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.sku}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setVariantForm({ ...EMPTY_VARIANT, sortOrder: variants.length + 1 });
                setShowVariantModal(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#555638] text-[#F5EFE3] text-xs font-semibold px-4 py-2.5 rounded-full cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm kích thước</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {variants.map((v) => (
              <div key={v.id} className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-2xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <img
                    src={v.imageUrl || '/img/bouquet-login.jpg'}
                    onError={(e) => {
                      e.currentTarget.src = '/img/bouquet-login.jpg';
                    }}
                    alt={v.variantName}
                    className="w-16 h-16 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#393A27]">{v.variantName}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EFE7D8] text-[#555638] font-semibold">
                        {v.skuSuffix}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#77775A] line-clamp-2 mt-0.5">{v.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E8DDCA]">
                  <div>
                    <span className="font-bold text-[#B85D3B]">
                      {formatCurrency(v.salePrice || v.price)}
                    </span>
                    {v.salePrice && (
                      <span className="text-[11px] text-[#77775A] line-through ml-1.5">
                        {formatCurrency(v.price)}
                      </span>
                    )}
                    <div className="text-[11px] text-[#77775A]">
                      Tồn kho: {v.stock} • Thứ tự: {v.sortOrder}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setVariantForm({ ...v, salePrice: v.salePrice ?? '' });
                        setShowVariantModal(true);
                      }}
                      className="p-2 rounded-xl bg-[#EFE7D8] hover:bg-[#555638] hover:text-white text-[#393A27] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVariant(v.id)}
                      className="p-2 rounded-xl bg-red-50 hover:bg-red-600 hover:text-white text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: QUÀ TẶNG MUA KÈM ==================== */}
      {activeTab === 'addons' && (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-[#393A27] uppercase">Danh sách quà tặng mua kèm</h2>
            <button
              type="button"
              onClick={() => {
                setAddonForm(EMPTY_ADDON);
                setShowAddonModal(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#555638] text-[#F5EFE3] text-xs font-semibold px-4 py-2.5 rounded-full cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm quà mua kèm</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addons.map((a) => (
              <div
                key={a.id}
                className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={a.imageUrl || '/img/bouquet-login.jpg'}
                    onError={(e) => {
                      e.currentTarget.src = '/img/bouquet-login.jpg';
                    }}
                    alt={a.name}
                    className="w-16 h-16 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#393A27] truncate">{a.name}</div>
                    <div className="text-[11px] text-[#77775A] line-clamp-1">{a.description}</div>
                    <div className="text-xs font-bold text-[#B85D3B] mt-1">
                      {formatCurrency(a.price)} • Kho: {a.stock} • {a.isActive ? 'Đang bán' : 'Đang ẩn'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setAddonForm(a);
                      setShowAddonModal(true);
                    }}
                    className="p-2 rounded-xl bg-[#EFE7D8] hover:bg-[#555638] hover:text-white text-[#393A27] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddon(a.id)}
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-600 hover:text-white text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: THƯ VIỆN LỜI CHÚC ==================== */}
      {activeTab === 'greetings' && (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-[#393A27] uppercase">Thư viện lời chúc gợi ý</h2>
            <button
              type="button"
              onClick={() => {
                setGreetingForm(EMPTY_GREETING);
                setShowGreetingModal(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#555638] text-[#F5EFE3] text-xs font-semibold px-4 py-2.5 rounded-full cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm lời chúc mẫu</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {greetings.map((g) => (
              <div
                key={g.id}
                className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#555638] text-[#F5EFE3] text-[10px] font-semibold">
                      {g.occasion}
                    </span>
                    <span className="font-bold text-xs text-[#393A27]">{g.title}</span>
                  </div>
                  <p className="text-xs text-[#393A27]/80">“{g.content}”</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setGreetingForm(g);
                      setShowGreetingModal(true);
                    }}
                    className="p-2 rounded-xl bg-[#EFE7D8] hover:bg-[#555638] hover:text-white text-[#393A27] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteGreeting(g.id)}
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-600 hover:text-white text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== MODAL THÊM/SỬA KÍCH THƯỚC ==================== */}
      {showVariantModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveVariant}
            className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#393A27]">
                {variantForm.id ? 'Chỉnh sửa kích thước' : 'Thêm kích thước mới'}
              </h3>
              <button type="button" onClick={() => setShowVariantModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Tên kích thước *</label>
                <input
                  required
                  placeholder="Tiêu chuẩn / Lớn / VIP"
                  value={variantForm.variantName}
                  onChange={(e) => setVariantForm({ ...variantForm, variantName: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Hậu tố mã SKU</label>
                <input
                  placeholder="STD / LRG / VIP"
                  value={variantForm.skuSuffix || ''}
                  onChange={(e) => setVariantForm({ ...variantForm, skuSuffix: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1">Giá gốc (đ) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={variantForm.price}
                  onChange={(e) => setVariantForm({ ...variantForm, price: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Giá giảm (đ)</label>
                <input
                  type="number"
                  min="0"
                  value={variantForm.salePrice}
                  onChange={(e) => setVariantForm({ ...variantForm, salePrice: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Tồn kho</label>
                <input
                  type="number"
                  min="0"
                  value={variantForm.stock}
                  onChange={(e) => setVariantForm({ ...variantForm, stock: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1">Mô tả quy cách (số bông, chiều cao)</label>
              <input
                value={variantForm.description || ''}
                onChange={(e) => setVariantForm({ ...variantForm, description: e.target.value })}
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
              />
            </div>

            {/* Khung tải ảnh minh họa kích thước */}
            <ImageUploadField
              label="Ảnh minh họa kích thước"
              imageUrl={variantForm.imageUrl}
              uploading={uploadingVariantImg}
              onFileSelect={(e) =>
                uploadImageFile(e.target.files?.[0], setUploadingVariantImg, (url) =>
                  setVariantForm((prev) => ({ ...prev, imageUrl: url }))
                )
              }
              onClear={() => setVariantForm((prev) => ({ ...prev, imageUrl: '' }))}
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowVariantModal(false)}
                className="px-4 py-2 rounded-full bg-[#EFE7D8] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={uploadingVariantImg}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#555638] disabled:opacity-50 text-[#F5EFE3] font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Lưu lại
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL THÊM/SỬA QUÀ MUA KÈM ==================== */}
      {showAddonModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAddon}
            className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#393A27]">
                {addonForm.id ? 'Chỉnh sửa quà mua kèm' : 'Thêm quà mua kèm'}
              </h3>
              <button type="button" onClick={() => setShowAddonModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Mã quà kèm *</label>
                <input
                  required
                  placeholder="ADD-CARD-05"
                  value={addonForm.code}
                  onChange={(e) => setAddonForm({ ...addonForm, code: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Loại quà</label>
                <select
                  value={addonForm.categoryType}
                  onChange={(e) => setAddonForm({ ...addonForm, categoryType: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                >
                  <option value="CARD">Thiệp chúc mừng</option>
                  <option value="TEDDY">Gấu bông</option>
                  <option value="CHOCOLATE">Socola</option>
                  <option value="CAKE">Bánh kem</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1">Tên quà tặng *</label>
              <input
                required
                value={addonForm.name}
                onChange={(e) => setAddonForm({ ...addonForm, name: e.target.value })}
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Giá bán (đ) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={addonForm.price}
                  onChange={(e) => setAddonForm({ ...addonForm, price: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Tồn kho</label>
                <input
                  type="number"
                  min="0"
                  value={addonForm.stock}
                  onChange={(e) => setAddonForm({ ...addonForm, stock: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1">Mô tả ngắn</label>
              <input
                value={addonForm.description || ''}
                onChange={(e) => setAddonForm({ ...addonForm, description: e.target.value })}
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
              />
            </div>

            {/* Khung tải ảnh quà mua kèm */}
            <ImageUploadField
              label="Ảnh sản phẩm mua kèm"
              imageUrl={addonForm.imageUrl}
              uploading={uploadingAddonImg}
              onFileSelect={(e) =>
                uploadImageFile(e.target.files?.[0], setUploadingAddonImg, (url) =>
                  setAddonForm((prev) => ({ ...prev, imageUrl: url }))
                )
              }
              onClear={() => setAddonForm((prev) => ({ ...prev, imageUrl: '' }))}
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddonModal(false)}
                className="px-4 py-2 rounded-full bg-[#EFE7D8] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={uploadingAddonImg}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#555638] disabled:opacity-50 text-[#F5EFE3] font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Lưu lại
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL THÊM/SỬA LỜI CHÚC ==================== */}
      {showGreetingModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveGreeting}
            className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 w-full max-w-lg space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#393A27]">
                {greetingForm.id ? 'Chỉnh sửa mẫu lời chúc' : 'Thêm mẫu lời chúc'}
              </h3>
              <button type="button" onClick={() => setShowGreetingModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Dịp tặng</label>
                <input
                  value={greetingForm.occasion}
                  onChange={(e) => setGreetingForm({ ...greetingForm, occasion: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Tiêu đề gợi ý *</label>
                <input
                  required
                  value={greetingForm.title}
                  onChange={(e) => setGreetingForm({ ...greetingForm, title: e.target.value })}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1">Nội dung lời chúc *</label>
              <textarea
                rows={3}
                required
                maxLength={300}
                value={greetingForm.content}
                onChange={(e) => setGreetingForm({ ...greetingForm, content: e.target.value })}
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl p-3"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowGreetingModal(false)}
                className="px-4 py-2 rounded-full bg-[#EFE7D8] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#555638] text-[#F5EFE3] font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Lưu lại
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}