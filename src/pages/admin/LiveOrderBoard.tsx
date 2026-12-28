import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { useSearchParams } from "react-router-dom";
import axiosClient from "../../api/axiosClient";
import AdminOrderMediaBox from "../../components/AdminOrderMediaBox";
import {
  Search,
  LayoutGrid,
  List,
  Clock,
  AlertTriangle,
  XCircle,
  Volume2,
  VolumeX,
  RefreshCw,
  Eye,
  ArrowRight,
  Zap,
  ShieldCheck,
  History,
  CreditCard,
  Phone,
  MapPin,
  FileText,
  CheckCircle2,
  Banknote,
  Loader2,
  Flower2,
} from "lucide-react";

interface OrderBoardItem {
  id: number;
  orderCode: string;
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  shippingAddress: string;
  deliveryTime: string;
  createdAt: string;
  finalAmount: number;
  depositAmount?: number;
  remainingAmount?: number;
  depositStatus?: "UNPAID" | "PAID" | "WAIVED" | string;
  depositPaidAt?: string | null;
  paymentMethod: "VIETQR" | "COD";
  paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
  status: OrderStatusKey;
  deliveryType: "FAST_90M" | "PRE_ORDER_3H";
  requirePhotoPreview: boolean;
  isAnonymous: boolean;
  cardMessage?: string;
  bannerMessage?: string;
  slaRemainingMinutes: number;
  slaLevel: "OVERDUE" | "URGENT" | "WARNING" | "NORMAL" | "COMPLETED";
  itemCount: number;
  itemsSummary: string;
  allowedNextStatuses: OrderStatusKey[];
}

interface OrderDetailData {
  summary: OrderBoardItem;
  totalAmount: number;
  shippingFee: number;
  discountAmount: number;
  items: {
    id: number;
    productId: number;
    productName: string;
    thumbnailUrl?: string;
    variantName: string;
    quantity: number;
    priceAtPurchase: number;
    lineTotal: number;
  }[];
  logs: {
    id: number;
    fromStatus: string | null;
    toStatus: string;
    changedByName: string;
    changedByRole: string;
    note: string;
    createdAt: string;
  }[];
}

type OrderStatusKey =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "WAITING_APPROVAL"
  | "READY_FOR_DELIVERY"
  | "DELIVERING"
  | "COMPLETED"
  | "CANCELLED";

const KANBAN_COLUMNS: {
  key: OrderStatusKey;
  label: string;
  badgeClass: string;
  headerBg: string;
}[] = [
  {
    key: "PENDING",
    label: "Chờ xác nhận",
    badgeClass: "bg-amber-100 text-amber-800",
    headerBg: "border-amber-500",
  },
  {
    key: "CONFIRMED",
    label: "Đã xác nhận",
    badgeClass: "bg-sky-100 text-sky-800",
    headerBg: "border-sky-500",
  },
  {
    key: "PREPARING",
    label: "Đang cắm",
    badgeClass: "bg-indigo-100 text-indigo-800",
    headerBg: "border-indigo-500",
  },
  {
    key: "WAITING_APPROVAL",
    label: "Chờ duyệt ảnh",
    badgeClass: "bg-purple-100 text-purple-800",
    headerBg: "border-purple-500",
  },
  {
    key: "READY_FOR_DELIVERY",
    label: "Chờ giao",
    badgeClass: "bg-cyan-100 text-cyan-800",
    headerBg: "border-cyan-500",
  },
  {
    key: "DELIVERING",
    label: "Đang giao",
    badgeClass: "bg-blue-100 text-blue-800",
    headerBg: "border-blue-500",
  },
  {
    key: "COMPLETED",
    label: "Hoàn tất",
    badgeClass: "bg-emerald-100 text-emerald-800",
    headerBg: "border-emerald-600",
  },
  {
    key: "CANCELLED",
    label: "Đã hủy",
    badgeClass: "bg-rose-100 text-rose-800",
    headerBg: "border-rose-500",
  },
];

const STATUS_LABELS: Record<OrderStatusKey, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PREPARING: "Đang cắm",
  WAITING_APPROVAL: "Chờ duyệt ảnh",
  READY_FOR_DELIVERY: "Chờ giao",
  DELIVERING: "Đang giao",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
};

const FALLBACK_IMAGE = "/img/bouquet-login.jpg";

const BACKEND_ORIGIN = (() => {
  const base = axiosClient?.defaults?.baseURL || "";
  if (/^https?:\/\//i.test(base)) {
    try {
      return new URL(base).origin;
    } catch {
      return "";
    }
  }
  return "";
})();

function resolveImageUrl(rawUrl?: string | null): string {
  if (typeof rawUrl !== "string") return FALLBACK_IMAGE;
  const url = rawUrl.trim();
  if (!url || url === "null" || url === "undefined") return FALLBACK_IMAGE;
  if (/^(https?:\/\/|data:image\/|blob:)/i.test(url)) return url;
  if (/^[a-zA-Z]:[\\/]/.test(url) || url.startsWith("file://")) {
    return FALLBACK_IMAGE;
  }
  if (url.startsWith("/uploads/") || url.startsWith("/api/")) {
    return `${BACKEND_ORIGIN}${url}`;
  }
  if (url.startsWith("uploads/")) {
    return `${BACKEND_ORIGIN}/${url}`;
  }
  return url.startsWith("/") ? url : `/${url}`;
}

const OrderItemThumbnail: React.FC<{
  src?: string | null;
  alt: string;
}> = ({ src, alt }) => {
  const [imgSrc, setImgSrc] = useState<string>(() => resolveImageUrl(src));
  const [failedAll, setFailedAll] = useState<boolean>(false);

  useEffect(() => {
    setImgSrc(resolveImageUrl(src));
    setFailedAll(false);
  }, [src]);

  if (failedAll || !imgSrc) {
    return (
      <div
        className="w-10 h-10 rounded-lg border border-[#e3dacb] bg-[#efe7da] text-[#7a7656] flex items-center justify-center shrink-0"
        title={alt}
      >
        <Flower2 className="w-5 h-5 stroke-[1.5]" />
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (imgSrc !== FALLBACK_IMAGE) {
          setImgSrc(FALLBACK_IMAGE);
        } else {
          setFailedAll(true);
        }
      }}
      className="w-10 h-10 rounded-lg object-cover border border-[#e3dacb] bg-[#efe7da] shrink-0"
    />
  );
};

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    Number(val || 0),
  );

const formatTime = (iso?: string | null) => {
  if (!iso) return "--:--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return (
    d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
    " " +
    d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })
  );
};

// Đồng bộ thông tin tiền cọc 30% / còn lại COD 70% (ưu tiên số từ Backend, fallback tính tạm nếu thiếu)
function resolveDepositInfo(order: OrderBoardItem) {
  const finalAmount = Math.max(0, Math.round(Number(order.finalAmount || 0)));
  const rawStatus = (order.depositStatus || "UNPAID").toUpperCase();
  const isWaived = rawStatus === "WAIVED";
  const isCod = order.paymentMethod === "COD";

  const hasStoredDeposit =
    order.depositAmount != null && Number(order.depositAmount) > 0;
  const depositAmount = hasStoredDeposit
    ? Math.round(Number(order.depositAmount))
    : isCod && !isWaived
      ? Math.round(finalAmount * 0.3)
      : 0;

  const remainingAmount =
    hasStoredDeposit &&
    order.remainingAmount != null &&
    Number(order.remainingAmount) >= 0
      ? Math.round(Number(order.remainingAmount))
      : Math.max(0, finalAmount - depositAmount);

  const hasDeposit = depositAmount > 0 && !isWaived;
  const isDepositPaid = order.paymentStatus === "PAID" || rawStatus === "PAID";

  return {
    finalAmount,
    depositAmount,
    remainingAmount,
    hasDeposit,
    isDepositPaid,
    isWaived,
    depositPaidAt: order.depositPaidAt || null,
  };
}

// Đồng hồ đếm ngược SLA 90 phút chạy từng giây
const SlaCountdownBadge: React.FC<{
  order: OrderBoardItem;
  nowTick: number;
}> = ({ order, nowTick }) => {
  if (order.status === "COMPLETED" || order.status === "CANCELLED") {
    return null;
  }

  const deadlineMs = new Date(order.deliveryTime).getTime();
  const diffSec = Math.floor((deadlineMs - nowTick) / 1000);
  const isOverdue = diffSec < 0;
  const absSec = Math.abs(diffSec);
  const mins = Math.floor(absSec / 60);
  const secs = absSec % 60;
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  if (isOverdue) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white animate-pulse">
        <AlertTriangle className="w-3 h-3" />
        Trễ {mins}p {secs}s
      </span>
    );
  }

  if (mins <= 30) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white">
        <Clock className="w-3 h-3" />
        Gấp: {formatted}
      </span>
    );
  }

  if (order.deliveryType === "FAST_90M") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
        <Zap className="w-3 h-3 text-rose-500" />
        SLA 90p: {formatted}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#efe7da] text-[#555236]">
      <Clock className="w-3 h-3" />
      Giao: {formatTime(order.deliveryTime)}
    </span>
  );
};

export default function LiveOrderBoard() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [orders, setOrders] = useState<OrderBoardItem[]>([]);
  const [viewMode, setViewMode] = useState<"KANBAN" | "TABLE">("KANBAN");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Bộ lọc (đồng bộ nếu điều hướng từ Dashboard sang)
  const [keyword, setKeyword] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterStatus, setFilterStatus] = useState(() => {
    const st = searchParams.get("status");
    return st && st !== "PROCESSING" ? st : "ALL";
  });
  const [filterPayment, setFilterPayment] = useState("ALL");
  const [filterDeliveryType, setFilterDeliveryType] = useState("ALL");

  // Đồng hồ tick 1s cho SLA
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  // Kéo thả Kanban
  const [draggedOrder, setDraggedOrder] = useState<OrderBoardItem | null>(null);

  // Modal chi tiết & Modal hủy đơn
  const [selectedDetail, setSelectedDetail] = useState<OrderDetailData | null>(
    null,
  );
  const [cancelTarget, setCancelTarget] = useState<OrderBoardItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  // Trạng thái đang gọi API xác nhận cọc / thanh toán
  const [depositBusyId, setDepositBusyId] = useState<number | null>(null);
  const [paymentBusyId, setPaymentBusyId] = useState<number | null>(null);

  // Thông báo & âm thanh đơn mới từ server
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [newOrderBanner, setNewOrderBanner] = useState<string | null>(null);
  const lastKnownOrderIdRef = useRef<number | null>(null);

  const playNewOrderChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const notes = [587.33, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          ctx.currentTime + idx * 0.16 + 0.45,
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.16);
        osc.stop(ctx.currentTime + idx * 0.16 + 0.45);
      });
    } catch {
      // Bỏ qua nếu trình duyệt chặn autoplay audio
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params: Record<string, string> = {};
      if (keyword.trim()) params.keyword = keyword.trim();
      if (filterDate) params.date = filterDate;
      if (filterStatus !== "ALL") params.status = filterStatus;
      if (filterPayment !== "ALL") params.paymentStatus = filterPayment;
      if (filterDeliveryType !== "ALL")
        params.deliveryType = filterDeliveryType;

      const res = await axiosClient.get<OrderBoardItem[]>(
        "/admin/live-orders",
        { params },
      );
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        "Không thể tải danh sách đơn hàng từ máy chủ. Kiểm tra lại Backend hoặc quyền truy cập.";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }, [keyword, filterDate, filterStatus, filterPayment, filterDeliveryType]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Mở sẵn chi tiết đơn hàng nếu từ Dashboard bấm "Đi tới xử lý đơn này" (?highlight=id)
  useEffect(() => {
    const highlightId = searchParams.get("highlight");
    if (highlightId) {
      handleOpenDetail(Number(highlightId));
      searchParams.delete("highlight");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Tick đồng hồ mỗi giây
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Kiểm tra đơn mới từ Server mỗi 10 giây
  useEffect(() => {
    const checkSync = async () => {
      try {
        const res = await axiosClient.get<{
          latestOrderId: number;
          latestOrderCode: string;
          pendingCount: number;
        }>("/admin/live-orders/sync-check");

        const serverLatestId = res.data.latestOrderId || 0;
        if (lastKnownOrderIdRef.current === null) {
          lastKnownOrderIdRef.current = serverLatestId;
          return;
        }

        if (serverLatestId > lastKnownOrderIdRef.current) {
          lastKnownOrderIdRef.current = serverLatestId;
          setNewOrderBanner(
            `Có đơn hàng mới từ hệ thống: #${res.data.latestOrderCode}`,
          );
          if (soundEnabled) {
            playNewOrderChime();
          }
          fetchOrders();
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời khi polling
      }
    };

    checkSync();
    const poll = setInterval(checkSync, 10000);
    return () => clearInterval(poll);
  }, [soundEnabled, playNewOrderChime, fetchOrders]);

  const handleOpenDetail = async (orderId: number) => {
    try {
      const res = await axiosClient.get<OrderDetailData>(
        `/admin/live-orders/${orderId}`,
      );
      setSelectedDetail(res.data);
    } catch {
      alert("Không thể tải chi tiết đơn hàng.");
    }
  };

  const handleTransitionStatus = async (
    order: OrderBoardItem,
    targetStatus: OrderStatusKey,
    note?: string,
  ) => {
    if (targetStatus === "CANCELLED" && !note) {
      setCancelTarget(order);
      setCancelReason("");
      return;
    }

    try {
      await axiosClient.patch(`/admin/live-orders/${order.id}/status`, {
        targetStatus,
        note: note || "",
      });
      await fetchOrders();
      if (selectedDetail && selectedDetail.summary.id === order.id) {
        await handleOpenDetail(order.id);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Không thể cập nhật trạng thái đơn hàng.";
      alert(msg);
    }
  };

  const handleConfirmDeposit = async (orderId: number) => {
    setDepositBusyId(orderId);
    try {
      await axiosClient.patch(`/admin/live-orders/${orderId}/confirm-deposit`);
      await fetchOrders();
      if (selectedDetail && selectedDetail.summary.id === orderId) {
        await handleOpenDetail(orderId);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
        "Không thể xác nhận thu tiền cọc. Kiểm tra lại quyền ADMIN hoặc Backend.";
      alert(msg);
    } finally {
      setDepositBusyId(null);
    }
  };

  const handleConfirmPayment = async (orderId: number) => {
    setPaymentBusyId(orderId);
    try {
      await axiosClient.patch(`/admin/live-orders/${orderId}/confirm-payment`);
      await fetchOrders();
      if (selectedDetail && selectedDetail.summary.id === orderId) {
        await handleOpenDetail(orderId);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Bạn không có quyền xác nhận thanh toán.";
      alert(msg);
    } finally {
      setPaymentBusyId(null);
    }
  };

  const ordersByColumn = useMemo(() => {
    const map: Record<OrderStatusKey, OrderBoardItem[]> = {
      PENDING: [],
      CONFIRMED: [],
      PREPARING: [],
      WAITING_APPROVAL: [],
      READY_FOR_DELIVERY: [],
      DELIVERING: [],
      COMPLETED: [],
      CANCELLED: [],
    };
    orders.forEach((o) => {
      if (map[o.status]) {
        map[o.status].push(o);
      }
    });
    return map;
  }, [orders]);

  const selectedDeposit = selectedDetail
    ? resolveDepositInfo(selectedDetail.summary)
    : null;
  const canConfirmOrderMoney =
    selectedDetail != null &&
    selectedDetail.summary.status !== "CANCELLED" &&
    selectedDetail.summary.paymentStatus === "UNPAID";

  return (
    <div className="space-y-5">
      {/* Header & Nút điều khiển */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#f8f3eb] p-5 rounded-2xl border border-[#e3dacb] shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Live Order Board – Điều phối đơn hàng
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Tự động đồng bộ từ máy chủ • Ưu tiên đơn giao nhanh 90p lên đầu •
            Ghi nhật ký mọi thao tác
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setSoundEnabled((prev) => !prev);
              if (!soundEnabled) playNewOrderChime();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              soundEnabled
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-[#fcfaf6] text-[#6e6b4b] border-[#dcd2c0]"
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            {soundEnabled ? "Chuông báo: BẬT" : "Chuông báo: TẮT"}
          </button>

          <button
            onClick={fetchOrders}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#fcfaf6] border border-[#dcd2c0] text-[#585535] hover:bg-[#efe7da] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Làm mới
          </button>

          <div className="inline-flex rounded-xl border border-[#dcd2c0] p-1 bg-[#efe7da]">
            <button
              onClick={() => setViewMode("KANBAN")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "KANBAN"
                  ? "bg-[#585535] text-white shadow-2xs"
                  : "text-[#555236]"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Kanban (8 cột)
            </button>
            <button
              onClick={() => setViewMode("TABLE")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === "TABLE"
                  ? "bg-[#585535] text-white shadow-2xs"
                  : "text-[#555236]"
              }`}
            >
              <List className="w-4 h-4" />
              Bảng dữ liệu
            </button>
          </div>
        </div>
      </div>

      {/* Hiển thị lỗi API nếu có */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl">
          {errorMsg}
        </div>
      )}

      {/* Banner thông báo đơn mới xác nhận từ Server */}
      {newOrderBanner && (
        <div className="flex items-center justify-between bg-[#585535] text-white px-4 py-3 rounded-xl shadow-md">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Zap className="w-5 h-5 animate-bounce text-amber-300" />
            {newOrderBanner}
          </div>
          <button
            onClick={() => setNewOrderBanner(null)}
            className="text-xs bg-white/15 hover:bg-white/25 px-3 py-1 rounded-lg cursor-pointer"
          >
            Đã xem
          </button>
        </div>
      )}

      {/* Thanh tìm kiếm & bộ lọc */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm mã đơn (FC2001), tên khách, SĐT..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922] focus:outline-none focus:border-[#585535]"
          />
        </div>

        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922] focus:outline-none focus:border-[#585535]"
        />

        <select
          value={filterPayment}
          onChange={(e) => setFilterPayment(e.target.value)}
          className="px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
        >
          <option value="ALL">Tất cả thanh toán</option>
          <option value="PAID">Đã thanh toán (PAID)</option>
          <option value="UNPAID">Chưa thanh toán (UNPAID)</option>
          <option value="REFUNDED">Đã hoàn tiền</option>
        </select>

        <div className="flex gap-2">
          <select
            value={filterDeliveryType}
            onChange={(e) => setFilterDeliveryType(e.target.value)}
            className="w-full px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
          >
            <option value="ALL">Loại giao hàng</option>
            <option value="FAST_90M">⚡ Giao nhanh 90p</option>
            <option value="PRE_ORDER_3H">🕒 Đặt trước / Tiêu chuẩn</option>
          </select>

          {viewMode === "TABLE" && (
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
            >
              <option value="ALL">Tất cả trạng thái</option>
              {KANBAN_COLUMNS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* CHẾ ĐỘ 1: KANBAN 8 CỘT KÉO THẢ */}
      {viewMode === "KANBAN" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {KANBAN_COLUMNS.map((col) => {
            const colOrders = ordersByColumn[col.key] || [];
            const canDropHere = draggedOrder
              ? draggedOrder.allowedNextStatuses.includes(col.key)
              : false;

            return (
              <div
                key={col.key}
                onDragOver={(e) => {
                  if (canDropHere) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedOrder && canDropHere) {
                    handleTransitionStatus(draggedOrder, col.key);
                  }
                  setDraggedOrder(null);
                }}
                className={`min-w-[300px] w-[300px] flex-shrink-0 rounded-2xl bg-[#f8f3eb] border border-[#e3dacb] border-t-4 ${col.headerBg} p-3 flex flex-col max-h-[75vh] transition ${
                  draggedOrder
                    ? canDropHere
                      ? "ring-2 ring-[#585535] bg-[#efe7da]"
                      : "opacity-65"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="font-bold text-sm text-[#3b3922]">
                    {col.label}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${col.badgeClass}`}
                  >
                    {colOrders.length}
                  </span>
                </div>

                <div className="space-y-3 overflow-y-auto pr-1 flex-1">
                  {colOrders.map((order) => {
                    const primaryNext = order.allowedNextStatuses.find(
                      (s) => s !== "CANCELLED",
                    );
                    const canCancel =
                      order.allowedNextStatuses.includes("CANCELLED");
                    const deposit = resolveDepositInfo(order);
                    const cardAlertBorder =
                      order.slaLevel === "OVERDUE"
                        ? "border-red-500 ring-1 ring-red-300 bg-red-50/60"
                        : order.slaLevel === "URGENT"
                          ? "border-amber-400 bg-amber-50/60"
                          : "border-[#dcd2c0] bg-[#fcfaf6]";

                    return (
                      <div
                        key={order.id}
                        draggable={order.allowedNextStatuses.length > 0}
                        onDragStart={() => setDraggedOrder(order)}
                        onDragEnd={() => setDraggedOrder(null)}
                        className={`p-3.5 rounded-xl border shadow-2xs hover:shadow-sm transition cursor-grab active:cursor-grabbing ${cardAlertBorder}`}
                      >
                        {/* Hàng 1: Mã đơn & SLA */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-bold text-sm text-[#585535]">
                            #{order.orderCode}
                          </span>
                          <SlaCountdownBadge order={order} nowTick={nowTick} />
                        </div>

                        {/* Hàng 2: Khách nhận & SĐT */}
                        <div className="text-xs text-[#47452a] space-y-1 mb-2">
                          <div className="font-semibold text-[#3b3922]">
                            Nhận: {order.receiverName} • {order.receiverPhone}
                          </div>
                          <div className="text-[#6e6b4b] line-clamp-1">
                            {order.itemsSummary}
                          </div>
                        </div>

                        {/* Hàng 3: Tổng tiền & Thanh toán */}
                        <div className="pt-2 border-t border-[#e8e0d2] space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#3b3922]">
                              {formatCurrency(order.finalAmount)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-semibold ${
                                order.paymentStatus === "PAID"
                                  ? "bg-emerald-100/80 text-emerald-800"
                                  : "bg-amber-100/80 text-amber-800"
                              }`}
                            >
                              {order.paymentMethod} •{" "}
                              {order.paymentStatus === "PAID"
                                ? "Đã TT"
                                : "Chưa TT"}
                            </span>
                          </div>

                          {deposit.hasDeposit &&
                            order.status !== "CANCELLED" && (
                              <div className="flex items-center justify-between text-[11px] bg-[#efe7da]/60 px-2 py-1 rounded-lg">
                                <span className="text-[#555236]">
                                  Cọc 30%:{" "}
                                  <strong className="text-[#B85D3B]">
                                    {formatCurrency(deposit.depositAmount)}
                                  </strong>
                                </span>
                                <span
                                  className={`font-bold ${
                                    deposit.isDepositPaid
                                      ? "text-emerald-700"
                                      : "text-amber-700"
                                  }`}
                                >
                                  {deposit.isDepositPaid
                                    ? "Đã cọc"
                                    : "Chưa cọc"}
                                </span>
                              </div>
                            )}
                        </div>

                        {/* Hàng 4: Nút thao tác nhanh */}
                        <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-[#e8e0d2]">
                          <button
                            onClick={() => handleOpenDetail(order.id)}
                            className="p-1.5 rounded-lg border border-[#dcd2c0] bg-white text-[#585535] hover:bg-[#efe7da] cursor-pointer"
                            title="Xem chi tiết & lịch sử"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {primaryNext && (
                            <button
                              onClick={() =>
                                handleTransitionStatus(order, primaryNext)
                              }
                              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#585535] hover:bg-[#464429] text-white text-xs font-semibold cursor-pointer"
                            >
                              {STATUS_LABELS[primaryNext]}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {canCancel && (
                            <button
                              onClick={() =>
                                handleTransitionStatus(order, "CANCELLED")
                              }
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                              title="Từ chối / Hủy đơn"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {colOrders.length === 0 && (
                    <div className="text-center py-8 text-xs text-[#8a8668] border border-dashed border-[#d6ccb9] rounded-xl bg-[#fcfaf6]/60">
                      Trống
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* CHẾ ĐỘ 2: BẢNG DỮ LIỆU */
        <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                <th className="py-3 px-4">Mã đơn</th>
                <th className="py-3 px-4">Khách hàng / Người nhận</th>
                <th className="py-3 px-4">Giờ giao & SLA</th>
                <th className="py-3 px-4">Tổng tiền</th>
                <th className="py-3 px-4">Thanh toán & Cọc</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3dacb] text-sm bg-[#fcfaf6]">
              {orders.map((order) => {
                const colMeta = KANBAN_COLUMNS.find(
                  (c) => c.key === order.status,
                );
                const primaryNext = order.allowedNextStatuses.find(
                  (s) => s !== "CANCELLED",
                );
                const deposit = resolveDepositInfo(order);

                return (
                  <tr
                    key={order.id}
                    className={`hover:bg-[#f8f3eb] ${
                      order.slaLevel === "OVERDUE"
                        ? "bg-red-50/60"
                        : order.slaLevel === "URGENT"
                          ? "bg-amber-50/50"
                          : ""
                    }`}
                  >
                    <td className="py-3 px-4 font-bold text-[#585535]">
                      #{order.orderCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#3b3922]">
                        {order.receiverName}
                      </div>
                      <div className="text-xs text-[#6e6b4b]">
                        {order.receiverPhone}
                      </div>
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      <div className="text-xs text-[#47452a] font-medium">
                        {formatTime(order.deliveryTime)}
                      </div>
                      <SlaCountdownBadge order={order} nowTick={nowTick} />
                    </td>
                    <td className="py-3 px-4 font-bold text-[#3b3922]">
                      {formatCurrency(order.finalAmount)}
                    </td>
                    <td className="py-3 px-4 text-xs space-y-1">
                      <div>
                        <span
                          className={`px-2 py-0.5 rounded-md font-semibold ${
                            order.paymentStatus === "PAID"
                              ? "bg-emerald-100/80 text-emerald-800"
                              : "bg-amber-100/80 text-amber-800"
                          }`}
                        >
                          {order.paymentMethod} • {order.paymentStatus}
                        </span>
                      </div>
                      {deposit.hasDeposit && order.status !== "CANCELLED" && (
                        <div className="text-[11px] text-[#555236]">
                          Cọc:{" "}
                          <strong>
                            {formatCurrency(deposit.depositAmount)}
                          </strong>{" "}
                          <span
                            className={`font-bold ${
                              deposit.isDepositPaid
                                ? "text-emerald-700"
                                : "text-amber-700"
                            }`}
                          >
                            ({deposit.isDepositPaid ? "Đã cọc" : "Chưa cọc"})
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${colMeta?.badgeClass}`}
                      >
                        {STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {primaryNext && (
                        <button
                          onClick={() =>
                            handleTransitionStatus(order, primaryNext)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#585535] text-white text-xs font-semibold hover:bg-[#464429] cursor-pointer"
                        >
                          {STATUS_LABELS[primaryNext]}
                        </button>
                      )}
                      <button
                        onClick={() => handleOpenDetail(order.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#dcd2c0] bg-white text-[#47452a] text-xs font-semibold hover:bg-[#efe7da] cursor-pointer"
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL NHẬP LÝ DO TỪ CHỐI / HỦY ĐƠN */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#3b3922]">
              Từ chối / Hủy đơn #{cancelTarget.orderCode}
            </h3>
            <p className="text-xs text-[#6e6b4b]">
              Hệ thống sẽ kiểm tra quyền thao tác và lưu lý do hủy vào lịch sử
              đơn hàng.
            </p>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy đơn (VD: Hết loại hoa nhập khẩu, Khách yêu cầu đổi lịch...)"
              className="w-full p-3 text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl focus:outline-none focus:border-[#585535]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#efe7da] text-[#555236] cursor-pointer"
              >
                Đóng
              </button>
              <button
                onClick={() => {
                  if (!cancelReason.trim()) {
                    alert("Vui lòng nhập lý do hủy đơn.");
                    return;
                  }
                  const target = cancelTarget;
                  setCancelTarget(null);
                  handleTransitionStatus(
                    target,
                    "CANCELLED",
                    cancelReason.trim(),
                  );
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              >
                Xác nhận hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT ĐƠN HÀNG & NHẬT KÝ TRẠNG THÁI */}
      {selectedDetail && selectedDeposit && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-4">
              <div>
                <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                  Chi tiết đơn hàng #{selectedDetail.summary.orderCode}
                </h2>
                <p className="text-xs text-[#6e6b4b]">
                  Tạo lúc: {formatTime(selectedDetail.summary.createdAt)} • Hẹn
                  giao: {formatTime(selectedDetail.summary.deliveryTime)}
                </p>
              </div>
              <button
                onClick={() => setSelectedDetail(null)}
                className="px-3 py-1.5 rounded-xl bg-[#efe7da] text-[#47452a] text-xs font-semibold cursor-pointer"
              >
                Đóng ✕
              </button>
            </div>

            {/* Thông tin người gửi / nhận */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-[#fcfaf6] border border-[#e3dacb] p-4 rounded-xl">
              <div className="space-y-1.5">
                <div className="font-bold text-[#585535] uppercase">
                  Người đặt (Gửi)
                </div>
                <div>
                  {selectedDetail.summary.isAnonymous
                    ? "Ẩn danh theo yêu cầu khách"
                    : `${selectedDetail.summary.senderName} (${selectedDetail.summary.senderPhone})`}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-[#585535] uppercase">
                  Người nhận hoa
                </div>
                <div className="flex items-center gap-1.5 font-semibold text-[#3b3922]">
                  <Phone className="w-3.5 h-3.5 text-[#585535]" />
                  {selectedDetail.summary.receiverName} –{" "}
                  {selectedDetail.summary.receiverPhone}
                </div>
                <div className="flex items-start gap-1.5 text-[#47452a]">
                  <MapPin className="w-3.5 h-3.5 text-[#585535] mt-0.5 flex-shrink-0" />
                  {selectedDetail.summary.shippingAddress}
                </div>
              </div>

              {(selectedDetail.summary.cardMessage ||
                selectedDetail.summary.bannerMessage) && (
                <div className="md:col-span-2 pt-2 border-t border-[#e3dacb] space-y-1">
                  {selectedDetail.summary.cardMessage && (
                    <div className="flex items-start gap-1.5 text-[#3b3922]">
                      <FileText className="w-3.5 h-3.5 text-[#585535] mt-0.5" />
                      <span>
                        <strong>Nội dung thiệp:</strong>{" "}
                        {selectedDetail.summary.cardMessage}
                      </span>
                    </div>
                  )}
                  {selectedDetail.summary.bannerMessage && (
                    <div className="text-[#3b3922]">
                      <strong>Băng rôn:</strong>{" "}
                      {selectedDetail.summary.bannerMessage}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Khối thanh toán & thu tiền cọc 30% / còn lại 70% */}
            <div className="bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#e3dacb]">
                <div className="font-bold text-[#585535] uppercase flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" />
                  Thanh toán & Đặt cọc
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-bold ${
                    selectedDetail.summary.paymentStatus === "PAID"
                      ? "bg-emerald-100 text-emerald-800"
                      : selectedDetail.summary.paymentStatus === "REFUNDED"
                        ? "bg-slate-200 text-slate-700"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {selectedDetail.summary.paymentMethod} •{" "}
                  {selectedDetail.summary.paymentStatus === "PAID"
                    ? "ĐÃ THANH TOÁN ĐỦ"
                    : selectedDetail.summary.paymentStatus === "REFUNDED"
                      ? "ĐÃ HOÀN TIỀN"
                      : "CHƯA THANH TOÁN ĐỦ"}
                </span>
              </div>

              {/* Chi tiết tiền hàng / ship / giảm giá */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11.5px] bg-[#f8f3eb] rounded-lg p-2.5">
                <div>
                  <div className="text-[#6e6b4b]">Tiền hoa & quà</div>
                  <div className="font-semibold text-[#3b3922]">
                    {formatCurrency(selectedDetail.totalAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6e6b4b]">Phí giao hàng</div>
                  <div className="font-semibold text-[#3b3922]">
                    {formatCurrency(selectedDetail.shippingFee)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6e6b4b]">Giảm giá</div>
                  <div className="font-semibold text-emerald-700">
                    -{formatCurrency(selectedDetail.discountAmount)}
                  </div>
                </div>
                <div>
                  <div className="text-[#6e6b4b]">Tổng đơn</div>
                  <div className="font-bold text-[#B85D3B]">
                    {formatCurrency(selectedDeposit.finalAmount)}
                  </div>
                </div>
              </div>

              {/* Tách cọc 30% & còn lại 70% */}
              {selectedDeposit.hasDeposit && (
                <div className="rounded-xl bg-[#efe7da]/65 border border-[#e3dacb] p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Banknote className="w-4 h-4 text-[#585535]" />
                      <span>
                        Cọc trước (30%):{" "}
                        <strong className="text-sm text-[#B85D3B]">
                          {formatCurrency(selectedDeposit.depositAmount)}
                        </strong>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          selectedDeposit.isDepositPaid
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {selectedDeposit.isDepositPaid ? "ĐÃ CỌC" : "CHƯA CỌC"}
                      </span>
                    </div>

                    {canConfirmOrderMoney && !selectedDeposit.isDepositPaid && (
                      <button
                        type="button"
                        disabled={depositBusyId === selectedDetail.summary.id}
                        onClick={() =>
                          handleConfirmDeposit(selectedDetail.summary.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-semibold cursor-pointer transition"
                      >
                        {depositBusyId === selectedDetail.summary.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        Xác nhận đã thu cọc
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#dcd2c0]">
                    <div className="space-y-0.5">
                      <div>
                        Còn lại thu COD (70%):{" "}
                        <strong className="text-sm text-[#3b3922]">
                          {formatCurrency(selectedDeposit.remainingAmount)}
                        </strong>
                      </div>
                      {selectedDeposit.depositPaidAt && (
                        <div className="text-[11px] text-[#6e6b4b]">
                          Đã xác nhận thu cọc lúc:{" "}
                          {formatTime(selectedDeposit.depositPaidAt)}
                        </div>
                      )}
                    </div>

                    {canConfirmOrderMoney && (
                      <button
                        type="button"
                        disabled={paymentBusyId === selectedDetail.summary.id}
                        onClick={() =>
                          handleConfirmPayment(selectedDetail.summary.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold cursor-pointer transition"
                      >
                        {paymentBusyId === selectedDetail.summary.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {selectedDeposit.isDepositPaid
                          ? "Xác nhận đã thu phần còn lại"
                          : "Xác nhận đã thu đủ tiền"}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Trường hợp đơn không cọc (VD: VIETQR) vẫn giữ nút xác nhận thu tiền */}
              {!selectedDeposit.hasDeposit && canConfirmOrderMoney && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={paymentBusyId === selectedDetail.summary.id}
                    onClick={() =>
                      handleConfirmPayment(selectedDetail.summary.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold cursor-pointer transition"
                  >
                    {paymentBusyId === selectedDetail.summary.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Xác nhận đã thu tiền
                  </button>
                </div>
              )}
            </div>

            {/* Ảnh hoa thành phẩm & Xác nhận giao hàng */}
            <AdminOrderMediaBox
              orderId={selectedDetail.summary.id}
              orderStatus={selectedDetail.summary.status}
              onUploaded={async () => {
                await fetchOrders();
                await handleOpenDetail(selectedDetail.summary.id);
              }}
            />

            {/* Danh sách sản phẩm */}
            <div>
              <h3 className="text-xs font-bold uppercase text-[#585535] mb-2">
                Sản phẩm trong đơn
              </h3>
              <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl divide-y divide-[#e3dacb]">
                {selectedDetail.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <OrderItemThumbnail
                        src={item.thumbnailUrl}
                        alt={item.productName}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-[#3b3922] truncate">
                          {item.productName}
                        </div>
                        <div className="text-[#6e6b4b]">
                          Phân loại: {item.variantName} • SL: {item.quantity}
                        </div>
                      </div>
                    </div>
                    <div className="font-bold text-[#3b3922] whitespace-nowrap shrink-0">
                      {formatCurrency(item.lineTotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Các nút chuyển trạng thái hợp lệ theo quyền */}
            {selectedDetail.summary.allowedNextStatuses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-xs font-bold text-[#47452a] mr-1 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-[#585535]" />
                  Chuyển trạng thái:
                </span>
                {selectedDetail.summary.allowedNextStatuses.map((nextSt) => (
                  <button
                    key={nextSt}
                    onClick={() =>
                      handleTransitionStatus(selectedDetail.summary, nextSt)
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      nextSt === "CANCELLED"
                        ? "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                        : "bg-[#585535] text-white hover:bg-[#464429]"
                    }`}
                  >
                    {nextSt === "CANCELLED"
                      ? "Từ chối / Hủy đơn"
                      : `Chuyển sang: ${STATUS_LABELS[nextSt]}`}
                  </button>
                ))}
              </div>
            )}

            {/* Lịch sử trạng thái & người thực hiện */}
            <div>
              <h3 className="text-xs font-bold uppercase text-[#585535] mb-2 flex items-center gap-1.5">
                <History className="w-4 h-4" />
                Nhật ký thay đổi trạng thái (Audit Log)
              </h3>
              {selectedDetail.logs.length === 0 ? (
                <div className="text-xs text-[#7a7656] bg-[#fcfaf6] border border-[#e3dacb] p-3 rounded-xl">
                  Chưa có lịch sử chuyển trạng thái thủ công.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedDetail.logs.map((log) => (
                    <div
                      key={log.id}
                      className="text-xs bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-[#3b3922]">
                          {log.fromStatus
                            ? `${STATUS_LABELS[log.fromStatus as OrderStatusKey] || log.fromStatus} → `
                            : ""}
                          <span className="text-[#585535]">
                            {STATUS_LABELS[log.toStatus as OrderStatusKey] ||
                              log.toStatus}
                          </span>
                        </div>
                        <div className="text-[#47452a] mt-0.5">{log.note}</div>
                        <div className="text-[#7a7656] mt-1">
                          Thực hiện bởi: <strong>{log.changedByName}</strong> (
                          {log.changedByRole})
                        </div>
                      </div>
                      <span className="text-[#7a7656] whitespace-nowrap">
                        {formatTime(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
