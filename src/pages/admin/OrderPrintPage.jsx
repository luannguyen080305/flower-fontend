import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import QrCodeSvg from '../../components/QrCodeSvg';
import {
  Printer,
  RefreshCw,
  FileText,
  MailOpen,
  Layers,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  AlertTriangle,
  AlignCenter,
  AlignLeft,
} from 'lucide-react';

const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val || 0));

const formatDateTime = (iso) => {
  if (!iso) return '--:--';
  const d = new Date(iso);
  return (
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
    ' • ' +
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
};

export default function OrderPrintPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [orderList, setOrderList] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(() => searchParams.get('orderId') || '');
  const [printData, setPrintData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Chế độ in: 'SLIP_ONLY' (A5) | 'CARD_ONLY' (A6) | 'BOTH' (A5 + A6)
  const [printMode, setPrintMode] = useState('BOTH');
  // Tùy chỉnh kiểu trình bày thiệp A6
  const [cardFont, setCardFont] = useState('SERIF'); // 'SERIF' | 'CURSIVE'
  const [cardAlign, setCardAlign] = useState('CENTER'); // 'CENTER' | 'LEFT'

  // Tải danh sách đơn để chọn nhanh trên thanh công cụ
  useEffect(() => {
    const loadOrderOptions = async () => {
      try {
        const res = await axiosClient.get('/admin/live-orders');
        const list = Array.isArray(res.data) ? res.data : [];
        setOrderList(list);
        if (!selectedOrderId && list.length > 0) {
          setSelectedOrderId(String(list[0].id));
        }
      } catch {
        // Bỏ qua nếu chỉ truyền trực tiếp orderId qua URL
      }
    };
    loadOrderOptions();
  }, [selectedOrderId]);

  // Tải / Tạo lại dữ liệu bản in mới nhất từ Backend
  const fetchPrintData = useCallback(async () => {
    if (!selectedOrderId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await axiosClient.get(`/admin/print-orders/${selectedOrderId}`);
      setPrintData(res.data);
    } catch (err) {
      setPrintData(null);
      setErrorMsg(
        err.response?.data?.message ||
          'Bạn không có quyền truy cập thông tin bản in của đơn hàng này.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedOrderId]);

  useEffect(() => {
    fetchPrintData();
  }, [fetchPrintData]);

  const handlePrintNow = async () => {
    if (!printData) return;
    try {
      await axiosClient.post(`/admin/print-orders/${printData.orderId}/log`, {
        mode: printMode,
      });
    } catch {
      // Không chặn thao tác in nếu ghi log chậm
    }
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* CSS chuyên dụng cho máy in khổ A5 và A6 */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-sheet-area,
          #printable-sheet-area * {
            visibility: visible !important;
          }
          #printable-sheet-area {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
          }
          .print-page-a5 {
            width: 148mm !important;
            min-height: 205mm !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            border: 1px solid #333 !important;
            page-break-after: always;
          }
          .print-page-a6 {
            width: 105mm !important;
            height: 148mm !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            border: 1px solid #585535 !important;
            page-break-after: always;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Thanh điều khiển (Ẩn khi in) */}
      <div className="no-print bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
              In phiếu giao hàng (A5) & Thiệp chúc mừng (A6)
            </h1>
            <p className="text-xs text-[#6e6b4b] mt-1">
              Tự động lọc bỏ ghi chú nội bộ Admin • Che thông tin người gửi đối với đơn ẩn danh
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={fetchPrintData}
              disabled={loading || !selectedOrderId}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fcfaf6] hover:bg-[#efe7da] border border-[#dcd2c0] text-xs font-semibold text-[#585535] cursor-pointer"
              title="Đồng bộ lại thông tin nếu đơn hàng vừa được cập nhật"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Tạo lại bản in mới nhất
            </button>

            <button
              onClick={handlePrintNow}
              disabled={!printData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              In ngay ({printMode === 'SLIP_ONLY' ? 'Phiếu A5' : printMode === 'CARD_ONLY' ? 'Thiệp A6' : 'Phiếu + Thiệp'})
            </button>
          </div>
        </div>

        {/* Hàng chọn đơn hàng, khổ in và định dạng thiệp */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-[#e3dacb]">
          {/* Chọn đơn hàng */}
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase text-[#6e6b4b] mb-1">
              Chọn đơn hàng cần in
            </label>
            <select
              value={selectedOrderId}
              onChange={(e) => {
                setSelectedOrderId(e.target.value);
                setSearchParams({ orderId: e.target.value });
              }}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
            >
              <option value="">-- Chọn mã đơn hàng --</option>
              {orderList.map((o) => (
                <option key={o.id} value={o.id}>
                  #{o.orderCode} • {o.receiverName} ({o.status})
                </option>
              ))}
            </select>
          </div>

          {/* Chế độ in */}
          <div className="md:col-span-5">
            <label className="block text-[11px] font-bold uppercase text-[#6e6b4b] mb-1">
              Chế độ xuất bản in
            </label>
            <div className="grid grid-cols-3 gap-1.5 bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0]">
              <button
                onClick={() => setPrintMode('SLIP_ONLY')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  printMode === 'SLIP_ONLY' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Phiếu A5
              </button>
              <button
                onClick={() => setPrintMode('CARD_ONLY')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  printMode === 'CARD_ONLY' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                }`}
              >
                <MailOpen className="w-3.5 h-3.5" /> Thiệp A6
              </button>
              <button
                onClick={() => setPrintMode('BOTH')}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  printMode === 'BOTH' ? 'bg-[#585535] text-white' : 'text-[#555236]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Cả hai
              </button>
            </div>
          </div>

          {/* Tùy chỉnh font & căn lề thiệp A6 */}
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold uppercase text-[#6e6b4b] mb-1">
              Kiểu chữ & Căn lề thiệp A6
            </label>
            <div className="flex items-center gap-1.5">
              <select
                value={cardFont}
                onChange={(e) => setCardFont(e.target.value)}
                className="flex-1 px-2.5 py-2 text-xs font-medium bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
              >
                <option value="SERIF">Serif Cổ điển</option>
                <option value="CURSIVE">Nghiêng thanh lịch</option>
              </select>
              <button
                onClick={() => setCardAlign('CENTER')}
                className={`p-2 rounded-xl border cursor-pointer ${
                  cardAlign === 'CENTER'
                    ? 'bg-[#585535] text-white border-[#585535]'
                    : 'bg-[#fcfaf6] text-[#585535] border-[#dcd2c0]'
                }`}
                title="Căn giữa thiệp"
              >
                <AlignCenter className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCardAlign('LEFT')}
                className={`p-2 rounded-xl border cursor-pointer ${
                  cardAlign === 'LEFT'
                    ? 'bg-[#585535] text-white border-[#585535]'
                    : 'bg-[#fcfaf6] text-[#585535] border-[#dcd2c0]'
                }`}
                title="Căn trái thiệp"
              >
                <AlignLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Thông báo lỗi phân quyền hoặc tải dữ liệu */}
      {errorMsg && (
        <div className="no-print bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KHU VỰC XEM TRƯỚC BẢN IN (PRINT PREVIEW) */}
      {printData && (
        <div
          id="printable-sheet-area"
          className="flex flex-col xl:flex-row items-start justify-center gap-8 py-4"
        >
          {/* ================= 1. PHIẾU GIAO HÀNG KHỔ A5 (148mm x 210mm) ================= */}
          {(printMode === 'SLIP_ONLY' || printMode === 'BOTH') && (
            <div className="print-page-a5 w-full max-w-[560px] bg-white text-[#1f1e12] border border-[#cfc3ad] rounded-xl shadow-md p-6 flex flex-col justify-between space-y-4">
              {/* Header Phiếu Giao Hàng + QR */}
              <div className="flex items-start justify-between border-b-2 border-[#3b3922] pb-4">
                <div>
                  <div className="font-serif-editorial italic text-2xl font-bold text-[#3b3922]">
                    Tiệm Hoa Hạnh Phúc
                  </div>
                  <p className="text-[11px] uppercase tracking-widest text-[#555236] mt-0.5">
                    Phiếu Giao Hàng & Điều Phối Xưởng
                  </p>
                  <div className="mt-2 inline-flex items-center gap-2">
                    <span className="text-lg font-extrabold tracking-wide text-black">
                      #{printData.orderCode}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-bold border border-black rounded uppercase">
                      {printData.deliveryTypeLabel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <QrCodeSvg value={printData.qrPayload} size={82} />
                  <span className="text-[9.5px] font-mono mt-1 text-[#555236]">
                    {printData.qrPayload}
                  </span>
                </div>
              </div>

              {/* Thời gian giao & Thông tin người nhận */}
              <div className="bg-[#faf8f4] border border-[#dcd2c0] rounded-lg p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-[#e3dacb] pb-2">
                  <span className="font-bold uppercase text-[#585535] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Thời gian hẹn giao:
                  </span>
                  <span className="text-sm font-extrabold text-black">
                    {formatDateTime(printData.deliveryTime)}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] uppercase font-bold text-[#6e6b4b]">Người nhận hoa:</span>
                  <div className="text-sm font-bold text-black mt-0.5 flex items-center gap-2">
                    <span>{printData.receiverName}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {printData.receiverPhone}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5 pt-0.5">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#3b3922]" />
                  <span className="font-medium text-black leading-snug">
                    {printData.shippingAddress}
                  </span>
                </div>

                <div className="pt-1.5 border-t border-dashed border-[#d6ccb9] flex justify-between text-[11px] text-[#555236]">
                  <span>
                    Người gửi: <strong>{printData.senderDisplayName}</strong>
                  </span>
                  <span>SĐT gửi: {printData.senderDisplayPhone}</span>
                </div>
              </div>

              {/* Danh sách sản phẩm giao */}
              <div>
                <div className="text-[11px] font-bold uppercase text-[#585535] mb-1.5">
                  Chi tiết sản phẩm bàn giao
                </div>
                <table className="w-full text-xs border border-[#d6ccb9] border-collapse">
                  <thead>
                    <tr className="bg-[#f3ede0] border-b border-[#d6ccb9]">
                      <th className="py-1.5 px-2.5 text-left">Tên mẫu hoa</th>
                      <th className="py-1.5 px-2.5 text-center">Phân loại</th>
                      <th className="py-1.5 px-2.5 text-center">SL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e3dacb]">
                    {printData.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-2.5 font-semibold">{it.productName}</td>
                        <td className="py-2 px-2.5 text-center">{it.variantName}</td>
                        <td className="py-2 px-2.5 text-center font-bold">x{it.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Nội dung băng rôn & Lưu ý thiệp đính kèm */}
              <div className="space-y-2 text-xs">
                {printData.bannerMessage && (
                  <div className="border-2 border-dashed border-[#585535] bg-[#faf8f4] p-2.5 rounded-lg">
                    <span className="text-[10.5px] font-bold uppercase text-[#585535] block">
                      Nội dung băng rôn đính kèm:
                    </span>
                    <span className="text-sm font-extrabold uppercase text-black">
                      “{printData.bannerMessage}”
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between bg-[#f3ede0] px-3 py-2 rounded-lg">
                  <span className="font-semibold">
                    Thiệp chúc mừng: {printData.cardMessage ? 'Có đính kèm thiệp A6' : 'Không yêu cầu thiệp'}
                  </span>
                  <span className="font-bold">
                    Thu hộ (COD):{' '}
                    {Number(printData.codAmountToCollect) > 0
                      ? formatCurrency(printData.codAmountToCollect)
                      : '0đ (Đã thanh toán)'}
                  </span>
                </div>
              </div>

              {/* Chân trang & Chữ ký xác nhận */}
              <div className="pt-3 border-t border-[#d6ccb9] flex items-end justify-between text-[11px] text-[#555236]">
                <div>
                  <p className="flex items-center gap-1 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#585535]" />
                    Bản in chuẩn xưởng • {formatDateTime(printData.generatedAt)}
                  </p>
                  <p className="text-[10px] mt-0.5">Kiểm tra hoa nguyên vẹn trước khi rời xưởng</p>
                </div>
                <div className="text-center">
                  <p className="font-bold text-black">Xác nhận người nhận</p>
                  <p className="text-[10px] mt-6">(Ký & ghi rõ họ tên)</p>
                </div>
              </div>
            </div>
          )}

          {/* ================= 2. THIỆP CHÚC MỪNG KHỔ A6 (105mm x 148mm) ================= */}
          {(printMode === 'CARD_ONLY' || printMode === 'BOTH') && (
            <div className="print-page-a6 w-full max-w-[397px] min-h-[559px] bg-[#fcfaf5] text-[#2c2a18] border border-[#cfc3ad] rounded-xl shadow-md p-6 flex flex-col justify-between relative">
              {/* Khung viền kép nghệ thuật bên trong thiệp A6 */}
              <div className="flex-1 border border-[#c7ba9f] p-6 flex flex-col justify-between relative">
                {/* Góc trang trí */}
                <div className="text-center border-b border-[#e3dacb] pb-3">
                  <span className="font-serif-editorial italic text-xl font-bold text-[#585535] tracking-wide">
                    Tiệm Hoa Hạnh Phúc
                  </span>
                  <p className="text-[9.5px] uppercase tracking-[0.25em] text-[#7a7656] mt-0.5">
                    With Love & Blooms
                  </p>
                </div>

                {/* Nội dung lời chúc trung tâm */}
                <div
                  className={`my-auto py-6 space-y-4 ${
                    cardAlign === 'CENTER' ? 'text-center' : 'text-left'
                  }`}
                >
                  <p className="text-xs uppercase tracking-widest text-[#7a7656]">
                    Thân gửi: <strong className="text-[#3b3922]">{printData.receiverName}</strong>
                  </p>

                  <p
                    className={`text-lg leading-relaxed text-[#2c2a18] whitespace-pre-line ${
                      cardFont === 'CURSIVE'
                        ? 'font-serif-editorial italic text-xl'
                        : 'font-serif-editorial'
                    }`}
                  >
                    {printData.cardMessage
                      ? `“${printData.cardMessage}”`
                      : '“Chúc bạn một ngày thật nhiều niềm vui, hạnh phúc và ngập tràn hương sắc!”'}
                  </p>

                  {!printData.anonymous && (
                    <p className="text-xs italic text-[#585535] pt-2">
                      — Từ: <strong>{printData.senderDisplayName}</strong>
                    </p>
                  )}
                </div>

                {/* Chân thiệp chỉ hiển thị mã đơn nhỏ để xưởng kẹp đúng bó hoa */}
                <div className="pt-3 border-t border-[#e3dacb] flex items-center justify-between text-[10px] text-[#8a8668]">
                  <span>Ref: #{printData.orderCode}</span>
                  <span>doflorist.vn</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}