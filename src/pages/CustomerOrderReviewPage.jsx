import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, Edit3, Clock, Flower2 } from 'lucide-react';

const BACKEND_ORIGIN = 'http://localhost:8081';

const resolveImageUrl = (url) => {
  if (!url) return 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600';
  if (url.startsWith('http')) return url;
  return `${BACKEND_ORIGIN}${url}`;
};

export default function CustomerOrderReviewPage() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showRevisionBox, setShowRevisionBox] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadPreview = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${BACKEND_ORIGIN}/api/public/order-preview/${token}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Không tìm thấy thông tin duyệt ảnh đơn hàng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreview();
  }, [token]);

  const handleSubmit = async (approved) => {
    if (!approved && !feedback.trim()) {
      alert('Vui lòng nhập điểm bạn muốn tiệm hoa chỉnh sửa nhé!');
      return;
    }
    setSubmitting(true);
    try {
      const res = await axios.post(`${BACKEND_ORIGIN}/api/public/order-preview/${token}/review`, {
        approved,
        feedback,
      });
      setData(res.data);
      setShowRevisionBox(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Có lỗi xảy ra khi gửi phản hồi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#f8f3eb] flex items-center justify-center text-[#585535]">Đang tải ảnh thành phẩm...</div>;
  }

  if (error || !data) {
    return <div className="min-h-screen bg-[#f8f3eb] flex items-center justify-center text-rose-700 p-6">{error}</div>;
  }

  const latest = data.latestPreview;
  const isAlreadyReviewed = latest && latest.status !== 'PENDING';

  return (
    <div className="min-h-screen bg-[#f8f3eb] py-10 px-4 text-[#3b3922]">
      <div className="max-w-2xl mx-auto bg-[#fcfaf6] border border-[#e3dacb] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-1 border-b border-[#e3dacb] pb-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#585535]">
            <Flower2 className="w-4 h-4" /> Do Florist • Xác nhận thành phẩm
          </div>
          <h1 className="text-2xl font-bold text-[#3b3922]">Đơn hàng #{data.orderCode}</h1>
          <p className="text-xs text-[#6e6b4b]">
            Người nhận: <strong>{data.receiverName}</strong> • {data.itemsSummary}
          </p>
        </div>

        {/* Đối chiếu ảnh */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#f8f3eb] p-3 rounded-2xl border border-[#e3dacb]">
            <p className="text-xs font-bold text-[#6e6b4b] mb-2">Mẫu hoa đã đặt</p>
            <img
              src={resolveImageUrl(data.sampleImageUrl)}
              alt="Mẫu hoa"
              className="w-full h-64 object-cover rounded-xl"
            />
          </div>

          <div className="bg-[#f8f3eb] p-3 rounded-2xl border-2 border-[#585535]">
            <p className="text-xs font-bold text-[#585535] mb-2">
              Ảnh thực tế tại xưởng {latest ? `(Lần ${latest.versionNumber})` : ''}
            </p>
            {latest ? (
              <img
                src={resolveImageUrl(latest.imageUrl)}
                alt="Ảnh thực tế"
                className="w-full h-64 object-cover rounded-xl"
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-[#7a7656]">
                Tiệm đang hoàn thiện bó hoa của bạn...
              </div>
            )}
          </div>
        </div>

        {/* Nội dung thiệp */}
        {data.cardMessage && (
          <div className="bg-[#f8f3eb] border border-[#e3dacb] p-4 rounded-2xl text-xs">
            <strong className="text-[#585535]">Nội dung thiệp đính kèm:</strong> “{data.cardMessage}”
          </div>
        )}

        {/* Trạng thái xử lý */}
        {isAlreadyReviewed ? (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-2xl text-sm text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
            <div className="font-bold">
              {latest.status === 'REVISION_REQUESTED'
                ? 'Đã gửi yêu cầu chỉnh sửa tới thợ cắm hoa'
                : 'Mẫu hoa đã được xác nhận và chuyển sang bộ phận giao hàng!'}
            </div>
            {latest.customerFeedback && <p className="text-xs">{latest.customerFeedback}</p>}
          </div>
        ) : latest ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-1.5 text-xs text-[#6e6b4b]">
              <Clock className="w-4 h-4 text-[#585535]" />
              Để đảm bảo hoa giao đúng giờ, hệ thống sẽ tự động duyệt sau 15 phút nếu không có yêu cầu chỉnh sửa.
            </div>

            {!showRevisionBox ? (
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  disabled={submitting}
                  onClick={() => handleSubmit(true)}
                  className="flex-1 py-3 px-4 rounded-2xl bg-[#585535] hover:bg-[#464429] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" /> Đồng ý & Giao hoa ngay
                </button>
                <button
                  disabled={submitting}
                  onClick={() => setShowRevisionBox(true)}
                  className="py-3 px-4 rounded-2xl bg-[#efe7da] hover:bg-[#e3d8c3] text-[#3b3922] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" /> Yêu cầu chỉnh sửa
                </button>
              </div>
            ) : (
              <div className="space-y-3 bg-[#f8f3eb] p-4 rounded-2xl border border-[#dcd2c0]">
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Nhập chi tiết phần hoa hoặc giấy gói bạn muốn tiệm điều chỉnh lại..."
                  className="w-full p-3 text-sm bg-white border border-[#dcd2c0] rounded-xl focus:outline-none focus:border-[#585535]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setShowRevisionBox(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#efe7da] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    disabled={submitting}
                    onClick={() => handleSubmit(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Gửi yêu cầu làm lại
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}