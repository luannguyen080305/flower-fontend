import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  EyeOff,
  Gift,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  User,
  Zap,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import axiosClient from "../../api/axiosClient";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

const SAVED_ADDRESS_KEY = "doflorist_saved_guest_address";
const CHECKOUT_VOUCHER_KEY = "doflorist_checkout_voucher";
const DEPOSIT_PERCENT = 30;
const FALLBACK_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><rect width='120' height='120' fill='%23EFE7D8'/><circle cx='60' cy='52' r='16' fill='%23D5C7AE'/><circle cx='60' cy='52' r='6' fill='%23555638'/></svg>";

const DEFAULT_DISTRICTS = {
  "Sơn Trà": 20000,
  "Hải Châu": 25000,
  "Ngũ Hành Sơn": 25000,
  "Thanh Khê": 30000,
  "Cẩm Lệ": 35000,
  "Liên Chiểu": 45000,
  "Hòa Vang": 60000,
};

const ORDER_STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PREPARING: "Đang bó hoa",
  WAITING_APPROVAL: "Chờ duyệt ảnh hoa",
  READY_FOR_DELIVERY: "Sẵn sàng giao",
  DELIVERING: "Đang giao hàng",
  COMPLETED: "Đã giao thành công",
  CANCELLED: "Đã hủy",
};

function resolveImageSrc(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) {
    return FALLBACK_SVG;
  }
  const url = rawUrl.trim();
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:")
  ) {
    return url;
  }
  if (url.startsWith("/uploads") || url.startsWith("/api/")) {
    const base = axiosClient.defaults?.baseURL || "http://localhost:8081/api";
    const origin = base.replace(/\/api\/?$/, "");
    return `${origin}${url}`;
  }
  return url;
}

function getVnDateOffsetYmd(offsetDays = 0) {
  const target = new Date(Date.now() + offsetDays * 86400000);
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(target);
  } catch {
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, "0");
    const day = String(target.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
}

function normalizePhone(raw) {
  const cleaned = String(raw || "").replace(/[\s.\-()]/g, "");
  return cleaned.startsWith("+84") ? "0" + cleaned.slice(3) : cleaned;
}

const isValidVnPhone = (raw) =>
  /^0(3|5|7|8|9)[0-9]{8}$/.test(normalizePhone(raw));
const formatMoney = (v) => `${Number(v || 0).toLocaleString("vi-VN")}đ`;

function calcDepositSplit(total) {
  const safeTotal = Math.max(0, Math.round(Number(total || 0)));
  const depositAmount = Math.round((safeTotal * DEPOSIT_PERCENT) / 100);
  return {
    totalAmount: safeTotal,
    depositAmount,
    remainingAmount: safeTotal - depositAmount,
  };
}

function toOrderItemPayload(item) {
  const rawAddons = Array.isArray(item.selectedAddons)
    ? item.selectedAddons
    : Array.isArray(item.addons)
      ? item.addons
      : Array.isArray(item.addonIds)
        ? item.addonIds.map((id) => ({ id, name: "", quantity: 1 }))
        : [];

  return {
    productId: item.productId || item.product?.id || item.id,
    variantId: item.variantId || item.variant?.id || null,
    productName:
      item.productName ||
      item.name ||
      item.product?.name ||
      "Mẫu hoa Do Florist",
    variantName:
      item.sizeName ||
      item.variantName ||
      item.variant?.variantName ||
      "Tiêu chuẩn",
    imageUrl:
      item.imageUrl ||
      item.thumbnailUrl ||
      item.image ||
      item.product?.thumbnailUrl ||
      item.product?.imageUrl ||
      null,
    quantity: Math.max(1, Number(item.quantity || item.qty || 1)),
    greetingMessage: item.greetingMessage || item.cardMessage || null,
    bannerText: item.bannerText || null,
    selectedAddons: rawAddons
      .filter((a) => a && (a.id ?? a.addonId) != null)
      .map((a) => ({
        id: a.id ?? a.addonId,
        name: a.name || "",
        quantity: Math.max(1, Number(a.quantity || 1)),
      })),
  };
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth?.() || {};
  const cartCtx = useCart?.() || {};

  const cart = useMemo(
    () =>
      Array.isArray(cartCtx.cartItems)
        ? cartCtx.cartItems
        : Array.isArray(cartCtx.cart)
          ? cartCtx.cart
          : [],
    [cartCtx.cartItems, cartCtx.cart],
  );

  const clearCartSafely = () => {
    if (typeof cartCtx.clearCart === "function") {
      cartCtx.clearCart();
    } else if (typeof cartCtx.setCartItems === "function") {
      cartCtx.setCartItems([]);
    }
  };

  const initialVoucher = () => {
    if (location.state?.voucherCode)
      return String(location.state.voucherCode).trim().toUpperCase();
    try {
      return (sessionStorage.getItem(CHECKOUT_VOUCHER_KEY) || "")
        .trim()
        .toUpperCase();
    } catch {
      return "";
    }
  };

  const [activeTab, setActiveTab] = useState("checkout");

  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");

  const [sameAsBuyer, setSameAsBuyer] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [district, setDistrict] = useState(
    location.state?.district || "Sơn Trà",
  );
  const [addressDetail, setAddressDetail] = useState("");
  const [recipientLat, setRecipientLat] = useState("");
  const [recipientLng, setRecipientLng] = useState("");
  const [useMapCoords, setUseMapCoords] = useState(false);

  const [deliveryNote, setDeliveryNote] = useState(() => {
    const notes = [];
    if (cart.some((i) => Boolean(i.requirePhotoApproval))) {
      notes.push("Yêu cầu chụp ảnh hoa hoàn thiện duyệt trước khi giao");
    }
    cart.forEach((i) => {
      const n = (i.privateNote || "").trim();
      if (n && !notes.includes(n)) notes.push(n);
    });
    return notes.join(" | ").slice(0, 300);
  });

  const [greetingMessage, setGreetingMessage] = useState(() => {
    const firstGreeting = cart.find((i) => i.greetingMessage || i.cardMessage);
    return firstGreeting?.greetingMessage || firstGreeting?.cardMessage || "";
  });

  const [isAnonymous, setIsAnonymous] = useState(() =>
    cart.some((i) => Boolean(i.anonymousGift)),
  );

  // Cố định duy nhất phương thức COD kèm cọc trước 30%
  const paymentMethod = "COD";

  const [saveAddressConsent, setSaveAddressConsent] = useState(false);
  const [hasSavedAddress, setHasSavedAddress] = useState(false);

  const [districts, setDistricts] = useState(DEFAULT_DISTRICTS);
  const [deliveryDate, setDeliveryDate] = useState(() => getVnDateOffsetYmd(0));
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [voucherInput, setVoucherInput] = useState(initialVoucher);
  const [appliedVoucherCode, setAppliedVoucherCode] = useState(initialVoucher);

  const [serverQuote, setServerQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [orderResult, setOrderResult] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [lookupCode, setLookupCode] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState("");

  const itemPayloads = useMemo(() => cart.map(toOrderItemPayload), [cart]);
  const quoteSplit = serverQuote
    ? calcDepositSplit(serverQuote.totalAmount)
    : null;
  const orderSplit = orderResult
    ? calcDepositSplit(orderResult.totalAmount)
    : null;
  const lookupSplit = lookupResult
    ? calcDepositSplit(lookupResult.totalAmount)
    : null;

  useEffect(() => {
    axiosClient
      .get("/storefront/checkout/districts")
      .then((res) => {
        if (res.data && Object.keys(res.data).length > 0) {
          setDistricts(res.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setBuyerName((prev) => prev || user.fullName || user.name || "");
      setBuyerPhone((prev) => prev || user.phone || "");
      setBuyerEmail((prev) => prev || user.email || "");
    }
    try {
      const raw = localStorage.getItem(SAVED_ADDRESS_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.consent === true) {
          setHasSavedAddress(true);
          setSaveAddressConsent(true);
          setBuyerName((p) => p || saved.buyerName || "");
          setBuyerPhone((p) => p || saved.buyerPhone || "");
          setBuyerEmail((p) => p || saved.buyerEmail || "");
          setRecipientName((p) => p || saved.recipientName || "");
          setRecipientPhone((p) => p || saved.recipientPhone || "");
          if (saved.district && !location.state?.district)
            setDistrict(saved.district);
          setAddressDetail((p) => p || saved.addressDetail || "");
        }
      }
    } catch {
      // Ignore parse error
    }
  }, [user, location.state?.district]);

  useEffect(() => {
    if (sameAsBuyer) {
      setRecipientName(buyerName);
      setRecipientPhone(buyerPhone);
    }
  }, [sameAsBuyer, buyerName, buyerPhone]);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setSelectedSlot("");
    axiosClient
      .get("/storefront/checkout/delivery-slots", {
        params: { date: deliveryDate },
      })
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setSlots(list);
        const firstAvailable = list.find((s) => s.available);
        if (firstAvailable) setSelectedSlot(firstAvailable.slotCode);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [deliveryDate]);

  const fetchQuote = useCallback(async () => {
    if (itemPayloads.length === 0) {
      setServerQuote(null);
      setQuoteError("");
      return null;
    }

    const bothCoordsProvided = recipientLat !== "" && recipientLng !== "";
    const payload = {
      district,
      recipientLat:
        useMapCoords && bothCoordsProvided ? Number(recipientLat) : null,
      recipientLng:
        useMapCoords && bothCoordsProvided ? Number(recipientLng) : null,
      voucherCode: appliedVoucherCode || null,
      items: itemPayloads,
    };

    setQuoteLoading(true);
    setQuoteError("");
    try {
      const res = await axiosClient.post("/storefront/checkout/quote", payload);
      setServerQuote(res.data);
      return res.data;
    } catch (err) {
      setServerQuote(null);
      setQuoteError(
        err.response?.data?.message ||
          "Không thể xác thực giá và tình trạng giỏ hàng từ máy chủ.",
      );
      return null;
    } finally {
      setQuoteLoading(false);
    }
  }, [
    itemPayloads,
    district,
    useMapCoords,
    recipientLat,
    recipientLng,
    appliedVoucherCode,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchQuote();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchQuote]);

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    setAppliedVoucherCode(code);
    try {
      if (code) {
        sessionStorage.setItem(CHECKOUT_VOUCHER_KEY, code);
      } else {
        sessionStorage.removeItem(CHECKOUT_VOUCHER_KEY);
      }
    } catch {
      // Ignore
    }
  };

  const handleGetCurrentGps = () => {
    if (!navigator.geolocation) {
      setQuoteError("Trình duyệt không hỗ trợ lấy vị trí GPS.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setRecipientLat(pos.coords.latitude.toFixed(6));
        setRecipientLng(pos.coords.longitude.toFixed(6));
        setUseMapCoords(true);
      },
      () =>
        setQuoteError(
          "Không thể lấy tọa độ GPS. Bạn có thể chọn quận/huyện thủ công.",
        ),
    );
  };

  const handleClearSavedAddress = () => {
    localStorage.removeItem(SAVED_ADDRESS_KEY);
    setHasSavedAddress(false);
    setSaveAddressConsent(false);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setFormError("");

    if (itemPayloads.length === 0) {
      setFormError("Giỏ hàng của bạn đang trống.");
      return;
    }
    if (!serverQuote || quoteError) {
      setFormError(
        quoteError ||
          "Chưa nhận được báo giá xác thực từ máy chủ. Vui lòng thử lại.",
      );
      return;
    }
    if (!serverQuote.allItemsAvailable) {
      setFormError(
        "Một số sản phẩm hoặc quà kèm hiện hết hàng. Vui lòng quay lại giỏ hàng để chỉnh sửa.",
      );
      return;
    }
    if (appliedVoucherCode && !serverQuote.voucherValid) {
      setFormError(
        serverQuote.voucherMessage || "Mã giảm giá hiện không hợp lệ.",
      );
      return;
    }
    if (!buyerName.trim() || !isValidVnPhone(buyerPhone)) {
      setFormError(
        "Vui lòng nhập đầy đủ họ tên và số điện thoại người đặt hợp lệ.",
      );
      return;
    }
    if (
      !recipientName.trim() ||
      !isValidVnPhone(recipientPhone) ||
      addressDetail.trim().length < 5
    ) {
      setFormError(
        "Vui lòng nhập đầy đủ tên, SĐT và địa chỉ chi tiết người nhận.",
      );
      return;
    }
    if (!selectedSlot) {
      setFormError("Vui lòng chọn khung giờ giao hàng khả dụng.");
      return;
    }

    const bothCoordsProvided = recipientLat !== "" && recipientLng !== "";
    setSubmitting(true);
    try {
      const payload = {
        buyerName: buyerName.trim(),
        buyerPhone: normalizePhone(buyerPhone),
        buyerEmail: buyerEmail.trim() || null,
        recipientName: recipientName.trim(),
        recipientPhone: normalizePhone(recipientPhone),
        district,
        addressDetail: addressDetail.trim(),
        recipientLat:
          useMapCoords && bothCoordsProvided ? Number(recipientLat) : null,
        recipientLng:
          useMapCoords && bothCoordsProvided ? Number(recipientLng) : null,
        deliveryNote: deliveryNote.trim() || null,
        greetingMessage: greetingMessage.trim() || null,
        isAnonymous,
        deliveryDate,
        deliverySlotCode: selectedSlot,
        voucherCode: serverQuote.voucherValid ? serverQuote.voucherCode : null,
        expectedTotalAmount: serverQuote.totalAmount,
        paymentMethod,
        otpVerificationToken: null,
        saveAddressConsent,
        items: itemPayloads,
      };

      const res = await axiosClient.post(
        "/storefront/checkout/orders",
        payload,
      );

      if (saveAddressConsent) {
        try {
          localStorage.setItem(
            SAVED_ADDRESS_KEY,
            JSON.stringify({
              consent: true,
              savedAt: new Date().toISOString(),
              buyerName: payload.buyerName,
              buyerPhone: payload.buyerPhone,
              buyerEmail: payload.buyerEmail || "",
              recipientName: payload.recipientName,
              recipientPhone: payload.recipientPhone,
              district: payload.district,
              addressDetail: payload.addressDetail,
            }),
          );
          setHasSavedAddress(true);
        } catch {
          // Ignore quota error
        }
      } else {
        localStorage.removeItem(SAVED_ADDRESS_KEY);
        setHasSavedAddress(false);
      }

      try {
        sessionStorage.removeItem(CHECKOUT_VOUCHER_KEY);
      } catch {
        // Ignore
      }

      setOrderResult(res.data);
      clearCartSafely();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err.response?.status === 409) {
        await fetchQuote();
      }
      setFormError(
        err.response?.data?.message ||
          "Tạo đơn hàng thất bại. Vui lòng kiểm tra lại thông tin.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupOrder = async (e) => {
    e.preventDefault();
    setLookupError("");
    setLookupResult(null);
    if (!lookupCode.trim() || !isValidVnPhone(lookupPhone)) {
      setLookupError(
        "Vui lòng nhập mã đơn hàng và số điện thoại đặt hàng hợp lệ.",
      );
      return;
    }
    setLookupLoading(true);
    try {
      const res = await axiosClient.get("/storefront/checkout/orders/lookup", {
        params: {
          orderCode: lookupCode.trim().toUpperCase(),
          phone: normalizePhone(lookupPhone),
        },
      });
      setLookupResult(res.data);
    } catch (err) {
      setLookupError(
        err.response?.data?.message || "Không tìm thấy đơn hàng phù hợp.",
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const copyOrderCode = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const renderOrderItemsList = (items = []) => (
    <div className="space-y-2.5">
      {items.map((item, idx) => (
        <div
          key={`${item.productId}-${item.variantId ?? "std"}-${idx}`}
          className="flex gap-3 border-b border-[#E8DDCA] last:border-b-0 pb-2.5 last:pb-0 text-xs"
        >
          <img
            src={resolveImageSrc(item.imageUrl)}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_SVG;
            }}
            alt={item.productName}
            className="w-12 h-12 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-0.5">
            <div className="font-semibold text-[#393A27] line-clamp-1">
              {item.productName}
            </div>
            <div className="text-[#77775A]">
              {item.variantName} • SL: {item.quantity} •{" "}
              {formatMoney(item.unitPrice)}
            </div>
            {item.selectedAddons?.length > 0 && (
              <div className="text-[11px] text-[#555638]">
                Quà kèm:{" "}
                {item.selectedAddons
                  .map((a) => `${a.name} (x${a.quantity})`)
                  .join(", ")}
              </div>
            )}
            {item.greetingMessage && (
              <div className="text-[11px] italic text-[#393A27]/80">
                Thiệp: “{item.greetingMessage}”
              </div>
            )}
            {item.bannerText && (
              <div className="text-[11px] text-[#393A27]/80">
                Băng rôn: {item.bannerText}
              </div>
            )}
          </div>
          <div className="font-bold text-[#B85D3B] shrink-0">
            {formatMoney(item.lineTotal)}
          </div>
        </div>
      ))}
    </div>
  );

  if (orderResult) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-8 text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="font-doflorist text-3xl sm:text-4xl font-bold text-[#393A27]">
            Đặt hoa thành công!
          </h1>
          <p className="text-sm text-[#77775A]">
            Cảm ơn <strong>{orderResult.buyerName}</strong> đã đặt hoa tại Do
            Florist. Cửa hàng tại{" "}
            <strong>43 Phó Đức Chính, Sơn Trà, Đà Nẵng</strong> sẽ liên hệ qua
            số <strong>{orderResult.buyerPhoneMasked}</strong> để xác nhận mẫu
            hoa và hướng dẫn đặt cọc trước khi giao.
          </p>

          <div className="bg-[#EFE7D8] border border-[#E8DDCA] rounded-2xl p-4 inline-flex items-center gap-3">
            <span className="text-xs text-[#77775A] uppercase tracking-wider">
              Mã đơn hàng:
            </span>
            <span className="text-lg font-bold text-[#393A27] tracking-wide">
              {orderResult.orderCode}
            </span>
            <button
              type="button"
              onClick={() => copyOrderCode(orderResult.orderCode)}
              className="p-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#555638] hover:text-[#F5EFE3] transition cursor-pointer"
              title="Sao chép mã đơn"
            >
              <Copy className="w-4 h-4" />
            </button>
            {copiedCode && (
              <span className="text-xs text-emerald-700 font-semibold">
                Đã chép!
              </span>
            )}
          </div>

          <div className="text-left bg-[#F5EFE3] border border-[#E8DDCA] rounded-2xl p-5 space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#77775A]">Người nhận:</span>
              <span className="font-semibold text-[#393A27]">
                {orderResult.recipientName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#77775A]">Địa chỉ giao:</span>
              <span className="font-semibold text-[#393A27] text-right">
                {orderResult.fullAddress}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#77775A]">Lịch giao:</span>
              <span className="font-semibold text-[#555638]">
                {orderResult.estimatedNote}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#77775A]">Hình thức gửi:</span>
              <span className="font-semibold text-[#393A27]">
                {orderResult.isAnonymous
                  ? "Ẩn danh người gửi"
                  : "Ghi rõ người gửi"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#77775A]">Thanh toán:</span>
              <span className="font-semibold text-[#393A27]">
                Thanh toán khi nhận hoa (COD) • Cọc trước {DEPOSIT_PERCENT}%
              </span>
            </div>
            <hr className="border-[#E8DDCA]" />
            {renderOrderItemsList(orderResult.items)}
            <hr className="border-[#E8DDCA]" />
            <div className="flex justify-between text-sm font-bold">
              <span>Tổng thanh toán:</span>
              <span className="text-[#B85D3B]">
                {formatMoney(orderResult.totalAmount)}
              </span>
            </div>
          </div>

          {orderSplit && (
            <div className="text-left bg-[#EFE7D8]/70 border border-dashed border-[#555638] rounded-2xl p-4 text-xs space-y-1.5">
              <div className="font-bold text-[#393A27]">
                Thông tin đặt cọc giữ đơn ({DEPOSIT_PERCENT}%):
              </div>
              <p>
                Số tiền cần cọc trước:{" "}
                <strong className="text-[#B85D3B]">
                  {formatMoney(orderSplit.depositAmount)}
                </strong>
              </p>
              <p>
                Còn lại thanh toán COD khi nhận hoa ({100 - DEPOSIT_PERCENT}%):{" "}
                <strong>{formatMoney(orderSplit.remainingAmount)}</strong>
              </p>
              <p className="text-[#77775A]">
                Nhân viên Do Florist sẽ liên hệ qua số{" "}
                <strong>{orderResult.buyerPhoneMasked}</strong> để xác nhận mẫu
                hoa và hướng dẫn đặt cọc trước khi cắm.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setLookupCode(orderResult.orderCode);
                setLookupPhone(buyerPhone);
                setOrderResult(null);
                setActiveTab("lookup");
              }}
              className="px-5 py-2.5 rounded-full border border-[#555638] text-[#555638] text-xs font-semibold hover:bg-[#EFE7D8] transition cursor-pointer"
            >
              Tra cứu trạng thái đơn
            </button>
            <Link
              to="/products"
              className="px-6 py-2.5 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-xs font-semibold transition"
            >
              Tiếp tục xem mẫu hoa
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-xs text-[#77775A] hover:text-[#393A27]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại giỏ hàng</span>
          </Link>
          <h1 className="font-doflorist text-3xl sm:text-4xl font-bold text-[#393A27]">
            Đặt hàng nhanh
          </h1>
          <p className="text-xs text-[#77775A]">
            Không cần tạo tài khoản • Giao nhanh từ 43 Phó Đức Chính, Sơn Trà,
            Đà Nẵng.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[#EFE7D8] border border-[#E8DDCA] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("checkout")}
            className={`px-4 py-2 rounded-full transition cursor-pointer ${
              activeTab === "checkout"
                ? "bg-[#555638] text-[#F5EFE3]"
                : "text-[#393A27]"
            }`}
          >
            Thông tin đặt hoa
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lookup")}
            className={`px-4 py-2 rounded-full transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === "lookup"
                ? "bg-[#555638] text-[#F5EFE3]"
                : "text-[#393A27]"
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Tra cứu đơn</span>
          </button>
        </div>
      </div>

      {activeTab === "lookup" ? (
        <div className="max-w-xl mx-auto bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-6 sm:p-8 space-y-5">
          <h2 className="font-doflorist text-2xl font-bold text-[#393A27]">
            Tra cứu đơn hàng bằng SĐT
          </h2>
          <form onSubmit={handleLookupOrder} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold mb-1.5">
                Mã đơn hàng *
              </label>
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="VD: DF261218-4821"
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3.5 py-2.5 outline-none focus:border-[#555638]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1.5">
                Số điện thoại người đặt *
              </label>
              <input
                type="tel"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="VD: 0901234567"
                className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3.5 py-2.5 outline-none focus:border-[#555638]"
              />
            </div>
            {lookupError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{lookupError}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={lookupLoading}
              className="w-full py-3 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {lookupLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>Kiểm tra trạng thái đơn</span>
            </button>
          </form>

          {lookupResult && (
            <div className="bg-[#EFE7D8] border border-[#E8DDCA] rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex justify-between font-bold text-sm">
                <span>Mã: {lookupResult.orderCode}</span>
                <span className="text-[#555638]">
                  {ORDER_STATUS_LABELS[lookupResult.orderStatus] ||
                    lookupResult.orderStatus}
                </span>
              </div>
              <div className="space-y-1">
                <p>
                  <strong>Người nhận:</strong> {lookupResult.recipientName}
                </p>
                <p>
                  <strong>Địa chỉ:</strong> {lookupResult.fullAddress}
                </p>
                <p>
                  <strong>Lịch giao:</strong> {lookupResult.estimatedNote}
                </p>
                <p>
                  <strong>Hình thức gửi:</strong>{" "}
                  {lookupResult.isAnonymous ? "Ẩn danh" : "Ghi rõ người gửi"}
                </p>
              </div>
              <hr className="border-[#E8DDCA]" />
              {renderOrderItemsList(lookupResult.items)}
              <hr className="border-[#E8DDCA]" />
              <div className="flex justify-between font-bold text-sm">
                <span>Tổng tiền:</span>
                <span className="text-[#B85D3B]">
                  {formatMoney(lookupResult.totalAmount)}
                </span>
              </div>
              {lookupSplit && (
                <div className="pt-1 space-y-1 text-[11.5px] text-[#393A27]/90">
                  <div className="flex justify-between">
                    <span>Cọc trước ({DEPOSIT_PERCENT}%):</span>
                    <span className="font-semibold text-[#555638]">
                      {formatMoney(lookupSplit.depositAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Còn lại thanh toán COD ({100 - DEPOSIT_PERCENT}%):
                    </span>
                    <span className="font-semibold">
                      {formatMoney(lookupSplit.remainingAmount)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : cart.length === 0 ? (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl p-12 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 text-[#77775A] mx-auto stroke-[1.3]" />
          <h2 className="font-doflorist text-2xl font-bold text-[#393A27]">
            Chưa có sản phẩm trong giỏ
          </h2>
          <p className="text-xs text-[#77775A]">
            Hãy chọn một mẫu hoa ưng ý trước khi tiến hành đặt hàng.
          </p>
          <button
            type="button"
            onClick={() => navigate("/products")}
            className="px-6 py-2.5 rounded-full bg-[#555638] text-[#F5EFE3] text-xs font-semibold cursor-pointer"
          >
            Xem bộ sưu tập hoa
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitOrder}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Người đặt */}
            <section className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-doflorist text-2xl font-bold text-[#393A27] flex items-center gap-2">
                  <User className="w-5 h-5 text-[#555638]" />
                  <span>1. Thông tin người đặt</span>
                </h2>
                {hasSavedAddress && (
                  <button
                    type="button"
                    onClick={handleClearSavedAddress}
                    className="text-[11px] text-[#B85D3B] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa địa chỉ đã lưu</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block font-semibold mb-1">
                    Họ tên người đặt *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Số điện thoại liên hệ *
                  </label>
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="0901 234 567"
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">
                    Email nhận thông báo (không bắt buộc)
                  </label>
                  <input
                    type="email"
                    maxLength={150}
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
              </div>
            </section>

            {/* 2. Người nhận & địa chỉ */}
            <section className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-doflorist text-2xl font-bold text-[#393A27] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#555638]" />
                  <span>2. Thông tin người nhận</span>
                </h2>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAsBuyer}
                    onChange={(e) => setSameAsBuyer(e.target.checked)}
                    className="accent-[#555638] w-4 h-4"
                  />
                  <span>Tôi tự nhận hoa</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block font-semibold mb-1">
                    Tên người nhận *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    disabled={sameAsBuyer}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Trần Thị B"
                    className="w-full bg-[#F5EFE3] disabled:opacity-70 border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Số điện thoại người nhận *
                  </label>
                  <input
                    type="tel"
                    required
                    disabled={sameAsBuyer}
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="0912 345 678"
                    className="w-full bg-[#F5EFE3] disabled:opacity-70 border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Quận / Huyện (Đà Nẵng) *
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none cursor-pointer"
                  >
                    {Object.entries(districts).map(([name, fee]) => (
                      <option key={name} value={name}>
                        {name} ({formatMoney(fee)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Số nhà, tên đường, phường *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={255}
                    value={addressDetail}
                    onChange={(e) => setAddressDetail(e.target.value)}
                    placeholder="VD: 120 Phạm Văn Đồng, Sơn Trà"
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
              </div>

              <div className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={useMapCoords}
                      onChange={(e) => setUseMapCoords(e.target.checked)}
                      className="accent-[#555638]"
                    />
                    <span>Tính phí theo khoảng cách bản đồ (Lat/Lng)</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleGetCurrentGps}
                    className="text-[11px] font-semibold text-[#555638] hover:underline cursor-pointer"
                  >
                    Lấy tọa độ hiện tại
                  </button>
                </div>
                {useMapCoords && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      value={recipientLat}
                      onChange={(e) => setRecipientLat(e.target.value)}
                      placeholder="Vĩ độ (VD: 16.0678)"
                      className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-lg px-3 py-1.5 outline-none"
                    />
                    <input
                      type="number"
                      step="any"
                      value={recipientLng}
                      onChange={(e) => setRecipientLng(e.target.value)}
                      placeholder="Kinh độ (VD: 108.2208)"
                      className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-lg px-3 py-1.5 outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-3 text-xs pt-1">
                <div>
                  <label className="block font-semibold mb-1">
                    Lời chúc chung trên thiệp (tối đa 500 ký tự)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={greetingMessage}
                    onChange={(e) => setGreetingMessage(e.target.value)}
                    placeholder="Chúc mừng sinh nhật thật rực rỡ và hạnh phúc..."
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2 outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Ghi chú giao hàng
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="Gọi trước 15 phút, gửi lễ tân nếu không nghe máy..."
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#EFE7D8]/70 border border-[#E8DDCA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="accent-[#555638] w-4 h-4"
                  />
                  <EyeOff className="w-4 h-4 text-[#555638] shrink-0" />
                  <span>
                    Gửi ẩn danh (không ghi tên và số điện thoại người đặt trên
                    thiệp/nhãn giao)
                  </span>
                </label>
                <label className="flex items-start gap-2.5 px-1 cursor-pointer text-[#393A27]/90">
                  <input
                    type="checkbox"
                    checked={saveAddressConsent}
                    onChange={(e) => setSaveAddressConsent(e.target.checked)}
                    className="accent-[#555638] w-4 h-4 mt-0.5"
                  />
                  <span>
                    Tôi đồng ý lưu thông tin địa chỉ này trên trình duyệt để đặt
                    hàng nhanh hơn ở lần sau.
                  </span>
                </label>
              </div>
            </section>

            {/* 3. Ngày & khung giờ giao */}
            <section className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="font-doflorist text-2xl font-bold text-[#393A27] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#555638]" />
                <span>3. Lịch giao hàng</span>
              </h2>

              <div className="text-xs max-w-xs">
                <label className="block font-semibold mb-1">
                  Ngày giao hoa *
                </label>
                <input
                  type="date"
                  min={getVnDateOffsetYmd(0)}
                  max={getVnDateOffsetYmd(30)}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                />
              </div>

              {loadingSlots ? (
                <div className="text-xs text-[#77775A] py-3 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang kiểm tra khung giờ trống...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {slots.map((slot) => {
                    const active = selectedSlot === slot.slotCode;
                    return (
                      <button
                        key={slot.slotCode}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot.slotCode)}
                        className={`text-left p-3 rounded-xl border transition ${
                          !slot.available
                            ? "bg-[#E8DDCA]/35 border-[#E8DDCA] text-[#77775A] cursor-not-allowed opacity-70"
                            : active
                              ? "bg-[#555638] text-[#F5EFE3] border-[#555638] shadow-xs cursor-pointer"
                              : "bg-[#F5EFE3] text-[#393A27] border-[#E8DDCA] hover:border-[#555638] cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span className="flex items-center gap-1.5">
                            {slot.express && <Zap className="w-3.5 h-3.5" />}
                            <span>{slot.label}</span>
                          </span>
                          {slot.available && (
                            <span
                              className={`text-[10px] ${active ? "text-[#E8DDCA]" : "text-emerald-700"}`}
                            >
                              Còn {slot.remaining} chỗ
                            </span>
                          )}
                        </div>
                        {!slot.available && slot.reason && (
                          <div className="text-[10.5px] mt-0.5 text-rose-700">
                            {slot.reason}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 4. Phương thức thanh toán (ẩn chuyển khoản, giữ duy nhất COD + cọc 30%) */}
            <section className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 sm:p-6 space-y-3 text-xs">
              <h2 className="font-doflorist text-2xl font-bold text-[#393A27] flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#555638]" />
                <span>4. Phương thức thanh toán</span>
              </h2>
              <div className="flex items-start gap-3 p-4 rounded-xl border bg-[#EFE7D8] border-[#555638]">
                <input
                  type="radio"
                  checked
                  readOnly
                  className="accent-[#555638] mt-0.5"
                />
                <div className="space-y-1">
                  <div className="font-bold text-[#393A27]">
                    Thanh toán khi nhận hoa (COD) — Cọc trước {DEPOSIT_PERCENT}%
                  </div>
                  <p className="text-[#77775A] leading-relaxed">
                    Quý khách đặt cọc trước <strong>{DEPOSIT_PERCENT}%</strong>{" "}
                    để tiệm giữ lịch và chuẩn bị hoa tươi. Phần còn lại (
                    <strong>{100 - DEPOSIT_PERCENT}%</strong>) thanh toán tiền
                    mặt trực tiếp cho nhân viên giao hàng khi kiểm tra nhận hoa.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* CỘT PHẢI: TÓM TẮT ĐƠN HÀNG */}
          <aside className="lg:col-span-5 bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 sm:p-6 space-y-4 sticky top-24">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-doflorist text-2xl font-bold text-[#393A27]">
                Tóm tắt đơn (
                {cart.reduce((s, i) => s + Number(i.quantity || i.qty || 1), 0)}
                )
              </h2>
              <Link
                to="/cart"
                className="text-xs font-semibold text-[#555638] hover:underline flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Sửa giỏ</span>
              </Link>
            </div>

            {quoteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{quoteError}</span>
              </div>
            )}

            {serverQuote?.warnings?.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
                {serverQuote.warnings.map((w, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="max-h-80 overflow-y-auto pr-1 space-y-3">
              {(serverQuote?.items || itemPayloads).map((item, idx) => (
                <div
                  key={`${item.productId}-${item.variantId ?? "std"}-${idx}`}
                  className={`flex gap-3 border-b border-[#E8DDCA] pb-3 ${
                    item.available === false ? "opacity-65" : ""
                  }`}
                >
                  <img
                    src={resolveImageSrc(item.imageUrl)}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_SVG;
                    }}
                    alt={item.productName}
                    className="w-16 h-16 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
                  />
                  <div className="flex-1 min-w-0 text-xs space-y-1">
                    <div className="font-semibold text-[#393A27] line-clamp-1">
                      {item.productName}
                    </div>
                    <div className="text-[#77775A]">
                      Size: {item.variantName || "Tiêu chuẩn"} • SL:{" "}
                      {item.quantity}
                    </div>
                    {item.selectedAddons?.length > 0 && (
                      <div className="text-[11px] text-[#555638] flex items-start gap-1">
                        <Gift className="w-3 h-3 shrink-0 mt-0.5" />
                        <span>
                          {item.selectedAddons
                            .map((a) => `${a.name} x${a.quantity}`)
                            .join(", ")}
                        </span>
                      </div>
                    )}
                    {item.greetingMessage && (
                      <div className="text-[11px] italic text-[#393A27]/80 flex items-start gap-1">
                        <MessageSquare className="w-3 h-3 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">
                          “{item.greetingMessage}”
                        </span>
                      </div>
                    )}
                    {item.bannerText && (
                      <div className="text-[11px] text-[#393A27]/80">
                        Băng rôn: {item.bannerText}
                      </div>
                    )}
                    {item.stockMessage && (
                      <div className="text-[11px] font-semibold text-rose-600">
                        {item.stockMessage}
                      </div>
                    )}
                    <div className="font-bold text-[#B85D3B]">
                      {item.lineTotal != null
                        ? formatMoney(item.lineTotal)
                        : "Đang tính giá..."}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#77775A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) =>
                      setVoucherInput(e.target.value.toUpperCase())
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleApplyVoucher();
                      }
                    }}
                    placeholder="Mã giảm giá (VD: DOFLORIST50)"
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl py-2 pl-9 pr-3 outline-none focus:border-[#555638]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyVoucher}
                  className="px-4 py-2 rounded-xl bg-[#EFE7D8] hover:bg-[#555638] hover:text-[#F5EFE3] font-semibold transition cursor-pointer"
                >
                  Áp dụng
                </button>
              </div>
              {serverQuote?.voucherMessage && (
                <p
                  className={`text-[11px] font-medium ${
                    serverQuote.voucherValid
                      ? "text-emerald-700"
                      : "text-rose-600"
                  }`}
                >
                  {serverQuote.voucherMessage}
                </p>
              )}
            </div>

            <div className="space-y-2 text-xs border-t border-[#E8DDCA] pt-4">
              {quoteLoading && (
                <div className="text-[11px] text-[#77775A] flex items-center gap-1.5 pb-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang xác thực giá với máy chủ...</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#77775A]">Tạm tính hoa & quà kèm:</span>
                <span className="font-semibold">
                  {serverQuote ? formatMoney(serverQuote.subtotalAmount) : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#77775A] flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Phí giao ({serverQuote?.district || district})</span>
                </span>
                <span className="font-semibold">
                  {!serverQuote
                    ? "—"
                    : serverQuote.freeShippingApplied
                      ? "Miễn phí"
                      : formatMoney(serverQuote.shippingFee)}
                </span>
              </div>
              {serverQuote?.shippingNote && (
                <div className="text-[10.5px] text-[#77775A] italic">
                  {serverQuote.shippingNote}
                </div>
              )}
              {serverQuote?.voucherValid &&
                Number(serverQuote.discountAmount) > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Giảm giá ({serverQuote.voucherCode}):</span>
                    <span>-{formatMoney(serverQuote.discountAmount)}</span>
                  </div>
                )}
              <div className="flex justify-between text-base font-bold border-t border-[#E8DDCA] pt-3">
                <span>Tổng thanh toán:</span>
                <span className="text-[#B85D3B]">
                  {serverQuote ? formatMoney(serverQuote.totalAmount) : "—"}
                </span>
              </div>

              {quoteSplit && (
                <div className="bg-[#EFE7D8]/70 border border-[#E8DDCA] rounded-xl p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold text-[#555638]">
                    <span>Cọc trước ({DEPOSIT_PERCENT}%) để giữ đơn:</span>
                    <span>{formatMoney(quoteSplit.depositAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[#393A27]">
                    <span>
                      Còn lại thanh toán COD ({100 - DEPOSIT_PERCENT}%):
                    </span>
                    <span className="font-semibold">
                      {formatMoney(quoteSplit.remainingAmount)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={
                submitting ||
                quoteLoading ||
                !serverQuote ||
                !!quoteError ||
                !serverQuote.allItemsAvailable
              }
              className="w-full py-3.5 rounded-full bg-[#555638] hover:bg-[#393A27] disabled:opacity-50 text-[#F5EFE3] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>
                {submitting ? "Đang tạo đơn hàng..." : "Xác nhận đặt hoa"}
              </span>
            </button>
            <p className="text-[10.5px] text-center text-[#77775A]">
              Đơn giá, quà kèm, voucher và phí giao luôn được xác thực lại tại
              máy chủ khi tạo đơn.
            </p>
          </aside>
        </form>
      )}
    </div>
  );
}
