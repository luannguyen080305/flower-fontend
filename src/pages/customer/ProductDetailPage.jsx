import { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Truck,
  ShieldCheck,
  Sparkles,
  Camera,
  EyeOff,
  ShoppingCart,
  Plus,
  Minus,
  Gift,
  MessageSquareHeart,
  Ribbon,
  AlertCircle,
  Flower2,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useCart } from '../../context/CartContext';

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')}đ`;

const MAX_GREETING = 300;
const MAX_BANNER = 120;
const MAX_NOTE = 250;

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

export default function ProductDetailPage() {
  const { id } = useParams();
  const cartCtx = useCart?.() || {};

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Trạng thái tùy chỉnh món quà
  const [activeImage, setActiveImage] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);
  const [selectedOccasionTab, setSelectedOccasionTab] = useState('Tất cả');
  const [greetingMessage, setGreetingMessage] = useState('');
  const [bannerText, setBannerText] = useState('');
  const [privateNote, setPrivateNote] = useState('');
  const [anonymousGift, setAnonymousGift] = useState(false);
  const [requirePhotoApproval, setRequirePhotoApproval] = useState(true);
  const [quantity, setQuantity] = useState(1);

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');

    axiosClient
      .get(`/storefront/products/${id}`)
      .then((res) => {
        if (!active) return;
        const data = res.data;
        setProduct(data);
        const firstVariant = data.variants?.[0] || null;
        setSelectedVariantId(firstVariant ? firstVariant.id : null);
        setActiveImage(firstVariant?.imageUrl || data.mainImageUrl || data.thumbnailUrl || '');
        setSelectedAddonIds([]);
        setGreetingMessage('');
        setBannerText('');
        setPrivateNote('');
        setAnonymousGift(false);
        setRequirePhotoApproval(true);
        setQuantity(1);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err.response?.data?.message || 'Không thể tải thông tin mẫu hoa này.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  // Phiên bản kích thước đang chọn
  const currentVariant = useMemo(() => {
    if (!product?.variants?.length) return null;
    return (
      product.variants.find((v) => v.id === selectedVariantId) || product.variants[0]
    );
  }, [product, selectedVariantId]);

  // Khi bấm chọn kích thước -> cập nhật ảnh minh họa tương ứng với kích thước đó
  const handleSelectVariant = (variant) => {
    setSelectedVariantId(variant.id);
    if (variant.imageUrl) {
      setActiveImage(variant.imageUrl);
    }
  };

  const toggleAddon = (addon) => {
    if (!addon.available) return;
    setSelectedAddonIds((prev) =>
      prev.includes(addon.id) ? prev.filter((item) => item !== addon.id) : [...prev, addon.id]
    );
  };

  // Tính tạm tính hiển thị trên UI (giá chính thức luôn được Backend tính lại khi thêm giỏ)
  const priceSummary = useMemo(() => {
    if (!product) return { flowerPrice: 0, addonsTotal: 0, unitTotal: 0, grandTotal: 0 };
    const flowerPrice = Number(currentVariant?.finalPrice ?? product.basePrice ?? 0);
    const addonsTotal = (product.addons || [])
      .filter((a) => selectedAddonIds.includes(a.id))
      .reduce((sum, a) => sum + Number(a.price || 0), 0);
    const unitTotal = flowerPrice + addonsTotal;
    return {
      flowerPrice,
      addonsTotal,
      unitTotal,
      grandTotal: unitTotal * quantity,
    };
  }, [product, currentVariant, selectedAddonIds, quantity]);

  // Danh sách dịp của thư viện lời chúc
  const occasionTabs = useMemo(() => {
    if (!product?.greetingTemplates?.length) return ['Tất cả'];
    const unique = Array.from(new Set(product.greetingTemplates.map((t) => t.occasion)));
    return ['Tất cả', ...unique];
  }, [product]);

  const filteredTemplates = useMemo(() => {
    if (!product?.greetingTemplates?.length) return [];
    if (selectedOccasionTab === 'Tất cả') return product.greetingTemplates;
    return product.greetingTemplates.filter((t) => t.occasion === selectedOccasionTab);
  }, [product, selectedOccasionTab]);

  // Gửi cấu hình tùy chỉnh lên Backend kiểm tra tồn kho, làm sạch & tính lại giá cuối cùng
  const handleAddToCart = async () => {
    if (!product || !product.acceptingOrders || submitting) return;

    setSubmitting(true);
    setToast(null);
    try {
      const payload = {
        productId: product.id,
        variantId: currentVariant?.id ?? null,
        quantity,
        addonIds: selectedAddonIds,
        greetingMessage: greetingMessage.slice(0, MAX_GREETING),
        bannerText: bannerText.slice(0, MAX_BANNER),
        privateNote: privateNote.slice(0, MAX_NOTE),
        anonymousGift,
        requirePhotoApproval,
      };

      const res = await axiosClient.post('/storefront/products/customize-validate', payload);
      const verifiedItem = res.data;

      const resolvedImg = resolveImageSrc(
        verifiedItem.imageUrl ||
          activeImage ||
          currentVariant?.imageUrl ||
          product.mainImageUrl ||
          product.thumbnailUrl
      );

      const chosenAddons =
        verifiedItem.selectedAddons ||
        (product.addons || []).filter((a) => selectedAddonIds.includes(a.id));

      const sizeLabel =
        verifiedItem.sizeName || currentVariant?.sizeName || 'Tiêu chuẩn';

      // Đồng bộ trực tiếp vào CartContext theo đúng tài khoản đang đăng nhập
      if (typeof cartCtx.addToCart === 'function') {
        cartCtx.addToCart({
          id: verifiedItem.productId,
          productId: verifiedItem.productId,
          cartItemKey: verifiedItem.cartItemKey,
          sku: verifiedItem.sku || product.sku,
          productName: verifiedItem.productName || product.name,
          name: `${verifiedItem.productName || product.name} (${sizeLabel})`,
          thumbnailUrl: resolvedImg,
          imageUrl: resolvedImg,
          variantId: verifiedItem.variantId ?? currentVariant?.id ?? null,
          sizeName: sizeLabel,
          variantName: sizeLabel,
          flowerUnitPrice: Number(verifiedItem.flowerUnitPrice ?? priceSummary.flowerPrice),
          unitPrice: Number(verifiedItem.unitTotalPrice ?? priceSummary.unitTotal),
          price: Number(verifiedItem.unitTotalPrice ?? priceSummary.unitTotal),
          quantity: Number(verifiedItem.quantity || quantity),
          selectedAddons: chosenAddons,
          addonIds: selectedAddonIds,
          greetingMessage: verifiedItem.greetingMessage ?? greetingMessage.slice(0, MAX_GREETING),
          bannerText: verifiedItem.bannerText ?? bannerText.slice(0, MAX_BANNER),
          privateNote: verifiedItem.privateNote ?? privateNote.slice(0, MAX_NOTE),
          anonymousGift: Boolean(verifiedItem.anonymousGift ?? anonymousGift),
          requirePhotoApproval: Boolean(verifiedItem.requirePhotoApproval ?? requirePhotoApproval),
          customization: verifiedItem,
        });
      }

      setToast({
        type: 'success',
        text: `Đã thêm "${verifiedItem.productName || product.name}" (${sizeLabel}) vào giỏ hàng • ${formatCurrency(verifiedItem.lineTotalPrice || priceSummary.grandTotal)}`,
      });
    } catch (err) {
      setToast({
        type: 'error',
        text: err.response?.data?.message || 'Không thể thêm vào giỏ hàng. Vui lòng kiểm tra lại số lượng.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-5 aspect-square rounded-3xl bg-[#E8DDCA]/70" />
          <div className="lg:col-span-7 space-y-4">
            <div className="h-8 bg-[#E8DDCA]/70 rounded-xl w-2/3" />
            <div className="h-6 bg-[#E8DDCA]/70 rounded-xl w-1/3" />
            <div className="h-32 bg-[#E8DDCA]/70 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !product) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-16 text-center space-y-4">
        <Flower2 className="w-12 h-12 text-[#77775A] mx-auto stroke-[1.3]" />
        <h2 className="font-doflorist text-3xl font-bold text-[#393A27]">
          {errorMsg || 'Không tìm thấy mẫu hoa'}
        </h2>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 bg-[#555638] text-[#F5EFE3] text-xs font-medium px-6 py-3 rounded-full"
        >
          Quay lại danh sách mẫu hoa
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Toast thông báo */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3.5 rounded-2xl shadow-2xl border text-xs font-medium flex items-center gap-2.5 ${
            toast.type === 'success'
              ? 'bg-[#393A27] text-[#F5EFE3] border-[#77775A]'
              : 'bg-red-900 text-white border-red-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Breadcrumb */}
      <nav className="text-xs text-[#77775A] flex flex-wrap items-center gap-1.5">
        <Link to="/" className="hover:text-[#393A27]">Trang chủ</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-[#393A27]">Bộ sưu tập hoa</Link>
        <span>/</span>
        <span className="text-[#393A27] font-semibold">{product.name}</span>
      </nav>

      {/* ==================== BỐ CỤC CHÍNH 2 CỘT ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* CỘT TRÁI: ALBUM ẢNH & CAM KẾT DỊCH VỤ */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <div className="relative aspect-square rounded-3xl overflow-hidden bg-[#FAF6EE] border border-[#E8DDCA] shadow-sm">
            <img
              src={resolveImageSrc(activeImage || product.mainImageUrl || product.thumbnailUrl)}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_FLOWER_SVG;
              }}
              alt={product.name}
              className="w-full h-full object-cover transition duration-500"
            />

            {product.badge && (
              <span
                className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-semibold text-white ${
                  product.badge === 'Mới' ? 'bg-[#555638]' : 'bg-[#D97B66]'
                }`}
              >
                {product.badge}
                {product.discountPercent ? ` -${product.discountPercent}%` : ''}
              </span>
            )}

            {/* Nhãn minh họa kích thước đang chọn */}
            {currentVariant && (
              <span className="absolute bottom-4 left-4 right-4 sm:right-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#393A27]/85 backdrop-blur-xs text-[#F5EFE3] text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5 text-[#E8DDCA]" />
                <span>Minh họa kích thước: {currentVariant.sizeName}</span>
              </span>
            )}
          </div>

          {/* Dải ảnh thu nhỏ Album */}
          {product.albumImages?.length > 1 && (
            <div className="grid grid-cols-4 gap-2.5">
              {product.albumImages.map((imgUrl, idx) => {
                const isSelected = activeImage === imgUrl;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(imgUrl)}
                    className={`aspect-square rounded-2xl overflow-hidden border-2 transition cursor-pointer ${
                      isSelected
                        ? 'border-[#555638] ring-2 ring-[#555638]/25'
                        : 'border-[#E8DDCA] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveImageSrc(imgUrl)}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_FLOWER_SVG;
                      }}
                      alt={`${product.name} ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* Khung cam kết chất lượng Do Florist */}
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 space-y-2.5 text-xs text-[#393A27]/85">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#555638] shrink-0" />
              <span>Hoa tươi tuyển chọn trong ngày, bảo hành độ tươi 3 ngày.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Camera className="w-4 h-4 text-[#555638] shrink-0" />
              <span>Gửi ảnh thành phẩm thực tế qua Zalo/Email trước khi giao.</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-[#555638] shrink-0" />
              <span>{product.deliveryEstimate} nội thành Đà Nẵng, giữ form nguyên vẹn.</span>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: THÔNG TIN CHI TIẾT & BỘ TÙY CHỈNH MÓN QUÀ */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Header sản phẩm: Tên, SKU, Trạng thái nhận đơn, Giá */}
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#77775A]">
                Mã SP: <strong className="text-[#393A27]">{product.sku}</strong> • {product.style} • {product.flowerType}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  product.acceptingOrders
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{product.orderStatusText}</span>
              </span>
            </div>

            <h1 className="font-doflorist text-3xl sm:text-4xl font-bold text-[#393A27] leading-tight">
              {product.name}
            </h1>

            {/* Giá cập nhật theo kích thước */}
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-bold text-[#B85D3B]">
                {formatCurrency(priceSummary.flowerPrice)}
              </span>
              {currentVariant?.originalPrice && (
                <span className="text-sm text-[#77775A] line-through">
                  {formatCurrency(currentVariant.originalPrice)}
                </span>
              )}
              <span className="text-xs text-[#77775A]">
                (Còn {product.stockQuantity} mẫu sẵn sàng hôm nay)
              </span>
            </div>

            <p className="text-xs sm:text-[13.5px] text-[#393A27]/85 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* 2. Chọn phiên bản kích thước (Tiêu chuẩn / Lớn / VIP) */}
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#393A27] uppercase tracking-wider">
                1. Chọn kích thước thiết kế
              </h2>
              <span className="text-xs text-[#77775A]">Ảnh tự động đổi theo kích thước</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {product.variants.map((variant) => {
                const selected = currentVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => handleSelectVariant(variant)}
                    className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                      selected
                        ? 'bg-[#EFE7D8] border-[#555638] ring-2 ring-[#555638]/20'
                        : 'bg-[#F5EFE3] border-[#E8DDCA] hover:border-[#555638]/60'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[#393A27]">{variant.sizeName}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#555638]" />}
                      </div>
                      <p className="text-[11px] text-[#393A27]/75 leading-snug">
                        {variant.description}
                      </p>
                    </div>

                    <div className="pt-2.5 mt-2 border-t border-[#E8DDCA] text-xs font-bold text-[#B85D3B]">
                      {Number(variant.extraPrice) === 0
                        ? formatCurrency(variant.finalPrice)
                        : `+${formatCurrency(variant.extraPrice)} (${formatCurrency(variant.finalPrice)})`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Sản phẩm mua kèm (Thiệp, Gấu bông, Socola, Bánh kem) */}
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#393A27] uppercase tracking-wider flex items-center gap-2">
                <Gift className="w-4 h-4 text-[#555638]" />
                <span>2. Quà tặng mua kèm (Tùy chọn nhiều món)</span>
              </h2>
              {selectedAddonIds.length > 0 && (
                <span className="text-xs font-semibold text-[#555638]">
                  Đã chọn {selectedAddonIds.length} món (+{formatCurrency(priceSummary.addonsTotal)})
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {product.addons.map((addon) => {
                const checked = selectedAddonIds.includes(addon.id);
                return (
                  <div
                    key={addon.id}
                    onClick={() => toggleAddon(addon)}
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition cursor-pointer ${
                      !addon.available
                        ? 'opacity-50 cursor-not-allowed bg-[#F5EFE3]'
                        : checked
                        ? 'bg-[#EFE7D8] border-[#555638]'
                        : 'bg-[#F5EFE3] border-[#E8DDCA] hover:border-[#555638]/60'
                    }`}
                  >
                    <img
                      src={resolveImageSrc(addon.imageUrl)}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_FLOWER_SVG;
                      }}
                      alt={addon.name}
                      className="w-14 h-14 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#393A27] line-clamp-1">
                        {addon.name}
                      </div>
                      <div className="text-[11px] text-[#77775A] line-clamp-1">
                        {addon.description}
                      </div>
                      <div className="text-xs font-bold text-[#B85D3B] mt-0.5">
                        +{formatCurrency(addon.price)}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!addon.available}
                      onChange={() => {}}
                      className="accent-[#555638] w-4 h-4 rounded shrink-0"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Khu vực Lời chúc, Băng rôn & Ghi chú riêng */}
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 space-y-5">
            <h2 className="text-sm font-bold text-[#393A27] uppercase tracking-wider flex items-center gap-2">
              <MessageSquareHeart className="w-4 h-4 text-[#555638]" />
              <span>3. Lời chúc, Băng rôn & Ghi chú gửi tiệm</span>
            </h2>

            {/* Thư viện lời chúc gợi ý */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#393A27]">
                  Chọn nhanh từ thư viện lời chúc:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {occasionTabs.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setSelectedOccasionTab(tab)}
                      className={`px-2.5 py-1 rounded-full text-[11px] border transition cursor-pointer ${
                        selectedOccasionTab === tab
                          ? 'bg-[#555638] text-[#F5EFE3] border-[#555638]'
                          : 'bg-[#F5EFE3] text-[#393A27] border-[#E8DDCA]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setGreetingMessage(tpl.content.slice(0, MAX_GREETING))}
                    className="p-2.5 rounded-xl bg-[#F5EFE3] hover:bg-[#EFE7D8] border border-[#E8DDCA] text-left transition cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-[#555638]">{tpl.title}</div>
                    <div className="text-[11px] text-[#393A27]/80 line-clamp-2 mt-0.5">
                      “{tpl.content}”
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Ô nhập lời chúc trên thiệp */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="font-semibold text-[#393A27]">Nội dung thiệp chúc mừng</label>
                <span className="text-[#77775A]">
                  {greetingMessage.length}/{MAX_GREETING}
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={MAX_GREETING}
                value={greetingMessage}
                onChange={(e) => setGreetingMessage(e.target.value)}
                placeholder="Nhập lời chúc bạn muốn in lên thiệp (hoặc chọn mẫu gợi ý phía trên)..."
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-2xl p-3 text-xs text-[#393A27] outline-none"
              />
            </div>

            {/* Ô nhập nội dung băng rôn */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="font-semibold text-[#393A27] flex items-center gap-1.5">
                  <Ribbon className="w-3.5 h-3.5 text-[#555638]" />
                  <span>Nội dung băng rôn (Dành cho lẵng / giỏ hoa chúc mừng)</span>
                </label>
                <span className="text-[#77775A]">
                  {bannerText.length}/{MAX_BANNER}
                </span>
              </div>
              <input
                type="text"
                maxLength={MAX_BANNER}
                value={bannerText}
                onChange={(e) => setBannerText(e.target.value)}
                placeholder="VD: Công ty ABC Chúc Mừng Khai Trương Hồng Phát..."
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-2xl px-3.5 py-2.5 text-xs text-[#393A27] outline-none"
              />
            </div>

            {/* Ghi chú riêng */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="font-semibold text-[#393A27]">Ghi chú riêng cho Florist / Giao hàng</label>
                <span className="text-[#77775A]">
                  {privateNote.length}/{MAX_NOTE}
                </span>
              </div>
              <input
                type="text"
                maxLength={MAX_NOTE}
                value={privateNote}
                onChange={(e) => setPrivateNote(e.target.value)}
                placeholder="VD: Gói giấy lụa kem nhạt, giao trước 17h30 tại sảnh lễ tân..."
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-2xl px-3.5 py-2.5 text-xs text-[#393A27] outline-none"
              />
            </div>

            {/* 5. Tùy chọn Gửi tặng ẩn danh & Duyệt ảnh thực tế */}
            <div className="pt-2 border-t border-[#E8DDCA] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#F5EFE3] border border-[#E8DDCA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymousGift}
                  onChange={(e) => setAnonymousGift(e.target.checked)}
                  className="accent-[#555638] w-4 h-4 mt-0.5 rounded"
                />
                <div className="text-xs">
                  <div className="font-bold text-[#393A27] flex items-center gap-1">
                    <EyeOff className="w-3.5 h-3.5 text-[#555638]" />
                    <span>Gửi tặng ẩn danh</span>
                  </div>
                  <p className="text-[11px] text-[#77775A] mt-0.5">
                    Bảo mật tên & SĐT người gửi trên thiệp và phiếu giao.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl bg-[#F5EFE3] border border-[#E8DDCA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requirePhotoApproval}
                  onChange={(e) => setRequirePhotoApproval(e.target.checked)}
                  className="accent-[#555638] w-4 h-4 mt-0.5 rounded"
                />
                <div className="text-xs">
                  <div className="font-bold text-[#393A27] flex items-center gap-1">
                    <Camera className="w-3.5 h-3.5 text-[#555638]" />
                    <span>Duyệt ảnh thực tế trước khi giao</span>
                  </div>
                  <p className="text-[11px] text-[#77775A] mt-0.5">
                    Nhận ảnh thành phẩm trước khi shipper rời tiệm.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* 6. Thanh Tổng tiền & Nút Thêm vào giỏ hàng */}
          <div className="bg-[#393A27] text-[#F5EFE3] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center justify-between sm:justify-start gap-4">
              {/* Chọn số lượng */}
              <div className="inline-flex items-center bg-[#555638] rounded-full p-1">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full hover:bg-[#393A27] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  disabled={quantity >= product.maxOrderQuantity}
                  onClick={() => setQuantity((q) => Math.min(product.maxOrderQuantity, q + 1))}
                  className="w-8 h-8 rounded-full hover:bg-[#393A27] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <div className="text-[11px] text-[#E8DDCA]/80">Tổng thanh toán dự kiến</div>
                <div className="text-xl sm:text-2xl font-bold text-[#F5EFE3]">
                  {formatCurrency(priceSummary.grandTotal)}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!product.acceptingOrders || submitting}
              onClick={handleAddToCart}
              className="inline-flex items-center justify-center gap-2 bg-[#F5EFE3] hover:bg-[#E8DDCA] disabled:opacity-50 text-[#393A27] font-bold text-xs sm:text-sm px-7 py-3.5 rounded-full transition cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                {!product.acceptingOrders
                  ? 'Tạm hết hoa trong ngày'
                  : submitting
                  ? 'Đang xác thực đơn...'
                  : 'Thêm vào giỏ hàng'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}