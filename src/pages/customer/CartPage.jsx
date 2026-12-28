import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Edit3,
  Ticket,
  Truck,
  ArrowLeft,
  ArrowRight,
  Gift,
  MessageSquareQuote,
  Flag,
  EyeOff,
  Camera,
  AlertTriangle,
  CheckCircle2,
  X,
  Save,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useCart } from '../../context/CartContext';

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')}đ`;
const CHECKOUT_VOUCHER_KEY = 'doflorist_checkout_voucher';

const DANANG_DISTRICTS = [
  'Hải Châu',
  'Sơn Trà',
  'Thanh Khê',
  'Ngũ Hành Sơn',
  'Cẩm Lệ',
  'Liên Chiểu',
  'Hòa Vang',
];

const FALLBACK_FLOWER_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'><rect width='200' height='200' fill='%23EFE7D8'/><circle cx='100' cy='88' r='26' fill='%23D5C7AE'/><circle cx='100' cy='88' r='10' fill='%23555638'/><path d='M100 114 L100 155 M100 135 Q82 125 78 115 M100 140 Q118 130 122 120' stroke='%23555638' stroke-width='4' fill='none' stroke-linecap='round'/></svg>";

function resolveImageSrc(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return FALLBACK_FLOWER_SVG;
  }
  const url = rawUrl.trim();
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/uploads') || url.startsWith('/api/')) {
    const base = axiosClient.defaults?.baseURL || 'http://localhost:8081/api';
    const origin = base.replace(/\/api\/?$/, '');
    return `${origin}${url}`;
  }
  return url;
}

function getItemKey(item, idx = 0) {
  if (item.cartItemKey) return String(item.cartItemKey);
  const productId = item.productId || item.product?.id || item.id;
  const variantId = item.variantId || item.variant?.id || 0;
  return `${productId}-${variantId}-${idx}`;
}

function buildFallbackPreview(rawItems) {
  let subtotal = 0;
  let totalQuantity = 0;

  const items = rawItems.map((item, idx) => {
    const productId = item.productId || item.product?.id || item.id;
    const variantId = item.variantId || item.variant?.id || null;
    const qty = Math.max(1, Number(item.quantity || item.qty || 1));
    const flowerUnitPrice = Number(
      item.flowerUnitPrice ??
        item.unitPrice ??
        item.salePrice ??
        item.price ??
        item.product?.salePrice ??
        item.product?.price ??
        0
    );
    const selectedAddons = Array.isArray(item.selectedAddons) ? item.selectedAddons : [];
    const addonsUnitPrice = selectedAddons.reduce((sum, a) => sum + Number(a.price || 0), 0);
    const unitTotalPrice = flowerUnitPrice + addonsUnitPrice;
    const lineTotalPrice = unitTotalPrice * qty;

    subtotal += lineTotalPrice;
    totalQuantity += qty;

    const rawImg =
      item.imageUrl ||
      item.thumbnailUrl ||
      item.image ||
      item.product?.thumbnailUrl ||
      item.product?.imageUrl ||
      '';

    return {
      cartItemKey: getItemKey(item, idx),
      productId,
      sku: item.sku || item.product?.sku || `DF-${String(productId || 0).padStart(3, '0')}`,
      productName: item.productName || item.name || item.product?.name || 'Mẫu hoa Do Florist',
      variantId,
      sizeName: item.sizeName || item.variantName || item.variant?.variantName || 'Tiêu chuẩn',
      imageUrl: rawImg,
      quantity: qty,
      availableStock: Number(item.availableStock || 10),
      inStock: qty <= Number(item.availableStock || 10),
      stockWarning:
        qty > Number(item.availableStock || 10)
          ? `Chỉ còn tối đa ${Number(item.availableStock || 10)} sản phẩm có thể đặt.`
          : null,
      flowerUnitPrice,
      addonsUnitPrice,
      unitTotalPrice,
      lineTotalPrice,
      selectedAddons,
      greetingMessage: item.greetingMessage || '',
      bannerText: item.bannerText || '',
      privateNote: item.privateNote || '',
      anonymousGift: Boolean(item.anonymousGift),
      requirePhotoApproval: Boolean(item.requirePhotoApproval),
    };
  });

  const shippingFee = subtotal >= 600000 || subtotal === 0 ? 0 : 20000;
  return {
    items,
    totalQuantity,
    subtotal,
    discountAmount: 0,
    estimatedShippingFee: shippingFee,
    finalTotal: subtotal + shippingFee,
    appliedVoucherCode: '',
    voucherValid: false,
    voucherMessage: null,
    shippingNote:
      subtotal >= 600000
        ? 'Miễn phí giao hàng hỏa tốc (Đơn từ 600.000đ).'
        : `Mua thêm ${formatCurrency(600000 - subtotal)} để được Miễn phí vận chuyển.`,
    hasStockIssue: items.some((i) => !i.inStock),
    availableVouchers: [],
  };
}

export default function CartPage() {
  const navigate = useNavigate();
  const { cartItems, setCartItems, updateQuantity, removeFromCart } = useCart();

  const rawCart = useMemo(() => (Array.isArray(cartItems) ? cartItems : []), [cartItems]);

  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState('');
  const [district, setDistrict] = useState('Hải Châu');
  const [toast, setToast] = useState('');

  // Modal chỉnh sửa kích thước & cá nhân hóa
  const [editingItem, setEditingItem] = useState(null);
  const [editProductMeta, setEditProductMeta] = useState(null);
  const [loadingEditMeta, setLoadingEditMeta] = useState(false);
  const [editVariantId, setEditVariantId] = useState(null);
  const [editAddonIds, setEditAddonIds] = useState([]);
  const [editGreeting, setEditGreeting] = useState('');
  const [editBanner, setEditBanner] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editAnonymous, setEditAnonymous] = useState(false);
  const [editPhotoApproval, setEditPhotoApproval] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  // Gọi Backend xác thực giá, ảnh sản phẩm, tồn kho, voucher và phí ship
  useEffect(() => {
    let active = true;
    if (rawCart.length === 0) {
      setPreview(null);
      setLoading(false);
      return;
    }

    setPreview((prev) => prev || buildFallbackPreview(rawCart));
    setSyncing(true);

    const payload = {
      items: rawCart.map((item, idx) => {
        const productId = item.productId || item.product?.id || item.id;
        const variantId = item.variantId || item.variant?.id || null;
        return {
          cartItemKey: getItemKey(item, idx),
          productId,
          variantId,
          addonIds: Array.isArray(item.selectedAddons)
            ? item.selectedAddons.map((a) => a.id)
            : item.addonIds || [],
          quantity: Math.max(1, Number(item.quantity || item.qty || 1)),
          greetingMessage: item.greetingMessage || '',
          bannerText: item.bannerText || '',
          privateNote: item.privateNote || '',
          anonymousGift: Boolean(item.anonymousGift),
          requirePhotoApproval: Boolean(item.requirePhotoApproval),
        };
      }),
      voucherCode: appliedVoucher || undefined,
      district,
    };

    axiosClient
      .post('/storefront/cart/preview', payload)
      .then((res) => {
        if (!active) return;
        if (res.data?.items?.length > 0) {
          setPreview(res.data);
        } else {
          setPreview(buildFallbackPreview(rawCart));
        }
      })
      .catch((err) => {
        console.error('Lỗi đồng bộ giỏ hàng từ server:', err);
        if (active) {
          setPreview(buildFallbackPreview(rawCart));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setSyncing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [rawCart, appliedVoucher, district]);

  // Tăng / giảm số lượng
  const handleUpdateQty = (cartItemKey, delta, availableStock = 10) => {
    const target = rawCart.find((it, idx) => getItemKey(it, idx) === cartItemKey);
    if (!target) return;

    const currentQty = Math.max(1, Number(target.quantity || target.qty || 1));
    const nextQty =
      delta < 0 && currentQty > availableStock
        ? Math.max(1, availableStock)
        : Math.max(1, currentQty + delta);

    updateQuantity(cartItemKey, nextQty);
  };

  // Xóa 1 sản phẩm khỏi giỏ hàng
  const handleRemoveItem = (cartItemKey, productName) => {
    removeFromCart(cartItemKey);
    showToast(`Đã xóa "${productName}" khỏi giỏ hàng.`);
  };

  // Mở Modal chỉnh sửa kích thước & nội dung cá nhân hóa
  const handleOpenEditModal = async (verifiedItem) => {
    setEditingItem(verifiedItem);
    setEditVariantId(verifiedItem.variantId || null);
    setEditAddonIds((verifiedItem.selectedAddons || []).map((a) => a.id));
    setEditGreeting(verifiedItem.greetingMessage || '');
    setEditBanner(verifiedItem.bannerText || '');
    setEditNote(verifiedItem.privateNote || '');
    setEditAnonymous(Boolean(verifiedItem.anonymousGift));
    setEditPhotoApproval(Boolean(verifiedItem.requirePhotoApproval));
    setEditProductMeta(null);
    setLoadingEditMeta(true);

    try {
      const res = await axiosClient.get(`/storefront/products/${verifiedItem.productId}`);
      setEditProductMeta(res.data);
      if (!verifiedItem.variantId && res.data?.variants?.length > 0) {
        setEditVariantId(res.data.variants[0].id);
      }
    } catch {
      showToast('Không tải được tùy chọn sản phẩm.');
    } finally {
      setLoadingEditMeta(false);
    }
  };

  const toggleEditAddon = (addonId) => {
    setEditAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleSaveEditModal = (e) => {
    e.preventDefault();
    if (!editingItem) return;

    const chosenVariant = editProductMeta?.variants?.find((v) => v.id === editVariantId);
    const chosenAddons = (editProductMeta?.addons || []).filter((a) =>
      editAddonIds.includes(a.id)
    );

    const newKey = `${editingItem.productId}-${editVariantId || 0}-${Date.now()}`;

    setCartItems((prev) =>
      prev.map((item, idx) => {
        if (getItemKey(item, idx) !== editingItem.cartItemKey) return item;
        return {
          ...item,
          cartItemKey: newKey,
          variantId: editVariantId,
          sizeName: chosenVariant?.sizeName || item.sizeName,
          flowerUnitPrice: chosenVariant?.finalPrice ?? item.flowerUnitPrice,
          imageUrl: chosenVariant?.imageUrl || item.imageUrl,
          addonIds: editAddonIds,
          selectedAddons: chosenAddons,
          greetingMessage: editGreeting.trim(),
          bannerText: editBanner.trim(),
          privateNote: editNote.trim(),
          anonymousGift: editAnonymous,
          requirePhotoApproval: editPhotoApproval,
        };
      })
    );

    setEditingItem(null);
    showToast('Đã cập nhật kích thước và nội dung cá nhân hóa!');
  };

  const handleApplyVoucher = (e) => {
    e.preventDefault();
    setAppliedVoucher(voucherInput.trim().toUpperCase());
  };

  const handleSelectQuickVoucher = (code) => {
    setVoucherInput(code);
    setAppliedVoucher(code);
  };

  const handleClearVoucher = () => {
    setVoucherInput('');
    setAppliedVoucher('');
    try {
      sessionStorage.removeItem(CHECKOUT_VOUCHER_KEY);
    } catch {
      // Ignore
    }
  };

  const handleProceedCheckout = () => {
    if (!preview || preview.items.length === 0 || preview.hasStockIssue || syncing) return;
    const validVoucher = preview.voucherValid ? preview.appliedVoucherCode : '';
    try {
      if (validVoucher) {
        sessionStorage.setItem(CHECKOUT_VOUCHER_KEY, validVoucher);
      } else {
        sessionStorage.removeItem(CHECKOUT_VOUCHER_KEY);
      }
    } catch {
      // Ignore
    }
    navigate('/checkout', {
      state: {
        voucherCode: validVoucher,
        district,
      },
    });
  };

  const items = preview?.items || [];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#393A27] text-[#F5EFE3] px-4 py-3 rounded-2xl shadow-xl border border-[#77775A] text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* TIÊU ĐỀ & BREADCRUMB */}
      <div className="bg-[#EFE7D8] border border-[#E8DDCA] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs text-[#77775A] flex items-center gap-1.5">
            <Link to="/" className="hover:text-[#393A27]">Trang chủ</Link>
            <span>/</span>
            <span className="text-[#393A27] font-medium">Giỏ hàng của bạn</span>
          </div>
          <h1 className="font-doflorist text-3xl sm:text-4xl font-bold text-[#393A27] flex items-center gap-2.5">
            <span>Giỏ hàng quà tặng</span>
            <ShoppingBag className="w-6 h-6 text-[#555638]" />
          </h1>
          <p className="text-xs text-[#393A27]/80">
            Kiểm tra lại mẫu hoa, kích thước, quà tặng đi kèm và lời chúc trước khi tiến hành đặt hàng.
          </p>
        </div>

        <Link
          to="/products"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FAF6EE] hover:bg-[#555638] text-[#393A27] hover:text-[#F5EFE3] border border-[#E8DDCA] text-xs font-semibold transition self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Tiếp tục chọn hoa</span>
        </Link>
      </div>

      {/* TRẠNG THÁI TRỐNG HOẶC LOADING */}
      {loading && rawCart.length > 0 && !preview ? (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-10 space-y-4 animate-pulse">
          <div className="h-24 bg-[#E8DDCA]/70 rounded-2xl" />
          <div className="h-24 bg-[#E8DDCA]/70 rounded-2xl" />
        </div>
      ) : rawCart.length === 0 ? (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-14 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 text-[#77775A] mx-auto stroke-[1.3]" />
          <h2 className="font-doflorist text-2xl font-bold text-[#393A27]">
            Giỏ hàng của bạn đang trống
          </h2>
          <p className="text-xs text-[#77775A] max-w-md mx-auto">
            Hãy khám phá bộ sưu tập hoa tươi thiết kế thủ công mỗi ngày tại Do Florist để chọn món quà ý nghĩa nhất.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition"
          >
            <span>Khám phá mẫu hoa ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI (8 CỘT): DANH SÁCH SẢN PHẨM TRONG GIỎ */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-[#393A27]">
                <Truck className="w-4 h-4 text-[#555638] shrink-0" />
                <span>{preview?.shippingNote}</span>
              </div>
              {syncing && (
                <span className="text-[11px] text-[#77775A] italic shrink-0">
                  Đang đồng bộ giá...
                </span>
              )}
            </div>

            {items.map((item) => (
              <div
                key={item.cartItemKey}
                className={`bg-[#FAF6EE] border rounded-3xl p-4 sm:p-5 space-y-4 transition ${
                  item.inStock ? 'border-[#E8DDCA]' : 'border-red-300 bg-red-50/30'
                }`}
              >
                {item.stockWarning && (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-red-100/80 text-red-800 text-xs font-medium">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{item.stockWarning}</span>
                    </div>
                    {item.quantity > item.availableStock && item.availableStock > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateQty(item.cartItemKey, -1, item.availableStock)
                        }
                        className="px-2.5 py-1 rounded-lg bg-red-700 text-white text-[11px] font-semibold hover:bg-red-800 cursor-pointer shrink-0"
                      >
                        Đặt về {item.availableStock}
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-4">
                  <Link
                    to={`/products/${item.productId}`}
                    className="w-full sm:w-28 h-36 sm:h-28 rounded-2xl overflow-hidden bg-[#F5EFE3] border border-[#E8DDCA] shrink-0 block"
                  >
                    <img
                      src={resolveImageSrc(item.imageUrl)}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_FLOWER_SVG;
                      }}
                      alt={item.productName}
                      className="w-full h-full object-cover hover:scale-105 transition duration-300"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10.5px] text-[#77775A]">{item.sku}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFE7D8] text-[#393A27] text-[11px] font-semibold">
                            Kích thước: {item.sizeName}
                          </span>
                        </div>
                        <Link
                          to={`/products/${item.productId}`}
                          className="font-bold text-base text-[#393A27] hover:text-[#555638] line-clamp-1 mt-0.5 block"
                        >
                          {item.productName}
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.cartItemKey, item.productName)}
                        title="Xóa sản phẩm"
                        className="p-2 rounded-xl text-[#77775A] hover:text-red-700 hover:bg-red-50 transition cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-[#77775A]">
                        Đơn giá hoa:{' '}
                        <strong className="text-[#393A27]">
                          {formatCurrency(item.flowerUnitPrice)}
                        </strong>
                        {Number(item.addonsUnitPrice) > 0 && (
                          <span>
                            {' '}
                            + Quà kèm:{' '}
                            <strong className="text-[#393A27]">
                              {formatCurrency(item.addonsUnitPrice)}
                            </strong>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="inline-flex items-center bg-[#F5EFE3] border border-[#E8DDCA] rounded-full p-0.5">
                          <button
                            type="button"
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              handleUpdateQty(item.cartItemKey, -1, item.availableStock)
                            }
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[#393A27] hover:bg-[#EFE7D8] disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-bold text-[#393A27]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.availableStock}
                            onClick={() =>
                              handleUpdateQty(item.cartItemKey, 1, item.availableStock)
                            }
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[#393A27] hover:bg-[#EFE7D8] disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[96px]">
                          <div className="text-sm font-bold text-[#B85D3B]">
                            {formatCurrency(item.lineTotalPrice)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Khối thông tin cá nhân hóa */}
                <div className="bg-[#F5EFE3]/80 border border-[#E8DDCA] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    {item.selectedAddons?.length > 0 ? (
                      <div className="flex items-start gap-2 text-[#393A27]">
                        <Gift className="w-3.5 h-3.5 text-[#555638] shrink-0 mt-0.5" />
                        <div className="flex flex-wrap gap-1.5">
                          {item.selectedAddons.map((ad) => (
                            <span
                              key={ad.id}
                              className="px-2 py-0.5 rounded-full bg-[#FAF6EE] border border-[#E8DDCA] text-[11px]"
                            >
                              {ad.name} (+{formatCurrency(ad.price)})
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-[#77775A] text-[11.5px]">
                        <Gift className="w-3.5 h-3.5 shrink-0" />
                        <span>Chưa chọn quà tặng mua kèm</span>
                      </div>
                    )}

                    {item.greetingMessage && (
                      <div className="flex items-start gap-2 text-[#393A27]">
                        <MessageSquareQuote className="w-3.5 h-3.5 text-[#555638] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">
                          <strong>Thiệp chúc:</strong> “{item.greetingMessage}”
                        </span>
                      </div>
                    )}

                    {item.bannerText && (
                      <div className="flex items-start gap-2 text-[#393A27]">
                        <Flag className="w-3.5 h-3.5 text-[#555638] shrink-0 mt-0.5" />
                        <span>
                          <strong>Băng rôn:</strong> {item.bannerText}
                        </span>
                      </div>
                    )}

                    {(item.anonymousGift || item.requirePhotoApproval || item.privateNote) && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-[#555638]">
                        {item.anonymousGift && (
                          <span className="inline-flex items-center gap-1 bg-[#EFE7D8] px-2 py-0.5 rounded-full">
                            <EyeOff className="w-3 h-3" /> Gửi quà ẩn danh
                          </span>
                        )}
                        {item.requirePhotoApproval && (
                          <span className="inline-flex items-center gap-1 bg-[#EFE7D8] px-2 py-0.5 rounded-full">
                            <Camera className="w-3 h-3" /> Chụp ảnh duyệt trước
                          </span>
                        )}
                        {item.privateNote && (
                          <span className="text-[#77775A] truncate max-w-xs">
                            Ghi chú: {item.privateNote}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#555638] text-[#393A27] hover:text-[#F5EFE3] border border-[#E8DDCA] font-semibold transition cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Sửa size & thiệp</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* CỘT PHẢI (4 CỘT): MÃ GIẢM GIÁ & TỔNG THANH TOÁN */}
          <aside className="lg:col-span-4 space-y-4 sticky top-24">
            <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#393A27] flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#555638]" />
                  <span>Mã ưu đãi / Voucher</span>
                </span>
                {appliedVoucher && (
                  <button
                    type="button"
                    onClick={handleClearVoucher}
                    className="text-[11px] text-[#B85D3B] hover:underline cursor-pointer"
                  >
                    Gỡ mã
                  </button>
                )}
              </div>

              <form onSubmit={handleApplyVoucher} className="flex gap-2">
                <input
                  type="text"
                  maxLength={32}
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã giảm giá..."
                  className="flex-1 bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3 py-2 text-xs font-semibold uppercase text-[#393A27] outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition cursor-pointer shrink-0"
                >
                  Áp dụng
                </button>
              </form>

              {preview?.voucherMessage && (
                <div
                  className={`text-[11.5px] px-3 py-2 rounded-xl flex items-start gap-1.5 ${
                    preview.voucherValid
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{preview.voucherMessage}</span>
                </div>
              )}

              {preview?.availableVouchers?.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] text-[#77775A]">Mã ưu đãi hiện có:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {preview.availableVouchers.map((v) => {
                      const isSelected = appliedVoucher === v.code && preview.voucherValid;
                      return (
                        <button
                          key={v.code}
                          type="button"
                          onClick={() => handleSelectQuickVoucher(v.code)}
                          title={v.description}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                            isSelected
                              ? 'bg-[#555638] text-[#F5EFE3] border-[#555638]'
                              : 'bg-[#F5EFE3] text-[#393A27] border-dashed border-[#77775A] hover:border-[#555638]'
                          }`}
                        >
                          {v.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-5 space-y-4">
              <h2 className="font-bold text-sm text-[#393A27] uppercase tracking-wider">
                Tóm tắt đơn hàng
              </h2>

              <div className="flex items-center justify-between gap-2 text-xs bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2">
                <span className="text-[#77775A]">Giao tại Đà Nẵng:</span>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="bg-transparent font-semibold text-[#393A27] outline-none cursor-pointer"
                >
                  {DANANG_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      Quận/Huyện {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5 text-xs border-t border-b border-[#E8DDCA] py-3.5">
                <div className="flex justify-between text-[#393A27]/85">
                  <span>Tạm tính ({preview?.totalQuantity || 0} sản phẩm)</span>
                  <span className="font-semibold text-[#393A27]">
                    {formatCurrency(preview?.subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-[#393A27]/85">
                  <span>Giảm giá voucher</span>
                  <span className="font-semibold text-emerald-700">
                    -{formatCurrency(preview?.discountAmount)}
                  </span>
                </div>

                <div className="flex justify-between text-[#393A27]/85">
                  <span>Phí giao hàng dự kiến</span>
                  <span className="font-semibold text-[#393A27]">
                    {Number(preview?.estimatedShippingFee || 0) === 0
                      ? 'Miễn phí'
                      : formatCurrency(preview?.estimatedShippingFee)}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#393A27]">Tổng thanh toán</span>
                <div className="text-right">
                  <div className="text-xl font-bold text-[#B85D3B]">
                    {formatCurrency(preview?.finalTotal)}
                  </div>
                  <div className="text-[10.5px] text-[#77775A]">Đã bao gồm VAT</div>
                </div>
              </div>

              <button
                type="button"
                disabled={!preview || syncing || preview.hasStockIssue || items.length === 0}
                onClick={handleProceedCheckout}
                className="w-full py-3.5 rounded-full bg-[#555638] hover:bg-[#393A27] disabled:bg-[#77775A]/40 text-[#F5EFE3] text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
              >
                <span>{syncing ? 'Đang đồng bộ giá...' : 'Chuyển đến thanh toán'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#77775A] pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#555638]" />
                <span>Giá & tồn kho được hệ thống xác thực tự động</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* MODAL CHỈNH SỬA SIZE & CÁ NHÂN HÓA */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditModal}
            className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto space-y-5 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E8DDCA]">
              <div>
                <h3 className="font-bold text-base text-[#393A27]">
                  Chỉnh sửa tùy chọn quà tặng
                </h3>
                <p className="text-[11px] text-[#77775A]">{editingItem.productName}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-full bg-[#EFE7D8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingEditMeta ? (
              <div className="py-10 text-center text-[#77775A]">Đang tải tùy chọn mẫu hoa...</div>
            ) : (
              <>
                {editProductMeta?.variants?.length > 0 && (
                  <div className="space-y-2">
                    <label className="font-bold text-[#393A27] uppercase block">
                      1. Kích thước thiết kế
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {editProductMeta.variants.map((v) => {
                        const active = editVariantId === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => setEditVariantId(v.id)}
                            className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                              active
                                ? 'bg-[#EFE7D8] border-[#555638] ring-1 ring-[#555638]'
                                : 'bg-[#F5EFE3] border-[#E8DDCA]'
                            }`}
                          >
                            <div className="font-bold text-[#393A27]">{v.sizeName}</div>
                            <div className="text-[10.5px] text-[#77775A] line-clamp-2 mt-0.5">
                              {v.description}
                            </div>
                            <div className="font-bold text-[#B85D3B] mt-1.5">
                              {formatCurrency(v.finalPrice)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {editProductMeta?.addons?.length > 0 && (
                  <div className="space-y-2">
                    <label className="font-bold text-[#393A27] uppercase block">
                      2. Quà tặng mua kèm
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {editProductMeta.addons.map((addon) => {
                        const checked = editAddonIds.includes(addon.id);
                        return (
                          <label
                            key={addon.id}
                            className={`flex items-center gap-2.5 p-2.5 rounded-2xl border cursor-pointer ${
                              checked
                                ? 'bg-[#EFE7D8] border-[#555638]'
                                : 'bg-[#F5EFE3] border-[#E8DDCA]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleEditAddon(addon.id)}
                              className="accent-[#555638] w-4 h-4"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-[#393A27] truncate">
                                {addon.name}
                              </div>
                              <div className="text-[11px] font-bold text-[#B85D3B]">
                                +{formatCurrency(addon.price)}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="font-bold text-[#393A27] block mb-1">
                      Lời chúc trên thiệp (tối đa 300 ký tự)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={editGreeting}
                      onChange={(e) => setEditGreeting(e.target.value)}
                      placeholder="Nhập lời chúc gửi kèm hoa..."
                      className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-2xl p-3 outline-none focus:border-[#555638]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#393A27] block mb-1">
                      Nội dung băng rôn (nếu có)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={editBanner}
                      onChange={(e) => setEditBanner(e.target.value)}
                      placeholder="VD: Chúc Mừng Khai Trương Hồng Phát..."
                      className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#393A27] block mb-1">
                      Ghi chú riêng cho Florist
                    </label>
                    <input
                      type="text"
                      maxLength={250}
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="VD: Gói giấy tone kem, giao đúng giờ hẹn..."
                      className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3 py-2 outline-none focus:border-[#555638]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editAnonymous}
                        onChange={(e) => setEditAnonymous(e.target.checked)}
                        className="accent-[#555638] w-4 h-4"
                      />
                      <span>Gửi quà ẩn danh</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editPhotoApproval}
                        onChange={(e) => setEditPhotoApproval(e.target.checked)}
                        className="accent-[#555638] w-4 h-4"
                      />
                      <span>Chụp ảnh hoa hoàn thiện gửi duyệt trước</span>
                    </label>
                  </div>
                </div>
              </>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E8DDCA]">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-full bg-[#EFE7D8] text-[#393A27] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={loadingEditMeta}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#555638] text-[#F5EFE3] font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Cập nhật giỏ hàng</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}