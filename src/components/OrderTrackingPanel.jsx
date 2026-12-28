import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageSquareWarning,
  PackageCheck,
  Phone,
  RefreshCw,
  ShieldCheck,
  ThumbsUp,
  Truck,
  X,
  ZoomIn,
  AlertTriangle,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const FALLBACK_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><rect width='120' height='120' fill='%23EFE7D8'/><circle cx='60' cy='52' r='16' fill='%23D5C7AE'/></svg>";

const DECISION_META = {
  PENDING: { label: 'Đang chờ khách duyệt', cls: 'bg-amber-100 text-amber-800' },
  APPROVED: { label: 'Khách đã đồng ý giao', cls: 'bg-emerald-100 text-emerald-800' },
  REVISION_REQUESTED: { label: 'Khách yêu cầu chỉnh sửa', cls: 'bg-rose-100 text-rose-800' },
  AUTO_APPROVED: { label: 'Tự động duyệt sau 15 phút', cls: 'bg-sky-100 text-sky-800' },
  SUPERSEDED: { label: 'Đã thay bằng ảnh mới', cls: 'bg-stone-200 text-stone-700' },
};

function resolveMediaUrl(rawUrl) {
  if (!rawUrl) return FALLBACK_SVG;
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('data:')) {
    return rawUrl;
  }
  const base = axiosClient.defaults?.baseURL || 'http://localhost:8081/api';
  const origin = base.replace(/\/api\/?$/, '');
  return `${origin}${rawUrl}`;
}

function formatMoney(v) {
  return `${Number(v || 0).toLocaleString('vi-VN')}đ`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • ${d.toLocaleDateString('vi-VN')}`;
}

export default function OrderTrackingPanel({
  order,
  onRefresh,
  onApprove,
  onRequestRevision,
  busy = false,
}) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [zoomPhoto, setZoomPhoto] = useState(null);
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionText, setRevisionText] = useState('');
  const [approveNote, setApproveNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [brokenMediaIds, setBrokenMediaIds] = useState({});

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!order) return null;

  const activeApproval = order.activeApproval;
  const deadlineMs = activeApproval?.approvalDeadlineAt
    ? new Date(activeApproval.approvalDeadlineAt).getTime()
    : null;
  const remainingSec = deadlineMs ? Math.floor((deadlineMs - nowMs) / 1000) : null;
  const countdownText =
    remainingSec != null && remainingSec > 0
      ? `${String(Math.floor(remainingSec / 60)).padStart(2, '0')}:${String(remainingSec % 60).padStart(2, '0')}`
      : '00:00';

  const latestPreview = order.previewPhotos?.[0] || null;
  const otherPreviews = order.previewPhotos?.slice(1) || [];

  const handleConfirmApprove = async () => {
    setActionError('');
    try {
      await onApprove(activeApproval?.id, approveNote.trim());
      setApproveNote('');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Không thể gửi xác nhận duyệt ảnh.');
    }
  };

  const handleSubmitRevision = async (e) => {
    e.preventDefault();
    setActionError('');
    if (revisionText.trim().length < 5) {
      setActionError('Vui lòng mô tả cụ thể yêu cầu chỉnh sửa (ít nhất 5 ký tự).');
      return;
    }
    try {
      await onRequestRevision(activeApproval?.id, revisionText.trim());
      setRevisionText('');
      setShowRevisionForm(false);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Không thể gửi yêu cầu chỉnh sửa.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header mã đơn */}
      <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#77775A]">Mã đơn hàng</div>
          <h2 className="font-doflorist text-2xl sm:text-3xl font-bold text-[#393A27]">
            #{order.orderCode}
          </h2>
          <p className="text-xs text-[#77775A] mt-0.5">
            Đặt lúc: {formatDateTime(order.createdAt)} • Trạng thái:{' '}
            <strong className="text-[#555638]">{order.statusLabel}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#555638] text-[#555638] text-xs font-semibold hover:bg-[#EFE7D8] transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
          <span>Làm mới trạng thái & link ảnh</span>
        </button>
      </div>

      {/* Băng rôn đơn hủy */}
      {order.status === 'CANCELLED' && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Đơn hàng này đã bị hủy. Vui lòng liên hệ Do Florist nếu bạn cần hỗ trợ đặt lại.</span>
        </div>
      )}

      {/* Timeline 5 bước */}
      <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#555638] mb-4">
          Hành trình đơn hàng
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {(order.timeline || []).map((step, idx) => {
            const isDone = step.state === 'DONE';
            const isCurrent = step.state === 'CURRENT';
            const isSkipped = step.state === 'SKIPPED';
            return (
              <div
                key={step.key}
                className={`rounded-xl border p-3 text-xs space-y-1 transition ${
                  isCurrent
                    ? 'bg-[#555638] text-[#F5EFE3] border-[#555638] shadow-xs'
                    : isDone
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : isSkipped
                    ? 'bg-[#EFE7D8]/40 border-dashed border-[#D5C7AE] text-[#77775A]'
                    : 'bg-[#F5EFE3] border-[#E8DDCA] text-[#77775A]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">Bước {idx + 1}</span>
                  {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  {isCurrent && <Clock className="w-4 h-4 animate-pulse" />}
                </div>
                <div className="font-semibold">{step.label}</div>
                <div className={`text-[10.5px] ${isCurrent ? 'text-[#E8DDCA]' : 'opacity-80'}`}>
                  {isSkipped ? 'Bỏ qua' : step.timestamp ? formatDateTime(step.timestamp) : isCurrent ? 'Đang xử lý' : 'Chưa tới'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Khu vực duyệt ảnh thành phẩm */}
      <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#555638] flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4" />
            <span>Ảnh hoa thực tế & Duyệt mẫu</span>
          </h3>
          {latestPreview?.expiresAt && (
            <span className="text-[11px] text-[#77775A] inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              Link ảnh bảo mật đến {new Date(latestPreview.expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>

        {/* Thông báo cơ chế tự duyệt 15 phút trước khi áp dụng */}
        {order.canRespondApproval && activeApproval?.autoApproveEnabled && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2 max-w-2xl">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div className="space-y-0.5">
                <div className="font-bold">Thông báo cơ chế tự động duyệt sau 15 phút</div>
                <p>{activeApproval.noticeText}</p>
              </div>
            </div>
            {remainingSec != null && (
              <div className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold text-sm tabular-nums">
                {remainingSec > 0 ? countdownText : 'Đang tự duyệt...'}
              </div>
            )}
          </div>
        )}

        {!latestPreview ? (
          <div className="bg-[#F5EFE3] border border-dashed border-[#D5C7AE] rounded-xl p-6 text-center text-xs text-[#77775A]">
            Xưởng chưa tải ảnh thành phẩm lên. Khi bó hoa hoàn tất, ảnh độ phân giải cao sẽ xuất hiện tại đây.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-6">
                <div
                  onClick={() => !brokenMediaIds[latestPreview.id] && setZoomPhoto(latestPreview)}
                  className="relative group rounded-2xl overflow-hidden border border-[#E8DDCA] bg-[#EFE7D8] cursor-zoom-in"
                >
                  <img
                    src={resolveMediaUrl(latestPreview.signedUrl)}
                    alt="Ảnh hoa thành phẩm"
                    onError={() => setBrokenMediaIds((p) => ({ ...p, [latestPreview.id]: true }))}
                    className="w-full max-h-[420px] object-cover"
                  />
                  <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[11px] px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Xem ảnh lớn</span>
                  </div>
                </div>
                {brokenMediaIds[latestPreview.id] && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    Link ảnh đã hết hạn truy cập. Bấm <strong>Làm mới trạng thái & link ảnh</strong> ở trên để tải lại.
                  </p>
                )}
              </div>

              <div className="md:col-span-6 space-y-3 text-xs">
                <div className="text-[#77775A]">
                  Xưởng gửi lúc: <strong>{formatDateTime(latestPreview.createdAt)}</strong>
                </div>
                {latestPreview.note && (
                  <div className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl p-3 text-[#393A27]">
                    <strong>Ghi chú từ Florist:</strong> {latestPreview.note}
                  </div>
                )}

                {activeApproval && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#77775A]">Trạng thái duyệt:</span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        (DECISION_META[activeApproval.decision] || DECISION_META.PENDING).cls
                      }`}
                    >
                      {(DECISION_META[activeApproval.decision] || { label: activeApproval.decision }).label}
                    </span>
                  </div>
                )}

                {order.canRespondApproval && (
                  <div className="space-y-3 pt-2 border-t border-[#E8DDCA]">
                    <input
                      type="text"
                      maxLength={300}
                      value={approveNote}
                      onChange={(e) => setApproveNote(e.target.value)}
                      placeholder="Ghi chú kèm theo khi đồng ý (không bắt buộc)..."
                      className="w-full bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl px-3.5 py-2 outline-none focus:border-[#555638]"
                    />

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleConfirmApprove}
                        className="flex-1 min-w-[160px] py-2.5 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsUp className="w-4 h-4" />}
                        <span>Đồng ý giao</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setShowRevisionForm((v) => !v)}
                        className="flex-1 min-w-[160px] py-2.5 px-4 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquareWarning className="w-4 h-4" />
                        <span>Yêu cầu chỉnh sửa</span>
                      </button>
                    </div>

                    {showRevisionForm && (
                      <form onSubmit={handleSubmitRevision} className="space-y-2 pt-1">
                        <textarea
                          rows={3}
                          required
                          minLength={5}
                          maxLength={1000}
                          value={revisionText}
                          onChange={(e) => setRevisionText(e.target.value)}
                          placeholder="VD: Đổi giấy gói sang màu kem, thêm 2 cành baby trắng ở viền trái..."
                          className="w-full bg-[#F5EFE3] border border-rose-300 rounded-xl px-3.5 py-2 outline-none focus:border-rose-500"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                        >
                          Gửi yêu cầu chỉnh sửa
                        </button>
                      </form>
                    )}

                    {actionError && (
                      <p className="text-[11px] font-semibold text-rose-600">{actionError}</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {otherPreviews.length > 0 && (
              <div className="pt-2 border-t border-[#E8DDCA]">
                <div className="text-[11px] font-semibold text-[#77775A] mb-2">Ảnh các lần trước</div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {otherPreviews.map((m) => (
                    <img
                      key={m.id}
                      src={resolveMediaUrl(m.signedUrl)}
                      alt="Ảnh trước đó"
                      onClick={() => setZoomPhoto(m)}
                      className="w-20 h-20 rounded-xl object-cover border border-[#E8DDCA] cursor-zoom-in shrink-0"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Ảnh xác nhận giao hàng */}
      <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#555638] flex items-center gap-1.5">
          <PackageCheck className="w-4 h-4" />
          <span>Ảnh xác nhận giao hàng</span>
        </h3>
        {!order.deliveryProofPhotos?.length ? (
          <div className="text-xs text-[#77775A] bg-[#F5EFE3] border border-dashed border-[#D5C7AE] rounded-xl p-4">
            Chưa có ảnh giao hàng. Ảnh xác nhận sẽ hiển thị khi nhân viên giao hoa hoàn tất đơn.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {order.deliveryProofPhotos.map((m) => (
              <div key={m.id} className="space-y-1.5 text-xs">
                <img
                  src={resolveMediaUrl(m.signedUrl)}
                  alt="Ảnh xác nhận giao hàng"
                  onClick={() => setZoomPhoto(m)}
                  className="w-full h-52 rounded-xl object-cover border border-[#E8DDCA] cursor-zoom-in"
                />
                <div className="text-[11px] text-[#77775A]">Giao lúc: {formatDateTime(m.createdAt)}</div>
                {m.note && <div className="text-[11px] text-[#393A27]">{m.note}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Thông tin người nhận & sản phẩm */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 text-xs space-y-2">
          <h3 className="font-bold uppercase tracking-wider text-[#555638] flex items-center gap-1.5">
            <Truck className="w-4 h-4" />
            <span>Thông tin giao nhận</span>
          </h3>
          <p className="flex items-center gap-1.5 font-semibold text-[#393A27]">
            <Phone className="w-3.5 h-3.5 text-[#555638]" />
            {order.receiverName} • {order.receiverPhone}
          </p>
          <p className="flex items-start gap-1.5 text-[#393A27]/90">
            <MapPin className="w-3.5 h-3.5 text-[#555638] shrink-0 mt-0.5" />
            {order.shippingAddress}
          </p>
          <p className="text-[#77775A]">
            Khung giờ giao: <strong className="text-[#393A27]">{formatDateTime(order.deliveryTime)}</strong>
          </p>
          <p className="text-[#77775A]">
            Thanh toán: <strong className="text-[#393A27]">{order.paymentMethod} • {order.paymentStatus}</strong>
          </p>
          {order.isAnonymous && (
            <p className="inline-flex items-center gap-1 text-[#555638] bg-[#EFE7D8] px-2.5 py-1 rounded-lg font-medium">
              <EyeOff className="w-3.5 h-3.5" />
              Đơn gửi ẩn danh người đặt trên thiệp
            </p>
          )}
          {order.cardMessage && <p className="italic text-[#393A27]/85">Thiệp: “{order.cardMessage}”</p>}
          {order.bannerMessage && <p className="text-[#393A27]/85">Băng rôn: {order.bannerMessage}</p>}
        </div>

        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 text-xs space-y-3">
          <h3 className="font-bold uppercase tracking-wider text-[#555638]">Sản phẩm trong đơn</h3>
          <div className="space-y-2.5">
            {(order.items || []).map((it) => (
              <div key={it.id} className="flex items-center gap-3 border-b border-[#E8DDCA] pb-2.5 last:border-b-0 last:pb-0">
                <img
                  src={resolveMediaUrl(it.thumbnailUrl)}
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_SVG; }}
                  alt={it.productName}
                  className="w-12 h-12 rounded-xl object-cover border border-[#E8DDCA] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-[#393A27] line-clamp-1">{it.productName}</div>
                  <div className="text-[#77775A]">{it.variantName} • SL: {it.quantity}</div>
                </div>
                <div className="font-bold text-[#B85D3B]">{formatMoney(it.lineTotal)}</div>
              </div>
            ))}
          </div>
          <div className="flex justify-between font-bold text-sm border-t border-[#E8DDCA] pt-2.5">
            <span>Tổng thanh toán:</span>
            <span className="text-[#B85D3B]">{formatMoney(order.finalAmount)}</span>
          </div>
        </div>
      </div>

      {/* Lịch sử duyệt ảnh & yêu cầu chỉnh sửa */}
      {order.approvalHistory?.length > 0 && (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 space-y-2.5 text-xs">
          <h3 className="font-bold uppercase tracking-wider text-[#555638]">
            Lịch sử duyệt ảnh & chỉnh sửa
          </h3>
          {order.approvalHistory.map((h) => {
            const meta = DECISION_META[h.decision] || { label: h.decision, cls: 'bg-stone-200 text-stone-700' };
            return (
              <div key={h.id} className="bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl p-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${meta.cls}`}>{meta.label}</span>
                  <span className="text-[#77775A]">{formatDateTime(h.decidedAt || h.createdAt)}</span>
                </div>
                {h.customerFeedback && <div className="text-[#393A27]">{h.customerFeedback}</div>}
                {h.decidedByName && <div className="text-[11px] text-[#77775A]">Thực hiện bởi: {h.decidedByName}</div>}
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox xem ảnh độ phân giải cao */}
      {zoomPhoto && (
        <div
          onClick={() => setZoomPhoto(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setZoomPhoto(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={resolveMediaUrl(zoomPhoto.signedUrl)}
            alt="Ảnh phóng to"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}