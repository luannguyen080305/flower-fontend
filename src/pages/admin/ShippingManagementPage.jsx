import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Truck,
  UserCheck,
  Phone,
  MapPin,
  Clock,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Package,
  ExternalLink,
  Camera,
  History,
  Plus,
  X,
  Bike,
  Send,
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

const DELIVERY_STATUS_META = {
  WAITING_PICKUP: {
    label: 'Chờ lấy hàng',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  IN_TRANSIT: {
    label: 'Đang giao hoa',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  DELIVERED: {
    label: 'Giao thành công',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  FAILED: {
    label: 'Giao thất bại',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
  },
};

const SHIPPER_STATUS_META = {
  AVAILABLE: { label: 'Sẵn sàng nhận đơn', badge: 'bg-emerald-100 text-emerald-800' },
  DELIVERING: { label: 'Đang đi giao', badge: 'bg-blue-100 text-blue-800' },
  OFFLINE: { label: 'Nghỉ ca / Offline', badge: 'bg-stone-200 text-stone-700' },
};

export default function ShippingManagementPage() {
  const [activeTab, setActiveTab] = useState('SHIPMENTS'); // 'SHIPMENTS' | 'SHIPPERS'
  const [shipments, setShipments] = useState([]);
  const [shippers, setShippers] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc chuyến giao
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');

  // Modal điều phối / gán shipper hoặc đối tác
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [assignForm, setAssignForm] = useState({
    carrierType: 'INTERNAL',
    shipperId: '',
    partnerName: '',
    trackingCode: '',
    partnerTrackingUrl: '',
    deliveryTimeSlot: '',
    deliveryNote: '',
  });

  // Modal cập nhật trạng thái & tải ảnh xác nhận giao hàng
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusForm, setStatusForm] = useState({
    deliveryStatus: 'DELIVERED',
    proofImageUrl: '',
    failureReason: '',
    note: '',
  });
  const [uploadingProof, setUploadingProof] = useState(false);

  // Modal xem lịch sử & bằng chứng giao hàng
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  // Form thêm shipper nội bộ mới
  const [newShipper, setNewShipper] = useState({
    fullName: '',
    phone: '',
    vehiclePlate: '',
    areaNote: '',
    status: 'AVAILABLE',
  });

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (keyword.trim()) params.keyword = keyword.trim();

      const [shRes, spRes] = await Promise.all([
        axiosClient.get('/admin/shipping/shipments', { params }),
        axiosClient.get('/admin/shipping/shippers').catch(() => ({ data: [] })),
      ]);
      setShipments(Array.isArray(shRes.data) ? shRes.data : []);
      setShippers(Array.isArray(spRes.data) ? spRes.data : []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu giao nhận:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, keyword]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // --- Mở modal Gán / Đổi shipper ---
  const openAssignModal = (sh) => {
    setSelectedShipment(sh);
    setAssignForm({
      carrierType: sh.carrierType || 'INTERNAL',
      shipperId: sh.shipperId || (shippers[0]?.id ?? ''),
      partnerName: sh.partnerName || '',
      trackingCode: sh.trackingCode || '',
      partnerTrackingUrl: sh.partnerTrackingUrl || '',
      deliveryTimeSlot: sh.deliveryTimeSlot || '',
      deliveryNote: sh.deliveryNote || '',
    });
    setAssignModalOpen(true);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedShipment) return;
    try {
      await axiosClient.put(`/admin/shipping/shipments/${selectedShipment.shipmentId}/assign`, {
        ...assignForm,
        shipperId: assignForm.carrierType === 'INTERNAL' ? Number(assignForm.shipperId) : null,
      });
      setAssignModalOpen(false);
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi điều phối giao hàng.');
    }
  };

  const handleQuickPartnerDispatch = async (shipmentId, provider) => {
    try {
      const res = await axiosClient.post(
        `/admin/shipping/shipments/${shipmentId}/dispatch-partner?provider=${provider}`
      );
      alert(`Đã kết nối ${res.data.partnerName} thành công! Mã vận đơn: ${res.data.trackingCode}`);
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể đẩy đơn sang đối tác vận chuyển.');
    }
  };

  // --- Mở modal Cập nhật trạng thái & Upload ảnh xác nhận ---
  const openStatusModal = (sh) => {
    setSelectedShipment(sh);
    setStatusForm({
      deliveryStatus: sh.deliveryStatus === 'WAITING_PICKUP' ? 'IN_TRANSIT' : 'DELIVERED',
      proofImageUrl: sh.proofImageUrl || '',
      failureReason: sh.failureReason || '',
      note: '',
    });
    setStatusModalOpen(true);
  };

  const handleUploadProofFile = async (file) => {
    if (!file) return;
    setUploadingProof(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await axiosClient.post('/admin/products/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.url || res.data?.imageUrl || res.data;
      setStatusForm((prev) => ({ ...prev, proofImageUrl: url }));
    } catch {
      alert('Không tải được file ảnh lên server. Bạn có thể dán trực tiếp link ảnh xác nhận bên dưới.');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!selectedShipment) return;
    try {
      await axiosClient.put(`/admin/shipping/shipments/${selectedShipment.shipmentId}/status`, statusForm);
      setStatusModalOpen(false);
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể cập nhật trạng thái chuyến giao.');
    }
  };

  // --- Quản lý Shipper nội bộ ---
  const handleCreateShipper = async (e) => {
    e.preventDefault();
    try {
      await axiosClient.post('/admin/shipping/shippers', newShipper);
      setNewShipper({ fullName: '', phone: '', vehiclePlate: '', areaNote: '', status: 'AVAILABLE' });
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể thêm shipper mới.');
    }
  };

  const handleToggleShipperStatus = async (sp, nextStatus) => {
    try {
      await axiosClient.put(`/admin/shipping/shippers/${sp.id}`, {
        fullName: sp.fullName,
        phone: sp.phone,
        vehiclePlate: sp.vehiclePlate,
        areaNote: sp.areaNote,
        status: nextStatus,
        isActive: sp.isActive,
      });
      await fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi cập nhật trạng thái shipper.');
    }
  };

  // Thống kê nhanh
  const waitingCount = shipments.filter((s) => s.deliveryStatus === 'WAITING_PICKUP').length;
  const transitCount = shipments.filter((s) => s.deliveryStatus === 'IN_TRANSIT').length;
  const deliveredCount = shipments.filter((s) => s.deliveryStatus === 'DELIVERED').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Shipping Management – Điều phối & Quản lý giao nhận
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Phân công shipper nội bộ hoặc đẩy đơn qua Ahamove / GrabExpress • Lưu ảnh bằng chứng & lịch sử trạng thái
          </p>
        </div>

        <div className="inline-flex bg-[#efe7da] p-1 rounded-xl border border-[#dcd2c0] text-xs font-semibold">
          <button
            onClick={() => setActiveTab('SHIPMENTS')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
              activeTab === 'SHIPMENTS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <Truck className="w-3.5 h-3.5" /> Chuyến giao hàng ({shipments.length})
          </button>
          <button
            onClick={() => setActiveTab('SHIPPERS')}
            className={`px-3.5 py-1.5 rounded-lg cursor-pointer transition flex items-center gap-1.5 ${
              activeTab === 'SHIPPERS' ? 'bg-[#585535] text-white' : 'text-[#555236]'
            }`}
          >
            <Bike className="w-3.5 h-3.5" /> Đội ngũ Shipper ({shippers.length})
          </button>
        </div>
      </div>

      {/* 3 KPI Tổng quan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Đơn chờ lấy hàng / Điều phối</div>
          <div className="text-2xl font-bold text-amber-800 mt-1">{waitingCount} chuyến</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Cần gán shipper nội bộ hoặc đẩy đối tác</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Đang trên đường giao</div>
          <div className="text-2xl font-bold text-blue-800 mt-1">{transitCount} chuyến</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Theo dõi khung giờ giao & trạng thái thực tế</div>
        </div>

        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4">
          <div className="text-xs font-semibold text-[#6e6b4b]">Đã giao thành công</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{deliveredCount} chuyến</div>
          <div className="text-[11px] text-[#7a7656] mt-1">Đã lưu ảnh xác nhận bàn giao hoa tận tay</div>
        </div>
      </div>

      {/* ==================== TAB 1: DANH SÁCH CHUYẾN GIAO HÀNG ==================== */}
      {activeTab === 'SHIPMENTS' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#e3dacb]">
            <div className="relative md:col-span-5">
              <Search className="w-4 h-4 text-[#8a8668] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm mã đơn, mã vận đơn, người nhận, SĐT, shipper..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="md:col-span-4 px-3 py-2 text-xs sm:text-sm bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
            >
              <option value="ALL">Tất cả trạng thái giao hàng</option>
              <option value="WAITING_PICKUP">Chờ lấy hàng (WAITING_PICKUP)</option>
              <option value="IN_TRANSIT">Đang giao hoa (IN_TRANSIT)</option>
              <option value="DELIVERED">Giao thành công (DELIVERED)</option>
              <option value="FAILED">Giao thất bại (FAILED)</option>
            </select>

            <button
              onClick={fetchAllData}
              className="md:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#fcfaf6] border border-[#dcd2c0] text-xs font-semibold text-[#585535] hover:bg-[#efe7da] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới chuyến giao
            </button>
          </div>

          <div className="bg-[#f8f3eb] rounded-2xl border border-[#e3dacb] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#efe7da] border-b border-[#dcd2c0] text-xs font-bold text-[#47452a] uppercase">
                  <th className="py-3 px-4">Đơn hàng & Sản phẩm</th>
                  <th className="py-3 px-4">Người nhận, Địa chỉ & Khung giờ</th>
                  <th className="py-3 px-4">Đơn vị / Shipper & Mã vận đơn</th>
                  <th className="py-3 px-4">Trạng thái & Bằng chứng</th>
                  <th className="py-3 px-4 text-right">Điều phối</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3dacb] text-xs bg-[#fcfaf6]">
                {shipments.map((sh) => {
                  const stMeta = DELIVERY_STATUS_META[sh.deliveryStatus] || DELIVERY_STATUS_META.WAITING_PICKUP;
                  return (
                    <tr key={sh.shipmentId} className="hover:bg-[#f8f3eb] align-top">
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="font-mono font-bold text-sm text-[#3b3922]">#{sh.orderCode}</div>
                        <div className="font-semibold text-[#585535]">{formatCurrency(sh.finalAmount)}</div>
                        <div className="text-[11px] text-[#6e6b4b] max-w-[200px] line-clamp-2">
                          {sh.itemsSummary || 'Mẫu hoa thiết kế'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 space-y-1 max-w-xs">
                        <div className="font-bold text-[#3b3922]">
                          {sh.recipientName || 'Khách nhận hoa'} •{' '}
                          <span className="font-normal text-[#555236]">{sh.recipientPhone}</span>
                        </div>
                        <div className="text-[#555236] flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#585535]" />
                          <span>{sh.deliveryAddress || 'Chưa cập nhật địa chỉ'}</span>
                        </div>
                        {sh.deliveryTimeSlot && (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold">
                            <Clock className="w-3 h-3" /> {sh.deliveryTimeSlot}
                          </div>
                        )}
                        {sh.deliveryNote && (
                          <div className="text-[11px] italic text-[#6e6b4b]">Ghi chú: “{sh.deliveryNote}”</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 space-y-1.5">
                        {sh.carrierType === 'INTERNAL' ? (
                          sh.shipperName ? (
                            <div>
                              <span className="px-2 py-0.5 rounded bg-[#efe7da] text-[#3b3922] font-bold text-[10.5px]">
                                Shipper nội bộ
                              </span>
                              <div className="font-bold text-[#3b3922] mt-1">{sh.shipperName}</div>
                              <div className="text-[11px] text-[#6e6b4b]">{sh.shipperPhone}</div>
                            </div>
                          ) : (
                            <span className="text-amber-700 font-semibold">Chưa phân công shipper</span>
                          )
                        ) : (
                          <div>
                            <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-bold text-[10.5px]">
                              {sh.partnerName || sh.carrierType}
                            </span>
                            {sh.trackingCode && (
                              <div className="font-mono font-bold text-[#3b3922] mt-1">{sh.trackingCode}</div>
                            )}
                            {sh.partnerTrackingUrl && (
                              <a
                                href={sh.partnerTrackingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:underline mt-0.5"
                              >
                                Theo dõi vận đơn <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 space-y-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${stMeta.badge}`}
                        >
                          {stMeta.label}
                        </span>

                        {sh.proofImageUrl && (
                          <div>
                            <a
                              href={sh.proofImageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline"
                            >
                              <Camera className="w-3.5 h-3.5" /> Xem ảnh xác nhận giao
                            </a>
                          </div>
                        )}

                        {sh.failureReason && (
                          <div className="text-[11px] text-rose-700 font-medium">
                            Lý do: {sh.failureReason}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right space-y-1.5">
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            onClick={() => openAssignModal(sh)}
                            className="px-3 py-1.5 rounded-xl bg-[#efe7da] hover:bg-[#e3d8c3] border border-[#d6ccb9] text-[#3b3922] font-semibold cursor-pointer"
                          >
                            Gán / Đổi shipper
                          </button>

                          <button
                            onClick={() => openStatusModal(sh)}
                            className="px-3 py-1.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-semibold cursor-pointer"
                          >
                            Cập nhật trạng thái
                          </button>

                          <button
                            onClick={() => {
                              setSelectedShipment(sh);
                              setHistoryModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-[#6e6b4b] hover:text-[#3b3922] cursor-pointer"
                          >
                            <History className="w-3 h-3" /> Lịch sử ({sh.logs?.length || 0})
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {shipments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#7a7656]">
                      Chưa có chuyến giao hàng nào phù hợp với bộ lọc hiện tại.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* ==================== TAB 2: ĐỘI NGŨ SHIPPER NỘI BỘ ==================== */
        <div className="space-y-5">
          <form
            onSubmit={handleCreateShipper}
            className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs"
          >
            <input
              required
              type="text"
              value={newShipper.fullName}
              onChange={(e) => setNewShipper({ ...newShipper, fullName: e.target.value })}
              placeholder="Họ và tên shipper..."
              className="md:col-span-3 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
            />
            <input
              required
              type="text"
              value={newShipper.phone}
              onChange={(e) => setNewShipper({ ...newShipper, phone: e.target.value })}
              placeholder="Số điện thoại..."
              className="md:col-span-2 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
            <input
              type="text"
              value={newShipper.vehiclePlate}
              onChange={(e) => setNewShipper({ ...newShipper, vehiclePlate: e.target.value })}
              placeholder="Biển số xe (VD: 43C1-123.45)"
              className="md:col-span-2 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
            <input
              type="text"
              value={newShipper.areaNote}
              onChange={(e) => setNewShipper({ ...newShipper, areaNote: e.target.value })}
              placeholder="Khu vực phụ trách..."
              className="md:col-span-3 px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
            />
            <button
              type="submit"
              className="md:col-span-2 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Thêm Shipper
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {shippers.map((sp) => {
              const stMeta = SHIPPER_STATUS_META[sp.status] || SHIPPER_STATUS_META.AVAILABLE;
              return (
                <div
                  key={sp.id}
                  className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-4 space-y-3 text-xs shadow-xs"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-base text-[#3b3922]">{sp.fullName}</h3>
                      <div className="text-[#555236] flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3.5 h-3.5" /> {sp.phone}
                        {sp.vehiclePlate && <span>• Biển số: <strong>{sp.vehiclePlate}</strong></span>}
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full font-bold text-[10.5px] ${stMeta.badge}`}>
                      {stMeta.label}
                    </span>
                  </div>

                  <div className="text-[#6e6b4b]">{sp.areaNote || 'Giao nội thành Đà Nẵng'}</div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#e3dacb]">
                    <span className="font-semibold text-[#47452a]">
                      Đang phụ trách: <strong>{sp.activeDeliveriesCount}</strong> đơn
                    </span>
                    <select
                      value={sp.status}
                      onChange={(e) => handleToggleShipperStatus(sp, e.target.value)}
                      className="px-2.5 py-1 bg-[#fcfaf6] border border-[#dcd2c0] rounded-lg font-semibold"
                    >
                      <option value="AVAILABLE">Sẵn sàng nhận đơn</option>
                      <option value="DELIVERING">Đang đi giao</option>
                      <option value="OFFLINE">Nghỉ ca / Offline</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== MODAL 1: GÁN SHIPPER / KẾT NỐI ĐỐI TÁC ==================== */}
      {assignModalOpen && selectedShipment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                Điều phối giao đơn #{selectedShipment.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nút kết nối nhanh Ahamove / GrabExpress API */}
            <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 space-y-2">
              <div className="font-bold text-[#47452a]">Kết nối đẩy đơn tức thì qua API đối tác:</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAssignModalOpen(false);
                    handleQuickPartnerDispatch(selectedShipment.shipmentId, 'AHAMOVE');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Đẩy đơn Ahamove API
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAssignModalOpen(false);
                    handleQuickPartnerDispatch(selectedShipment.shipmentId, 'GRAB_EXPRESS');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Đẩy đơn GrabExpress API
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Hình thức vận chuyển</label>
              <select
                value={assignForm.carrierType}
                onChange={(e) => setAssignForm({ ...assignForm, carrierType: e.target.value })}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-semibold"
              >
                <option value="INTERNAL">Shipper nội bộ của tiệm hoa</option>
                <option value="AHAMOVE">Đối tác Ahamove (Nhập mã vận đơn thủ công)</option>
                <option value="GRAB_EXPRESS">Đối tác GrabExpress (Nhập mã vận đơn thủ công)</option>
                <option value="LALAMOVE">Đối tác Lalamove</option>
              </select>
            </div>

            {assignForm.carrierType === 'INTERNAL' ? (
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Chọn Shipper nội bộ</label>
                <select
                  required
                  value={assignForm.shipperId}
                  onChange={(e) => setAssignForm({ ...assignForm, shipperId: e.target.value })}
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                >
                  <option value="">-- Chọn nhân viên giao hàng --</option>
                  {shippers.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.fullName} ({sp.phone}) - {SHIPPER_STATUS_META[sp.status]?.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#47452a] mb-1">Mã vận đơn đối tác</label>
                  <input
                    required
                    type="text"
                    value={assignForm.trackingCode}
                    onChange={(e) => setAssignForm({ ...assignForm, trackingCode: e.target.value })}
                    placeholder="VD: AHA-982312"
                    className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#47452a] mb-1">Link theo dõi (Tracking URL)</label>
                  <input
                    type="text"
                    value={assignForm.partnerTrackingUrl}
                    onChange={(e) => setAssignForm({ ...assignForm, partnerTrackingUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Khung giờ giao yêu cầu</label>
                <input
                  type="text"
                  value={assignForm.deliveryTimeSlot}
                  onChange={(e) => setAssignForm({ ...assignForm, deliveryTimeSlot: e.target.value })}
                  placeholder="VD: 14:00 - 15:30 hôm nay"
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-[#47452a] mb-1">Ghi chú bảo quản hoa</label>
                <input
                  type="text"
                  value={assignForm.deliveryNote}
                  onChange={(e) => setAssignForm({ ...assignForm, deliveryNote: e.target.value })}
                  placeholder="Gọi trước 10p, giữ thẳng hộp hoa..."
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] text-[#47452a] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
              >
                Xác nhận điều phối
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL 2: CẬP NHẬT TRẠNG THÁI & ẢNH XÁC NHẬN ==================== */}
      {statusModalOpen && selectedShipment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleStatusSubmit}
            className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                Cập nhật trạng thái giao #{selectedShipment.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Trạng thái chuyến giao</label>
              <select
                value={statusForm.deliveryStatus}
                onChange={(e) => setStatusForm({ ...statusForm, deliveryStatus: e.target.value })}
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl font-bold"
              >
                <option value="WAITING_PICKUP">Chờ lấy hàng (WAITING_PICKUP)</option>
                <option value="IN_TRANSIT">Đang giao hoa (IN_TRANSIT)</option>
                <option value="DELIVERED">Giao thành công (DELIVERED)</option>
                <option value="FAILED">Giao thất bại (FAILED)</option>
              </select>
            </div>

            {statusForm.deliveryStatus === 'DELIVERED' && (
              <div className="space-y-2 bg-[#fcfaf6] p-3.5 rounded-xl border border-[#e3dacb]">
                <label className="block font-bold text-[#47452a]">
                  Ảnh xác nhận giao hàng thành công (Bắt buộc)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadProofFile(e.target.files?.[0])}
                  className="block w-full text-xs text-[#555236]"
                />
                {uploadingProof && <div className="text-amber-700">Đang tải ảnh lên hệ thống...</div>}
                <input
                  required
                  type="text"
                  value={statusForm.proofImageUrl}
                  onChange={(e) => setStatusForm({ ...statusForm, proofImageUrl: e.target.value })}
                  placeholder="Hoặc dán URL ảnh xác nhận bàn giao..."
                  className="w-full px-3 py-2 bg-white border border-[#dcd2c0] rounded-lg"
                />
                {statusForm.proofImageUrl && (
                  <img
                    src={statusForm.proofImageUrl}
                    alt="Bằng chứng giao hàng"
                    className="h-28 rounded-lg object-cover border border-[#dcd2c0]"
                  />
                )}
              </div>
            )}

            {statusForm.deliveryStatus === 'FAILED' && (
              <div>
                <label className="block font-bold text-rose-800 mb-1">Lý do giao thất bại *</label>
                <input
                  required
                  type="text"
                  value={statusForm.failureReason}
                  onChange={(e) => setStatusForm({ ...statusForm, failureReason: e.target.value })}
                  placeholder="VD: Thuê bao không liên lạc được, hẹn giao lại..."
                  className="w-full px-3 py-2 bg-[#fcfaf6] border border-rose-300 rounded-xl"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-[#47452a] mb-1">Ghi chú cập nhật</label>
              <input
                type="text"
                value={statusForm.note}
                onChange={(e) => setStatusForm({ ...statusForm, note: e.target.value })}
                placeholder="Ghi chú thêm cho lịch sử chuyến giao..."
                className="w-full px-3 py-2 bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#efe7da] text-[#47452a] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#585535] hover:bg-[#464429] text-white font-bold cursor-pointer"
              >
                Lưu trạng thái
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL 3: LỊCH SỬ TRẠNG THÁI & BẰNG CHỨNG ==================== */}
      {historyModalOpen && selectedShipment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                Nhật ký giao hàng #{selectedShipment.orderCode}
              </h2>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="p-1.5 rounded-lg bg-[#efe7da] text-[#47452a] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {(selectedShipment.logs || []).map((log) => (
                <div key={log.id} className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between font-bold text-[#3b3922]">
                    <span>
                      {log.fromStatus ? `${log.fromStatus} → ` : ''}
                      <span className="text-[#585535]">{log.toStatus}</span>
                    </span>
                    <span className="text-[11px] font-normal text-[#6e6b4b]">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                  <div className="text-[#555236]">{log.note}</div>
                  <div className="text-[11px] text-[#6e6b4b]">Thực hiện bởi: {log.actorName}</div>
                  {log.proofImageUrl && (
                    <a
                      href={log.proofImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-800 font-semibold hover:underline"
                    >
                      <Camera className="w-3.5 h-3.5" /> Ảnh bằng chứng giao hàng
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}