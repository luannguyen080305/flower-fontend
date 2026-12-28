import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  Scissors,
  UserCheck,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Image as ImageIcon,
  FileText,
  History,
  Play,
  Lock,
  X,
} from 'lucide-react';

const BACKEND_ORIGIN = 'http://localhost:8081';
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const resolveImageUrl = (url) => {
  if (!url) return 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600';
  if (url.startsWith('http')) return url;
  return `${BACKEND_ORIGIN}${url}`;
};

const formatTime = (iso) => {
  if (!iso) return '--:--';
  const d = new Date(iso);
  return (
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
    ' ' +
    d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
  );
};

const WORKFLOW_TABS = [
  { id: 'ALL', label: 'Tất cả việc tại xưởng' },
  { id: 'CONFIRMED', label: 'Chờ nhận cắm' },
  { id: 'PREPARING', label: 'Đang cắm hoa' },
  { id: 'WAITING_APPROVAL', label: 'Chờ khách duyệt ảnh' },
  { id: 'READY_FOR_DELIVERY', label: 'Đã duyệt • Chờ giao' },
];

const PREVIEW_STATUS_META = {
  PENDING: { label: 'Chờ khách duyệt', badge: 'bg-amber-100 text-amber-800' },
  APPROVED: { label: 'Khách đã duyệt', badge: 'bg-emerald-100 text-emerald-800' },
  AUTO_APPROVED: { label: 'Tự động duyệt (15p)', badge: 'bg-teal-100 text-teal-800' },
  REVISION_REQUESTED: { label: 'Yêu cầu chỉnh sửa', badge: 'bg-rose-100 text-rose-800' },
};

export default function FloristWorkflowPage() {
  const [tasks, setTasks] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [floristFilter, setFloristFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadingId, setUploadingId] = useState(null);
  const [dragOverOrderId, setDragOverOrderId] = useState(null);
  const [copiedOrderId, setCopiedOrderId] = useState(null);
  const [historyModalTask, setHistoryModalTask] = useState(null);
  const [nowTick, setNowTick] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (floristFilter !== 'ALL') params.floristId = floristFilter;

      const [tasksRes, staffRes] = await Promise.all([
        axiosClient.get('/admin/florist-workflow/tasks', { params }),
        axiosClient.get('/admin/florist-workflow/staff'),
      ]);
      setTasks(Array.isArray(tasksRes.data) ? tasksRes.data : []);
      setStaffList(Array.isArray(staffRes.data) ? staffRes.data : []);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          `Không thể tải dữ liệu xưởng hoa (${err.response?.status || 'Lỗi kết nối Backend'}).`
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, floristFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAssignFlorist = async (orderId, floristId) => {
    if (!floristId) return;
    try {
      await axiosClient.patch(`/admin/florist-workflow/${orderId}/assign`, {
        floristId: Number(floristId),
      });
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể phân công thợ cắm hoa.');
    }
  };

  const handleStartPreparing = async (orderId) => {
    try {
      await axiosClient.patch(`/admin/florist-workflow/${orderId}/start`);
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể bắt đầu công việc.');
    }
  };

  const handleUploadFile = async (orderId, file) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      alert('Chỉ chấp nhận định dạng ảnh JPG, PNG hoặc WEBP.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      alert('Dung lượng ảnh vượt quá 10MB. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadingId(orderId);
    try {
      await axiosClient.post(`/admin/florist-workflow/${orderId}/upload-preview`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Lỗi nén và tải ảnh thành phẩm lên máy chủ.');
    } finally {
      setUploadingId(null);
    }
  };

  const copyApprovalLink = (task) => {
    const url = `${window.location.origin}/review-order/${task.approvalToken}`;
    navigator.clipboard.writeText(url);
    setCopiedOrderId(task.orderId);
    setTimeout(() => setCopiedOrderId(null), 2500);
  };

  const renderAutoApproveCountdown = (autoApproveAt) => {
    if (!autoApproveAt) return null;
    const diffSec = Math.max(0, Math.floor((new Date(autoApproveAt).getTime() - nowTick) / 1000));
    const m = Math.floor(diffSec / 60);
    const s = diffSec % 60;
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-800 border border-purple-200">
        <Clock className="w-3 h-3" />
        Tự động duyệt sau: {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#47452a]">
            Florist Workflow – Điều phối xưởng hoa
          </h1>
          <p className="text-xs text-[#6e6b4b] mt-1">
            Phân công thợ cắm • Kéo thả ảnh thành phẩm (tự động nén) • Gửi link khách duyệt & tự duyệt sau 15 phút
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={floristFilter}
            onChange={(e) => setFloristFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-[#fcfaf6] border border-[#dcd2c0] rounded-xl text-[#3b3922]"
          >
            <option value="ALL">Tất cả thợ cắm hoa</option>
            {staffList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.activeTaskCount} đơn đang làm)
              </option>
            ))}
          </select>

          <button
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fcfaf6] hover:bg-[#efe7da] border border-[#dcd2c0] text-xs font-semibold text-[#585535] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      {/* Hiển thị thông báo lỗi API nếu có */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs trạng thái */}
      <div className="flex flex-wrap gap-2 bg-[#f8f3eb] p-2 rounded-2xl border border-[#e3dacb]">
        {WORKFLOW_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-[#585535] text-white shadow-2xs'
                : 'text-[#555236] hover:bg-[#efe7da]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Danh sách thẻ công việc xưởng hoa */}
      {tasks.length === 0 ? (
        <div className="bg-[#f8f3eb] border border-[#e3dacb] rounded-2xl p-12 text-center text-sm text-[#7a7656]">
          Không có đơn hàng nào trong phân khu xưởng hoa ở trạng thái này.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {tasks.map((task) => {
            const isOverdue = task.slaRemainingMinutes < 0;
            const latest = task.latestPreview;
            const latestMeta = latest ? PREVIEW_STATUS_META[latest.status] : null;

            return (
              <div
                key={task.orderId}
                className={`bg-[#f8f3eb] border rounded-2xl p-5 shadow-xs space-y-4 ${
                  isOverdue ? 'border-red-400 ring-1 ring-red-200' : 'border-[#e3dacb]'
                }`}
              >
                {/* Hàng 1: Mã đơn, trạng thái & hạn giao */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3dacb] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-[#585535]">#{task.orderCode}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#efe7da] text-[#3b3922] border border-[#dcd2c0]">
                      {task.status}
                    </span>
                    {!task.canCurrentUserEdit && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                        <Lock className="w-3 h-3" /> Chỉ xem
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {renderAutoApproveCountdown(task.autoApproveAt)}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        isOverdue
                          ? 'bg-red-600 text-white'
                          : 'bg-[#fcfaf6] text-[#47452a] border border-[#dcd2c0]'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      Hạn giao: {formatTime(task.deliveryTime)}
                    </span>
                  </div>
                </div>

                {/* Hàng 2: Phân công thợ & Nút bắt đầu cắm */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#fcfaf6] border border-[#e3dacb] p-3 rounded-xl">
                  <div className="flex items-center gap-2 text-xs">
                    <UserCheck className="w-4 h-4 text-[#585535]" />
                    <span className="text-[#6e6b4b]">Phụ trách:</span>
                    <select
                      value={task.assignedFloristId || ''}
                      onChange={(e) => handleAssignFlorist(task.orderId, e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-[#f8f3eb] border border-[#dcd2c0] font-semibold text-[#3b3922]"
                    >
                      <option value="">-- Chưa phân công --</option>
                      {staffList.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.fullName} ({st.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  {task.status === 'CONFIRMED' && task.canCurrentUserEdit && (
                    <button
                      onClick={() => handleStartPreparing(task.orderId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Nhận việc & Bắt đầu cắm
                    </button>
                  )}
                </div>

                {/* Hàng 3: Yêu cầu cá nhân hóa (Thiệp / Băng rôn) */}
                <div className="text-xs bg-[#fcfaf6] border border-[#e3dacb] p-3 rounded-xl space-y-1">
                  <div className="font-semibold text-[#3b3922]">
                    <Scissors className="w-3.5 h-3.5 inline mr-1 text-[#585535]" />
                    {task.itemsSummary}
                  </div>
                  {task.cardMessage && (
                    <div className="text-[#47452a]">
                      <FileText className="w-3.5 h-3.5 inline mr-1 text-[#6e6b4b]" />
                      <strong>Thiệp:</strong> “{task.cardMessage}”
                    </div>
                  )}
                  {task.bannerMessage && (
                    <div className="text-[#47452a]">
                      <strong>Băng rôn:</strong> “{task.bannerMessage}”
                    </div>
                  )}
                </div>

                {/* Hàng 4: Đối chiếu Ảnh mẫu vs Ảnh thành phẩm (Kéo thả upload) */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Cột trái: Ảnh mẫu khách đặt */}
                  <div className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-2.5 flex flex-col">
                    <span className="text-[11px] font-bold uppercase text-[#6e6b4b] mb-2 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" /> Ảnh mẫu khách chọn
                    </span>
                    <img
                      src={resolveImageUrl(task.sampleImageUrl)}
                      alt={task.sampleProductName}
                      className="w-full h-44 object-cover rounded-lg border border-[#e3dacb]"
                    />
                    <span className="text-[11px] font-medium text-[#3b3922] mt-1.5 truncate">
                      {task.sampleProductName}
                    </span>
                  </div>

                  {/* Cột phải: Kéo thả & hiển thị ảnh thành phẩm */}
                  <div
                    onDragOver={(e) => {
                      if (task.canCurrentUserEdit) {
                        e.preventDefault();
                        setDragOverOrderId(task.orderId);
                      }
                    }}
                    onDragLeave={() => setDragOverOrderId(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverOrderId(null);
                      if (task.canCurrentUserEdit && e.dataTransfer.files?.[0]) {
                        handleUploadFile(task.orderId, e.dataTransfer.files[0]);
                      }
                    }}
                    className={`border-2 border-dashed rounded-xl p-2.5 flex flex-col justify-between transition ${
                      dragOverOrderId === task.orderId
                        ? 'border-[#585535] bg-[#efe7da]'
                        : 'border-[#cfc3ad] bg-[#fcfaf6]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="text-[11px] font-bold uppercase text-[#585535]">
                        Ảnh thành phẩm {latest ? `(Lần ${latest.versionNumber})` : ''}
                      </span>
                      {latestMeta && (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${latestMeta.badge}`}>
                          {latestMeta.label}
                        </span>
                      )}
                    </div>

                    {latest ? (
                      <img
                        src={resolveImageUrl(latest.imageUrl)}
                        alt="Thành phẩm"
                        className="w-full h-36 object-cover rounded-lg border border-[#e3dacb]"
                      />
                    ) : (
                      <div className="h-36 flex flex-col items-center justify-center text-center text-[#7a7656] px-2">
                        <UploadCloud className="w-7 h-7 mb-1 text-[#585535]" />
                        <span className="text-[11px]">Kéo thả ảnh hoa thực tế vào đây</span>
                      </div>
                    )}

                    {task.canCurrentUserEdit && (
                      <label className="mt-2 w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-[#efe7da] hover:bg-[#e3d8c3] text-[#3b3922] text-[11px] font-semibold cursor-pointer">
                        <UploadCloud className="w-3.5 h-3.5" />
                        {uploadingId === task.orderId
                          ? 'Đang nén & tải ảnh...'
                          : latest
                          ? 'Tải lại ảnh mới'
                          : 'Chọn / Kéo thả ảnh'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              handleUploadFile(task.orderId, e.target.files[0]);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Cảnh báo nếu khách yêu cầu chỉnh sửa */}
                {latest?.status === 'REVISION_REQUESTED' && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-900 text-xs p-3 rounded-xl flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Yêu cầu chỉnh sửa từ khách:</strong> {latest.customerFeedback}
                    </div>
                  </div>
                )}

                {/* Hàng 5: Gửi link duyệt ảnh cho khách & Lịch sử */}
                {latest && task.approvalToken && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e3dacb]">
                    <button
                      onClick={() => setHistoryModalTask(task)}
                      className="text-[11px] font-semibold text-[#585535] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      Lịch sử gửi & duyệt ảnh ({task.previewHistory?.length || 1} bản)
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyApprovalLink(task)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#585535] hover:bg-[#464429] text-white text-xs font-semibold cursor-pointer"
                      >
                        {copiedOrderId === task.orderId ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Đã copy link duyệt
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy link gửi khách
                          </>
                        )}
                      </button>

                      <a
                        href={`/review-order/${task.approvalToken}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#fcfaf6] border border-[#dcd2c0] text-[#47452a] text-xs font-semibold hover:bg-[#efe7da]"
                        title="Mở trang duyệt ảnh như khách hàng"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Xem thử
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL LỊCH SỬ GỬI ẢNH, DUYỆT ẢNH & CHỈNH SỬA */}
      {historyModalTask && (
        <div className="fixed inset-0 bg-black/45 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f3eb] border border-[#dcd2c0] rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e3dacb] pb-3">
              <div>
                <h3 className="font-serif-editorial text-xl font-bold text-[#3b3922]">
                  Lịch sử ảnh thành phẩm – Đơn #{historyModalTask.orderCode}
                </h3>
                <p className="text-xs text-[#6e6b4b]">
                  Theo dõi toàn bộ các lần tải ảnh, phản hồi chỉnh sửa và xác nhận duyệt mẫu
                </p>
              </div>
              <button
                onClick={() => setHistoryModalTask(null)}
                className="p-1.5 rounded-xl bg-[#efe7da] text-[#47452a] hover:bg-[#e3d8c3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {(historyModalTask.previewHistory || []).map((item) => {
                const meta = PREVIEW_STATUS_META[item.status] || {
                  label: item.status,
                  badge: 'bg-stone-100 text-stone-700',
                };
                return (
                  <div
                    key={item.id}
                    className="bg-[#fcfaf6] border border-[#e3dacb] rounded-xl p-3.5 flex flex-col sm:flex-row gap-3.5"
                  >
                    <img
                      src={resolveImageUrl(item.imageUrl)}
                      alt={`Lần ${item.versionNumber}`}
                      className="w-full sm:w-28 h-28 object-cover rounded-lg border border-[#e3dacb] shrink-0"
                    />
                    <div className="flex-1 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#3b3922]">
                          Phiên bản Lần {item.versionNumber}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </div>
                      <p className="text-[#6e6b4b]">
                        Tải lên bởi: <strong>{item.uploadedByName}</strong> lúc {formatTime(item.createdAt)}
                      </p>
                      {item.reviewedAt && (
                        <p className="text-[#6e6b4b]">Thời điểm phản hồi: {formatTime(item.reviewedAt)}</p>
                      )}
                      {item.customerFeedback && (
                        <div className="bg-[#f8f3eb] border border-[#e3dacb] p-2 rounded-lg text-[#3b3922]">
                          <strong>Phản hồi:</strong> {item.customerFeedback}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}