import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Gift,
  Cake,
  Heart,
  Store,
  Sparkles,
  Calendar,
  Bell,
  BellOff,
  Plus,
  Pencil,
  Trash2,
  History,
  Tag,
  ShieldCheck,
  Send,
  Copy,
  Check,
  X,
  AlertTriangle,
  LogIn,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';

const OCCASION_TYPES = [
  { value: 'BIRTHDAY', label: 'Sinh nhật', icon: Cake, badge: 'bg-[#FBEAE2] text-[#B85D3B]' },
  { value: 'ANNIVERSARY', label: 'Kỷ niệm', icon: Heart, badge: 'bg-[#F6E6EA] text-[#9A4258]' },
  { value: 'OPENING', label: 'Khai trương', icon: Store, badge: 'bg-[#E9EBD9] text-[#4C5A2B]' },
  { value: 'OTHER', label: 'Dịp đặc biệt', icon: Sparkles, badge: 'bg-[#EFE7D8] text-[#555638]' },
];

const getTypeMeta = (type) =>
  OCCASION_TYPES.find((t) => t.value === type) || OCCASION_TYPES[3];

const EMPTY_FORM = {
  occasionType: 'BIRTHDAY',
  recipientName: '',
  title: '',
  eventDate: '',
  repeatYearly: true,
  remindDaysBefore: 3,
  note: '',
  notifyEnabled: true,
  consentAccepted: true,
};

function formatDateVN(isoDate) {
  if (!isoDate) return '—';
  const [y, m, d] = String(isoDate).slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : isoDate;
}

function formatDateTimeVN(isoDateTime) {
  if (!isoDateTime) return '—';
  const dt = new Date(isoDateTime);
  if (Number.isNaN(dt.getTime())) return isoDateTime;
  return dt.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function OccasionsPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [activeTab, setActiveTab] = useState('LIST'); // LIST | HISTORY
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');
  const [testingId, setTestingId] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadDashboard = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get('/account/occasions');
      setDashboard(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Không tải được Sổ nhắc lịch.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (!user) {
    return (
      <div className="max-w-[760px] mx-auto px-4 py-16 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#EFE7D8] flex items-center justify-center text-[#555638]">
          <Gift className="w-7 h-7" />
        </div>
        <h1 className="font-doflorist text-4xl font-bold text-[#393A27]">
          Sổ nhắc lịch dịp đặc biệt
        </h1>
        <p className="text-sm text-[#393A27]/80 leading-relaxed max-w-md mx-auto">
          Đăng nhập để lưu ngày sinh nhật, kỷ niệm, khai trương và nhận thông báo nhắc mua hoa trước 3 ngày kèm ưu đãi riêng.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-sm font-medium px-6 py-3 rounded-full transition"
        >
          <LogIn className="w-4 h-4" />
          <span>Đăng nhập để sử dụng</span>
        </Link>
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      consentAccepted: dashboard?.preferences?.consentAccepted ?? false,
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      occasionType: item.occasionType,
      recipientName: item.recipientName || '',
      title: item.title || '',
      eventDate: item.eventDate || '',
      repeatYearly: Boolean(item.repeatYearly),
      remindDaysBefore: item.remindDaysBefore || 3,
      note: item.note || '',
      notifyEnabled: Boolean(item.notifyEnabled),
      consentAccepted: true,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        remindDaysBefore: Number(form.remindDaysBefore) || 3,
      };
      if (editingItem) {
        await axiosClient.put(`/account/occasions/${editingItem.id}`, payload);
        showToast('Đã cập nhật ngày nhắc thành công.');
      } else {
        await axiosClient.post('/account/occasions', payload);
        showToast('Đã thêm ngày nhắc mới vào Sổ nhắc lịch.');
      }
      setModalOpen(false);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Không lưu được ngày nhắc. Vui lòng kiểm tra lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Xóa ngày nhắc của "${item.recipientName}" cùng lịch sử nhắc liên quan?`)) return;
    try {
      const res = await axiosClient.delete(`/account/occasions/${item.id}`);
      showToast(res.data?.message || 'Đã xóa ngày nhắc.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể xóa ngày nhắc.');
    }
  };

  const handleToggleItemNotify = async (item) => {
    try {
      await axiosClient.patch(`/account/occasions/${item.id}/toggle-notify`);
      showToast(item.notifyEnabled ? 'Đã tắt nhắc cho dịp này.' : 'Đã bật nhắc cho dịp này.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Không cập nhật được trạng thái thông báo.');
    }
  };

  const handleToggleGlobalNotify = async () => {
    const next = !(dashboard?.preferences?.globalNotifyEnabled ?? true);
    try {
      await axiosClient.patch('/account/occasions/preferences', {
        globalNotifyEnabled: next,
        consentAccepted: true,
      });
      showToast(next ? 'Đã bật lại nhận thông báo nhắc lịch.' : 'Đã tắt toàn bộ thông báo nhắc lịch.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Không cập nhật được tùy chọn thông báo.');
    }
  };

  const handleSendTest = async (item) => {
    setTestingId(item.id);
    setError('');
    try {
      const res = await axiosClient.post(`/account/occasions/${item.id}/test-reminder`);
      showToast(res.data?.message || 'Đã gửi nhắc thử.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Không gửi được nhắc thử.');
    } finally {
      setTestingId(null);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await axiosClient.delete('/account/occasions/all-data', {
        data: { confirmDelete: true },
      });
      setDeleteAllOpen(false);
      showToast(res.data?.message || 'Đã xóa toàn bộ dữ liệu sổ nhắc lịch.');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể xóa toàn bộ dữ liệu.');
    } finally {
      setDeletingAll(false);
    }
  };

  const copyPromo = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const occasions = (dashboard?.occasions || []).filter(
    (item) => typeFilter === 'ALL' || item.occasionType === typeFilter
  );
  const history = dashboard?.reminderHistory || [];
  const globalNotify = dashboard?.preferences?.globalNotifyEnabled ?? true;

  return (
    <div className="max-w-[1140px] mx-auto px-4 sm:px-8 py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-doflorist text-4xl font-bold text-[#393A27]">
            Sổ nhắc lịch dịp đặc biệt
          </h1>
          <p className="text-sm text-[#77775A]">
            Lưu sinh nhật, kỷ niệm, khai trương để Do Florist nhắc bạn đặt hoa trước 3 ngày.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] text-sm font-medium px-5 py-2.5 rounded-full transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm ngày nhắc</span>
        </button>
      </div>

      {/* Toast & Error */}
      {toast && (
        <div className="bg-[#E9EBD9] border border-[#C6CEAA] text-[#393A27] text-xs font-medium px-4 py-3 rounded-2xl flex items-center gap-2">
          <Check className="w-4 h-4 text-[#4C5A2B] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {error && (
        <div className="bg-[#FCEAEA] border border-[#EBC0C0] text-[#9E2A2B] text-xs font-medium px-4 py-3 rounded-2xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Privacy & Global Notification Controls */}
      <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#555638] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#393A27]">
              Bảo mật & Kiểm soát dữ liệu lịch
            </p>
            <p className="text-xs text-[#77775A] leading-relaxed max-w-2xl">
              {dashboard?.preferences?.purposeNotice ||
                'Thông tin ngày đặc biệt chỉ được dùng cho mục đích nhắc lịch mua hoa và ưu đãi kèm theo.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleGlobalNotify}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-full border transition cursor-pointer ${
              globalNotify
                ? 'bg-[#555638] text-[#F5EFE3] border-[#555638]'
                : 'bg-[#FAF6EE] text-[#77775A] border-[#D8CCB7]'
            }`}
          >
            {globalNotify ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            <span>{globalNotify ? 'Đang bật thông báo' : 'Đã tắt thông báo'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDeleteAllOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-full border border-[#E3BEBE] text-[#9E2A2B] hover:bg-[#FCEAEA] transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa toàn bộ dữ liệu</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#77775A]">Ngày đặc biệt đã lưu</p>
            <p className="font-doflorist text-3xl font-bold text-[#393A27] mt-0.5">
              {dashboard?.totalOccasions ?? 0}
            </p>
          </div>
          <Calendar className="w-8 h-8 text-[#555638]/40" />
        </div>
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#77775A]">Sắp tới trong 7 ngày</p>
            <p className="font-doflorist text-3xl font-bold text-[#B85D3B] mt-0.5">
              {dashboard?.upcomingSoonCount ?? 0}
            </p>
          </div>
          <Bell className="w-8 h-8 text-[#B85D3B]/40" />
        </div>
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 flex items-center justify-between">
          <div className="min-w-0 pr-2">
            <p className="text-xs text-[#77775A]">Ưu đãi nhắc lịch hiện tại</p>
            <p className="text-xs font-semibold text-[#555638] mt-1.5 line-clamp-2">
              {dashboard?.hasActivePromoCampaign
                ? dashboard.activePromoLabel
                : 'Chưa có chương trình ưu đãi đang mở'}
            </p>
          </div>
          <Tag className="w-7 h-7 text-[#555638]/40 shrink-0" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DDCA] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('LIST')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
              activeTab === 'LIST'
                ? 'bg-[#555638] text-[#F5EFE3]'
                : 'bg-[#EFE7D8] text-[#393A27] hover:bg-[#E8DDCA]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Danh sách ngày nhắc ({dashboard?.totalOccasions ?? 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
              activeTab === 'HISTORY'
                ? 'bg-[#555638] text-[#F5EFE3]'
                : 'bg-[#EFE7D8] text-[#393A27] hover:bg-[#E8DDCA]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Lịch sử nhắc & Ưu đãi ({history.length})</span>
          </button>
        </div>

        {activeTab === 'LIST' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {[{ value: 'ALL', label: 'Tất cả' }, ...OCCASION_TYPES].map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setTypeFilter(f.value)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  typeFilter === f.value
                    ? 'bg-[#393A27] text-[#F5EFE3]'
                    : 'bg-[#FAF6EE] border border-[#E8DDCA] text-[#393A27] hover:border-[#555638]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-14 text-center text-sm text-[#77775A]">Đang tải Sổ nhắc lịch...</div>
      ) : activeTab === 'LIST' ? (
        occasions.length === 0 ? (
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl py-14 px-6 text-center space-y-3">
            <Gift className="w-10 h-10 text-[#77775A]/60 mx-auto" />
            <p className="text-sm font-medium text-[#393A27]">Chưa có ngày đặc biệt nào trong mục này.</p>
            <p className="text-xs text-[#77775A]">
              Thêm sinh nhật, kỷ niệm hoặc ngày khai trương để không bỏ lỡ lời chúc đẹp nhất.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {occasions.map((item) => {
              const meta = getTypeMeta(item.occasionType);
              const Icon = meta.icon;
              const countdownText =
                item.daysUntil === 0
                  ? 'Hôm nay!'
                  : item.daysUntil > 0
                  ? `Còn ${item.daysUntil} ngày`
                  : 'Đã qua';
              const countdownStyle =
                item.daysUntil === 0
                  ? 'bg-[#B85D3B] text-white'
                  : item.daysUntil > 0 && item.daysUntil <= item.remindDaysBefore
                  ? 'bg-[#FBEAE2] text-[#B85D3B] border border-[#EAC2B0]'
                  : item.daysUntil < 0
                  ? 'bg-[#ECE6DA] text-[#77775A]'
                  : 'bg-[#E9EBD9] text-[#4C5A2B]';

              return (
                <div
                  key={item.id}
                  className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:shadow-md transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full ${meta.badge}`}>
                        <Icon className="w-3.5 h-3.5" />
                        <span>{meta.label}</span>
                      </span>
                      <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${countdownStyle}`}>
                        {countdownText}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-doflorist text-2xl font-bold text-[#393A27] leading-tight">
                        {item.recipientName}
                      </h3>
                      {item.title && (
                        <p className="text-xs font-medium text-[#555638] mt-0.5">{item.title}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#393A27]/80">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#77775A]" />
                        Ngày: <strong>{formatDateVN(item.eventDate)}</strong>
                        {item.repeatYearly && (
                          <span className="text-[11px] text-[#77775A]">
                            (tới: {formatDateVN(item.nextOccurrenceDate)})
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#555638]">
                        <Bell className="w-3.5 h-3.5" />
                        Nhắc trước {item.remindDaysBefore} ngày
                      </span>
                    </div>

                    {item.note && (
                      <p className="text-xs text-[#393A27]/75 bg-[#F5EFE3] rounded-xl px-3 py-2">
                        {item.note}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E8DDCA]">
                    <button
                      type="button"
                      onClick={() => handleToggleItemNotify(item)}
                      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full transition cursor-pointer ${
                        item.notifyEnabled && globalNotify
                          ? 'bg-[#E9EBD9] text-[#4C5A2B]'
                          : 'bg-[#ECE6DA] text-[#77775A]'
                      }`}
                    >
                      {item.notifyEnabled ? (
                        <Bell className="w-3.5 h-3.5" />
                      ) : (
                        <BellOff className="w-3.5 h-3.5" />
                      )}
                      <span>{item.notifyEnabled ? 'Bật nhắc' : 'Đã tắt'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={testingId === item.id}
                        onClick={() => handleSendTest(item)}
                        title="Gửi nhắc thử ngay"
                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1.5 rounded-full border border-[#D8CCB7] text-[#393A27] hover:bg-[#EFE7D8] transition cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3 h-3" />
                        <span>{testingId === item.id ? 'Đang gửi...' : 'Nhắc thử'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title="Chỉnh sửa"
                        className="p-1.5 rounded-full border border-[#D8CCB7] text-[#393A27] hover:bg-[#EFE7D8] transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        title="Xóa ngày nhắc"
                        className="p-1.5 rounded-full border border-[#E3BEBE] text-[#9E2A2B] hover:bg-[#FCEAEA] transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : history.length === 0 ? (
        <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl py-14 px-6 text-center space-y-2">
          <History className="w-10 h-10 text-[#77775A]/60 mx-auto" />
          <p className="text-sm font-medium text-[#393A27]">Chưa có lịch sử nhắc lịch nào.</p>
          <p className="text-xs text-[#77775A]">
            Khi đến hạn nhắc trước dịp (hoặc khi bạn bấm “Nhắc thử”), lịch sử và mã ưu đãi sẽ hiện tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((log) => (
            <div
              key={log.id}
              className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#393A27]">
                    {log.occasionTypeLabel} • {log.recipientName}
                  </span>
                  <span className="text-[#77775A]">({formatDateVN(log.targetEventDate)})</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#EFE7D8] text-[#555638] text-[10px] font-semibold">
                    {log.channel === 'EMAIL' ? 'Email' : 'Trong sổ'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      log.status === 'FAILED'
                        ? 'bg-[#FCEAEA] text-[#9E2A2B]'
                        : 'bg-[#E9EBD9] text-[#4C5A2B]'
                    }`}
                  >
                    {log.status === 'SENT'
                      ? 'Đã gửi'
                      : log.status === 'FAILED'
                      ? 'Gửi lỗi'
                      : log.status === 'TEST_SENT'
                      ? 'Nhắc thử'
                      : 'Đã lưu nhắc'}
                  </span>
                </div>
                <p className="text-xs text-[#393A27]/80">{log.message}</p>
                <p className="text-[11px] text-[#77775A]">Gửi lúc: {formatDateTimeVN(log.sentAt)}</p>
              </div>

              {log.promoCode && (
                <div className="bg-[#F5EFE3] border border-dashed border-[#555638] rounded-xl px-3.5 py-2 flex items-center gap-3 shrink-0">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#77775A]">Mã ưu đãi</p>
                    <p className="text-xs font-bold text-[#B85D3B]">{log.promoCode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyPromo(log.promoCode)}
                    className="p-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#E8DDCA] text-[#393A27] cursor-pointer"
                    title="Sao chép mã"
                  >
                    {copiedCode === log.promoCode ? (
                      <Check className="w-3.5 h-3.5 text-[#4C5A2B]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal Thêm / Sửa */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-doflorist text-3xl font-bold text-[#393A27]">
                {editingItem ? 'Sửa ngày nhắc' : 'Thêm ngày đặc biệt'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#E8DDCA] text-[#393A27] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#393A27] mb-1.5">Loại dịp *</label>
                <div className="grid grid-cols-2 gap-2">
                  {OCCASION_TYPES.map((t) => {
                    const Icon = t.icon;
                    const active = form.occasionType === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            occasionType: t.value,
                            repeatYearly:
                              !editingItem
                                ? t.value === 'BIRTHDAY' || t.value === 'ANNIVERSARY'
                                : prev.repeatYearly,
                          }))
                        }
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left font-medium transition cursor-pointer ${
                          active
                            ? 'bg-[#555638] text-[#F5EFE3] border-[#555638]'
                            : 'bg-[#F5EFE3] text-[#393A27] border-[#E8DDCA]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#393A27] mb-1">
                  Tên người được tặng *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.recipientName}
                  onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                  placeholder="VD: Mẹ, Chị Linh, Cửa hàng anh Minh..."
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#393A27] mb-1">Ngày diễn ra *</label>
                  <input
                    type="date"
                    required
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#393A27] mb-1">Nhắc trước</label>
                  <select
                    value={form.remindDaysBefore}
                    onChange={(e) => setForm({ ...form, remindDaysBefore: Number(e.target.value) })}
                    className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                  >
                    <option value={3}>Nhắc trước 3 ngày (Khuyến nghị)</option>
                    <option value={1}>Nhắc trước 1 ngày</option>
                    <option value={5}>Nhắc trước 5 ngày</option>
                    <option value={7}>Nhắc trước 7 ngày</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#393A27] mb-1">
                  Tên gợi nhớ (tùy chọn)
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="VD: Kỷ niệm 2 năm ngày cưới"
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#393A27] mb-1">Ghi chú</label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="VD: Thích hoa hồng kem pastel, không lấy hoa ly..."
                  className="w-full bg-[#F5EFE3] border border-[#E8DDCA] focus:border-[#555638] rounded-xl px-3.5 py-2.5 outline-none resize-none"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.repeatYearly}
                    onChange={(e) => setForm({ ...form, repeatYearly: e.target.checked })}
                    className="accent-[#555638]"
                  />
                  <span>Lặp lại nhắc lịch hằng năm</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.notifyEnabled}
                    onChange={(e) => setForm({ ...form, notifyEnabled: e.target.checked })}
                    className="accent-[#555638]"
                  />
                  <span>Bật nhận thông báo nhắc mua hoa cho dịp này</span>
                </label>

                {!editingItem && !dashboard?.preferences?.consentAccepted && (
                  <label className="flex items-start gap-2 cursor-pointer bg-[#F5EFE3] border border-[#E8DDCA] rounded-xl p-3">
                    <input
                      type="checkbox"
                      required
                      checked={form.consentAccepted}
                      onChange={(e) => setForm({ ...form, consentAccepted: e.target.checked })}
                      className="accent-[#555638] mt-0.5"
                    />
                    <span className="text-[11px] leading-relaxed text-[#393A27]/85">
                      Tôi đồng ý để Do Florist chỉ sử dụng thông tin ngày đặc biệt này cho mục đích nhắc lịch mua hoa và gửi mã ưu đãi liên quan.
                    </span>
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E8DDCA]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-[#D8CCB7] text-[#393A27] hover:bg-[#EFE7D8] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-full bg-[#555638] hover:bg-[#393A27] text-[#F5EFE3] font-medium cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Lưu ngày nhắc'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác nhận xóa toàn bộ dữ liệu */}
      {deleteAllOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-[#FAF6EE] border border-[#E8DDCA] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-[#9E2A2B]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-semibold text-base">Xóa toàn bộ dữ liệu Sổ nhắc lịch?</h3>
            </div>
            <p className="text-xs text-[#393A27]/80 leading-relaxed">
              Thao tác này sẽ xóa vĩnh viễn tất cả ngày đặc biệt, lịch sử nhắc lịch, mã ưu đãi đã lưu và hủy đăng ký nhận thông báo của bạn. Không thể hoàn tác.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteAllOpen(false)}
                className="px-4 py-2 rounded-full text-xs border border-[#D8CCB7] text-[#393A27] cursor-pointer"
              >
                Giữ lại
              </button>
              <button
                type="button"
                disabled={deletingAll}
                onClick={handleDeleteAll}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-[#9E2A2B] text-white hover:bg-[#7D1F20] cursor-pointer disabled:opacity-60"
              >
                {deletingAll ? 'Đang xóa...' : 'Xác nhận xóa hết'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}